# MysticAI - All-in-One Intelligent Self-Discovery Platform

> Discover Patterns. Explore Yourself. Understand Your Dreams.

AI-powered palm image analysis, dream interpretation, numerology and a conversational assistant.

**Disclaimer:** Palmistry, numerology and dream interpretation are for entertainment and self-reflection only. Not scientific predictions, not medical or psychological advice.

## Screenshots

### Demo Video

[Watch the MysticAI demo](docs/videos/bandicam-2026-12-20-demo.mp4)

### Dashboard

![MysticAI Dashboard](docs/screenshots/screenshot-171.png)

### Numerology

![MysticAI Numerology](docs/screenshots/screenshot-166.png)

### Application Screens

| | |
|---|---|
| ![Screenshot 167](docs/screenshots/screenshot-167.png) | ![Screenshot 168](docs/screenshots/screenshot-168.png) |
| ![Screenshot 169](docs/screenshots/screenshot-169.png) | ![Screenshot 170](docs/screenshots/screenshot-170.png) |
| ![Screenshot 172](docs/screenshots/screenshot-172.png) | |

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
    alembic upgrade head
    uvicorn app.main:app --reload --port 8100

Open http://localhost:8100/docs

### Backend tests
    cd backend
    pytest -v

### Frontend
    cd frontend
    npm install
    npm run dev -- -p 3100

Open http://localhost:3100

## Development Roadmap (progress tracker)

