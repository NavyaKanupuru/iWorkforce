
from sqlalchemy import Column, Integer, String, Boolean, DateTime, text

from database import Base


class LeaveType(Base):
    __tablename__ = "leave_types"

    leave_type_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    leave_name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    description = Column(String(255))

    # Number of leave days allocated by HR
    default_days = Column(
        Integer,
        nullable=False,
        server_default=text("0")
    )

    # Whether a medical certificate is required
    requires_certificate = Column(
        Boolean,
        nullable=False,
        server_default=text("0")
    )

    # Certificate required after this many consecutive leave days
    certificate_after_days = Column(
        Integer,
        nullable=True
    )

    is_active = Column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )
