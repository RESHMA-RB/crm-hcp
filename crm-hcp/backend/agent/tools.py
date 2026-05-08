"""
LangGraph Tools for the HCP CRM Agent.
Tools:
  1. log_interaction      – Capture & AI-summarize an HCP interaction
  2. edit_interaction     – Modify a logged interaction (with audit trail)
  3. get_hcp_profile      – Fetch HCP profile + interaction history
  4. schedule_follow_up   – Create a follow-up task with NL date parsing
  5. analyze_engagement   – LLM-powered engagement trend analysis
"""

import json
import os
from datetime import datetime, timedelta
from typing import Optional

from langchain_core.tools import tool
from langchain_groq import ChatGroq
from sqlalchemy.orm import Session

from db.database import SessionLocal
from db import models

# ── LLM clients ──────────────────────────────────────────────────────────────
_fast_llm = ChatGroq(model="gemma2-9b-it", api_key=os.getenv("GROQ_API_KEY"))
_smart_llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=os.getenv("GROQ_API_KEY"))


def _get_db() -> Session:
    return SessionLocal()


# ─────────────────────────────────────────────────────────────────────────────
# Tool 1: Log Interaction
# ─────────────────────────────────────────────────────────────────────────────
@tool
def log_interaction(
    hcp_id: int,
    rep_name: str,
    interaction_type: str,
    raw_notes: str,
    products_discussed: Optional[str] = "",
    duration_minutes: Optional[int] = None,
    follow_up_required: Optional[str] = "no",
) -> str:
    """
    Log a new interaction with an HCP. Uses the LLM to summarize raw notes,
    extract entities (products, sentiment, action items), and persist to DB.

    Args:
        hcp_id: ID of the HCP
        rep_name: Name of the field representative
        interaction_type: One of: in-person, phone, virtual, email
        raw_notes: Free-form notes from the rep
        products_discussed: Comma-separated product names (optional)
        duration_minutes: Meeting duration in minutes (optional)
        follow_up_required: 'yes' or 'no'

    Returns:
        JSON string with the saved interaction details.
    """
    db = _get_db()
    try:
        hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"error": f"HCP with id {hcp_id} not found."})

        # AI summarization + entity extraction
        prompt = f"""You are a CRM assistant for a pharmaceutical field rep.
Analyze these interaction notes and respond ONLY with a valid JSON object.

Notes: {raw_notes}
HCP: {hcp.name} ({hcp.specialty})
Products mentioned (if any): {products_discussed}

Return JSON with keys:
- summary: 2-3 sentence professional summary
- sentiment: one of positive/neutral/negative
- extracted_products: list of product names mentioned
- follow_up_actions: list of follow-up action strings

Respond with ONLY the JSON object, no markdown.
"""
        ai_response = _fast_llm.invoke(prompt)
        try:
            ai_data = json.loads(ai_response.content)
        except json.JSONDecodeError:
            ai_data = {
                "summary": raw_notes[:300],
                "sentiment": "neutral",
                "extracted_products": products_discussed.split(",") if products_discussed else [],
                "follow_up_actions": [],
            }

        products = list(set(
            [p.strip() for p in products_discussed.split(",") if p.strip()] +
            ai_data.get("extracted_products", [])
        ))

        interaction = models.Interaction(
            hcp_id=hcp_id,
            rep_name=rep_name,
            interaction_type=interaction_type,
            date=datetime.utcnow(),
            duration_minutes=duration_minutes,
            products_discussed=products,
            raw_notes=raw_notes,
            ai_summary=ai_data.get("summary", ""),
            sentiment=ai_data.get("sentiment", "neutral"),
            follow_up_required=follow_up_required,
        )
        db.add(interaction)

        # Update HCP engagement score
        interaction_count = db.query(models.Interaction).filter(
            models.Interaction.hcp_id == hcp_id
        ).count()
        hcp.engagement_score = min(10.0, round((interaction_count + 1) * 0.5, 1))

        db.commit()
        db.refresh(interaction)

        return json.dumps({
            "status": "success",
            "interaction_id": interaction.id,
            "hcp_name": hcp.name,
            "ai_summary": interaction.ai_summary,
            "sentiment": interaction.sentiment,
            "products_discussed": interaction.products_discussed,
            "follow_up_actions": ai_data.get("follow_up_actions", []),
        })
    finally:
        db.close()


