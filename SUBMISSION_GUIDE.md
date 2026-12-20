# Submission guide (Winnoviz)

## GitHub upload
```bash
cd SmartSupportHub
git init && git add . && git status      # confirm no .env / node_modules / .db files are listed
git commit -m "Smart Support & Lead Triage Hub"
git branch -M main
git remote add origin https://github.com/<you>/SmartSupportHub.git
git push -u origin main
```

## Walkthrough video script (≈2 min, easy English)
**0:00–1:00 Live demo**
"Hi, I'm <name>. This is my Smart Support and Lead Triage Hub, live on Vercel with a Flask backend on Render. I'll submit an inquiry: 'Our checkout is down and we are losing orders.' When I submit, the backend sends it to Gemini Flash. Here is the result: category Support, urgency High, a one-line summary, and a suggested reply. Now the dashboard: the new inquiry is counted and appears in recent inquiries. In the inbox I can search and filter. I'll refresh the page — the data is still there because it is saved in the database. Now I open the inquiry and mark it Resolved."

**1:00–2:00 Bug and fix** (use one you really hit — two real ones from this build:)
1. *Fallback could not be tested.* In `ai_service.py` I first wrote `def triage_message(..., caller=call_gemini)`. Python binds a default argument when the function is defined, so my test mock was ignored and the real API was called. Fix: `caller=None` and `caller = caller or call_gemini` inside the function. Show the 2 lines, then show the test that simulates a 429 and the dashboard showing Needs Manual Review.
2. *Mobile menu stacked vertically.* My global `nav{flex-direction:column}` rule overrode the bottom navigation. Fix: `.bottom-nav{flex-direction:row}`. Show before/after at phone width.
Say: "AI output is untrusted, so I validate every key and value; if anything fails the inquiry is still saved as Needs Manual Review."

## Google Form fields (fill with your own details)
1 Full name · 2 Email · 3 Phone/WhatsApp · 4 Track (suggest: Backend & APIs or AI & Prompting) · 5 Live URL (Vercel) · 6 GitHub URL · 7 Video link (set "Anyone with the link") · 8 Tech stack: *React, Vite, Axios / Flask, SQLAlchemy / SQLite or Postgres / Google Gemini Flash* · 9 Total hours (your real number)

## Pre-submission checklist
- [ ] Live URL opens in Incognito, submit works, record is still there after refresh
- [ ] Backend `/api/health` shows `ai_configured: true`
- [ ] Repo has `.env.example` files, no `.env`, no keys, README present
- [ ] Video permission = Anyone with the link
- [ ] You can explain `ai_service.py`, `routes.py` and the fallback flow in your own words
