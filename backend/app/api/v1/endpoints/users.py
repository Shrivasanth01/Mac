from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from app.core.database import get_db
from app.core.security import get_password_hash
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.rbac import UserRole, Role
from app.schemas.user import UserOut, UserCreate, UserUpdate, RoleSummary
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("", response_model=List[UserOut])
def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    role_slug: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin", "principal"])),
    db: Session = Depends(get_db)
):
    query = (
        db.query(User)
        .options(
            joinedload(User.user_roles).joinedload(UserRole.role)
        )
        .filter(User.is_deleted == False)
    )
    
    if current_user.school_id and not current_user.is_superuser:
        query = query.filter(User.school_id == current_user.school_id)
        
    if search:
        s = f"%{search.strip()}%"
        query = query.filter((User.first_name.ilike(s)) | (User.last_name.ilike(s)) | (User.email.ilike(s)) | (User.username.ilike(s)))
        
    users = query.offset(skip).limit(limit).all()
    
    result = []
    for u in users:
        roles = [
            RoleSummary(id=ur.role.id, name=ur.role.name, slug=ur.role.slug)
            for ur in u.user_roles if ur.role and ur.role.is_active
        ]
        if role_slug and not any(r.slug == role_slug for r in roles):
            continue
            
        result.append(
            UserOut(
                id=u.id,
                email=u.email,
                username=u.username,
                first_name=u.first_name,
                last_name=u.last_name,
                phone=u.phone,
                avatar_url=u.avatar_url,
                is_active=u.is_active,
                school_id=u.school_id,
                is_superuser=u.is_superuser,
                is_staff=u.is_staff,
                is_verified=u.is_verified,
                mfa_enabled=u.mfa_enabled,
                created_at=u.created_at,
                roles=roles,
                permissions=[]
            )
        )
    return result


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    data: UserCreate,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin"])),
    db: Session = Depends(get_db)
):
    # Check uniqueness
    existing = db.query(User).filter(
        ((User.username == data.username) | (User.email == data.email)),
        User.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email or username already exists")
        
    school_id = data.school_id or current_user.school_id
    new_user = User(
        school_id=school_id,
        email=data.email,
        username=data.username,
        first_name=data.first_name,
        last_name=data.last_name,
        phone=data.phone,
        avatar_url=data.avatar_url,
        is_active=data.is_active,
        hashed_password=get_password_hash(data.password)
    )
    db.add(new_user)
    db.flush()
    
    # Assign roles
    for rid in data.role_ids:
        role = db.query(Role).filter(Role.id == rid).first()
        if role:
            ur = UserRole(user_id=new_user.id, role_id=role.id)
            db.add(ur)
            
    db.commit()
    db.refresh(new_user)
    
    log_activity(
        db=db,
        user=current_user,
        action="USER_CREATED",
        entity_type="User",
        entity_id=str(new_user.id),
        details={"username": new_user.username, "roles": data.role_ids}
    )
    
    roles = [
        RoleSummary(id=ur.role.id, name=ur.role.name, slug=ur.role.slug)
        for ur in new_user.user_roles if ur.role
    ]
    return UserOut(
        id=new_user.id,
        email=new_user.email,
        username=new_user.username,
        first_name=new_user.first_name,
        last_name=new_user.last_name,
        phone=new_user.phone,
        avatar_url=new_user.avatar_url,
        is_active=new_user.is_active,
        school_id=new_user.school_id,
        is_superuser=new_user.is_superuser,
        is_staff=new_user.is_staff,
        is_verified=new_user.is_verified,
        mfa_enabled=new_user.mfa_enabled,
        created_at=new_user.created_at,
        roles=roles,
        permissions=[]
    )
