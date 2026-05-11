# MindCare NLP

MindCare NLP is a deployable college-demo mental-health support app built with Next.js, TypeScript, MongoDB Atlas, and Firebase Auth.

It provides:

- Google login and mobile OTP through Firebase Auth
- MongoDB-backed user profiles, sessions, messages, feedback, admin logs, and analytics
- A rule-based NLP engine for anxiety, depression, stress, panic, sleep, symptoms, doctor-type guidance, self-care, and crisis detection
- Keyword/phrase detection for all 22 scheduled Indian languages, plus English/Hinglish terms
- Admin dashboard for analytics, chat review, crisis-risk queue, user management, feedback review, and role control

Important safety boundary: this app does not diagnose, prescribe medicine, or replace a doctor. Crisis messages show Indian resources: 112 emergency services and KIRAN 1800-599-0019.

## Pages

- `/login`
- `/chat`
- `/history`
- `/resources`
- `/admin`

## API Routes

- `/api/auth/sync-profile`
- `/api/chat`
- `/api/sessions`
- `/api/feedback`
- `/api/admin/analytics`
- `/api/admin/users`
- `/api/admin/conversations`
- `/api/admin/risk-flags`

## Local Setup

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local`.
3. Create a free MongoDB Atlas database and paste your connection string into `MONGODB_URI`.
4. Create a Firebase project, enable Google sign-in and Phone sign-in, then paste the web app config into the `NEXT_PUBLIC_FIREBASE_*` values.
5. In Firebase service accounts, generate an Admin SDK private key and paste the values into `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.
6. Add your admin email to `ADMIN_EMAILS`.
7. Run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Firebase Phone OTP Demo Numbers

For college demos, use Firebase Console:

1. Go to Authentication.
2. Open Sign-in method.
3. Enable Phone.
4. Add test phone numbers and fixed OTP codes.

Firebase test numbers are configured in Firebase, not in this codebase.

## Admin Access

An account becomes admin if any of these match:

- Its email is listed in `ADMIN_EMAILS`
- A current admin changes its role in `/admin`
- The user enters `ADMIN_INVITE_CODE` during login

Keep `ADMIN_INVITE_CODE` private.

## MongoDB Collections

- `users`
- `chatSessions`
- `messages`
- `feedback`
- `adminAuditLogs`

The admin risk queue is derived from high/crisis assistant messages in the `messages` collection.

## Verification

Run:

```bash
npm run test:nlp
npm run build
```

The NLP test checks:

- Crisis inputs trigger crisis intent and emergency resources
- Hinglish input is detected
- All 22 scheduled Indian language packs have at least one detectable phrase
- Responses do not contain dosage instructions

## Authoritative References

Health and safety content should be kept aligned with:

- WHO depression fact sheet: https://www.who.int/news-room/fact-sheets/detail/depression
- WHO anxiety disorders fact sheet: https://www.who.int/news-room/fact-sheets/detail/anxiety-disorders
- NIMH anxiety disorders: https://www.nimh.nih.gov/health/topics/anxiety-disorders
- KIRAN helpline via PIB: https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1651963
- India 112 ERSS via MHA: https://www.mha.gov.in/en/commoncontent/emergency-response-support-system-erss

Technical references:

- Next.js Route Handlers: https://nextjs.org/docs/app/building-your-application/routing/route-handlers
- Vercel environment variables: https://vercel.com/docs/environment-variables
- Firebase Google auth: https://firebase.google.com/docs/auth/web/google-signin
- Firebase phone auth: https://firebase.google.com/docs/auth/web/phone-auth
- MongoDB Node.js driver: https://www.mongodb.com/docs/drivers/node/current/reference/quick-reference/