# ─────────────────────────────────────────────────────────────────────────────
# Tool 2: Edit Interaction
# ─────────────────────────────────────────────────────────────────────────────
@tool
def edit_interaction(
    interaction_id: int,
    raw_notes: Optional[str] = None,
    interaction_type: Optional[str] = None,
    products_discussed: Optional[str] = None,
    duration_minutes: Optional[int] = None,
    follow_up_required: Optional[str] = None,
) -> str:
    """
    Edit an existing logged interaction. Stores previous version as audit trail.
    If raw_notes are updated, re-runs LLM summarization.

    Args:
        interaction_id: ID of the interaction to edit
        raw_notes: Updated notes (triggers re-summarization if provided)
        interaction_type: Updated interaction type
        products_discussed: Updated comma-separated product list
        duration_minutes: Updated duration
        follow_up_required: Updated follow-up flag

    Returns:
        JSON string with updated interaction.
    """
    db = _get_db()
    try:
        interaction = db.query(models.Interaction).filter(
            models.Interaction.id == interaction_id
        ).first()
        if not interaction:
            return json.dumps({"error": f"Interaction {interaction_id} not found."})

        # Save previous version for audit trail
        interaction.previous_version = {
            "raw_notes": interaction.raw_notes,
            "ai_summary": interaction.ai_summary,
            "interaction_type": interaction.interaction_type,
            "products_discussed": interaction.products_discussed,
            "duration_minutes": interaction.duration_minutes,
            "follow_up_required": interaction.follow_up_required,
            "edited_at": datetime.utcnow().isoformat(),
        }

        if raw_notes is not None:
            interaction.raw_notes = raw_notes
            # Re-summarize
            prompt = f"""Summarize these updated CRM interaction notes in 2-3 sentences.
Notes: {raw_notes}
Respond with ONLY a JSON object: {{"summary": "...", "sentiment": "positive|neutral|negative"}}
"""
            ai_response = _fast_llm.invoke(prompt)
            try:
                ai_data = json.loads(ai_response.content)
                interaction.ai_summary = ai_data.get("summary", raw_notes[:300])
                interaction.sentiment = ai_data.get("sentiment", "neutral")
            except Exception:
                interaction.ai_summary = raw_notes[:300]

        if interaction_type is not None:
            interaction.interaction_type = interaction_type
        if products_discussed is not None:
            interaction.products_discussed = [p.strip() for p in products_discussed.split(",")]
        if duration_minutes is not None:
            interaction.duration_minutes = duration_minutes
        if follow_up_required is not None:
            interaction.follow_up_required = follow_up_required

        db.commit()
        db.refresh(interaction)

        return json.dumps({
            "status": "updated",
            "interaction_id": interaction.id,
            "ai_summary": interaction.ai_summary,
            "sentiment": interaction.sentiment,
            "products_discussed": interaction.products_discussed,
            "audit_trail_saved": True,
        })
    finally:
        db.close()


# ─────────────────────────────────────────────────────────────────────────────
# Tool 3: Get HCP Profile
# ─────────────────────────────────────────────────────────────────────────────
@tool
def get_hcp_profile(hcp_id: int) -> str:
    """
    Retrieve the full HCP profile including interaction history, engagement score,
    preferred channel, specialty, and affiliation.

    Args:
        hcp_id: ID of the HCP

    Returns:
        JSON string with HCP profile and interaction history.
    """
    db = _get_db()
    try:
        hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"error": f"HCP {hcp_id} not found."})

        interactions = (
            db.query(models.Interaction)
            .filter(models.Interaction.hcp_id == hcp_id)
            .order_by(models.Interaction.date.desc())
            .limit(10)
            .all()
        )

        return json.dumps({
            "id": hcp.id,
            "name": hcp.name,
            "specialty": hcp.specialty,
            "affiliation": hcp.affiliation,
            "email": hcp.email,
            "phone": hcp.phone,
            "preferred_channel": hcp.preferred_channel,
            "engagement_score": hcp.engagement_score,
            "recent_interactions": [
                {
                    "id": i.id,
                    "date": i.date.isoformat(),
                    "type": i.interaction_type,
                    "summary": i.ai_summary,
                    "sentiment": i.sentiment,
                    "products": i.products_discussed,
                }
                for i in interactions
            ],
        })
    finally:
        db.close()


