# MindCare NLP

MindCare NLP is a deployable college-demo mental-health support app built with Next.js and TypeScript.

It provides:

- No-login final submission mode
- Browser local-storage sessions, feedback, history, and demo admin analytics
- A rule-based NLP engine for anxiety, depression, stress, panic, sleep, symptoms, doctor-type guidance, self-care, and crisis detection
- Keyword/phrase detection for all 22 scheduled Indian languages, plus English/Hinglish terms
- Admin dashboard for analytics, chat review, crisis-risk queue, user management, feedback review, and role control

Important safety boundary: this app does not diagnose, prescribe medicine, or replace a doctor. Crisis messages show Indian resources: 112 emergency services and KIRAN 1800-599-0019.

## Pages

- `/chat`
- `/history`
- `/resources`
- `/admin`

## API Routes

The final submission UI runs without API setup. Older API routes are still present in the codebase for future Firebase/MongoDB restoration, but the deployed demo does not require them.

## Local Setup

1. Install Node.js 20 or newer.
2. Run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Final Submission Mode

- No Firebase setup is required.
- No MongoDB setup is required.
- `/login` redirects to `/chat`.
- Chat history is saved in the browser using local storage.
- `/admin` shows local analytics, conversations, feedback, and high-risk messages from the same browser.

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
