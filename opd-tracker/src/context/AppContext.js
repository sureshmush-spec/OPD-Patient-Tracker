import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as api from '../services/api';

const AppContext = createContext();

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [patients, setPatients] = useState([]);
  const [stages, setStages] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [thresholds, setThresholds] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(true);

  const stageOrder = [
    'registration', 'triage', 'consultation',
    'diagnostics', 'pharmacy', 'billing', 'discharge',
  ];

  // Load stages & thresholds on mount
  useEffect(() => {
    api.getStages()
      .then(setStages)
      .catch(() => setBackendOnline(false));
    api.getThresholds()
      .then(setThresholds)
      .catch(() => {});
  }, []);

  // Refresh patients & alerts
  const refreshData = useCallback(async () => {
    try {
      const [pts, alts] = await Promise.all([api.getPatients(), api.getAlerts()]);
      setPatients(pts);
      setAlerts(alts);
      setBackendOnline(true);
    } catch (e) {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      refreshData();
      const interval = setInterval(refreshData, 30000);
      return () => clearInterval(interval);
    }
  }, [currentUser, refreshData]);

  // ── Auth ──────────────────────────────────────────────────────────────────────
  const login = async (userId) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.login(userId);
      setCurrentUser(data.user || data);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setPatients([]);
    setAlerts([]);
  };

  // ── Patient actions ───────────────────────────────────────────────────────────
  const registerPatient = async (data) => {
    setLoading(true);
    try {
      const patient = await api.registerPatient(data);
      setPatients(prev => [patient, ...prev]);
      return patient;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const checkoutPatient = async (id, notes) => {
    try {
      const updated = await api.checkoutPatient(id, notes);
      setPatients(prev => prev.map(p => p.id === id ? updated : p));
      return updated;
    } catch (e) {
      setError(e.message);
      return null;
    }
  };

  // Aliases used by PatientDetailScreen
  const advanceStage = (patientId) => checkoutPatient(patientId, '');
  const dischargePatient = (patientId) => checkoutPatient(patientId, 'discharged');

  const addNotes = async (patientId, stageId, notes) => {
    try {
      const updated = await api.addPatientNotes(patientId, stageId, notes);
      setPatients(prev => prev.map(p => p.id === patientId ? updated : p));
      return updated;
    } catch (e) {
      setError(e.message);
      return null;
    }
  };

  const skipStage = async (patientId, stageId, reason) => {
    try {
      const updated = await api.skipStage(patientId, stageId, reason);
      setPatients(prev => prev.map(p => p.id === patientId ? updated : p));
      return updated;
    } catch (e) {
      setError(e.message);
      return null;
    }
  };

  // ── Alert actions ─────────────────────────────────────────────────────────────
  const acknowledgeAlert = async (alertId) => {
    try {
      await api.acknowledgeAlert(alertId, currentUser?.name);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, acknowledged: true } : a));
    } catch (e) {
      setError(e.message);
    }
  };

  const escalateAlert = async (alertId) => {
    try {
      await api.escalateAlert(alertId);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, escalated: true } : a));
    } catch (e) {
      setError(e.message);
    }
  };

  // ── Threshold update ──────────────────────────────────────────────────────────
  const updateThreshold = (stageId, minutes) => {
    const mins = parseInt(minutes, 10);
    setThresholds(prev => ({ ...prev, [stageId]: mins }));
    // Also keep the stages array in sync so getStageInfo returns the new threshold
    setStages(prev => prev.map(s => s.id === stageId ? { ...s, threshold: mins } : s));
  };

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const getStageInfo = (stageId) =>
    stages.find(s => s.id === stageId) ||
    { id: stageId, name: stageId, icon: '📋', color: '#666', threshold: 30 };

  const getPatientById = (id) => patients.find(p => p.id === id);

  const getElapsedMinutes = (patient) => {
    if (!patient) return 0;
    const currentStageData = patient.stages?.find(
      s => s.stageId === patient.currentStage && s.status === 'in_progress'
    );
    if (!currentStageData?.checkInTime) return 0;
    return Math.floor((Date.now() - currentStageData.checkInTime) / 60000);
  };

  const getThresholdForStage = (stageId) => thresholds[stageId] || 30;

  // ── Derived stats ─────────────────────────────────────────────────────────────
  const stats = {
    total: patients.length,
    active: patients.filter(p => p.status === 'in_progress').length,
    completed: patients.filter(p => p.status === 'completed').length,
    alerts: alerts.filter(a => !a.acknowledged).length,
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      patients,
      stages,
      stageOrder,
      alerts,
      thresholds,
      stats,
      loading,
      error,
      backendOnline,
      login,
      logout,
      refreshData,
      registerPatient,
      checkoutPatient,
      advanceStage,
      dischargePatient,
      addNotes,
      skipStage,
      acknowledgeAlert,
      escalateAlert,
      updateThreshold,
      getStageInfo,
      getPatientById,
      getElapsedMinutes,
      getThresholdForStage,
      setError,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}