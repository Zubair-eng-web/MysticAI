# MysticAI - All-in-One Intelligent Self-Discovery Platform

> Discover Patterns. Explore Yourself. Understand Your Dreams.

AI-powered palm image analysis, dream interpretation, numerology and a conversational assistant.

**Disclaimer:** Palmistry, numerology and dream interpretation are for entertainment and self-reflection only. Not scientific predictions, not medical or psychological advice.

## Tech Stack
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, React Hook Form, Zod, TanStack Query, Recharts
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy, Alembic, PostgreSQL
- **AI:** Google Gemini (free API key) via provider-independent layer
- **CV:** OpenCV, NumPy, MediaPipe Hands
- **Deploy:** Netlify (frontend), Render (backend), Supabase (DB/storage)

## Policy
All features are implemented in code. No n8n, Zapier or similar no-code tools are used.

## Project Structure
    mysticai/
      frontend/   Next.js app
      backend/    FastAPI app
      docs/       architecture, api, deployment, security

## Run Locally (Windows PowerShell)

### Backend
    cd backend
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    Copy-Item .env.example .env
    uvicorn app.main:app --reload

Open http://localhost:8000/docs

### Backend tests
    cd backend
    pytest -v

### Frontend
    cd frontend
    npm run dev

Open http://localhost:3000

## Development Roadmap (progress tracker)

- [x] **Phase 0** - Project folders, README, .gitignore
- [x] **Phase 1** - Backend skeleton (FastAPI + health check + test), frontend scaffold
- [x] **Phase 2** - Design system (white theme, colors, fonts, shared components)
- [x] **Phase 3** (3A landing + public pages, 3B auth pages + dashboard layout) - UI: landing page, auth pages, dashboard layout (sidebar/topbar)
- [x] **Phase 4** - UI: Palm AI, Dream AI, Numerology, Assistant, Reports, History, Profile, Admin pages
- [ ] **Phase 5** - Database + migrations + authentication (register/login/JWT/roles)
- [ ] **Phase 6** - Numerology engine (deterministic Python + tests)
- [ ] **Phase 7** - Gemini AI service + Dream AI
- [ ] **Phase 8** - Palm AI (upload validation, OpenCV/MediaPipe pipeline)
- [ ] **Phase 9** - Assistant (LangChain/LangGraph, validated tools)
- [ ] **Phase 10** - Reports (PDF), history, notifications
- [ ] **Phase 11** - Admin dashboard, analytics, privacy center
- [ ] **Phase 12** - Background tasks and notifications (FastAPI BackgroundTasks, no n8n/Zapier)
- [ ] **Phase 13** - Full testing pass
- [ ] **Phase 14** - Deployment (Netlify + Render + Supabase)
- [ ] **Phase 15** - Final docs

## Tests Executed
| Phase | Test | Result |
|---|---|---|
| 1 | Backend health check (pytest) | PASSED (1 passed) |
| 1 | Frontend production build (npm run build) | SUCCESS |
| 2 | Frontend build with design system | SUCCESS |
| 2 | Frontend lint (npm run lint) | CLEAN |
| 3A | Build (8 pages) + lint | SUCCESS / CLEAN |
| 3B | Build (22 pages) + lint | SUCCESS / CLEAN |
| 4A | Build (22 pages) + lint (dashboard home, numerology UI) | SUCCESS / CLEAN |
| 4B+4C | Build (22 pages) + lint (Dream, Palm, Assistant, Reports, History, Notifications UI) | SUCCESS / CLEAN |
| 4D | Build (27 pages) + lint (Profile, Settings, Privacy, Admin UI) | SUCCESS / CLEAN |

## Known Limitations
- Palmistry, numerology and dream analysis are entertainment and self-reflection only.
- Free-tier hosting limits can change; verify before deployment.
- Dashboard and auth forms are UI only until Phase 5. Dashboard is not yet protected by login.
- Admin pages are not protected yet. Server-side role checks arrive in Phase 5.

