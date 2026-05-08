from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime


class HCPBase(BaseModel):
    name: str
    specialty: Optional[str] = None
    affiliation: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    preferred_channel: Optional[str] = "email"


class HCPCreate(HCPBase):
    pass


class HCPResponse(HCPBase):
    id: int
    engagement_score: float
    created_at: datetime

    class Config:
        from_attributes = True


class InteractionCreate(BaseModel):
    hcp_id: int
    rep_name: str
    interaction_type: str  # in-person, phone, virtual, email
    date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    products_discussed: Optional[List[str]] = []
    raw_notes: Optional[str] = None
    follow_up_required: Optional[str] = "no"


class InteractionUpdate(BaseModel):
    interaction_type: Optional[str] = None
    date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    products_discussed: Optional[List[str]] = None
    raw_notes: Optional[str] = None
    follow_up_required: Optional[str] = None


class InteractionResponse(BaseModel):
    id: int
    hcp_id: int
    rep_name: str
    interaction_type: str
    date: datetime
    duration_minutes: Optional[int]
    products_discussed: List[str]
    raw_notes: Optional[str]
    ai_summary: Optional[str]
    sentiment: Optional[str]
    follow_up_required: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class FollowUpCreate(BaseModel):
    hcp_id: int
    interaction_id: Optional[int] = None
    due_date: datetime
    task_description: str


class FollowUpResponse(FollowUpCreate):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class ChatMessage(BaseModel):
    role: str  # user | assistant
    content: str


class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    hcp_id: Optional[int] = None
    rep_name: Optional[str] = "Field Rep"


class ChatResponse(BaseModel):
    reply: str
    tool_used: Optional[str] = None
    data: Optional[Any] = None


class EngagementAnalysis(BaseModel):
    hcp_id: int
    hcp_name: str
    trend: str
    recommended_action: str
    top_products: List[str]
    suggested_talking_points: List[str]
    total_interactions: int
