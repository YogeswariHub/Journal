import React, { useState } from 'react';
import { 
  User, 
  Mail, 
  ShieldCheck, 
  Database, 
  Download, 
  LogOut, 
  X, 
  Sparkles, 
  CheckCircle2, 
  Zap, 
  KeyRound, 
  FileText, 
  AlertCircle,
  LogIn,
  Layers,
  Copy,
  Check
} from 'lucide-react';
import { UserProfile, JournalEntry } from '../types';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  entries: JournalEntry[];
  onSignOut: () => void;
  onSignInGoogle?: () => void;
  onOpenSecurityModal: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  user,
  entries,
  onSignOut,
  onSignInGoogle,
  onOpenSecurityModal,
}) => {
  const [copiedUid, setCopiedUid] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  if (!isOpen || !user) return null;

  const isGuest = user.isGuest;

  const handleCopyUid = () => {
    if (user.uid) {
      navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    }
  };

  const handleExportJSON = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(entries, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `gemini-reflections-export-${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setExportMessage("JSON export downloaded successfully.");
      setTimeout(() => setExportMessage(null), 3000);
    } catch (e) {
      setExportMessage("Failed to export JSON.");
    }
  };

  const handleExportMarkdown = () => {
    try {
      let md = `# Gemini Reflections Journal Archive\n`;
      md += `**Exported on:** ${new Date().toLocaleString()}\n`;
      md += `**Account:** ${user.displayName || 'User'} (${user.email || 'Guest'})\n`;
      md += `**Total Entries:** ${entries.length}\n\n---\n\n`;

      entries.forEach((entry, idx) => {
        md += `## ${idx + 1}. ${entry.title}\n`;
        md += `- **Date:** ${new Date(entry.createdAt).toLocaleString()}\n`;
        md += `- **Mode:** ${entry.mode.toUpperCase()}\n`;
        if (entry.summary) {
          md += `- **Executive Takeaway:** ${entry.summary}\n`;
        }
        if (entry.keyInsights && entry.keyInsights.length > 0) {
          md += `\n### Key Mindset Insights\n`;
          entry.keyInsights.forEach((insight) => {
            md += `- ${insight}\n`;
          });
        }
        if (entry.actionItems && entry.actionItems.length > 0) {
          md += `\n### Action Items\n`;
          entry.actionItems.forEach((action) => {
            md += `- [ ] ${action}\n`;
          });
        }
        md += `\n### Conversation History\n`;
        entry.messages.forEach((msg) => {
          md += `**${msg.role === 'user' ? 'User' : 'Gemini 3.7 Flash'}:**\n${msg.content}\n\n`;
        });
        md += `\n---\n\n`;
      });

      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `gemini-reflections-${Date.now()}.md`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setExportMessage("Markdown archive downloaded successfully.");
      setTimeout(() => setExportMessage(null), 3000);
    } catch (e) {
      setExportMessage("Failed to export Markdown.");
    }
  };

  return (
    <div id="modal-account-settings" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-6 relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          id="btn-close-account-modal"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Avatar'}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-xl object-cover"
              />
            ) : (
              <User className="h-6 w-6" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                {user.displayName || 'Journal Account'}
              </h2>
              {isGuest ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                  <Zap className="h-3 w-3 text-amber-600" />
                  Preview Mode
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {isGuest ? 'Local Sandboxed Session' : user.email || 'Google Account Connected'}
            </p>
          </div>
        </div>

        {/* Guest Upgrade Banner (if in Preview Mode) */}
        {isGuest && onSignInGoogle && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-indigo-950 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Sync to Cloud Firestore</span>
                </h3>
                <p className="text-xs text-indigo-800 leading-relaxed">
                  You are currently exploring in Preview Mode. Connect your Google account to sync all your thoughts to Google Cloud Firestore across devices with owner-bound privacy.
                </p>
              </div>
              <button
                id="btn-modal-upgrade-google"
                onClick={() => {
                  onClose();
                  onSignInGoogle();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 transition-colors shrink-0 shadow-xs cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Connect Google</span>
              </button>
            </div>
          </div>
        )}

        {/* Account Details & Metadata */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Account &amp; Security Credentials
          </h3>
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 divide-y divide-slate-100 text-xs">
            <div className="p-3 flex items-center justify-between">
              <span className="text-slate-600 flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-slate-400" />
                Full Name:
              </span>
              <span className="font-medium text-slate-900">{user.displayName || 'Explorer'}</span>
            </div>
            <div className="p-3 flex items-center justify-between">
              <span className="text-slate-600 flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Email:
              </span>
              <span className="font-medium text-slate-900">{user.email || 'guest@preview.dev'}</span>
            </div>
            <div className="p-3 flex items-center justify-between">
              <span className="text-slate-600 flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                Firebase Auth UID:
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-slate-700 truncate max-w-[160px]">
                  {user.uid}
                </span>
                <button
                  onClick={handleCopyUid}
                  className="p-1 hover:bg-slate-200/60 rounded-md transition-colors cursor-pointer text-slate-500"
                  title="Copy UID"
                >
                  {copiedUid ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            </div>
            <div className="p-3 flex items-center justify-between">
              <span className="text-slate-600 flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-slate-400" />
                Storage Engine:
              </span>
              <span className="font-medium text-slate-900">
                {isGuest ? 'Local Cache (AI-Enabled)' : 'Cloud Firestore'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between">
              <span className="text-slate-600 flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                Total Reflections:
              </span>
              <span className="font-semibold text-slate-900">{entries.length} entries</span>
            </div>
          </div>
        </div>

        {/* Data Portability & Export */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Data Portability &amp; Backups
            </h3>
            {exportMessage && (
              <span className="text-xs text-emerald-600 font-medium animate-fade-in">
                {exportMessage}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              id="btn-export-json"
              onClick={handleExportJSON}
              disabled={entries.length === 0}
              className="flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-medium text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
            >
              <Download className="h-4 w-4 text-indigo-600" />
              <span>Export Raw JSON</span>
            </button>
            <button
              id="btn-export-markdown"
              onClick={handleExportMarkdown}
              disabled={entries.length === 0}
              className="flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-medium text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
            >
              <FileText className="h-4 w-4 text-violet-600" />
              <span>Export Markdown Archive</span>
            </button>
          </div>
        </div>

        {/* Security & Action Footer */}
        <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={() => {
              onClose();
              onOpenSecurityModal();
            }}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Inspect Security Rules</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              id="btn-account-modal-sign-out"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isGuest ? 'Exit Session' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
