import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.routers import account, admin, auth, catalog, checkout, public

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    docs_url=None if settings.is_production else "/api/docs",
    redoc_url=None,
    openapi_url=None if settings.is_production else "/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "X-Requested-With"],
)

UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}
CSRF_EXEMPT = {"/api/v1/payments/razorpay/webhook"}  # server-to-server, HMAC-signed


@app.middleware("http")
async def security(request: Request, call_next):
    # CSRF: session cookie is SameSite=Lax, and state-changing calls must carry a custom
    # header. Browsers can't add custom headers cross-site without a CORS preflight,
    # which only our own origins pass.
    if request.method in UNSAFE and request.url.path.startswith("/api/") and request.url.path not in CSRF_EXEMPT:
        if request.headers.get("X-Requested-With") != "syn6":
            return JSONResponse({"detail": "Missing request header."}, status_code=403)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    if settings.is_production:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response


for r in (auth.router, catalog.router, account.router, checkout.router, public.router, admin.router):
    app.include_router(r, prefix="/api/v1")

# uploaded product images and datasheets (validated on upload)
app.mount("/media", StaticFiles(directory=settings.media_dir), name="media")


@app.get("/api/health", include_in_schema=False)
def health():
    return {"status": "ok", "payments_enabled": settings.razorpay_enabled}