- [x] **Phase 0** - Project folders, README, .gitignore
- [x] **Phase 1** - Backend skeleton (FastAPI + health check + test), frontend scaffold
- [x] **Phase 2** - Design system (white theme, colors, fonts, shared components)
- [x] **Phase 3** (3A landing + public pages, 3B auth pages + dashboard layout) - UI: landing page, auth pages, dashboard layout (sidebar/topbar)
- [x] **Phase 4** - UI: Palm AI, Dream AI, Numerology, Assistant, Reports, History, Profile, Admin pages
- [x] **Phase 5** - Database + authentication. DONE: SQLAlchemy models, register/login/refresh/logout, Argon2, JWT, roles, rate limit, tests, frontend connected, Alembic migrations. Moved to Phase 12: email verification, password reset (they need an email service)
- [x] **Phase 6** - Numerology engine. DONE: deterministic Python engine, tests, POST /api/v1/numerology/calculate, frontend page connected (form, loading, error, result cards)
- [x] **Phase 7** - Gemini AI service + Dream AI. DONE: provider-independent AI layer (Gemini via REST), POST /api/v1/dreams/interpret, list/get/delete own dreams, 20 per day limit, prompt-injection guard, JSON validation, Alembic migration, mock-based tests, Dream page connected
- [x] **Phase 8** - Palm AI. DONE: 8A backend (upload validation, EXIF removed, quality check, MediaPipe landmarks, hand-shape reading, photo never saved). 8B: palm line analysis (heart/head/life: clear/faint/uncertain, safe fallback to hand shape only), Palm AI page connected (upload/camera, rotate, analyze, result cards, readings history, delete)
- [x] **Phase 9** - Assistant. DONE: chat sessions + messages (Alembic migration), POST /api/v1/assistant/chat, validated read-only tools (own dreams, own palm readings, max 2 tool calls per answer), prompt-injection guard, 50 messages per day limit, Assistant page connected (history, new chat, delete). No LangChain: tools run on the existing provider-independent AI layer. Numerology tool planned as 9B
- [x] **Phase 10** - Reports (PDF), history, notifications. DONE: saved reports (numerology, dream, palm) with PDF download (ReportLab), unified history (filter, search, delete), notifications (unread badge, mark read), Alembic migration. Combined report is not built yet
- [x] **Phase 10C-1** - Dream AI improvements. DONE: detailed overall interpretation, dream flow (beginning/middle/ending), significant moments, theme explanations, symbol analysis + symbol relationships, emotion links (only emotions the user stated), ending analysis, 3-5 reflection questions, English/Urdu/Roman Urdu/Sindhi. Old saved dreams still load (new fields optional, no migration)
- [x] **Phase 10C-2** - Palm AI detection backend. DONE: POST /api/v1/palm/detect (stateless, optional save), hand box + 21 landmarks + palm polygon + orientation, separate crease pipeline (heart/head/life/fate traced as polylines with evidence confidence, unclear when not reliable), annotated image, rate limit for live use
- [x] **Phase 10C-3** - Palm AI Studio UI. DONE: Live Camera (webcam/mobile, hand box + landmarks + palm region overlay, optional live lines with labels and confidence, status, detection speed, capture) and Upload Image mode (validation, rotate, drag and drop), Original/Detection Overlay switch, overlay show/hide, legend (found / not found), annotated image download, detailed report (computer-vision facts separate from palmistry), save reading. Classic reading and history kept in a second tab
- [x] **Phase 11** - Admin dashboard, analytics, privacy center. DONE: 11A backend (admin overview/analytics/system health/users/feedback, user feedback, privacy export/delete data/delete account, Alembic migration, 9 tests). 11B frontend (admin pages with real data and Recharts charts, Privacy Center with real export and typed-DELETE confirmation, Send feedback form in Settings)
- [x] **Phase 12** - Background tasks and notifications (FastAPI BackgroundTasks, no n8n/Zapier) + email verification + password reset. 12A backend DONE (email service, verification, password reset, cleanup). 12B frontend DONE (verify-email and reset-password pages, forgot password connected, verification banner on the dashboard)
- [ ] **Phase 13** - Full testing pass
- [ ] **Phase 14** - Deployment (Netlify + Render + Supabase). POSTPONED: will be done at the very end, after Phase 13
- [ ] **Phase 15** - Final docs. POSTPONED: will be done at the very end, after Phase 14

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
| 5A | Backend pytest (auth, roles, rate limit, hashing) | PASSED (12 passed) |
| 5B | Frontend build + lint with auth connected | SUCCESS / CLEAN |
| DS | Build + lint with animated border design system | SUCCESS / CLEAN |
| 5C | Alembic: autogenerate + upgrade/downgrade/upgrade on temp DB | PASSED |
| 6A | Backend pytest (auth + numerology engine and API) | PASSED |
| 6B | Frontend build + lint with numerology connected | SUCCESS / CLEAN |
| 7 | Backend pytest (dreams API, Gemini provider with mocked HTTP) + frontend build + lint | PASSED / SUCCESS / CLEAN |
| 8A | Backend pytest (palm upload, quality, hand features, API, line extraction) | PASSED |
| 8B | Backend pytest (palm reading + lines, fallback) + frontend build + lint with Palm AI connected | PASSED / SUCCESS / CLEAN |
| 9 | Backend pytest (assistant chat, tools, limits, prompt-injection guard) + frontend build + lint with Assistant connected | PASSED / SUCCESS / CLEAN |
| 9B | Backend pytest (assistant numerology tool, bad arguments) | PASSED |
| 10 | Backend pytest (reports, PDF, history, notifications) + frontend build + lint with Reports/History/Notifications connected | PASSED / SUCCESS / CLEAN |
| 10C-1 | Backend pytest (dream quality: new format, old format, caps, fallback, language, injection guard) + frontend build + lint | PASSED / SUCCESS / CLEAN |
| 10C-2 | Backend pytest (palm detection on synthetic palm images: boxes, line polylines + alignment, blank palm, no hand, two hands, cut-off, dark image, orientation, annotated image) | PASSED |
| 10C-3 | Backend pytest (detect API: login, fast/full, save, rate limit, bad input) + frontend build + lint with Palm Studio | PASSED / SUCCESS / CLEAN |
| 11 | Backend pytest (admin, feedback, privacy: 168 total) + frontend build + lint with Admin/Privacy connected | PASSED / SUCCESS / CLEAN |
| 12 | Backend pytest (email verification, password reset, cleanup, limits: 177 total) + frontend build + lint | PASSED / SUCCESS / CLEAN |
| 13B | Backend pytest security audit (route auth, admin roles, cross-user access, tokens, limits, headers, CORS, production settings) | PASSED |
| 13C-1 | Backend pytest cross-user access for dreams and reports | PASSED |
| 13C-2 | Palm audit: landmark and orientation consistency, formulas, quality gate, fate line stability (backend pytest) | PASSED |
| 13D | Dream AI v2: backend pytest (prompt rules, new fields, script check, retry, duplicates, old format) + frontend build + lint | PASSED / SUCCESS / CLEAN |
| 13C-3 | Palm upload: EXIF rotation, resize, normalized coordinates (backend pytest) | PASSED |
| 13E | Premium border system and page accents: frontend lint + build (29 pages). Visual check done by hand in the browser | SUCCESS / CLEAN |

