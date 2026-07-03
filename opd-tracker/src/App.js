import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import QueueScreen from './screens/QueueScreen';
import RegisterPatientScreen from './screens/RegisterPatientScreen';
import PatientDetailScreen from './screens/PatientDetailScreen';
import AlertsScreen from './screens/AlertsScreen';
import ReportsScreen from './screens/ReportsScreen';
import SettingsScreen from './screens/SettingsScreen';
import BottomNav from './components/BottomNav';
import NotificationToast from './components/NotificationToast';

function BackendBanner() {
  const { backendOnline } = useApp();
  if (backendOnline) return null;
  return (
    <div style={{
      position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: '430px', zIndex: 9999,
      background: '#d32f2f', color: 'white',
      padding: '8px 16px', fontSize: '12px', textAlign: 'center',
    }}>
      ⚠️ Backend offline — start the server: <code>cd opd-tracker-backend &amp;&amp; npm start</code>
    </div>
  );
}

function AppContent() {
  const { currentUser } = useApp();

  if (!currentUser) return <LoginScreen />;

  return (
    <div style={{ maxWidth: '430px', margin: '0 auto', minHeight: '100vh', background: '#f5f5f5', position: 'relative' }}>
      <BackendBanner />
      <NotificationToast />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardScreen />} />
        <Route path="/queue" element={<QueueScreen />} />
        <Route path="/register" element={<RegisterPatientScreen />} />
        <Route path="/patient/:id" element={<PatientDetailScreen />} />
        <Route path="/alerts" element={<AlertsScreen />} />
        <Route path="/reports" element={<ReportsScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
      </Routes>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </Router>
  );
}