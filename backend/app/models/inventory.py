from sqlalchemy import Column, Integer, String, Text, Float, Boolean, Date, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, date
from app.core.database import Base
from app.models.base import TimestampMixin


class Supplier(Base, TimestampMixin):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False, index=True)
    code = Column(String(50), nullable=False, index=True)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(30), nullable=False)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    tax_id = Column(String(50), nullable=True)  # GSTIN or Tax ID
    payment_terms = Column(String(100), default="Net 30", nullable=True)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive

    # Relationships
    purchase_orders = relationship("PurchaseOrder", back_populates="supplier")


class InventoryItem(Base, TimestampMixin):
    __tablename__ = "inventory_items"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False, index=True)
    code = Column(String(50), nullable=False, index=True)  # SKU / Item Code
    category = Column(String(50), default="Stationery", nullable=False, index=True)  # Electronics, Furniture, Lab Equipment, Sports Equipment, Stationery, Cleaning, Electrical, Other
    description = Column(Text, nullable=True)
    unit = Column(String(30), default="pcs", nullable=False)  # pcs, units, boxes, kg, meters, sets
    current_stock = Column(Integer, default=0, nullable=False)
    minimum_stock = Column(Integer, default=5, nullable=False)
    purchase_price = Column(Float, default=0.0, nullable=False)
    storage_location = Column(String(100), nullable=True)  # Room 204, Main Store Shelf 3
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive

    # Relationships
    stock_movements = relationship("InventoryStockMovement", back_populates="item", cascade="all, delete-orphan")
    asset_assignments = relationship("AssetAssignment", back_populates="item")
    po_items = relationship("PurchaseOrderItem", back_populates="item")


class PurchaseOrder(Base, TimestampMixin):
    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    po_number = Column(String(50), nullable=False, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id", ondelete="CASCADE"), nullable=False, index=True)
    order_date = Column(Date, default=date.today, nullable=False)
    expected_delivery_date = Column(Date, nullable=True)
    actual_delivery_date = Column(Date, nullable=True)
    subtotal = Column(Float, default=0.0, nullable=False)
    tax_amount = Column(Float, default=0.0, nullable=False)
    total_amount = Column(Float, default=0.0, nullable=False)
    status = Column(String(30), default="Draft", nullable=False)  # Draft, Ordered, Partial, Received, Cancelled
    notes = Column(Text, nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    supplier = relationship("Supplier", back_populates="purchase_orders")
    items = relationship("PurchaseOrderItem", back_populates="purchase_order", cascade="all, delete-orphan")
    created_by = relationship("User", foreign_keys=[created_by_id])


class PurchaseOrderItem(Base, TimestampMixin):
    __tablename__ = "purchase_order_items"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    po_id = Column(Integer, ForeignKey("purchase_orders.id", ondelete="CASCADE"), nullable=False, index=True)
    item_id = Column(Integer, ForeignKey("inventory_items.id", ondelete="CASCADE"), nullable=False, index=True)
    quantity = Column(Integer, default=1, nullable=False)
    unit_price = Column(Float, default=0.0, nullable=False)
    total_price = Column(Float, default=0.0, nullable=False)
    received_quantity = Column(Integer, default=0, nullable=False)

    # Relationships
    purchase_order = relationship("PurchaseOrder", back_populates="items")
    item = relationship("InventoryItem", back_populates="po_items")


class InventoryStockMovement(Base, TimestampMixin):
    __tablename__ = "inventory_stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    item_id = Column(Integer, ForeignKey("inventory_items.id", ondelete="CASCADE"), nullable=False, index=True)
    transaction_type = Column(String(30), nullable=False, index=True)  # Receipt, Issue, Return, Adjustment, Transfer, Damaged, Lost
    quantity = Column(Integer, nullable=False)  # Positive for addition, negative for deduction
    previous_stock = Column(Integer, nullable=False)
    new_stock = Column(Integer, nullable=False)
    date = Column(Date, default=date.today, nullable=False, index=True)
    reference_number = Column(String(100), nullable=True)  # PO Number, Issue Slip No, etc.
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    location_from = Column(String(100), nullable=True)
    location_to = Column(String(100), nullable=True)
    remarks = Column(Text, nullable=True)

    # Relationships
    item = relationship("InventoryItem", back_populates="stock_movements")
    user = relationship("User", foreign_keys=[user_id])


class AssetAssignment(Base, TimestampMixin):
    __tablename__ = "asset_assignments"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    item_id = Column(Integer, ForeignKey("inventory_items.id", ondelete="CASCADE"), nullable=False, index=True)
    asset_tag = Column(String(50), nullable=False, index=True)  # Tag or Barcode e.g. "AST-2026-001"
    assigned_to_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    department = Column(String(100), nullable=True)
    room_or_location = Column(String(100), nullable=True)
    assignment_date = Column(Date, default=date.today, nullable=False)
    return_date = Column(Date, nullable=True)
    condition_on_assignment = Column(String(30), default="New", nullable=False)  # New, Good, Fair
    condition_on_return = Column(String(30), nullable=True)                      # Good, Damaged, Needs Repair
    status = Column(String(30), default="Assigned", nullable=False)             # Assigned, Returned, Maintenance, Disposed
    notes = Column(Text, nullable=True)

    # Relationships
    item = relationship("InventoryItem", back_populates="asset_assignments")
    assigned_to = relationship("User", foreign_keys=[assigned_to_user_id])

