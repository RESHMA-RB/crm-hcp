from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from db.database import get_db
from db import models
from models.schemas import (
    InteractionCreate, InteractionUpdate, InteractionResponse,
    HCPCreate, HCPResponse
)

router = APIRouter(prefix="/api", tags=["interactions"])


# ── HCP endpoints ─────────────────────────────────────────────────────────────

@router.get("/hcps", response_model=List[HCPResponse])
def list_hcps(db: Session = Depends(get_db)):
    return db.query(models.HCP).all()


@router.post("/hcps", response_model=HCPResponse)
def create_hcp(hcp: HCPCreate, db: Session = Depends(get_db)):
    db_hcp = models.HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp


@router.get("/hcps/{hcp_id}", response_model=HCPResponse)
def get_hcp(hcp_id: int, db: Session = Depends(get_db)):
    hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp


# ── Interaction endpoints ─────────────────────────────────────────────────────

@router.get("/interactions", response_model=List[InteractionResponse])
def list_interactions(hcp_id: int = None, db: Session = Depends(get_db)):
    q = db.query(models.Interaction)
    if hcp_id:
        q = q.filter(models.Interaction.hcp_id == hcp_id)
    return q.order_by(models.Interaction.date.desc()).all()


@router.get("/interactions/{interaction_id}", response_model=InteractionResponse)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    i = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not i:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return i


@router.post("/interactions", response_model=InteractionResponse)
def create_interaction_direct(data: InteractionCreate, db: Session = Depends(get_db)):
    """Direct form submission (bypasses AI agent)."""
    hcp = db.query(models.HCP).filter(models.HCP.id == data.hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")

    interaction = models.Interaction(
        hcp_id=data.hcp_id,
        rep_name=data.rep_name,
        interaction_type=data.interaction_type,
        date=data.date or datetime.utcnow(),
        duration_minutes=data.duration_minutes,
        products_discussed=data.products_discussed or [],
        raw_notes=data.raw_notes,
        ai_summary=None,
        sentiment="neutral",
        follow_up_required=data.follow_up_required,
    )
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    return interaction


@router.patch("/interactions/{interaction_id}", response_model=InteractionResponse)
def update_interaction(interaction_id: int, data: InteractionUpdate, db: Session = Depends(get_db)):
    interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(interaction, field, value)

    db.commit()
    db.refresh(interaction)
    return interaction


@router.delete("/interactions/{interaction_id}")
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    interaction = db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    db.delete(interaction)
    db.commit()
    return {"status": "deleted"}
