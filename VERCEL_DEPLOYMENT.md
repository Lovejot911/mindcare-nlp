# Vercel Deployment Guide

## 1. Push Code To GitHub

Create a new GitHub repository and upload this project. Do not upload:

- `node_modules`
- `.next`
- `.env.local`

Those are already ignored in `.gitignore`.

## 2. Import In Vercel

1. Open Vercel.
2. Click Add New Project.
3. Import the GitHub repository.
4. Keep the default Next.js settings.

## 3. Add Environment Variables

In Vercel Project Settings, add:

```bash
MONGODB_URI=
MONGODB_DB_NAME=mindcare-nlp
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
ADMIN_EMAILS=your-email@example.com
ADMIN_PHONE_NUMBERS=+91XXXXXXXXXX
ADMIN_INVITE_CODE=choose-a-private-code
ALLOW_UNVERIFIED_FIREBASE_TOKENS=false
```

For `FIREBASE_PRIVATE_KEY`, keep the full key including newline markers.

## 4. Configure Firebase Authorized Domains

In Firebase Console:

1. Go to Authentication.
2. Open Settings.
3. Add your Vercel domain to Authorized domains.
4. Enable Phone sign-in.

## 5. Configure MongoDB Atlas Network Access

For a simple college demo, add `0.0.0.0/0` in Atlas Network Access. For stricter production use, configure a more limited access policy.

## 6. Deploy

Click Deploy. After deployment:

1. Open `/login`.
2. Login with the admin email or invite code.
3. Open `/chat` and send a test message.
4. Open `/admin` and confirm analytics, users, and risk queue load.
