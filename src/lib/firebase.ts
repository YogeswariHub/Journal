import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut as fbSignOut,
  onAuthStateChanged,
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy,
  updateDoc
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { JournalEntry, UserProfile } from '../types';

// Initialize Firebase App instance safely
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Initialize Firestore using specified database ID if available
export const db = firebaseConfig.firestoreDatabaseId 
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Strict Undefined-Stripping Utility to ensure zero crash payload hygiene
export function sanitizePayload<T>(data: T): T {
  return JSON.parse(JSON.stringify(data, (key, value) => {
    return value === undefined ? null : value;
  }));
}

// Preview Mode / Guest User Helpers
const PREVIEW_STORAGE_KEY = 'gemini_reflections_preview_entries';

export function createGuestUser(): UserProfile {
  return {
    uid: 'guest-preview-user',
    displayName: 'Preview Explorer',
    email: 'guest@preview.dev',
    photoURL: null,
    isGuest: true,
  };
}

export function getInitialSeedEntries(): JournalEntry[] {
  return [
    {
      id: 'seed-entry-mindful-morning',
      userId: 'guest-preview-user',
      title: 'Building a Mindful Morning Container',
      mode: 'reflection',
      initialPrompt: 'I want to build a mindful morning routine that replaces morning phone doomscrolling with quiet intentionality.',
      messages: [
        {
          id: 'seed-msg-1',
          role: 'user',
          content: 'I want to build a mindful morning routine that replaces morning phone doomscrolling with quiet intentionality.',
          timestamp: Date.now() - 1000 * 60 * 60 * 2,
        },
        {
          id: 'seed-msg-2',
          role: 'model',
          content: `It is a powerful intention to set—moving from the "reactive" mode of waking up to a "proactive," mindful space. When we curate our mornings, we aren't just filling time; we are setting the architectural foundation for how we process the rest of our day.\n\n### 1. The Philosophy of the "Low-Friction" Start\nThe biggest enemy of a mindful morning is **decision fatigue** and **external stimulation**. If you check your phone the moment you wake up, you invite the world's urgent agenda into your mind before you’ve had a chance to anchor your own.\n\n* **Protect the First 30 Minutes:** Designate the first half-hour as completely "analog." No notifications, no emails, no news feeds.\n* **Physical Grounding:** Drink a glass of water, stretch gently, and breathe deeply to transition your nervous system into awake presence.\n\n### 2. Micro-Rituals vs. Complex Routines\nStart with 3-minute micro-habits rather than an overwhelming 60-minute schedule. Micro-rituals build unbroken consistency without cognitive strain.`,
          timestamp: Date.now() - 1000 * 60 * 60 * 2 + 3000,
        },
      ],
      summary: 'Establishing a 30-minute analog morning buffer to eliminate reactive digital fatigue and cultivate intentional clarity before daily work.',
      keyInsights: [
        'Protecting the first 30 minutes of waking prevents digital reactivity and cognitive overload.',
        'Low-friction micro-rituals foster long-term consistency more effectively than rigid hour-long routines.',
        'Morning intentionality acts as a mental container for daily focus.'
      ],
      actionItems: [
        'Charge the phone outside the bedroom or keep it on Do Not Disturb until 8:00 AM.',
        'Drink a glass of water and take 3 deep diaphragmatic breaths before opening any screen.',
        'Spend 3 minutes noting the day’s single core priority.'
      ],
      tags: ['reflection', 'mindset', 'habits'],
      createdAt: Date.now() - 1000 * 60 * 60 * 2,
      updatedAt: Date.now() - 1000 * 60 * 60 * 2,
    },
  ];
}

export function loadPreviewEntries(): JournalEntry[] {
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) {
      const initial = getInitialSeedEntries();
      localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read preview entries from localStorage:', err);
    return getInitialSeedEntries();
  }
}

export function savePreviewEntries(entries: JournalEntry[]): void {
  try {
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(sanitizePayload(entries)));
  } catch (err) {
    console.warn('Could not save preview entries to localStorage:', err);
  }
}

// Sign in with Google
export async function signInWithGoogle(): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  
  // Update/Save user profile record in isolated /users/{userId} document
  const userDocRef = doc(db, 'users', user.uid);
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
  
  await setDoc(userDocRef, sanitizePayload({
    ...profile,
    lastLoginAt: Date.now()
  }), { merge: true });

  return profile;
}

// Sign out
export async function logout(): Promise<void> {
  await fbSignOut(auth);
}

// Subscribe to auth state changes
export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// Save or Update a Journal Entry in owner-isolated path: /users/{userId}/interactions/{interactionId}
export async function saveJournalEntry(entry: JournalEntry): Promise<void> {
  if (!entry.userId || !entry.id) {
    throw new Error('Missing required user ID or entry ID');
  }

  const entryRef = doc(db, 'users', entry.userId, 'interactions', entry.id);
  const sanitized = sanitizePayload({
    ...entry,
    updatedAt: Date.now()
  });

  await setDoc(entryRef, sanitized, { merge: true });
}

// Delete a Journal Entry from owner-isolated path
export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  if (!userId || !entryId) {
    throw new Error('Missing user ID or entry ID for deletion');
  }
  const entryRef = doc(db, 'users', userId, 'interactions', entryId);
  await deleteDoc(entryRef);
}

// Real-time listener for user's journal entries
export function subscribeToUserEntries(
  userId: string, 
  callback: (entries: JournalEntry[]) => void,
  onError?: (error: Error) => void
) {
  if (!userId) return () => {};

  const entriesRef = collection(db, 'users', userId, 'interactions');
  const q = query(entriesRef, orderBy('createdAt', 'desc'));

  return onSnapshot(q, (snapshot) => {
    const entries: JournalEntry[] = [];
    snapshot.forEach((doc) => {
      entries.push(doc.data() as JournalEntry);
    });
    callback(entries);
  }, (err) => {
    console.error('Firestore subscription error:', err);
    if (onError) onError(err);
  });
}
