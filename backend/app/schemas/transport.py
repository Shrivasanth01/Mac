from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


# Driver Schemas
class DriverBase(BaseModel):
    name: str
    phone: str
    address: Optional[str] = None
    license_number: str
    license_expiry_date: date
    emergency_contact: Optional[str] = None
    status: str = "Active"


class DriverCreate(DriverBase):
    pass


class DriverUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    license_number: Optional[str] = None
    license_expiry_date: Optional[date] = None
    emergency_contact: Optional[str] = None
    status: Optional[str] = None


class DriverOut(DriverBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    created_at: datetime


# Attendant Schemas
class AttendantBase(BaseModel):
    name: str
    phone: str
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    status: str = "Active"


class AttendantCreate(AttendantBase):
    pass


class AttendantUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    status: Optional[str] = None


class AttendantOut(AttendantBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    created_at: datetime


# Vehicle Schemas
class VehicleBase(BaseModel):
    registration_number: str
    vehicle_type: str = "Bus"
    make_model: str
    seating_capacity: int = 30
    photo_url: Optional[str] = None
    insurance_expiry_date: Optional[date] = None
    fitness_expiry_date: Optional[date] = None
    pollution_expiry_date: Optional[date] = None
    permit_expiry_date: Optional[date] = None
    status: str = "Active"
    driver_id: Optional[int] = None
    attendant_id: Optional[int] = None
    route_id: Optional[int] = None


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    registration_number: Optional[str] = None
    vehicle_type: Optional[str] = None
    make_model: Optional[str] = None
    seating_capacity: Optional[int] = None
    photo_url: Optional[str] = None
    insurance_expiry_date: Optional[date] = None
    fitness_expiry_date: Optional[date] = None
    pollution_expiry_date: Optional[date] = None
    permit_expiry_date: Optional[date] = None
    status: Optional[str] = None
    driver_id: Optional[int] = None
    attendant_id: Optional[int] = None
    route_id: Optional[int] = None


class VehicleOut(VehicleBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    attendant_name: Optional[str] = None
    route_name: Optional[str] = None
    allocated_count: Optional[int] = 0
    available_seats: Optional[int] = 30
    created_at: datetime


# Transport Stop Schemas
class TransportStopBase(BaseModel):
    stop_name: str
    address: Optional[str] = None
    pickup_time: Optional[str] = None
    drop_time: Optional[str] = None
    stop_order: int = 1
    fare: float = 0.0


class TransportStopCreate(TransportStopBase):
    pass


class TransportStopOut(TransportStopBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    route_id: int
    created_at: datetime


# Transport Route Schemas
class TransportRouteBase(BaseModel):
    route_name: str
    route_code: str
    start_point: str
    destination: str
    distance_km: float = 0.0
    status: str = "Active"
    vehicle_id: Optional[int] = None
    driver_id: Optional[int] = None
    attendant_id: Optional[int] = None


class TransportRouteCreate(TransportRouteBase):
    stops: Optional[List[TransportStopCreate]] = None


class TransportRouteUpdate(BaseModel):
    route_name: Optional[str] = None
    route_code: Optional[str] = None
    start_point: Optional[str] = None
    destination: Optional[str] = None
    distance_km: Optional[float] = None
    status: Optional[str] = None
    vehicle_id: Optional[int] = None
    driver_id: Optional[int] = None
    attendant_id: Optional[int] = None


class TransportRouteOut(TransportRouteBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    vehicle_registration: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    attendant_name: Optional[str] = None
    allocated_count: Optional[int] = 0
    stops: List[TransportStopOut] = []
    created_at: datetime


# Student Transport Allocation Schemas
class StudentTransportAllocationBase(BaseModel):
    student_id: int
    route_id: int
    pickup_stop_id: Optional[int] = None
    drop_stop_id: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    fee_amount: float = 0.0
    status: str = "Active"


class StudentTransportAllocationCreate(StudentTransportAllocationBase):
    pass


class StudentTransportAllocationUpdate(BaseModel):
    pickup_stop_id: Optional[int] = None
    drop_stop_id: Optional[int] = None
    end_date: Optional[date] = None
    fee_amount: Optional[float] = None
    status: Optional[str] = None


class StudentTransportAllocationOut(StudentTransportAllocationBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_name: Optional[str] = None
    student_admission_number: Optional[str] = None
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    route_name: Optional[str] = None
    route_code: Optional[str] = None
    pickup_stop_name: Optional[str] = None
    drop_stop_name: Optional[str] = None
    vehicle_registration: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    created_at: datetime


# Transport Attendance Schemas
class TransportAttendanceCreate(BaseModel):
    student_id: int
    route_id: int
    vehicle_id: Optional[int] = None
    date: date
    pickup_status: str = "Boarded"  # Boarded, Not Boarded, Absent, Picked up, Dropped off, Authorized Exception
    drop_status: Optional[str] = "Dropped off"
    remarks: Optional[str] = None


class BulkTransportAttendanceCreate(BaseModel):
    route_id: int
    vehicle_id: Optional[int] = None
    date: date
    trip_type: str = "Pickup"  # Pickup, Drop
    records: List[dict]  # [{"student_id": 1, "status": "Boarded", "remarks": "..."}]


class TransportAttendanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    student_id: int
    student_name: Optional[str] = None
    route_id: int
    route_name: Optional[str] = None
    vehicle_id: Optional[int] = None
    date: date
    pickup_status: str
    drop_status: Optional[str] = None
    remarks: Optional[str] = None
    recorded_by_id: Optional[int] = None
    created_at: datetime


# Live Tracking / Location Schemas
class VehicleLocationCreate(BaseModel):
    vehicle_id: int
    route_id: Optional[int] = None
    latitude: float
    longitude: float
    speed: float = 0.0
    heading: float = 0.0
    is_simulated: bool = True


class VehicleLocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    school_id: int
    vehicle_id: int
    vehicle_registration: Optional[str] = None
    route_id: Optional[int] = None
    route_name: Optional[str] = None
    latitude: float
    longitude: float
    speed: float
    heading: float
    timestamp: datetime
    is_simulated: bool


# Dashboard Summary Schema
class TransportDashboardOut(BaseModel):
    total_vehicles: int
    active_vehicles: int
    in_maintenance: int
    total_routes: int
    total_drivers: int
    total_attendants: int
    total_allocated_students: int
    total_capacity: int
    occupancy_rate: float
    today_attendance_present: int
    today_attendance_absent: int

