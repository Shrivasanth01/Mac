import time
import logging
from typing import Callable
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse
from app.core.config import settings

logger = logging.getLogger("school_erp.security")
logger.setLevel(logging.INFO)
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        "[%(asctime)s] [%(levelname)s] [SECURITY] %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Injects enterprise-grade HTTP security headers on all responses
    to prevent clickjacking, MIME-sniffing, XSS, and unauthorized embedding.
    """
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)
        
        # Security Headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"
        
        # Content Security Policy (allows local UI assets, fonts, inline styles for charts)
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob: https:; "
            "font-src 'self' data:; "
            "connect-src 'self' https: http://localhost:* http://127.0.0.1:*; "
            "frame-ancestors 'none';"
        )
        
        # HSTS in production or over HTTPS
        if settings.ENVIRONMENT == "production" or request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
            
        return response


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    """
    Enforces maximum request payload limits to defend against resource exhaustion DoS attacks.
    """
    def __init__(self, app, max_size_bytes: int = settings.MAX_REQUEST_SIZE_BYTES):
        super().__init__(app)
        self.max_size_bytes = max_size_bytes

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                length = int(content_length)
                if length > self.max_size_bytes:
                    logger.warning(
                        f"Request payload exceeded limit ({length} bytes > {self.max_size_bytes} bytes) "
                        f"from IP {request.client.host if request.client else 'Unknown'}"
                    )
                    return JSONResponse(
                        status_code=413,
                        content={
                            "detail": f"Payload too large. Maximum permitted request size is {self.max_size_bytes // (1024 * 1024)}MB."
                        }
                    )
            except ValueError:
                pass

        return await call_next(request)


class StructuredLoggingMiddleware(BaseHTTPMiddleware):
    """
    Structured request audit logger recording access duration, endpoint paths,
    and HTTP response status without leaking authorization tokens or sensitive data.
    """
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        start_time = time.time()
        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path
        method = request.method

        try:
            response = await call_next(request)
            duration_ms = round((time.time() - start_time) * 1000, 2)
            
            # Log non-healthcheck queries or slow requests
            if not path.endswith("/health"):
                log_msg = f"{method} {path} -> {response.status_code} ({duration_ms}ms) [IP: {client_ip}]"
                if response.status_code >= 400:
                    logger.warning(log_msg)
                else:
                    logger.info(log_msg)
                    
            return response
        except Exception as exc:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            logger.error(f"UNHANDLED ERROR: {method} {path} ({duration_ms}ms) [IP: {client_ip}]: {str(exc)}")
            raise exc

