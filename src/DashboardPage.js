// src/pages/DashboardPage.js
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useTasks } from '../hooks/useTasks';
import { useUsers } from '../hooks/useTasks';
import { useAuth } from '../context/AuthContext';
import { computeStats, getTATStatus, STATUS_LABELS } from '../utils/taskUtils';
import { format, parseISO, isValid } from 'date-fns';

const COLORS = { open: '#3b82f6', in_progress: '#f59e0b', review: '#a855f7', closed: '#22c55e' };

export default function DashboardPage() {
  const { tasks, loading } = useTasks();
  const { users } = useUsers();
  const { userProfile, isManager } = useAuth();

  const stats = useMemo(() => computeStats(tasks), [tasks]);

  const statusChartData = useMemo(() => {
    return ['open', 'in_progress', 'review', 'closed'].map(s => ({
      name: STATUS_LABELS[s],
      value: tasks.filter(t => t.status === s).length,
      color: COLORS[s]
    })).filter(d => d.value > 0);
  }, [tasks]);

  const priorityData = useMemo(() => {
    return ['critical', 'high', 'medium', 'low'].map(p => ({
      name: p.charAt(0).toUpperCase() + p.slice(1),
      count: tasks.filter(t => t.priority === p).length
    }));
  }, [tasks]);

  // Per-member stats for managers
  const memberStats = useMemo(() => {
    if (!isManager) return [];
    const memberMap = {};
    tasks.forEach(t => {
      if (!memberMap[t.assigneeId]) {
        memberMap[t.assigneeId] = { name: t.assigneeName, total: 0, closed: 0, overdue: 0 };
      }
      memberMap[t.assigneeId].total++;
      if (t.status === 'closed') memberMap[t.assigneeId].closed++;
      if (getTATStatus(t) === 'red') memberMap[t.assigneeId].overdue++;
    });
    return Object.values(memberMap).sort((a, b) => b.total - a.total);
  }, [tasks, isManager]);

  // Recent activity
  const recentTasks = useMemo(() => tasks.slice(0, 5), [tasks]);

  // Auto-stop loading after 5 seconds even if no tasks
  const [forceShow, setForceShow] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setForceShow(true), 5000);
    return () => clearTimeout(t);
  }, []);

  if (loading && !forceShow) return <div className="page-loader"><div className="spinner"></div><span style={{ color: 'var(--text2)' }}>Loading dashboard...</span></div>;

  return (
    <div>
      <div className="topbar">
        <div className="topbar-title">📊 Dashboard</div>
        <div style={{ fontSize: 13, color: 'var(--text2)' }}>{format(new Date(), 'EEEE, dd MMMM yyyy')}</div>
      </div>

      <div className="page-content">
        {/* Welcome */}
        <div style={{ marginBottom: 22, padding: '18px 22px', background: 'linear-gradient(135deg, rgba(108,99,255,0.12), rgba(255,101,132,0.08))', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 'var(--radius)' }}>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
            👋 Welcome back, {userProfile?.name?.split(' ')[0]}!
          </div>
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>
            {isManager ? `You manage ${users.length} team members.` : 'Here\'s your task overview for today.'}
            {stats.overdue > 0 && <span style={{ color: 'var(--red)', marginLeft: 8 }}>⚠️ {stats.overdue} overdue task{stats.overdue > 1 ? 's' : ''} need attention!</span>}
          </div>
        </div>

        {/* Stat Cards */}
        <div className="stat-grid">
          <div className="stat-card s-blue">
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-sub">All assigned tasks</div>
          </div>
          <div className="stat-card s-green">
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats.closed}</div>
            <div className="stat-sub">{stats.total ? Math.round((stats.closed / stats.total) * 100) : 0}% completion rate</div>
          </div>
          <div className="stat-card s-red">
            <div className="stat-label">Overdue</div>
            <div className="stat-value">{stats.overdue}</div>
            <div className="stat-sub">Past TAT, not closed</div>
          </div>
          <div className="stat-card s-yellow">
            <div className="stat-label">Due Soon</div>
            <div className="stat-value">{stats.approaching}</div>
            <div className="stat-sub">Due today or tomorrow</div>
          </div>
          <div className="stat-card s-purple">
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats.inProgress}</div>
            <div className="stat-sub">Active right now</div>
          </div>
        </div>

        {/* Charts row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 22 }}>
          {/* Priority chart */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Tasks by Priority</div>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={priorityData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text2)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text2)' }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Status pie */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Status Distribution</div>
            {statusChartData.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <ResponsiveContainer width={140} height={140}>
                  <PieChart>
                    <Pie data={statusChartData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                      {statusChartData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {statusChartData.map(d => (
                    <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                      <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }}></div>
                      <span style={{ color: 'var(--text2)', flex: 1 }}>{d.name}</span>
                      <span style={{ fontWeight: 600 }}>{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text2)', fontSize: 13, paddingTop: 20 }}>No tasks yet</div>
            )}
          </div>
        </div>

        {/* Team Member Stats - Managers only */}
        {isManager && memberStats.length > 0 && (
          <div className="table-card" style={{ marginBottom: 22 }}>
            <div className="table-head-bar">
              <h3>👥 Team Performance</h3>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Total</th>
                    <th>Closed</th>
                    <th>Overdue</th>
                    <th>Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {memberStats.map((m, i) => {
                    const pct = m.total ? Math.round((m.closed / m.total) * 100) : 0;
                    return (
                      <tr key={i}>
                        <td style={{ fontWeight: 600 }}>{m.name}</td>
                        <td><span className="badge b-open">{m.total}</span></td>
                        <td><span className="badge b-closed">{m.closed}</span></td>
                        <td><span className={`badge ${m.overdue > 0 ? 'b-critical' : 'b-low'}`}>{m.overdue}</span></td>
                        <td style={{ minWidth: 120 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, height: 4, background: 'var(--surface2)', borderRadius: 2, overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--yellow)' : 'var(--red)', borderRadius: 2 }}></div>
                            </div>
                            <span style={{ fontSize: 12, color: 'var(--text2)', minWidth: 30 }}>{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Recent Tasks */}
        <div className="table-card">
          <div className="table-head-bar">
            <h3>🕐 Recent Tasks</h3>
          </div>
          {recentTasks.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><h3>No tasks yet</h3><p>Create your first task to get started</p></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Task</th><th>Assignee</th><th>Status</th><th>TAT</th></tr></thead>
                <tbody>
                  {recentTasks.map(t => {
                    const tatStatus = getTATStatus(t);
                    const tatColors = { green: 'var(--green)', yellow: 'var(--yellow)', red: 'var(--red)', normal: 'var(--text2)' };
                    return (
                      <tr key={t.id}>
                        <td style={{ fontWeight: 500 }}>{t.title}</td>
                        <td style={{ color: 'var(--text2)' }}>{t.assigneeName}</td>
                        <td><span className={`badge b-${t.status === 'in_progress' ? 'inprogress' : t.status}`}>{STATUS_LABELS[t.status]}</span></td>
                        <td style={{ color: tatColors[tatStatus], fontWeight: 500, fontSize: 12 }}>{t.tatDate || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}