<<<<<<< HEAD
# 📬 Smart Support & Lead Triage Hub

An AI-powered customer-inquiry platform. Customers submit a message through a public form; the Flask backend sends it to **Google Gemini Flash**, validates the strict JSON answer (category, urgency, summary, suggested reply), stores everything in a database, and admins manage it from a dashboard and inbox. If the AI fails for any reason, the inquiry is still saved with a safe fallback and flagged **Needs Manual Review**.

| Form | Dashboard |
|---|---|
| ![form](docs/screenshots/form.png) | ![dashboard](docs/screenshots/dashboard.png) |
| **Inbox** | **Inquiry details** |
| ![inbox](docs/screenshots/inbox.png) | ![details](docs/screenshots/details.png) |

Mobile layout (bottom navigation, card list): `docs/screenshots/mobile.png`

## Problem statement
Small teams get a mixed stream of sales leads, support issues, billing questions and spam. Sorting it by hand is slow, so urgent issues wait. This app triages each message instantly and drafts a reply.

## Key features
- Public form with validation: name, **separate Email and Mobile fields** (at least one), message; loading state, duplicate-submit protection, AI result shown after submit
- Dashboard: 5 stat cards, 14-day trend chart, category breakdown, recent inquiries, manual-review alert
- Inbox: search, filters (status / category / urgency), sort by date, pagination, inline status change; table on desktop, cards on mobile
- Inquiry details modal / page: chat-style view, editable suggested reply, copy, status update, **Retry AI triage**, delete with confirmation
- Robust AI handling: timeout, 429, invalid key, network, 5xx, malformed JSON, wrong values → fallback saved, logged with Python `logging`, never a 500
- Demo dataset (60 inquiries over 30 days) seeded on first run

## Tech stack
React 18 + Vite + Axios + React Router · Flask 3 + Flask-CORS + SQLAlchemy · SQLite (local) / persistent disk or Postgres (production) · Google Gemini Flash via official `google-genai` SDK · Vercel (frontend) · Render (backend)

## Architecture
```
React (Vercel) ──Axios──► Flask REST API (Render)
                            ├─ routes.py      validation, endpoints
                            ├─ ai_service.py  Gemini call → validate JSON → fallback_result()
                            ├─ models.py      SQLAlchemy Inquiry model
                            └─ database.py    SQLite file (persistent disk) / Postgres
```
The API key lives only in the backend environment; the browser never sees it.

## Folder structure
```
SmartSupportHub/
├── frontend/  src/{components,pages,services,styles,utils} · App.jsx · main.jsx · package.json · .env.example · vercel.json
├── backend/   app.py · config.py · database.py · models.py · routes.py · ai_service.py · seed.py · tests/ · requirements.txt · .env.example · instance/
├── docs/screenshots/   render.yaml   TEST_REPORT.md   SETUP_MARATHI.md   SUBMISSION_GUIDE.md
```

## Database schema (`inquiries`)
`id` PK · `customer_name` · `contact` · `message` · `category` · `urgency` · `summary` · `suggested_reply` · `status` (New/Reviewed/Resolved) · `ai_processing_status` (success/fallback) · `ai_error` (short safe code, e.g. `RATE_LIMIT`) · `created_at` · `updated_at`

## API
All responses: `{"success": true, "data": …}` or `{"success": false, "error": {"message": "…", "fields": {…}}}`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/inquiries` | Validate → AI triage → save. Body: `customer_name`, `email` and/or `phone`, `message` |
| GET | `/api/inquiries` | List. Query: `status`, `category`, `urgency`, `q`, `sort=newest\|oldest`, `page`, `per_page` |
| GET | `/api/inquiries/<id>` | One inquiry |
| PATCH | `/api/inquiries/<id>/status` | `{"status": "Reviewed"}` |
| POST | `/api/inquiries/<id>/retry-ai` | Re-run AI triage |
| DELETE | `/api/inquiries/<id>` | Delete |
| GET | `/api/dashboard/stats` | Totals, trend, category counts, recent |
| GET | `/api/health` | Health + whether AI key is configured |

## Gemini API setup
1. Open https://aistudio.google.com/apikey and create a free key.
2. Put it in `backend/.env` as `GEMINI_API_KEY=...` (never commit `.env`).

## Local installation
**Backend**
```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # add GEMINI_API_KEY
python app.py                                         # http://127.0.0.1:5000
```
**Frontend**
```bash
cd frontend
npm install
npm run dev                                           # http://localhost:5173 (proxies /api to :5000)
```
Environment variables are documented in both `.env.example` files.

## Testing & testing the fallback
```bash
cd backend && pytest -v        # 26 tests, Gemini failures are simulated
```
Live check: start the backend **without** `GEMINI_API_KEY` (or with a wrong one), submit an inquiry → it is saved as *Needs Manual Review / Medium* and the dashboard shows a warning. Add a valid key and press **Retry AI triage**. See `TEST_REPORT.md`.

## Deployment
**Backend → Render (free):** root dir `backend`, build `pip install -r requirements.txt`, start `gunicorn app:app --bind 0.0.0.0:$PORT`, health check `/api/health`. Env: `GEMINI_API_KEY`, `DATABASE_URL` (free Neon Postgres connection string - Render free disks are ephemeral), `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`. A paid Render Disk with `DATABASE_URL=sqlite:////var/data/smart_support.db` also works. Full beginner steps: `SETUP_MARATHI.md`.
**Frontend → Vercel:** import repo, root dir `frontend`, framework Vite, env `VITE_API_URL=https://<your-render-service>.onrender.com`.
Then update `CORS_ORIGINS` on Render with the final Vercel URL and redeploy.

## Future enhancements
Admin login, email/WhatsApp notifications, multi-language replies, analytics export, rate limiting, webhooks.
=======
# smart-support-lead-triage-hub
Smart Support and Lead Triage Hub using AI
>>>>>>> e7c88d396dae80f62aaa11dc9966d90191c5c518
