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
from app.models.transport import (
    Vehicle,
    Driver,
    Attendant,
    TransportRoute,
    TransportStop,
    StudentTransportAllocation,
    TransportAttendance,
    VehicleLocation
)
from app.schemas.transport import (
    VehicleCreate,
    VehicleUpdate,
    VehicleOut,
    DriverCreate,
    DriverUpdate,
    DriverOut,
    AttendantCreate,
    AttendantUpdate,
    AttendantOut,
    TransportRouteCreate,
    TransportRouteUpdate,
    TransportRouteOut,
    TransportStopCreate,
    TransportStopOut,
    StudentTransportAllocationCreate,
    StudentTransportAllocationUpdate,
    StudentTransportAllocationOut,
    TransportAttendanceCreate,
    BulkTransportAttendanceCreate,
    TransportAttendanceOut,
    VehicleLocationCreate,
    VehicleLocationOut,
    TransportDashboardOut
)

router = APIRouter()

ADMIN_ROLES = ["super_admin", "school_admin", "principal", "transport_manager"]


def _get_school_id(current_user: User) -> int:
    return current_user.school_id or 1


# ==============================================================================
# DASHBOARD
# ==============================================================================

@router.get("/dashboard", response_model=TransportDashboardOut)
def get_transport_dashboard(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    total_vehicles = db.query(Vehicle).filter(Vehicle.school_id == school_id, Vehicle.is_deleted == False).count()
    active_vehicles = db.query(Vehicle).filter(Vehicle.school_id == school_id, Vehicle.is_deleted == False, Vehicle.status == "Active").count()
    in_maintenance = db.query(Vehicle).filter(Vehicle.school_id == school_id, Vehicle.is_deleted == False, Vehicle.status == "Maintenance").count()
    total_routes = db.query(TransportRoute).filter(TransportRoute.school_id == school_id, TransportRoute.is_deleted == False, TransportRoute.status == "Active").count()
    total_drivers = db.query(Driver).filter(Driver.school_id == school_id, Driver.is_deleted == False, Driver.status == "Active").count()
    total_attendants = db.query(Attendant).filter(Attendant.school_id == school_id, Attendant.is_deleted == False, Attendant.status == "Active").count()
    
    total_allocated = db.query(StudentTransportAllocation).filter(
        StudentTransportAllocation.school_id == school_id,
        StudentTransportAllocation.is_deleted == False,
        StudentTransportAllocation.status == "Active"
    ).count()

    total_capacity = db.query(func.sum(Vehicle.seating_capacity)).filter(
        Vehicle.school_id == school_id,
        Vehicle.is_deleted == False,
        Vehicle.status == "Active"
    ).scalar() or 0

    occupancy_rate = round((total_allocated / total_capacity * 100), 1) if total_capacity > 0 else 0.0

    today = date.today()
    att_present = db.query(TransportAttendance).filter(
        TransportAttendance.school_id == school_id,
        TransportAttendance.date == today,
        TransportAttendance.pickup_status.in_(["Boarded", "Picked up"])
    ).count()

    att_absent = db.query(TransportAttendance).filter(
        TransportAttendance.school_id == school_id,
        TransportAttendance.date == today,
        TransportAttendance.pickup_status.in_(["Absent", "Not Boarded"])
    ).count()

    return TransportDashboardOut(
        total_vehicles=total_vehicles,
        active_vehicles=active_vehicles,
        in_maintenance=in_maintenance,
        total_routes=total_routes,
        total_drivers=total_drivers,
        total_attendants=total_attendants,
        total_allocated_students=total_allocated,
        total_capacity=total_capacity,
        occupancy_rate=occupancy_rate,
        today_attendance_present=att_present,
        today_attendance_absent=att_absent
    )


# ==============================================================================
# VEHICLES
# ==============================================================================

@router.get("/vehicles", response_model=List[VehicleOut])
def list_vehicles(
    status: Optional[str] = None,
    vehicle_type: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(Vehicle).filter(Vehicle.school_id == school_id, Vehicle.is_deleted == False)

    if status and status != "all":
        query = query.filter(Vehicle.status == status)
    if vehicle_type and vehicle_type != "all":
        query = query.filter(Vehicle.vehicle_type == vehicle_type)

    vehicles = query.all()
    results = []
    for v in vehicles:
        alloc_cnt = db.query(StudentTransportAllocation).join(TransportRoute).filter(
            TransportRoute.vehicle_id == v.id,
            StudentTransportAllocation.status == "Active",
            StudentTransportAllocation.is_deleted == False
        ).count()
        
        vo = VehicleOut(
            id=v.id,
            school_id=v.school_id,
            registration_number=v.registration_number,
            vehicle_type=v.vehicle_type,
            make_model=v.make_model,
            seating_capacity=v.seating_capacity,
            photo_url=v.photo_url,
            insurance_expiry_date=v.insurance_expiry_date,
            fitness_expiry_date=v.fitness_expiry_date,
            pollution_expiry_date=v.pollution_expiry_date,
            permit_expiry_date=v.permit_expiry_date,
            status=v.status,
            driver_id=v.driver_id,
            attendant_id=v.attendant_id,
            route_id=v.route_id,
            driver_name=v.driver.name if v.driver else None,
            driver_phone=v.driver.phone if v.driver else None,
            attendant_name=v.attendant.name if v.attendant else None,
            route_name=v.route.route_name if v.route else None,
            allocated_count=alloc_cnt,
            available_seats=max(0, v.seating_capacity - alloc_cnt),
            created_at=v.created_at
        )
        results.append(vo)
    return results


@router.post("/vehicles", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def create_vehicle(
    payload: VehicleCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    
    # Check registration number uniqueness within the school
    existing = db.query(Vehicle).filter(
        Vehicle.school_id == school_id,
        Vehicle.registration_number == payload.registration_number.strip().upper(),
        Vehicle.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Vehicle with registration number '{payload.registration_number}' already exists."
        )

    v = Vehicle(
        school_id=school_id,
        registration_number=payload.registration_number.strip().upper(),
        vehicle_type=payload.vehicle_type,
        make_model=payload.make_model,
        seating_capacity=payload.seating_capacity,
        photo_url=payload.photo_url,
        insurance_expiry_date=payload.insurance_expiry_date,
        fitness_expiry_date=payload.fitness_expiry_date,
        pollution_expiry_date=payload.pollution_expiry_date,
        permit_expiry_date=payload.permit_expiry_date,
        status=payload.status,
        driver_id=payload.driver_id,
        attendant_id=payload.attendant_id,
        route_id=payload.route_id
    )
    db.add(v)
    db.commit()
    db.refresh(v)
    return v


@router.get("/vehicles/{vehicle_id}", response_model=VehicleOut)
def get_vehicle_detail(
    vehicle_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    v = db.query(Vehicle).filter(Vehicle.id == vehicle_id, Vehicle.school_id == school_id, Vehicle.is_deleted == False).first()
    if not v:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")
    
    alloc_cnt = db.query(StudentTransportAllocation).join(TransportRoute).filter(
        TransportRoute.vehicle_id == v.id,
        StudentTransportAllocation.status == "Active",
        StudentTransportAllocation.is_deleted == False
    ).count()

    return VehicleOut(
        id=v.id,
        school_id=v.school_id,
        registration_number=v.registration_number,
        vehicle_type=v.vehicle_type,
        make_model=v.make_model,
        seating_capacity=v.seating_capacity,
        photo_url=v.photo_url,
        insurance_expiry_date=v.insurance_expiry_date,
        fitness_expiry_date=v.fitness_expiry_date,
        pollution_expiry_date=v.pollution_expiry_date,
        permit_expiry_date=v.permit_expiry_date,
        status=v.status,
        driver_id=v.driver_id,
        attendant_id=v.attendant_id,
        route_id=v.route_id,
        driver_name=v.driver.name if v.driver else None,
        driver_phone=v.driver.phone if v.driver else None,
        attendant_name=v.attendant.name if v.attendant else None,
        route_name=v.route.route_name if v.route else None,
        allocated_count=alloc_cnt,
        available_seats=max(0, v.seating_capacity - alloc_cnt),
        created_at=v.created_at
    )


@router.put("/vehicles/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: int,
    payload: VehicleUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    v = db.query(Vehicle).filter(Vehicle.id == vehicle_id, Vehicle.school_id == school_id, Vehicle.is_deleted == False).first()
    if not v:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")

    data = payload.model_dump(exclude_unset=True)
    if "registration_number" in data and data["registration_number"]:
        reg = data["registration_number"].strip().upper()
        if reg != v.registration_number:
            conflict = db.query(Vehicle).filter(
                Vehicle.school_id == school_id,
                Vehicle.registration_number == reg,
                Vehicle.id != vehicle_id,
                Vehicle.is_deleted == False
            ).first()
            if conflict:
                raise HTTPException(status_code=400, detail=f"Registration number '{reg}' is already taken.")
        data["registration_number"] = reg

    for key, val in data.items():
        setattr(v, key, val)

    db.commit()
    db.refresh(v)
    return v


@router.delete("/vehicles/{vehicle_id}")
def delete_vehicle(
    vehicle_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    v = db.query(Vehicle).filter(Vehicle.id == vehicle_id, Vehicle.school_id == school_id).first()
    if not v:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")
    
    # Soft delete
    v.is_deleted = True
    v.status = "Inactive"
    db.commit()
    return {"message": "Vehicle deactivated successfully."}


# ==============================================================================
# DRIVERS & ATTENDANTS
# ==============================================================================

@router.get("/drivers", response_model=List[DriverOut])
def list_drivers(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    return db.query(Driver).filter(Driver.school_id == school_id, Driver.is_deleted == False).all()


@router.post("/drivers", response_model=DriverOut, status_code=status.HTTP_201_CREATED)
def create_driver(
    payload: DriverCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    d = Driver(
        school_id=school_id,
        name=payload.name,
        phone=payload.phone,
        address=payload.address,
        license_number=payload.license_number.strip().upper(),
        license_expiry_date=payload.license_expiry_date,
        emergency_contact=payload.emergency_contact,
        status=payload.status
    )
    db.add(d)
    db.commit()
    db.refresh(d)
    return d


@router.put("/drivers/{driver_id}", response_model=DriverOut)
def update_driver(
    driver_id: int,
    payload: DriverUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    d = db.query(Driver).filter(Driver.id == driver_id, Driver.school_id == school_id, Driver.is_deleted == False).first()
    if not d:
        raise HTTPException(status_code=404, detail="Driver not found.")
    
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(d, key, val)
    db.commit()
    db.refresh(d)
    return d


@router.delete("/drivers/{driver_id}")
def delete_driver(
    driver_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    d = db.query(Driver).filter(Driver.id == driver_id, Driver.school_id == school_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Driver not found.")
    d.is_deleted = True
    d.status = "Inactive"
    db.commit()
    return {"message": "Driver deactivated successfully."}


@router.get("/attendants", response_model=List[AttendantOut])
def list_attendants(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    return db.query(Attendant).filter(Attendant.school_id == school_id, Attendant.is_deleted == False).all()


@router.post("/attendants", response_model=AttendantOut, status_code=status.HTTP_201_CREATED)
def create_attendant(
    payload: AttendantCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    a = Attendant(
        school_id=school_id,
        name=payload.name,
        phone=payload.phone,
        address=payload.address,
        emergency_contact=payload.emergency_contact,
        status=payload.status
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return a


@router.put("/attendants/{attendant_id}", response_model=AttendantOut)
def update_attendant(
    attendant_id: int,
    payload: AttendantUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    a = db.query(Attendant).filter(Attendant.id == attendant_id, Attendant.school_id == school_id, Attendant.is_deleted == False).first()
    if not a:
        raise HTTPException(status_code=404, detail="Attendant not found.")
    
    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(a, key, val)
    db.commit()
    db.refresh(a)
    return a


@router.delete("/attendants/{attendant_id}")
def delete_attendant(
    attendant_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    a = db.query(Attendant).filter(Attendant.id == attendant_id, Attendant.school_id == school_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Attendant not found.")
    a.is_deleted = True
    a.status = "Inactive"
    db.commit()
    return {"message": "Attendant deactivated successfully."}


# ==============================================================================
# ROUTES & STOPS
# ==============================================================================

@router.get("/routes", response_model=List[TransportRouteOut])
def list_routes(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    routes = db.query(TransportRoute).filter(
        TransportRoute.school_id == school_id,
        TransportRoute.is_deleted == False
    ).all()

    results = []
    for r in routes:
        alloc_cnt = db.query(StudentTransportAllocation).filter(
            StudentTransportAllocation.route_id == r.id,
            StudentTransportAllocation.status == "Active",
            StudentTransportAllocation.is_deleted == False
        ).count()

        vehicle = db.query(Vehicle).filter(Vehicle.id == r.vehicle_id).first() if r.vehicle_id else None
        driver = db.query(Driver).filter(Driver.id == r.driver_id).first() if r.driver_id else None
        attendant = db.query(Attendant).filter(Attendant.id == r.attendant_id).first() if r.attendant_id else None

        stops_out = [
            TransportStopOut(
                id=s.id,
                school_id=s.school_id,
                route_id=s.route_id,
                stop_name=s.stop_name,
                address=s.address,
                pickup_time=s.pickup_time,
                drop_time=s.drop_time,
                stop_order=s.stop_order,
                fare=s.fare,
                created_at=s.created_at
            )
            for s in r.stops if not s.is_deleted
        ]

        ro = TransportRouteOut(
            id=r.id,
            school_id=r.school_id,
            route_name=r.route_name,
            route_code=r.route_code,
            start_point=r.start_point,
            destination=r.destination,
            distance_km=r.distance_km,
            status=r.status,
            vehicle_id=r.vehicle_id,
            driver_id=r.driver_id,
            attendant_id=r.attendant_id,
            vehicle_registration=vehicle.registration_number if vehicle else None,
            driver_name=driver.name if driver else None,
            driver_phone=driver.phone if driver else None,
            attendant_name=attendant.name if attendant else None,
            allocated_count=alloc_cnt,
            stops=stops_out,
            created_at=r.created_at
        )
        results.append(ro)
    return results


@router.post("/routes", response_model=TransportRouteOut, status_code=status.HTTP_201_CREATED)
def create_route(
    payload: TransportRouteCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    existing = db.query(TransportRoute).filter(
        TransportRoute.school_id == school_id,
        TransportRoute.route_code == payload.route_code.strip().upper(),
        TransportRoute.is_deleted == False
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Route code '{payload.route_code}' already exists.")

    r = TransportRoute(
        school_id=school_id,
        route_name=payload.route_name,
        route_code=payload.route_code.strip().upper(),
        start_point=payload.start_point,
        destination=payload.destination,
        distance_km=payload.distance_km,
        status=payload.status,
        vehicle_id=payload.vehicle_id,
        driver_id=payload.driver_id,
        attendant_id=payload.attendant_id
    )
    db.add(r)
    db.commit()
    db.refresh(r)

    # Add stops if provided
    if payload.stops:
        for idx, s in enumerate(payload.stops):
            stop_obj = TransportStop(
                school_id=school_id,
                route_id=r.id,
                stop_name=s.stop_name,
                address=s.address,
                pickup_time=s.pickup_time,
                drop_time=s.drop_time,
                stop_order=s.stop_order or (idx + 1),
                fare=s.fare
            )
            db.add(stop_obj)
        db.commit()
        db.refresh(r)

    stops_out = [
        TransportStopOut.model_validate(s) for s in r.stops if not s.is_deleted
    ]
    return TransportRouteOut(
        id=r.id,
        school_id=r.school_id,
        route_name=r.route_name,
        route_code=r.route_code,
        start_point=r.start_point,
        destination=r.destination,
        distance_km=r.distance_km,
        status=r.status,
        vehicle_id=r.vehicle_id,
        driver_id=r.driver_id,
        attendant_id=r.attendant_id,
        allocated_count=0,
        stops=stops_out,
        created_at=r.created_at
    )


@router.put("/routes/{route_id}", response_model=TransportRouteOut)
def update_route(
    route_id: int,
    payload: TransportRouteUpdate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    r = db.query(TransportRoute).filter(TransportRoute.id == route_id, TransportRoute.school_id == school_id, TransportRoute.is_deleted == False).first()
    if not r:
        raise HTTPException(status_code=404, detail="Route not found.")

    for key, val in payload.model_dump(exclude_unset=True).items():
        setattr(r, key, val)
    db.commit()
    db.refresh(r)

    stops_out = [TransportStopOut.model_validate(s) for s in r.stops if not s.is_deleted]
    return TransportRouteOut(
        id=r.id,
        school_id=r.school_id,
        route_name=r.route_name,
        route_code=r.route_code,
        start_point=r.start_point,
        destination=r.destination,
        distance_km=r.distance_km,
        status=r.status,
        vehicle_id=r.vehicle_id,
        driver_id=r.driver_id,
        attendant_id=r.attendant_id,
        stops=stops_out,
        created_at=r.created_at
    )


@router.post("/routes/{route_id}/stops", response_model=TransportStopOut, status_code=status.HTTP_201_CREATED)
def add_route_stop(
    route_id: int,
    payload: TransportStopCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    route = db.query(TransportRoute).filter(TransportRoute.id == route_id, TransportRoute.school_id == school_id, TransportRoute.is_deleted == False).first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found.")

    stop = TransportStop(
        school_id=school_id,
        route_id=route_id,
        stop_name=payload.stop_name,
        address=payload.address,
        pickup_time=payload.pickup_time,
        drop_time=payload.drop_time,
        stop_order=payload.stop_order,
        fare=payload.fare
    )
    db.add(stop)
    db.commit()
    db.refresh(stop)
    return stop


# ==============================================================================
# STUDENT TRANSPORT ALLOCATIONS (CAPACITY ENFORCED)
# ==============================================================================

@router.get("/allocations", response_model=List[StudentTransportAllocationOut])
def list_transport_allocations(
    route_id: Optional[int] = None,
    status: Optional[str] = None,
    student_id: Optional[int] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    query = db.query(StudentTransportAllocation).filter(
        StudentTransportAllocation.school_id == school_id,
        StudentTransportAllocation.is_deleted == False
    )
    if route_id:
        query = query.filter(StudentTransportAllocation.route_id == route_id)
    if status and status != "all":
        query = query.filter(StudentTransportAllocation.status == status)
    if student_id:
        query = query.filter(StudentTransportAllocation.student_id == student_id)

    allocs = query.order_by(desc(StudentTransportAllocation.created_at)).all()
    results = []
    for a in allocs:
        student = a.student
        class_name = student.class_obj.name if student and student.class_obj else None
        section_name = student.section_obj.name if (student and getattr(student, 'section_obj', None)) else None
        vehicle = a.route.vehicle if a.route and a.route.vehicle else None

        results.append(StudentTransportAllocationOut(
            id=a.id,
            school_id=a.school_id,
            student_id=a.student_id,
            route_id=a.route_id,
            pickup_stop_id=a.pickup_stop_id,
            drop_stop_id=a.drop_stop_id,
            start_date=a.start_date,
            end_date=a.end_date,
            fee_amount=a.fee_amount,
            status=a.status,
            student_name=student.full_name if student else None,
            student_admission_number=student.admission_number if student else None,
            class_name=class_name,
            section_name=section_name,
            route_name=a.route.route_name if a.route else None,
            route_code=a.route.route_code if a.route else None,
            pickup_stop_name=a.pickup_stop.stop_name if a.pickup_stop else None,
            drop_stop_name=a.drop_stop.stop_name if a.drop_stop else None,
            vehicle_registration=vehicle.registration_number if vehicle else None,
            driver_name=a.route.driver.name if a.route and a.route.driver else None,
            driver_phone=a.route.driver.phone if a.route and a.route.driver else None,
            created_at=a.created_at
        ))
    return results


@router.post("/allocations", response_model=StudentTransportAllocationOut, status_code=status.HTTP_201_CREATED)
def allocate_student_transport(
    payload: StudentTransportAllocationCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    # 1. Verify student exists
    student = db.query(Student).filter(Student.id == payload.student_id, Student.school_id == school_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    # 2. Verify route exists
    route = db.query(TransportRoute).filter(TransportRoute.id == payload.route_id, TransportRoute.school_id == school_id, TransportRoute.is_deleted == False).first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found.")

    # 3. Check for existing active allocation for this student
    existing_active = db.query(StudentTransportAllocation).filter(
        StudentTransportAllocation.student_id == payload.student_id,
        StudentTransportAllocation.school_id == school_id,
        StudentTransportAllocation.status == "Active",
        StudentTransportAllocation.is_deleted == False
    ).first()
    if existing_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Student {student.full_name} is already actively assigned to route '{existing_active.route.route_name}'."
        )

    # 4. CAPACITY VALIDATION: Ensure route vehicle capacity is not exceeded
    if route.vehicle_id:
        vehicle = db.query(Vehicle).filter(Vehicle.id == route.vehicle_id, Vehicle.school_id == school_id).first()
        if vehicle:
            current_allocated = db.query(StudentTransportAllocation).filter(
                StudentTransportAllocation.route_id == route.id,
                StudentTransportAllocation.status == "Active",
                StudentTransportAllocation.is_deleted == False
            ).count()
            if current_allocated >= vehicle.seating_capacity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot allocate transport: Vehicle {vehicle.registration_number} has reached maximum seating capacity of {vehicle.seating_capacity} passengers."
                )

    alloc = StudentTransportAllocation(
        school_id=school_id,
        student_id=payload.student_id,
        route_id=payload.route_id,
        pickup_stop_id=payload.pickup_stop_id,
        drop_stop_id=payload.drop_stop_id,
        start_date=payload.start_date or date.today(),
        end_date=payload.end_date,
        fee_amount=payload.fee_amount,
        status=payload.status or "Active"
    )
    db.add(alloc)
    db.commit()
    db.refresh(alloc)

    return StudentTransportAllocationOut(
        id=alloc.id,
        school_id=alloc.school_id,
        student_id=alloc.student_id,
        route_id=alloc.route_id,
        pickup_stop_id=alloc.pickup_stop_id,
        drop_stop_id=alloc.drop_stop_id,
        start_date=alloc.start_date,
        end_date=alloc.end_date,
        fee_amount=alloc.fee_amount,
        status=alloc.status,
        student_name=student.full_name,
        student_admission_number=student.admission_number,
        route_name=route.route_name,
        route_code=route.route_code,
        pickup_stop_name=alloc.pickup_stop.stop_name if alloc.pickup_stop else None,
        drop_stop_name=alloc.drop_stop.stop_name if alloc.drop_stop else None,
        created_at=alloc.created_at
    )


@router.delete("/allocations/{allocation_id}")
def cancel_transport_allocation(
    allocation_id: int,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    alloc = db.query(StudentTransportAllocation).filter(
        StudentTransportAllocation.id == allocation_id,
        StudentTransportAllocation.school_id == school_id
    ).first()
    if not alloc:
        raise HTTPException(status_code=404, detail="Transport allocation not found.")

    alloc.status = "Cancelled"
    alloc.end_date = date.today()
    db.commit()
    return {"message": "Student transport allocation cancelled successfully."}


# ==============================================================================
# TRANSPORT ATTENDANCE
# ==============================================================================

@router.get("/attendance", response_model=List[TransportAttendanceOut])
def get_transport_attendance(
    route_id: Optional[int] = None,
    target_date: Optional[date] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    t_date = target_date or date.today()

    query = db.query(TransportAttendance).filter(
        TransportAttendance.school_id == school_id,
        TransportAttendance.date == t_date
    )
    if route_id:
        query = query.filter(TransportAttendance.route_id == route_id)

    records = query.all()
    results = []
    for r in records:
        results.append(TransportAttendanceOut(
            id=r.id,
            school_id=r.school_id,
            student_id=r.student_id,
            student_name=r.student.full_name if r.student else None,
            route_id=r.route_id,
            route_name=r.route.route_name if r.route else None,
            vehicle_id=r.vehicle_id,
            date=r.date,
            pickup_status=r.pickup_status,
            drop_status=r.drop_status,
            remarks=r.remarks,
            recorded_by_id=r.recorded_by_id,
            created_at=r.created_at
        ))
    return results


@router.post("/attendance/bulk", status_code=status.HTTP_201_CREATED)
def record_bulk_transport_attendance(
    payload: BulkTransportAttendanceCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES + ["teacher"])),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    saved_count = 0
    for rec in payload.records:
        student_id = rec.get("student_id")
        stat = rec.get("status", "Boarded")
        remarks = rec.get("remarks")

        existing = db.query(TransportAttendance).filter(
            TransportAttendance.school_id == school_id,
            TransportAttendance.student_id == student_id,
            TransportAttendance.route_id == payload.route_id,
            TransportAttendance.date == payload.date
        ).first()

        if existing:
            if payload.trip_type == "Drop":
                existing.drop_status = stat
            else:
                existing.pickup_status = stat
            if remarks:
                existing.remarks = remarks
        else:
            new_att = TransportAttendance(
                school_id=school_id,
                student_id=student_id,
                route_id=payload.route_id,
                vehicle_id=payload.vehicle_id,
                date=payload.date,
                pickup_status=stat if payload.trip_type != "Drop" else "Boarded",
                drop_status=stat if payload.trip_type == "Drop" else "Dropped off",
                remarks=remarks,
                recorded_by_id=current_user.id
            )
            db.add(new_att)
        saved_count += 1

    db.commit()
    return {"message": f"Recorded attendance for {saved_count} students on route."}


# ==============================================================================
# GPS & SIMULATED LIVE TRACKING
# ==============================================================================

@router.get("/tracking/live", response_model=List[VehicleLocationOut])
def get_live_vehicle_locations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    # Retrieve most recent location for each vehicle
    subq = db.query(
        VehicleLocation.vehicle_id,
        func.max(VehicleLocation.id).label("max_id")
    ).filter(VehicleLocation.school_id == school_id).group_by(VehicleLocation.vehicle_id).subquery()

    latest_locations = db.query(VehicleLocation).join(subq, VehicleLocation.id == subq.c.max_id).all()

    results = []
    for loc in latest_locations:
        results.append(VehicleLocationOut(
            id=loc.id,
            school_id=loc.school_id,
            vehicle_id=loc.vehicle_id,
            vehicle_registration=loc.vehicle.registration_number if loc.vehicle else None,
            route_id=loc.route_id,
            route_name=loc.route.route_name if loc.route else None,
            latitude=loc.latitude,
            longitude=loc.longitude,
            speed=loc.speed,
            heading=loc.heading,
            timestamp=loc.timestamp,
            is_simulated=loc.is_simulated
        ))
    return results


@router.post("/tracking/location", response_model=VehicleLocationOut, status_code=status.HTTP_201_CREATED)
def record_vehicle_location(
    payload: VehicleLocationCreate,
    current_user: User = Depends(RequireRole(ADMIN_ROLES)),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)

    loc = VehicleLocation(
        school_id=school_id,
        vehicle_id=payload.vehicle_id,
        route_id=payload.route_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        speed=payload.speed,
        heading=payload.heading,
        timestamp=datetime.utcnow(),
        is_simulated=payload.is_simulated
    )
    db.add(loc)
    db.commit()
    db.refresh(loc)
    return loc


@router.get("/vehicles/{vehicle_id}/location", response_model=VehicleLocationOut)
def get_vehicle_latest_location(
    vehicle_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    vehicle = db.query(Vehicle).filter(Vehicle.id == vehicle_id, Vehicle.school_id == school_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    latest = db.query(VehicleLocation).filter(
        VehicleLocation.vehicle_id == vehicle_id,
        VehicleLocation.school_id == school_id
    ).order_by(desc(VehicleLocation.timestamp)).first()

    if latest:
        return latest

    # Return simulated location for dev testing
    return VehicleLocationOut(
        id=0,
        vehicle_id=vehicle.id,
        latitude=28.5921,
        longitude=77.0460,
        speed=28.0,
        heading=90.0,
        timestamp=datetime.utcnow(),
        is_simulated=True
    )


@router.get("/vehicles/{vehicle_id}/locations", response_model=List[VehicleLocationOut])
def get_vehicle_location_history(
    vehicle_id: int,
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    school_id = _get_school_id(current_user)
    locs = db.query(VehicleLocation).filter(
        VehicleLocation.vehicle_id == vehicle_id,
        VehicleLocation.school_id == school_id
    ).order_by(desc(VehicleLocation.timestamp)).limit(limit).all()
    return locs
