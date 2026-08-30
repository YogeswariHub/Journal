import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  Send, 
  Sparkles, 
  Lightbulb, 
  CheckSquare, 
  HeartHandshake, 
  HelpCircle, 
  Bot, 
  User as UserIcon, 
  Copy, 
  Check, 
  RotateCw, 
  CheckCircle2, 
  AlertCircle,
  Tag,
  ArrowRight,
  ListTodo,
  LightbulbIcon,
  ChevronLeft,
  Plus
} from 'lucide-react';
import { JournalEntry, ReflectionMode, ChatMessage, UserProfile } from '../types';

interface JournalWorkspaceProps {
  activeEntry: JournalEntry | null;
  user: UserProfile;
  onSaveEntry: (entry: JournalEntry) => Promise<void>;
  onCreateNewEntry: (mode: ReflectionMode, prompt: string) => Promise<void>;
  onStartNewEntry?: () => void;
  isSaving: boolean;
  saveError: string | null;
  onBackToList?: () => void;
}

const MODES: Array<{
  id: ReflectionMode;
  label: string;
  desc: string;
  icon: any;
  placeholder: string;
  starterSuggestions: string[];
}> = [
  {
    id: 'reflection',
    label: 'Deep Reflection',
    desc: 'Unpack emotional states, explore underlying thoughts, and find mental clarity.',
    icon: Sparkles,
    placeholder: 'What is on your mind today? Describe a recent situation, feeling, or realization...',
    starterSuggestions: [
      'Today I felt conflicted about a decision at work...',
      'Reflecting on a recent conversation that stayed with me...',
      'Exploring why I felt energized by a new project...',
    ],
  },
  {
    id: 'brainstorm',
    label: 'Brainstorming',
    desc: 'Expand ideas into innovative angles, analogies, and unexpected possibilities.',
    icon: Lightbulb,
    placeholder: 'Share an early concept, creative puzzle, or project idea you want to expand...',
    starterSuggestions: [
      'Ideas for making team standups more engaging...',
      'Brainstorming angles for a technical blog post...',
      'Creative ways to balance learning with daily routines...',
    ],
  },
  {
    id: 'action_plan',
    label: 'Action & Execution',
    desc: 'Turn messy goals or complex tasks into structured roadmaps and milestones.',
    icon: CheckSquare,
    placeholder: 'What goal or complex challenge do you want to break into tangible steps?',
    starterSuggestions: [
      'Breaking down a 30-day fitness or habit routine...',
      'Roadmap for migrating a legacy codebase smoothly...',
      'Structuring my weekly priorities to avoid burnout...',
    ],
  },
  {
    id: 'gratitude',
    label: 'Gratitude & Savoring',
    desc: 'Anchor positive moments, subtle wins, and meaningful connections.',
    icon: HeartHandshake,
    placeholder: 'What small moment, person, or realization brought you genuine joy recently?',
    starterSuggestions: [
      'Three small things that went unexpectedly well this week...',
      'A teammate or friend whose support made a difference...',
      'A quiet moment of contentment today...',
    ],
  },
  {
    id: 'problem_solving',
    label: 'First-Principles Solving',
    desc: 'Deconstruct roadblocks, challenge assumptions, and uncover root causes.',
    icon: HelpCircle,
    placeholder: 'Describe a difficult friction point or challenge you are currently navigating...',
    starterSuggestions: [
      'Deconstructing a recurring bottleneck in our workflow...',
      'Analyzing why a specific habit is hard to maintain...',
      'Navigating differing expectations with a stakeholder...',
    ],
  },
];

const MULTI_TURN_SUGGESTIONS = [
  'Summarize the core takeaways into 3 concise bullet points',
  'What potential blind spots or cognitive biases might I have?',
  'Turn these ideas into 3 actionable next steps for this week',
  'Can you explore a contrarian or counter-intuitive perspective?',
];

