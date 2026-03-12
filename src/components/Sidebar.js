// src/components/Sidebar.js
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../hooks/useTasks';
import { getTATStatus } from '../utils/taskUtils';

const AVATAR_COLORS = ['#6c63ff', '#ff6584', '#22c55e', '#f59e0b', '#3b82f6', '#a855f7'];
function getColor(name) {
  let h = 0;
  for (let c of (name || '')) h = c.charCodeAt(0) + h;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export default function Sidebar({ page, setPage }) {
  const { userProfile, logout, isManager, isAdmin } = useAuth();
  const { tasks } = useTasks();

  const overdueCount = tasks.filter(t => getTATStatus(t) === 'red').length;
  const approachingCount = tasks.filter(t => getTATStatus(t) === 'yellow').length;

  const NavBtn = ({ id, icon, label, badge }) => (
    <button className={`nav-btn ${page === id ? 'active' : ''}`} onClick={() => setPage(id)}>
      <span className="nav-icon">{icon}</span>
      {label}
      {badge > 0 && <span className="nav-badge">{badge}</span>}
    </button>
  );

  return (
    <div className="sidebar">
      <div className="logo-area">
        <div className="logo-title">📋 TaskFlow</div>
        <div className="logo-sub">Org Task Manager</div>
      </div>

      <div className="nav-area">
        <div className="nav-section-label">Main</div>
        <NavBtn id="dashboard" icon="📊" label="Dashboard" />
        <NavBtn id="tasks" icon="✅" label="My Tasks" badge={overdueCount + approachingCount} />

        {isManager && (
          <>
            <div className="nav-section-label">Management</div>
            <NavBtn id="team" icon="👥" label="Team" />
            <NavBtn id="reports" icon="📧" label="Reports & Email" />
          </>
        )}

        {!isManager && (
          <>
            <div className="nav-section-label">Reports</div>
            <NavBtn id="reports" icon="📊" label="My Report" />
          </>
        )}

        {isAdmin && (
          <>
            <div className="nav-section-label">Admin</div>
            <NavBtn id="setup" icon="⚙️" label="Setup Guide" />
          </>
        )}
      </div>

      <div className="sidebar-user">
        <div className="user-row">
          <div className="avatar" style={{ background: getColor(userProfile?.name), color: 'white' }}>
            {(userProfile?.name || '?').charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="user-name-sm" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userProfile?.name}</div>
            <div className="user-role-sm">{userProfile?.role} {userProfile?.department ? `• ${userProfile.department}` : ''}</div>
          </div>
        </div>
        <button className="btn-logout" onClick={logout}>🚪 Sign Out</button>
      </div>
    </div>
  );
}
