import React from 'react';
import { useApp } from '../context/AppContext';

export default function NotificationToast() {
  const { alerts, acknowledgeAlert } = useApp();
  // Show up to 3 unacknowledged alerts as toast notifications
  const visible = (alerts || []).filter((a) => !a.acknowledged).slice(0, 3);

  if (visible.length === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 12,
      left: '50%',
      transform: 'translateX(-50%)',
      width: 'calc(100% - 32px)',
      maxWidth: '398px',
      zIndex: 9000,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
    }}>
      {visible.map((a) => (
        <div key={a.id} style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: a.priority === 'emergency' ? '#b71c1c' : a.priority === 'urgent' ? '#e65100' : '#f57f17',
          color: 'white',
          borderRadius: 10,
          padding: '10px 14px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
          fontSize: 13,
        }}>
          <span style={{ fontSize: 18, flexShrink: 0 }}>⚠️</span>
          <span style={{ flex: 1 }}>
            <strong>{a.patientToken} – {a.patientName}</strong>
            <br />
            {a.stageName}: {a.elapsedMinutes}m (limit {a.threshold}m)
          </span>
          <button
            onClick={() => acknowledgeAlert(a.id)}
            style={{
              background: 'rgba(255,255,255,0.25)',
              border: 'none',
              color: 'white',
              borderRadius: 6,
              padding: '4px 8px',
              cursor: 'pointer',
              fontSize: 12,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}