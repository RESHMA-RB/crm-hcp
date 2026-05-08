import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { sendChatMessage, addUserMessage, clearChat } from '../store/chatSlice';
import { fetchInteractions } from '../store/interactionsSlice';

const QUICK_PROMPTS = [
  'Log my last interaction with this HCP',
  'Show me their engagement analysis',
  'Schedule a follow-up for next week',
  'Get their full profile',
];

const TOOL_LABELS = {
  log_interaction: { label: 'Logged Interaction', color: 'var(--success)' },
  edit_interaction: { label: 'Edited Interaction', color: 'var(--warning)' },
  get_hcp_profile: { label: 'Fetched Profile', color: 'var(--accent)' },
  schedule_follow_up: { label: 'Follow-up Scheduled', color: '#a78bfa' },
  analyze_engagement: { label: 'Engagement Analysis', color: '#f472b6' },
};

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, padding: '4px 0' }}>
      {[0,1,2].map(i => (
        <div key={i} style={{
          width: 6, height: 6, borderRadius: '50%',
          background: 'var(--text-muted)',
          animation: `bounce 1.2s ${i * 0.2}s infinite`,
        }} />
      ))}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}

export default function ChatInterface() {
  const dispatch = useDispatch();
  const { messages, loading, lastToolUsed } = useSelector((s) => s.chat);
  const selectedHCP = useSelector((s) => s.hcp.selected);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    dispatch(addUserMessage(text));
    const allMessages = [...messages, { role: 'user', content: text }];
    await dispatch(sendChatMessage({
      messages: allMessages,
      hcpId: selectedHCP?.id,
      repName: 'Field Rep',
    }));
    dispatch(fetchInteractions(selectedHCP?.id));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 0 16px 0', borderBottom: '1px solid var(--border)', marginBottom: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: 'var(--success)',
            boxShadow: '0 0 6px var(--success)',
          }} />
          <span style={{ fontWeight: 600, fontSize: 13 }}>AI Agent</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>gemma2-9b-it · LangGraph</span>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => dispatch(clearChat())}
            style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: 11 }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🤖</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
              {selectedHCP
                ? `Ask me anything about ${selectedHCP.name}, or log an interaction in natural language.`
                : 'Select an HCP from the sidebar, then start chatting.'
              }
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {QUICK_PROMPTS.map(p => (
                <button
                  key={p}
                  onClick={() => { setInput(p); textareaRef.current?.focus(); }}
                  style={{
                    padding: '6px 14px',
                    background: 'var(--surface2)',
                    border: '1px solid var(--border)',
                    borderRadius: 99,
                    color: 'var(--text-muted)',
                    fontSize: 12,
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              maxWidth: '80%',
              padding: '10px 14px',
              borderRadius: msg.role === 'user'
                ? '14px 14px 4px 14px'
                : '14px 14px 14px 4px',
              background: msg.role === 'user' ? 'var(--accent)' : 'var(--surface2)',
              border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
              fontSize: 13,
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              color: 'var(--text)',
            }}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              padding: '10px 14px',
              background: 'var(--surface2)',
              border: '1px solid var(--border)',
              borderRadius: '14px 14px 14px 4px',
            }}>
              <TypingDots />
            </div>
          </div>
        )}

        {lastToolUsed && messages.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{
              padding: '3px 10px',
              borderRadius: 99,
              fontSize: 11,
              fontWeight: 600,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--border)',
              color: TOOL_LABELS[lastToolUsed]?.color || 'var(--text-muted)',
            }}>
              ⚡ {TOOL_LABELS[lastToolUsed]?.label || lastToolUsed}
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        marginTop: 16,
        display: 'flex',
        gap: 8,
        alignItems: 'flex-end',
        borderTop: '1px solid var(--border)',
        paddingTop: 16,
      }}>
        <textarea
          ref={textareaRef}
          rows={2}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={selectedHCP
            ? `Message about ${selectedHCP.name}… (Enter to send)`
            : 'Select an HCP first…'
          }
          disabled={!selectedHCP}
          style={{
            flex: 1,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            padding: '10px 12px',
            fontSize: 13,
            fontFamily: 'Inter, sans-serif',
            resize: 'none',
            outline: 'none',
            lineHeight: 1.5,
          }}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || loading || !selectedHCP}
          style={{
            padding: '10px 16px',
            background: 'var(--accent)',
            border: 'none',
            borderRadius: 'var(--radius)',
            color: '#fff',
            fontWeight: 600,
            fontSize: 13,
            cursor: !input.trim() || loading || !selectedHCP ? 'not-allowed' : 'pointer',
            opacity: !input.trim() || !selectedHCP ? 0.4 : 1,
            transition: 'all 0.15s',
            fontFamily: 'Inter, sans-serif',
            flexShrink: 0,
            height: 68,
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
