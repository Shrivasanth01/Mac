from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


# Supplier Schemas
class SupplierBase(BaseModel):
    name: str
    code: str
    contact_person: Optional[str] = None
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    tax_id: Optional[str] = None
    payment_terms: Optional[str] = "Net 30"
    status: str = "Active"


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    tax_id: Optional[str] = None
    payment_terms: Optional[str] = None
    status: Optional[str] = None


class SupplierOut(SupplierBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    created_at: datetime


# Inventory Item Schemas
class InventoryItemBase(BaseModel):
    name: str
    code: str
    category: str = "Stationery"  # Electronics, Furniture, Lab Equipment, Sports Equipment, Stationery, Cleaning, Electrical, Other
    description: Optional[str] = None
    unit: str = "pcs"
    current_stock: int = 0
    minimum_stock: int = 5
    purchase_price: float = 0.0
    storage_location: Optional[str] = None
    status: str = "Active"


class InventoryItemCreate(InventoryItemBase):
    pass


class InventoryItemUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    unit: Optional[str] = None
    current_stock: Optional[int] = None
    minimum_stock: Optional[int] = None
    purchase_price: Optional[float] = None
    storage_location: Optional[str] = None
    status: Optional[str] = None


class InventoryItemOut(InventoryItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    is_low_stock: Optional[bool] = False
    created_at: datetime


# Stock Movement Schemas
class StockMovementCreate(BaseModel):
    item_id: int
    transaction_type: str  # Receipt, Issue, Return, Adjustment, Transfer, Damaged, Lost
    quantity: int
    reference_number: Optional[str] = None
    location_from: Optional[str] = None
    location_to: Optional[str] = None
    remarks: Optional[str] = None


class StockMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    item_id: int
    item_name: Optional[str] = None
    item_code: Optional[str] = None
    category: Optional[str] = None
    unit: Optional[str] = None
    transaction_type: str
    quantity: int
    previous_stock: int
    new_stock: int
    date: date
    reference_number: Optional[str] = None
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    location_from: Optional[str] = None
    location_to: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime


# Purchase Order Item Schemas
class PurchaseOrderItemCreate(BaseModel):
    item_id: int
    quantity: int
    unit_price: float


class PurchaseOrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    po_id: int
    item_id: int
    item_name: Optional[str] = None
    item_code: Optional[str] = None
    unit: Optional[str] = None
    quantity: int
    unit_price: float
    total_price: float
    received_quantity: int


# Purchase Order Schemas
class PurchaseOrderCreate(BaseModel):
    supplier_id: int
    order_date: Optional[date] = None
    expected_delivery_date: Optional[date] = None
    notes: Optional[str] = None
    items: List[PurchaseOrderItemCreate]


class PurchaseOrderReceiveRequest(BaseModel):
    actual_delivery_date: Optional[date] = None
    items_received: Optional[List[dict]] = None  # [{"item_id": 1, "received_quantity": 10}]
    notes: Optional[str] = None


class PurchaseOrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    po_number: str
    supplier_id: int
    supplier_name: Optional[str] = None
    order_date: date
    expected_delivery_date: Optional[date] = None
    actual_delivery_date: Optional[date] = None
    subtotal: float
    tax_amount: float
    total_amount: float
    status: str
    notes: Optional[str] = None
    items: List[PurchaseOrderItemOut] = []
    created_at: datetime


# Asset Assignment Schemas
class AssetAssignmentCreate(BaseModel):
    item_id: int
    asset_tag: str
    assigned_to_user_id: Optional[int] = None
    department: Optional[str] = None
    room_or_location: Optional[str] = None
    assignment_date: Optional[date] = None
    condition_on_assignment: str = "New"
    notes: Optional[str] = None


class AssetReturnRequest(BaseModel):
    return_date: Optional[date] = None
    condition_on_return: str = "Good"
    notes: Optional[str] = None


class AssetAssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    item_id: int
    item_name: Optional[str] = None
    item_code: Optional[str] = None
    asset_tag: str
    assigned_to_user_id: Optional[int] = None
    assigned_to_name: Optional[str] = None
    department: Optional[str] = None
    room_or_location: Optional[str] = None
    assignment_date: date
    return_date: Optional[date] = None
    condition_on_assignment: str
    condition_on_return: Optional[str] = None
    status: str
    notes: Optional[str] = None
    created_at: datetime


# Inventory Dashboard Summary Schema
class InventoryDashboardOut(BaseModel):
    total_items: int
    total_stock_units: int
    total_inventory_value: float
    low_stock_items_count: int
    total_suppliers: int
    open_purchase_orders: int
    total_active_assigned_assets: int
    categories_breakdown: dict = {}

