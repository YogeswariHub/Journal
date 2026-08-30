import express, { Request, Response } from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// 1. Top-Level Request Deserialization (Ordering Guarantee)
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Initialize GoogleGenAI client lazily
let genAiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY environment variable is not set. Requests will fail if attempted.");
    }
    genAiClient = new GoogleGenAI({ 
      apiKey: apiKey || "",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return genAiClient;
}

// 2. Resilient Model Fallback Ladder
const MODEL_FALLBACK_LADDER = [
  "gemini-3.7-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
];

// Helper to execute generation with multi-model fallback and error recovery
async function generateContentWithFallback(params: {
  contents: any[];
  systemInstruction?: string;
  config?: any;
}) {
  const ai = getGenAI();
  let lastError: any = null;

  for (const modelName of MODEL_FALLBACK_LADDER) {
    try {
      console.log(`[Gemini API] Attempting generation with model: ${modelName}`);
      const response = await ai.models.generateContent({
        model: modelName,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          ...params.config,
        },
      });

      if (response && response.text) {
        return {
          text: response.text,
          modelUsed: modelName,
        };
      }
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.statusCode || (err?.message?.includes("429") ? 429 : 500);
      console.warn(`[Gemini API] Model ${modelName} failed with status ${status}: ${err.message}. Transitioning to next fallback model...`);
      // Continue to next model in ladder
    }
  }

  throw new Error(`All models in fallback ladder failed. Last error: ${lastError?.message || "Unknown error"}`);
}

// API Health Check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    hasApiKey: !!process.env.GEMINI_API_KEY,
    timestamp: Date.now(),
  });
});

// API: Multi-turn Reflection & Synthesis
app.post("/api/gemini/reflect", async (req: Request, res: Response) => {
  try {
    // Defensive Payload Ingestion (Null-Safe Destructuring)
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { mode = "reflection", prompt = "", history = [], contextTitle = "" } = body;

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "A valid prompt string is required." });
    }

    // System instruction tailored to chosen reflection mode
    const systemPromptMap: Record<string, string> = {
      reflection: `You are an empathetic, insightful, and thoughtful psychological journaling assistant and reflection partner.
Your goal is to help the user unpack their thoughts, explore deeper motivations, identify patterns, and find clarity.
Always be warm, encouraging, constructive, and perceptive. Ask 1-2 open-ended deepening questions at the end of your response to foster continued multi-turn reflection.`,
      brainstorm: `You are a creative, strategic brainstorming accelerator.
Your goal is to expand the user's initial seed ideas into inventive possibilities, structured angles, analogies, and actionable concepts.
Organize ideas clearly with punchy bullet points and creative framing.`,
      action_plan: `You are a pragmatic executive coach and productivity strategist.
Your goal is to transform thoughts, challenges, or goals into structured, prioritized, actionable roadmaps with clear next steps, potential roadblocks, and quick wins.`,
      gratitude: `You are a mindful gratitude and positive psychology guide.
Your goal is to help the user savor positive moments, notice subtle silver linings, and anchor gratitude into lasting perspective.`,
      problem_solving: `You are an analytical first-principles problem-solving coach.
Your goal is to deconstruct complex situations, pinpoint root causes, challenge unexamined assumptions, and explore structured resolution paths.`,
    };

    const chosenSystemInstruction = systemPromptMap[mode] || systemPromptMap.reflection;

    // Structure contents for multi-turn conversation
    const contents: any[] = [];
    if (Array.isArray(history) && history.length > 0) {
      for (const msg of history) {
        if (msg && typeof msg.content === "string" && msg.content.trim()) {
          contents.push({
            role: msg.role === "model" ? "model" : "user",
            parts: [{ text: msg.content }],
          });
        }
      }
    }

    // Append latest user prompt
    contents.push({
      role: "user",
      parts: [{ text: prompt }],
    });

    const result = await generateContentWithFallback({
      contents,
      systemInstruction: `${chosenSystemInstruction}
Context / Title of Reflection: "${contextTitle || "Personal Journal"}"
Provide clean, beautifully formatted Markdown with appropriate paragraphs, bullet points, and emphasis.`,
    });

    // Also extract concise summary and key insights if this is a substantial response
    let summary = "";
    let keyInsights: string[] = [];
    let actionItems: string[] = [];

    try {
      const summaryPrompt = `Analyze the following reflection exchange and provide a JSON response with:
1. "summary": A concise 1-2 sentence executive reflection summary.
2. "keyInsights": Array of 2-4 key takeaways or mindset shifts (strings).
3. "actionItems": Array of 1-3 concrete next steps or mindful practices (strings).

User prompt: ${prompt}
AI Response: ${result.text}

Respond ONLY with valid JSON in this structure:
{"summary": "...", "keyInsights": ["..."], "actionItems": ["..."]}`;

      const summaryResult = await generateContentWithFallback({
        contents: [{ role: "user", parts: [{ text: summaryPrompt }] }],
        config: {
          responseMimeType: "application/json",
        },
      });

      const parsed = JSON.parse(summaryResult.text);
      summary = parsed.summary || "";
      keyInsights = Array.isArray(parsed.keyInsights) ? parsed.keyInsights : [];
      actionItems = Array.isArray(parsed.actionItems) ? parsed.actionItems : [];
    } catch (summaryErr) {
      console.warn("Failed to generate structured summary, continuing with main reply:", summaryErr);
    }

    return res.json({
      reply: result.text,
      modelUsed: result.modelUsed,
      summary,
      keyInsights,
      actionItems,
    });
  } catch (error: any) {
    console.error("[API Error] /api/gemini/reflect failed:", error);
    return res.status(500).json({
      error: error?.message || "An unexpected error occurred during reflection synthesis.",
    });
  }
});

// API: Generate prompt title and starter themes
app.post("/api/gemini/suggest-title", async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { prompt = "", mode = "reflection" } = body;

    if (!prompt) {
      return res.json({ title: "New Reflection" });
    }

    const titlePrompt = `Given the user's initial reflection entry below, generate a short, evocative, clean title (3-6 words, no quotation marks, no preamble):
Entry: "${prompt.slice(0, 500)}"
Mode: ${mode}`;

    const result = await generateContentWithFallback({
      contents: [{ role: "user", parts: [{ text: titlePrompt }] }],
    });

    const cleanTitle = result.text.replace(/["'\n\r]/g, "").trim();
    return res.json({ title: cleanTitle || "Personal Reflection" });
  } catch (error: any) {
    return res.json({ title: "Personal Reflection" });
  }
});

// Server Initialization & Vite Middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
