# संपूर्ण मार्गदर्शन (मराठी)

## भाग 0: "Needs Manual Review" का दिसते?
ॲप जेव्हा Gemini AI ला कॉल करू शकत नाही, तेव्हा तो क्रॅश होत नाही. तो इनक्वायरी सेव्ह करतो आणि "Needs Manual Review / Medium" लावतो (असाइनमेंटची अट). हा बग नाही, हे fallback आहे.
"no api key" याचा अर्थ: backend ला `GEMINI_API_KEY` मिळाली नाही. कारणे:
1. `.env` फाइल बनवलीच नाही (फक्त `.env.example` आहे).
2. `.env` चुकीच्या फोल्डरमध्ये आहे (ती `backend/` मध्येच हवी).
3. key टाकली पण backend पुन्हा सुरू (restart) केला नाही.
4. `GEMINI_API_KEY=` नंतर स्पेस/कोट्स टाकले.
तपासणी: ब्राउझरमध्ये http://127.0.0.1:5000/api/health उघडा → `"ai_configured": true` दिसले पाहिजे. `false` असेल तर key पोहोचलीच नाही. ॲपमध्ये वर नारिंगी पट्टी दिसेल ("Gemini API key is missing").
जुन्या fallback नोंदी दुरुस्त करा: Dashboard → "Retry AI for all".

