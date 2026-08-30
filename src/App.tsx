import React, { useState, useEffect } from 'react';
import { Navbar, ActiveAppTab } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { JournalList } from './components/JournalList';
import { JournalWorkspace } from './components/JournalWorkspace';
import { InsightsDashboard } from './components/InsightsDashboard';
import { AccountModal } from './components/AccountModal';
import { SecurityBadgeModal } from './components/SecurityBadgeModal';
import { Toast, ToastMessage } from './components/Toast';
import { 
  signInWithGoogle, 
  logout, 
  subscribeToAuth, 
  subscribeToUserEntries, 
  saveJournalEntry, 
  deleteJournalEntry,
  createGuestUser,
  loadPreviewEntries,
  savePreviewEntries,
} from './lib/firebase';
import { UserProfile, JournalEntry, ReflectionMode, ChatMessage } from './types';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveAppTab>('workspace');
  const [mobileView, setMobileView] = useState<'list' | 'workspace'>('workspace');

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [isEntriesLoading, setIsEntriesLoading] = useState(false);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Helper to add toast messages
  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Subscribe to Firebase Auth State
  useEffect(() => {
    const unsubscribe = subscribeToAuth((fbUser) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: fbUser.displayName,
          photoURL: fbUser.photoURL,
          isGuest: false,
        });
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to User's Firestore Entries when authenticated (or load local if guest)
  useEffect(() => {
    if (!user) {
      setEntries([]);
      setSelectedEntryId(null);
      return;
    }

    if (user.isGuest) {
      const previewData = loadPreviewEntries();
      setEntries(previewData);
      setIsEntriesLoading(false);
      return;
    }

    setIsEntriesLoading(true);
    const unsubscribe = subscribeToUserEntries(
      user.uid,
      (fetchedEntries) => {
        setEntries(fetchedEntries);
        setIsEntriesLoading(false);
      },
      (error) => {
        console.error('Failed to subscribe to entries:', error);
        setSaveError(error.message);
        setIsEntriesLoading(false);
        addToast('error', 'Error syncing with Firestore. Please check permissions.');
      }
    );

    return () => unsubscribe();
  }, [user?.uid, user?.isGuest]);

  // Enter Preview / Demo Mode
  const handleEnterPreviewMode = () => {
    const guest = createGuestUser();
    setUser(guest);
    const previewData = loadPreviewEntries();
    setEntries(previewData);
    if (previewData.length > 0) {
      setSelectedEntryId(previewData[0].id);
    }
    setActiveTab('workspace');
    setMobileView('workspace');
    addToast('info', 'Interactive Preview Mode Active. All Gemini AI features are fully operational!');
  };

  // Sign In Handler
  const handleSignIn = async () => {
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      const profile = await signInWithGoogle();
      setUser({ ...profile, isGuest: false });
      addToast('success', `Welcome back, ${profile.displayName || 'Friend'}!`);
    } catch (err: any) {
      console.error('Sign-in error:', err);
      const isPopupError = err?.code === 'auth/popup-blocked' || 
                           err?.code === 'auth/popup-closed-by-user' ||
                           err?.message?.includes('popup');
      const message = isPopupError
        ? 'Sign-in popup was blocked or closed. You can explore in Instant Preview Mode or open the app in a new tab.'
        : err?.message || 'Failed to authenticate with Google.';
      setAuthError(message);
      addToast('error', message);
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Sign Out Handler
  const handleSignOut = async () => {
    try {
      if (!user?.isGuest) {
        await logout();
      }
      setUser(null);
      setSelectedEntryId(null);
      setEntries([]);
      setActiveTab('workspace');
      setIsAccountModalOpen(false);
      addToast('info', 'You have been signed out.');
    } catch (err: any) {
      console.error('Sign out error:', err);
      addToast('error', 'Failed to sign out cleanly.');
    }
  };

  // Create New Entry Handler
  const handleCreateNewEntry = async (mode: ReflectionMode, prompt: string) => {
    if (!user) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      // Step 1: Call resilient Gemini backend to generate reflection
      const reflectRes = await fetch('/api/gemini/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, mode }),
      });

      if (!reflectRes.ok) {
        const errJson = await reflectRes.json().catch(() => ({}));
        throw new Error(errJson.error || `Reflection generation failed with status ${reflectRes.status}`);
      }

      const reflectData = await reflectRes.json();

      // Step 2: Auto-generate a descriptive title for this session
      let entryTitle = `${mode.replace('_', ' ').toUpperCase()} - ${new Date().toLocaleDateString()}`;
      try {
        const titleRes = await fetch('/api/gemini/title', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt }),
        });
        if (titleRes.ok) {
          const titleData = await titleRes.json();
          if (titleData.title) {
            entryTitle = titleData.title;
          }
        }
      } catch (tErr) {
        console.warn('Could not auto-generate title, using default:', tErr);
      }

      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}-user`,
        role: 'user',
        content: prompt,
        timestamp: Date.now(),
      };

      const modelMessage: ChatMessage = {
        id: `msg-${Date.now()}-model`,
        role: 'model',
        content: reflectData.reply,
        timestamp: Date.now() + 1,
      };

      const entryId = `entry-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      const newEntry: JournalEntry = {
        id: entryId,
        userId: user.uid,
        title: entryTitle,
        mode,
        initialPrompt: prompt,
        messages: [userMessage, modelMessage],
        summary: reflectData.summary || '',
        keyInsights: reflectData.keyInsights || [],
        actionItems: reflectData.actionItems || [],
        tags: [mode],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Step 3: Persist to storage (Firestore if authenticated, localStorage if preview)
      if (user.isGuest) {
        const updated = [newEntry, ...entries];
        setEntries(updated);
        savePreviewEntries(updated);
        setSelectedEntryId(entryId);
        setMobileView('workspace');
        addToast('success', 'Reflection generated and saved locally.');
      } else {
        await saveJournalEntry(newEntry);
        setSelectedEntryId(entryId);
        setMobileView('workspace');
        addToast('success', 'Reflection saved to your private Firestore database.');
      }
    } catch (err: any) {
      console.error('Failed to create and save entry:', err);
      setSaveError(err.message || 'Failed to save reflection.');
      addToast('error', `Save failed: ${err.message || 'Please retry.'}`);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  // Save / Update Entry Handler
  const handleSaveEntry = async (entry: JournalEntry) => {
    if (!user) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      if (user.isGuest) {
        const updated = entries.map((e) => (e.id === entry.id ? entry : e));
        setEntries(updated);
        savePreviewEntries(updated);
        addToast('success', 'Reflection updated.');
      } else {
        await saveJournalEntry(entry);
        addToast('success', 'Changes updated in Firestore.');
      }
    } catch (err: any) {
      console.error('Failed to update entry:', err);
      setSaveError(err.message || 'Failed to update entry.');
      addToast('error', `Failed to sync: ${err.message}`);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Entry Handler
  const handleDeleteEntry = async (entryId: string) => {
    if (!user) return;
    try {
      if (user.isGuest) {
        const updated = entries.filter((e) => e.id !== entryId);
        setEntries(updated);
        savePreviewEntries(updated);
        if (selectedEntryId === entryId) {
          setSelectedEntryId(updated[0]?.id || null);
        }
        addToast('info', 'Reflection removed.');
      } else {
        await deleteJournalEntry(user.uid, entryId);
        if (selectedEntryId === entryId) {
          setSelectedEntryId(null);
        }
        addToast('info', 'Reflection removed from your Firestore.');
      }
    } catch (err: any) {
      console.error('Failed to delete entry:', err);
      addToast('error', 'Failed to delete reflection.');
    }
  };

  const activeEntry = entries.find((e) => e.id === selectedEntryId) || null;

  return (
    <div id="app-root" className="flex flex-col h-screen bg-[#f8fafc] font-sans text-slate-900 overflow-hidden">
      {/* Top Navbar with Tab Navigation & Profile Access */}
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSignOut={handleSignOut}
        onNewEntry={() => {
          setSelectedEntryId(null);
          setMobileView('workspace');
        }}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        onOpenAccountModal={() => setIsAccountModalOpen(true)}
        onSignInGoogle={handleSignIn}
        entriesCount={entries.length}
      />

      {/* Main Viewport */}
      <div className="flex-1 flex overflow-hidden">
        {isAuthLoading ? (
          <div className="flex-1 flex items-center justify-center bg-slate-50">
            <div className="text-center space-y-3">
              <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent mx-auto" />
              <p className="text-xs font-medium text-slate-600">Verifying secure authentication...</p>
            </div>
          </div>
        ) : !user ? (
          <LandingPage
            onSignIn={handleSignIn}
            onEnterPreviewMode={handleEnterPreviewMode}
            isLoading={isAuthLoading}
            errorMessage={authError}
            onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
          />
        ) : activeTab === 'insights' ? (
          /* Insights & Analytics View */
          <InsightsDashboard
            entries={entries}
            onSelectEntry={(entry) => {
              setSelectedEntryId(entry.id);
              setActiveTab('workspace');
              setMobileView('workspace');
            }}
            onNewEntry={() => {
              setSelectedEntryId(null);
              setActiveTab('workspace');
              setMobileView('workspace');
            }}
          />
        ) : (
          /* Workspace View: Split Sidebar + Conversation */
          <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
            {/* Left Sidebar: Past Reflections List */}
            <div className={`${mobileView === 'workspace' ? 'hidden md:flex' : 'flex'} flex-col h-full w-full md:w-80 lg:w-96 flex-shrink-0`}>
              <JournalList
                entries={entries}
                selectedEntryId={selectedEntryId}
                onSelectEntry={(entry) => {
                  setSelectedEntryId(entry.id);
                  setMobileView('workspace');
                }}
                onDeleteEntry={handleDeleteEntry}
                onNewEntry={() => {
                  setSelectedEntryId(null);
                  setMobileView('workspace');
                }}
                isLoading={isEntriesLoading}
              />
            </div>

            {/* Right/Center: Active Reflection Workspace */}
            <div className={`${mobileView === 'list' ? 'hidden md:flex' : 'flex'} flex-1 flex-col h-full overflow-hidden`}>
              <JournalWorkspace
                activeEntry={activeEntry}
                user={user}
                onSaveEntry={handleSaveEntry}
                onCreateNewEntry={handleCreateNewEntry}
                onStartNewEntry={() => {
                  setSelectedEntryId(null);
                  setMobileView('workspace');
                }}
                isSaving={isSaving}
                saveError={saveError}
                onBackToList={() => setMobileView('list')}
              />
            </div>
          </div>
        )}
      </div>

      {/* Account Settings & Credentials Modal */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        user={user}
        entries={entries}
        onSignOut={handleSignOut}
        onSignInGoogle={handleSignIn}
        onOpenSecurityModal={() => {
          setIsAccountModalOpen(false);
          setIsSecurityModalOpen(true);
        }}
      />

      {/* Security Architecture & Firestore Isolation Modal */}
      <SecurityBadgeModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />

      {/* Notification Toasts */}
      <Toast toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
