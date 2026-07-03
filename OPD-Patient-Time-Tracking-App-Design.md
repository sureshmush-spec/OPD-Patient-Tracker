# OPD Patient Treatment Time-Tracking App — Design Document

**Project:** OPD Flow Tracker (working title)
**Scope:** Mobile app for Outpatient Department (OPD) patient registration, stage-wise time tracking, and threshold-breach alerts (in-app + WhatsApp)
**Base reference:** `Patient-Room-Time-Tracking-App-Requirements.md` (adapted specifically for OPD workflow)

---

## 1. Overview

This app tracks a patient's journey through OPD from arrival to discharge, capturing entry/exit timestamps at every stage, computing time spent, and alerting staff the moment a patient overstays a stage's expected duration.

Three core capabilities (as requested):
1. **Patient registration in OPD** — capture patient details digitally at first contact.
2. **Stage-wise time tracking** — Registration → Triage → Waiting → Consultation → Diagnostics → Follow-up Consultation → Pharmacy → Billing.
3. **Threshold-based alerting** — in-app push notification + WhatsApp message when a stage exceeds its configured time limit.

---

## 2. User Roles

| Role | Permissions |
|---|---|
| **Super Admin** | Configure hospital, departments, stages, thresholds, staff accounts; view all reports |
| **OPD Admin / Department Head** | Manage stage thresholds for their OPD; view escalation alerts; department reports |
| **Front Desk / Receptionist** | Register patient, check in at Registration/Waiting stages |
| **Nurse / Triage Staff** | Check patient in/out of Triage, record vitals |
| **Doctor** | Check patient in/out of Consultation & Follow-up, view history, order tests |
| **Lab/Radiology Technician** | Check patient in/out of Diagnostics stage |
| **Pharmacist** | Check patient in/out of Pharmacy stage |
| **Billing Staff** | Check patient in/out of Billing stage, mark visit complete |

Role-based access control (RBAC) — each role only sees/acts on stages relevant to them, plus their own live queue.

---

## 3. OPD Patient Journey & Default Thresholds

| # | Stage | What Happens | Suggested Default Threshold* |
|---|---|---|---|
| 1 | **Registration** | New/returning patient captured, OPD token generated | 5 min |
| 2 | **Triage** | Vitals (BP, temp, pulse, SpO2), urgency assessment, routing | 10 min |
| 3 | **Waiting Area** | Patient waits for doctor to be free | 20 min |
| 4 | **Consultation** | Doctor examines, diagnoses, orders tests/prescribes | 15 min |
| 5 | **Diagnostic Tests** | Sample collection / imaging + result wait | 45 min |
| 6 | **Follow-up Consultation** | Doctor reviews reports, finalizes treatment | 10 min |
| 7 | **Pharmacy** | Medicine dispensing | 10 min |
| 8 | **Billing / Payment** | Final billing, discharge from OPD | 5 min |

*Thresholds are fully configurable per hospital/department/stage by Admin — these are just sane starting defaults, editable in Settings.

Not every visit uses every stage — e.g., a simple case may skip Diagnostics and Follow-up. The app should let staff **skip** a stage (with a reason) rather than force a linear path.

---

## 4. Functional Requirements

### 4.1 Patient Registration (Requirement 1)
- FR1: Register new patient — Name, Age/DOB, Gender, Phone, Address, Photo (optional), auto-generated OPD ID/Token number.
- FR2: Search existing patient by name/phone/ID for repeat visits (pulls prior visit history).
- FR3: Capture reason for visit / chief complaint at registration.
- FR4: Generate a QR code per visit (printed on token slip) for fast check-in/out scanning at every subsequent stage.
- FR5: Capture consent for data collection (DPDP Act compliance — see §13).

### 4.2 Stage-wise Time Tracking (Requirement 2)
- FR6: Staff scans QR / taps "Check-In" to start a stage timer (captures timestamp, staff ID, stage, room).
- FR7: Staff taps "Check-Out" to end the stage — auto-computes duration; auto-starts next stage in the pathway (configurable).
- FR8: Patient can only be "active" in one stage at a time; starting a new stage auto-closes the previous one.
- FR9: Manual time correction by Admin only, with mandatory reason + audit log entry.
- FR10: **Live Board** — real-time view of every patient currently in the OPD, their current stage, and elapsed time, color-coded (green/amber/red vs. threshold).
- FR11: Full patient visit timeline — chronological list of all stages with in/out times and duration, viewable by doctor/admin.

### 4.3 Threshold Alerts (Requirement 3)
- FR12: When elapsed time in a stage crosses its threshold, trigger an **in-app push notification** to the staff currently assigned to that stage/room.
- FR13: If not acknowledged/resolved within a configurable escalation window (e.g., threshold × 1.5), send an **escalation alert** to the Department Admin.
- FR14: Send a **WhatsApp message** to a configured staff/admin number simultaneously with (or instead of) the in-app alert — configurable per hospital.
- FR15: Alerts are logged (who was notified, when, via which channel, acknowledged or not) for audit and reporting.
- FR16: Dashboard widget showing "currently breached" patients across all active stages.

