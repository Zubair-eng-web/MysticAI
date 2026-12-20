from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1 import account_security, admin, assistant, auth, dream, feedback, history, maintenance, notifications, numerology, palm, privacy, reports
from app.core.config import settings

# Database tables are managed by Alembic migrations (alembic upgrade head).
app = FastAPI(title=settings.app_name, version="0.4.0")

MAX_PALM_REQUEST_BYTES = 9 * 1024 * 1024  # 8 MB image + form overhead


# Added BEFORE CORS on purpose: CORS is then the outer layer and also covers these error replies.
@app.middleware("http")
async def limit_palm_upload_size(request: Request, call_next):
    if request.method == "POST" and request.url.path == "/api/v1/palm/analyze":
        length = request.headers.get("content-length", "")
        if not length.isdigit():
            return JSONResponse({"detail": "Upload size is required."}, status_code=411)
        if int(length) > MAX_PALM_REQUEST_BYTES:
            return JSONResponse({"detail": "Image is too large. Maximum size is 8 MB."}, status_code=413)
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(numerology.router, prefix="/api/v1")
app.include_router(dream.router, prefix="/api/v1")
app.include_router(palm.router, prefix="/api/v1")
app.include_router(assistant.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(notifications.router, prefix="/api/v1")
app.include_router(history.router, prefix="/api/v1")
app.include_router(feedback.router, prefix="/api/v1")
app.include_router(privacy.router, prefix="/api/v1")
app.include_router(account_security.router, prefix="/api/v1")
app.include_router(maintenance.router, prefix="/api/v1")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": settings.app_name}


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response
