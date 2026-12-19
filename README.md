# Eddie — Your Personal AI Assistant

Eddie is an AI-powered personal organiser designed to turn unstructured notes into clear summaries and actionable tasks.

## Status
Initial foundation in progress. The dashboard and local task persistence are being built first; AI-powered note analysis will follow.

## Stack
React, JavaScript, Vite, Tailwind CSS, Node.js, Express, and browser localStorage.

## Run locally
Requirements: Node.js 20+ and npm.

Frontend:

    npm install
    npm run dev

Backend (second terminal):

    cd server
    npm install
    npm run dev

The frontend normally runs at http://localhost:5173 and the API at http://localhost:3001. Check the API at /api/health.

## Environment and security
Copy .env.example to .env in the project root. Copy server/.env.example to server/.env for backend configuration. Keep private API keys on the server only. Never commit real .env files or expose secrets through VITE_ variables.

## Product decisions
- JavaScript rather than TypeScript keeps the assessment implementation approachable.
- AI-generated tasks must be reviewed and edited before saving.
- Eddie must not invent owners or due dates; missing or ambiguous information should be flagged.
- localStorage keeps the MVP simple, but data remains in the current browser and is not synced across devices.
- The app should remain useful in demo mode without an AI provider key.

## AI use
AI assistance is being used for architecture planning, scaffolding, code review, and test-case design. Generated code and decisions are reviewed during implementation.

## Testing and limitations
Three fictional sample note sets will cover a structured meeting, messy brainstorming, and a multi-project plan. AI analysis is not connected yet. Data is local to one browser; there are no accounts or cloud sync. Calendar/email integrations, notifications, voice, and advanced memory are outside the MVP scope. This README will be updated with a genuine AI failure observed during testing and its mitigation.