# Test Report

Executed in the build environment on 19 Dec 2026. **Not executed here:** real Gemini calls (the sandbox blocks `generativelanguage.googleapis.com`) and the Vercel/Render deployment, so they are marked *Manual* — run them yourself and fill in the result.

Backend: `cd backend && pytest -v` → **26 passed**. UI: Playwright against Flask + Vite (dev) — passed.

| ID | Scenario | Expected | Actual | Result |
|----|----------|----------|--------|--------|
| T01 | Submit valid inquiry (AI simulated) | 201, saved, status New, AI success | as expected | Pass |
| T02 | Invalid email | 422 with `email` field error | as expected | Pass |
| T03 | Empty message | 422 | as expected | Pass |
| T04 | Invalid phone / phone-only valid / no contact | 422 / 201 / 422 | as expected | Pass |
| T05 | Sales / Support / Billing / Spam / High urgency classification with real Gemini | Correct category + urgency | needs API key | Manual |
| T06 | Gemini timeout | Saved as Needs Manual Review / Medium, error `TIMEOUT`, no 500 | as expected | Pass (simulated) |
| T07 | Gemini rate limit (429) | Fallback, `RATE_LIMIT` | as expected | Pass (simulated) |
| T08 | Invalid API key / network down / 503 | Fallback with safe error code | as expected | Pass (simulated; also seen live: blocked network → `NETWORK_ERROR` fallback saved) |
| T09 | Malformed JSON / wrong enum / missing keys / empty fields | Rejected → fallback | 7 variants rejected | Pass |
| T10 | JSON wrapped in ```json fences, lowercase enums | Accepted + normalised | as expected | Pass |
| T11 | Fallback row present in DB | `ai_processing_status=fallback` | verified via DB | Pass |
| T12 | List, filter (category/status/urgency), search | Correct counts | as expected | Pass |
| T13 | Update status Reviewed → Resolved; invalid status | 200 / 422 | as expected | Pass |
| T14 | Duplicate submit within 30s | Second returns existing record | as expected | Pass |
| T15 | Dashboard stats (14-day trend, counts) & health | Correct | as expected | Pass |
| T16 | Seed data | 60 rows | 60 | Pass |
| T17 | UI: form → success card → dashboard → inbox → modal → status change | Works | as expected | Pass |
| T18 | UI: status persists after page reload | Resolved stays Resolved | as expected | Pass |
| T19 | UI: category filter, empty state, mobile (390px) no horizontal scroll | Works | as expected | Pass |
| T20 | Live Gemini classification | Valid JSON saved | — | Manual |
| T21 | Incognito test on deployed URL, restart persistence | Data remains | — | Manual |
