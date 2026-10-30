from sqlalchemy import Column, Integer, String, Text, Float, Boolean, Date, DateTime, ForeignKey, Time
from sqlalchemy.orm import relationship
from datetime import datetime, date, time
from app.core.database import Base
from app.models.base import TimestampMixin


class Driver(Base, TimestampMixin):
    __tablename__ = "drivers"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=False)
    address = Column(Text, nullable=True)
    license_number = Column(String(50), nullable=False, index=True)
    license_expiry_date = Column(Date, nullable=False)
    emergency_contact = Column(String(100), nullable=True)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive, On Leave

    # Relationships
    vehicles = relationship("Vehicle", back_populates="driver")
    routes = relationship("TransportRoute", back_populates="driver")


class Attendant(Base, TimestampMixin):
    __tablename__ = "attendants"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=False)
    address = Column(Text, nullable=True)
    emergency_contact = Column(String(100), nullable=True)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive, On Leave

    # Relationships
    vehicles = relationship("Vehicle", back_populates="attendant")
    routes = relationship("TransportRoute", back_populates="attendant")


class Vehicle(Base, TimestampMixin):
    __tablename__ = "vehicles"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    registration_number = Column(String(50), nullable=False, index=True)
    vehicle_type = Column(String(50), default="Bus", nullable=False)  # Bus, Van, Mini-bus, Car
    make_model = Column(String(100), nullable=False)
    seating_capacity = Column(Integer, default=30, nullable=False)
    photo_url = Column(String(500), nullable=True)
    insurance_expiry_date = Column(Date, nullable=True)
    fitness_expiry_date = Column(Date, nullable=True)
    pollution_expiry_date = Column(Date, nullable=True)
    permit_expiry_date = Column(Date, nullable=True)
    status = Column(String(20), default="Active", nullable=False)  # Active, Maintenance, Inactive
    
    driver_id = Column(Integer, ForeignKey("drivers.id", ondelete="SET NULL"), nullable=True)
    attendant_id = Column(Integer, ForeignKey("attendants.id", ondelete="SET NULL"), nullable=True)
    route_id = Column(Integer, ForeignKey("transport_routes.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    driver = relationship("Driver", back_populates="vehicles", foreign_keys=[driver_id])
    attendant = relationship("Attendant", back_populates="vehicles", foreign_keys=[attendant_id])
    route = relationship("TransportRoute", back_populates="assigned_vehicles", foreign_keys=[route_id])
    locations = relationship("VehicleLocation", back_populates="vehicle", cascade="all, delete-orphan")


class TransportRoute(Base, TimestampMixin):
    __tablename__ = "transport_routes"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    route_name = Column(String(100), nullable=False)
    route_code = Column(String(50), nullable=False, index=True)
    start_point = Column(String(150), nullable=False)
    destination = Column(String(150), nullable=False)
    distance_km = Column(Float, default=0.0, nullable=False)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive

    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True)
    driver_id = Column(Integer, ForeignKey("drivers.id", ondelete="SET NULL"), nullable=True)
    attendant_id = Column(Integer, ForeignKey("attendants.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    assigned_vehicles = relationship("Vehicle", back_populates="route", foreign_keys=[Vehicle.route_id])
    vehicle = relationship("Vehicle", foreign_keys=[vehicle_id])
    driver = relationship("Driver", back_populates="routes", foreign_keys=[driver_id])
    attendant = relationship("Attendant", back_populates="routes", foreign_keys=[attendant_id])
    stops = relationship("TransportStop", back_populates="route", cascade="all, delete-orphan", order_by="TransportStop.stop_order")
    allocations = relationship("StudentTransportAllocation", back_populates="route")


class TransportStop(Base, TimestampMixin):
    __tablename__ = "transport_stops"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    route_id = Column(Integer, ForeignKey("transport_routes.id", ondelete="CASCADE"), nullable=False, index=True)
    stop_name = Column(String(100), nullable=False)
    address = Column(Text, nullable=True)
    pickup_time = Column(String(20), nullable=True)  # e.g. "07:15 AM"
    drop_time = Column(String(20), nullable=True)    # e.g. "03:45 PM"
    stop_order = Column(Integer, default=1, nullable=False)
    fare = Column(Float, default=0.0, nullable=False)

    # Relationships
    route = relationship("TransportRoute", back_populates="stops")


class StudentTransportAllocation(Base, TimestampMixin):
    __tablename__ = "student_transport_allocations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    route_id = Column(Integer, ForeignKey("transport_routes.id", ondelete="CASCADE"), nullable=False, index=True)
    pickup_stop_id = Column(Integer, ForeignKey("transport_stops.id", ondelete="SET NULL"), nullable=True)
    drop_stop_id = Column(Integer, ForeignKey("transport_stops.id", ondelete="SET NULL"), nullable=True)
    start_date = Column(Date, default=date.today, nullable=False)
    end_date = Column(Date, nullable=True)
    fee_amount = Column(Float, default=0.0, nullable=False)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive, Cancelled

    # Relationships
    student = relationship("Student")
    route = relationship("TransportRoute", back_populates="allocations")
    pickup_stop = relationship("TransportStop", foreign_keys=[pickup_stop_id])
    drop_stop = relationship("TransportStop", foreign_keys=[drop_stop_id])


class TransportAttendance(Base, TimestampMixin):
    __tablename__ = "transport_attendance"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    route_id = Column(Integer, ForeignKey("transport_routes.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True)
    date = Column(Date, default=date.today, nullable=False, index=True)
    pickup_status = Column(String(30), default="Boarded", nullable=False)  # Boarded, Not Boarded, Absent, Picked up, Dropped off, Authorized Exception
    drop_status = Column(String(30), default="Dropped off", nullable=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    remarks = Column(Text, nullable=True)

    # Relationships
    student = relationship("Student")
    route = relationship("TransportRoute")
    vehicle = relationship("Vehicle")
    recorded_by = relationship("User")


class VehicleLocation(Base, TimestampMixin):
    __tablename__ = "vehicle_locations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True)
    route_id = Column(Integer, ForeignKey("transport_routes.id", ondelete="SET NULL"), nullable=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    speed = Column(Float, default=0.0, nullable=False)
    heading = Column(Float, default=0.0, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    is_simulated = Column(Boolean, default=True, nullable=False)

    # Relationships
    vehicle = relationship("Vehicle", back_populates="locations")
    route = relationship("TransportRoute")

