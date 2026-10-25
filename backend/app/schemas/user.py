from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    username: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool = True
    school_id: Optional[int] = None

class UserCreate(UserBase):
    password: str
    role_ids: List[int] = []

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: Optional[bool] = None
    role_ids: Optional[List[int]] = None

class RoleSummary(BaseModel):
    id: int
    name: str
    slug: str

    class Config:
        from_attributes = True

class UserOut(UserBase):
    id: int
    is_superuser: bool
    is_staff: bool
    is_verified: bool
    mfa_enabled: bool
    created_at: datetime
    roles: List[RoleSummary] = []
    permissions: List[str] = []

    class Config:
        from_attributes = True
