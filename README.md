# Gemini Reflections Journal

A secure, user-authenticated reflection and thought-partner journal built with **Google AI Studio**, **Gemini 3.6 Flash**, **Firebase Authentication (Google Sign-In)**, and **Cloud Firestore**.

---

## 🌟 Key Architecture & Capabilities

1. **User Authentication & Data Privacy**:
   - Google Sign-In via Firebase Authentication.
   - Zero storage of plaintext passwords or emails in local application code.
2. **Owner-Bound Cloud Firestore Isolation**:
   - Every journal entry, chat message, and AI synthesis is stored in user-isolated document paths (`/users/{userId}/interactions/{interactionId}`).
   - Strict Firestore security rules prevent cross-user document access.
3. **Server-Side Gemini 3.6 Flash Processing with Resilient Fallback**:
   - Multi-model fallback ladder: `gemini-3.6-flash` &rarr; `gemini-3.1-flash-lite` &rarr; `gemini-flash-latest` &rarr; `gemini-3.7-flash`.
   - Error recovery for rate limits (`429`), temporary unavailability (`503`), and internal errors.
4. **Secret Management Hygiene**:
   - `GEMINI_API_KEY` is kept strictly on the backend server; zero API key leakage to browser clients.

---

## 🛡️ Firestore Security Rules

Deploy the following owner-bound security rules to ensure user data isolation:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User profile document isolated strictly to the authenticated owner
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // User interactions and multi-turn reflections isolated strictly to the owner
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Explicit entries subcollection isolated strictly to the owner
    match /users/{userId}/entries/{entryId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 🔐 Google Cloud Secret Manager Configuration

Store and bind your Gemini API Key securely using Google Cloud Secret Manager:

```bash
# 1. Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 2. Grant the default Cloud Run runtime service account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 🚀 Google Cloud Run Deployment

Deploy the full-stack container application directly to Google Cloud Run:

```bash
# Build and deploy service to Cloud Run
gcloud run deploy gemini-reflections-journal \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars=NODE_ENV=production

# Apply mandatory campaign verification label
gcloud run services update gemini-reflections-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 🧪 Comprehensive Walkthrough & Test Guide

Every user interaction has a corresponding verification step:

| Step | User Interaction / Feature | Expected Result |
| :--- | :--- | :--- |
| **1. Unauthenticated Landing** | User navigates to root URL | Landing page renders with "Sign in with Google", feature cards, and "Security Architecture" overview button. No private journal entries are visible. |
| **2. Security Architecture Modal** | Click "Security Architecture" button (`#btn-explore-security`) | Modal opens showing the 5 Threat Zones table and active `firestore.rules` code. |
| **3. Google Authentication** | Click "Sign in with Google" (`#btn-google-sign-in`) | Firebase Google Sign-In popup opens. Upon authorization, user profile record is created/updated in `/users/{userId}` and user is transitioned to the private dashboard. |
| **4. Mode Selection** | Click "Brainstorming" or "Action & Execution" mode | Mode card highlights with dark background and relevant starter prompts update dynamically. |
| **5. Starter Suggestion** | Click a starter prompt chip | Prompt text is auto-populated into the journal input textarea (`#textarea-journal-prompt`). |
| **6. Submit Reflection** | Type text into `#textarea-journal-prompt` and click `#btn-submit-reflection` (or press `Ctrl+Enter`) | Loading spinner shows with fallback status. Backend synthesizes reply using `gemini-3.6-flash`. Conversation stream displays user and Gemini message. Auto-generated title, executive summary, key insights, and action items populate. Entry is saved to `/users/{userId}/interactions/{interactionId}`. |
| **7. Multi-Turn Continuation** | Click a suggestion chip like "Turn these ideas into 3 actionable next steps" or type a custom reply and send | Follow-up user message appears; Gemini responds in context with updated summary and next steps. Real-time Firestore sync confirms save. |
| **8. Past Reflections Search** | Type keyword into `#input-search-reflections` | Past reflections list filters instantly by title, prompt text, and summary. |
| **9. Filter by Mode** | Click mode filter pills ("Reflection", "Brainstorm", etc.) | Sidebar list filters to show only sessions matching the selected mode. |
| **10. Switch Entry** | Click an existing entry in the sidebar | Active workspace switches to load that entry's full multi-turn history and AI synthesis. |
| **11. Copy AI Response** | Click the copy button next to an AI message | Text is copied to clipboard and checkmark feedback indicator displays for 2 seconds. |
| **12. Delete Entry** | Hover over an entry and click `#btn-delete-entry-{id}`, then confirm | Entry is permanently removed from Cloud Firestore and vanishes from the sidebar list. |
| **13. Sign Out** | Click `#btn-sign-out` in the navbar | Firebase session is terminated, local journal state is cleared, and user returns to Landing Page. |
