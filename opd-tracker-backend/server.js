const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// ─── PERSISTENCE ──────────────────────────────────────────────────────────────
const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      console.log('Loaded persisted data from data.json');
      return parsed;
    }
  } catch (err) {
    console.error('Failed to load data.json, starting fresh:', err.message);
  }
  return null;
}

function saveData() {
  try {
    fs.writeFileSync(
      DATA_FILE,
      JSON.stringify({ users, patients, alerts, thresholds, tokenCounter }, null, 2),
      'utf8'
    );
  } catch (err) {
    console.error('Failed to save data.json:', err.message);
  }
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const STAGES = [
  { id: 'registration', name: 'Registration', icon: '📋', color: '#2196F3', threshold: 15 },
  { id: 'triage',       name: 'Triage',        icon: '🩺', color: '#9C27B0', threshold: 10 },
  { id: 'consultation', name: 'Consultation',  icon: '👨‍⚕️', color: '#4CAF50', threshold: 30 },
  { id: 'diagnostics',  name: 'Diagnostics',   icon: '🔬', color: '#FF9800', threshold: 45 },
  { id: 'pharmacy',     name: 'Pharmacy',      icon: '💊', color: '#00BCD4', threshold: 20 },
  { id: 'billing',      name: 'Billing',       icon: '💳', color: '#607D8B', threshold: 15 },
  { id: 'discharge',    name: 'Discharge',     icon: '🏠', color: '#8BC34A', threshold: 10 },
];

const STAGE_ORDER = STAGES.map(s => s.id);

const ROLE_PERMISSIONS = {
  super_admin:  ['all'],
  opd_admin:    ['patients', 'alerts', 'reports', 'settings'],
  doctor:       ['patients', 'consultation'],
  nurse:        ['patients', 'triage'],
  receptionist: ['patients', 'registration'],
  pharmacist:   ['patients', 'pharmacy'],
};

const DOCTOR_SPECIALIZATIONS = [
  'General Medicine', 'Cardiology', 'Orthopedics', 'Pediatrics',
  'Gynecology', 'Dermatology', 'ENT', 'Ophthalmology', 'Neurology',
  'Psychiatry', 'Oncology', 'Urology', 'Gastroenterology', 'Pulmonology',
  'Endocrinology', 'Nephrology', 'Rheumatology', 'General Surgery', 'Emergency Medicine',
];

const DEFAULT_USERS = [
  { id: 'u1', name: 'Dr. Admin',     role: 'super_admin',  email: 'admin@hospital.com',     phone: '9000000001', active: true, createdAt: Date.now() },
  { id: 'u2', name: 'OPD Manager',   role: 'opd_admin',    email: 'opdmgr@hospital.com',    phone: '9000000002', active: true, createdAt: Date.now() },
  { id: 'u3', name: 'Dr. Smith',     role: 'doctor',       email: 'drsmith@hospital.com',   phone: '9000000003', active: true, specialization: 'General Medicine',  createdAt: Date.now() },
  { id: 'u4', name: 'Nurse Johnson', role: 'nurse',        email: 'nurse.j@hospital.com',   phone: '9000000004', active: true, createdAt: Date.now() },
  { id: 'u5', name: 'Receptionist',  role: 'receptionist', email: 'reception@hospital.com', phone: '9000000005', active: true, createdAt: Date.now() },
  { id: 'u6', name: 'Pharmacist',    role: 'pharmacist',   email: 'pharma@hospital.com',    phone: '9000000006', active: true, createdAt: Date.now() },
];

// ─── IN-MEMORY STORE ──────────────────────────────────────────────────────────
const saved = loadData();
let users        = saved?.users        || DEFAULT_USERS;
let patients     = saved?.patients     || [];
let alerts       = saved?.alerts       || [];
let thresholds   = saved?.thresholds   || {};
let tokenCounter = saved?.tokenCounter || 0;

// Ensure every stage has a threshold entry
STAGES.forEach(s => { if (thresholds[s.id] === undefined) thresholds[s.id] = s.threshold; });

// Backfill specialization for existing doctor users that don't have it
users.forEach(u => {
  if (u.role === 'doctor' && !u.specialization) {
    u.specialization = 'General Medicine';
  }
});

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function nextToken() {
  tokenCounter += 1;
  return 'T' + String(tokenCounter).padStart(3, '0');
}

function checkAndCreateAlerts(patient) {
  const now = Date.now();
  const stageData = patient.stages.find(
    s => s.stageId === patient.currentStage && s.status === 'in_progress'
  );
  if (!stageData || !stageData.checkInTime) return;
  const elapsed = (now - stageData.checkInTime) / 60000;
  const threshold = thresholds[patient.currentStage] || 30;
  if (elapsed > threshold) {
    const existing = alerts.find(
      a => a.patientId === patient.id && a.stageId === patient.currentStage && !a.acknowledged
    );
    if (!existing) {
      alerts.push({
        id: 'A' + uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase(),
        patientId: patient.id,
        patientName: patient.name,
        patientToken: patient.token,
        stageId: patient.currentStage,
        stageName: STAGES.find(s => s.id === patient.currentStage)?.name || patient.currentStage,
        elapsedMinutes: Math.round(elapsed),
        threshold,
        priority: patient.priority,
        acknowledged: false,
        escalated: false,
        createdAt: now,
      });
      saveData();
    }
  }
}

// ─── AUTH ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const { userId, role } = req.body;
  let user;
  if (userId) {
    user = users.find(u => u.id === userId && u.active !== false);
  } else if (role) {
    user = users.find(u => u.role === role && u.active !== false);
  }
  if (!user) return res.status(404).json({ error: 'User not found or inactive' });
  res.json({ user, token: 'mock-jwt-' + user.id });
});