---

## 5. Data Model (ERD)

```
Hospital
 └─ Department (e.g., "General OPD", "Pediatrics OPD")
     └─ Stage (Registration, Triage, Waiting, Consultation, Diagnostics,
               Follow-up, Pharmacy, Billing)
         - stage_type
         - default_threshold_minutes
         - escalation_multiplier
     └─ Room (physical room mapped to a Stage, e.g. "Consultation Room 3")

Staff
 - id, name, role, department_id, phone (for WhatsApp), login

Patient
 - id, MRN/OPD_ID, name, dob, gender, phone, address, photo

Visit
 - id, patient_id, visit_type (OPD/Emergency), reason_for_visit,
   start_time, end_time, status (in_progress/completed/cancelled)

StageEntry   <-- core tracking table
 - id, visit_id, stage_id, room_id
 - check_in_time, check_out_time, duration_minutes
 - staff_checked_in_by, staff_checked_out_by
 - threshold_minutes (copied/overridable from Stage at time of entry)
 - status (in_progress / completed / skipped)
 - breached (bool), breached_at (timestamp)
 - notes

NotificationLog
 - id, stage_entry_id, channel (in_app / whatsapp), recipient_staff_id,
   sent_at, message, delivery_status, acknowledged_at

AuditLog
 - id, entity_type, entity_id, action, changed_by, old_value, new_value, timestamp
```

A `Visit` has many `StageEntry` records — this is the heart of the tracking feature, identical in spirit to the reference doc's `RoomEntry`, but modeled around OPD **stages** instead of physical rooms (a stage can still map to a room via `room_id`).

---

## 6. Mobile App Screens (UX Flow)

1. **Login** (role-based, OTP or password via Keycloak)
2. **Home / My Queue** — role-specific: Receptionist sees "Pending Registrations"; Nurse sees "Patients waiting for Triage"; Doctor sees "Patients waiting for Consultation," etc.
3. **New Patient Registration** — form + QR generation + print/share token
4. **Patient Search** — quick lookup for returning patients
5. **Check-In / Check-Out Screen** — big QR scan button + manual token entry fallback; single tap to check in, single tap to check out (≤2 taps, per usability requirement)
6. **Live Board** (Admin/Doctor view) — grid of all active patients × current stage × elapsed time, color-coded
7. **Patient Timeline** — full stage history for one visit
8. **Alerts / Notifications Inbox** — in-app alert list with acknowledge action
9. **Reports Dashboard** — average time per stage, bottleneck stage, daily patient count, export CSV/PDF
10. **Admin Settings** — manage departments, stages, thresholds, staff, WhatsApp number config

I can render a visual flow diagram of these screens/stages if that would help you brief a designer or dev team — just say the word.

---

## 7. Notification Engine Design

A backend **scheduler/worker** (not the mobile app) is responsible for threshold monitoring, since alerts must fire even if no one has the app open:

```
Every 30–60 seconds:
  1. Query all StageEntry rows where status = 'in_progress'
  2. For each: elapsed = now - check_in_time
  3. If elapsed >= threshold_minutes AND breached = false:
       - mark breached = true, breached_at = now
       - send in-app push (FCM) to staff assigned to that stage/room
       - send WhatsApp message (see §9) to configured recipient(s)
       - write NotificationLog entry
  4. If elapsed >= threshold_minutes * escalation_multiplier
     AND no escalation sent yet:
       - send escalation alert to Department Admin (in-app + WhatsApp)
       - write NotificationLog entry
```

This avoids duplicate spam (fires once per threshold level per stage entry) while still guaranteeing an admin is looped in in case the frontline staff misses it.

---

## 8. System Architecture

```
┌─────────────────────┐        HTTPS/REST (JWT)        ┌──────────────────────┐
│   Flutter Mobile App │ <─────────────────────────────> │   Backend API         │
│  (Android, iOS later)│                                  │  (NestJS / Django)    │
│  - SQLite local cache│                                  └──────────┬────────────┘
│  - Offline sync queue│                                             │
└─────────┬────────────┘                                             │
          │ WebSocket / pub-sub (live board updates)                 │
          ▼                                                          ▼
┌─────────────────────┐                                  ┌──────────────────────┐
│  Redis / NATS        │ <───────────────────────────────│   PostgreSQL          │
│  (real-time channel) │                                  │  (patients, visits,   │
└─────────────────────┘                                  │   stage entries, logs)│
                                                            └──────────────────────┘
          ┌────────────────────┐        ┌────────────────────────┐
          │ Scheduler / Worker  │──────▶│ FCM (in-app push)        │
          │ (threshold checker) │──────▶│ WhatsApp Cloud API        │
          └────────────────────┘        └────────────────────────┘
                     ▲
                     │
             ┌───────────────┐
             │  Keycloak      │  (Auth, RBAC, OTP)
             └───────────────┘
```