## भाग 1: VS Code मध्ये रन करणे
1. VS Code मध्ये File → Open Folder → `SmartSupportHub` निवडा.
2. Terminal → New Terminal (Ctrl+`).
3. **Backend:**
```
cd backend
python -m venv venv
venv\Scripts\activate          (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         (Mac/Linux: cp .env.example .env)
```
4. VS Code मध्ये `backend/.env` उघडा. `GEMINI_API_KEY=` च्या समोर key पेस्ट करा (स्पेस नको), Save (Ctrl+S).
5. `python app.py` → "Running on http://127.0.0.1:5000" दिसले पाहिजे. हा terminal चालू ठेवा.
6. **दुसरा terminal** (Terminal मधील + बटण):
```
cd frontend
npm install
npm run dev
```
7. http://localhost:5173 उघडा. एक सॅम्पल पाठवा, आता category "Support" / urgency "High" असे खरे AI निकाल दिसतील.
Gemini key मोफत: https://aistudio.google.com/apikey → Create API key.

## भाग 2: GitHub वर टाकणे
1. github.com वर New repository → नाव `SmartSupportHub` → **Public** → Create.
2. VS Code terminal (प्रोजेक्टच्या मुख्य फोल्डरमध्ये, `SmartSupportHub`):
```
git init
git add .
git status
```
`git status` मध्ये `.env` किंवा `node_modules` दिसू नये (असतील तर थांबा). मग:
```
git commit -m "Smart Support & Lead Triage Hub"
git branch -M main
git remote add origin https://github.com/<तुमचे-username>/SmartSupportHub.git
git push -u origin main
```
3. GitHub पेज refresh करून पाहा: README आणि `.env.example` दिसले पाहिजेत, `.env` नाही.
→ हीच **GitHub Repository URL**.

## भाग 3: Backend deploy (Render) + मोफत डेटाबेस (Neon)
**डेटाबेस:** neon.tech → Sign up → Create project → "Connection string" कॉपी करा (`postgresql://...`).
**Render:** render.com → Sign up with GitHub → New + → Web Service → repo निवडा.
- Root Directory: `backend`
- Runtime: Python 3
- Build Command: `pip install -r requirements.txt`
- Start Command: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2 --timeout 60`
- Instance type: Free
- Environment Variables: `GEMINI_API_KEY` (तुमची key), `DATABASE_URL` (Neon string), `PYTHON_VERSION` = `3.12.4`, `CORS_ORIGINS` = `http://localhost:5173` (हे नंतर Vercel URL ने बदलणार)
- Create Web Service. 3-5 मिनिटांनी URL मिळेल, उदा. `https://smart-support-api.onrender.com`.
- तपासा: `<URL>/api/health` उघडा → `"database":"connected"` आणि `"ai_configured":true`.
(मोफत Render ॲप निष्क्रिय असल्यास झोपते; पहिला लोड ~50 सेकंद घेऊ शकतो.)

## भाग 4: Frontend deploy (Vercel)
1. vercel.com → Sign up with GitHub → Add New → Project → repo निवडा.
2. Root Directory: `frontend` (Edit दाबून निवडा). Framework: Vite (आपोआप).
3. Environment Variables: `VITE_API_URL` = Render URL (शेवटी `/` नको).
4. Deploy. मिळालेली URL (उदा. `https://smartsupporthub.vercel.app`) = **Live Deployed App URL**.
5. आता Render → Environment → `CORS_ORIGINS` = ही Vercel URL (शेवटी `/` नको) → Save (redeploy होईल).
6. Incognito मध्ये Vercel URL उघडा → inquiry सबमिट करा → refresh करा → नोंद टिकते का ते पाहा.

## भाग 5: 2 मिनिटांचा video
1. loom.com (मोफत) किंवा mobile/PC screen recorder वापरा. YouTube वर Unlisted अपलोड केले तरी चालते.
2. SUBMISSION_GUIDE.md मधील script वाचून बोला: (0:00-1:00) live URL वर inquiry सबमिट, AI निकाल, dashboard, refresh, status Resolved. (1:00-2:00) एक खरा बग + दुरुस्ती कोडसह.
3. Link share setting: "Anyone with the link can view". Google Drive असेल तर Share → General access → Anyone with the link.

## भाग 6: Google Form कसा भरायचा
फॉर्ममधील प्रत्येक प्रश्नासमोर:
| प्रश्न | काय लिहायचे |
|---|---|
| Full Name | तुमचे पूर्ण नाव |
| Email | तुमचा ई-मेल |
| Phone/WhatsApp | तुमचा नंबर (+91 सह) |
| Primary Technical Track Preference | चार पर्यायांपैकी एक लिहा: `Backend & APIs` / `Frontend UI` / `AI & Prompting` / `QA & Growth` (तुम्हाला जे आवडते ते; हा प्रोजेक्ट Backend & APIs किंवा AI & Prompting ला जुळतो) |
| Live Deployed App URL | Vercel URL (भाग 4) |
| GitHub Repository URL | भाग 2 मधील URL |
| 2-Minute Video Link | Loom/Drive/YouTube लिंक (भाग 5) |
| Tech Stack Used | `Frontend: React + Vite + Axios | Backend: Flask + SQLAlchemy | Database: PostgreSQL (Neon) / SQLite | LLM: Google Gemini Flash` |
| Total Hours Spent | प्रत्यक्ष तुम्ही घालवलेले तास (खरा आकडा) |
Submit दाबण्याआधी: Incognito मध्ये Live URL तपासा, GitHub मध्ये `.env` नाही याची खात्री करा, video लिंक "Anyone with the link" असल्याची खात्री करा.

## सामान्य एरर
| एरर | उपाय |
|---|---|
| "Gemini API key is missing" | भाग 0 |
| "Gemini API key is invalid" | key पुन्हा कॉपी करा, `.env` Save केला का पाहा |
| "rate limit" | 1 मिनिट थांबा, मग "Retry AI" |
| "AI request failed (check model name / key)" | `.env` मध्ये `GEMINI_MODEL=gemini-2.5-flash` ठेवा किंवा `gemini-2.0-flash` वापरून पाहा |
| Frontend वर "Cannot reach the server" | backend चालू आहे का; Vercel वर `VITE_API_URL` आणि Render वर `CORS_ORIGINS` तपासा |
| `python` ओळखत नाही | `py -m venv venv` वापरा |
| PowerShell activate blocked | `Set-ExecutionPolicy -Scope Process Bypass` |

## भाग 7: key असूनही "Gemini API key is missing" दिसते? (check_setup.py)
backend टर्मिनलमध्ये (venv चालू असताना) चालवा:
```
cd backend
python check_setup.py
```
हे सांगते: `.env` सापडली का, key वाचली का, आणि Gemini ला खरा कॉल यशस्वी झाला का (नसेल तर नेमके कारण + उपाय).
सर्वात सामान्य चुका:
1. Notepad ने फाइल `.env.txt` नावाने सेव्ह केली → VS Code मध्ये फाइलचे नाव exactly `.env` करा.
2. `.env` `backend/` च्या आत नाही (मुख्य फोल्डरमध्ये बनवली).
3. key टाकल्यावर Save (Ctrl+S) केले नाही.
4. backend restart केला नाही (टर्मिनलमध्ये Ctrl+C, मग `python app.py`). `.env` बदलल्यावर restart आवश्यक आहे.
5. जुना backend टर्मिनल अजून चालू आहे आणि नवीन दुसऱ्या पोर्टवर सुरू झाला → सर्व टर्मिनल बंद करून एकच सुरू करा.
backend सुरू होताना टर्मिनलमध्ये "Gemini key: LOADED" किंवा "MISSING" अशी ओळ दिसते.