## Known Limitations
- Palmistry, numerology and dream analysis are entertainment and self-reflection only.
- Free-tier hosting limits can change; verify before deployment.
- Database is SQLite for local development. Production will use Supabase PostgreSQL via DATABASE_URL.
- Database schema is managed with Alembic. Run alembic upgrade head after pulling changes.
- Email verification and password reset work. Local emails are printed in the backend terminal (EMAIL_BACKEND=console). Real SMTP is set up at deployment (Phase 14). Login is not blocked for unverified emails.

## Ports used locally
- Backend: 8100 (uvicorn app.main:app --reload --port 8100)
- Frontend: 3100 (npm run dev -- -p 3100), because 3000 may be used by another project
- Route guards in the frontend are client-side. Real data endpoints enforce login and roles on the server.
- Animated borders use CSS @property (modern browsers). Effects are simplified on small screens and with reduced motion.


## Database Migrations (Alembic)
Run from backend/ with the venv active.

    alembic upgrade head                                  # apply all migrations
    alembic revision --autogenerate -m "describe change"  # after changing a model
    alembic downgrade -1                                  # undo the last migration
    alembic current                                       # show current version

Always read the generated file in backend/alembic/versions before applying it.

## Numerology API (Phase 6A)
POST /api/v1/numerology/calculate (login required)

    {"full_name": "John Smith", "birth_date": "1990-07-15", "target_year": 2026}

target_year is optional (default: current year). Returns life_path, destiny, soul_urge, personality, birthday, personal_year and a disclaimer.
Method: Pythagorean system. Master numbers 11, 22, 33 are kept (not for personal year). Y is a consonant unless the name has no other vowel. Names must use English letters.
## Dream API (Phase 7)
All routes need login.

    POST   /api/v1/dreams/interpret   create + interpret a dream (saved for the user)
    GET    /api/v1/dreams             list my dreams (latest 100)
    GET    /api/v1/dreams/{id}        one of my dreams
    DELETE /api/v1/dreams/{id}        delete one of my dreams

Setup: put GEMINI_API_KEY (and optionally GEMINI_MODEL) in backend/.env, then restart uvicorn.
The dream text is sent to Google Gemini. Limit: 20 dreams per user per 24 hours.
Tests mock the AI, so they pass without an API key.
## Palm API (Phase 8A)
All routes need login. Run python download_models.py once (backend, venv active) to get the hand model.

    POST   /api/v1/palm/analyze          multipart: file (JPEG/PNG/WebP, max 8 MB) + hand_side (left/right)
    GET    /api/v1/palm/readings         list my readings
    GET    /api/v1/palm/readings/{id}    one reading
    DELETE /api/v1/palm/readings/{id}    delete a reading

The photo is processed in memory and never stored or sent to an AI service. Only the result is saved.
Debug tool: python check_palm.py PHOTO_PATH writes backend/palm_debug.png (git-ignored).
## Palm Lines (Phase 8B)
The analyze response now has a "lines" list (heart, head, life). Each line has status clear, faint or uncertain, a short text, and the raw numbers ink and extent.
Thresholds live in backend/app/services/palm/reading.py (LINE_CLEAR_FROM, LINE_FAINT_FROM, LINE_MIN_INK). They are approximate, tune them with:

    cd backend
    python tune_palm.py PHOTO_PATH

