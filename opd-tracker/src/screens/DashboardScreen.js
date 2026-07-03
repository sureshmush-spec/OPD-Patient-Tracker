import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function formatTime(minutes) {
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export default function DashboardScreen() {
  const navigate = useNavigate();
  const { patients, alerts, stages, currentUser, logout, getElapsedMinutes, getThresholdForStage, stats } = useApp();

  const active = patients.filter((p) => p.status === 'in_progress');
  const completed = patients.filter((p) => p.status === 'completed');
  const unreadAlerts = alerts.filter((a) => !a.acknowledged);

  const stageCounts = stages.map((s) => ({
    ...s,
    count: active.filter((p) => p.currentStage === s.id).length,
  }));

  const breachedNow = active.filter((p) => {
    const entry = p.stages?.find((s) => s.status === 'in_progress');
    if (!entry) return false;
    return entry.breached || false;
  }).length;

  const avgWait = (() => {
    const completed30 = patients.filter((p) => p.status === 'completed').slice(-20);
    if (!completed30.length) return '--';
    const totals = completed30.map((p) => {
      const first = p.stages?.[0];
      const last = p.stages?.[p.stages.length - 1];
      if (!first?.checkInTime || !last?.checkOutTime) return 0;
      return Math.round((last.checkOutTime - first.checkInTime) / 60000);
    }).filter(Boolean);
    if (!totals.length) return '--';
    return formatTime(Math.round(totals.reduce((a, b) => a + b, 0) / totals.length));
  })();

  return (
    <div style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '20px 16px 24px', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Welcome back</div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{currentUser?.name || 'Staff'}</div>
            <div style={{ fontSize: 11, opacity: 0.6, textTransform: 'capitalize' }}>{currentUser?.role?.replace('_', ' ')}</div>
          </div>
          <button onClick={logout} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', padding: '8px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer' }}>
            Logout
          </button>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {[
            { label: 'Total', value: patients.length, color: '#fff' },
            { label: 'Active', value: active.length, color: '#69f0ae' },
            { label: 'Done', value: completed.length, color: '#80d8ff' },
            { label: 'Alerts', value: unreadAlerts.length, color: unreadAlerts.length > 0 ? '#ff5252' : '#fff' },
          ].map((s) => (
            <div key={s.label} style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: '10px 6px', textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 10, opacity: 0.8 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        {/* Breach alert banner */}
        {breachedNow > 0 && (
          <div
            onClick={() => navigate('/alerts')}
            style={{ background: '#ffebee', border: '1px solid #ef9a9a', borderRadius: 12, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          >
            <span style={{ fontSize: 20 }}>🚨</span>
            <div>
              <div style={{ fontWeight: 600, color: '#c62828', fontSize: 13 }}>{breachedNow} patient{breachedNow > 1 ? 's' : ''} exceeded time limit</div>
              <div style={{ fontSize: 11, color: '#e57373' }}>Tap to view alerts</div>
            </div>
          </div>
        )}

        {/* Stage board */}
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12, color: '#1a237e' }}>📊 Stage Board</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
          {stageCounts.map((s) => (
            <div
              key={s.id}
              onClick={() => navigate('/queue')}
              style={{ background: 'white', borderRadius: 14, padding: '14px 12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', cursor: 'pointer', borderLeft: `4px solid ${s.color || '#2196F3'}` }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 18 }}>{s.icon}</span>
                <span style={{ fontSize: 22, fontWeight: 700, color: s.count > 0 ? '#1a237e' : '#bbb' }}>{s.count}</span>
              </div>
              <div style={{ fontSize: 11, color: '#555', marginTop: 4, fontWeight: 500 }}>{s.name}</div>
            </div>
          ))}
        </div>

        {/* Active patients */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#1a237e' }}>🏃 Active Patients</div>
          <button onClick={() => navigate('/queue')} style={{ background: 'none', border: 'none', color: '#1565C0', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}>View all →</button>
        </div>

        {active.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px 20px', color: '#999', background: 'white', borderRadius: 14 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
            <div style={{ fontSize: 14 }}>No active patients</div>
          </div>
        ) : (
          active.slice(0, 5).map((p) => {
            const elapsed = getElapsedMinutes(p);
            const threshold = getThresholdForStage(p.currentStage);
            const pct = Math.min((elapsed / threshold) * 100, 100);
            const color = pct >= 100 ? '#f44336' : pct >= 75 ? '#ff9800' : '#4caf50';
            return (
              <div
                key={p.id}
                onClick={() => navigate(`/patient/${p.id}`)}
                style={{ background: 'white', borderRadius: 14, padding: '14px', marginBottom: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>{p.token} · {p.currentStage}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color }}>{elapsed}m</div>
                    <div style={{ fontSize: 10, color: '#aaa' }}>/ {threshold}m</div>
                  </div>
                </div>
                <div style={{ height: 4, background: '#f0f0f0', borderRadius: 2 }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 2, transition: 'width 0.3s' }} />
                </div>
              </div>
            );
          })
        )}

        {/* Quick stats */}
        <div style={{ background: 'white', borderRadius: 14, padding: '16px', marginTop: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#1a237e' }}>📈 Today's Summary</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#1a237e' }}>{avgWait}</div>
              <div style={{ fontSize: 11, color: '#888' }}>Avg Visit Time</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#f44336' }}>{unreadAlerts.length}</div>
              <div style={{ fontSize: 11, color: '#888' }}>Pending Alerts</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}