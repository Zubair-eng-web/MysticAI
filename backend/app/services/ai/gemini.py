import logging

import httpx

from app.services.ai.base import AIError

logger = logging.getLogger("mysticai.ai")
BASE_URL = "https://generativelanguage.googleapis.com/v1beta"


class GeminiProvider:
    def __init__(self, api_key: str, model: str, transport: httpx.BaseTransport | None = None, timeout: float = 45.0):
        self._api_key = api_key
        self._model = model
        self._transport = transport
        self._timeout = timeout

    def generate_json(self, system: str, user: str) -> str:
        payload = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 4096,
                "responseMimeType": "application/json",
            },
        }
        url = f"{BASE_URL}/models/{self._model}:generateContent"
        try:
            with httpx.Client(timeout=self._timeout, transport=self._transport) as client:
                res = client.post(url, json=payload, headers={"x-goog-api-key": self._api_key})
        except httpx.HTTPError:
            logger.warning("Gemini request failed (network)")
            raise AIError("The AI service could not be reached. Please try again.") from None

        if res.status_code == 429:
            raise AIError("The AI service is busy right now. Please try again in a minute.")
        if res.status_code != 200:
            logger.warning("Gemini returned status %s", res.status_code)
            raise AIError("The AI service could not process this request. Please try again later.")

        try:
            parts = res.json()["candidates"][0]["content"]["parts"]
            text = "".join(p.get("text", "") for p in parts).strip()
        except (KeyError, IndexError, TypeError, ValueError):
            raise AIError("The AI service returned an empty answer. Try rewording your dream.") from None
        if not text:
            raise AIError("The AI service returned an empty answer. Try rewording your dream.")
        return text