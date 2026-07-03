const BASE_URL = 'http://localhost:5000/api';

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE_URL}${path}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

// Auth
export const login = (userId) => request('POST', '/auth/login', { userId });

// Users (Super Admin)
export const getUsers = () => request('GET', '/users');
export const createUser = (data) => request('POST', '/users', data);
export const updateUser = (id, data) => request('PATCH', `/users/${id}`, data);
export const deleteUser = (id) => request('DELETE', `/users/${id}`);

// Stages
export const getStages = () => request('GET', '/stages');

// Specializations
export const getSpecializations = () => request('GET', '/specializations');

// Patients
export const getPatients = () => request('GET', '/patients');
export const getPatient = (id) => request('GET', `/patients/${id}`);
export const registerPatient = (data) => request('POST', '/patients', data);
export const checkoutPatient = (id, notes) => request('POST', `/patients/${id}/checkout`, { notes });
export const addPatientNotes = (id, stageId, notes) => request('PATCH', `/patients/${id}/notes`, { stageId, notes });
export const skipStage = (id, stageId, reason) => request('POST', `/patients/${id}/skip-stage`, { stageId, reason });

// Alerts
export const getAlerts = () => request('GET', '/alerts');
export const createAlert = (data) => request('POST', '/alerts', data);
export const acknowledgeAlert = (id, acknowledgedBy) => request('PATCH', `/alerts/${id}/acknowledge`, { acknowledgedBy });
export const escalateAlert = (id) => request('PATCH', `/alerts/${id}/escalate`, {});

// Settings
export const getThresholds = () => request('GET', '/settings/thresholds');
export const updateThreshold = (stageId, minutes) => request('PUT', `/settings/thresholds/${stageId}`, { minutes });
export const updateAllThresholds = (data) => request('PUT', '/settings/thresholds', data);

// Reports
export const getReportSummary = () => request('GET', '/reports/summary');
export const getReportByStage = () => request('GET', '/reports/by-stage');