If line analysis fails for a photo, the reading still returns the hand-shape result and lines is an empty list.
Line text is entertainment only. It never says anything about health or lifespan.
## Assistant API (Phase 9)
All routes need login. Uses the same GEMINI_API_KEY as Dream AI.

    POST   /api/v1/assistant/chat            {"message": "...", "session_id": null or id}  (max 1500 characters)
    GET    /api/v1/assistant/sessions        list my chats (latest 100)
    GET    /api/v1/assistant/sessions/{id}   one of my chats with messages
    DELETE /api/v1/assistant/sessions/{id}   delete one of my chats

Limit: 50 messages per user per 24 hours. The last 12 messages are sent as context.
Tools (read-only, own data only, arguments validated, max 2 per answer): list_my_dreams, list_my_palm_readings.
Chat history, the user message and tool results are sent to the model as untrusted data between tags, and those tags are removed from user text.
Tests mock the AI, so they pass without an API key. After pulling changes run: alembic upgrade head
## Assistant numerology tool (Phase 9B)
Tool calculate_numerology: args full_name, birth_date (YYYY-MM-DD), optional target_year. It reuses the numerology engine and the same input validation as POST /api/v1/numerology/calculate, so the AI never does the maths itself. The assistant is told to ask for the name and birth date if they are missing.
## Reports, History and Notifications API (Phase 10)
All routes need login. Run pip install -r requirements.txt (adds reportlab) and alembic upgrade head after pulling changes.

    POST   /api/v1/reports/numerology          {"full_name", "birth_date", "target_year"?}
    POST   /api/v1/reports/dream               {"source_id": dream id}
    POST   /api/v1/reports/palm                {"source_id": palm reading id}
    GET    /api/v1/reports                     list my reports (latest 100)
    GET    /api/v1/reports/{id}                one report
    GET    /api/v1/reports/{id}/pdf            download the report as PDF
    DELETE /api/v1/reports/{id}
    GET    /api/v1/history?kind=all|palm|dream|numerology|chat&q=text
    GET    /api/v1/notifications               list my notifications
    GET    /api/v1/notifications/unread-count
    POST   /api/v1/notifications/{id}/read
    POST   /api/v1/notifications/read-all
    DELETE /api/v1/notifications/{id}

Limit: 30 reports per user per 24 hours. A report is a saved snapshot, so it does not change when the source is deleted.
Notifications are created when a report is made and when a dream or palm reading is saved.
PDF limitation: the built-in Latin font is used, so Urdu or Sindhi script shows as question marks. English and Roman Urdu work. A Unicode font can be added later.

## Dream AI improvements (Phase 10C-1)
No API change. POST /api/v1/dreams/interpret returns the same fields as before plus optional new ones:
detailed_interpretation, dream_flow {beginning, middle, ending}, significant_moments, theme_details [{theme, why}],
symbol_relationships, emotion_links [{emotion, event}], ending_analysis, interpretation_note.
Old saved dreams do not have these fields, the page simply hides the missing sections. No migration needed.
Rules in the prompt: possible readings not facts, never invent dream details or emotions, no assumptions about the user's life, no prediction or diagnosis, one consistent language.
If a new optional field comes back in a wrong shape, the original fields are still returned (graceful fallback).
Limits: lists are capped (5 themes, 6 symbols, 5 questions, 4 moments). Emotion rules are enforced by the prompt, not by code, so they are only as reliable as the AI model.
Tests: backend/app/tests/test_dream_quality.py (AI is mocked).

## Palm detection API (Phase 10C-2)
POST /api/v1/palm/detect (login required). multipart form: file (JPEG/PNG/WebP, max 8 MB), hand_side (left/right, default right),
mode (fast or full, default full), include_image (default true), save (default false, needs full mode).

    mode=fast  hand only: box, 21 landmarks, palm polygon, orientation (for live camera frames, up to 240 per minute per user)
    mode=full  also palm lines + report (up to 40 per minute per user)
    save=true  also stores the reading like /palm/analyze does (counts toward the 20 per day limit)

