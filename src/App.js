// src/App.js
import React, { useState } from 'react';
import './styles/global.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import TeamPage from './pages/TeamPage';
import ReportsPage from './pages/ReportsPage';
import SetupPage from './pages/SetupPage';
import Sidebar from './components/Sidebar';

function AppShell() {
  const { currentUser, loading } = useAuth();
  const [page, setPage] = useState('dashboard');

  if (loading) return (
    <div className="page-loader">
      <div className="spinner"></div>
      <span style={{ color: 'var(--text2)', fontSize: 14 }}>Loading TaskFlow...</span>
    </div>
  );

  if (!currentUser) return <AuthPage />;

  const pages = {
    dashboard: <DashboardPage />,
    tasks: <TasksPage />,
    team: <TeamPage />,
    reports: <ReportsPage />,
    setup: <SetupPage />
  };

  return (
    <div className="app-shell">
      <Sidebar page={page} setPage={setPage} />
      <div className="main-area">
        {pages[page] || <DashboardPage />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </AuthProvider>
  );
}
