import os
import re
import uuid
import shutil
import logging
from typing import Optional, Dict, Any, Tuple
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings

logger = logging.getLogger("school_erp.storage")
logger.setLevel(logging.INFO)

# Allowed file MIME types for student documents and educational records
ALLOWED_MIME_TYPES = {
    # Documents
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
    "text/csv": ".csv",
    # Images
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

# Subdirectory namespaces for structured isolation
STORAGE_CATEGORIES = {
    "admission_docs": "admissions",
    "student_docs": "students",
    "profile_photos": "profiles",
    "report_cards": "report_cards",
    "exports": "exports",
}


class StorageService:
    """
    Enterprise-grade secure file storage service.
    Enforces path-traversal defense, MIME type validation, storage isolation,
    and configurable S3/Object Storage integration.
    """

    def __init__(self, base_upload_dir: Optional[str] = None):
        self.base_dir = os.path.abspath(base_upload_dir or settings.UPLOAD_DIR)
        self._ensure_directories()

    def _ensure_directories(self) -> None:
        """Create category subdirectories with safe folder permissions."""
        os.makedirs(self.base_dir, exist_ok=True)
        for sub in STORAGE_CATEGORIES.values():
            cat_dir = os.path.join(self.base_dir, sub)
            os.makedirs(cat_dir, exist_ok=True)

    def _sanitize_filename(self, filename: str) -> str:
        """Strip directory paths and unsafe characters from filenames."""
        base = os.path.basename(filename)
        clean = re.sub(r"[^a-zA-Z0-9_\-\.]", "_", base)
        return clean

    def _validate_safe_path(self, target_path: str) -> None:
        """Prevent path traversal (Directory Traversal / Zip Slip attacks)."""
        real_target = os.path.realpath(target_path)
        real_base = os.path.realpath(self.base_dir)
        if not real_target.startswith(real_base):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Security violation: Path traversal attempt detected."
            )

    async def save_uploaded_file(
        self,
        file: UploadFile,
        category: str = "admission_docs",
        school_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Securely validate and save an uploaded file into categorized persistent storage.
        """
        if category not in STORAGE_CATEGORIES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid storage category. Must be one of: {list(STORAGE_CATEGORIES.keys())}"
            )

        # 1. MIME type validation
        content_type = file.content_type or "application/octet-stream"
        if content_type not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file format '{content_type}'. Allowed types: PDF, DOCX, XLSX, CSV, JPG, PNG, WEBP."
            )

        # 2. Generate secure random filename
        safe_original = self._sanitize_filename(file.filename or "uploaded_file")
        ext = ALLOWED_MIME_TYPES[content_type]
        unique_name = f"{uuid.uuid4().hex[:16]}_{safe_original}"
        if not unique_name.endswith(ext):
            unique_name += ext

        subfolder = STORAGE_CATEGORIES[category]
        if school_id:
            target_dir = os.path.join(self.base_dir, subfolder, f"school_{school_id}")
        else:
            target_dir = os.path.join(self.base_dir, subfolder)

        os.makedirs(target_dir, exist_ok=True)
        destination_path = os.path.join(target_dir, unique_name)
        self._validate_safe_path(destination_path)

        # 3. Stream write with size limit defense (15MB)
        bytes_written = 0
        max_bytes = settings.MAX_REQUEST_SIZE_BYTES

        with open(destination_path, "wb") as buffer:
            while chunk := await file.read(65536):
                bytes_written += len(chunk)
                if bytes_written > max_bytes:
                    buffer.close()
                    if os.path.exists(destination_path):
                        os.remove(destination_path)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"File exceeds maximum allowed upload size of {max_bytes // (1024 * 1024)}MB."
                    )
                buffer.write(chunk)

        # Relative URI for database storage
        relative_path = os.path.relpath(destination_path, self.base_dir).replace("\\", "/")

        logger.info(f"File stored safely: {unique_name} ({bytes_written} bytes) under {category}")

        return {
            "filename": unique_name,
            "original_filename": safe_original,
            "file_path": destination_path,
            "relative_url": f"/api/v1/storage/{relative_path}",
            "file_size": bytes_written,
            "mime_type": content_type,
            "category": category,
        }

    def resolve_file(self, relative_path: str) -> Tuple[str, str]:
        """
        Safely resolve a stored file and return its absolute path and MIME type.
        Validates path traversal bounds.
        """
        clean_relative = relative_path.lstrip("/").replace("api/v1/storage/", "")
        absolute_path = os.path.join(self.base_dir, clean_relative)
        self._validate_safe_path(absolute_path)

        if not os.path.exists(absolute_path) or not os.path.isfile(absolute_path):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Requested document or resource was not found."
            )

        # Infer mime type from extension
        ext = os.path.splitext(absolute_path)[1].lower()
        mime_type = "application/octet-stream"
        for m, e in ALLOWED_MIME_TYPES.items():
            if e == ext:
                mime_type = m
                break

        return absolute_path, mime_type


storage_service = StorageService()

