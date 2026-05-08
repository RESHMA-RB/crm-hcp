import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createInteraction } from '../store/interactionsSlice';

const INTERACTION_TYPES = ['in-person', 'phone', 'virtual', 'email'];
const PRODUCTS = ['Keytruda', 'Opdivo', 'Tecentriq', 'Imbruvica', 'Revlimid', 'Darzalex'];

export default function LogInteractionForm({ onSuccess }) {
  const dispatch = useDispatch();
  const selectedHCP = useSelector((s) => s.hcp.selected);
  const [form, setForm] = useState({
    rep_name: '',
    interaction_type: 'in-person',
    duration_minutes: '',
    products_discussed: [],
    raw_notes: '',
    follow_up_required: 'no',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleProduct = (p) => {
    set('products_discussed',
      form.products_discussed.includes(p)
        ? form.products_discussed.filter(x => x !== p)
        : [...form.products_discussed, p]
    );
  };

  const handleSubmit = async () => {
    if (!selectedHCP || !form.rep_name || !form.raw_notes) return;
    setSubmitting(true);
    try {
      await dispatch(createInteraction({
        hcp_id: selectedHCP.id,
        rep_name: form.rep_name,
        interaction_type: form.interaction_type,
        duration_minutes: form.duration_minutes ? parseInt(form.duration_minutes) : null,
        products_discussed: form.products_discussed,
        raw_notes: form.raw_notes,
        follow_up_required: form.follow_up_required,
      })).unwrap();
      setSuccess(true);
      setTimeout(() => { setSuccess(false); onSuccess?.(); }, 1800);
      setForm({ rep_name: form.rep_name, interaction_type: 'in-person', duration_minutes: '', products_discussed: [], raw_notes: '', follow_up_required: 'no' });
    } catch (e) {
      alert('Failed to log interaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    width: '100%',
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    color: 'var(--text)',
    padding: '10px 12px',
    fontSize: 13,
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-muted)',
    marginBottom: 6,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
  };

  if (!selectedHCP) return (
    <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
      Select an HCP from the sidebar to log an interaction.
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* HCP Banner */}
      <div style={{
        background: 'var(--accent-soft)',
        border: '1px solid var(--accent)',
        borderRadius: 'var(--radius)',
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700, fontSize: 14, color: '#fff',
          flexShrink: 0,
        }}>
          {selectedHCP.name.charAt(0)}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{selectedHCP.name}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {selectedHCP.specialty} · {selectedHCP.affiliation}
          </div>
        </div>
      </div>

      {/* Rep Name */}
      <div>
        <label style={labelStyle}>Your Name *</label>
        <input
          style={inputStyle}
          placeholder="e.g. Sarah Johnson"
          value={form.rep_name}
          onChange={e => set('rep_name', e.target.value)}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
      </div>

      {/* Interaction Type + Duration */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={labelStyle}>Interaction Type *</label>
          <select
            style={{ ...inputStyle, cursor: 'pointer' }}
            value={form.interaction_type}
            onChange={e => set('interaction_type', e.target.value)}
          >
            {INTERACTION_TYPES.map(t => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label style={labelStyle}>Duration (mins)</label>
          <input
            style={inputStyle}
            type="number"
            placeholder="e.g. 30"
            value={form.duration_minutes}
            onChange={e => set('duration_minutes', e.target.value)}
            onFocus={e => e.target.style.borderColor = 'var(--accent)'}
            onBlur={e => e.target.style.borderColor = 'var(--border)'}
          />
        </div>
      </div>

      {/* Products */}
      <div>
        <label style={labelStyle}>Products Discussed</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {PRODUCTS.map(p => {
            const active = form.products_discussed.includes(p);
            return (
              <button
                key={p}
                onClick={() => toggleProduct(p)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 99,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  fontFamily: 'Inter, sans-serif',
                }}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes */}
      <div>
        <label style={labelStyle}>Interaction Notes *</label>
        <textarea
          style={{ ...inputStyle, minHeight: 120, resize: 'vertical' }}
          placeholder="Describe what was discussed, HCP's feedback, questions raised…"
          value={form.raw_notes}
          onChange={e => set('raw_notes', e.target.value)}
          onFocus={e => e.target.style.borderColor = 'var(--accent)'}
          onBlur={e => e.target.style.borderColor = 'var(--border)'}
        />
      </div>

      {/* Follow-up */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button
          onClick={() => set('follow_up_required', form.follow_up_required === 'yes' ? 'no' : 'yes')}
          style={{
            width: 20, height: 20, borderRadius: 4,
            border: `2px solid ${form.follow_up_required === 'yes' ? 'var(--accent)' : 'var(--border)'}`,
            background: form.follow_up_required === 'yes' ? 'var(--accent)' : 'transparent',
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {form.follow_up_required === 'yes' && (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Follow-up required</span>
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={submitting || success || !form.rep_name || !form.raw_notes}
        style={{
          padding: '12px 24px',
          background: success ? 'var(--success)' : 'var(--accent)',
          color: '#fff',
          border: 'none',
          borderRadius: 'var(--radius)',
          fontSize: 14,
          fontWeight: 600,
          cursor: submitting || !form.rep_name || !form.raw_notes ? 'not-allowed' : 'pointer',
          opacity: (!form.rep_name || !form.raw_notes) && !success ? 0.5 : 1,
          transition: 'all 0.2s',
          fontFamily: 'Inter, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {success ? '✓ Logged Successfully' : submitting ? 'Logging…' : 'Log Interaction'}
      </button>
    </div>
  );
}
