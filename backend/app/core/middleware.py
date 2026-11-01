import time
import uuid
import logging
from typing import Callable
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse
from app.core.config import settings
from app.core.logging_config import logger, request_id_var, redact_sensitive_data
from app.core.metrics import metrics_collector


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
    Enterprise-grade request audit logger & metrics collector:
    - Generates / propagates unique X-Request-ID for distributed tracing
    - Tracks API throughput, errors, and latencies in real time
    - Redacts authorization tokens, credentials, and sensitive parameters
    """
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        start_time = time.time()
        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path
        method = request.method

        # 1. Assign or propagate correlation Request ID
        incoming_req_id = request.headers.get("X-Request-ID")
        req_id = incoming_req_id if incoming_req_id else uuid.uuid4().hex[:16]
        request.state.request_id = req_id
        token_ctx = request_id_var.set(req_id)

        try:
            response = await call_next(request)
            duration_ms = round((time.time() - start_time) * 1000, 2)

            # 2. Inject X-Request-ID into response header
            response.headers["X-Request-ID"] = req_id

            # 3. Update real-time system metrics
            metrics_collector.record_request(
                method=method,
                path=path,
                status_code=response.status_code,
                duration_ms=duration_ms,
                request_id=req_id,
                client_ip=client_ip
            )

            # 4. Structured audit logging (skips noisy static health probes)
            if not path.endswith("/health") and not path.endswith("/ready") and not path.endswith("/nginx-health"):
                safe_query = redact_sensitive_data(str(request.query_params)) if request.query_params else ""
                query_info = f"?{safe_query}" if safe_query else ""
                log_msg = f"{method} {path}{query_info} -> {response.status_code} ({duration_ms}ms) [IP: {client_ip}]"
                if response.status_code >= 500:
                    logger.error(log_msg)
                elif response.status_code >= 400:
                    logger.warning(log_msg)
                else:
                    logger.info(log_msg)

            return response
        except Exception as exc:
            duration_ms = round((time.time() - start_time) * 1000, 2)
            metrics_collector.record_request(
                method=method,
                path=path,
                status_code=500,
                duration_ms=duration_ms,
                request_id=req_id,
                client_ip=client_ip,
                error_detail=str(exc)
            )
            logger.error(f"UNHANDLED EXCEPTION on {method} {path} ({duration_ms}ms) [IP: {client_ip}]: {str(exc)}", exc_info=True)
            raise exc
        finally:
            request_id_var.reset(token_ctx)