export const JournalWorkspace: React.FC<JournalWorkspaceProps> = ({
  activeEntry,
  user,
  onSaveEntry,
  onCreateNewEntry,
  onStartNewEntry,
  isSaving,
  saveError,
  onBackToList,
}) => {
  const [selectedMode, setSelectedMode] = useState<ReflectionMode>('reflection');
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dialogue' | 'insights'>('dialogue');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync mode if activeEntry changes and focus input
  useEffect(() => {
    if (activeEntry) {
      setSelectedMode(activeEntry.mode);
    } else {
      // In new reflection mode, focus the input
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }, [activeEntry?.id]);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeEntry?.messages, isGenerating]);

  // Handle Copy text
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  // Submit Prompt Handler (either creates new entry or appends to active entry)
  const handleSubmit = async (e?: React.FormEvent, promptOverride?: string) => {
    if (e) e.preventDefault();
    const promptToSend = (promptOverride || inputText).trim();
    if (!promptToSend || isGenerating) return;

    setInputText('');
    setGenerationError(null);
    setIsGenerating(true);

    try {
      if (!activeEntry) {
        // Create brand new entry
        await onCreateNewEntry(selectedMode, promptToSend);
      } else {
        // Multi-turn continuation on existing entry
        const userMsg: ChatMessage = {
          id: `msg-${Date.now()}-user`,
          role: 'user',
          content: promptToSend,
          timestamp: Date.now(),
        };

        const updatedMessages = [...activeEntry.messages, userMsg];

        // Format history for backend
        const historyForApi = updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        // Call server-side Gemini API
        const response = await fetch('/api/gemini/reflect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: activeEntry.mode,
            prompt: promptToSend,
            history: historyForApi.slice(0, -1), // Prior messages
            contextTitle: activeEntry.title,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || `Generation failed with status ${response.status}`);
        }

        const data = await response.json();

        const modelMsg: ChatMessage = {
          id: `msg-${Date.now()}-model`,
          role: 'model',
          content: data.reply,
          timestamp: Date.now(),
        };

        const updatedEntry: JournalEntry = {
          ...activeEntry,
          messages: [...updatedMessages, modelMsg],
          summary: data.summary || activeEntry.summary,
          keyInsights: data.keyInsights?.length ? data.keyInsights : activeEntry.keyInsights,
          actionItems: data.actionItems?.length ? data.actionItems : activeEntry.actionItems,
          updatedAt: Date.now(),
        };

        await onSaveEntry(updatedEntry);
      }
    } catch (err: any) {
      console.error('Error during reflection flow:', err);
      setGenerationError(err.message || 'Failed to generate reflection. Please retry.');
    } finally {
      setIsGenerating(false);
    }
  };

  const currentModeConfig = MODES.find((m) => m.id === selectedMode) || MODES[0];

  return (
    <main id="journal-workspace-main" className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* Top Context Bar */}
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          {onBackToList && (
            <button
              id="btn-mobile-back-to-list"
              onClick={onBackToList}
              className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Back to reflections list"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {activeEntry ? (
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800 uppercase tracking-wider">
                  {activeEntry.mode.replace('_', ' ')}
                </span>
                <h2 className="text-sm font-semibold text-slate-900 line-clamp-1 max-w-[200px] sm:max-w-md">
                  {activeEntry.title}
                </h2>
              </div>
              <p className="text-[11px] text-slate-500">
                Created {new Date(activeEntry.createdAt).toLocaleString()} • {user.isGuest ? 'Local Preview & AI Active' : 'Cloud Firestore Synced'}
              </p>
            </div>
          ) : (
            <div>
              <h2 className="text-sm font-semibold text-slate-900">New Reflection Session</h2>
              <p className="text-[11px] text-slate-500">
                {user.isGuest ? 'Preview mode active • Select a mode to start conversation with Gemini.' : 'Select a mode, write your thoughts, and receive multi-turn Gemini reflections.'}
              </p>
            </div>
          )}
        </div>

        {/* Sync Status Badge & Action Controls */}
        <div className="flex items-center gap-2">
          {activeEntry && onStartNewEntry && (
            <button
              id="btn-workspace-new-session"
              onClick={onStartNewEntry}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              title="Start a fresh reflection session"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Session</span>
            </button>
          )}

          {isSaving ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <RotateCw className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              <span>{user.isGuest ? 'Saving...' : 'Saving...'}</span>
            </span>
          ) : saveError ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-red-600 font-medium">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Save Error</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{user.isGuest ? 'Saved Locally' : 'Synced to Firestore'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Container: Split into Conversation + Summary/Insights */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left/Center: Conversation & Entry Composer */}
        <div className="flex-1 flex flex-col h-full overflow-hidden border-r border-slate-200">
          {/* Scrollable Conversation Stream */}
          <div id="messages-container" className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {!activeEntry ? (
              /* Initial Setup / Mode Picker */
              <div className="max-w-2xl mx-auto space-y-6 pt-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Choose Reflection Objective:
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {MODES.map((m) => {
                      const Icon = m.icon;
                      const isSelected = selectedMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMode(m.id)}
                          className={`p-3.5 rounded-xl text-left border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1.5">
                            <Icon className={`h-4 w-4 ${isSelected ? 'text-indigo-100' : 'text-indigo-600'}`} />
                            <span className="text-xs font-semibold">{m.label}</span>
                          </div>
                          <p className={`text-[11px] leading-relaxed ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                            {m.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Starter Prompts */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                  <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <LightbulbIcon className="h-3.5 w-3.5 text-amber-500" />
                    <span>Inspiration Starters for {currentModeConfig.label}:</span>
                  </span>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {currentModeConfig.starterSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setInputText(suggestion)}
                        className="text-xs text-left bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        "{suggestion}"
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* Conversation Messages */
              <div className="max-w-3xl mx-auto space-y-5">
                {activeEntry.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isCopied = copiedMessageId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      id={`chat-message-${msg.id}`}
                      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="h-8 w-8 rounded-full bg-slate-900 text-indigo-400 flex items-center justify-center flex-shrink-0 mt-1 shadow-xs border border-slate-800">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}

                      <div
                        className={`group relative max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed shadow-xs ${
                          isUser
                            ? 'bg-[#eff6ff] text-slate-900 border border-blue-200/80 rounded-tr-xs'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs'
                        }`}
                      >
                        {/* Header for message */}
                        <div className="flex items-center justify-between gap-4 mb-2 pb-1 border-b border-slate-200/60 text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">
                            {isUser ? user.displayName || 'You' : 'Gemini 3.6 Flash'}
                          </span>
                          <div className="flex items-center gap-2">
                            <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <button
                              onClick={() => handleCopy(msg.content, msg.id)}
                              className="p-1 hover:bg-slate-200/50 rounded-md transition-colors cursor-pointer text-slate-400 hover:text-slate-700"
                              title="Copy text"
                            >
                              {isCopied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                            </button>
                          </div>
                        </div>

                        {/* Message Body with Markdown */}
                        {isUser ? (
                          <p className="whitespace-pre-wrap text-slate-800">{msg.content}</p>
                        ) : (
                          <div className="prose prose-sm max-w-none text-slate-800 prose-headings:text-slate-900 prose-strong:text-slate-900 prose-p:leading-relaxed prose-li:my-0.5">
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                        )}
                      </div>

                      {isUser && (
                        <div className="h-8 w-8 rounded-full bg-indigo-600 text-white font-semibold flex items-center justify-center flex-shrink-0 mt-1 text-xs shadow-xs">
                          {user.displayName ? user.displayName.charAt(0).toUpperCase() : <UserIcon className="h-4 w-4" />}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Loading Bubble */}
                {isGenerating && (
                  <div className="flex gap-3 justify-start">
                    <div className="h-8 w-8 rounded-full bg-slate-900 text-indigo-400 flex items-center justify-center flex-shrink-0 mt-1 animate-pulse">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="rounded-2xl rounded-tl-xs bg-white border border-slate-200 p-4 text-xs text-slate-600 shadow-xs flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      <span>Gemini is synthesizing your reflection with multi-model fallback...</span>
                    </div>
                  </div>
                )}

                {/* Error Banner */}
                {generationError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center justify-between">
                    <span>{generationError}</span>
                    <button
                      onClick={() => handleSubmit()}
                      className="inline-flex items-center gap-1 font-semibold text-red-900 underline hover:no-underline cursor-pointer"
                    >
                      <RotateCw className="h-3 w-3" /> Retry
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Quick Multi-Turn Suggestion Chips (when entry is active) */}
          {activeEntry && activeEntry.messages.length > 0 && !isGenerating && (
            <div className="px-4 py-2 bg-slate-100/70 border-t border-slate-200 flex items-center gap-2 overflow-x-auto scrollbar-none">
              <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-indigo-500" />
                <span>Next Prompts:</span>
              </span>
              {MULTI_TURN_SUGGESTIONS.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSubmit(undefined, suggestion)}
                  className="px-2.5 py-1 text-[11px] font-medium bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-full whitespace-nowrap transition-colors cursor-pointer"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {/* Bottom Input Area */}
          <div className="p-4 bg-white border-t border-slate-200">
            <form onSubmit={(e) => handleSubmit(e)} className="max-w-3xl mx-auto relative">
              <textarea
                ref={textareaRef}
                id="textarea-journal-prompt"
                rows={activeEntry ? 2 : 4}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={
                  activeEntry
                    ? "Reply to Gemini, ask for clarification, or expand your thoughts (Ctrl+Enter to send)..."
                    : currentModeConfig.placeholder
                }
                className="w-full rounded-xl border border-slate-300 p-3 pr-14 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 resize-none shadow-xs"
              />

              <button
                id="btn-submit-reflection"
                type="submit"
                disabled={!inputText.trim() || isGenerating}
                className="absolute right-3 bottom-3 inline-flex items-center justify-center h-8 w-8 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs cursor-pointer"
                title="Send Prompt (Ctrl + Enter)"
              >
                {isGenerating ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Sidebar: AI Summary & Structured Insights (for Active Entry) */}
        {activeEntry && (
          <div className="w-full md:w-80 lg:w-96 bg-white border-t md:border-t-0 md:border-l border-slate-200 flex flex-col h-auto md:h-full overflow-y-auto">
            <div className="p-4 border-b border-slate-200 bg-slate-50/70">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  <span>AI Reflection Synthesis</span>
                </h3>
                <span className="text-[10px] text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full font-medium">
                  Auto-Generated
                </span>
              </div>
            </div>

            <div className="p-4 space-y-5 flex-1">
              {/* Executive Summary */}
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-1.5 flex items-center gap-1">
                  <span>Executive Takeaway</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {activeEntry.summary || 'Gemini will compile an executive summary as your reflection develops.'}
                </p>
              </div>

              {/* Key Insights */}
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2 flex items-center gap-1">
                  <Lightbulb className="h-3.5 w-3.5 text-violet-600" />
                  <span>Key Mindset Insights</span>
                </h4>
                {activeEntry.keyInsights && activeEntry.keyInsights.length > 0 ? (
                  <ul className="space-y-1.5">
                    {activeEntry.keyInsights.map((insight, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-700 bg-violet-50/70 border border-violet-100 rounded-lg p-2.5 leading-relaxed"
                      >
                        {insight}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No specific insights generated yet.</p>
                )}
              </div>

              {/* Action Items */}
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2 flex items-center gap-1">
                  <ListTodo className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Actionable Next Steps</span>
                </h4>
                {activeEntry.actionItems && activeEntry.actionItems.length > 0 ? (
                  <ul className="space-y-1.5">
                    {activeEntry.actionItems.map((item, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-800 bg-emerald-50/70 border border-emerald-100 rounded-lg p-2.5 flex items-start gap-2"
                      >
                        <CheckSquare className="h-3.5 w-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No action items created yet.</p>
                )}
              </div>

              {/* Firestore Isolation Details */}
              <div className="mt-auto pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Owner Auth UID:</span>
                  <span className="font-mono text-[10px] text-slate-700 truncate max-w-[140px]">{user.uid}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Storage Path:</span>
                  <span className="font-mono text-[10px] text-slate-700">/users/{user.uid.slice(0, 6)}...</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
