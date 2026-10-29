from pydantic_settings import BaseSettings
from typing import List, Union
from pydantic import AnyHttpUrl, field_validator
import os

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DEFAULT_DB_PATH = os.path.join(BASE_DIR, "school_erp.db").replace("\\", "/")

class Settings(BaseSettings):
    PROJECT_NAME: str = "School Management System — Premium School ERP"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-jwt-key-school-erp-2026-production-ready")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database: defaults to SQLite for immediate local zero-dependency run, seamless with PostgreSQL in prod
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3005",
        "http://127.0.0.1:3005",
        "http://localhost:8000",
        "http://127.0.0.1:8000"
    ]
    
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./uploads")
    
    # Email / SMTP Configuration (Phase 7)
    SMTP_HOST: str = os.getenv("SMTP_HOST", "localhost")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "1025"))
    SMTP_USER: Union[str, None] = os.getenv("SMTP_USER", None)
    SMTP_PASSWORD: Union[str, None] = os.getenv("SMTP_PASSWORD", None)
    SMTP_FROM_EMAIL: str = os.getenv("SMTP_FROM_EMAIL", "notifications@school.edu.in")
    SMTP_FROM_NAME: str = os.getenv("SMTP_FROM_NAME", "Delhi Public International School")
    SMTP_TLS: bool = os.getenv("SMTP_TLS", "False").lower() in ("true", "1", "t")
    EMAIL_DEV_MODE: bool = os.getenv("EMAIL_DEV_MODE", "True").lower() in ("true", "1", "t")

    # SMS Configuration (Phase 7)
    SMS_PROVIDER: str = os.getenv("SMS_PROVIDER", "mock")
    SMS_API_KEY: Union[str, None] = os.getenv("SMS_API_KEY", None)
    SMS_SENDER_ID: str = os.getenv("SMS_SENDER_ID", "DPISMS")
    SMS_DEV_MODE: bool = os.getenv("SMS_DEV_MODE", "True").lower() in ("true", "1", "t")

    # Web Push Configuration (Phase 7)
    VAPID_PUBLIC_KEY: Union[str, None] = os.getenv("VAPID_PUBLIC_KEY", None)
    VAPID_PRIVATE_KEY: Union[str, None] = os.getenv("VAPID_PRIVATE_KEY", None)
    VAPID_CLAIMS_SUB: str = os.getenv("VAPID_CLAIMS_SUB", "mailto:admin@school.edu.in")
    
    model_config = {
        "case_sensitive": True,
        "env_file": ".env"
    }

settings = Settings()
