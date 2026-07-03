import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import * as api from '../services/api';

const initialForm = {
  name: '', age: '', gender: 'Male', phone: '', address: '',
  chiefComplaint: '', priority: 'normal', visitType: 'OPD',
  assignedDoctor: '', consentGiven: false,
};

export default function RegisterPatientScreen() {
  const navigate = useNavigate();
  const { registerPatient, loading } = useApp();
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(null);
  const [errors, setErrors] = useState({});
  const [doctors, setDoctors] = useState([]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api.getUsers()
      .then(users => setDoctors(users.filter(u => u.role === 'doctor' && u.active !== false)))
      .catch(() => {});
  }, []);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.age || isNaN(form.age) || form.age < 1 || form.age > 120) e.age = 'Valid age required';
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 10) e.phone = 'Valid 10-digit phone required';
    if (!form.chiefComplaint.trim()) e.chiefComplaint = 'Chief complaint required';
    if (!form.consentGiven) e.consent = 'Patient consent is required';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    const patient = await registerPatient({ ...form, age: parseInt(form.age) });
    if (patient) {
      setSubmitted(patient);
      setForm(initialForm);
    }
  };

  if (submitted) {
    return (
      <div style={{ paddingBottom: 80 }}>
        <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '20px 16px', color: 'white' }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>✅ Patient Registered</div>
        </div>
        <div style={{ padding: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 56, marginBottom: 12 }}>🎉</div>
          <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>{submitted.name}</div>
          <div style={{ fontSize: 14, color: '#666', marginBottom: 24 }}>Successfully registered in OPD</div>
          <div style={{ background: 'white', borderRadius: 16, padding: 24, boxShadow: '0 4px 16px rgba(0,0,0,0.1)', marginBottom: 24 }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>📋</div>
            <div style={{ fontSize: 32, fontWeight: 800, color: '#1a237e', letterSpacing: 2 }}>{submitted.token}</div>
            <div style={{ fontSize: 13, color: '#888', marginTop: 4 }}>OPD Token Number</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => navigate('/queue')} style={{ flex: 1, padding: '13px', borderRadius: 12, border: '1px solid #1a237e', background: 'white', color: '#1a237e', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              View Queue
            </button>
            <button onClick={() => navigate(`/patient/${submitted.id}`)} style={{ flex: 1, padding: '13px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #1a237e, #0d47a1)', color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              View Patient
            </button>
          </div>
          <button onClick={() => setSubmitted(null)} style={{ width: '100%', marginTop: 10, padding: '13px', borderRadius: 12, border: '1px solid #e0e0e0', background: 'white', fontSize: 13, cursor: 'pointer' }}>
            + Register Another
          </button>
        </div>
      </div>
    );
  }

  const inputStyle = (key) => ({
    width: '100%', padding: '11px 12px', borderRadius: 10,
    border: `1px solid ${errors[key] ? '#f44336' : '#e0e0e0'}`,
    fontSize: 14, boxSizing: 'border-box', outline: 'none', background: 'white',
  });

  const selectedDoc = doctors.find(d => d.id === form.assignedDoctor);

  return (
    <div style={{ paddingBottom: 80 }}>
      <div style={{ background: 'linear-gradient(135deg, #1a237e, #0d47a1)', padding: '16px', color: 'white' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', padding: '6px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer', marginBottom: 12 }}>
          ← Back
        </button>
        <div style={{ fontSize: 20, fontWeight: 700 }}>➕ Register Patient</div>
        <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>New OPD Registration</div>
      </div>

      <form onSubmit={handleSubmit} style={{ padding: 16 }}>
        {/* Patient Info */}
        <div style={{ background: 'white', borderRadius: 14, padding: 16, marginBottom: 14, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#1a237e', marginBottom: 14 }}>Patient Information</div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Full Name *</label>
            <input style={inputStyle('name')} placeholder="Enter patient full name" value={form.name} onChange={(e) => set('name', e.target.value)} />
            {errors.name && <div style={{ fontSize: 11, color: '#f44336', marginTop: 3 }}>{errors.name}</div>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Age *</label>
              <input style={inputStyle('age')} type="number" placeholder="Age" min="1" max="120" value={form.age} onChange={(e) => set('age', e.target.value)} />
              {errors.age && <div style={{ fontSize: 11, color: '#f44336', marginTop: 3 }}>{errors.age}</div>}
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Gender</label>
              <select style={inputStyle()} value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Phone Number *</label>
            <input style={inputStyle('phone')} type="tel" placeholder="10-digit mobile number" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            {errors.phone && <div style={{ fontSize: 11, color: '#f44336', marginTop: 3 }}>{errors.phone}</div>}
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Address</label>
            <input style={inputStyle()} placeholder="Patient address (optional)" value={form.address} onChange={(e) => set('address', e.target.value)} />
          </div>
        </div>

        {/* Visit Details */}
        <div style={{ background: 'white', borderRadius: 14, padding: 16, marginBottom: 14, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: '#1a237e', marginBottom: 14 }}>Visit Details</div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Chief Complaint *</label>
            <textarea style={{ ...inputStyle('chiefComplaint'), minHeight: 70, resize: 'vertical' }} placeholder="Describe the main reason for visit..." value={form.chiefComplaint} onChange={(e) => set('chiefComplaint', e.target.value)} />
            {errors.chiefComplaint && <div style={{ fontSize: 11, color: '#f44336', marginTop: 3 }}>{errors.chiefComplaint}</div>}
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 6 }}>Priority</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[{ v: 'normal', label: '✅ Normal', color: '#4caf50' }, { v: 'urgent', label: '⚠️ Urgent', color: '#ff9800' }, { v: 'emergency', label: '🚨 Emergency', color: '#f44336' }].map(({ v, label, color }) => (
                <button key={v} type="button" onClick={() => set('priority', v)} style={{ flex: 1, padding: '8px 4px', borderRadius: 10, border: `2px solid ${form.priority === v ? color : '#e0e0e0'}`, background: form.priority === v ? `${color}18` : 'white', fontSize: 11, fontWeight: 600, cursor: 'pointer', color: form.priority === v ? color : '#666' }}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Visit Type</label>
            <select style={inputStyle()} value={form.visitType} onChange={(e) => set('visitType', e.target.value)}>
              <option value="OPD">OPD</option>
              <option value="Follow-up">Follow-up</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#555', display: 'block', marginBottom: 4 }}>Assign Doctor</label>
            <select
              style={inputStyle('assignedDoctor')}
              value={form.assignedDoctor}
              onChange={(e) => set('assignedDoctor', e.target.value)}
            >
              <option value="">— Select Doctor (optional) —</option>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}{d.specialization ? ` — ${d.specialization}` : ''}
                </option>
              ))}
            </select>
            {selectedDoc?.specialization && (
              <div style={{ marginTop: 6 }}>
                <span style={{
                  fontSize: 11, fontWeight: 600,
                  background: '#E8F5E9', color: '#2E7D32',
                  padding: '3px 10px', borderRadius: 20,
                }}>
                  🩺 {selectedDoc.specialization}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Consent */}
        <div style={{ background: 'white', borderRadius: 14, padding: 16, marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.consentGiven} onChange={(e) => set('consentGiven', e.target.checked)} style={{ marginTop: 2, width: 18, height: 18, cursor: 'pointer', flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#374151', lineHeight: 1.5 }}>
              I confirm that the patient has given consent for data collection and treatment as per hospital policy.
            </span>
          </label>
          {errors.consent && <div style={{ fontSize: 11, color: '#f44336', marginTop: 6 }}>{errors.consent}</div>}
        </div>

        <button type="submit" disabled={loading} style={{ width: '100%', padding: '15px', borderRadius: 14, border: 'none', background: loading ? '#9e9e9e' : 'linear-gradient(135deg, #1a237e, #0d47a1)', color: 'white', fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}>
          {loading ? '⏳ Registering...' : '📋 Register Patient & Generate Token'}
        </button>
      </form>
    </div>
  );
}