The photo is processed in memory and never stored. All coordinates are normalized (0 to 1), so overlays work at any resolution.
Response: hand_detected, analysis_ready, guidance (what to fix), hand {box, palm_box, palm_polygon, landmarks, orientation},
quality, features, lines [{key, title, status clear|faint|unclear|unavailable, confidence, polyline, color, note}],
observations (computer-vision facts), interpretation (traditional palmistry text, entertainment only), annotated_image (JPEG data URL), legend.

How the lines are found: MediaPipe gives only hand landmarks. Palm lines use a separate pipeline: the palm is warped to a fixed canvas,
dark thin ridges are found (multi-scale Hessian), thinned, and the longest continuous curve in each zone is traced and mapped back to the photo.
A line is shown only if it is long, continuous and clearly darker than the skin next to it. Otherwise it is reported as unclear. No box or label is drawn for lines that are not found.
Limitations:
- Line confidence is an evidence score (coverage, contrast, ridge strength, continuity), not a statistical probability.
- The hand model used does not give a detection score, so hand confidence is null.
- Fate line is only reported when very clear (many palms have none). Palm crossings and minor creases are not detected yet.
- Thresholds are approximate. Blurry, dark, bright or angled photos give "unclear" or "unavailable".
Tests: backend/app/tests/test_palm_detection.py (synthetic palm images, fake hand detector).

## Palm Studio (Phase 10C-3)
Open Dashboard, Palm AI. Tab "Detection Studio" (new) or "Classic reading and history" (the earlier page, unchanged).

Live Camera: Start camera, hold an open palm in front of it. A purple box marks the hand, white points are the 21 landmarks, the cyan area is the palm.
Status shows "Scanning", "Hand found" or what to fix. Detection speed can be Fast, Balanced or Battery saver. Only one request runs at a time and frames are paused while the tab is hidden.
"Show palm lines live" also traces heart, head, life and fate lines (slower, about one update every 2 seconds). Capture and analyze takes a sharp frame, stops the camera and builds the full report.
Upload Image: JPG, PNG or WebP up to 8 MB. Rotate if needed, then Detect palm. Switch between Original and Detection overlay, download the annotated image, or save the reading.
Overlays are drawn on a canvas from normalized coordinates, so they stay aligned when the picture is resized. A line label is drawn only for lines that were really found.
The camera is released when you stop, switch to Upload, capture, or leave the page.

Manual test checklist (browser):
1. Camera allowed: overlay follows the hand, status changes, Capture shows the report.
2. Camera blocked in the browser: a clear message appears and Upload Image still works.
3. No camera or camera in use by another app: a clear message appears.
4. Switch to Upload while the camera is on: the camera light turns off.
5. Upload a blurry or dark photo: guidance is shown, lines are "unavailable", nothing is drawn for them.
6. Resize the window: the overlay stays on the hand.

Real photo check from the terminal (backend, venv active):

    python check_detect.py PHOTO_PATH

It prints the result and writes palm_detect_debug.jpg (git-ignored).
Limitations:
- The overlay follows the hand with a small delay (network and detection time). Live palm lines update slower than the hand.
- The hand model gives no confidence score, so hand confidence is not shown. Line confidence is an evidence score, not a probability.
- Only JPEG, PNG and WebP are accepted (HEIC from some phones must be converted first).
- Thresholds were tuned on synthetic images. Tune them with real photos (backend/app/services/palm/detection.py and reading.py).
- Frames are sent to the server for detection. They are processed in memory and never stored.
## Admin and Privacy API (Phase 11A)
Run alembic upgrade head after pulling changes (adds the feedback table).
Admin routes need role admin (403 otherwise):

    GET    /api/v1/admin/overview                users, content totals, new feedback
    GET    /api/v1/admin/analytics?days=14       per-day counts for dreams, palm, chats, reports, signups
    GET    /api/v1/admin/system-health           database, migrations, AI key set (value never shown), hand model file, uptime
    GET    /api/v1/admin/users?q=text            list and search users
    PATCH  /api/v1/admin/users/{id}              {"role": "user|admin", "is_active": true|false} (not on yourself; disabling revokes sessions)
    GET    /api/v1/admin/feedback?status=all|new|reviewed
    PATCH  /api/v1/admin/feedback/{id}           {"status": "new|reviewed"}
    DELETE /api/v1/admin/feedback/{id}

