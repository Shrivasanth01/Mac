from pydantic_settings import BaseSettings
from typing import List, Union, Optional
from pydantic import AnyHttpUrl, field_validator
import os

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DEFAULT_DB_PATH = os.path.join(BASE_DIR, "school_erp.db").replace("\\", "/")

class Settings(BaseSettings):
    PROJECT_NAME: str = "School Management System — Premium School ERP"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Environment mode: development, staging, production, testing
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    
    # Security & JWT configuration
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super-secret-jwt-key-school-erp-2026-production-ready")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))  # Default 24 hours
    PASSWORD_RESET_TOKEN_EXPIRE_MINUTES: int = 30  # 30-minute expiry for reset tokens
    
    # Password Complexity Policy
    PASSWORD_MIN_LENGTH: int = 8
    PASSWORD_REQUIRE_UPPERCASE: bool = True
    PASSWORD_REQUIRE_LOWERCASE: bool = True
    PASSWORD_REQUIRE_DIGIT: bool = True
    PASSWORD_REQUIRE_SPECIAL: bool = True
    
    # Rate Limiting & Brute Force Defense
    RATE_LIMIT_LOGIN_MAX_ATTEMPTS: int = 5
    RATE_LIMIT_LOGIN_WINDOW_SECONDS: int = 60
    RATE_LIMIT_LOCKOUT_SECONDS: int = 900  # 15 minutes lockout
    RATE_LIMIT_LOGIN_LOCKOUT_SECONDS: int = 900
    
    # HTTP Security & Payload Limits
    MAX_REQUEST_SIZE_BYTES: int = 15 * 1024 * 1024  # 15 MB
    
    # Database configuration (Dual Database Support: SQLite for dev, PostgreSQL for production)
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")
    POSTGRES_POOL_SIZE: int = int(os.getenv("POSTGRES_POOL_SIZE", "20"))
    POSTGRES_MAX_OVERFLOW: int = int(os.getenv("POSTGRES_MAX_OVERFLOW", "10"))
    
    # Automated Backup Settings
    BACKUP_DIR: str = os.getenv("BACKUP_DIR", os.path.join(BASE_DIR, "backups"))
    BACKUP_RETENTION_DAYS: int = int(os.getenv("BACKUP_RETENTION_DAYS", "14"))
    
    # CORS Origins (Configurable per environment)
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3005",
        "http://127.0.0.1:3005",
        "http://localhost:8000",
        "http://127.0.0.1:8000"
    ]
    
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", os.path.join(BASE_DIR, "uploads"))
    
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
    
    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    @field_validator("SECRET_KEY")
    @classmethod
    def validate_production_secret(cls, v: str, info) -> str:
        # In production mode, reject insecure default key or keys under 32 chars
        env = os.getenv("ENVIRONMENT", "development").lower()
        if env == "production":
            if v == "super-secret-jwt-key-school-erp-2026-production-ready" or len(v) < 32:
                raise ValueError("CRITICAL SECURITY ERROR: Strong SECRET_KEY (min 32 characters) must be configured in production environment!")
        return v
    
    model_config = {
        "case_sensitive": True,
        "env_file": ".env",
        "extra": "ignore"
    }

    @property
    def is_postgres(self) -> bool:
        return self.DATABASE_URL.startswith("postgresql")

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")

settings = Settings()
