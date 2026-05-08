import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { selectHCP } from '../store/hcpSlice';

const specialtyColors = {
  Oncology: 'tag-red',
  Cardiology: 'tag-blue',
  Neurology: 'tag-yellow',
  default: 'tag-gray',
};

export default function HCPSelector() {
  const dispatch = useDispatch();
  const { list, selected } = useSelector((s) => s.hcp);

  if (!list.length) return (
    <div style={{ padding: '24px', color: 'var(--text-muted)', fontSize: 13 }}>
      No HCPs found. Add one via the API.
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {list.map((hcp) => {
        const isActive = selected?.id === hcp.id;
        const tagClass = specialtyColors[hcp.specialty] || specialtyColors.default;
        return (
          <button
            key={hcp.id}
            onClick={() => dispatch(selectHCP(hcp))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              padding: '12px 14px',
              background: isActive ? 'var(--accent-soft)' : 'transparent',
              border: `1px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--surface2)'; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600, color: isActive ? 'var(--accent)' : 'var(--text)', fontSize: 13 }}>
                {hcp.name}
              </span>
              <span className={`tag ${tagClass}`}>{hcp.specialty || 'General'}</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {hcp.affiliation || '—'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
              <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                Score
              </div>
              <div style={{
                flex: 1, height: 3, background: 'var(--border)', borderRadius: 99, overflow: 'hidden'
              }}>
                <div style={{
                  width: `${(hcp.engagement_score / 10) * 100}%`,
                  height: '100%',
                  background: 'var(--accent)',
                  borderRadius: 99,
                  transition: 'width 0.4s',
                }} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', minWidth: 24 }}>
                {hcp.engagement_score?.toFixed(1)}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