// ─── STAGES ───────────────────────────────────────────────────────────────────
app.get('/api/stages', (req, res) => {
  res.json(STAGES.map(s => ({ ...s, threshold: thresholds[s.id] ?? s.threshold })));
});

// ─── SPECIALIZATIONS ──────────────────────────────────────────────────────────
app.get('/api/specializations', (req, res) => {
  res.json(DOCTOR_SPECIALIZATIONS);
});

// ─── USERS ────────────────────────────────────────────────────────────────────
app.get('/api/users', (req, res) => {
  res.json(users);
});

app.post('/api/users', (req, res) => {
  const { name, role, email, phone, specialization } = req.body;
  if (!name || !role) {
    return res.status(400).json({ error: 'name and role are required' });
  }
  if (!ROLE_PERMISSIONS[role]) {
    return res.status(400).json({ error: 'Invalid role. Valid roles: ' + Object.keys(ROLE_PERMISSIONS).join(', ') });
  }
  if (role === 'super_admin') {
    return res.status(403).json({ error: 'Cannot create additional super_admin users' });
  }
  const newUser = {
    id: 'u' + uuidv4().replace(/-/g, '').substring(0, 8),
    name,
    role,
    email: email || '',
    phone: phone || '',
    active: true,
    createdAt: Date.now(),
  };
  if (role === 'doctor') {
    newUser.specialization = specialization || 'General Medicine';
  }
  users.push(newUser);
  saveData();
  res.status(201).json(newUser);
});

app.patch('/api/users/:id', (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'super_admin') {
    return res.status(403).json({ error: 'Cannot modify super_admin user' });
  }
  const { name, email, phone, active, specialization } = req.body;
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (active !== undefined) user.active = Boolean(active);
  if (specialization !== undefined && user.role === 'doctor') user.specialization = specialization;
  saveData();
  res.json(user);
});

app.delete('/api/users/:id', (req, res) => {
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });
  if (users[idx].role === 'super_admin') {
    return res.status(403).json({ error: 'Cannot delete super_admin user' });
  }
  const removed = users.splice(idx, 1)[0];
  saveData();
  res.json({ message: 'User deleted', user: removed });
});

// ─── THRESHOLDS ───────────────────────────────────────────────────────────────
app.get('/api/settings/thresholds', (req, res) => {
  res.json(thresholds);
});

