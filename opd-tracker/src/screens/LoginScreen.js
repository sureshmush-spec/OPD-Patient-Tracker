import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

const ROLE_CONFIG = {
  super_admin:  { label: 'Super Admin',  icon: '👑', color: '#E91E63' },
  opd_admin:    { label: 'OPD Admin',    icon: '🏥', color: '#9C27B0' },
  receptionist: { label: 'Receptionist', icon: '📋', color: '#2196F3' },
  nurse:        { label: 'Nurse',        icon: '🩺', color: '#4CAF50' },
  doctor:       { label: 'Doctor',       icon: '👨‍⚕️', color: '#FF9800' },
  pharmacist:   { label: 'Pharmacist',   icon: '💊', color: '#00BCD4' },
};

export default function LoginScreen() {
  const { login, loading, error, backendOnline } = useApp();
  const [allUsers, setAllUsers] = useState([]);
  const [fetchingUsers, setFetchingUsers] = useState(false);
  const [selectedRole, setSelectedRole] = useState('');   // step 1
  const [selectedUserId, setSelectedUserId] = useState(''); // step 2

  // Fetch all active users when backend is online
  useEffect(() => {
    if (!backendOnline) { setAllUsers([]); return; }
    setFetchingUsers(true);
    fetch('http://localhost:5000/api/users')
      .then(r => r.json())
      .then(data => setAllUsers(Array.isArray(data) ? data.filter(u => u.active !== false) : []))
      .catch(() => setAllUsers([]))
      .finally(() => setFetchingUsers(false));
  }, [backendOnline]);

  // Roles that actually have at least one active user
  const availableRoles = Object.keys(ROLE_CONFIG).filter(
    role => allUsers.some(u => u.role === role)
  );

  // Users under the selected role
  const usersForRole = allUsers.filter(u => u.role === selectedRole);

  const selectedUser = allUsers.find(u => u.id === selectedUserId);
  const roleCfg = ROLE_CONFIG[selectedRole] || {};

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    setSelectedUserId('');
    // Auto-select if only one user in that role
    const roleUsers = allUsers.filter(u => u.role === role);
    if (roleUsers.length === 1) setSelectedUserId(roleUsers[0].id);
  };

  const handleBack = () => {
    setSelectedRole('');
    setSelectedUserId('');
  };

  const handleLogin = async () => {
    if (!selectedUserId) return;
    await login(selectedUserId);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #1a237e 0%, #0d47a1 50%, #01579b 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '20px',
    }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <div style={{ fontSize: '64px', marginBottom: '12px' }}>🏥</div>
        <h1 style={{ color: 'white', fontSize: '24px', fontWeight: '700', margin: '0 0 8px' }}>
          OPD Patient Tracker
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', margin: 0 }}>
          Real-time patient flow management
        </p>
      </div>

      {/* Offline banner */}
      {!backendOnline && (
        <div style={{
          background: 'rgba(211,47,47,0.9)', color: 'white',
          padding: '10px 16px', borderRadius: '10px', fontSize: '12px',
          marginBottom: '16px', maxWidth: '380px', textAlign: 'center',
        }}>
          ⚠️ Backend server is offline. Start it with:<br />
          <code style={{ fontSize: '11px' }}>cd opd-tracker-backend &amp;&amp; node server.js</code>
        </div>
      )}

      {/* Card */}
      <div style={{
        background: 'white', borderRadius: '20px', padding: '28px',
        width: '100%', maxWidth: '380px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>

        {/* ── STEP 1: Select Role ── */}
        {!selectedRole && (
          <>
            <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1a237e', marginBottom: '4px', textAlign: 'center' }}>
              Select Your Role
            </h2>
            <p style={{ fontSize: '12px', color: '#999', textAlign: 'center', marginBottom: '20px', marginTop: 0 }}>
              {fetchingUsers ? 'Loading…' : `${allUsers.length} active user${allUsers.length !== 1 ? 's' : ''}`}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px' }}>
              {Object.entries(ROLE_CONFIG).map(([role, cfg]) => {
                const count = allUsers.filter(u => u.role === role).length;
                if (count === 0) return null;
                return (
                  <button
                    key={role}
                    onClick={() => handleSelectRole(role)}
                    style={{
                      padding: '16px 10px', borderRadius: '14px',
                      border: '2px solid #e0e0e0',
                      background: 'white',
                      cursor: 'pointer',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.border = `2px solid ${cfg.color}`;
                      e.currentTarget.style.background = `${cfg.color}10`;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.border = '2px solid #e0e0e0';
                      e.currentTarget.style.background = 'white';
                    }}
                  >
                    <span style={{
                      fontSize: '30px', width: '48px', height: '48px',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: `${cfg.color}18`, borderRadius: '12px',
                    }}>
                      {cfg.icon}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#1a237e' }}>
                      {cfg.label}
                    </span>
                    <span style={{
                      fontSize: '10px', color: 'white', background: cfg.color,
                      borderRadius: '10px', padding: '2px 8px', fontWeight: '600',
                    }}>
                      {count} user{count !== 1 ? 's' : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <p style={{ textAlign: 'center', fontSize: '11px', color: '#999', marginTop: '16px', marginBottom: 0 }}>
              Demo mode — no password required
            </p>
          </>
        )}

        {/* ── STEP 2: Select User under Role ── */}
        {selectedRole && (
          <>
            {/* Back + Role header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <button
                onClick={handleBack}
                style={{
                  background: '#f5f5f5', border: 'none', borderRadius: '8px',
                  padding: '6px 10px', cursor: 'pointer', fontSize: '16px',
                }}
              >
                ←
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                <span style={{
                  fontSize: '24px', width: '36px', height: '36px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: `${roleCfg.color}18`, borderRadius: '8px',
                }}>
                  {roleCfg.icon}
                </span>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: '700', color: roleCfg.color }}>
                    {roleCfg.label}
                  </div>
                  <div style={{ fontSize: '11px', color: '#999' }}>
                    {usersForRole.length} user{usersForRole.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            </div>

            {/* User list */}
            <div style={{
              display: 'flex', flexDirection: 'column', gap: '8px',
              marginBottom: '20px', maxHeight: '280px', overflowY: 'auto',
            }}>
              {usersForRole.map(user => {
                const isSelected = selectedUserId === user.id;
                return (
                  <button
                    key={user.id}
                    onClick={() => setSelectedUserId(user.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '12px 14px', borderRadius: '12px',
                      border: isSelected ? `2px solid ${roleCfg.color}` : '2px solid #e0e0e0',
                      background: isSelected ? `${roleCfg.color}12` : 'white',
                      cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
                    }}
                  >
                    <div style={{
                      width: '38px', height: '38px', borderRadius: '50%',
                      background: isSelected ? roleCfg.color : `${roleCfg.color}25`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '16px', fontWeight: '700', color: isSelected ? 'white' : roleCfg.color,
                      flexShrink: 0,
                    }}>
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: '14px', fontWeight: '600',
                        color: isSelected ? roleCfg.color : '#1a237e',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                      }}>
                        {user.name}
                      </div>
                      {user.role === 'doctor' && user.specialization && (
                        <div style={{
                          fontSize: '11px', fontWeight: '600',
                          color: isSelected ? roleCfg.color : '#2E7D32',
                          marginTop: '2px',
                        }}>
                          🩺 {user.specialization}
                        </div>
                      )}
                      {user.email && (
                        <div style={{ fontSize: '11px', color: '#aaa', marginTop: '2px' }}>
                          {user.email}
                        </div>
                      )}
                    </div>
                    {isSelected && (
                      <span style={{
                        color: 'white', background: roleCfg.color,
                        borderRadius: '50%', width: '22px', height: '22px',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '13px', flexShrink: 0,
                      }}>✓</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: '#ffebee', color: '#c62828',
                padding: '10px 14px', borderRadius: '8px',
                fontSize: '13px', marginBottom: '16px',
              }}>
                ⚠️ {error}
              </div>
            )}

            {/* Sign In button */}
            <button
              onClick={handleLogin}
              disabled={!selectedUserId || loading}
              style={{
                width: '100%', padding: '14px', borderRadius: '12px', border: 'none',
                background: selectedUserId
                  ? `linear-gradient(135deg, ${roleCfg.color}, #0d47a1)`
                  : '#e0e0e0',
                color: selectedUserId ? 'white' : '#999',
                fontSize: '16px', fontWeight: '600',
                cursor: selectedUserId ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
              }}
            >
              {loading
                ? '⏳ Signing in…'
                : selectedUser
                  ? `🔐 Sign In as ${selectedUser.name}`
                  : '🔐 Sign In'}
            </button>

            <p style={{ textAlign: 'center', fontSize: '11px', color: '#999', marginTop: '14px', marginBottom: 0 }}>
              Demo mode — no password required
            </p>
          </>
        )}
      </div>
    </div>
  );
}