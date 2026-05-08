# AI-First CRM – HCP Module (Log Interaction Screen)

A full-stack AI-first CRM system for life science field representatives to log interactions with Healthcare Professionals (HCPs). Features a dual-mode interface (structured form + conversational AI chat), powered by a LangGraph agent using Groq LLMs.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Redux Toolkit, Axios |
| Backend | Python 3.11, FastAPI |
| AI Agent | LangGraph, LangChain |
| LLM | Groq (`gemma2-9b-it`, `llama-3.3-70b-versatile`) |
| Database | PostgreSQL (MySQL-compatible schema included) |
| Font | Google Inter |

---

## Project Structure

```
crm-hcp/
├── frontend/               # React + Redux UI
│   ├── src/
│   │   ├── components/     # LogInteractionForm, ChatInterface, HCPCard, etc.
│   │   ├── store/          # Redux slices (interactions, hcp, chat)
│   │   ├── services/       # API service layer
│   │   └── styles/         # Global CSS
│   └── package.json
├── backend/
│   ├── main.py             # FastAPI app entry point
│   ├── agent/
│   │   ├── graph.py        # LangGraph agent graph definition
│   │   └── tools.py        # 5 LangGraph tools
│   ├── routers/
│   │   ├── interactions.py # REST endpoints for interactions
│   │   └── chat.py         # Chat/agent endpoint
│   ├── models/
│   │   └── schemas.py      # Pydantic models
│   ├── db/
│   │   ├── database.py     # DB connection (SQLAlchemy)
│   │   └── models.py       # ORM models
│   └── requirements.txt
└── README.md
```

---

## Setup Instructions

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/crm-hcp.git
cd crm-hcp
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```env
GROQ_API_KEY=your_groq_api_key_here
DATABASE_URL=postgresql://user:password@localhost:5432/crm_hcp
```

Run database migrations:

```bash
# Make sure PostgreSQL is running, then:
python -c "from db.database import Base, engine; from db import models; Base.metadata.create_all(bind=engine)"
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/docs`

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in `frontend/`:

```env
REACT_APP_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm start
```

App available at: `http://localhost:3000`

---

## LangGraph Agent – 5 Tools

The LangGraph agent (`backend/agent/`) orchestrates all HCP interaction workflows:

### Tool 1: `log_interaction`
Captures raw interaction data (notes, meeting type, products discussed). Uses `gemma2-9b-it` to:
- Summarize free-form notes into structured fields
- Extract entities: HCP name, products mentioned, follow-up actions
- Auto-classify interaction sentiment and intent
- Persist the structured record to the DB

### Tool 2: `edit_interaction`
Modifies an existing logged interaction by ID. Supports:
- Partial field updates via natural language ("change the follow-up date to next Friday")
- LLM-assisted re-summarization if notes are updated
- Audit trail (stores previous version)

### Tool 3: `get_hcp_profile`
Retrieves full HCP profile including interaction history, preferred communication channels, specialty, affiliation, and engagement score.

### Tool 4: `schedule_follow_up`
Creates a follow-up task/reminder linked to an HCP and interaction. LLM interprets natural language dates ("in 2 weeks", "next Monday") and writes structured reminders.

### Tool 5: `analyze_engagement`
Runs an LLM-powered analysis of an HCP's interaction history to produce:
- Engagement trend (improving / declining / stable)
- Recommended next best action
- Products with highest discussion frequency
- Suggested talking points for next visit

---

## Key Design Decisions

- **Dual-mode logging**: Field reps can fill a structured form (fast, offline-friendly) or use the chat interface for hands-free, voice-to-text style logging.
- **LangGraph for stateful agent flows**: The agent maintains conversation state across multi-turn chat, enabling context-aware follow-ups.
- **Groq for low latency**: `gemma2-9b-it` is used for entity extraction and summarization; `llama-3.3-70b-versatile` for complex reasoning (engagement analysis).
- **Redux for UI state**: Interaction draft, chat history, and HCP selection are all managed in Redux slices for predictable state flow.

---

## Demo Walkthrough (Video)

1. Landing on the Log Interaction screen — selecting an HCP
2. Logging via structured form → submit → see AI summary
3. Logging via chat ("I just met Dr. Mehta, discussed Keytruda, she asked about dosing")
4. Editing an existing interaction via chat
5. Running engagement analysis on an HCP
6. Scheduling a follow-up from within the chat

---

## Notes

- All code generated using AI tools (Gemini 2.5 Pro / Claude) per assignment requirements
- Zero human-written code policy followed
