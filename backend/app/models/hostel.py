from sqlalchemy import Column, Integer, String, Text, Float, Boolean, Date, DateTime, ForeignKey, Time
from sqlalchemy.orm import relationship
from datetime import datetime, date
from app.core.database import Base
from app.models.base import TimestampMixin


class Hostel(Base, TimestampMixin):
    __tablename__ = "hostels"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    type = Column(String(30), default="Boys", nullable=False)  # Boys, Girls, Co-ed
    building_name = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    warden_name = Column(String(100), nullable=True)
    warden_phone = Column(String(20), nullable=True)
    warden_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    total_rooms = Column(Integer, default=0, nullable=False)
    status = Column(String(20), default="Active", nullable=False)  # Active, Inactive, Maintenance

    # Relationships
    warden = relationship("User", foreign_keys=[warden_id])
    rooms = relationship("HostelRoom", back_populates="hostel", cascade="all, delete-orphan")
    allocations = relationship("HostelAllocation", back_populates="hostel")


class HostelRoom(Base, TimestampMixin):
    __tablename__ = "hostel_rooms"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    hostel_id = Column(Integer, ForeignKey("hostels.id", ondelete="CASCADE"), nullable=False, index=True)
    room_number = Column(String(50), nullable=False, index=True)
    floor = Column(Integer, default=1, nullable=False)
    room_type = Column(String(50), default="Double", nullable=False)  # Single, Double, Triple, Four-bed, Dormitory
    capacity = Column(Integer, default=2, nullable=False)
    available_beds = Column(Integer, default=2, nullable=False)
    facilities = Column(Text, nullable=True)  # AC, Attached Bath, Wi-Fi, Balcony
    rent_per_term = Column(Float, default=0.0, nullable=False)
    status = Column(String(20), default="Available", nullable=False)  # Available, Full, Maintenance, Inactive

    # Relationships
    hostel = relationship("Hostel", back_populates="rooms")
    beds = relationship("HostelBed", back_populates="room", cascade="all, delete-orphan")
    allocations = relationship("HostelAllocation", back_populates="room")


class HostelBed(Base, TimestampMixin):
    __tablename__ = "hostel_beds"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    room_id = Column(Integer, ForeignKey("hostel_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    bed_number = Column(String(30), nullable=False)  # e.g., "Bed A", "Bed B", "101-1"
    is_occupied = Column(Boolean, default=False, nullable=False)
    status = Column(String(20), default="Available", nullable=False)  # Available, Occupied, Maintenance

    # Relationships
    room = relationship("HostelRoom", back_populates="beds")
    allocations = relationship("HostelAllocation", back_populates="bed")


class HostelAllocation(Base, TimestampMixin):
    __tablename__ = "hostel_allocations"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    hostel_id = Column(Integer, ForeignKey("hostels.id", ondelete="CASCADE"), nullable=False, index=True)
    room_id = Column(Integer, ForeignKey("hostel_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    bed_id = Column(Integer, ForeignKey("hostel_beds.id", ondelete="SET NULL"), nullable=True, index=True)
    
    application_date = Column(Date, default=date.today, nullable=False)
    approval_status = Column(String(20), default="Approved", nullable=False)  # Pending, Approved, Rejected
    check_in_date = Column(Date, default=date.today, nullable=False)
    expected_checkout_date = Column(Date, nullable=True)
    actual_checkout_date = Column(Date, nullable=True)
    status = Column(String(20), default="Active", nullable=False)  # Active, Checked Out, Cancelled
    
    emergency_contact = Column(String(100), nullable=True)
    medical_dietary_notes = Column(Text, nullable=True)
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    student = relationship("Student")
    hostel = relationship("Hostel", back_populates="allocations")
    room = relationship("HostelRoom", back_populates="allocations")
    bed = relationship("HostelBed", back_populates="allocations")
    approved_by = relationship("User", foreign_keys=[approved_by_id])


class HostelAttendance(Base, TimestampMixin):
    __tablename__ = "hostel_attendance"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    hostel_id = Column(Integer, ForeignKey("hostels.id", ondelete="CASCADE"), nullable=False, index=True)
    room_id = Column(Integer, ForeignKey("hostel_rooms.id", ondelete="SET NULL"), nullable=True)
    date = Column(Date, default=date.today, nullable=False, index=True)
    status = Column(String(20), default="Present", nullable=False)  # Present, Absent, On Leave, Late
    recorded_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    remarks = Column(Text, nullable=True)

    # Relationships
    student = relationship("Student")
    hostel = relationship("Hostel")
    room = relationship("HostelRoom")
    recorded_by = relationship("User")


class HostelOuting(Base, TimestampMixin):
    __tablename__ = "hostel_outings"

    id = Column(Integer, primary_key=True, index=True)
    school_id = Column(Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    hostel_id = Column(Integer, ForeignKey("hostels.id", ondelete="CASCADE"), nullable=False, index=True)
    
    outing_type = Column(String(30), default="Day Outing", nullable=False)  # Day Outing, Night Outing, Vacation, Emergency
    reason = Column(Text, nullable=False)
    departure_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    expected_return_date = Column(DateTime, nullable=False)
    actual_return_date = Column(DateTime, nullable=True)
    
    parent_approved = Column(Boolean, default=True, nullable=False)
    warden_approved = Column(Boolean, default=True, nullable=False)
    status = Column(String(30), default="Warden Approved", nullable=False)  # Requested, Parent Approved, Warden Approved, Rejected, Completed, Overdue
    late_return_minutes = Column(Integer, default=0, nullable=False)
    emergency_contact = Column(String(100), nullable=True)
    remarks = Column(Text, nullable=True)

    # Relationships
    student = relationship("Student")
    hostel = relationship("Hostel")

