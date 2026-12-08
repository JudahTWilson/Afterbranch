from datetime import datetime, timezone

from sqlalchemy import (
    String, Integer, DateTime, ForeignKey, JSON
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def utc_now():
    return datetime.now(timezone.utc)


class SavedBusiness(Base):
    __tablename__ = "businesses"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    configuration: Mapped[dict] = mapped_column(
        JSON, nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now
    )

    simulations: Mapped[list["SimulationHistory"]] = relationship(
        back_populates="business",
        cascade="all, delete-orphan",
        passive_deletes=True
    )


class SimulationHistory(Base):
    __tablename__ = "simulation_history"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True
    )

    business_id: Mapped[int] = mapped_column(
        ForeignKey("businesses.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    business_snapshot: Mapped[dict] = mapped_column(
        JSON, nullable=False
    )

    simulation_results: Mapped[dict] = mapped_column(
        JSON, nullable=False
    )

    risk_results: Mapped[dict] = mapped_column(
        JSON, nullable=False
    )

    stress_results: Mapped[dict] = mapped_column(
        JSON, nullable=False
    )

    scenario_results: Mapped[list] = mapped_column(
        JSON, nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now
    )

    business: Mapped["SavedBusiness"] = relationship(
        back_populates="simulations"
    )