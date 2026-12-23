
from sqlalchemy import (
    Column, Integer, String, Date, DateTime,
    Enum, ForeignKey, Text, Boolean, text
)
from database import Base


class WFHRequest(Base):
    __tablename__ = "wfh_requests"

    wfh_request_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    employee_id = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    reason = Column(Text)

    # Overall request status
    status = Column(
        Enum(
            "pending",
            "approved",
            "rejected",
            "cancelled",
            "expired"
        ),
        server_default=text("'pending'"),
        nullable=False
    )

    applied_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=False
    )

    # --------------------------------------------------
    # MANAGER APPROVAL
    # --------------------------------------------------

    manager_approval_required = Column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    manager_status = Column(
        Enum("approved", "rejected"),
        nullable=True
    )

    manager_reviewed_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=True
    )

    manager_reviewed_at = Column(DateTime, nullable=True)

    manager_comments = Column(String(1000), nullable=True)

    # --------------------------------------------------
    # HR APPROVAL
    # --------------------------------------------------

    hr_status = Column(
        Enum("approved", "rejected"),
        nullable=True
    )

    hr_reviewed_by = Column(
        Integer,
        ForeignKey("employees.employee_id"),
        nullable=True
    )

    hr_reviewed_at = Column(DateTime, nullable=True)

    hr_comments = Column(String(1000), nullable=True)

    # --------------------------------------------------
    # EXISTING FIELDS (BACKWARD COMPATIBILITY)
    # --------------------------------------------------

    reviewed_by = Column(
        Integer,
        ForeignKey("employees.employee_id")
    )

    reviewed_at = Column(DateTime)

    comments = Column(String(1000))

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )

    # --------------------------------------------------
    # APPROVAL STAGE
    # --------------------------------------------------

    @property
    def approval_stage(self):

        if self.status in (
            "approved",
            "rejected",
            "cancelled",
            "expired"
        ):
            return "completed"

        if (
            self.manager_approval_required
            and self.manager_status is None
        ):
            return "pending_manager"

        return "pending_hr"
