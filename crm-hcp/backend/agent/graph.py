"""
LangGraph ReAct agent graph for HCP CRM.
Uses a ReAct (Reasoning + Acting) pattern with all 5 tools.
"""

import os
from typing import Annotated, TypedDict, List

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode, tools_condition

from agent.tools import ALL_TOOLS

# ── System prompt ─────────────────────────────────────────────────────────────
SYSTEM_PROMPT = """You are an AI assistant for pharmaceutical field representatives using a CRM system.
You help reps log interactions with Healthcare Professionals (HCPs), retrieve profiles,
schedule follow-ups, and analyze engagement.

You have access to these tools:
- log_interaction: Log a new HCP interaction with AI summarization
- edit_interaction: Edit an existing interaction (with audit trail)
- get_hcp_profile: Get an HCP's full profile and interaction history
- schedule_follow_up: Schedule a follow-up task with natural language dates
- analyze_engagement: Get AI-powered engagement analysis for an HCP

Always be concise, professional, and focused on helping the rep manage their HCP relationships effectively.
When logging interactions, extract as much structured information as possible from natural language.
"""


class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], lambda x, y: x + y]


def build_agent():
    """Build and return the compiled LangGraph agent."""
    llm = ChatGroq(
        model="gemma2-9b-it",
        api_key=os.getenv("GROQ_API_KEY"),
    )
    llm_with_tools = llm.bind_tools(ALL_TOOLS)

    def call_model(state: AgentState):
        messages = state["messages"]
        # Prepend system message if not present
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=SYSTEM_PROMPT)] + messages
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    tool_node = ToolNode(ALL_TOOLS)

    graph = StateGraph(AgentState)
    graph.add_node("agent", call_model)
    graph.add_node("tools", tool_node)
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", tools_condition)
    graph.add_edge("tools", "agent")

    return graph.compile()


# Singleton agent instance
_agent = None


def get_agent():
    global _agent
    if _agent is None:
        _agent = build_agent()
    return _agent