app.put('/api/settings/thresholds/:stageId', (req, res) => {
  const { stageId } = req.params;
  const { minutes } = req.body;
  if (!STAGES.find(s => s.id === stageId)) {
    return res.status(404).json({ error: 'Stage not found' });
  }
  const mins = parseInt(minutes);
  if (isNaN(mins) || mins < 1 || mins > 999) {
    return res.status(400).json({ error: 'minutes must be between 1 and 999' });
  }
  thresholds[stageId] = mins;
  saveData();
  res.json({ stageId, minutes: thresholds[stageId] });
});

app.put('/api/settings/thresholds', (req, res) => {
  const updates = req.body;
  const errors = [];
  Object.entries(updates).forEach(([stageId, minutes]) => {
    if (!STAGES.find(s => s.id === stageId)) {
      errors.push('Unknown stage: ' + stageId);
      return;
    }
    const mins = parseInt(minutes);
    if (!isNaN(mins) && mins >= 1) thresholds[stageId] = mins;
  });
  if (errors.length) return res.status(400).json({ error: errors.join('; ') });
  saveData();
  res.json(thresholds);
});

// ─── PATIENTS ─────────────────────────────────────────────────────────────────
app.get('/api/patients', (req, res) => {
  patients.filter(p => p.status === 'in_progress').forEach(checkAndCreateAlerts);
  res.json([...patients].sort((a, b) => b.registeredAt - a.registeredAt));
});

app.get('/api/patients/:id', (req, res) => {
  const p = patients.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Patient not found' });
  res.json(p);
});

app.post('/api/patients', (req, res) => {
  const { name, age, gender, phone, address, chiefComplaint, priority, visitType, assignedDoctor, consentGiven } = req.body;
  if (!name || !age || !phone || !chiefComplaint) {
    return res.status(400).json({ error: 'Missing required fields: name, age, phone, chiefComplaint' });
  }
  const id = 'P' + uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase();
  const token = nextToken();
  const now = Date.now();
  const stageList = STAGE_ORDER.map((stageId, idx) => ({
    stageId,
    status: idx === 0 ? 'in_progress' : 'pending',
    checkInTime: idx === 0 ? now : null,
    checkOutTime: null,
    durationMinutes: null,
    breached: false,
    notes: '',
    skipReason: '',
  }));
  const patient = {
    id, token, name,
    age: parseInt(age),
    gender: gender || 'Male',
    phone,
    address: address || '',
    chiefComplaint,
    priority: priority || 'normal',
    visitType: visitType || 'OPD',
    assignedDoctor: assignedDoctor || '',
    status: 'in_progress',
    currentStage: 'registration',
    consentGiven: consentGiven || false,
    registeredAt: now,
    stages: stageList,
  };
  patients.push(patient);
  saveData();
  res.status(201).json(patient);
});

