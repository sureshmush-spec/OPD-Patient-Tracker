import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';

const ROLE_META = {
  opd_admin:    { label: 'OPD Admin',    icon: '🏥', color: '#1565C0', bg: '#E3F2FD' },
  doctor:       { label: 'Doctor',       icon: '👨‍⚕️', color: '#2E7D32', bg: '#E8F5E9' },
  nurse:        { label: 'Nurse',        icon: '👩‍⚕️', color: '#6A1B9A', bg: '#F3E5F5' },
  receptionist: { label: 'Receptionist', icon: '💁',  color: '#E65100', bg: '#FFF3E0' },
  pharmacist:   { label: 'Pharmacist',   icon: '💊',  color: '#00695C', bg: '#E0F2F1' },
};

const CREATABLE_ROLES = Object.keys(ROLE_META);

function RoleBadge({ role }) {
  if (role === 'super_admin') {
    return (
      <span style={{ background: '#FFF8E1', color: '#F57F17', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>
        🔑 Super Admin
      </span>
    );
  }
  const m = ROLE_META[role];
  if (!m) return <span style={{ background: '#F3F4F6', color: '#6B7280', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>{role}</span>;
  return (
    <span style={{ background: m.bg, color: m.color, fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>
      {m.icon} {m.label}
    </span>
  );
}

export default function SettingsScreen() {
  const { currentUser, logout, stages, thresholds: ctxThresholds, updateThreshold } = useApp();
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isAdmin = isSuperAdmin || currentUser?.role === 'opd_admin';

  // ── Threshold state ──────────────────────────────────────────────────────────
  const [localThresholds, setLocalThresholds] = useState({});
  const [savingStage, setSavingStage] = useState(null);
  const [savedStages, setSavedStages] = useState({});
  const [thresholdError, setThresholdError] = useState(null);
  const [savingAll, setSavingAll] = useState(false);
  const [allSaved, setAllSaved] = useState(false);

  // Sync local state whenever context thresholds change
  useEffect(() => {
    if (ctxThresholds && Object.keys(ctxThresholds).length > 0) {
      setLocalThresholds({ ...ctxThresholds });
    }
  }, [ctxThresholds]);

  const handleThresholdChange = (stageId, val) => {
    setThresholdError(null);
    setLocalThresholds(prev => ({ ...prev, [stageId]: val }));
  };

  const handleSaveOne = async (stageId) => {
    const mins = parseInt(localThresholds[stageId], 10);
    if (isNaN(mins) || mins < 1 || mins > 999) {
      setThresholdError(`Invalid value for "${stageId}" — must be 1–999 minutes`);
      return;
    }
    setThresholdError(null);
    setSavingStage(stageId);
    try {
      await api.updateThreshold(stageId, mins);
      updateThreshold(stageId, mins);
      setSavedStages(prev => ({ ...prev, [stageId]: true }));
      setTimeout(() => setSavedStages(prev => {
        const n = { ...prev };
        delete n[stageId];
        return n;
      }), 2500);
    } catch (e) {
      setThresholdError('Save failed: ' + e.message);
    } finally {
      setSavingStage(null);
    }
  };

  const handleSaveAll = async () => {
    // Validate all
    for (const s of (stages || [])) {
      const mins = parseInt(localThresholds[s.id], 10);
      if (isNaN(mins) || mins < 1 || mins > 999) {
        setThresholdError(`Invalid value for "${s.name}" — must be 1–999 minutes`);
        return;
      }
    }
    setThresholdError(null);
    setSavingAll(true);
    try {
      const payload = {};
      (stages || []).forEach(s => { payload[s.id] = parseInt(localThresholds[s.id], 10); });
      await api.updateAllThresholds(payload);
      Object.entries(payload).forEach(([stageId, mins]) => updateThreshold(stageId, mins));
      setAllSaved(true);
      setTimeout(() => setAllSaved(false), 3000);
    } catch (e) {
      setThresholdError('Save all failed: ' + e.message);
    } finally {
      setSavingAll(false);
    }
  };

  // ── User management state ────────────────────────────────────────────────────
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [form, setForm] = useState({ name: '', role: 'doctor', email: '', phone: '', specialization: 'General Medicine' });
  const [specializations, setSpecializations] = useState([]);
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    api.getSpecializations().then(setSpecializations).catch(() => {});
  }, []);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (e) {
      setUsersError('Failed to load users: ' + e.message);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperAdmin) loadUsers();
  }, [isSuperAdmin, loadUsers]);

  const openAdd = () => {
    setForm({ name: '', role: 'doctor', email: '', phone: '', specialization: 'General Medicine' });
    setFormError(null);
    setEditUser(null);
    setShowForm(true);
  };

  const openEdit = (u) => {
    setForm({ name: u.name, role: u.role, email: u.email || '', phone: u.phone || '', specialization: u.specialization || 'General Medicine' });
    setFormError(null);
    setEditUser(u);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditUser(null);
    setFormError(null);
  };

  const handleFormSubmit = async () => {
    if (!form.name.trim()) { setFormError('Name is required'); return; }
    setFormSaving(true);
    setFormError(null);
    try {
      if (editUser) {
        const updated = await api.updateUser(editUser.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          ...(editUser.role === 'doctor' ? { specialization: form.specialization } : {}),
        });
        setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      } else {
        const created = await api.createUser({
          name: form.name.trim(),
          role: form.role,
          email: form.email.trim(),
          phone: form.phone.trim(),
          ...(form.role === 'doctor' ? { specialization: form.specialization } : {}),
        });
        setUsers(prev => [...prev, created]);
      }
      closeForm();
    } catch (e) {
      setFormError(e.message);
    } finally {
      setFormSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    try {
      const updated = await api.updateUser(u.id, { active: !u.active });
      setUsers(prev => prev.map(x => x.id === updated.id ? updated : x));
    } catch (e) {
      alert('Failed: ' + e.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      setDeleteConfirm(null);
    } catch (e) {
      alert('Delete failed: ' + e.message);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="screen" style={{ paddingBottom: 80 }}>

      {/* ── Header ── */}
      <div className="header">
        <div className="header-left">
          <div>
            <div className="header-title">⚙️ Settings</div>
            <div className="header-subtitle">System Configuration</div>
          </div>
        </div>
      </div>

      {/* ── Account ── */}
      <div className="section">
        <div className="section-title">Account</div>
        <div className="card">
          <div className="settings-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: '#E3F2FD',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
              }}>
                {currentUser?.role === 'super_admin' ? '🔑' : ROLE_META[currentUser?.role]?.icon || '👤'}
              </div>
              <div>
                <div className="settings-label">{currentUser?.name}</div>
                <div className="settings-value">{currentUser?.email || currentUser?.role?.replace(/_/g, ' ')}</div>
              </div>
            </div>
            <RoleBadge role={currentUser?.role} />
          </div>
          <div
            className="settings-item"
            style={{ cursor: 'pointer', borderBottom: 'none' }}
            onClick={logout}
          >
            <div className="settings-label" style={{ color: '#F44336' }}>🚪 Logout</div>
            <span style={{ color: '#9CA3AF', fontSize: 18 }}>›</span>
          </div>
        </div>
      </div>

      {/* ── Stage Time Thresholds ── */}
      {isAdmin && (
        <div className="section" style={{ paddingTop: 0 }}>

          {/* Section header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <div className="section-title" style={{ marginBottom: 2 }}>⏱️ Stage Time Thresholds</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>
                {isSuperAdmin
                  ? 'Edit alert limits for each stage, then save'
                  : 'View-only — Super Admin can edit'}
              </div>
            </div>
            {isSuperAdmin && (
              <button
                onClick={handleSaveAll}
                disabled={savingAll}
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: allSaved
                    ? '#4CAF50'
                    : 'linear-gradient(135deg, #1a237e, #0d47a1)',
                  color: 'white',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: savingAll ? 'not-allowed' : 'pointer',
                  opacity: savingAll ? 0.7 : 1,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  marginLeft: 10,
                }}
              >
                {savingAll ? '⏳ Saving…' : allSaved ? '✅ All Saved!' : '💾 Save All'}
              </button>
            )}
          </div>

          {/* Error banner */}
          {thresholdError && (
            <div style={{
              background: '#FFEBEE', color: '#C62828',
              padding: '10px 14px', borderRadius: 10,
              fontSize: 12, marginBottom: 10,
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <span style={{ flexShrink: 0 }}>⚠️</span>
              <span style={{ flex: 1 }}>{thresholdError}</span>
              <button
                onClick={() => setThresholdError(null)}
                style={{ background: 'none', border: 'none', color: '#C62828', cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 0 }}
              >✕</button>
            </div>
          )}

          {/* Threshold rows */}
          <div className="card" style={{ overflow: 'hidden' }}>
            {(stages || []).length === 0 && (
              <div style={{ padding: 20, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
                Loading stages…
              </div>
            )}
            {(stages || []).map((s, i) => {
              const isLast = i === (stages.length - 1);
              const isSaving = savingStage === s.id;
              const isSaved = !!savedStages[s.id];
              const currentVal = localThresholds[s.id] !== undefined
                ? localThresholds[s.id]
                : (ctxThresholds[s.id] ?? s.threshold ?? 30);
              const originalVal = ctxThresholds[s.id] ?? s.threshold ?? 30;
              const isDirty = parseInt(currentVal, 10) !== parseInt(originalVal, 10);

              return (
                <div
                  key={s.id}
                  style={{
                    padding: '14px 16px',
                    borderBottom: isLast ? 'none' : '1px solid #F3F4F6',
                    background: isSaved ? '#F0FFF4' : (isDirty && isSuperAdmin ? '#FFFDE7' : 'white'),
                    transition: 'background 0.4s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>

                    {/* Left: stage icon + name */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                        background: (s.color || '#2196F3') + '22',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
                      }}>
                        {s.icon}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 14, color: '#1F2937' }}>{s.name}</div>
                        <div style={{ fontSize: 11, marginTop: 2 }}>
                          {isSaved
                            ? <span style={{ color: '#4CAF50', fontWeight: 600 }}>✓ Saved</span>
                            : isDirty && isSuperAdmin
                              ? <span style={{ color: '#F59E0B', fontWeight: 600 }}>● Unsaved change</span>
                              : <span style={{ color: '#9CA3AF' }}>Alert after {originalVal} min</span>
                          }
                        </div>
                      </div>
                    </div>

                    {/* Right: input + save button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <input
                        type="number"
                        min="1"
                        max="999"
                        value={currentVal}
                        disabled={!isSuperAdmin}
                        onChange={e => handleThresholdChange(s.id, e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && isSuperAdmin && handleSaveOne(s.id)}
                        style={{
                          width: 64,
                          padding: '7px 8px',
                          borderRadius: 8,
                          border: isDirty && isSuperAdmin
                            ? '2px solid #F59E0B'
                            : isSaved
                              ? '2px solid #4CAF50'
                              : '1.5px solid #E5E7EB',
                          fontSize: 14,
                          fontWeight: 700,
                          textAlign: 'center',
                          color: '#1F2937',
                          background: !isSuperAdmin ? '#F9FAFB' : 'white',
                          outline: 'none',
                          cursor: !isSuperAdmin ? 'not-allowed' : 'text',
                        }}
                      />
                      <span style={{ fontSize: 12, color: '#6B7280', fontWeight: 500 }}>min</span>
                      {isSuperAdmin && (
                        <button
                          onClick={() => handleSaveOne(s.id)}
                          disabled={isSaving || !isDirty}
                          style={{
                            padding: '7px 12px',
                            borderRadius: 8,
                            border: 'none',
                            background: isSaved
                              ? '#4CAF50'
                              : isDirty
                                ? '#1a237e'
                                : '#E5E7EB',
                            color: isDirty || isSaved ? 'white' : '#9CA3AF',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: (isSaving || !isDirty) ? 'not-allowed' : 'pointer',
                            minWidth: 52,
                            transition: 'all 0.2s',
                          }}
                        >
                          {isSaving ? '⏳' : isSaved ? '✓' : 'Save'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Help text */}
          {isSuperAdmin && (
            <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 8, textAlign: 'center' }}>
              💡 Edit a value and press Save, or use "Save All" to update all at once
            </div>
          )}
        </div>
      )}

      {/* ── User Management (Super Admin only) ── */}
      {isSuperAdmin && (
        <div className="section" style={{ paddingTop: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div className="section-title" style={{ marginBottom: 0 }}>👥 User Management</div>
            <button
              onClick={openAdd}
              style={{
                padding: '7px 14px', borderRadius: 10, border: 'none',
                background: 'linear-gradient(135deg, #1a237e, #0d47a1)',
                color: 'white', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              }}
            >
              + Add User
            </button>
          </div>

          {usersError && (
            <div style={{ background: '#FFEBEE', color: '#C62828', padding: '10px 14px', borderRadius: 10, fontSize: 12, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ flex: 1 }}>⚠️ {usersError}</span>
              <button onClick={loadUsers} style={{ background: 'none', border: 'none', color: '#C62828', cursor: 'pointer', textDecoration: 'underline', fontSize: 12 }}>Retry</button>
            </div>
          )}

          {usersLoading ? (
            <div style={{ textAlign: 'center', padding: 24, color: '#9CA3AF' }}>Loading users…</div>
          ) : (
            <div className="card">
              {users.map((u, i) => (
                <div
                  key={u.id}
                  style={{
                    padding: '12px 16px',
                    borderBottom: i < users.length - 1 ? '1px solid #F3F4F6' : 'none',
                    opacity: u.active === false ? 0.55 : 1,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
                        background: u.role === 'super_admin' ? '#FFF8E1' : (ROLE_META[u.role]?.bg || '#F3F4F6'),
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
                      }}>
                        {u.role === 'super_admin' ? '🔑' : ROLE_META[u.role]?.icon || '👤'}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {u.name}
                          {u.active === false && (
                            <span style={{ fontSize: 10, background: '#F3F4F6', color: '#9CA3AF', padding: '1px 6px', borderRadius: 10, fontWeight: 600 }}>
                              INACTIVE
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                          {u.email || '—'}{u.phone ? ' · ' + u.phone : ''}
                        </div>
                        {u.role === 'doctor' && u.specialization && (
                          <div style={{ marginTop: 3 }}>
                            <span style={{
                              fontSize: 11, fontWeight: 600,
                              background: '#E8F5E9', color: '#2E7D32',
                              padding: '2px 8px', borderRadius: 20,
                            }}>
                              🩺 {u.specialization}
                            </span>
                          </div>
                        )}
                        <div style={{ marginTop: 4 }}>
                          <RoleBadge role={u.role} />
                        </div>
                      </div>
                    </div>

                    {u.role !== 'super_admin' && (
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button
                          onClick={() => openEdit(u)}
                          title="Edit"
                          style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #E5E7EB', background: 'white', cursor: 'pointer', fontSize: 14 }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleToggleActive(u)}
                          title={u.active === false ? 'Activate' : 'Deactivate'}
                          style={{
                            padding: '6px 10px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700,
                            background: u.active === false ? '#E8F5E9' : '#FFF3E0',
                            color: u.active === false ? '#2E7D32' : '#E65100',
                          }}
                        >
                          {u.active === false ? '✅ Enable' : '⏸ Disable'}
                        </button>
                        {deleteConfirm === u.id ? (
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              onClick={() => handleDelete(u.id)}
                              style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: '#F44336', color: 'white', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #E5E7EB', background: 'white', cursor: 'pointer', fontSize: 11 }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(u.id)}
                            title="Delete"
                            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #FFCDD2', background: '#FFF5F5', color: '#F44336', cursor: 'pointer', fontSize: 14 }}
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {users.length === 0 && (
                <div style={{ padding: 24, textAlign: 'center', color: '#9CA3AF', fontSize: 13 }}>
                  No users found
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── About ── */}
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="section-title">About</div>
        <div className="card">
          <div className="settings-item">
            <div className="settings-label">App Version</div>
            <div className="settings-value">1.0.0</div>
          </div>
          <div className="settings-item">
            <div className="settings-label">Hospital</div>
            <div className="settings-value">City General Hospital</div>
          </div>
          <div className="settings-item" style={{ borderBottom: 'none' }}>
            <div className="settings-label">Department</div>
            <div className="settings-value">OPD</div>
          </div>
        </div>
      </div>

      {/* ── Add / Edit User Modal ── */}
      {showForm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 500, display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        }}>
          <div style={{
            background: 'white', borderRadius: '20px 20px 0 0',
            width: '100%', maxWidth: 430,
            padding: '24px 20px 0',
            paddingBottom: 'calc(62px + 16px)',
            maxHeight: '85vh', overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
                {editUser ? '✏️ Edit User' : '➕ Add New User'}
              </h2>
              <button
                onClick={closeForm}
                style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#9CA3AF', lineHeight: 1 }}
              >✕</button>
            </div>

            {formError && (
              <div style={{ background: '#FFEBEE', color: '#C62828', padding: '10px 12px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                ⚠️ {formError}
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Full Name *</label>
              <input
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #E5E7EB', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
                placeholder="e.g. Dr. Priya Sharma"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>

            {!editUser && (
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Role *</label>
                <select
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #E5E7EB', fontSize: 14, boxSizing: 'border-box', background: 'white', outline: 'none' }}
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                >
                  {CREATABLE_ROLES.map(r => (
                    <option key={r} value={r}>{ROLE_META[r].icon} {ROLE_META[r].label}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email</label>
              <input
                type="email"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #E5E7EB', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
                placeholder="e.g. doctor@hospital.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              />
            </div>

            <div style={{ marginBottom: (form.role === 'doctor' || (editUser && editUser.role === 'doctor')) ? 14 : 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Phone</label>
              <input
                type="tel"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #E5E7EB', fontSize: 14, boxSizing: 'border-box', outline: 'none' }}
                placeholder="e.g. 9876543210"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              />
            </div>

            {/* Specialization — only for doctor role */}
            {(form.role === 'doctor' || (editUser && editUser.role === 'doctor')) && (
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                  🩺 Specialization *
                </label>
                <select
                  style={{
                    width: '100%', padding: '10px 12px', borderRadius: 10,
                    border: '1.5px solid #4CAF50', fontSize: 14,
                    boxSizing: 'border-box', background: 'white', outline: 'none',
                    color: '#1F2937',
                  }}
                  value={form.specialization}
                  onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))}
                >
                  {(specializations.length > 0
                    ? specializations
                    : ['General Medicine', 'Cardiology', 'Orthopedics', 'Pediatrics',
                       'Gynecology', 'Dermatology', 'ENT', 'Ophthalmology', 'Neurology',
                       'Psychiatry', 'Oncology', 'Urology', 'Gastroenterology', 'Pulmonology',
                       'Endocrinology', 'Nephrology', 'Rheumatology', 'General Surgery', 'Emergency Medicine']
                  ).map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={closeForm}
                style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid #E5E7EB', background: 'white', fontSize: 14, cursor: 'pointer', fontWeight: 600 }}
              >
                Cancel
              </button>
              <button
                onClick={handleFormSubmit}
                disabled={formSaving}
                style={{
                  flex: 2, padding: '12px', borderRadius: 12, border: 'none',
                  background: 'linear-gradient(135deg, #1a237e, #0d47a1)',
                  color: 'white', fontSize: 14, fontWeight: 700,
                  cursor: formSaving ? 'not-allowed' : 'pointer',
                  opacity: formSaving ? 0.7 : 1,
                }}
              >
                {formSaving ? '⏳ Saving…' : editUser ? '✓ Update User' : '➕ Create User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
