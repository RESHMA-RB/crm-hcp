from fastapi import APIRouter
from langchain_core.messages import HumanMessage, AIMessage

from agent.graph import get_agent
from models.schemas import ChatRequest, ChatResponse

router = APIRouter(prefix="/api", tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Multi-turn chat endpoint that routes messages through the LangGraph agent.
    The agent decides which tools to invoke based on the conversation context.
    """
    agent = get_agent()

    # Convert request messages to LangChain format
    lc_messages = []
    for msg in request.messages:
        if msg.role == "user":
            # Inject context into the last user message
            content = msg.content
            if request.hcp_id and msg == request.messages[-1]:
                content = f"[Context: hcp_id={request.hcp_id}, rep_name={request.rep_name}]\n{content}"
            lc_messages.append(HumanMessage(content=content))
        elif msg.role == "assistant":
            lc_messages.append(AIMessage(content=msg.content))

    result = agent.invoke({"messages": lc_messages})
    final_message = result["messages"][-1]

    # Check if any tools were called
    tool_used = None
    tool_data = None
    for msg in result["messages"]:
        if hasattr(msg, "tool_calls") and msg.tool_calls:
            tool_used = msg.tool_calls[0].get("name") if isinstance(msg.tool_calls[0], dict) else msg.tool_calls[0].name
        if hasattr(msg, "name") and msg.name:  # ToolMessage
            tool_used = tool_used or msg.name
            try:
                import json
                tool_data = json.loads(msg.content)
            except Exception:
                tool_data = {"raw": msg.content}

    return ChatResponse(
        reply=final_message.content,
        tool_used=tool_used,
        data=tool_data,
    )
