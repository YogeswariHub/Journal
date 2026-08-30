import React, { useState } from 'react';
import { 
  Search, 
  Trash2, 
  MessageSquare, 
  Calendar, 
  Tag, 
  Sparkles,
  Lightbulb,
  CheckSquare,
  HeartHandshake,
  HelpCircle,
  Clock,
  Plus
} from 'lucide-react';
import { JournalEntry, ReflectionMode } from '../types';

interface JournalListProps {
  entries: JournalEntry[];
  selectedEntryId: string | null;
  onSelectEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onNewEntry?: () => void;
  isLoading: boolean;
}

const MODE_META: Record<ReflectionMode, { label: string; icon: any; color: string }> = {
  reflection: { label: 'Reflection', icon: Sparkles, color: 'bg-indigo-50 text-indigo-700 border border-indigo-100' },
  brainstorm: { label: 'Brainstorm', icon: Lightbulb, color: 'bg-violet-50 text-violet-700 border border-violet-100' },
  action_plan: { label: 'Action Plan', icon: CheckSquare, color: 'bg-blue-50 text-blue-700 border border-blue-100' },
  gratitude: { label: 'Gratitude', icon: HeartHandshake, color: 'bg-rose-50 text-rose-700 border border-rose-100' },
  problem_solving: { label: 'Problem Solving', icon: HelpCircle, color: 'bg-emerald-50 text-emerald-700 border border-emerald-100' },
};

export const JournalList: React.FC<JournalListProps> = ({
  entries,
  selectedEntryId,
  onSelectEntry,
  onDeleteEntry,
  onNewEntry,
  isLoading,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [entryToDelete, setEntryToDelete] = useState<string | null>(null);

  // Filter and search entries
  const filteredEntries = entries.filter((entry) => {
    const matchesFilter = selectedFilter === 'all' || entry.mode === selectedFilter;
    const matchesSearch =
      searchQuery.trim() === '' ||
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.initialPrompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (entry.summary && entry.summary.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <aside id="journal-sidebar" className="flex flex-col h-full bg-white border-r border-slate-200 w-full md:w-80 lg:w-96 flex-shrink-0">
      {/* Search and Filters Header */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            <span>Past Reflections</span>
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
              {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
            </span>
            {onNewEntry && (
              <button
                id="btn-sidebar-new-reflection"
                onClick={onNewEntry}
                className="inline-flex items-center gap-1 text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded-lg transition-colors shadow-xs cursor-pointer"
                title="Start a new reflection"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="input-search-reflections"
            type="text"
            placeholder="Search past thoughts or summaries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 text-slate-900 placeholder:text-slate-400"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setSelectedFilter('all')}
            className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {(Object.keys(MODE_META) as ReflectionMode[]).map((modeKey) => (
            <button
              key={modeKey}
              onClick={() => setSelectedFilter(modeKey)}
              className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedFilter === modeKey
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {MODE_META[modeKey].label}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div id="entries-scroll-container" className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
        {isLoading && entries.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-400 border-t-transparent mx-auto mb-2" />
            Loading your private journal...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-8 text-center text-slate-500 space-y-2">
            <Tag className="h-6 w-6 mx-auto text-slate-400 opacity-60" />
            <p className="text-xs font-medium text-slate-700">No reflections found</p>
            <p className="text-[11px] text-slate-500">
              {searchQuery ? 'Try a different search term' : 'Start your first reflection to save it here.'}
            </p>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isSelected = entry.id === selectedEntryId;
            const meta = MODE_META[entry.mode] || MODE_META.reflection;
            const Icon = meta.icon;

            return (
              <div
                key={entry.id}
                id={`journal-item-${entry.id}`}
                onClick={() => onSelectEntry(entry)}
                className={`group relative rounded-xl p-3 text-left transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-200 shadow-xs'
                    : 'bg-white hover:bg-slate-50 border-transparent hover:border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${meta.color}`}>
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="h-2.5 w-2.5" />
                      {formatDate(entry.createdAt)}
                    </span>

                    {/* Delete Trigger */}
                    <button
                      id={`btn-delete-entry-${entry.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEntryToDelete(entry.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all cursor-pointer"
                      title="Delete Entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Entry Title */}
                <h3 className="mt-1.5 text-xs font-semibold text-slate-900 line-clamp-1">
                  {entry.title || 'Untitled Reflection'}
                </h3>

                {/* Preview text */}
                <p className="mt-1 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                  {entry.summary || entry.initialPrompt}
                </p>

                {/* Footer metadata */}
                <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3 text-slate-400" />
                    {entry.messages?.length || 0} messages
                  </span>
                  {entry.actionItems && entry.actionItems.length > 0 && (
                    <span className="text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-sm font-medium">
                      {entry.actionItems.length} actions
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {entryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl border border-slate-200 space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">Delete this reflection?</h4>
            <p className="text-xs text-slate-600">
              This will permanently delete this conversation and its AI insights from Cloud Firestore.
            </p>
            <div className="flex justify-end gap-2">
              <button
                id="btn-cancel-delete"
                onClick={() => setEntryToDelete(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-confirm-delete"
                onClick={() => {
                  if (entryToDelete) {
                    onDeleteEntry(entryToDelete);
                    setEntryToDelete(null);
                  }
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