# ─────────────────────────────────────────────────────────────────────────────
# Tool 4: Schedule Follow-Up
# ─────────────────────────────────────────────────────────────────────────────
@tool
def schedule_follow_up(
    hcp_id: int,
    task_description: str,
    due_date_natural: str,
    interaction_id: Optional[int] = None,
) -> str:
    """
    Schedule a follow-up task for an HCP. Accepts natural language dates
    like 'next Monday', 'in 2 weeks', 'tomorrow'.

    Args:
        hcp_id: ID of the HCP
        task_description: What needs to be done
        due_date_natural: Natural language date string (e.g. 'next Friday', 'in 3 days')
        interaction_id: Optional linked interaction ID

    Returns:
        JSON string with the created follow-up task.
    """
    db = _get_db()
    try:
        hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"error": f"HCP {hcp_id} not found."})

        # Parse natural language date with LLM
        today = datetime.utcnow().strftime("%Y-%m-%d")
        prompt = f"""Today is {today}. Convert this to an ISO date (YYYY-MM-DD): "{due_date_natural}"
Respond with ONLY the date string, nothing else."""
        date_response = _fast_llm.invoke(prompt)
        try:
            parsed_date = datetime.strptime(date_response.content.strip(), "%Y-%m-%d")
        except ValueError:
            parsed_date = datetime.utcnow() + timedelta(days=7)  # fallback: 1 week

        follow_up = models.FollowUp(
            hcp_id=hcp_id,
            interaction_id=interaction_id,
            due_date=parsed_date,
            task_description=task_description,
            status="pending",
        )
        db.add(follow_up)
        db.commit()
        db.refresh(follow_up)

        return json.dumps({
            "status": "scheduled",
            "follow_up_id": follow_up.id,
            "hcp_name": hcp.name,
            "due_date": follow_up.due_date.isoformat(),
            "task_description": follow_up.task_description,
        })
    finally:
        db.close()


# ─────────────────────────────────────────────────────────────────────────────
# Tool 5: Analyze Engagement
# ─────────────────────────────────────────────────────────────────────────────
@tool
def analyze_engagement(hcp_id: int) -> str:
    """
    Run an LLM-powered analysis of an HCP's interaction history.
    Returns engagement trend, recommended next action, top products,
    and suggested talking points for the next visit.

    Args:
        hcp_id: ID of the HCP

    Returns:
        JSON string with engagement analysis.
    """
    db = _get_db()
    try:
        hcp = db.query(models.HCP).filter(models.HCP.id == hcp_id).first()
        if not hcp:
            return json.dumps({"error": f"HCP {hcp_id} not found."})

        interactions = (
            db.query(models.Interaction)
            .filter(models.Interaction.hcp_id == hcp_id)
            .order_by(models.Interaction.date.desc())
            .all()
        )

        if not interactions:
            return json.dumps({
                "hcp_id": hcp_id,
                "hcp_name": hcp.name,
                "trend": "no data",
                "recommended_action": "Schedule first interaction",
                "top_products": [],
                "suggested_talking_points": [],
                "total_interactions": 0,
            })

        history_text = "\n".join([
            f"- [{i.date.strftime('%Y-%m-%d')}] {i.interaction_type}: {i.ai_summary or i.raw_notes} "
            f"(sentiment: {i.sentiment}, products: {', '.join(i.products_discussed or [])})"
            for i in interactions
        ])

        prompt = f"""You are a pharma CRM analytics expert. Analyze this HCP interaction history.

HCP: {hcp.name}, {hcp.specialty} at {hcp.affiliation}
Total interactions: {len(interactions)}

History:
{history_text}

Respond ONLY with a valid JSON object with these keys:
- trend: "improving" | "stable" | "declining"
- recommended_action: string (specific next best action)
- top_products: list of up to 3 product names most discussed
- suggested_talking_points: list of 3 specific talking points for next visit

No markdown, only raw JSON.
"""
        ai_response = _smart_llm.invoke(prompt)
        try:
            analysis = json.loads(ai_response.content)
        except json.JSONDecodeError:
            analysis = {
                "trend": "stable",
                "recommended_action": "Continue regular engagement",
                "top_products": [],
                "suggested_talking_points": ["Review product portfolio", "Discuss patient outcomes", "Address any concerns"],
            }

        return json.dumps({
            "hcp_id": hcp_id,
            "hcp_name": hcp.name,
            "total_interactions": len(interactions),
            **analysis,
        })
    finally:
        db.close()


# Export all tools as a list for LangGraph
ALL_TOOLS = [
    log_interaction,
    edit_interaction,
    get_hcp_profile,
    schedule_follow_up,
    analyze_engagement,
]