User routes (login required):

    POST   /api/v1/feedback                      {"kind": "bug|idea|other", "message": "5-2000 chars"}  (10 per day)
    GET    /api/v1/privacy/export                download all my data as JSON
    DELETE /api/v1/privacy/data                  {"confirm": "DELETE"} removes my saved data, keeps the account
    DELETE /api/v1/privacy/account               {"confirm": "DELETE"} removes data and account (last admin is blocked)

Export and delete find every table with a user_id column automatically (plus child tables such as chat messages), so new features are included without code changes.
Tests: backend/app/tests/test_admin_privacy.py (own in-memory database, does not touch your real data).
Limitation: analytics reads the latest 20,000 rows per module and groups them in Python. Fine for this size, use SQL grouping if data grows a lot.

## Account security API (Phase 12A)
Run alembic upgrade head after pulling changes (adds users.email_verified and the auth_tokens table; existing users count as verified).

    POST /api/v1/auth/verify-email          {"token": "..."}            link from the email, valid 24 hours, works once
    POST /api/v1/auth/resend-verification   login required              3 per 15 minutes
    POST /api/v1/auth/forgot-password       {"email": "..."}            always replies 202, never reveals if the email exists
    POST /api/v1/auth/reset-password        {"token": "...", "password": "..."}   link valid 1 hour, works once
    POST /api/v1/admin/cleanup              admin only, removes used or expired tokens and read notifications older than 90 days

Reset also logs out every other device (refresh tokens are revoked) and marks the email as verified.
Login is NOT blocked for unverified emails. The frontend only shows a reminder.
Emails are sent with FastAPI BackgroundTasks (no n8n, no Zapier). Tokens are stored only as SHA-256 hashes.
Limits: 10 forgot-password requests per IP and 3 per email per 15 minutes (in memory, per server process).
Email backend (backend/.env):
- EMAIL_BACKEND=console (default): emails are printed in the backend terminal, nothing is sent. Copy the link from there.
- EMAIL_BACKEND=smtp: set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, EMAIL_FROM and FRONTEND_URL (the link base).
Housekeeping runs at most once per hour when someone asks for a password reset, or on demand with the admin cleanup route.
Tests: backend/app/tests/test_account_security.py
## Palm tuning (Phase 13A)
Tested on one real photo with backend/sweep_lines.py. With ridge cutoff 90 the life line broke into short pieces (longest 30 of 134 px) and was reported as unclear.
KEEP_PERCENTILE (lines.py) is now 85. The fate line rule is stricter (confidence 0.75, span 0.6) because at cutoff 80 it flipped to clear and disappeared again at 75 and 85, which looks like noise.
Limitation: tuned on ONE photo only. Add more real photos (different hands, light) to D:\MysticAI\test_palms and run: python sweep_lines.py
Tools (backend/): tune_lines.py (numbers per line), tune_life.py (cutoff test for one line), sweep_lines.py (all lines, all photos, several cutoffs).
## Security checklist (Phase 13B)
Automatic checks live in backend/app/tests/test_security_audit.py (run with pytest). Routes are read from app.openapi(), so new routes are checked automatically:
- every /api/v1 route answers 401 without login (except login, register, refresh, logout, verify-email, forgot-password, reset-password)
- every /admin route answers 403 for a normal user
- user B cannot read, delete or list user A's palm readings, chats and notifications, and "delete my data" only removes the caller's own rows
- forged, expired, wrong-type and deactivated-user tokens are rejected, the role always comes from the database
- login is rate limited, refresh cookie is HttpOnly + SameSite=lax, no password hash in API replies
- palm uploads above 8 MB are rejected, CORS only allows ALLOWED_ORIGINS
- security headers: X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Cache-Control no-store on /api
- .gitignore keeps .env, *.db and test_palms/ (real hand photos) out of git

