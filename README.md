# SkillSwap

**LEARN. TEACH. CONNECT.**

SkillSwap is an AI-powered peer-to-peer skill exchange platform built with a static HTML5 / CSS3 / Vanilla JavaScript frontend, a Node.js + Express REST API backend, Google Gemini (`@google/genai`) insights, Supabase PostgreSQL schema with Row Level Security (RLS), and real video conferencing via the Jitsi Meet External API.

## Architecture

```text
SkillSwap/
├── frontend/          # Zero-build static site (HTML5, CSS3, ES6 modules) -> GitHub Pages
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── discover.html
│   ├── profile.html
│   ├── messages.html
│   ├── meetings.html
│   ├── video-call.html
│   ├── settings.html
│   ├── css/
│   ├── js/
│   └── assets/images/
├── backend/           # Node.js + Express API -> Google Cloud Run
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   ├── middleware/
│   ├── routes/
│   └── services/
└── database/
    └── schema.sql     # Supabase PostgreSQL schema + RLS policies + seed skills
```

## Key Features

- **12 Demo Profiles (Zero-Config Demo Mode):** Full LocalStorage demo experience with Arnav, Rahul, Aditi, Priya, Aman, Neha, Rohan, Simran, Karan, Ananya, Dev, and Ishita.
- **Deterministic Matching Engine:** Computes reproducible `0–100` scores across mutual skill exchange (52 pts), related skill clusters (16 pts), experience level (12 pts), availability (10 pts), and learning preference (10 pts).
- **Gemini AI Integration (Backend Only):** Uses `@google/genai` (`ai.interactions.create`, `gemini-helium`) to explain deterministic scores, recommend learning focuses, draft 4-week learning roadmaps, and suggest profile improvements.
- **Real Video Conferencing:** Embeds the official **Jitsi Meet External API** inside `video-call.html` with mic, camera, screen sharing, participant controls, permission warnings, and offline handling.
- **Production Database Ready:** Includes `database/schema.sql` with all 7 tables, foreign keys, indexes, triggers, and strict Supabase RLS policies.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (or `backend/.env`) and add optional secrets:
   - `GEMINI_API_KEY` — enables live Gemini match explanations, roadmaps, and profile suggestions.
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` — enables production Supabase endpoints.
   - `PORT` — defaults to `3000` (use `5000` or Cloud Run default in production).
3. Start the server:
   ```bash
   npm start
   ```
   Open `http://localhost:3000` in your browser.

## API Endpoints

- `GET /api/health` — server health and capability status
- `GET /api/auth/status` — active mode (`demo` / `production`), Gemini & Supabase flags
- `POST /api/matching/score` — deterministic score between two profiles
- `POST /api/matching/rank` — rank candidates deterministically
- `POST /api/ai/skill-match` — Gemini explanation for a computed match score
- `POST /api/ai/recommendations` — Gemini overview and session focus suggestions
- `POST /api/ai/learning-roadmap` — 4-week peer-exchange roadmap
- `POST /api/ai/profile-suggestions` — bio draft and profile improvements
- `POST /api/meetings/generate-room` — generate a unique Jitsi Meet room identifier
- Authenticated Supabase routes: `/api/auth/me`, `/api/users`, `/api/skills`, `/api/messages`, `/api/meetings`

## Deployment

### Frontend (GitHub Pages)
1. Push the repository to GitHub.
2. In **Settings → Pages**, deploy the `frontend/` folder (or publish via GitHub Actions copying `frontend/`).
3. All navigation and asset paths use relative `./` URLs so subpath hosting works cleanly.
4. Set `window.SKILLSWAP_API_BASE_URL` (or edit `frontend/js/config.js`) to your deployed Cloud Run backend URL.

### Backend (Google Cloud Run)
1. Deploy `backend/` to Cloud Run (`npm start` runs `node server.js`).
2. Configure `GEMINI_API_KEY`, `ALLOWED_ORIGINS` (your GitHub Pages origin), `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` as environment secrets.
3. Never commit `.env` files or expose private keys in `frontend/`.

### Database (Supabase)
1. Create a Supabase project.
2. Paste and execute `database/schema.sql` in the SQL Editor.
3. Enable Realtime replication for `public.messages` and `public.meetings` if desired.

## Important Security & Jitsi Privacy Note

- `video-call.html` uses the public `meet.jit.si` Jitsi Meet service with randomly generated room IDs. Public rooms are **not strictly private** solely because their room name is random; anyone with the URL can join. For confidential production meetings, deploy a self-hosted Jitsi Meet server with JWT authentication.
- Demo Mode stores credentials in browser `localStorage` using SHA-256 hashing solely for demonstration; production authentication uses Supabase Auth with verified server-side JWT checks.
