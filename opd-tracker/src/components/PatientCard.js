import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function PatientCard({ patient: p }) {
  const navigate = useNavigate();
  const { getElapsedMinutes, getThresholdForStage } = useApp();

  const elapsed = getElapsedMinutes(p);
  const threshold = getThresholdForStage(p.currentStage);
  const pct = Math.min((elapsed / threshold) * 100, 100);
  const barColor = pct >= 100 ? '#f44336' : pct >= 75 ? '#ff9800' : '#4caf50';
  const priColor = { emergency: '#f44336', urgent: '#ff9800', normal: '#4caf50' };

  return (
    <div
      onClick={() => navigate(`/patient/${p.id}`)}
      style={{ background: 'white', borderRadius: 14, padding: '14px', marginBottom: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', cursor: 'pointer', borderLeft: `4px solid ${priColor[p.priority] || '#4caf50'}` }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
          <div style={{ fontSize: 11, color: '#888' }}>{p.token} · {p.currentStage}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: barColor }}>{p.status === 'in_progress' ? `${elapsed}m` : '✓'}</div>
          <div style={{ fontSize: 10, color: '#aaa' }}>/ {threshold}m</div>
        </div>
      </div>
      {p.status === 'in_progress' && (
        <div style={{ height: 4, background: '#f0f0f0', borderRadius: 2 }}>
          <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 2 }} />
        </div>
      )}
    </div>
  );
}