Production rules (checked at startup when ENVIRONMENT=production, the server refuses to start otherwise):
- SECRET_KEY must be random and 32+ characters. Make one with: python -c "import secrets; print(secrets.token_urlsafe(48))"
- COOKIE_SECURE=true (needs HTTPS)
Not covered yet: dreams and reports cross-user access, in-memory rate limits reset on restart and are per server process, register tells if an email already exists (409, normal trade-off), CSRF is limited by SameSite=lax and the Bearer token header.
## Cross-user checks for dreams and reports (Phase 13C-1)
backend/app/tests/test_cross_user_library.py checks that user B gets 404 for user A's dream (open, delete), report (open, PDF, delete), and cannot create a report from A's dream or palm reading. B's lists, history and export never contain A's data, and "delete my data" only removes B's own rows. The owner can still use their own data.
## Palm accuracy audit (Phase 13C-2)
Tools (backend/, venv active): audit_palm.py (transforms every photo in D:\MysticAI\test_palms and prints measurements, saves palm_audit_report.txt), sweep_lines.py, tune_lines.py, tune_life.py.
Tests: backend/app/tests/test_palm_audit.py.

Verified with real measurements (1 photo, 768x1024):
- 21 landmarks come from the MediaPipe HandLandmarker model (detector.py). Nothing is invented.
- After mirror and 90/180/270 rotation the landmarks land where expected (mean error 0.5 to 1.9% of the shorter side) and orientation is correct (angle error 0 to 2 degrees).
- Palm length, width, finger ratio and hand size follow their formulas (unit tests) and do not change with rotation or mirroring.
- Dark, washed-out and blurry copies are blocked by the quality gate, so no lines are drawn for them. Blank and noise images give "no hand".
- Every detected line is darker than the skin beside it on the ORIGINAL photo (+13 to +34 grey levels), measured separately from the detector.
- Mirroring gives the same lines, so left and right hands work. hand_side is only a label chosen by the user. It does not change detection and is not checked against the photo.

Bug found and fixed: the fate line appeared on rotated copies of the same hand but not upright. It is now shown only if it stays "clear" at ridge cutoffs 90 and 80 as well as the normal 85 (detection.py, _confirm_fate).

Thresholds (approximate, tuned on ONE photo):
- Photo: at least 300 px, at most 8 MB. Brightness below 40 too dark, above 220 too bright. Laplacian variance below 50 blurry. Palm length at least 15% of the shorter side.
- Lines: palm warped to 384 px canvas, ridge cutoff = 85th percentile (lines.py KEEP_PERCENTILE), pieces under 40 px dropped, the longest piece must cover 20% of its zone, and be at least 8 grey levels darker than its surroundings (MIN_DEPTH).
- Evidence score = 0.40 x span + 0.25 x depth + 0.20 x ridge strength + 0.15 x continuity. It is not a probability.
- heart, head, life: clear if score 0.55 and span 0.55, faint if score 0.35 and span 0.35, otherwise unclear. Fate: clear only if score 0.75 and span 0.6 and stable (see above).

