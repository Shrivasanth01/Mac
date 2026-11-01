import os
import re
import sys
import json
import logging
from logging.handlers import RotatingFileHandler
from contextvars import ContextVar
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from app.core.config import settings

# Thread-safe ContextVar to correlate logs with incoming HTTP request IDs
request_id_var: ContextVar[Optional[str]] = ContextVar("request_id", default=None)

# Regular expressions for scrubbing sensitive information from log messages
SENSITIVE_PATTERNS = [
    # Passwords and credentials
    (re.compile(r'("(?:password|new_password|old_password|hashed_password|secret|api_key|token)":\s*)"[^"]*"', re.IGNORECASE), r'\1"[REDACTED]"'),
    (re.compile(r'((?:password|secret|key|token)=)[^\s&]+', re.IGNORECASE), r'\1[REDACTED]'),
    # Authorization header tokens
    (re.compile(r'(Bearer\s+)[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+\.?[A-Za-z0-9\-_=]*', re.IGNORECASE), r'\1[REDACTED_JWT]'),
    # Payment card numbers (13 to 19 digits)
    (re.compile(r'\b(?:\d[ -]*?){13,19}\b'), r'[REDACTED_CARD]'),
    # Government IDs (e.g. Aadhaar 12-digit pattern)
    (re.compile(r'\b\d{4}\s\d{4}\s\d{4}\b'), r'[REDACTED_ID]'),
]


def redact_sensitive_data(text: str) -> str:
    """Scrub passwords, secrets, JWT tokens, and card numbers from log strings."""
    if not isinstance(text, str):
        return text
    sanitized = text
    for pattern, replacement in SENSITIVE_PATTERNS:
        sanitized = pattern.sub(replacement, sanitized)
    return sanitized


class SensitiveDataFilter(logging.Filter):
    """Logging filter that scrubs sensitive credentials from record messages."""
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = redact_sensitive_data(record.msg)
        if isinstance(record.args, dict):
            record.args = {k: redact_sensitive_data(str(v)) for k, v in record.args.items()}
        elif isinstance(record.args, tuple):
            record.args = tuple(redact_sensitive_data(str(v)) for v in record.args)
        return True


class StructuredJsonFormatter(logging.Formatter):
    """
    Structured formatter generating timestamped, correlation-indexed log records.
    """
    def format(self, record: logging.LogRecord) -> str:
        req_id = request_id_var.get() or getattr(record, "request_id", None) or "system"
        log_entry: Dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": redact_sensitive_data(record.getMessage()),
            "request_id": req_id,
            "environment": getattr(settings, "ENVIRONMENT", "development"),
        }

        if record.exc_info:
            log_entry["exception"] = self.formatException(record.exc_info)

        # Standard structured output string
        return (
            f"[{log_entry['timestamp']}] [{log_entry['level']}] "
            f"[{log_entry['logger']}] [req:{log_entry['request_id']}] "
            f"{log_entry['message']}"
            + (f"\n{log_entry['exception']}" if "exception" in log_entry else "")
        )


def setup_centralized_logging() -> logging.Logger:
    """
    Initialize root application logger with stdout and rotating file handlers,
    redaction filters, and optional Sentry integration.
    """
    app_logger = logging.getLogger("school_erp")
    
    # Determine log level based on environment or settings
    level_name = os.getenv("LOG_LEVEL", "INFO").upper()
    log_level = getattr(logging, level_name, logging.INFO)
    app_logger.setLevel(log_level)

    # Avoid duplicate handlers if already initialized
    if app_logger.handlers:
        return app_logger

    app_logger.addFilter(SensitiveDataFilter())

    formatter = StructuredJsonFormatter()

    # 1. Console / Container Stdout Handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(log_level)
    console_handler.setFormatter(formatter)
    console_handler.addFilter(SensitiveDataFilter())
    app_logger.addHandler(console_handler)

    # 2. Rotating File Handler (10MB per file, 5 backups)
    log_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "logs"))
    try:
        os.makedirs(log_dir, exist_ok=True)
        log_file = os.path.join(log_dir, "school_erp.log")
        file_handler = RotatingFileHandler(
            log_file,
            maxBytes=10 * 1024 * 1024,  # 10 MB
            backupCount=5,
            encoding="utf-8"
        )
        file_handler.setLevel(log_level)
        file_handler.setFormatter(formatter)
        file_handler.addFilter(SensitiveDataFilter())
        app_logger.addHandler(file_handler)
    except Exception as e:
        sys.stderr.write(f"Warning: Could not initialize rotating log file: {e}\n")

    # 3. Optional Sentry Error Tracking Integration
    sentry_dsn = os.getenv("SENTRY_DSN")
    if sentry_dsn:
        try:
            import sentry_sdk
            sentry_sdk.init(
                dsn=sentry_dsn,
                environment=settings.ENVIRONMENT,
                send_default_pii=False,
                traces_sample_rate=0.1
            )
            app_logger.info("Sentry error tracking integration initialized successfully.")
        except ImportError:
            app_logger.warning("SENTRY_DSN provided but 'sentry-sdk' is not installed.")
        except Exception as e:
            app_logger.error(f"Failed to initialize Sentry: {e}")

    return app_logger


# Global initialized logger instance
logger = setup_centralized_logging()

