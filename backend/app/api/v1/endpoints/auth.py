from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    validate_password_strength,
    create_password_reset_token,
    verify_password_reset_token
)
from app.core.config import settings
from app.core.permissions import get_current_active_user, get_user_role_slugs, get_user_permission_slugs
from app.core.rate_limiter import rate_limiter
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    Token,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest
)
from app.schemas.user import UserOut, RoleSummary
from app.services.audit_service import log_activity

router = APIRouter()

# Single-use revocation registry for password reset tokens
_used_password_reset_tokens = set()

@router.post("/login", response_model=Token)
def login(
    req: LoginRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    user_agent = request.headers.get("user-agent")

    # 1. Enforce brute-force lockout defense
    is_locked, retry_after = rate_limiter.is_locked_out(client_ip)
    if is_locked:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many failed login attempts. Please try again after {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)}
        )

    query = req.username_or_email.strip()
    user = db.query(User).filter(
        ((User.username == query) | (User.email == query)),
        User.is_deleted == False
    ).first()

    if not user or not verify_password(req.password, user.hashed_password):
        # Record failed attempt and check if threshold reached
        locked_out, retry_sec = rate_limiter.record_failed_attempt(
            identifier=client_ip,
            max_failures=settings.RATE_LIMIT_LOGIN_MAX_ATTEMPTS,
            window_seconds=settings.RATE_LIMIT_LOGIN_WINDOW_SECONDS,
            lockout_seconds=settings.RATE_LIMIT_LOGIN_LOCKOUT_SECONDS
        )

        log_activity(
            db=db,
            action="AUTH_LOGIN_FAILED",
            school_id=user.school_id if user else None,
            details={"attempted_identifier": query, "locked_out": locked_out},
            ip_address=client_ip,
            user_agent=user_agent
        )

        if locked_out:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many failed attempts. Temporary lockout activated. Try again in {retry_sec} seconds.",
                headers={"Retry-After": str(retry_sec)}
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

    # Authentication succeeded: reset rate limit tracking for client IP
    rate_limiter.clear(client_ip)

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
    
    is_valid, err_msg = validate_password_strength(req.new_password)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err_msg
        )
    
    current_user.hashed_password = get_password_hash(req.new_password)
    db.commit()
    
    log_activity(
        db=db,
        user=current_user,
        action="AUTH_PASSWORD_CHANGED"
    )
    
    return {"message": "Password changed successfully"}


@router.post("/forgot-password")
def forgot_password(
    req: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    query = req.username_or_email.strip()
    user = db.query(User).filter(
        ((User.username == query) | (User.email == query)),
        User.is_deleted == False
    ).first()
    
    reset_token = None
    if user and user.is_active:
        reset_token = create_password_reset_token(user.id)
        log_activity(
            db=db,
            user=user,
            action="AUTH_FORGOT_PASSWORD_REQUESTED",
            ip_address=request.client.host if request.client else None
        )
    
    # Generic safe response prevents account enumeration
    response = {
        "message": "If an active institutional account matches the provided identifier, password reset instructions have been dispatched."
    }
    # Return reset_token in dev/test environment for easy integration and test suites
    if settings.ENVIRONMENT != "production" and reset_token:
        response["dev_reset_token"] = reset_token
    return response


@router.post("/reset-password")
def reset_password(
    req: ResetPasswordRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    token_sig = req.token.split(".")[-1] if "." in req.token else req.token
    if token_sig in _used_password_reset_tokens:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has already been redeemed and cannot be reused"
        )

    user_id = verify_password_reset_token(req.token)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid, expired or tampered password reset token"
        )
        
    is_valid, err_msg = validate_password_strength(req.new_password)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err_msg
        )
        
    user = db.query(User).filter(User.id == user_id, User.is_deleted == False).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found or inactive"
        )
        
    user.hashed_password = get_password_hash(req.new_password)
    _used_password_reset_tokens.add(token_sig)
    db.commit()
    
    log_activity(
        db=db,
        user=user,
        action="AUTH_PASSWORD_RESET_COMPLETED",
        ip_address=request.client.host if request.client else None
    )
    
    return {"message": "Password has been successfully reset. You may now log in with your new credentials."}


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