Remaining limitations:
- No ground-truth annotations yet, so there is NO accuracy percentage. Consistency is not the same as correctness.
- Only one real photo was tested. Different hands, light and skin tones are untested. No back-of-hand, fist or face test images yet.
- The continuity term was 1.00 in every run, so it adds no information. Score weights are hand-picked, not calibrated.
- The sharpness metric depends on contrast and resolution, so it can misjudge some photos.
- The check that the chosen hand_side matches the photo is not implemented.
## Dream AI v2 (Phase 13D)
No new route. POST /api/v1/dreams/interpret returns the old fields plus two optional new ones: contrasts (up to 3) and unresolved_details (up to 4). Old saved dreams still load.
Prompt (backend/app/services/dream.py): every section has one job (short summary, deeper combined meaning, chronological flow, only the key moments, natural 2 to 5 word theme titles, symbols explained in the context of this dream, contrasts, an ending that names unresolved details, reflection questions that name a concrete part of the dream). Interpretations stay possibilities. The disclaimer is unchanged.
Enforced in code: language and script check (Roman Urdu and English must not contain Urdu/Arabic-script characters, no Devanagari anywhere, Urdu and Sindhi must not be mostly English letters). A wrong answer is asked again once with the problem named, then refused with a clear error. Near-identical moments, questions, contrasts and unresolved details are removed. Lists are capped.
Only enforced by the prompt, so only as reliable as the AI model: less repetition between sections, keeping events, order and emotions, not inventing details, specific questions.
Check with the real AI: python try_dream.py roman-ur  (prints every section, a script check and a word-overlap table between sections).
Tests: backend/app/tests/test_dream_regression.py (sample dream, AI mocked).
## Premium border system (Phase 13E)
Extends the existing animated border system (globals.css, components/ui). No route, API or layout changed.
- Page accents: the shell sets data-accent from the URL (lib/accent.ts). Dashboard purple #6D4AFF, Palm AI aqua #00BFA6, Dream AI lavender #A78BFA, Numerology gold #D6B36A, Assistant blue #3B82F6, Reports teal #14B8A6, History indigo #6366F1, Notifications coral #F97373, Profile sky #38BDF8, Privacy emerald #10B981, Settings slate #64748B. Each has --accent (borders, fills), --accent-2, --accent-ink (text and icons, darker for contrast) and --accent-btn (button fill).
- Existing classes (text-primary, bg-primary, bg-lavender, hover:border-primary) are remapped inside [data-accent], so views follow their page color without edits.
- Borders: --color-line darkened to #D8D3EA. Cards 2px, highlighted panels (conic, light, neon, aqua) 3px, inputs and boxes 1.5px (2px on 1x screens, because Chrome draws 1.5px as 1px there).
- Variants: subtle, aurora, conic, light, neon, mouse, scan, gold, and the new aqua (Aqua Glow). Use <Card variant="aqua">.
- Bug fixed: conic-style rings built their gradient on the parent, so the angle never changed. The gradient is now set on ::before where --ab-angle is animated.
- Hover: cards lift 5px with accent border and glow, lucide icons tilt (interactive cards only), buttons use an accent gradient that slides and a press scale, nav items slide and show an animated indicator (framer-motion layoutId), inputs get an accent focus ring.
- Numerology: six number cards (aurora ring in gold and lavender), large number badges, spaced keyword chips, gold-ringed "Your Numerology Profile" panel.
- Performance: only transform, opacity and background-position are animated. Ring animations are off on screens under 768px, with prefers-reduced-motion, and in lite mode (navigator.deviceMemory <= 4 or 2 or fewer cores sets html[data-fx="lite"]). Framer Motion uses reducedMotion="user".
Not done: image hover zoom (it would move the palm overlay off the photo, so images are untouched). Report preview, chat and admin panels follow the accent through the shared rules, but were not individually restyled.
Files: lib/accent.ts (new), app/globals.css, components/ui/animated-border.tsx, button.tsx, gradient-button.tsx, components/dashboard/sidebar.tsx, dashboard-shell.tsx, numerology-view.tsx, components/admin/admin-shell.tsx, components/palm/palm-studio.tsx. Backups: *.ui.bak.
## Full testing pass (Phase 13F) - 2026-12-20 18:41
| Phase | Test | Result |
|---|---|---|
| 13F | Backend pytest | PASSED |
| 13F | Alembic single head | PASSED |
| 13F | Alembic current | PASSED |
| 13F | Backend pip check | PASSED |
| 13F | Frontend lint | PASSED |
| 13F | Frontend build | PASSED |
| 13F | Frontend npm audit | PASSED |
Full output: docs/test_report.txt

- Phase 14 files added: render.yaml, netlify.toml, docs/deployment.md. Deploy steps: see docs/deployment.md (Supabase, Render, Netlify).

- Phase 14 files added: render.yaml, netlify.toml, docs/deployment.md. Deploy steps: see docs/deployment.md (Supabase, Render, Netlify).
