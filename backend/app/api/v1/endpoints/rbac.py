from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List
from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.rbac import Role, Permission, RolePermission
from app.schemas.rbac import RoleOut, PermissionOut, AssignRolePermissionsRequest
from app.services.audit_service import log_activity

router = APIRouter()

@router.get("/roles", response_model=List[RoleOut])
def list_roles(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    roles = (
        db.query(Role)
        .options(joinedload(Role.role_permissions).joinedload(RolePermission.permission))
        .filter(Role.is_deleted == False)
        .order_by(Role.id.asc())
        .all()
    )
    
    result = []
    for r in roles:
        perms = [
            PermissionOut(
                id=rp.permission.id,
                name=rp.permission.name,
                slug=rp.permission.slug,
                module=rp.permission.module,
                description=rp.permission.description
            )
            for rp in r.role_permissions
            if rp.permission and rp.permission.is_active
        ]
        result.append(
            RoleOut(
                id=r.id,
                name=r.name,
                slug=r.slug,
                description=r.description,
                is_system=r.is_system,
                school_id=r.school_id,
                permissions=perms
            )
        )
    return result


@router.get("/permissions", response_model=List[PermissionOut])
def list_permissions(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    perms = db.query(Permission).filter(Permission.is_deleted == False).order_by(Permission.module, Permission.name).all()
    return perms


@router.post("/roles/{role_id}/permissions")
def assign_role_permissions(
    role_id: int,
    req: AssignRolePermissionsRequest,
    current_user: User = Depends(RequireRole(["super_admin", "school_admin"])),
    db: Session = Depends(get_db)
):
    role = db.query(Role).filter(Role.id == role_id, Role.is_deleted == False).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
        
    # Clear existing role permissions
    db.query(RolePermission).filter(RolePermission.role_id == role.id).delete()
    
    # Add new ones
    for pid in req.permission_ids:
        rp = RolePermission(role_id=role.id, permission_id=pid)
        db.add(rp)
        
    db.commit()
    
    log_activity(
        db=db,
        user=current_user,
        action="ROLE_PERMISSIONS_UPDATED",
        entity_type="Role",
        entity_id=str(role.id),
        details={"role_slug": role.slug, "permission_count": len(req.permission_ids)}
    )
    
    return {"message": "Role permissions successfully updated", "count": len(req.permission_ids)}
