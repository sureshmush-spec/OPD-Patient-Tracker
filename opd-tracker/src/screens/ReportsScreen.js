import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';

function fmt(m) {
  if (!m && m !== 0) return '--';
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

export default function ReportsScreen() {
  const { patients, stages, alerts } = useApp();
  const [tab, setTab] = useState('summary');
  const [summary, setSummary] = useState(null);
  const [stageReport, setStageReport] = useState([]);

  useEffect(() => {
    api.getReportSummary().then(setSummary).catch(() => {});
    api.getReportByStage().then(setStageReport).catch(() => {});
  }, []);

  const completed = patients.filter((p) => p.status === 'completed');
  const active = patients.filter((p) => p.status === 'in_progress');
  const unackAlerts = alerts.filter((a) => !a.acknowledged).length;
  const escalatedAlerts = alerts.filter((a) => a.escalated).length;

  const localStageStats = stages.map((s) => {
    const entries = patients.flatMap((p) => (p.stages || []).filter((e) => e.stageId === s.id && e.status === 'completed'));
    const durations = entries.map((e) => e.durationMinutes).filter((d) => d != null);
    const avg = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;
    const breached = entries.filter((e) => e.breached).length;
    return { stageId: s.id, stageName: s.name, icon: s.icon, count: entries.length, avgDuration: avg, breachedCount: breached, breachRate: entries.length ? Math.round((breached / entries.length) * 100) : 0 };
  });

  const displayStageStats = stageReport.length > 0 ? stageReport : localStageStats;

  return (
    <div style={{ paddingBottom: 80 }}>
      <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '20px 16px', color: 'white' }}>
        <div style={{ fontSize: 20, fontWeight: 700 }}>📊 Reports</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>Analytics & performance metrics</div>
      </div>

      <div style={{ display: 'flex', background: 'white', borderBottom: '1px solid #e0e0e0' }}>
        {['summary', 'stages', 'alerts'].map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '12px 8px', border: 'none', background: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize', color: tab === t ? '#1a237e' : '#888', borderBottom: tab === t ? '2px solid #1a237e' : '2px solid transparent' }}>
            {t}
          </button>
        ))}
      </div>

      <div style={{ padding: 16 }}>
        {tab === 'summary' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              {[
                { label: 'Total Patients', value: summary?.totalPatients ?? patients.length, icon: '👥', color: '#1a237e' },
                { label: 'Active', value: summary?.activePatients ?? active.length, icon: '🏃', color: '#4caf50' },
                { label: 'Completed', value: summary?.completedPatients ?? completed.length, icon: '✅', color: '#2196f3' },
                { label: 'Avg Visit', value: fmt(summary?.avgVisitMinutes), icon: '⏱️', color: '#ff9800' },
              ].map((s) => (
                <div key={s.label} style={{ background: 'white', borderRadius: 14, padding: '16px 12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', textAlign: 'center' }}>
                  <div style={{ fontSize: 28 }}>{s.icon}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color, marginTop: 4 }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ background: 'white', borderRadius: 14, padding: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#1a237e' }}>Alert Summary</div>
              {[
                { label: 'Total Alerts', value: summary?.totalAlerts ?? alerts.length, color: '#666' },
                { label: 'Unacknowledged', value: summary?.unacknowledgedAlerts ?? unackAlerts, color: '#f44336' },
                { label: 'Escalated', value: escalatedAlerts, color: '#ff9800' },
              ].map((r) => (
                <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f5f5f5' }}>
                  <span style={{ fontSize: 13, color: '#555' }}>{r.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: r.color }}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'stages' && (
          <div>
            {displayStageStats.map((s) => (
              <div key={s.stageId} style={{ background: 'white', borderRadius: 14, padding: '14px 16px', marginBottom: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 20 }}>{s.icon}</span>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{s.stageName}</span>
                  </div>
                  <span style={{ fontSize: 12, color: '#888' }}>{s.count} visits</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  {[
                    { label: 'Avg Time', value: fmt(s.avgDuration) },
                    { label: 'Breached', value: s.breachedCount },
                    { label: 'Breach %', value: `${s.breachRate}%` },
                  ].map((m) => (
                    <div key={m.label} style={{ textAlign: 'center', background: '#f5f5f5', borderRadius: 8, padding: '8px 4px' }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#1a237e' }}>{m.value}</div>
                      <div style={{ fontSize: 10, color: '#888' }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'alerts' && (
          <div>
            {alerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
                <div style={{ fontSize: 40, marginBottom: 8 }}>🔔</div>
                <div>No alerts recorded</div>
              </div>
            ) : (
              alerts.map((a) => (
                <div key={a.id} style={{ background: 'white', borderRadius: 14, padding: '14px 16px', marginBottom: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: `4px solid ${a.escalated ? '#f44336' : a.acknowledged ? '#4caf50' : '#ff9800'}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{a.patientName}</span>
                    <span style={{ fontSize: 11, color: '#888' }}>{a.stageName}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#555', marginBottom: 6 }}>{a.message}</div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {a.acknowledged && <span style={{ fontSize: 10, background: '#e8f5e9', color: '#2e7d32', padding: '2px 8px', borderRadius: 10 }}>✓ Acknowledged</span>}
                    {a.escalated && <span style={{ fontSize: 10, background: '#ffebee', color: '#c62828', padding: '2px 8px', borderRadius: 10 }}>⬆ Escalated</span>}
                    {!a.acknowledged && !a.escalated && <span style={{ fontSize: 10, background: '#fff3e0', color: '#e65100', padding: '2px 8px', borderRadius: 10 }}>⏳ Pending</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}