---

## 9. Tech Stack

| Layer | Tool | Notes |
|---|---|---|
| Mobile framework | **Flutter** | Single codebase, strong offline support |
| Local offline DB | **SQLite (sqflite/drift)** | Check-in/out works even with patchy hospital Wi-Fi |
| QR scanning | **mobile_scanner** | Fast token-based check-in |
| Backend API | **NestJS (Node.js)** or **Django REST Framework** | REST/GraphQL, JWT-secured |
| Database | **PostgreSQL** | Relational, ideal for timestamped/audit data |
| Real-time layer | **Redis Pub/Sub** or **NATS** | Powers the Live Board |
| Auth | **Keycloak** | RBAC, OTP/MFA, open source |
| Scheduler | **BullMQ (Node+Redis)** or **Celery (Python+Redis)** | Runs the threshold-check job |
| In-app push | **Firebase Cloud Messaging (FCM)** | Free, practical default (not open source, but no viable OSS equivalent with comparable reliability) |
| WhatsApp | **WhatsApp Business Cloud API (Meta)** or **Twilio WhatsApp API** | See §10 |
| Reporting/export | **WeasyPrint / pdfkit**, CSV via server-side generation | |
| Hosting | Any VPS + Docker Compose | Budget-friendly |

---

## 10. WhatsApp Integration — Practical Notes

- **Official route:** Meta's **WhatsApp Business Platform (Cloud API)** — free tier available, but:
  - Requires a verified WhatsApp Business Account and phone number.
  - Any message you initiate (like a threshold alert) that isn't a reply within a live customer conversation **must use a pre-approved message template** (Meta reviews templates, usually within 24–48 hrs).
  - Example template: *"Alert: Patient {{1}} has been in {{2}} for {{3}} min, exceeding the {{4}}-min threshold. Please check."*
- **Easier/faster route:** **Twilio's WhatsApp API** — same template-approval rule applies (it's a WhatsApp/Meta policy, not Twilio-specific), but Twilio's onboarding and sandbox testing is generally quicker to get started with. It's a paid service (usage-based).
- Either way, budget a few days of lead time for **template approval** before go-live — this is a common launch-timeline surprise.
- Store staff WhatsApp numbers against their `Staff` record; make WhatsApp alerting **togglable per staff/role** (some staff may prefer in-app only).

---

## 11. Reporting & Live Dashboard

- **Live Board:** all currently active patients, current stage, elapsed time, color-coded status (on-time/near-threshold/breached).
- **Per-stage analytics:** average, min, max time; patient count; breach rate — over a selectable date range.
- **Bottleneck report:** which stage most frequently breaches threshold (this is usually the most actionable output for hospital admins).
- **Per-patient visit summary:** full timeline, exportable as PDF (useful for quality audits or patient complaints).
- **Filters:** date range, department, doctor, stage, patient type.

---

## 12. Key Non-Functional Requirements (condensed)

| Category | Requirement |
|---|---|
| Performance | Check-in/out reflects in UI in <1 sec on 4G |
| Usability | Core check-in/out actions completable in ≤2 taps |
| Offline | Check-in/out recorded locally, synced when connectivity returns |
| Security | TLS in transit, encryption at rest, RBAC, OTP login |
| Privacy | DPDP Act 2023 (India) compliance minimum: consent, data minimization, access logs, published privacy policy; HIPAA-aligned safeguards if used with US entities |
| Auditability | Every manual time edit logged with user, timestamp, reason |
| Reliability | No data loss on crash — local persistence + sync queue |

---

## 13. Suggested Development Phases

| Phase | Scope | Rough Duration* |
|---|---|---|
| Phase 1 | Patient registration, stage setup, basic check-in/out | 4–5 weeks |
| Phase 2 | Live board, threshold engine, in-app + WhatsApp alerts | 3–4 weeks |
| Phase 3 | Offline sync, reports/export, audit logs | 3–4 weeks |
| Phase 4 | Play Store closed testing, WhatsApp template approval, compliance review | 2–3 weeks |
| Phase 5 | Production release + monitoring | 1–2 weeks |

*Assumes a small team (1–2 developers); adjust to your actual team size.

---

## 14. Next Steps

1. Confirm the exact OPD stage sequence and thresholds with actual hospital staff — this drives the data model and is the single most important input.
2. Decide whether every stage always maps 1:1 to a physical room, or some stages (e.g., Waiting) are logical-only.
3. Register a Meta WhatsApp Business Account early — template approval lead time affects your launch date.
4. Stand up Keycloak + PostgreSQL + backend skeleton.
5. Build check-in/check-out + threshold engine first — it's the core value of the app; everything else (reports, dashboards) builds on it.
