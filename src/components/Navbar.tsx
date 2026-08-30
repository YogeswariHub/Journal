import React from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  LogOut, 
  Plus, 
  BookOpen, 
  Database, 
  Zap, 
  LogIn, 
  TrendingUp, 
  User, 
  MessageSquare,
  Settings
} from 'lucide-react';
import { UserProfile } from '../types';

export type ActiveAppTab = 'workspace' | 'insights';

interface NavbarProps {
  user: UserProfile | null;
  activeTab: ActiveAppTab;
  onTabChange: (tab: ActiveAppTab) => void;
  onSignOut: () => void;
  onNewEntry: () => void;
  onOpenSecurityModal: () => void;
  onOpenAccountModal: () => void;
  onSignInGoogle?: () => void;
  entriesCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeTab,
  onTabChange,
  onSignOut,
  onNewEntry,
  onOpenSecurityModal,
  onOpenAccountModal,
  onSignInGoogle,
  entriesCount,
}) => {
  const isGuest = user?.isGuest;

  return (
    <header id="app-header" className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => onTabChange('workspace')} 
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs group-hover:bg-indigo-700 transition-colors">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-slate-900">
                  Gemini Reflections
                </h1>
                {isGuest ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                    <Zap className="h-2.5 w-2.5 text-amber-600" />
                    <span>Preview</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                    <Database className="h-2.5 w-2.5 text-emerald-600" />
                    <span>Firestore</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Multi-Turn AI Thought Partner
              </p>
            </div>
          </button>
        </div>

        {/* Center Navigation Tabs (when logged in) */}
        {user && (
          <nav id="nav-primary-tabs" className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 text-xs">
            <button
              id="tab-btn-workspace"
              onClick={() => onTabChange('workspace')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === 'workspace'
                  ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Workspace</span>
            </button>

            <button
              id="tab-btn-insights"
              onClick={() => onTabChange('insights')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === 'insights'
                  ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Insights &amp; Goals</span>
            </button>
          </nav>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Security Rules Audit Trigger */}
          <button
            id="btn-security-rules-audit"
            onClick={onOpenSecurityModal}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            title="View Firestore Security Architecture"
          >
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            <span className="hidden md:inline">Security</span>
          </button>

          {user && (
            <>
              {/* If in Guest Mode, prompt to connect Google account */}
              {isGuest && onSignInGoogle && (
                <button
                  id="btn-nav-upgrade-google"
                  onClick={onSignInGoogle}
                  className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Connect Google</span>
                </button>
              )}

              {/* New Reflection Button */}
              <button
                id="btn-new-reflection"
                onClick={() => {
                  onTabChange('workspace');
                  onNewEntry();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-indigo-100" />
                <span className="hidden sm:inline">New Reflection</span>
              </button>

              {/* User Account / Profile Button (Clickable!) */}
              <button
                id="btn-account-profile"
                onClick={onOpenAccountModal}
                className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all text-left cursor-pointer group"
                title="Open Account & Settings"
              >
                {user.photoURL ? (
                  <img
                    id="user-avatar-image"
                    src={user.photoURL}
                    alt={user.displayName || 'User Avatar'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200">
                    {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div className="hidden xl:block text-left">
                  <p className="text-xs font-medium text-slate-900 max-w-[100px] truncate leading-tight group-hover:text-indigo-600 transition-colors">
                    {user.displayName || 'My Account'}
                  </p>
                  <p className="text-[10px] text-slate-500 max-w-[100px] truncate leading-tight">
                    {isGuest ? 'Preview Session' : 'Verified'}
                  </p>
                </div>
                <Settings className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 transition-colors hidden sm:block" />
              </button>

              {/* Direct Sign Out Button */}
              <button
                id="btn-sign-out"
                onClick={onSignOut}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                title={isGuest ? "Exit Preview Session" : "Sign Out"}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
