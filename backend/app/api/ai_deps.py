from fastapi import HTTPException

from app.core.config import settings
from app.services.ai.base import AIProvider
from app.services.ai.gemini import GeminiProvider


def get_ai_provider() -> AIProvider:
    if settings.ai_provider == "gemini" and settings.gemini_api_key:
        return GeminiProvider(settings.gemini_api_key, settings.gemini_model)
    raise HTTPException(status_code=503, detail="The AI service is not configured yet.")