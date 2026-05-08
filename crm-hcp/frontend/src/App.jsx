import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchHCPs } from './store/hcpSlice';
import HCPSelector from './components/HCPSelector';
import LogInteractionForm from './components/LogInteractionForm';
import ChatInterface from './components/ChatInterface';
import InteractionHistory from './components/InteractionHistory';
import './styles/global.css';

const TAB_FORM = 'form';
const TAB_CHAT = 'chat';

export default function App() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState(TAB_CHAT);
  const selectedHCP = useSelector((s) => s.hcp.selected);

  useEffect(() => {
    dispatch(fetchHCPs());
  }, [dispatch]);

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '260px 1fr 320px',
      gridTemplateRows: '56px 1fr',
      height: '100vh',
      overflow: 'hidden',
    }}>
      {/* ── Top Nav ── */}
      <div style={{
        gridColumn: '1 / -1',
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        gap: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ fontSize: 14 }}>⚕</span>
          </div>
          <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: '-0.02em' }}>HCP CRM</span>
        </div>
        <div style={{ width: 1, height: 20, background: 'var(--border)' }} />
        <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>Log Interaction</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)' }} />
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>LangGraph · Groq</span>
        </div>
      </div>

      {/* ── Sidebar: HCP List ── */}
      <div style={{
        background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        overflowY: 'auto',
        padding: '20px 16px',
      }}>
        <div style={{
          fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
          letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 14
        }}>
          Healthcare Professionals
        </div>
        <HCPSelector />
      </div>

      {/* ── Center: Form / Chat ── */}
      <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Tab Bar */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          padding: '0 24px',
        }}>
          {[
            { id: TAB_CHAT, label: '💬 AI Chat' },
            { id: TAB_FORM, label: '📋 Structured Form' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '14px 16px 12px',
                background: 'none',
                border: 'none',
                borderBottom: `2px solid ${activeTab === tab.id ? 'var(--accent)' : 'transparent'}`,
                color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: 13,
                fontWeight: activeTab === tab.id ? 600 : 400,
                cursor: 'pointer',
                fontFamily: 'Inter, sans-serif',
                transition: 'all 0.15s',
                marginBottom: '-1px',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {activeTab === TAB_FORM ? (
            <div style={{ padding: 24, overflowY: 'auto', flex: 1 }}>
              <LogInteractionForm />
            </div>
          ) : (
            <div style={{ padding: 24, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <ChatInterface />
            </div>
          )}
        </div>
      </div>

      {/* ── Right Panel: Interaction History ── */}
      <div style={{
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border)',
        overflowY: 'auto',
        padding: '20px 16px',
      }}>
        {selectedHCP ? (
          <>
            {/* HCP details */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{selectedHCP.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                {selectedHCP.specialty} · {selectedHCP.affiliation}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {selectedHCP.preferred_channel && (
                  <span className="tag tag-blue">📧 {selectedHCP.preferred_channel}</span>
                )}
                <span className="tag tag-green">Score: {selectedHCP.engagement_score?.toFixed(1)}</span>
              </div>
            </div>
            <div style={{ height: 1, background: 'var(--border)', marginBottom: 20 }} />
            <InteractionHistory />
          </>
        ) : (
          <div style={{ color: 'var(--text-dim)', fontSize: 12, padding: '20px 0' }}>
            Select an HCP to view their interaction history.
          </div>
        )}
      </div>
    </div>
  );
}
