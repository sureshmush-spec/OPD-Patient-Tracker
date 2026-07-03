import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function fmt(m) { return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; }

export default function QueueScreen() {
  const navigate = useNavigate();
  const { patients, stages, getElapsedMinutes, getThresholdForStage } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'in_progress', label: 'Active' },
    { id: 'completed', label: 'Done' },
    { id: 'urgent', label: '🚨 Urgent' },
    ...stages.map((s) => ({ id: s.id, label: `${s.icon} ${s.name}` })),
  ];

  const filtered = patients.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !search || p.name?.toLowerCase().includes(q) || p.token?.toLowerCase().includes(q) || p.phone?.includes(search);
    if (!matchSearch) return false;
    if (filter === 'all') return true;
    if (filter === 'in_progress') return p.status === 'in_progress';
    if (filter === 'completed') return p.status === 'completed';
    if (filter === 'urgent') return p.priority === 'urgent' || p.priority === 'emergency';
    return p.currentStage === filter;
  }).sort((a, b) => {
    const pri = { emergency: 0, urgent: 1, normal: 2 };
    return (pri[a.priority] ?? 2) - (pri[b.priority] ?? 2);
  });

  const priorityColor = { emergency: '#f44336', urgent: '#ff9800', normal: '#4caf50' };

  return (
    <div style={{ paddingBottom: 80 }}>
      <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '20px 16px', color: 'white' }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>👥 Patient Queue</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>
          {patients.filter((p) => p.status === 'in_progress').length} active · {patients.length} total
        </div>
      </div>

      <div style={{ padding: '12px 16px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', background: 'white', borderRadius: 12, padding: '10px 14px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: 10 }}>
          <span style={{ marginRight: 8 }}>🔍</span>
          <input
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14 }}
            placeholder="Search by name, token, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#999' }}>✕</button>}
        </div>

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8 }}>
          {filters.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} style={{ whiteSpace: 'nowrap', padding: '6px 14px', borderRadius: 20, border: 'none', background: filter === f.id ? '#1a237e' : '#e8eaf6', color: filter === f.id ? 'white' : '#555', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '8px 16px' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🔍</div>
            <div style={{ fontSize: 14 }}>No patients found</div>
          </div>
        ) : (
          filtered.map((p) => {
            const elapsed = getElapsedMinutes(p);
            const threshold = getThresholdForStage(p.currentStage);
            const pct = Math.min((elapsed / threshold) * 100, 100);
            const barColor = pct >= 100 ? '#f44336' : pct >= 75 ? '#ff9800' : '#4caf50';
            return (
              <div key={p.id} onClick={() => navigate(`/patient/${p.id}`)} style={{ background: 'white', borderRadius: 14, padding: '14px', marginBottom: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', cursor: 'pointer', borderLeft: `4px solid ${priorityColor[p.priority] || '#4caf50'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>{p.token} · {p.age ? `${p.age}y` : ''} {p.gender}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: barColor }}>{p.status === 'in_progress' ? `${elapsed}m` : '✓'}</div>
                    <div style={{ fontSize: 10, color: '#aaa', textTransform: 'capitalize' }}>{p.currentStage}</div>
                  </div>
                </div>
                {p.status === 'in_progress' && (
                  <div style={{ height: 4, background: '#f0f0f0', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 2 }} />
                  </div>
                )}
                {p.status === 'completed' && (
                  <div style={{ fontSize: 11, color: '#4caf50', fontWeight: 600 }}>✅ Discharged</div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}