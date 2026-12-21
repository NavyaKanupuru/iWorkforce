
from sqlalchemy import Column, Integer, String, DateTime, text
from database import Base


class Team(Base):
    __tablename__ = "teams"

    team_id = Column(Integer, primary_key=True, index=True)

    team_name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    description = Column(String(255))

    created_at = Column(
        DateTime,
        server_default=text("CURRENT_TIMESTAMP")
    )
