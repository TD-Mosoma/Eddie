# Eddie — Your Personal AI Assistant

Eddie is an AI-powered personal organiser designed to turn unstructured notes into clear summaries and actionable tasks.

## Current build
- Responsive React dashboard with dark/light theme.
- Task creation, completion, search, and browser-local persistence.
- Notes workspace with sample notes, analysis, editable action proposals, source excerpts, warnings, and explicit approval before saving.
- Express API with a local demo analyser and optional Gemini API integration.

## Stack
React, JavaScript, Vite, Tailwind CSS, Node.js, Express, and localStorage.

## Run locally
Requirements: Node.js 20+ and npm.

Frontend (repository root):
```bash
npm install
cp .env.example .env
npm run dev
```

Backend (second terminal):
```bash
cd server
npm install
cp .env.example .env
npm run dev
```

Frontend: http://localhost:5173
API health check: http://localhost:3001/api/health

## Optional Gemini setup
1. Create an API key in [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Put it in `server/.env` as `GEMINI_API_KEY=your_key_here`.
3. Restart the backend.

The default model is `gemini-2.5-flash`; override it with `GEMINI_MODEL` if needed. The key stays on the server. Never put it in a `VITE_` variable or commit a real `.env` file. Without a key, the app uses a clearly labelled demo analyser.

## Notes analysis behaviour
- The original note is preserved in browser-local history.
- Eddie proposes action items, but never saves them automatically.
- Review and edit each title, owner, due date, and priority, then select only the tasks you approve.
- Missing owners and dates remain blank and are flagged.
- The demo analyser is deliberately basic; it is a fallback for UI testing, not a substitute for an AI model.
- The Gemini prompt requests source excerpts and null values for unconfirmed owners/dates. Model output is validated before being returned, but human review remains essential.
- If a note includes a clear `Date: 18 December 2026` reference, yearless explicit deadlines are resolved against that note date (for example, "by 22 December" becomes 2026-12-22). Explicit years in the source are preserved. A deadline is only retained when its source excerpt supports it.
- A deterministic backstop checks for named-person commitments phrased as "Name will ..." so an explicit commitment omitted by the model can still be proposed for review.

## Sample note sets
- `sample-notes/01-team-meeting.md`: explicit owners and calendar deadlines.
- `sample-notes/02-messy-brainstorming.md`: ambiguous owners and vague timing.
- `sample-notes/03-multi-project-plan.md`: actions across several projects.

## AI use during development
AI assistance has been used for architecture planning, scaffolding, implementation support, and test-case design. Code and product decisions are reviewed and tested as development progresses.

## AI failure and mitigation
During the configured Gemini test of the team-meeting sample, the model returned 2024 for two yearless December deadlines even though the note was dated 18 December 2026. It also omitted the explicit commitment "Thabo will prepare the demo script by 23 December." These are plausible-looking errors: an incorrect date can silently mislead a user, while an omitted task makes the summary incomplete.

Mitigations added on `feature/notes-intelligence`:
- Extract the note's explicit reference date and use it to resolve yearless calendar deadlines.
- Validate due dates against the exact source excerpt; unsupported model dates are cleared rather than trusted.
- Check for explicit named-person "will" commitments and append missing ones as reviewable proposals.
- Keep human approval before tasks are saved.

The updated code still needs to be retested locally against the configured Gemini API and all three sample notes. The mitigation is not considered verified until those tests pass.

## Limitations and future improvements
- Tasks and note history are stored in the current browser only; there is no account or cloud sync.
- The demo analyser uses simple rules and may miss context or misclassify lines.
- The AI integration requires the developer to supply a valid Gemini API key.
- Future work: richer relative-date interpretation when a reliable reference date is available, fuller project workflows, richer assistant conversation, authentication, cloud sync, reminders, and calendar integrations.


## Manual test checklist
Run the frontend and API, then open Notes:
1. Load each of the three sample notes and analyse it.
2. Confirm the structured meeting retains Sarah/Kabelo/Thabo and their explicit calendar dates.
3. Confirm vague phrases such as "soon", "next Friday", and "this week" are not silently converted to dates.
4. Confirm "maybe ask Lerato" is not treated as confirmed ownership.
5. Edit a proposed title, select one task, save it, and confirm it appears under My tasks.
6. Leave all tasks unselected and confirm none are saved.
7. Refresh the browser and confirm tasks and note history remain.
8. Submit empty notes and notes over the character limit; confirm helpful validation.
9. Stop the API and confirm the UI shows a connection error rather than pretending analysis succeeded.
10. With Gemini configured, repeat all samples and review the AI output carefully; compare against source notes before accepting tasks.
11. For the team-meeting sample dated 18 December 2026, confirm the three named commitments are present: Sarah (22 December 2026), Kabelo (21 December 2026), and Thabo (23 December 2026).
12. Confirm the AI-provider decision remains without an invented owner or calendar deadline.
13. Confirm no date is retained if the AI's source excerpt does not explicitly support that date.
