from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.core.config import settings
from app.core.permissions import get_current_active_user, get_user_role_slugs, get_user_permission_slugs
from app.models.user import User
from app.schemas.auth import LoginRequest, Token, ChangePasswordRequest
from app.schemas.user import UserOut, RoleSummary
from app.services.audit_service import log_activity

router = APIRouter()

@router.post("/login", response_model=Token)
def login(
    req: LoginRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    query = req.username_or_email.strip()
    user = db.query(User).filter(
        ((User.username == query) | (User.email == query)),
        User.is_deleted == False
    ).first()
    
    client_ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    if not user or not verify_password(req.password, user.hashed_password):
        log_activity(
            db=db,
            action="AUTH_LOGIN_FAILED",
            school_id=user.school_id if user else None,
            details={"attempted_identifier": query},
            ip_address=client_ip,
            user_agent=user_agent
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive. Please contact administration."
        )
        
    # Update last login
    user.last_login_at = datetime.utcnow()
    db.commit()
    
    role_slugs = get_user_role_slugs(user)
    
    access_token = create_access_token(
        subject=str(user.id),
        extra_claims={
            "username": user.username,
            "school_id": user.school_id,
            "roles": role_slugs,
            "is_superuser": user.is_superuser
        }
    )
    
    log_activity(
        db=db,
        user=user,
        action="AUTH_LOGIN_SUCCESS",
        details={"roles": role_slugs},
        ip_address=client_ip,
        user_agent=user_agent
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }


@router.get("/me", response_model=UserOut)
def get_current_user_profile(
    current_user: User = Depends(get_current_active_user)
):
    roles = [
        RoleSummary(id=ur.role.id, name=ur.role.name, slug=ur.role.slug)
        for ur in current_user.user_roles
        if ur.role and ur.role.is_active
    ]
    perms = get_user_permission_slugs(current_user)
    
    return UserOut(
        id=current_user.id,
        email=current_user.email,
        username=current_user.username,
        first_name=current_user.first_name,
        last_name=current_user.last_name,
        phone=current_user.phone,
        avatar_url=current_user.avatar_url,
        is_active=current_user.is_active,
        school_id=current_user.school_id,
        is_superuser=current_user.is_superuser,
        is_staff=current_user.is_staff,
        is_verified=current_user.is_verified,
        mfa_enabled=current_user.mfa_enabled,
        created_at=current_user.created_at,
        roles=roles,
        permissions=perms
    )


@router.post("/change-password")
def change_password(
    req: ChangePasswordRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    if not verify_password(req.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password verification failed"
        )
    if len(req.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be at least 6 characters"
        )
    
    current_user.hashed_password = get_password_hash(req.new_password)
    db.commit()
    
    log_activity(
        db=db,
        user=current_user,
        action="AUTH_PASSWORD_CHANGED"
    )
    
    return {"message": "Password changed successfully"}


@router.post("/logout")
def logout(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    log_activity(
        db=db,
        user=current_user,
        action="AUTH_LOGOUT"
    )
    return {"message": "Successfully logged out"}
