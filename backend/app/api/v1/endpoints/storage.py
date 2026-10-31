from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
from app.core.database import get_db
from app.core.permissions import get_current_active_user
from app.models.user import User
from app.services.storage_service import storage_service, STORAGE_CATEGORIES
from app.services.audit_service import log_activity

router = APIRouter()


@router.post("/upload", response_model=Dict[str, Any], status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form("admission_docs"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Secure authenticated upload for student documents, admission attachments,
    and institutional files.
    """
    result = await storage_service.save_uploaded_file(
        file=file,
        category=category,
        school_id=current_user.school_id
    )

    log_activity(
        db=db,
        user=current_user,
        action="STORAGE_FILE_UPLOADED",
        details={
            "filename": result["filename"],
            "category": category,
            "size": result["file_size"]
        }
    )
    return result


@router.get("/{file_path:path}")
def get_secure_file(
    file_path: str,
    current_user: User = Depends(get_current_active_user)
):
    """
    Protected document retrieval. Ensures only authenticated users can access
    stored student records, report cards, and uploaded files.
    """
    abs_path, mime_type = storage_service.resolve_file(file_path)
    return FileResponse(
        path=abs_path,
        media_type=mime_type,
        filename=abs_path.split("/")[-1]
    )

