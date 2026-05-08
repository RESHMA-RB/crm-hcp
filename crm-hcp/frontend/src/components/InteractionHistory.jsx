import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchInteractions } from '../store/interactionsSlice';

const sentimentConfig = {
  positive: { label: 'Positive', cls: 'tag-green' },
  neutral:  { label: 'Neutral',  cls: 'tag-gray' },
  negative: { label: 'Negative', cls: 'tag-red' },
};

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function InteractionHistory() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((s) => s.interactions);
  const selectedHCP = useSelector((s) => s.hcp.selected);

  useEffect(() => {
    if (selectedHCP) dispatch(fetchInteractions(selectedHCP.id));
  }, [selectedHCP, dispatch]);

  if (!selectedHCP) return null;

  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 14 }}>
        Interaction History
      </div>
      {loading && <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>Loading…</div>}
      {!loading && items.length === 0 && (
        <div style={{ color: 'var(--text-dim)', fontSize: 12, padding: '12px 0' }}>
          No interactions logged yet.
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map(i => {
          const sent = sentimentConfig[i.sentiment] || sentimentConfig.neutral;
          return (
            <div key={i.id} style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '12px 14px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={`tag tag-blue`} style={{ textTransform: 'capitalize' }}>{i.interaction_type}</span>
                  <span className={`tag ${sent.cls}`}>{sent.label}</span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>{formatDate(i.date)}</span>
              </div>
              {i.ai_summary && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 6 }}>
                  {i.ai_summary}
                </p>
              )}
              {i.products_discussed?.length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {i.products_discussed.map(p => (
                    <span key={p} className="tag tag-yellow">{p}</span>
                  ))}
                </div>
              )}
              {i.follow_up_required === 'yes' && (
                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--warning)', fontWeight: 500 }}>
                  ⏰ Follow-up required
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
