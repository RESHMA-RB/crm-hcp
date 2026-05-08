from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base


class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    specialty = Column(String(255))
    affiliation = Column(String(255))
    email = Column(String(255))
    phone = Column(String(50))
    preferred_channel = Column(String(50), default="email")  # email, phone, in-person
    engagement_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    interactions = relationship("Interaction", back_populates="hcp")
    follow_ups = relationship("FollowUp", back_populates="hcp")


class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    rep_name = Column(String(255), nullable=False)
    interaction_type = Column(String(50))  # in-person, phone, virtual, email
    date = Column(DateTime, default=datetime.utcnow)
    duration_minutes = Column(Integer)
    products_discussed = Column(JSON, default=list)  # list of product names
    raw_notes = Column(Text)
    ai_summary = Column(Text)
    sentiment = Column(String(50))  # positive, neutral, negative
    follow_up_required = Column(String(10), default="no")  # yes, no
    previous_version = Column(JSON, nullable=True)  # audit trail
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    hcp = relationship("HCP", back_populates="interactions")


class FollowUp(Base):
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    interaction_id = Column(Integer, ForeignKey("interactions.id"), nullable=True)
    due_date = Column(DateTime, nullable=False)
    task_description = Column(Text)
    status = Column(String(50), default="pending")  # pending, done, overdue
    created_at = Column(DateTime, default=datetime.utcnow)

    hcp = relationship("HCP", back_populates="follow_ups")
