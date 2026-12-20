import httpx

from app.core.config import settings

BASE = "https://generativelanguage.googleapis.com/v1beta"
key = settings.gemini_api_key
print("Key set:", bool(key), "| length:", len(key), "| starts with AIza:", key.startswith("AIza"))
print("Has quotes or spaces:", any(c in key for c in " \"'"))
print("Model in use:", settings.gemini_model)

r = httpx.get(f"{BASE}/models?pageSize=100", headers={"x-goog-api-key": key}, timeout=30)
print("\nList models status:", r.status_code)
if r.status_code == 200:
    print("Available text models:")
    for m in r.json().get("models", []):
        if "generateContent" in m.get("supportedGenerationMethods", []) and "gemini" in m["name"]:
            print("  ", m["name"].replace("models/", ""))
else:
    print(r.text[:500])

body = {"contents": [{"role": "user", "parts": [{"text": "Say hi in one word."}]}]}
r = httpx.post(f"{BASE}/models/{settings.gemini_model}:generateContent", json=body, headers={"x-goog-api-key": key}, timeout=45)
print("\nTest call status:", r.status_code)
print(r.text[:600])