import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

function fmtTime(ts) {
  if (!ts) return '--';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
function fmtDur(m) {
  if (m == null) return '--';
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

export default function PatientDetailScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { patients, stages, thresholds, advanceStage, dischargePatient, skipStage, currentUser } = useApp();
  const [notes, setNotes] = useState('');
  const [showSkip, setShowSkip] = useState(false);
  const [skipReason, setSkipReason] = useState('');
  const [busy, setBusy] = useState(false);

  const patient = patients.find((p) => String(p.id) === String(id));

  if (!patient) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>❌</div>
        <div style={{ fontSize: 14, color: '#666' }}>Patient not found</div>
        <button onClick={() => navigate(-1)} style={{ marginTop: 12, padding: '8px 20px', borderRadius: 8, border: 'none', background: '#1a237e', color: 'white', cursor: 'pointer' }}>
          ← Go Back
        </button>
      </div>
    );
  }

  const activeEntry = (patient.stages || []).find((s) => s.status === 'in_progress');
  const elapsed = activeEntry?.checkInTime ? Math.round((Date.now() - activeEntry.checkInTime) / 60000) : 0;
  const threshold = thresholds[patient.currentStage] || 30;
  const pct = Math.min((elapsed / threshold) * 100, 100);
  const barColor = pct >= 100 ? '#f44336' : pct >= 75 ? '#ff9800' : '#4caf50';

  const currentStageInfo = stages.find((s) => s.id === patient.currentStage);
  const currentStageIndex = stages.findIndex((s) => s.id === patient.currentStage);
  const nextStage = currentStageIndex >= 0 && currentStageIndex < stages.length - 1 ? stages[currentStageIndex + 1] : null;

  const canOperate = () => {
    if (!currentUser) return false;
    if (['super_admin', 'opd_admin'].includes(currentUser.role)) return true;
    if (!currentStageInfo) return false;
    return !currentStageInfo.role || currentStageInfo.role === currentUser.role;
  };

  const totalTime = (() => {
    const stgs = patient.stages || [];
    const first = stgs[0];
    const last = stgs[stgs.length - 1];
    if (!first?.checkInTime) return '--';
    const end = patient.status === 'completed' && last?.checkOutTime ? last.checkOutTime : Date.now();
    return fmtDur(Math.round((end - first.checkInTime) / 60000));
  })();

  const handleAdvance = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (nextStage) {
        await advanceStage(patient.id, nextStage.id);
      } else {
        await dischargePatient(patient.id);
        navigate(-1);
      }
    } finally { setBusy(false); }
  };

  const handleDischarge = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await dischargePatient(patient.id);
      navigate(-1);
    } finally { setBusy(false); }
  };

  const handleSkip = async () => {
    if (!nextStage || busy) return;
    setBusy(true);
    try {
      await skipStage(patient.id, nextStage.id, skipReason);
      setShowSkip(false);
      setSkipReason('');
    } finally { setBusy(false); }
  };

  const priorityColors = { emergency: '#f44336', urgent: '#ff9800', normal: '#4caf50' };

  return (
    <div style={{ paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '16px', color: 'white' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', padding: '6px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer', marginBottom: 12 }}>
          ← Back
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>{patient.name}</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>{patient.token} · {patient.age}y · {patient.gender}</div>
            <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>{patient.phone}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            <span style={{ fontSize: 11, background: priorityColors[patient.priority] || '#4caf50', padding: '3px 10px', borderRadius: 12, fontWeight: 600 }}>
              {(patient.priority || 'normal').toUpperCase()}
            </span>
            {patient.status === 'completed' && <span style={{ fontSize: 11, background: '#4caf50', padding: '3px 10px', borderRadius: 12, fontWeight: 600 }}>✓ DONE</span>}
          </div>
        </div>
      </div>

      <div style={{ padding: 16 }}>
        {/* Patient info card */}
        <div style={{ background: 'white', borderRadius: 14, padding: 16, marginBottom: 14, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
            {[
              { label: 'Visit Type', value: patient.visitType },
              { label: 'Total Time', value: totalTime },
              { label: 'Doctor', value: patient.assignedDoctor },
              { label: 'Registered', value: fmtTime(patient.registrationTime) },
            ].map((r) => r.value && (
              <div key={r.label}>
                <div style={{ fontSize: 10, color: '#888' }}>{r.label}</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{r.value}</div>
              </div>
            ))}
          </div>
          {patient.chiefComplaint && (
            <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 10 }}>
              <div style={{ fontSize: 11, color: '#888' }}>Chief Complaint</div>
              <div style={{ fontSize: 13, fontWeight: 500, marginTop: 2 }}>{patient.chiefComplaint}</div>
            </div>
          )}
        </div>

        {/* Current stage timer */}
        {patient.status === 'in_progress' && currentStageInfo && (
          <div style={{ background: 'white', borderRadius: 14, padding: 16, marginBottom: 14, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderTop: `4px solid ${currentStageInfo.color || '#2196f3'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{currentStageInfo.icon} {currentStageInfo.name}</div>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{currentStageInfo.description}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: barColor }}>{elapsed}m</div>
                <div style={{ fontSize: 11, color: '#888' }}>/ {threshold}m limit</div>
              </div>
            </div>
            <div style={{ height: 8, background: '#f0f0f0', borderRadius: 4 }}>
              <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 4, transition: 'width 0.5s' }} />
            </div>
            <div style={{ fontSize: 11, color: barColor, fontWeight: 600, marginTop: 4 }}>
              {pct >= 100 ? '🚨 Time limit exceeded' : pct >= 75 ? '⚠️ Approaching limit' : '✅ Within limit'}
            </div>
          </div>
        )}

        {/* Actions */}
        {patient.status === 'in_progress' && canOperate() && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              {nextStage ? (
                <button onClick={handleAdvance} disabled={busy} style={{ flex: 1, padding: '13px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #1a237e, #0d47a1)', color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  {busy ? '⏳' : `→ Move to ${nextStage.icon} ${nextStage.name}`}
                </button>
              ) : (
                <button onClick={handleDischarge} disabled={busy} style={{ flex: 1, padding: '13px', borderRadius: 12, border: 'none', background: '#4caf50', color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  {busy ? '⏳' : '✓ Discharge Patient'}
                </button>
              )}
              <button onClick={handleDischarge} disabled={busy} style={{ padding: '13px 14px', borderRadius: 12, border: '1px solid #4caf50', background: 'white', color: '#4caf50', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                ✓
              </button>
            </div>
            {nextStage && (
              <button onClick={() => setShowSkip(true)} style={{ width: '100%', padding: '10px', borderRadius: 12, border: '1px solid #e0e0e0', background: 'white', color: '#666', fontSize: 12, cursor: 'pointer' }}>
                ⏭ Skip {nextStage.name}
              </button>
            )}
          </div>
        )}

        {patient.status === 'in_progress' && !canOperate() && (
          <div style={{ background: '#fff8e1', borderRadius: 12, padding: '10px 14px', marginBottom: 14, fontSize: 12, color: '#f57f17' }}>
            ⚠️ You don't have permission to operate this stage
          </div>
        )}

        {/* Stage timeline */}
        <div style={{ background: 'white', borderRadius: 14, padding: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14, color: '#1a237e' }}>Stage Timeline</div>
          {(patient.stages || []).map((entry, i) => {
            const sInfo = stages.find((s) => s.id === entry.stageId);
            const isActive = entry.status === 'in_progress';
            const isDone = entry.status === 'completed';
            const dotColor = isDone ? (entry.breached ? '#f44336' : '#4caf50') : isActive ? '#1a237e' : '#e0e0e0';
            return (
              <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: dotColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: 'white', flexShrink: 0 }}>
                    {isDone ? '✓' : isActive ? '●' : (sInfo?.icon || '○')}
                  </div>
                  {i < (patient.stages || []).length - 1 && <div style={{ width: 2, flex: 1, background: isDone ? '#4caf50' : '#e0e0e0', minHeight: 16 }} />}
                </div>
                <div style={{ flex: 1, paddingBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: isActive ? '#1a237e' : isDone ? '#333' : '#aaa' }}>
                      {sInfo?.name || entry.stageId}
                    </div>
                    <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: isDone ? (entry.breached ? '#ffebee' : '#e8f5e9') : isActive ? '#e3f2fd' : '#f5f5f5', color: isDone ? (entry.breached ? '#c62828' : '#2e7d32') : isActive ? '#1565c0' : '#999' }}>
                      {entry.status === 'skipped' ? 'Skipped' : isActive ? 'Active' : isDone ? (entry.breached ? '⚠️ Breached' : '✓ Done') : 'Pending'}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
                    {fmtTime(entry.checkInTime)} → {entry.checkOutTime ? fmtTime(entry.checkOutTime) : isActive ? 'Now' : '--'}
                    {entry.durationMinutes != null && ` · ${fmtDur(entry.durationMinutes)}`}
                    {isActive && ` · ${elapsed}m elapsed`}
                  </div>
                  {entry.breached && <div style={{ fontSize: 11, color: '#f44336', marginTop: 2 }}>Over {thresholds[entry.stageId] || 30}m limit</div>}
                  {entry.notes && <div style={{ fontSize: 11, color: '#666', marginTop: 4, fontStyle: 'italic' }}>"{entry.notes}"</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skip modal */}
      {showSkip && nextStage && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 500, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'white', borderRadius: '20px 20px 0 0', padding: 20, width: '100%' }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Skip {nextStage.name}?</div>
            <textarea
              style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 13, minHeight: 80, boxSizing: 'border-box', marginBottom: 12 }}
              placeholder="Reason for skipping (e.g. No diagnostics required)..."
              value={skipReason}
              onChange={(e) => setSkipReason(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowSkip(false)} style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1px solid #e0e0e0', background: 'white', fontSize: 13, cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleSkip} disabled={busy} style={{ flex: 1, padding: '12px', borderRadius: 12, border: 'none', background: '#ff9800', color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                {busy ? '⏳' : 'Skip Stage'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}