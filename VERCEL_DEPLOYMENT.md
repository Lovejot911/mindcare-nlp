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

## 3. Environment Variables

For the final submission version, do not add Firebase or MongoDB variables. The app runs as a no-login browser demo.

## 6. Deploy

Click Deploy. After deployment:

1. Open `/login`.
2. It redirects to `/chat`.
3. Send a test message.
4. Open `/history` and confirm the chat is saved.
5. Open `/admin` and confirm local analytics, conversations, and risk queue load.
