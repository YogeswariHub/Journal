import React, { useState } from 'react';
import { 
  Sparkles, 
  Lightbulb, 
  CheckSquare, 
  HeartHandshake, 
  HelpCircle, 
  Calendar, 
  TrendingUp, 
  Layers, 
  ArrowRight,
  CheckCircle2,
  Tag,
  Clock,
  BookOpen
} from 'lucide-react';
import { JournalEntry, ReflectionMode } from '../types';

interface InsightsDashboardProps {
  entries: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
}

const MODE_CONFIG: Record<ReflectionMode, { label: string; icon: any; color: string; border: string }> = {
  reflection: { label: 'General Reflection', icon: Sparkles, color: 'text-indigo-600 bg-indigo-50', border: 'border-indigo-100' },
  brainstorm: { label: 'Creative Brainstorming', icon: Lightbulb, color: 'text-violet-600 bg-violet-50', border: 'border-violet-100' },
  action_plan: { label: 'Action & Execution', icon: CheckSquare, color: 'text-blue-600 bg-blue-50', border: 'border-blue-100' },
  gratitude: { label: 'Gratitude & Wellness', icon: HeartHandshake, color: 'text-rose-600 bg-rose-50', border: 'border-rose-100' },
  problem_solving: { label: 'First-Principles Solving', icon: HelpCircle, color: 'text-emerald-600 bg-emerald-50', border: 'border-emerald-100' },
};

export const InsightsDashboard: React.FC<InsightsDashboardProps> = ({
  entries,
  onSelectEntry,
  onNewEntry,
}) => {
  const [completedActions, setCompletedActions] = useState<Record<string, boolean>>({});

  // Compute aggregate statistics
  const totalEntries = entries.length;
  const totalMessages = entries.reduce((acc, curr) => acc + curr.messages.length, 0);
  
  // Aggregate all action items
  const allActionItems: { id: string; text: string; entryTitle: string; entryId: string }[] = [];
  const allInsights: { id: string; text: string; entryTitle: string; entryId: string; mode: ReflectionMode }[] = [];

  entries.forEach((entry) => {
    if (entry.actionItems) {
      entry.actionItems.forEach((action, idx) => {
        allActionItems.push({
          id: `${entry.id}-action-${idx}`,
          text: action,
          entryTitle: entry.title,
          entryId: entry.id,
        });
      });
    }
    if (entry.keyInsights) {
      entry.keyInsights.forEach((insight, idx) => {
        allInsights.push({
          id: `${entry.id}-insight-${idx}`,
          text: insight,
          entryTitle: entry.title,
          entryId: entry.id,
          mode: entry.mode,
        });
      });
    }
  });

  // Mode distribution
  const modeCounts: Record<ReflectionMode, number> = {
    reflection: 0,
    brainstorm: 0,
    action_plan: 0,
    gratitude: 0,
    problem_solving: 0,
  };

  entries.forEach((entry) => {
    if (modeCounts[entry.mode] !== undefined) {
      modeCounts[entry.mode] += 1;
    }
  });

  const toggleAction = (id: string) => {
    setCompletedActions((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div id="insights-dashboard" className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6 lg:p-8 space-y-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-xs font-semibold text-indigo-700 uppercase tracking-wider">
                Overview &amp; Trends
              </span>
              <h2 className="text-xl font-semibold text-slate-900">
                Insights &amp; Reflection Analytics
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Synthesized takeaways, mindset breakthroughs, and actionable goals extracted by Gemini.
            </p>
          </div>

          <button
            onClick={onNewEntry}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Start New Reflection</span>
          </button>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs">
              <span>Total Reflections</span>
              <BookOpen className="h-4 w-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-semibold text-slate-900">{totalEntries}</p>
            <p className="text-[11px] text-slate-400">Stored in private archive</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs">
              <span>Dialogue Exchanges</span>
              <Layers className="h-4 w-4 text-violet-600" />
            </div>
            <p className="text-2xl font-semibold text-slate-900">{totalMessages}</p>
            <p className="text-[11px] text-slate-400">Multi-turn Gemini turns</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs">
              <span>Mindset Breakthroughs</span>
              <Lightbulb className="h-4 w-4 text-amber-500" />
            </div>
            <p className="text-2xl font-semibold text-slate-900">{allInsights.length}</p>
            <p className="text-[11px] text-slate-400">AI-extracted insights</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs">
              <span>Action Items Roadmap</span>
              <CheckSquare className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-semibold text-slate-900">{allActionItems.length}</p>
            <p className="text-[11px] text-slate-400">
              {Object.values(completedActions).filter(Boolean).length} completed
            </p>
          </div>
        </div>

        {/* Reflection Mode Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            <span>Reflection Mode Distribution</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {(Object.keys(MODE_CONFIG) as ReflectionMode[]).map((modeKey) => {
              const config = MODE_CONFIG[modeKey];
              const Icon = config.icon;
              const count = modeCounts[modeKey] || 0;
              const percentage = totalEntries > 0 ? Math.round((count / totalEntries) * 100) : 0;

              return (
                <div
                  key={modeKey}
                  className={`rounded-xl border ${config.border} p-3 space-y-2 bg-slate-50/50`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className={`p-1.5 rounded-lg ${config.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-xs font-medium text-slate-800 line-clamp-1">{config.label}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-semibold text-slate-900">{count}</span>
                    <span className="text-[11px] text-slate-500 font-medium">{percentage}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2-Column Split: Action Roadmap & Key Mindset Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Action Items Roadmap */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 text-emerald-600" />
                <span>Aggregated Action Roadmap ({allActionItems.length})</span>
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-96 pr-1">
              {allActionItems.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-8 text-center">
                  No action items extracted yet. Generate a reflection to build your roadmap!
                </p>
              ) : (
                allActionItems.map((item) => {
                  const isDone = !!completedActions[item.id];
                  const relatedEntry = entries.find((e) => e.id === item.entryId);

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all text-xs flex items-start gap-3 ${
                        isDone
                          ? 'bg-slate-50 border-slate-200 opacity-60 line-through text-slate-500'
                          : 'bg-emerald-50/50 border-emerald-100 text-slate-800'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleAction(item.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <div className="flex-1 space-y-1">
                        <p className="leading-relaxed">{item.text}</p>
                        {relatedEntry && (
                          <button
                            onClick={() => onSelectEntry(relatedEntry)}
                            className="text-[10px] text-slate-500 hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
                          >
                            <span>From: {item.entryTitle}</span>
                            <ArrowRight className="h-2.5 w-2.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Key Mindset Insights */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4 text-violet-600" />
                <span>Mindset Breakthroughs Archive ({allInsights.length})</span>
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-96 pr-1">
              {allInsights.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-8 text-center">
                  No insights generated yet. Start a reflection with Gemini to extract key thoughts.
                </p>
              ) : (
                allInsights.map((insight) => {
                  const relatedEntry = entries.find((e) => e.id === insight.entryId);

                  return (
                    <div
                      key={insight.id}
                      className="p-3 rounded-xl border border-violet-100 bg-violet-50/50 text-xs text-slate-800 space-y-1.5"
                    >
                      <p className="leading-relaxed font-normal">{insight.text}</p>
                      {relatedEntry && (
                        <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500">
                          <span className="capitalize">{insight.mode.replace('_', ' ')}</span>
                          <button
                            onClick={() => onSelectEntry(relatedEntry)}
                            className="hover:text-violet-700 flex items-center gap-1 cursor-pointer font-medium"
                          >
                            <span>View Discussion</span>
                            <ArrowRight className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
