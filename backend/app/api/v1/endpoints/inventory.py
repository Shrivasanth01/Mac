from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.inventory import (
    Supplier,
    InventoryItem,
    PurchaseOrder,
    PurchaseOrderItem,
    InventoryStockMovement,
    AssetAssignment
)
from app.schemas.inventory import (
    SupplierCreate,
    SupplierUpdate,
    SupplierOut,
    InventoryItemCreate,
    InventoryItemUpdate,
    InventoryItemOut,
    StockMovementCreate,
    StockMovementOut,
    PurchaseOrderCreate,
    PurchaseOrderReceiveRequest,
    PurchaseOrderOut,
    PurchaseOrderItemOut,
    AssetAssignmentCreate,
    AssetReturnRequest,
    AssetAssignmentOut,
    InventoryDashboardOut
)

router = APIRouter()

ADMIN_ROLES = ["super_admin", "school_admin", "principal"]


def _get_school_id(current_user: User) -> int:
    return current_user.school_id or 1


# ==============================================================================
# DASHBOARD
# ==============================================================================

@router.get("/dashboard", response_model=InventoryDashboardOut)
def get_inventory_dashboard(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    items = db.query(InventoryItem).filter(InventoryItem.school_id == school_id, InventoryItem.is_deleted == False).all()
    total_items = len(items)
    total_stock_units = sum(i.current_stock for i in items)
    total_inventory_value = sum(i.current_stock * i.purchase_price for i in items)
    low_stock_items_count = sum(1 for i in items if i.current_stock <= i.minimum_stock)

    categories_breakdown = {}
    for i in items:
        categories_breakdown[i.category] = categories_breakdown.get(i.category, 0) + i.current_stock

    total_suppliers = db.query(Supplier).filter(Supplier.school_id == school_id, Supplier.is_deleted == False).count()
    open_pos = db.query(PurchaseOrder).filter(
        PurchaseOrder.school_id == school_id,
        PurchaseOrder.is_deleted == False,
        PurchaseOrder.status.in_(["Draft", "Ordered", "Partial"])
    ).count()

    total_assigned_assets = db.query(AssetAssignment).filter(
        AssetAssignment.school_id == school_id,
        AssetAssignment.is_deleted == False,
        AssetAssignment.status == "Assigned"
    ).count()

    return InventoryDashboardOut(
        total_items=total_items,
        total_stock_units=total_stock_units,
        total_inventory_value=round(total_inventory_value, 2),
        low_stock_items_count=low_stock_items_count,
        total_suppliers=total_suppliers,
        open_purchase_orders=open_pos,
        total_active_assigned_assets=total_assigned_assets,
        categories_breakdown=categories_breakdown
    )


# ==============================================================================
# SUPPLIERS
# ==============================================================================

@router.get("/suppliers", response_model=List[SupplierOut])
def list_suppliers(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(Supplier).filter(Supplier.school_id == school_id, Supplier.is_deleted == False)
    if status and status != "all":
        query = query.filter(Supplier.status == status)
    return query.order_by(Supplier.name).all()


@router.post("/suppliers", response_model=SupplierOut, status_code=status.HTTP_201_CREATED)
def create_supplier(
    payload: SupplierCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    supplier = Supplier(
        school_id=school_id,
        name=payload.name,
        code=payload.code,
        contact_person=payload.contact_person,
        phone=payload.phone,
        email=payload.email,
        address=payload.address,
        tax_id=payload.tax_id,
        payment_terms=payload.payment_terms,
        status=payload.status
    )
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier


@router.put("/suppliers/{supplier_id}", response_model=SupplierOut)
def update_supplier(
    supplier_id: int,
    payload: SupplierUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id, Supplier.school_id == school_id, Supplier.is_deleted == False).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(supplier, field, val)

    db.commit()
    db.refresh(supplier)
    return supplier


@router.delete("/suppliers/{supplier_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_supplier(
    supplier_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id, Supplier.school_id == school_id, Supplier.is_deleted == False).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    supplier.is_deleted = True
    db.commit()
    return None


# ==============================================================================
# INVENTORY ITEMS
# ==============================================================================

@router.get("/items", response_model=List[InventoryItemOut])
def list_inventory_items(
    category: Optional[str] = None,
    low_stock_only: Optional[bool] = False,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(InventoryItem).filter(InventoryItem.school_id == school_id, InventoryItem.is_deleted == False)

    if category and category != "all":
        query = query.filter(InventoryItem.category == category)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (InventoryItem.name.ilike(search_pattern)) |
            (InventoryItem.code.ilike(search_pattern)) |
            (InventoryItem.storage_location.ilike(search_pattern))
        )

    items = query.order_by(InventoryItem.name).all()
    results = []
    for it in items:
        is_low = it.current_stock <= it.minimum_stock
        if low_stock_only and not is_low:
            continue
        out = InventoryItemOut(
            id=it.id,
            school_id=it.school_id,
            name=it.name,
            code=it.code,
            category=it.category,
            description=it.description,
            unit=it.unit,
            current_stock=it.current_stock,
            minimum_stock=it.minimum_stock,
            purchase_price=it.purchase_price,
            storage_location=it.storage_location,
            status=it.status,
            is_low_stock=is_low,
            created_at=it.created_at
        )
        results.append(out)
    return results


@router.post("/items", response_model=InventoryItemOut, status_code=status.HTTP_201_CREATED)
def create_inventory_item(
    payload: InventoryItemCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    # Check duplicate code
    existing = db.query(InventoryItem).filter(
        InventoryItem.school_id == school_id,
        InventoryItem.code == payload.code,
        InventoryItem.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Item with code {payload.code} already exists")

    item = InventoryItem(
        school_id=school_id,
        name=payload.name,
        code=payload.code,
        category=payload.category,
        description=payload.description,
        unit=payload.unit,
        current_stock=payload.current_stock,
        minimum_stock=payload.minimum_stock,
        purchase_price=payload.purchase_price,
        storage_location=payload.storage_location,
        status=payload.status
    )
    db.add(item)
    db.commit()
    db.refresh(item)

    # If opening stock > 0, log an initial stock movement
    if item.current_stock > 0:
        mv = InventoryStockMovement(
            school_id=school_id,
            item_id=item.id,
            transaction_type="Receipt",
            quantity=item.current_stock,
            previous_stock=0,
            new_stock=item.current_stock,
            date=date.today(),
            reference_number="INITIAL-STOCK",
            user_id=current_user.id,
            remarks="Initial inventory opening stock"
        )
        db.add(mv)
        db.commit()

    return InventoryItemOut(
        id=item.id,
        school_id=item.school_id,
        name=item.name,
        code=item.code,
        category=item.category,
        description=item.description,
        unit=item.unit,
        current_stock=item.current_stock,
        minimum_stock=item.minimum_stock,
        purchase_price=item.purchase_price,
        storage_location=item.storage_location,
        status=item.status,
        is_low_stock=item.current_stock <= item.minimum_stock,
        created_at=item.created_at
    )


@router.put("/items/{item_id}", response_model=InventoryItemOut)
def update_inventory_item(
    item_id: int,
    payload: InventoryItemUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id, InventoryItem.school_id == school_id, InventoryItem.is_deleted == False).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(item, field, val)

    db.commit()
    db.refresh(item)

    return InventoryItemOut(
        id=item.id,
        school_id=item.school_id,
        name=item.name,
        code=item.code,
        category=item.category,
        description=item.description,
        unit=item.unit,
        current_stock=item.current_stock,
        minimum_stock=item.minimum_stock,
        purchase_price=item.purchase_price,
        storage_location=item.storage_location,
        status=item.status,
        is_low_stock=item.current_stock <= item.minimum_stock,
        created_at=item.created_at
    )


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_inventory_item(
    item_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    item = db.query(InventoryItem).filter(InventoryItem.id == item_id, InventoryItem.school_id == school_id, InventoryItem.is_deleted == False).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    item.is_deleted = True
    db.commit()
    return None


# ==============================================================================
# STOCK MOVEMENTS (RECEIPT, ISSUE, ADJUSTMENT, TRANSFER, DAMAGED, LOST)
# ==============================================================================

@router.get("/stock-movements", response_model=List[StockMovementOut])
def list_stock_movements(
    item_id: Optional[int] = None,
    transaction_type: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(InventoryStockMovement).filter(InventoryStockMovement.school_id == school_id)

    if item_id:
        query = query.filter(InventoryStockMovement.item_id == item_id)
    if transaction_type and transaction_type != "all":
        query = query.filter(InventoryStockMovement.transaction_type == transaction_type)

    movements = query.order_by(desc(InventoryStockMovement.created_at)).all()
    results = []
    for m in movements:
        item = db.query(InventoryItem).filter(InventoryItem.id == m.item_id).first()
        user = db.query(User).filter(User.id == m.user_id).first() if m.user_id else None

        results.append(
            StockMovementOut(
                id=m.id,
                school_id=m.school_id,
                item_id=m.item_id,
                item_name=item.name if item else None,
                item_code=item.code if item else None,
                category=item.category if item else None,
                unit=item.unit if item else None,
                transaction_type=m.transaction_type,
                quantity=m.quantity,
                previous_stock=m.previous_stock,
                new_stock=m.new_stock,
                date=m.date,
                reference_number=m.reference_number,
                user_id=m.user_id,
                user_name=user.username if user else None,
                location_from=m.location_from,
                location_to=m.location_to,
                remarks=m.remarks,
                created_at=m.created_at
            )
        )
    return results


@router.post("/stock-movements", response_model=StockMovementOut, status_code=status.HTTP_201_CREATED)
def record_stock_movement(
    payload: StockMovementCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    item = db.query(InventoryItem).filter(
        InventoryItem.id == payload.item_id,
        InventoryItem.school_id == school_id,
        InventoryItem.is_deleted == False
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")

    # Quantities:
    # "Receipt", "Return" -> increase stock (+abs(qty))
    # "Issue", "Damaged", "Lost" -> decrease stock (-abs(qty))
    # "Adjustment" -> quantity signed directly (+/-)
    tx_type = payload.transaction_type
    qty = payload.quantity

    if tx_type in ["Receipt", "Return"]:
        effective_delta = abs(qty)
    elif tx_type in ["Issue", "Damaged", "Lost"]:
        effective_delta = -abs(qty)
    elif tx_type in ["Adjustment", "Transfer"]:
        effective_delta = qty
    else:
        effective_delta = qty

    prev_stock = item.current_stock
    calc_new_stock = prev_stock + effective_delta

    # Enforce non-negative stock rule
    if calc_new_stock < 0:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock for {item.name}. Available: {prev_stock}, attempted reduction: {abs(effective_delta)}"
        )

    item.current_stock = calc_new_stock

    movement = InventoryStockMovement(
        school_id=school_id,
        item_id=item.id,
        transaction_type=tx_type,
        quantity=effective_delta,
        previous_stock=prev_stock,
        new_stock=calc_new_stock,
        date=date.today(),
        reference_number=payload.reference_number,
        user_id=current_user.id,
        location_from=payload.location_from,
        location_to=payload.location_to,
        remarks=payload.remarks
    )
    db.add(movement)
    db.commit()
    db.refresh(movement)

    return StockMovementOut(
        id=movement.id,
        school_id=movement.school_id,
        item_id=movement.item_id,
        item_name=item.name,
        item_code=item.code,
        category=item.category,
        unit=item.unit,
        transaction_type=movement.transaction_type,
        quantity=movement.quantity,
        previous_stock=movement.previous_stock,
        new_stock=movement.new_stock,
        date=movement.date,
        reference_number=movement.reference_number,
        user_id=movement.user_id,
        user_name=current_user.username,
        location_from=movement.location_from,
        location_to=movement.location_to,
        remarks=movement.remarks,
        created_at=movement.created_at
    )


# ==============================================================================
# PURCHASE ORDERS
# ==============================================================================

@router.get("/purchase-orders", response_model=List[PurchaseOrderOut])
def list_purchase_orders(
    supplier_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(PurchaseOrder).filter(PurchaseOrder.school_id == school_id, PurchaseOrder.is_deleted == False)

    if supplier_id:
        query = query.filter(PurchaseOrder.supplier_id == supplier_id)
    if status and status != "all":
        query = query.filter(PurchaseOrder.status == status)

    orders = query.order_by(desc(PurchaseOrder.order_date)).all()
    results = []
    for po in orders:
        supplier = db.query(Supplier).filter(Supplier.id == po.supplier_id).first()
        po_items = db.query(PurchaseOrderItem).filter(PurchaseOrderItem.po_id == po.id).all()

        items_out = []
        for poi in po_items:
            item = db.query(InventoryItem).filter(InventoryItem.id == poi.item_id).first()
            items_out.append(
                PurchaseOrderItemOut(
                    id=poi.id,
                    school_id=poi.school_id,
                    po_id=poi.po_id,
                    item_id=poi.item_id,
                    item_name=item.name if item else None,
                    item_code=item.code if item else None,
                    unit=item.unit if item else None,
                    quantity=poi.quantity,
                    unit_price=poi.unit_price,
                    total_price=poi.total_price,
                    received_quantity=poi.received_quantity
                )
            )

        results.append(
            PurchaseOrderOut(
                id=po.id,
                school_id=po.school_id,
                po_number=po.po_number,
                supplier_id=po.supplier_id,
                supplier_name=supplier.name if supplier else None,
                order_date=po.order_date,
                expected_delivery_date=po.expected_delivery_date,
                actual_delivery_date=po.actual_delivery_date,
                subtotal=po.subtotal,
                tax_amount=po.tax_amount,
                total_amount=po.total_amount,
                status=po.status,
                notes=po.notes,
                items=items_out,
                created_at=po.created_at
            )
        )
    return results


@router.post("/purchase-orders", response_model=PurchaseOrderOut, status_code=status.HTTP_201_CREATED)
def create_purchase_order(
    payload: PurchaseOrderCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    supplier = db.query(Supplier).filter(Supplier.id == payload.supplier_id, Supplier.school_id == school_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    count_po = db.query(PurchaseOrder).filter(PurchaseOrder.school_id == school_id).count()
    po_num = f"PO-{datetime.utcnow().year}-{count_po + 1:04d}"

    subtotal = sum(i.quantity * i.unit_price for i in payload.items)
    tax = round(subtotal * 0.05, 2)  # Standard 5% tax estimate
    total = round(subtotal + tax, 2)

    po = PurchaseOrder(
        school_id=school_id,
        po_number=po_num,
        supplier_id=payload.supplier_id,
        order_date=payload.order_date or date.today(),
        expected_delivery_date=payload.expected_delivery_date,
        subtotal=subtotal,
        tax_amount=tax,
        total_amount=total,
        status="Ordered",
        notes=payload.notes,
        created_by_id=current_user.id
    )
    db.add(po)
    db.flush()

    items_out = []
    for item_in in payload.items:
        it = db.query(InventoryItem).filter(InventoryItem.id == item_in.item_id).first()
        poi = PurchaseOrderItem(
            school_id=school_id,
            po_id=po.id,
            item_id=item_in.item_id,
            quantity=item_in.quantity,
            unit_price=item_in.unit_price,
            total_price=round(item_in.quantity * item_in.unit_price, 2),
            received_quantity=0
        )
        db.add(poi)
        db.flush()
        items_out.append(
            PurchaseOrderItemOut(
                id=poi.id,
                school_id=poi.school_id,
                po_id=poi.po_id,
                item_id=poi.item_id,
                item_name=it.name if it else None,
                item_code=it.code if it else None,
                unit=it.unit if it else None,
                quantity=poi.quantity,
                unit_price=poi.unit_price,
                total_price=poi.total_price,
                received_quantity=poi.received_quantity
            )
        )

    db.commit()
    db.refresh(po)

    return PurchaseOrderOut(
        id=po.id,
        school_id=po.school_id,
        po_number=po.po_number,
        supplier_id=po.supplier_id,
        supplier_name=supplier.name,
        order_date=po.order_date,
        expected_delivery_date=po.expected_delivery_date,
        actual_delivery_date=po.actual_delivery_date,
        subtotal=po.subtotal,
        tax_amount=po.tax_amount,
        total_amount=po.total_amount,
        status=po.status,
        notes=po.notes,
        items=items_out,
        created_at=po.created_at
    )


@router.post("/purchase-orders/{po_id}/receive", response_model=PurchaseOrderOut)
def receive_purchase_order(
    po_id: int,
    payload: PurchaseOrderReceiveRequest,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    po = db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id, PurchaseOrder.school_id == school_id, PurchaseOrder.is_deleted == False).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")

    po.actual_delivery_date = payload.actual_delivery_date or date.today()
    if payload.notes:
        po.notes = (po.notes or "") + f" | Delivery: {payload.notes}"

    po_items = db.query(PurchaseOrderItem).filter(PurchaseOrderItem.po_id == po.id).all()

    # Map of custom received quantities if passed
    received_map = {}
    if payload.items_received:
        for r in payload.items_received:
            received_map[r["item_id"]] = r.get("received_quantity", 0)

    all_received = True
    items_out = []
    for poi in po_items:
        # Determine quantity received in this event
        qty_to_receive = received_map.get(poi.item_id, poi.quantity - poi.received_quantity)
        if qty_to_receive > 0:
            poi.received_quantity += qty_to_receive
            # Auto update inventory stock with a Receipt transaction
            item = db.query(InventoryItem).filter(InventoryItem.id == poi.item_id).first()
            if item:
                prev_stock = item.current_stock
                item.current_stock += qty_to_receive
                movement = InventoryStockMovement(
                    school_id=school_id,
                    item_id=item.id,
                    transaction_type="Receipt",
                    quantity=qty_to_receive,
                    previous_stock=prev_stock,
                    new_stock=item.current_stock,
                    date=date.today(),
                    reference_number=po.po_number,
                    user_id=current_user.id,
                    remarks=f"Receipt from PO {po.po_number}"
                )
                db.add(movement)

        if poi.received_quantity < poi.quantity:
            all_received = False

        it = db.query(InventoryItem).filter(InventoryItem.id == poi.item_id).first()
        items_out.append(
            PurchaseOrderItemOut(
                id=poi.id,
                school_id=poi.school_id,
                po_id=poi.po_id,
                item_id=poi.item_id,
                item_name=it.name if it else None,
                item_code=it.code if it else None,
                unit=it.unit if it else None,
                quantity=poi.quantity,
                unit_price=poi.unit_price,
                total_price=poi.total_price,
                received_quantity=poi.received_quantity
            )
        )

    po.status = "Received" if all_received else "Partial"
    db.commit()
    db.refresh(po)

    supplier = db.query(Supplier).filter(Supplier.id == po.supplier_id).first()
    return PurchaseOrderOut(
        id=po.id,
        school_id=po.school_id,
        po_number=po.po_number,
        supplier_id=po.supplier_id,
        supplier_name=supplier.name if supplier else None,
        order_date=po.order_date,
        expected_delivery_date=po.expected_delivery_date,
        actual_delivery_date=po.actual_delivery_date,
        subtotal=po.subtotal,
        tax_amount=po.tax_amount,
        total_amount=po.total_amount,
        status=po.status,
        notes=po.notes,
        items=items_out,
        created_at=po.created_at
    )


# ==============================================================================
# ASSET ASSIGNMENTS & RETURN
# ==============================================================================

@router.get("/assets", response_model=List[AssetAssignmentOut])
def list_asset_assignments(
    item_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(AssetAssignment).filter(AssetAssignment.school_id == school_id, AssetAssignment.is_deleted == False)

    if item_id:
        query = query.filter(AssetAssignment.item_id == item_id)
    if status and status != "all":
        query = query.filter(AssetAssignment.status == status)

    assignments = query.order_by(desc(AssetAssignment.assignment_date)).all()
    results = []
    for a in assignments:
        item = db.query(InventoryItem).filter(InventoryItem.id == a.item_id).first()
        user = db.query(User).filter(User.id == a.assigned_to_user_id).first() if a.assigned_to_user_id else None

        results.append(
            AssetAssignmentOut(
                id=a.id,
                school_id=a.school_id,
                item_id=a.item_id,
                item_name=item.name if item else None,
                item_code=item.code if item else None,
                asset_tag=a.asset_tag,
                assigned_to_user_id=a.assigned_to_user_id,
                assigned_to_name=user.username if user else None,
                department=a.department,
                room_or_location=a.room_or_location,
                assignment_date=a.assignment_date,
                return_date=a.return_date,
                condition_on_assignment=a.condition_on_assignment,
                condition_on_return=a.condition_on_return,
                status=a.status,
                notes=a.notes,
                created_at=a.created_at
            )
        )
    return results


@router.post("/assets", response_model=AssetAssignmentOut, status_code=status.HTTP_201_CREATED)
def assign_asset(
    payload: AssetAssignmentCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    item = db.query(InventoryItem).filter(InventoryItem.id == payload.item_id, InventoryItem.school_id == school_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check duplicate active asset tag
    existing_tag = db.query(AssetAssignment).filter(
        AssetAssignment.school_id == school_id,
        AssetAssignment.asset_tag == payload.asset_tag,
        AssetAssignment.status == "Assigned",
        AssetAssignment.is_deleted == False
    ).first()
    if existing_tag:
        raise HTTPException(status_code=400, detail=f"Asset tag {payload.asset_tag} is currently active and assigned.")

    # Deduct 1 unit from stock if available
    if item.current_stock >= 1:
        prev_stock = item.current_stock
        item.current_stock -= 1
        mv = InventoryStockMovement(
            school_id=school_id,
            item_id=item.id,
            transaction_type="Issue",
            quantity=-1,
            previous_stock=prev_stock,
            new_stock=item.current_stock,
            date=date.today(),
            reference_number=payload.asset_tag,
            user_id=current_user.id,
            location_to=payload.room_or_location or payload.department,
            remarks=f"Asset assigned: {payload.asset_tag}"
        )
        db.add(mv)

    assignment = AssetAssignment(
        school_id=school_id,
        item_id=payload.item_id,
        asset_tag=payload.asset_tag,
        assigned_to_user_id=payload.assigned_to_user_id,
        department=payload.department,
        room_or_location=payload.room_or_location,
        assignment_date=payload.assignment_date or date.today(),
        condition_on_assignment=payload.condition_on_assignment,
        status="Assigned",
        notes=payload.notes
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    user = db.query(User).filter(User.id == assignment.assigned_to_user_id).first() if assignment.assigned_to_user_id else None

    return AssetAssignmentOut(
        id=assignment.id,
        school_id=assignment.school_id,
        item_id=assignment.item_id,
        item_name=item.name,
        item_code=item.code,
        asset_tag=assignment.asset_tag,
        assigned_to_user_id=assignment.assigned_to_user_id,
        assigned_to_name=user.username if user else None,
        department=assignment.department,
        room_or_location=assignment.room_or_location,
        assignment_date=assignment.assignment_date,
        return_date=assignment.return_date,
        condition_on_assignment=assignment.condition_on_assignment,
        condition_on_return=assignment.condition_on_return,
        status=assignment.status,
        notes=assignment.notes,
        created_at=assignment.created_at
    )


@router.post("/assets/{assignment_id}/return", response_model=AssetAssignmentOut)
def return_asset(
    assignment_id: int,
    payload: AssetReturnRequest,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    assignment = db.query(AssetAssignment).filter(
        AssetAssignment.id == assignment_id,
        AssetAssignment.school_id == school_id,
        AssetAssignment.is_deleted == False
    ).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Asset assignment not found")

    if assignment.status == "Returned":
        raise HTTPException(status_code=400, detail="Asset has already been returned")

    assignment.return_date = payload.return_date or date.today()
    assignment.condition_on_return = payload.condition_on_return
    assignment.status = "Returned"
    if payload.notes:
        assignment.notes = (assignment.notes or "") + f" | Return: {payload.notes}"

    # Return 1 unit back to stock if condition is usable
    item = db.query(InventoryItem).filter(InventoryItem.id == assignment.item_id).first()
    if item and payload.condition_on_return != "Disposed":
        prev_stock = item.current_stock
        item.current_stock += 1
        mv = InventoryStockMovement(
            school_id=school_id,
            item_id=item.id,
            transaction_type="Return",
            quantity=1,
            previous_stock=prev_stock,
            new_stock=item.current_stock,
            date=date.today(),
            reference_number=assignment.asset_tag,
            user_id=current_user.id,
            remarks=f"Asset returned: {assignment.asset_tag} ({payload.condition_on_return})"
        )
        db.add(mv)

    db.commit()
    db.refresh(assignment)

    user = db.query(User).filter(User.id == assignment.assigned_to_user_id).first() if assignment.assigned_to_user_id else None

    return AssetAssignmentOut(
        id=assignment.id,
        school_id=assignment.school_id,
        item_id=assignment.item_id,
        item_name=item.name if item else None,
        item_code=item.code if item else None,
        asset_tag=assignment.asset_tag,
        assigned_to_user_id=assignment.assigned_to_user_id,
        assigned_to_name=user.username if user else None,
        department=assignment.department,
        room_or_location=assignment.room_or_location,
        assignment_date=assignment.assignment_date,
        return_date=assignment.return_date,
        condition_on_assignment=assignment.condition_on_assignment,
        condition_on_return=assignment.condition_on_return,
        status=assignment.status,
        notes=assignment.notes,
        created_at=assignment.created_at
    )

