from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from app.core.database import get_db
from app.core.permissions import get_current_active_user, RequireRole
from app.models.user import User
from app.models.student import Student
from app.models.academic import Class, Section
from app.models.hostel import (
    Hostel,
    HostelRoom,
    HostelBed,
    HostelAllocation,
    HostelAttendance,
    HostelOuting
)
from app.schemas.hostel import (
    HostelCreate,
    HostelUpdate,
    HostelOut,
    HostelRoomCreate,
    HostelRoomUpdate,
    HostelRoomOut,
    HostelBedCreate,
    HostelBedOut,
    HostelAllocationCreate,
    HostelAllocationOut,
    HostelCheckoutRequest,
    HostelAttendanceCreate,
    BulkHostelAttendanceCreate,
    HostelAttendanceOut,
    HostelOutingCreate,
    HostelOutingApproval,
    HostelOutingOut,
    HostelDashboardOut
)

router = APIRouter()

ADMIN_ROLES = ["super_admin", "school_admin", "principal", "hostel_warden"]


def _get_school_id(current_user: User) -> int:
    return current_user.school_id or 1


# ==============================================================================
# DASHBOARD
# ==============================================================================

@router.get("/dashboard", response_model=HostelDashboardOut)
def get_hostel_dashboard(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    total_hostels = db.query(Hostel).filter(Hostel.school_id == school_id, Hostel.is_deleted == False).count()
    total_rooms = db.query(HostelRoom).filter(HostelRoom.school_id == school_id, HostelRoom.is_deleted == False).count()
    total_beds = db.query(HostelBed).filter(HostelBed.school_id == school_id, HostelBed.is_deleted == False).count()
    occupied_beds = db.query(HostelBed).filter(HostelBed.school_id == school_id, HostelBed.is_deleted == False, HostelBed.is_occupied == True).count()
    available_beds = max(0, total_beds - occupied_beds)

    occupancy_rate = round((occupied_beds / total_beds * 100), 1) if total_beds > 0 else 0.0

    total_active_residents = db.query(HostelAllocation).filter(
        HostelAllocation.school_id == school_id,
        HostelAllocation.is_deleted == False,
        HostelAllocation.status == "Active"
    ).count()

    today = date.today()
    today_present = db.query(HostelAttendance).filter(
        HostelAttendance.school_id == school_id,
        HostelAttendance.date == today,
        HostelAttendance.status == "Present"
    ).count()

    today_absent = db.query(HostelAttendance).filter(
        HostelAttendance.school_id == school_id,
        HostelAttendance.date == today,
        HostelAttendance.status == "Absent"
    ).count()

    today_on_leave = db.query(HostelAttendance).filter(
        HostelAttendance.school_id == school_id,
        HostelAttendance.date == today,
        HostelAttendance.status == "On Leave"
    ).count()

    active_outings = db.query(HostelOuting).filter(
        HostelOuting.school_id == school_id,
        HostelOuting.is_deleted == False,
        HostelOuting.status.in_(["Requested", "Parent Approved", "Warden Approved"])
    ).count()

    return HostelDashboardOut(
        total_hostels=total_hostels,
        total_rooms=total_rooms,
        total_beds=total_beds,
        occupied_beds=occupied_beds,
        available_beds=available_beds,
        occupancy_rate=occupancy_rate,
        total_active_residents=total_active_residents,
        today_present=today_present,
        today_absent=today_absent,
        today_on_leave=today_on_leave,
        active_outings=active_outings
    )


# ==============================================================================
# HOSTELS & BUILDINGS
# ==============================================================================

@router.get("", response_model=List[HostelOut])
def list_hostels(
    status: Optional[str] = None,
    type: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(Hostel).filter(Hostel.school_id == school_id, Hostel.is_deleted == False)

    if status and status != "all":
        query = query.filter(Hostel.status == status)
    if type and type != "all":
        query = query.filter(Hostel.type == type)

    hostels = query.all()
    results = []
    for h in hostels:
        rooms = db.query(HostelRoom).filter(HostelRoom.hostel_id == h.id, HostelRoom.is_deleted == False).all()
        tot_cap = sum(r.capacity for r in rooms)
        avail_beds = sum(r.available_beds for r in rooms)
        occ_beds = max(0, tot_cap - avail_beds)

        rooms_out = []
        for r in rooms:
            beds_out = [
                HostelBedOut.model_validate(b)
                for b in db.query(HostelBed).filter(HostelBed.room_id == r.id, HostelBed.is_deleted == False).all()
            ]
            rooms_out.append(
                HostelRoomOut(
                    id=r.id,
                    school_id=r.school_id,
                    hostel_id=r.hostel_id,
                    room_number=r.room_number,
                    floor=r.floor,
                    room_type=r.room_type,
                    capacity=r.capacity,
                    available_beds=r.available_beds,
                    facilities=r.facilities,
                    rent_per_term=r.rent_per_term,
                    status=r.status,
                    beds=beds_out,
                    created_at=r.created_at
                )
            )

        results.append(
            HostelOut(
                id=h.id,
                school_id=h.school_id,
                name=h.name,
                type=h.type,
                building_name=h.building_name,
                address=h.address,
                warden_name=h.warden_name,
                warden_phone=h.warden_phone,
                warden_id=h.warden_id,
                status=h.status,
                total_rooms=len(rooms),
                total_capacity=tot_cap,
                available_beds=avail_beds,
                occupied_beds=occ_beds,
                rooms=rooms_out,
                created_at=h.created_at
            )
        )
    return results


@router.post("", response_model=HostelOut, status_code=status.HTTP_201_CREATED)
def create_hostel(
    payload: HostelCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    hostel = Hostel(
        school_id=school_id,
        name=payload.name,
        type=payload.type,
        building_name=payload.building_name,
        address=payload.address,
        warden_name=payload.warden_name,
        warden_phone=payload.warden_phone,
        warden_id=payload.warden_id,
        status=payload.status,
        total_rooms=0
    )
    db.add(hostel)
    db.commit()
    db.refresh(hostel)

    return HostelOut(
        id=hostel.id,
        school_id=hostel.school_id,
        name=hostel.name,
        type=hostel.type,
        building_name=hostel.building_name,
        address=hostel.address,
        warden_name=hostel.warden_name,
        warden_phone=hostel.warden_phone,
        warden_id=hostel.warden_id,
        status=hostel.status,
        total_rooms=0,
        total_capacity=0,
        available_beds=0,
        occupied_beds=0,
        rooms=[],
        created_at=hostel.created_at
    )


@router.get("/{hostel_id:int}", response_model=HostelOut)
def get_hostel(
    hostel_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    hostel = db.query(Hostel).filter(Hostel.id == hostel_id, Hostel.school_id == school_id, Hostel.is_deleted == False).first()
    if not hostel:
        raise HTTPException(status_code=404, detail="Hostel not found")

    rooms = db.query(HostelRoom).filter(HostelRoom.hostel_id == hostel.id, HostelRoom.is_deleted == False).all()
    tot_cap = sum(r.capacity for r in rooms)
    avail_beds = sum(r.available_beds for r in rooms)
    occ_beds = max(0, tot_cap - avail_beds)

    rooms_out = []
    for r in rooms:
        beds_out = [
            HostelBedOut.model_validate(b)
            for b in db.query(HostelBed).filter(HostelBed.room_id == r.id, HostelBed.is_deleted == False).all()
        ]
        rooms_out.append(
            HostelRoomOut(
                id=r.id,
                school_id=r.school_id,
                hostel_id=r.hostel_id,
                room_number=r.room_number,
                floor=r.floor,
                room_type=r.room_type,
                capacity=r.capacity,
                available_beds=r.available_beds,
                facilities=r.facilities,
                rent_per_term=r.rent_per_term,
                status=r.status,
                beds=beds_out,
                created_at=r.created_at
            )
        )

    return HostelOut(
        id=hostel.id,
        school_id=hostel.school_id,
        name=hostel.name,
        type=hostel.type,
        building_name=hostel.building_name,
        address=hostel.address,
        warden_name=hostel.warden_name,
        warden_phone=hostel.warden_phone,
        warden_id=hostel.warden_id,
        status=hostel.status,
        total_rooms=len(rooms),
        total_capacity=tot_cap,
        available_beds=avail_beds,
        occupied_beds=occ_beds,
        rooms=rooms_out,
        created_at=hostel.created_at
    )


@router.put("/{hostel_id:int}", response_model=HostelOut)
def update_hostel(
    hostel_id: int,
    payload: HostelUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    hostel = db.query(Hostel).filter(Hostel.id == hostel_id, Hostel.school_id == school_id, Hostel.is_deleted == False).first()
    if not hostel:
        raise HTTPException(status_code=404, detail="Hostel not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(hostel, field, val)

    db.commit()
    db.refresh(hostel)
    return get_hostel(hostel.id, current_user, db)


@router.delete("/{hostel_id:int}", status_code=status.HTTP_204_NO_CONTENT)
def delete_hostel(
    hostel_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    hostel = db.query(Hostel).filter(Hostel.id == hostel_id, Hostel.school_id == school_id, Hostel.is_deleted == False).first()
    if not hostel:
        raise HTTPException(status_code=404, detail="Hostel not found")

    # Check for active resident allocations
    active_allocs = db.query(HostelAllocation).filter(
        HostelAllocation.hostel_id == hostel_id,
        HostelAllocation.status == "Active",
        HostelAllocation.is_deleted == False
    ).count()
    if active_allocs > 0:
        raise HTTPException(status_code=400, detail="Cannot delete hostel with active residents. Reallocate or checkout students first.")

    hostel.is_deleted = True
    db.commit()
    return None


# ==============================================================================
# ROOMS & BEDS
# ==============================================================================

@router.get("/{hostel_id:int}/rooms", response_model=List[HostelRoomOut])
def list_hostel_rooms(
    hostel_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    rooms = db.query(HostelRoom).filter(
        HostelRoom.hostel_id == hostel_id,
        HostelRoom.school_id == school_id,
        HostelRoom.is_deleted == False
    ).all()

    results = []
    for r in rooms:
        beds_out = [
            HostelBedOut.model_validate(b)
            for b in db.query(HostelBed).filter(HostelBed.room_id == r.id, HostelBed.is_deleted == False).all()
        ]
        results.append(
            HostelRoomOut(
                id=r.id,
                school_id=r.school_id,
                hostel_id=r.hostel_id,
                room_number=r.room_number,
                floor=r.floor,
                room_type=r.room_type,
                capacity=r.capacity,
                available_beds=r.available_beds,
                facilities=r.facilities,
                rent_per_term=r.rent_per_term,
                status=r.status,
                beds=beds_out,
                created_at=r.created_at
            )
        )
    return results


@router.post("/{hostel_id:int}/rooms", response_model=HostelRoomOut, status_code=status.HTTP_201_CREATED)
def create_hostel_room(
    hostel_id: int,
    payload: HostelRoomCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    hostel = db.query(Hostel).filter(Hostel.id == hostel_id, Hostel.school_id == school_id, Hostel.is_deleted == False).first()
    if not hostel:
        raise HTTPException(status_code=404, detail="Hostel not found")

    # Check duplicate room number in this hostel
    existing = db.query(HostelRoom).filter(
        HostelRoom.hostel_id == hostel_id,
        HostelRoom.room_number == payload.room_number,
        HostelRoom.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Room {payload.room_number} already exists in this hostel")

    room = HostelRoom(
        school_id=school_id,
        hostel_id=hostel_id,
        room_number=payload.room_number,
        floor=payload.floor,
        room_type=payload.room_type,
        capacity=payload.capacity,
        available_beds=payload.capacity,
        facilities=payload.facilities,
        rent_per_term=payload.rent_per_term,
        status=payload.status
    )
    db.add(room)
    db.flush()

    # Automatically generate beds for the room according to capacity
    created_beds = []
    for i in range(1, payload.capacity + 1):
        bed_letter = chr(64 + i) if i <= 26 else str(i)
        bed = HostelBed(
            school_id=school_id,
            room_id=room.id,
            bed_number=f"{room.room_number}-{bed_letter}",
            is_occupied=False,
            status="Available"
        )
        db.add(bed)
        created_beds.append(bed)

    hostel.total_rooms = db.query(HostelRoom).filter(HostelRoom.hostel_id == hostel_id, HostelRoom.is_deleted == False).count() + 1
    db.commit()
    db.refresh(room)

    return HostelRoomOut(
        id=room.id,
        school_id=room.school_id,
        hostel_id=room.hostel_id,
        room_number=room.room_number,
        floor=room.floor,
        room_type=room.room_type,
        capacity=room.capacity,
        available_beds=room.available_beds,
        facilities=room.facilities,
        rent_per_term=room.rent_per_term,
        status=room.status,
        beds=[HostelBedOut.model_validate(b) for b in created_beds],
        created_at=room.created_at
    )


@router.put("/rooms/{room_id}", response_model=HostelRoomOut)
def update_hostel_room(
    room_id: int,
    payload: HostelRoomUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    room = db.query(HostelRoom).filter(HostelRoom.id == room_id, HostelRoom.school_id == school_id, HostelRoom.is_deleted == False).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(room, field, val)

    db.commit()
    db.refresh(room)

    beds_out = [
        HostelBedOut.model_validate(b)
        for b in db.query(HostelBed).filter(HostelBed.room_id == room.id, HostelBed.is_deleted == False).all()
    ]
    return HostelRoomOut(
        id=room.id,
        school_id=room.school_id,
        hostel_id=room.hostel_id,
        room_number=room.room_number,
        floor=room.floor,
        room_type=room.room_type,
        capacity=room.capacity,
        available_beds=room.available_beds,
        facilities=room.facilities,
        rent_per_term=room.rent_per_term,
        status=room.status,
        beds=beds_out,
        created_at=room.created_at
    )


@router.post("/rooms/{room_id}/beds", response_model=HostelBedOut, status_code=status.HTTP_201_CREATED)
def add_bed_to_room(
    room_id: int,
    payload: HostelBedCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    room = db.query(HostelRoom).filter(HostelRoom.id == room_id, HostelRoom.school_id == school_id, HostelRoom.is_deleted == False).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    bed = HostelBed(
        school_id=school_id,
        room_id=room.id,
        bed_number=payload.bed_number,
        is_occupied=payload.is_occupied,
        status=payload.status
    )
    db.add(bed)
    room.capacity += 1
    if not payload.is_occupied:
        room.available_beds += 1
    db.commit()
    db.refresh(bed)
    return HostelBedOut.model_validate(bed)


# ==============================================================================
# STUDENT HOSTEL ALLOCATION
# ==============================================================================

@router.get("/allocations", response_model=List[HostelAllocationOut])
def list_hostel_allocations(
    hostel_id: Optional[int] = None,
    student_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(HostelAllocation).filter(
        HostelAllocation.school_id == school_id,
        HostelAllocation.is_deleted == False
    )

    if hostel_id:
        query = query.filter(HostelAllocation.hostel_id == hostel_id)
    if student_id:
        query = query.filter(HostelAllocation.student_id == student_id)
    if status and status != "all":
        query = query.filter(HostelAllocation.status == status)

    allocs = query.order_by(desc(HostelAllocation.created_at)).all()
    results = []
    for a in allocs:
        student = db.query(Student).filter(Student.id == a.student_id).first()
        student_name = f"{student.first_name} {student.last_name or ''}".strip() if student else None
        adm_no = student.admission_number if student else None

        class_name = student.class_name if student and hasattr(student, "class_name") else None
        section_name = student.section_name if student and hasattr(student, "section_name") else None

        hostel = db.query(Hostel).filter(Hostel.id == a.hostel_id).first()
        room = db.query(HostelRoom).filter(HostelRoom.id == a.room_id).first()
        bed = db.query(HostelBed).filter(HostelBed.id == a.bed_id).first() if a.bed_id else None

        results.append(
            HostelAllocationOut(
                id=a.id,
                school_id=a.school_id,
                student_id=a.student_id,
                student_name=student_name,
                student_admission_number=adm_no,
                class_name=class_name,
                section_name=section_name,
                hostel_id=a.hostel_id,
                hostel_name=hostel.name if hostel else None,
                room_id=a.room_id,
                room_number=room.room_number if room else None,
                bed_id=a.bed_id,
                bed_number=bed.bed_number if bed else None,
                application_date=a.application_date,
                approval_status=a.approval_status,
                check_in_date=a.check_in_date,
                expected_checkout_date=a.expected_checkout_date,
                actual_checkout_date=a.actual_checkout_date,
                status=a.status,
                emergency_contact=a.emergency_contact,
                medical_dietary_notes=a.medical_dietary_notes,
                created_at=a.created_at
            )
        )
    return results


@router.post("/allocations", response_model=HostelAllocationOut, status_code=status.HTTP_201_CREATED)
def allocate_hostel_room(
    payload: HostelAllocationCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    # Validate student
    student = db.query(Student).filter(Student.id == payload.student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Check if student already has an active allocation
    active_alloc = db.query(HostelAllocation).filter(
        HostelAllocation.student_id == payload.student_id,
        HostelAllocation.status == "Active",
        HostelAllocation.is_deleted == False
    ).first()
    if active_alloc:
        raise HTTPException(status_code=400, detail="Student already has an active hostel allocation. Check out first before reallocating.")

    # Validate hostel & room
    hostel = db.query(Hostel).filter(Hostel.id == payload.hostel_id, Hostel.school_id == school_id, Hostel.is_deleted == False).first()
    if not hostel:
        raise HTTPException(status_code=404, detail="Hostel not found")

    room = db.query(HostelRoom).filter(HostelRoom.id == payload.room_id, HostelRoom.hostel_id == payload.hostel_id, HostelRoom.is_deleted == False).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found in this hostel")

    # Capacity Check
    if room.available_beds <= 0:
        raise HTTPException(status_code=400, detail=f"Room {room.room_number} is at full capacity ({room.capacity} beds)")

    target_bed = None
    if payload.bed_id:
        target_bed = db.query(HostelBed).filter(
            HostelBed.id == payload.bed_id,
            HostelBed.room_id == room.id,
            HostelBed.is_deleted == False
        ).first()
        if not target_bed:
            raise HTTPException(status_code=404, detail="Specified bed not found in this room")
        if target_bed.is_occupied:
            raise HTTPException(status_code=400, detail=f"Bed {target_bed.bed_number} is already occupied")
    else:
        # Find first unoccupied bed
        target_bed = db.query(HostelBed).filter(
            HostelBed.room_id == room.id,
            HostelBed.is_occupied == False,
            HostelBed.is_deleted == False
        ).first()

    # Reserve bed and decrement room available beds
    if target_bed:
        target_bed.is_occupied = True
        target_bed.status = "Occupied"

    room.available_beds = max(0, room.available_beds - 1)
    if room.available_beds == 0:
        room.status = "Full"

    allocation = HostelAllocation(
        school_id=school_id,
        student_id=payload.student_id,
        hostel_id=payload.hostel_id,
        room_id=payload.room_id,
        bed_id=target_bed.id if target_bed else None,
        check_in_date=payload.check_in_date or date.today(),
        expected_checkout_date=payload.expected_checkout_date,
        approval_status="Approved",
        status="Active",
        emergency_contact=payload.emergency_contact,
        medical_dietary_notes=payload.medical_dietary_notes,
        approved_by_id=current_user.id
    )
    db.add(allocation)
    db.commit()
    db.refresh(allocation)

    student_name = f"{student.first_name} {student.last_name or ''}".strip()
    return HostelAllocationOut(
        id=allocation.id,
        school_id=allocation.school_id,
        student_id=allocation.student_id,
        student_name=student_name,
        student_admission_number=student.admission_number,
        class_name=student.class_name if hasattr(student, "class_name") else None,
        section_name=student.section_name if hasattr(student, "section_name") else None,
        hostel_id=allocation.hostel_id,
        hostel_name=hostel.name,
        room_id=allocation.room_id,
        room_number=room.room_number,
        bed_id=target_bed.id if target_bed else None,
        bed_number=target_bed.bed_number if target_bed else None,
        application_date=allocation.application_date,
        approval_status=allocation.approval_status,
        check_in_date=allocation.check_in_date,
        expected_checkout_date=allocation.expected_checkout_date,
        actual_checkout_date=allocation.actual_checkout_date,
        status=allocation.status,
        emergency_contact=allocation.emergency_contact,
        medical_dietary_notes=allocation.medical_dietary_notes,
        created_at=allocation.created_at
    )


@router.post("/allocations/{allocation_id}/checkout", response_model=HostelAllocationOut)
def checkout_student(
    allocation_id: int,
    payload: HostelCheckoutRequest,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    alloc = db.query(HostelAllocation).filter(
        HostelAllocation.id == allocation_id,
        HostelAllocation.school_id == school_id,
        HostelAllocation.is_deleted == False
    ).first()
    if not alloc:
        raise HTTPException(status_code=404, detail="Allocation record not found")

    if alloc.status == "Checked Out":
        raise HTTPException(status_code=400, detail="Student has already checked out")

    alloc.status = "Checked Out"
    alloc.actual_checkout_date = payload.actual_checkout_date or date.today()

    # Free up bed
    if alloc.bed_id:
        bed = db.query(HostelBed).filter(HostelBed.id == alloc.bed_id).first()
        if bed:
            bed.is_occupied = False
            bed.status = "Available"

    # Increment available beds in room
    room = db.query(HostelRoom).filter(HostelRoom.id == alloc.room_id).first()
    if room:
        room.available_beds = min(room.capacity, room.available_beds + 1)
        if room.available_beds > 0 and room.status == "Full":
            room.status = "Available"

    db.commit()
    db.refresh(alloc)

    student = db.query(Student).filter(Student.id == alloc.student_id).first()
    hostel = db.query(Hostel).filter(Hostel.id == alloc.hostel_id).first()
    bed = db.query(HostelBed).filter(HostelBed.id == alloc.bed_id).first() if alloc.bed_id else None

    return HostelAllocationOut(
        id=alloc.id,
        school_id=alloc.school_id,
        student_id=alloc.student_id,
        student_name=f"{student.first_name} {student.last_name or ''}".strip() if student else None,
        student_admission_number=student.admission_number if student else None,
        class_name=student.class_name if student and hasattr(student, "class_name") else None,
        section_name=student.section_name if student and hasattr(student, "section_name") else None,
        hostel_id=alloc.hostel_id,
        hostel_name=hostel.name if hostel else None,
        room_id=alloc.room_id,
        room_number=room.room_number if room else None,
        bed_id=alloc.bed_id,
        bed_number=bed.bed_number if bed else None,
        application_date=alloc.application_date,
        approval_status=alloc.approval_status,
        check_in_date=alloc.check_in_date,
        expected_checkout_date=alloc.expected_checkout_date,
        actual_checkout_date=alloc.actual_checkout_date,
        status=alloc.status,
        emergency_contact=alloc.emergency_contact,
        medical_dietary_notes=alloc.medical_dietary_notes,
        created_at=alloc.created_at
    )


# ==============================================================================
# HOSTEL ATTENDANCE
# ==============================================================================

@router.get("/attendance", response_model=List[HostelAttendanceOut])
def get_hostel_attendance(
    hostel_id: Optional[int] = None,
    attendance_date: Optional[date] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(HostelAttendance).filter(HostelAttendance.school_id == school_id)

    if hostel_id:
        query = query.filter(HostelAttendance.hostel_id == hostel_id)
    if attendance_date:
        query = query.filter(HostelAttendance.date == attendance_date)
    else:
        query = query.filter(HostelAttendance.date == date.today())

    records = query.all()
    results = []
    for r in records:
        student = db.query(Student).filter(Student.id == r.student_id).first()
        hostel = db.query(Hostel).filter(Hostel.id == r.hostel_id).first()
        room = db.query(HostelRoom).filter(HostelRoom.id == r.room_id).first() if r.room_id else None

        results.append(
            HostelAttendanceOut(
                id=r.id,
                school_id=r.school_id,
                student_id=r.student_id,
                student_name=f"{student.first_name} {student.last_name or ''}".strip() if student else None,
                hostel_id=r.hostel_id,
                hostel_name=hostel.name if hostel else None,
                room_id=r.room_id,
                room_number=room.room_number if room else None,
                date=r.date,
                status=r.status,
                remarks=r.remarks,
                created_at=r.created_at
            )
        )
    return results


@router.post("/attendance/bulk", status_code=status.HTTP_201_CREATED)
def record_bulk_hostel_attendance(
    payload: BulkHostelAttendanceCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    for item in payload.records:
        student_id = item.get("student_id")
        room_id = item.get("room_id")
        att_status = item.get("status", "Present")
        remarks = item.get("remarks")

        existing = db.query(HostelAttendance).filter(
            HostelAttendance.school_id == school_id,
            HostelAttendance.student_id == student_id,
            HostelAttendance.hostel_id == payload.hostel_id,
            HostelAttendance.date == payload.date
        ).first()

        if existing:
            existing.status = att_status
            existing.remarks = remarks
            existing.room_id = room_id
            existing.recorded_by_id = current_user.id
        else:
            rec = HostelAttendance(
                school_id=school_id,
                student_id=student_id,
                hostel_id=payload.hostel_id,
                room_id=room_id,
                date=payload.date,
                status=att_status,
                remarks=remarks,
                recorded_by_id=current_user.id
            )
            db.add(rec)

    db.commit()
    return {"message": f"Successfully processed attendance for {len(payload.records)} students"}


# ==============================================================================
# OUTINGS & LEAVES
# ==============================================================================

@router.get("/outings", response_model=List[HostelOutingOut])
def list_hostel_outings(
    hostel_id: Optional[int] = None,
    student_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(HostelOuting).filter(HostelOuting.school_id == school_id, HostelOuting.is_deleted == False)

    if hostel_id:
        query = query.filter(HostelOuting.hostel_id == hostel_id)
    if student_id:
        query = query.filter(HostelOuting.student_id == student_id)
    if status and status != "all":
        query = query.filter(HostelOuting.status == status)

    outings = query.order_by(desc(HostelOuting.departure_date)).all()
    results = []
    for o in outings:
        student = db.query(Student).filter(Student.id == o.student_id).first()
        hostel = db.query(Hostel).filter(Hostel.id == o.hostel_id).first()

        results.append(
            HostelOutingOut(
                id=o.id,
                school_id=o.school_id,
                student_id=o.student_id,
                student_name=f"{student.first_name} {student.last_name or ''}".strip() if student else None,
                class_name=student.class_name if student and hasattr(student, "class_name") else None,
                hostel_id=o.hostel_id,
                hostel_name=hostel.name if hostel else None,
                outing_type=o.outing_type,
                reason=o.reason,
                departure_date=o.departure_date,
                expected_return_date=o.expected_return_date,
                actual_return_date=o.actual_return_date,
                parent_approved=o.parent_approved,
                warden_approved=o.warden_approved,
                status=o.status,
                late_return_minutes=o.late_return_minutes,
                emergency_contact=o.emergency_contact,
                remarks=o.remarks,
                created_at=o.created_at
            )
        )
    return results


@router.post("/outings", response_model=HostelOutingOut, status_code=status.HTTP_201_CREATED)
def request_hostel_outing(
    payload: HostelOutingCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    student = db.query(Student).filter(Student.id == payload.student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    hostel = db.query(Hostel).filter(Hostel.id == payload.hostel_id, Hostel.school_id == school_id).first()
    if not hostel:
        raise HTTPException(status_code=404, detail="Hostel not found")

    # If requested by admin/warden, auto-approve warden
    roles = [r.name.lower() for r in current_user.roles] if hasattr(current_user, "roles") and current_user.roles else [current_user.role.lower()] if hasattr(current_user, "role") and current_user.role else []
    is_admin_or_warden = any(r in ADMIN_ROLES for r in roles)

    outing = HostelOuting(
        school_id=school_id,
        student_id=payload.student_id,
        hostel_id=payload.hostel_id,
        outing_type=payload.outing_type,
        reason=payload.reason,
        departure_date=payload.departure_date,
        expected_return_date=payload.expected_return_date,
        emergency_contact=payload.emergency_contact,
        remarks=payload.remarks,
        parent_approved=True,
        warden_approved=is_admin_or_warden,
        status="Warden Approved" if is_admin_or_warden else "Requested"
    )
    db.add(outing)
    db.commit()
    db.refresh(outing)

    return HostelOutingOut(
        id=outing.id,
        school_id=outing.school_id,
        student_id=outing.student_id,
        student_name=f"{student.first_name} {student.last_name or ''}".strip(),
        class_name=student.class_name if hasattr(student, "class_name") else None,
        hostel_id=outing.hostel_id,
        hostel_name=hostel.name,
        outing_type=outing.outing_type,
        reason=outing.reason,
        departure_date=outing.departure_date,
        expected_return_date=outing.expected_return_date,
        actual_return_date=outing.actual_return_date,
        parent_approved=outing.parent_approved,
        warden_approved=outing.warden_approved,
        status=outing.status,
        late_return_minutes=outing.late_return_minutes,
        emergency_contact=outing.emergency_contact,
        remarks=outing.remarks,
        created_at=outing.created_at
    )


@router.put("/outings/{outing_id}/approve", response_model=HostelOutingOut)
def approve_or_complete_outing(
    outing_id: int,
    payload: HostelOutingApproval,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    outing = db.query(HostelOuting).filter(
        HostelOuting.id == outing_id,
        HostelOuting.school_id == school_id,
        HostelOuting.is_deleted == False
    ).first()
    if not outing:
        raise HTTPException(status_code=404, detail="Outing request not found")

    action = payload.action.lower()
    if action == "approve_parent":
        outing.parent_approved = True
        outing.status = "Parent Approved"
    elif action == "approve_warden":
        outing.warden_approved = True
        outing.status = "Warden Approved"
    elif action == "reject":
        outing.status = "Rejected"
    elif action == "return":
        ret_date = payload.actual_return_date or datetime.utcnow()
        outing.actual_return_date = ret_date
        outing.status = "Completed"
        
        # Calculate late minutes if returned after expected
        if ret_date > outing.expected_return_date:
            late_delta = ret_date - outing.expected_return_date
            outing.late_return_minutes = int(late_delta.total_seconds() / 60)
            if outing.late_return_minutes > 15:
                outing.status = "Late Return"
    else:
        raise HTTPException(status_code=400, detail="Invalid action. Use approve_parent, approve_warden, reject, or return.")

    if payload.remarks:
        outing.remarks = (outing.remarks or "") + f" | {payload.remarks}"

    db.commit()
    db.refresh(outing)

    student = db.query(Student).filter(Student.id == outing.student_id).first()
    hostel = db.query(Hostel).filter(Hostel.id == outing.hostel_id).first()

    return HostelOutingOut(
        id=outing.id,
        school_id=outing.school_id,
        student_id=outing.student_id,
        student_name=f"{student.first_name} {student.last_name or ''}".strip() if student else None,
        class_name=student.class_name if student and hasattr(student, "class_name") else None,
        hostel_id=outing.hostel_id,
        hostel_name=hostel.name if hostel else None,
        outing_type=outing.outing_type,
        reason=outing.reason,
        departure_date=outing.departure_date,
        expected_return_date=outing.expected_return_date,
        actual_return_date=outing.actual_return_date,
        parent_approved=outing.parent_approved,
        warden_approved=outing.warden_approved,
        status=outing.status,
        late_return_minutes=outing.late_return_minutes,
        emergency_contact=outing.emergency_contact,
        remarks=outing.remarks,
        created_at=outing.created_at
    )

