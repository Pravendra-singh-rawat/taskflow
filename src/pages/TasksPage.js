// src/pages/TasksPage.js
import React, { useState, useMemo } from 'react';
import { useTasks, useUsers, updateTask, deleteTask } from '../hooks/useTasks';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getTATStatus, getTATLabel, getRowClass, STATUS_LABELS, STATUS_BADGE, PRIORITY_LABELS, PRIORITY_BADGE, STATUSES } from '../utils/taskUtils';
import TaskModal from '../components/TaskModal';
import TaskDetailModal from '../components/TaskDetailModal';

export default function TasksPage() {
  const { tasks, loading } = useTasks();
  const { users } = useUsers();
  const { userProfile, isManager } = useAuth();
  const { toast } = useToast();

  const [showCreate, setShowCreate] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [filterTAT, setFilterTAT] = useState('');

  const filtered = useMemo(() => {
    return tasks.filter(t => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.assigneeName?.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterStatus && t.status !== filterStatus) return false;
      if (filterPriority && t.priority !== filterPriority) return false;
      if (filterAssignee && t.assigneeId !== filterAssignee) return false;
      if (filterTAT) {
        const tat = getTATStatus(t);
        if (filterTAT === 'overdue' && tat !== 'red') return false;
        if (filterTAT === 'approaching' && tat !== 'yellow') return false;
        if (filterTAT === 'closed' && tat !== 'green') return false;
        if (filterTAT === 'normal' && tat !== 'normal') return false;
      }
      return true;
    });
  }, [tasks, search, filterStatus, filterPriority, filterAssignee, filterTAT]);

  async function handleQuickStatus(task, status) {
    try {
      await updateTask(task.id, { status }, userProfile.name);
      toast(`Marked as ${STATUS_LABELS[status]}`, 'success');
    } catch {
      toast('Failed to update', 'error');
    }
  }

  async function handleDelete(task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try {
      await deleteTask(task.id);
      toast('Task deleted', 'success');
    } catch {
      toast('Failed to delete', 'error');
    }
  }

  const tatColors = { green: 'var(--green)', yellow: 'var(--yellow)', red: 'var(--red)', normal: 'var(--text2)' };
  const overdueCount = tasks.filter(t => getTATStatus(t) === 'red').length;

  if (loading) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="topbar">
        <div className="topbar-title">
          📋 Tasks
          {overdueCount > 0 && <span style={{ marginLeft: 10, fontSize: 12, background: 'rgba(239,68,68,0.15)', color: 'var(--red)', border: '1px solid rgba(239,68,68,0.25)', padding: '2px 10px', borderRadius: 12, fontFamily: 'var(--font-body)', fontWeight: 600 }}>⚠️ {overdueCount} Overdue</span>}
        </div>
        <div className="topbar-actions">
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>➕ New Task</button>
        </div>
      </div>

      <div className="page-content">
        {/* Filters */}
        <div className="filter-bar">
          <input className="search-box" placeholder="🔍 Search tasks or assignee..." value={search} onChange={e => setSearch(e.target.value)} />
          <select className="filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <select className="filter-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
            <option value="">All Priority</option>
            {['critical', 'high', 'medium', 'low'].map(p => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
          </select>
          <select className="filter-select" value={filterTAT} onChange={e => setFilterTAT(e.target.value)}>
            <option value="">All TAT</option>
            <option value="overdue">🔴 Overdue</option>
            <option value="approaching">🟡 Due Soon</option>
            <option value="closed">🟢 Closed</option>
            <option value="normal">⚪ Normal</option>
          </select>
          {isManager && (
            <select className="filter-select" value={filterAssignee} onChange={e => setFilterAssignee(e.target.value)}>
              <option value="">All Members</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          )}
          {(search || filterStatus || filterPriority || filterAssignee || filterTAT) && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterStatus(''); setFilterPriority(''); setFilterAssignee(''); setFilterTAT(''); }}>✕ Clear</button>
          )}
          <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text2)' }}>{filtered.length} task{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Table */}
        <div className="table-card">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No tasks found</h3>
              <p>{tasks.length === 0 ? 'Create your first task to get started!' : 'Try adjusting your filters'}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th>
                    {isManager && <th>Assignee</th>}
                    <th>Priority</th>
                    <th>Status</th>
                    <th>TAT / Deadline</th>
                    <th>Category</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(task => {
                    const tatStatus = getTATStatus(task);
                    const rowClass = getRowClass(task);
                    return (
                      <tr key={task.id} className={rowClass} style={{ cursor: 'pointer' }}>
                        <td onClick={() => setDetailTask(task)}>
                          <div style={{ fontWeight: 600, marginBottom: 3 }}>{task.title}</div>
                          {task.tags?.length > 0 && (
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {task.tags.slice(0, 3).map(tag => (
                                <span key={tag} style={{ fontSize: 10, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '1px 7px', color: 'var(--text2)' }}>#{tag}</span>
                              ))}
                            </div>
                          )}
                        </td>
                        {isManager && <td onClick={() => setDetailTask(task)} style={{ color: 'var(--text2)' }}>👤 {task.assigneeName}</td>}
                        <td onClick={() => setDetailTask(task)}>
                          <span className={`badge ${PRIORITY_BADGE[task.priority] || 'b-medium'}`}>{PRIORITY_LABELS[task.priority]}</span>
                        </td>
                        <td onClick={() => setDetailTask(task)}>
                          <span className={`badge b-${task.status === 'in_progress' ? 'inprogress' : task.status}`}>{STATUS_LABELS[task.status]}</span>
                        </td>
                        <td onClick={() => setDetailTask(task)}>
                          <div className="tat-cell">
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: tatColors[tatStatus], display: 'inline-block', flexShrink: 0, boxShadow: tatStatus !== 'normal' ? `0 0 5px ${tatColors[tatStatus]}` : 'none' }}></span>
                            <span style={{ color: tatColors[tatStatus], fontWeight: tatStatus !== 'normal' ? 600 : 400, fontSize: 12 }}>{getTATLabel(task)}</span>
                          </div>
                        </td>
                        <td onClick={() => setDetailTask(task)} style={{ color: 'var(--text2)', fontSize: 12 }}>{task.category || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {task.status !== 'closed' && (task.assigneeId === userProfile?.uid || isManager) && (
                              <button className="btn btn-success btn-xs" title="Mark Closed"
                                onClick={e => { e.stopPropagation(); handleQuickStatus(task, 'closed'); }}>✅</button>
                            )}
                            {isManager && (
                              <>
                                <button className="btn btn-ghost btn-xs" title="Edit"
                                  onClick={e => { e.stopPropagation(); setEditTask(task); }}>✏️</button>
                                <button className="btn btn-danger btn-xs" title="Delete"
                                  onClick={e => { e.stopPropagation(); handleDelete(task); }}>🗑️</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showCreate && <TaskModal users={users} onClose={() => setShowCreate(false)} onSaved={() => {}} />}
      {editTask && <TaskModal task={editTask} users={users} onClose={() => setEditTask(null)} onSaved={() => {}} />}
      {detailTask && (
        <TaskDetailModal
          task={tasks.find(t => t.id === detailTask.id) || detailTask}
          onClose={() => setDetailTask(null)}
          onEdit={() => { setEditTask(detailTask); setDetailTask(null); }}
        />
      )}
    </div>
  );
}
