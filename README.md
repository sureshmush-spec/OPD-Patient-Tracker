# 🏥 OPD Patient Time Tracking App

A **mobile-first React web application** for real-time tracking of patient flow through Outpatient Department (OPD) stages. Staff can register patients, monitor their progress through each clinical stage, receive alerts when time thresholds are breached, and view performance analytics — all from a phone-sized browser window.

---

## 📋 Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Getting Started](#getting-started)
5. [How to Use the App](#how-to-use-the-app)
6. [Application Design](#application-design)
7. [API Reference](#api-reference)
8. [Role Permissions](#role-permissions)
9. [Project Structure](#project-structure)
10. [Troubleshooting](#troubleshooting)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 **Role-based Login** | 6 staff roles — each with appropriate access |
| ➕ **Patient Registration** | Register patients with auto-generated OPD token |
| ⏱️ **Live Stage Timers** | Real-time countdown per patient per stage |
| 🚨 **Breach Alerts** | Auto-alerts when a patient exceeds stage time limit |
| 📊 **Dashboard** | Stage board, active patient list, today's summary |
| 👥 **Queue Management** | Search, filter, and sort the full patient queue |
| 📋 **Patient Detail** | Full timeline, advance/skip stages, add notes |
| 📈 **Reports** | Stage performance analytics and breach summary |
| ⚙️ **Settings** | Configure per-stage time thresholds |
| 🔔 **Toast Notifications** | Floating alerts for unacknowledged breaches |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6 |
| Backend | Node.js 18+, Express 4 |
| State Management | React Context API + `useCallback` polling |
| Styling | Inline CSS (mobile-first, no external CSS framework) |
| Data Store | In-memory (no database required) |
| API | REST JSON over HTTP |

---

## ✅ Prerequisites

Make sure the following are installed on your machine:

- **Node.js** v16 or higher — [Download](https://nodejs.org/)
- **npm** v8 or higher (comes with Node.js)
- A modern browser (Chrome, Firefox, Edge, Safari)

Verify your versions:
```bash
node --version   # should be v16+
npm --version    # should be v8+
```

---

## 🚀 Getting Started

The app has two parts: a **backend API server** and a **frontend React app**. Both must be running simultaneously.

### Step 1 — Clone / Open the project

```bash
cd c:\Users\<you>\PersonalProject\MedicalProject
```

### Step 2 — Start the Backend Server

Open a terminal and run:

To start the app from scratch (two terminals):

# Terminal - Backend:
cd opd-tracker-backend
npm install
node server.js

# OR
node opd-tracker-backend/server.js

## To restart the backend server
# Kill old process
Get-NetTCPConnection -LocalPort 5000 | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }

# Start new process
node opd-tracker-backend/server.js


# Terminal 2 — Frontend:

cd opd-tracker
npm install
npm start
Then open http://localhost:3000 in your browser.

# OR 

## To restart the Frontend application
# Kill old process
Get-NetTCPConnection -LocalPort 3000 | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }

# Start new process
cd opd-tracker; npm install; npm start

# Login credentials (PIN-based):

Role	PIN
Super Admin (Dr. Admin)	1234
OPD Manager	2222
Doctor (Dr. Smith)	3333
Nurse (Nurse Johnson)	4444
Receptionist	5555
Pharmacist	6666

> If the browser doesn't open automatically, navigate to http://localhost:3000 manually.

### Step 4 — Log In

Select any role on the login screen and click **Sign In**. No password is required (demo mode).

---

## 📱 How to Use the App

### 🔐 Logging In

1. Open http://localhost:3000
2. You will see the **Login Screen** with 6 role cards
3. Tap/click a role (e.g. **Receptionist**)
4. Click **🔐 Sign In**
5. You are taken to the **Dashboard**

> **Tip:** Use **Super Admin** or **OPD Admin** for full access to all features.

---

### 📊 Dashboard

The Dashboard is the home screen after login. It shows:

- **Welcome header** with your name and role
- **Stats row**: Total patients · Active · Completed · Pending Alerts
- **🚨 Breach banner** (red) — appears if any patient has exceeded their stage time limit; tap it to go to Alerts
- **Stage Board** — grid showing how many patients are at each stage
- **Active Patients list** — top 5 active patients with live progress bars
- **Today's Summary** — average visit time and pending alert count

**Actions from Dashboard:**
- Tap any patient card → opens **Patient Detail**
- Tap "View all →" → opens **Queue**
- Tap the breach banner → opens **Alerts**

---

### ➕ Registering a New Patient

1. Tap the **➕** button in the bottom navigation bar
2. Fill in the form:
   - **Full Name** *(required)*
   - **Age** *(required, 1–120)*
   - **Phone Number** *(required, 10 digits)*
   - **Chief Complaint** *(required)*
   - **Gender** — Male / Female / Other
   - **Priority** — Normal / Urgent / Emergency
   - **Visit Type** — OPD / Follow-up / Emergency
   - **Assigned Doctor** *(optional)*
   - **Address** *(optional)*
   - **Consent checkbox** *(required)*
3. Tap **📋 Register Patient & Generate Token**
4. A success screen shows the **OPD Token** (e.g. `OPD-0042`)
5. Tap **View Patient** to open the patient's detail screen

---

### 👥 Patient Queue

1. Tap **👥** in the bottom navigation bar
2. The queue shows all patients sorted by priority (Emergency → Urgent → Normal)
3. **Search** by name, token, or phone number using the search bar
4. **Filter** using the pill buttons:
   - `All` — every patient
   - `Active` — currently in progress
   - `Done` — discharged patients
   - `🚨 Urgent` — urgent + emergency patients
   - Stage filters (Registration, Triage, etc.)
5. Each card shows:
   - Patient name, token, age, gender
   - Current stage and elapsed time
   - Colour-coded progress bar (green → orange → red)
6. Tap any card → opens **Patient Detail**

---

### 📋 Patient Detail Screen

This is the main operational screen for staff. It shows:

**Header:**
- Patient name, token, age, gender, phone
- Priority badge (Normal / Urgent / Emergency)
- ✓ DONE badge if discharged

**Patient Info Card:**
- Visit type, total time, assigned doctor, registration time, chief complaint

**Current Stage Timer** (only for active patients):
- Stage name and icon
- Large elapsed time counter (updates every 10 seconds)
- Progress bar: green (< 75%) → orange (75–99%) → red (≥ 100%)
- Status message: ✅ Within limit / ⚠️ Approaching limit / 🚨 Time limit exceeded

**Actions** (only if you have permission for this stage):
- **→ Move to [Next Stage]** — advances the patient to the next stage
- **✓ Discharge Patient** — marks the patient as completed
- **⏭ Skip [Stage]** — opens a modal to skip the next stage with a reason

**Stage Timeline:**
- Visual timeline of all stages
- Each stage shows: status dot, check-in/check-out times, duration, breach indicator, notes

---

### 🔔 Alerts Screen

1. Tap **🔔** in the bottom navigation bar
2. Alerts are generated automatically when a patient exceeds their stage time threshold
3. **Filter tabs**: All · Unread (N) · 🔴 Escalated
4. Each alert card shows:
   - Patient name and alert icon (⚠️ unread, ✅ acknowledged, 🔴 escalated)
   - Alert message and stage name
   - Timestamp
5. **Actions per alert:**
   - **View Patient** — opens the patient's detail screen
   - **✓ Acknowledge** — marks the alert as read
   - **⬆ Escalate** — flags the alert for senior staff attention

**Toast Notifications:**
Up to 3 unacknowledged alerts float at the top of every screen. Tap **✕** to dismiss (acknowledge) them.

---

### 📈 Reports Screen

1. Tap **📈** in the bottom navigation bar
2. View performance metrics:
   - **Summary cards**: Total patients, Completed, Active Now, Avg Visit Time
   - **Stage Performance**: Bar chart showing average time vs threshold per stage; red = over threshold
   - **Breach Summary**: Total count of threshold breaches with a status message

---

### ⚙️ Settings Screen

1. Tap **⚙️** in the bottom navigation bar
2. View your current user info and role
3. **Time Thresholds**: Edit the time limit (in minutes) for each stage
   - Click into the number field, change the value, then click away (blur) to save
   - A green "✅ Threshold saved!" banner confirms the save
4. **Logout** button — returns you to the login screen

---

## 🏗️ Application Design

### Patient Flow (OPD Journey)

```
Patient Arrives
      │
      ▼
┌─────────────┐     ┌──────────┐     ┌─────────────┐     ┌─────────────┐
│ Registration│────▶│  Triage  │────▶│Consultation │────▶│ Diagnostics │
│  (10 min)   │     │ (15 min) │     │  (30 min)   │     │  (45 min)   │
└─────────────┘     └──────────┘     └─────────────┘     └─────────────┘
                                                                  │
                                                                  ▼
┌─────────────┐     ┌──────────┐     ┌─────────────┐
│  Discharge  │◀────│  Billing │◀────│  Pharmacy   │
│             │     │ (15 min) │     │  (20 min)   │
└─────────────┘     └──────────┘     └─────────────┘
```

Each stage has a **configurable time threshold**. When a patient exceeds the threshold, an alert is automatically generated.

Stages can be **skipped** (e.g. a patient who doesn't need diagnostics). Skipped stages are recorded with a reason.

---

### Screen Architecture

```
App (React Router)
├── /login              → LoginScreen
├── /                   → DashboardScreen      (requires auth)
├── /queue              → QueueScreen          (requires auth)
├── /register           → RegisterPatientScreen (requires auth)
├── /patient/:id        → PatientDetailScreen  (requires auth)
├── /alerts             → AlertsScreen         (requires auth)
├── /reports            → ReportsScreen        (requires auth)
└── /settings           → SettingsScreen       (requires auth)
```

All authenticated screens share a **BottomNav** bar and a **NotificationToast** overlay.

---

### Component Hierarchy

```
<App>
  <AppProvider>          ← Global state (patients, alerts, stages, user)
    <Router>
      <NotificationToast />   ← Floating alert toasts (always visible)
      <Routes>
        <LoginScreen />
        <DashboardScreen />
        <QueueScreen />
        <RegisterPatientScreen />
        <PatientDetailScreen />
        <AlertsScreen />
        <ReportsScreen />
        <SettingsScreen />
      </Routes>
      <BottomNav />       ← Tab bar navigation
    </Router>
  </AppProvider>
</App>
```

---

### State Management

All global state lives in `AppContext` (`src/context/AppContext.js`):

| State | Type | Description |
|---|---|---|
| `currentUser` | Object | Logged-in user (id, name, role, permissions) |
| `patients` | Array | All patients (active + completed) |
| `stages` | Array | Stage definitions (id, name, icon, color, threshold) |
| `alerts` | Array | All breach alerts |
| `thresholds` | Object | `{ stageId: minutes }` map |
| `loading` | Boolean | API request in progress |
| `error` | String | Last error message |
| `backendOnline` | Boolean | Whether the backend is reachable |

**Data polling:** After login, `refreshData()` is called every **30 seconds** to keep patients and alerts up to date.

---

### Alert Generation Logic

The backend (`server.js`) runs a background job every **60 seconds** that:
1. Scans all active patients
2. For each patient, calculates elapsed time in the current stage
3. If elapsed > threshold AND no alert exists yet → creates a new alert
4. Alerts have a `priority` field: `normal` / `urgent` / `emergency` (inherited from patient priority)

---

### Data Models

**Patient:**
```json
{
  "id": "p_1234",
  "token": "OPD-0042",
  "name": "Ravi Kumar",
  "age": 45,
  "gender": "Male",
  "phone": "9876543210",
  "address": "123 Main St",
  "chiefComplaint": "Fever and cough",
  "priority": "normal",
  "visitType": "OPD",
  "assignedDoctor": "Dr. Sharma",
  "status": "in_progress",
  "currentStage": "consultation",
  "registrationTime": 1720000000000,
  "stages": [
    {
      "stageId": "registration",
      "status": "completed",
      "checkInTime": 1720000000000,
      "checkOutTime": 1720000600000,
      "durationMinutes": 10,
      "breached": false,
      "notes": ""
    },
    {
      "stageId": "consultation",
      "status": "in_progress",
      "checkInTime": 1720001200000,
      "checkOutTime": null,
      "durationMinutes": null,
      "breached": false,
      "notes": ""
    }
  ]
}
```

**Alert:**
```json
{
  "id": "a_5678",
  "patientId": "p_1234",
  "patientName": "Ravi Kumar",
  "patientToken": "OPD-0042",
  "stageId": "consultation",
  "stageName": "Consultation",
  "elapsedMinutes": 35,
  "threshold": 30,
  "priority": "normal",
  "message": "Patient Ravi Kumar has been in Consultation for 35 minutes (limit: 30 min)",
  "acknowledged": false,
  "escalated": false,
  "sentAt": 1720003200000
}
```

---

## 🔌 API Reference

Base URL: `http://localhost:5000/api`

### Auth
| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/auth/login` | `{ role }` | Login with a role, returns user object |

### Patients
| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/patients` | — | List all patients |
| GET | `/patients/:id` | — | Get single patient |
| POST | `/patients` | Patient data | Register new patient |
| POST | `/patients/:id/checkout` | `{ notes }` | Advance to next stage |
| POST | `/patients/:id/skip-stage` | `{ stageId, reason }` | Skip a stage |
| PATCH | `/patients/:id/notes` | `{ stageId, notes }` | Add notes to a stage |

### Stages
| Method | Endpoint | Description |
|---|---|---|
| GET | `/stages` | List all stage definitions |

### Alerts
| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/alerts` | — | List all alerts |
| PATCH | `/alerts/:id/acknowledge` | `{ acknowledgedBy }` | Acknowledge an alert |
| PATCH | `/alerts/:id/escalate` | — | Escalate an alert |

### Settings
| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/settings/thresholds` | — | Get all thresholds |
| PUT | `/settings/thresholds/:stageId` | `{ minutes }` | Update a threshold |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | `/reports/summary` | Overall summary stats |
| GET | `/reports/by-stage` | Per-stage performance data |

---

## 👤 Role Permissions

| Role | Register | Queue | Advance Stage | Alerts | Reports | Settings |
|---|---|---|---|---|---|---|
| 👑 Super Admin | ✅ | ✅ | ✅ All stages | ✅ | ✅ | ✅ |
| 🏥 OPD Admin | ✅ | ✅ | ✅ All stages | ✅ | ✅ | ✅ |
| 📋 Receptionist | ✅ | ✅ | Registration only | ✅ | ✅ | ❌ |
| 🩺 Nurse | ❌ | ✅ | Triage only | ✅ | ✅ | ❌ |
| 👨‍⚕️ Doctor | ❌ | ✅ | Consultation only | ✅ | ✅ | ❌ |
| 💊 Pharmacist | ❌ | ✅ | Pharmacy only | ✅ | ✅ | ❌ |

> In the current demo, all roles can view all screens. Stage operation restrictions are enforced on the Patient Detail screen — a warning is shown if you don't have permission to operate the current stage.

---

## 📁 Project Structure

```
MedicalProject/
├── OPD-Patient-Time-Tracking-App-Design.md   ← Original design spec
│
├── opd-tracker/                               ← Frontend (React)
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── App.js                             ← Router + auth guard
│   │   ├── App.css                            ← Global styles
│   │   ├── index.js                           ← React entry point
│   │   ├── context/
│   │   │   └── AppContext.js                  ← Global state & API calls
│   │   ├── services/
│   │   │   └── api.js                         ← Fetch wrappers for all endpoints
│   │   ├── components/
│   │   │   ├── BottomNav.js                   ← Tab bar navigation
│   │   │   ├── PatientCard.js                 ← Reusable patient card
│   │   │   └── NotificationToast.js           ← Floating alert toasts
│   │   ├── screens/
│   │   │   ├── LoginScreen.js                 ← Role selection & login
│   │   │   ├── DashboardScreen.js             ← Home / overview
│   │   │   ├── QueueScreen.js                 ← Patient list with filters
│   │   │   ├── RegisterPatientScreen.js       ← New patient form
│   │   │   ├── PatientDetailScreen.js         ← Stage timeline & actions
│   │   │   ├── AlertsScreen.js                ← Breach alerts management
│   │   │   ├── ReportsScreen.js               ← Analytics & stats
│   │   │   └── SettingsScreen.js              ← Threshold configuration
│   │   └── data/
│   │       └── mockData.js                    ← Fallback mock data
│   ├── .env                                   ← REACT_APP_API_URL
│   └── package.json
│
└── opd-tracker-backend/                       ← Backend (Node.js + Express)
    ├── server.js                              ← Express routes + alert job
    ├── database.js                            ← In-memory data store
    └── package.json
```

---

## 🔧 Troubleshooting

### "Backend server is offline" banner on login screen
The frontend cannot reach the backend. Fix:
```bash
cd opd-tracker-backend
npm start
```
Verify it's running: open http://localhost:5000/api/stages in your browser — you should see JSON.

### App crashes / blank white screen after login
Hard-refresh the browser (`Ctrl+Shift+R` / `Cmd+Shift+R`) to clear the React cache. If the issue persists, check the browser console (F12) for errors.

### Port 3000 or 5000 already in use
```bash
# Find and kill the process on Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Changes to backend not reflected in frontend
The frontend polls every 30 seconds. Click the **🔄 Refresh** button (if available) or wait for the next poll cycle.

### npm install fails
```bash
# Clear npm cache and retry
npm cache clean --force
npm install
```

---

## 📝 Notes

- **No database required** — all data is stored in memory. Restarting the backend resets all patient data.
- **No authentication security** — this is a demo app. In production, replace the mock JWT with real authentication.
- **Mobile-first design** — the app is optimised for a ~390px wide viewport (iPhone size) but works on desktop too.
- **Auto-polling** — patient data and alerts refresh every 30 seconds automatically after login.