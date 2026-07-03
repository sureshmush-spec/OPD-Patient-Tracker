import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function fmtDate(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function AlertsScreen() {
  const navigate = useNavigate();
  const { alerts, acknowledgeAlert, escalateAlert } = useApp();
  const [filter, setFilter] = useState('all');

  const filtered = alerts.filter((a) => {
    if (filter === 'unread') return !a.acknowledged;
    if (filter === 'escalated') return a.escalated;
    return true;
  }).sort((a, b) => b.sentAt - a.sentAt);

  const unread = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div style={{ paddingBottom: 80 }}>
      <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '20px 16px', color: 'white' }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>🔔 Alerts</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>{unread} unread · {alerts.length} total</div>
      </div>

      <div style={{ display: 'flex', background: 'white', borderBottom: '1px solid #e0e0e0', padding: '0 16px' }}>
        {[{ id: 'all', label: 'All' }, { id: 'unread', label: `Unread (${unread})` }, { id: 'escalated', label: '🔴 Escalated' }].map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)} style={{ flex: 1, padding: '12px 4px', border: 'none', background: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: filter === f.id ? '#1a237e' : '#888', borderBottom: filter === f.id ? '2px solid #1a237e' : '2px solid transparent' }}>
            {f.label}
          </button>
        ))}
      </div>

      <div style={{ padding: 16 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
            <div style={{ fontSize: 14 }}>No alerts</div>
            <div style={{ fontSize: 12, marginTop: 4 }}>All patients are within time thresholds.</div>
          </div>
        ) : (
          filtered.map((alert) => (
            <div key={alert.id} style={{ background: 'white', borderRadius: 14, padding: '14px 16px', marginBottom: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: `4px solid ${alert.escalated ? '#f44336' : alert.acknowledged ? '#4caf50' : '#ff9800'}`, opacity: alert.acknowledged ? 0.75 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>
                  {alert.escalated ? '🔴' : alert.acknowledged ? '✅' : '⚠️'} {alert.patientName}
                </div>
                <div style={{ fontSize: 11, color: '#888' }}>{fmtDate(alert.sentAt)}</div>
              </div>
              <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>{alert.message}</div>
              <div style={{ fontSize: 11, color: '#888', marginBottom: 8 }}>Stage: {alert.stageName}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => navigate(`/patient/${alert.patientId}`)} style={{ flex: 1, padding: '7px', borderRadius: 8, border: '1px solid #e0e0e0', background: 'white', fontSize: 12, cursor: 'pointer', fontWeight: 500 }}>
                  View Patient
                </button>
                {!alert.acknowledged && (
                  <button onClick={() => acknowledgeAlert(alert.id)} style={{ flex: 1, padding: '7px', borderRadius: 8, border: 'none', background: '#4caf50', color: 'white', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                    ✓ Acknowledge
                  </button>
                )}
                {!alert.escalated && (
                  <button onClick={() => escalateAlert(alert.id)} style={{ padding: '7px 10px', borderRadius: 8, border: 'none', background: '#ffebee', color: '#c62828', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>
                    ⬆
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}