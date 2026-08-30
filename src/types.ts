export type ReflectionMode = 'reflection' | 'brainstorm' | 'action_plan' | 'gratitude' | 'problem_solving';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  mode: ReflectionMode;
  initialPrompt: string;
  messages: ChatMessage[];
  summary?: string;
  keyInsights?: string[];
  actionItems?: string[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isGuest?: boolean;
}

export interface GenerateReflectionRequest {
  mode: ReflectionMode;
  prompt: string;
  history?: Array<{
    role: 'user' | 'model';
    content: string;
  }>;
  contextTitle?: string;
}

export interface GenerateReflectionResponse {
  reply: string;
  summary?: string;
  keyInsights?: string[];
  actionItems?: string[];
  modelUsed: string;
}
