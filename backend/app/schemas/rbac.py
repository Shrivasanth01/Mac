from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class PermissionOut(BaseModel):
    id: int
    name: str
    slug: str
    module: str
    description: Optional[str] = None

    class Config:
        from_attributes = True

class RoleBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None

class RoleCreate(RoleBase):
    permission_ids: List[int] = []

class RoleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    permission_ids: Optional[List[int]] = None

class RoleOut(RoleBase):
    id: int
    is_system: bool
    school_id: Optional[int] = None
    permissions: List[PermissionOut] = []

    class Config:
        from_attributes = True

class AssignRolePermissionsRequest(BaseModel):
    permission_ids: List[int]