app.post('/api/patients/:id/checkout', (req, res) => {
  const { notes } = req.body;
  const patient = patients.find(p => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  const now = Date.now();
  const currentIdx = STAGE_ORDER.indexOf(patient.currentStage);
  const stageData = patient.stages.find(
    s => s.stageId === patient.currentStage && s.status === 'in_progress'
  );
  if (!stageData) return res.status(400).json({ error: 'No active stage found' });
  stageData.status = 'completed';
  stageData.checkOutTime = now;
  stageData.durationMinutes = Math.round((now - stageData.checkInTime) / 60000);
  stageData.breached = stageData.durationMinutes > (thresholds[patient.currentStage] || 30);
  stageData.notes = notes || '';
  const nextIdx = patient.stages.findIndex((s, i) => i > currentIdx && s.status === 'pending');
  if (nextIdx !== -1) {
    patient.stages[nextIdx].status = 'in_progress';
    patient.stages[nextIdx].checkInTime = now;
    patient.currentStage = patient.stages[nextIdx].stageId;
  } else {
    patient.status = 'completed';
    patient.currentStage = 'discharged';
    patient.completedAt = now;
  }
  saveData();
  res.json(patient);
});

app.post('/api/patients/:id/skip-stage', (req, res) => {
  const { stageId, reason } = req.body;
  const patient = patients.find(p => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  const stage = patient.stages.find(s => s.stageId === stageId);
  if (!stage) return res.status(400).json({ error: 'Stage not found' });
  stage.status = 'skipped';
  stage.skipReason = reason || 'No reason provided';
  saveData();
  res.json(patient);
});

app.patch('/api/patients/:id/notes', (req, res) => {
  const { stageId, notes } = req.body;
  const patient = patients.find(p => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  const stage = patient.stages.find(s => s.stageId === stageId);
  if (stage) stage.notes = notes;
  saveData();
  res.json(patient);
});

app.delete('/api/patients/:id', (req, res) => {
  const idx = patients.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Patient not found' });
  patients.splice(idx, 1);
  saveData();
  res.status(204).send();
});

// ─── ALERTS ───────────────────────────────────────────────────────────────────
app.get('/api/alerts', (req, res) => {
  res.json([...alerts].sort((a, b) => b.createdAt - a.createdAt));
});

app.patch('/api/alerts/:id/acknowledge', (req, res) => {
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  alert.acknowledged = true;
  alert.acknowledgedBy = req.body.acknowledgedBy || 'Staff';
  alert.acknowledgedAt = Date.now();
  saveData();
  res.json(alert);
});

app.patch('/api/alerts/:id/escalate', (req, res) => {
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alert not found' });
  alert.escalated = true;
  saveData();
  res.json(alert);
});

// ─── REPORTS ──────────────────────────────────────────────────────────────────
app.get('/api/reports/summary', (req, res) => {
  const total = patients.length;
  const completed = patients.filter(p => p.status === 'completed').length;
  const active = patients.filter(p => p.status === 'in_progress').length;
  const completedPatients = patients.filter(p => p.status === 'completed' && p.completedAt);
  const avgVisitTime = completedPatients.length > 0
    ? Math.round(completedPatients.reduce((sum, p) => sum + (p.completedAt - p.registeredAt) / 60000, 0) / completedPatients.length)
    : 0;
  res.json({
    total, completed, active, avgVisitTime,
    pendingAlerts: alerts.filter(a => !a.acknowledged).length,
  });
});

app.get('/api/reports/by-stage', (req, res) => {
  const result = STAGES.map(stage => {
    const stageLogs = patients.flatMap(p =>
      p.stages.filter(s => s.stageId === stage.id && s.durationMinutes !== null)
    );
    const avg = stageLogs.length > 0
      ? Math.round(stageLogs.reduce((s, l) => s + l.durationMinutes, 0) / stageLogs.length)
      : 0;
    const breaches = stageLogs.filter(s => s.breached).length;
    return {
      stageId: stage.id,
      stageName: stage.name,
      icon: stage.icon,
      avgMinutes: avg,
      threshold: thresholds[stage.id] || stage.threshold,
      breaches,
      count: stageLogs.length,
    };
  });
  res.json(result);
});

// ─── DATA MANAGEMENT ──────────────────────────────────────────────────────────
app.delete('/api/admin/clear-patients', (req, res) => {
  patients = [];
  alerts = [];
  tokenCounter = 0;
  saveData();
  res.json({ message: 'All patient data cleared' });
});

app.get('/api/admin/export', (req, res) => {
  res.setHeader('Content-Disposition', 'attachment; filename="opd-data-export.json"');
  res.json({ users, patients, alerts, thresholds, tokenCounter, exportedAt: new Date().toISOString() });
});

// ─── BACKGROUND ALERT JOB ─────────────────────────────────────────────────────
setInterval(() => {
  patients.filter(p => p.status === 'in_progress').forEach(checkAndCreateAlerts);
}, 60000);

// ─── START ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('OPD Tracker Backend running on port ' + PORT);
  console.log('Users: ' + users.length + ' | Patients: ' + patients.length + ' | Stages: ' + STAGES.length);
  console.log('Data file: ' + DATA_FILE);
});