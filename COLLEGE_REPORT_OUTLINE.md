# College Report Outline

## Title

MindCare NLP: A Rule-Based Mental-Health Support Chatbot Using Next.js and Indian-Language Keyword Detection

## Abstract

MindCare NLP is a web-based chatbot demo that provides mental-health education, coping steps, doctor-type guidance, and crisis escalation. The system avoids diagnosis and prescription. The final submission version runs without login and uses browser local storage for demo chat history, feedback, and admin analytics.

## Problem Statement

Students may experience stress, anxiety, sleep issues, panic, and low mood but may not know what kind of professional help to seek. A safe first-aid chatbot can guide users toward coping steps and professional support while escalating crisis messages.

## Objectives

- Build a deployable mental-health support chatbot.
- Run without login for final deployment.
- Store demo sessions and messages in browser local storage.
- Detect common mental-health intents using NLP rules.
- Support keyword detection across Indian scheduled languages.
- Provide admin monitoring for safety review.

## Scope

The project is a college demonstration. It does not diagnose, prescribe medicine, or replace clinical care.

## System Architecture

- Frontend: Next.js App Router with TypeScript
- Authentication: No-login final submission mode
- Backend: Next.js API route handlers
- Database: Browser local storage for demo data
- NLP: Tokenization, phrase matching, intent scoring, sentiment/risk scoring, crisis phrase detection
- Admin: Analytics, users, conversations, feedback, risk queue

## Modules

- Auth module
- Chatbot module
- NLP engine
- Session history
- Resources page
- Admin dashboard
- Feedback system

## Safety Design

- Crisis phrase detection has top priority.
- Crisis responses show 112 and KIRAN 1800-599-0019.
- Bot responses do not provide diagnosis, medicine names, dosages, or prescriptions.
- Admins can review high-risk chats.

## Testing

- English and Hinglish intent tests
- All 22 scheduled language phrase-pack tests
- Crisis escalation tests
- Prescription-safety tests
- No-login route tests
- Local storage history tests
- Admin demo dashboard tests
- Vercel deployment tests

## Limitations

- Rule-based NLP is not equal to clinical AI.
- Language support is keyword level, not full translation.
- Doctor recommendation is category-level only.
- This is not a certified medical device.

## Future Scope

- Add clinically reviewed language packs.
- Add consent and data retention settings.
- Add exportable reports for admins.
- Add optional supervised AI summaries with stricter safety filters.
- Add integration with verified local mental-health directories.
