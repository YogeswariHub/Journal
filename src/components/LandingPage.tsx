import React from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  Lock, 
  Database, 
  Bot, 
  ArrowRight, 
  CheckCircle2, 
  FileText,
  Layers,
  KeyRound,
  Zap,
  ExternalLink
} from 'lucide-react';

interface LandingPageProps {
  onSignIn: () => void;
  onEnterPreviewMode: () => void;
  isLoading: boolean;
  errorMessage: string | null;
  onOpenSecurityModal: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSignIn,
  onEnterPreviewMode,
  isLoading,
  errorMessage,
  onOpenSecurityModal,
}) => {
  return (
    <div id="landing-page" className="min-h-[calc(100vh-65px)] bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Error Notification if Auth fails (e.g. iframe popup restrictions) */}
        {errorMessage && (
          <div
            id="auth-error-banner"
            className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 shadow-xs"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-amber-950">Authentication Notice:</span>
                  <span>{errorMessage}</span>
                </div>
                <p className="text-xs text-amber-800">
                  Note: Embedded iframe previews can restrict popup windows. You can use <strong>Instant Preview Mode</strong> to test 100% of the AI reflection and workspace features immediately!
                </p>
              </div>
              <button
                id="btn-error-banner-preview"
                onClick={onEnterPreviewMode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 transition-colors shrink-0 cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Enter Preview Mode</span>
              </button>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-slate-700 shadow-xs mb-6">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            <span>Secure Firebase Authentication &amp; Firestore Isolation</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-slate-900 leading-tight">
            Reflect deeper. Brainstorm with clarity.
            <span className="block text-slate-600 font-normal text-2xl sm:text-3xl mt-2">
              Powered by Gemini 3.7 Flash &amp; Cloud Firestore
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            A private, multi-turn reflective journal where AI acts as your constructive thought partner. 
            All reflections, chat threads, and generated insights are strictly isolated to your verified account.
          </p>

          {/* Primary Call to Actions */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            {/* Google Sign-In */}
            <button
              id="btn-google-sign-in"
              onClick={onSignIn}
              disabled={isLoading}
              className="inline-flex items-center gap-3 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-medium text-white shadow-xs hover:bg-indigo-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-400 disabled:opacity-60 transition-all cursor-pointer"
            >
              {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>{isLoading ? 'Authenticating...' : 'Sign in with Google'}</span>
              <ArrowRight className="h-4 w-4 text-indigo-200" />
            </button>

            {/* Instant Preview Mode button */}
            <button
              id="btn-instant-preview"
              onClick={onEnterPreviewMode}
              className="inline-flex items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-5 py-3.5 text-sm font-medium text-indigo-900 hover:bg-indigo-100 transition-colors cursor-pointer shadow-xs"
            >
              <Zap className="h-4 w-4 text-indigo-600" />
              <span>Explore Instant Preview</span>
            </button>

            {/* Security Audit Modal Trigger */}
            <button
              id="btn-explore-security"
              onClick={onOpenSecurityModal}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
            >
              <Lock className="h-4 w-4 text-slate-500" />
              <span>Security Architecture</span>
            </button>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-4 border border-indigo-100">
              <Bot className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Multi-Turn Gemini Dialogue</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Engage in rich iterative conversations. Ask Gemini to identify underlying assumptions, summarize key lessons, or formulate actionable next steps.
            </p>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4 border border-emerald-100">
              <Database className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Isolated Firestore Records</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Every prompt, synthesis, and reflection is saved in your authenticated document path (<code>/users/{'{userId}'}/interactions</code>) guarded by Firestore security rules.
            </p>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 mb-4 border border-slate-200">
              <KeyRound className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">Zero Password Exposure</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Authenticated purely via Federated Google Sign-In. No plaintext passwords or risky credential databases stored within the application code.
            </p>
          </div>
        </div>

        {/* Security & Resilience Compliance Strip */}
        <div className="mt-12 rounded-2xl border border-slate-800 bg-slate-900 text-slate-200 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Production Security Directives Verified
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">
                Owner-bound Firestore path security • Secret Manager API protection • Multi-model Gemini fallback ladder
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onEnterPreviewMode}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer border border-slate-700"
              >
                <Zap className="h-3.5 w-3.5 text-indigo-400" />
                <span>Instant Demo</span>
              </button>
              <button
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-400 transition-colors cursor-pointer"
              >
                <span>Sign In with Google</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
