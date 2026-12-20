"""Run:  python check_setup.py   -> tells you exactly why Gemini is not working."""
import glob, os, sys
from config import BASE_DIR, ENV_PATH, Config

print("Backend folder :", BASE_DIR)
print("Python         :", sys.version.split()[0])
ok = True

print("\n[1] .env file")
stray = [os.path.basename(f) for f in glob.glob(os.path.join(BASE_DIR, ".env*"))]
print("    files starting with .env here:", stray or "NONE")
if not os.path.exists(ENV_PATH):
    ok = False
    print("    ❌ '.env' not found in backend/.")
    if ".env.txt" in stray:
        print("    👉 Your file is named '.env.txt' (Notepad adds .txt). Rename it to exactly '.env'.")
    else:
        print("    👉 Create it:  copy .env.example .env   (Windows)   |   cp .env.example .env   (Mac/Linux)")
else:
    print("    ✅ found:", ENV_PATH)

print("\n[2] GEMINI_API_KEY")
key = Config.GEMINI_API_KEY
if not key:
    ok = False
    print("    ❌ key is empty. Open backend/.env and write:  GEMINI_API_KEY=AIza...   (no spaces, no quotes), then Save (Ctrl+S).")
else:
    print(f"    ✅ loaded ({len(key)} chars, starts with {key[:4]}...)")
    if not key.startswith("AIza"):
        print("    ⚠ Gemini keys normally start with 'AIza'. Check you copied the full key from aistudio.google.com/apikey")

if key:
    print(f"\n[3] Live call to Gemini (model {Config.GEMINI_MODEL})")
    import ai_service
    try:
        raw = ai_service.call_gemini("Test User", "test@example.com", "Hi, what is the price of your pro plan?",
                                     {"GEMINI_API_KEY": key, "GEMINI_MODEL": Config.GEMINI_MODEL, "GEMINI_TIMEOUT_SECONDS": 20})
        print("    ✅ Gemini replied. Parsed result:", ai_service.validate_ai_response(raw))
    except ai_service.AIError as e:
        ok = False
        print("    ❌ failed:", e.code, "|", str(e)[:300])
        hints = {"INVALID_API_KEY": "Key is wrong/expired. Create a new one at aistudio.google.com/apikey.",
                 "RATE_LIMIT": "Free quota hit. Wait 1 minute, or set GEMINI_MODEL=gemini-2.0-flash in .env.",
                 "NETWORK_ERROR": "No internet / firewall / VPN blocking generativelanguage.googleapis.com.",
                 "TIMEOUT": "Slow network. Try again.",
                 "AI_UNAVAILABLE": "Often a wrong model name. Try GEMINI_MODEL=gemini-2.0-flash in .env."}
        print("    👉", hints.get(e.code, "See detail above."))

print("\nRESULT:", "✅ All good - restart the backend (python app.py) and refresh the page." if ok else "❌ Fix the items above, then run this again.")
