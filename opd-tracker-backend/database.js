const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'opd.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Schema ───────────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    pin TEXT,
    created_at INTEGER DEFAULT (strftime('%s','now') * 1000)
  );

  CREATE TABLE IF NOT EXISTS stages (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT,
    color TEXT,
    description TEXT,
    role TEXT,
    sort_order INTEGER
  );

  CREATE TABLE IF NOT EXISTS threshold_settings (
    stage_id TEXT PRIMARY KEY,
    minutes INTEGER NOT NULL DEFAULT 30,
    FOREIGN KEY (stage_id) REFERENCES stages(id)
  );

  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    name TEXT NOT NULL,
    age INTEGER,
    gender TEXT DEFAULT 'Male',
    phone TEXT,
    address TEXT,
    chief_complaint TEXT,
    priority TEXT DEFAULT 'normal',
    visit_type TEXT DEFAULT 'OPD',
    status TEXT DEFAULT 'in_progress',
    current_stage TEXT,
    consent_given INTEGER DEFAULT 0,
    registered_at INTEGER DEFAULT (strftime('%s','now') * 1000),
    FOREIGN KEY (current_stage) REFERENCES stages(id)
  );

  CREATE TABLE IF NOT EXISTS patient_stages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id TEXT NOT NULL,
    stage_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    check_in_time INTEGER,
    check_out_time INTEGER,
    duration_minutes INTEGER,
    breached INTEGER DEFAULT 0,
    notes TEXT,
    assigned_to TEXT,
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (stage_id) REFERENCES stages(id)
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    stage_id TEXT NOT NULL,
    stage_name TEXT NOT NULL,
    message TEXT NOT NULL,
    sent_at INTEGER DEFAULT (strftime('%s','now') * 1000),
    acknowledged INTEGER DEFAULT 0,
    acknowledged_at INTEGER,
    acknowledged_by TEXT,
    escalated INTEGER DEFAULT 0,
    FOREIGN KEY (patient_id) REFERENCES patients(id)
  );
