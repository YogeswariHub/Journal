import React from 'react';
import { X, ShieldCheck, Lock, Database, KeyRound, Cpu, CheckCircle } from 'lucide-react';

interface SecurityBadgeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityBadgeModal: React.FC<SecurityBadgeModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div id="modal-security-architecture" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-6 relative max-h-[90vh] overflow-y-auto">
        <button
          id="btn-close-security-modal"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Security Architecture &amp; Data Isolation</h2>
            <p className="text-xs text-slate-500">
              Verified safeguards according to OWASP standards &amp; Cloud Firestore security rules.
            </p>
          </div>
        </div>

        {/* 5 Threat Zones Summary */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            The 5 Agentic Threat Zones &amp; Countermeasures
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Zone 1 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-1">
              <div className="flex items-center gap-2 text-slate-900 font-medium text-xs">
                <Lock className="h-4 w-4 text-emerald-600" />
                <span>1. Input Surfaces</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Strict client &amp; server sanitization. Character bounds on journal input to prevent buffer inflation and malformed payloads.
              </p>
            </div>

            {/* Zone 2 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-1">
              <div className="flex items-center gap-2 text-slate-900 font-medium text-xs">
                <Cpu className="h-4 w-4 text-violet-600" />
                <span>2. Planning &amp; AI Reasoning</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Indirect prompt injection defense: user journal text is encapsulated as conversational context, not executable instructions.
              </p>
            </div>

            {/* Zone 3 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-1">
              <div className="flex items-center gap-2 text-slate-900 font-medium text-xs">
                <KeyRound className="h-4 w-4 text-indigo-600" />
                <span>3. Server &amp; Secret Isolation</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Gemini API Key is stored strictly server-side via Secret Manager / environment variables. Zero browser exposure.
              </p>
            </div>

            {/* Zone 4 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-1">
              <div className="flex items-center gap-2 text-slate-900 font-medium text-xs">
                <Database className="h-4 w-4 text-blue-600" />
                <span>4. Memory &amp; Firestore Isolation</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Owner-bound paths (<code>/users/{'{userId}'}/interactions</code>). Non-owners are denied access by security rules.
              </p>
            </div>
          </div>
        </div>

        {/* Live Active Firestore Security Rule Definition */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Deployed Firestore Security Rules (firestore.rules)
          </h3>
          <pre className="rounded-xl bg-slate-900 text-slate-200 p-4 text-[11px] font-mono overflow-x-auto border border-slate-800">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User profile document isolated to owner
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // User interactions and multi-turn reflections isolated to owner
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}`}
          </pre>
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close Overview
          </button>
        </div>
      </div>
    </div>
  );
};