`);

// ─── Seed Data ────────────────────────────────────────────────────────────────

function seedIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (userCount > 0) return;

  console.log('Seeding database with initial data...');

  // Users
  const insertUser = db.prepare('INSERT INTO users (id, name, role, pin) VALUES (?, ?, ?, ?)');
  const users = [
    ['u1', 'Dr. Admin Singh', 'super_admin', '0000'],
    ['u2', 'OPD Manager Priya', 'opd_admin', '1111'],
    ['u3', 'Receptionist Ravi', 'receptionist', '2222'],
    ['u4', 'Nurse Anita', 'nurse', '3333'],
    ['u5', 'Dr. Sharma', 'doctor', '4444'],
    ['u6', 'Pharmacist Mohan', 'pharmacist', '5555'],
  ];
  users.forEach((u) => insertUser.run(...u));

  // Stages
  const insertStage = db.prepare('INSERT INTO stages (id, name, icon, color, description, role, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const stages = [
    ['registration', 'Registration', '📋', '#2196F3', 'Patient check-in and data entry', 'receptionist', 1],
    ['triage', 'Triage', '🩺', '#9C27B0', 'Vital signs and initial assessment', 'nurse', 2],
    ['consultation', 'Consultation', '👨‍⚕️', '#4CAF50', 'Doctor examination and diagnosis', 'doctor', 3],
    ['diagnostics', 'Diagnostics', '🔬', '#FF9800', 'Lab tests and imaging', 'nurse', 4],
    ['pharmacy', 'Pharmacy', '💊', '#00BCD4', 'Medication dispensing', 'pharmacist', 5],
    ['billing', 'Billing', '💳', '#607D8B', 'Payment processing', 'receptionist', 6],
    ['discharge', 'Discharge', '🚪', '#8BC34A', 'Final clearance and exit', 'nurse', 7],
  ];
  stages.forEach((s) => insertStage.run(...s));

  // Thresholds
  const insertThreshold = db.prepare('INSERT INTO threshold_settings (stage_id, minutes) VALUES (?, ?)');
  const thresholds = [
    ['registration', 10], ['triage', 15], ['consultation', 30],
    ['diagnostics', 45], ['pharmacy', 20], ['billing', 15], ['discharge', 10],
  ];
  thresholds.forEach((t) => insertThreshold.run(...t));

  // Mock Patients
  const now = Date.now();
  const insertPatient = db.prepare(`
    INSERT INTO patients (id, token, name, age, gender, phone, address, chief_complaint, priority, visit_type, status, current_stage, consent_given, registered_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertPS = db.prepare(`
    INSERT INTO patient_stages (patient_id, stage_id, status, check_in_time, check_out_time, duration_minutes, breached, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const mockPatients = [
    { id: 'P001', token: 'T001', name: 'Rajesh Kumar', age: 45, gender: 'Male', phone: '9876543210', address: 'Delhi', complaint: 'Chest pain and shortness of breath', priority: 'urgent', visitType: 'OPD', status: 'in_progress', currentStage: 'consultation', registeredAt: now - 55 * 60000 },
    { id: 'P002', token: 'T002', name: 'Priya Sharma', age: 32, gender: 'Female', phone: '9876543211', address: 'Mumbai', complaint: 'Fever and body ache for 3 days', priority: 'normal', visitType: 'OPD', status: 'in_progress', currentStage: 'triage', registeredAt: now - 30 * 60000 },
    { id: 'P003', token: 'T003', name: 'Amit Patel', age: 58, gender: 'Male', phone: '9876543212', address: 'Ahmedabad', complaint: 'Diabetes follow-up and blood sugar check', priority: 'normal', visitType: 'Follow-up', status: 'in_progress', currentStage: 'diagnostics', registeredAt: now - 90 * 60000 },
    { id: 'P004', token: 'T004', name: 'Sunita Devi', age: 28, gender: 'Female', phone: '9876543213', address: 'Jaipur', complaint: 'Pregnancy check-up - 7 months', priority: 'normal', visitType: 'OPD', status: 'in_progress', currentStage: 'registration', registeredAt: now - 8 * 60000 },
    { id: 'P005', token: 'T005', name: 'Mohammed Ali', age: 67, gender: 'Male', phone: '9876543214', address: 'Hyderabad', complaint: 'Severe abdominal pain', priority: 'emergency', visitType: 'Emergency', status: 'in_progress', currentStage: 'consultation', registeredAt: now - 20 * 60000 },
    { id: 'P006', token: 'T006', name: 'Kavitha Nair', age: 41, gender: 'Female', phone: '9876543215', address: 'Chennai', complaint: 'Migraine and dizziness', priority: 'normal', visitType: 'OPD', status: 'completed', currentStage: 'discharge', registeredAt: now - 180 * 60000 },
    { id: 'P007', token: 'T007', name: 'Suresh Reddy', age: 52, gender: 'Male', phone: '9876543216', address: 'Bangalore', complaint: 'Back pain and joint stiffness', priority: 'normal', visitType: 'OPD', status: 'in_progress', currentStage: 'pharmacy', registeredAt: now - 120 * 60000 },
    { id: 'P008', token: 'T008', name: 'Ananya Singh', age: 19, gender: 'Female', phone: '9876543217', address: 'Kolkata', complaint: 'Skin rash and itching', priority: 'normal', visitType: 'OPD', status: 'in_progress', currentStage: 'billing', registeredAt: now - 150 * 60000 },
  ];

  const stageOrder = ['registration', 'triage', 'consultation', 'diagnostics', 'pharmacy', 'billing', 'discharge'];

  mockPatients.forEach((p) => {
    insertPatient.run(p.id, p.token, p.name, p.age, p.gender, p.phone, p.address, p.complaint, p.priority, p.visitType, p.status, p.currentStage, 1, p.registeredAt);

    const currentIdx = stageOrder.indexOf(p.currentStage);
    stageOrder.forEach((stageId, idx) => {
      if (idx < currentIdx) {
        const dur = Math.floor(Math.random() * 20) + 5;
        const cin = p.registeredAt + idx * 25 * 60000;
        const cout = cin + dur * 60000;
        insertPS.run(p.id, stageId, 'completed', cin, cout, dur, dur > 30 ? 1 : 0, null);
      } else if (idx === currentIdx) {
        const cin = p.registeredAt + idx * 25 * 60000;
        insertPS.run(p.id, stageId, p.status === 'completed' ? 'completed' : 'in_progress', cin, p.status === 'completed' ? cin + 10 * 60000 : null, p.status === 'completed' ? 10 : null, 0, null);
      }
    });
  });

  // Seed some alerts
  const insertAlert = db.prepare(`
    INSERT INTO alerts (id, patient_id, patient_name, stage_id, stage_name, message, sent_at, acknowledged, escalated)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAlert.run('A001', 'P001', 'Rajesh Kumar', 'triage', 'Triage', 'Patient Rajesh Kumar has been in Triage for 22 minutes (limit: 15 min)', now - 40 * 60000, 1, 0);
  insertAlert.run('A002', 'P003', 'Amit Patel', 'consultation', 'Consultation', 'Patient Amit Patel has been in Consultation for 35 minutes (limit: 30 min)', now - 20 * 60000, 0, 1);
  insertAlert.run('A003', 'P007', 'Suresh Reddy', 'diagnostics', 'Diagnostics', 'Patient Suresh Reddy has been in Diagnostics for 50 minutes (limit: 45 min)', now - 10 * 60000, 0, 0);

  console.log('Database seeded successfully.');
}

seedIfEmpty();

module.exports = db;