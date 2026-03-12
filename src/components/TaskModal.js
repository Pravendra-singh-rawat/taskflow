// src/components/TaskModal.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createTask, updateTask } from '../hooks/useTasks';
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS } from '../utils/taskUtils';
import { format } from 'date-fns';

export default function TaskModal({ task, users, onClose, onSaved }) {
  const { userProfile, isManager } = useAuth();
  const { toast } = useToast();
  const isEdit = !!task;
  const [loading, setLoading] = useState(false);
  const [tatChanged, setTatChanged] = useState(false);

  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'open',
    assigneeId: task?.assigneeId || userProfile?.uid || '',
    tatDate: task?.tatDate || '',
    category: task?.category || '',
    tags: task?.tags?.join(', ') || '',
    // Flexible meta fields
    meta: task?.meta || {}
  });

  const originalTat = task?.tatDate || '';

  function setField(key, val) {
    setForm(p => ({ ...p, [key]: val }));
    if (key === 'tatDate' && isEdit && val !== originalTat) setTatChanged(true);
    if (key === 'tatDate' && isEdit && val === originalTat) setTatChanged(false);
  }

  // Determine assignable users
  const assignableUsers = isManager
    ? users
    : [users.find(u => u.id === userProfile?.uid)].filter(Boolean);

  const selectedAssignee = users.find(u => u.id === form.assigneeId);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) return toast('Task title is required', 'error');
    if (!form.tatDate) return toast('TAT date is required', 'error');
    if (!form.assigneeId) return toast('Please select an assignee', 'error');

    setLoading(true);
    try {
      const taskData = {
        ...form,
        assigneeId: form.assigneeId,
        assigneeName: selectedAssignee?.name || '',
        assigneeEmail: selectedAssignee?.email || '',
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean)
      };

      if (isEdit) {
        const note = tatChanged
          ? `TAT changed from ${originalTat} to ${form.tatDate} by ${userProfile.name}`
          : undefined;
        await updateTask(task.id, taskData, userProfile.name, note);

        if (tatChanged) {
          // Simulate TAT change email notification
          toast(`📧 TAT change email sent to ${selectedAssignee?.name} & manager`, 'warn');
          // In production: call a Firebase Cloud Function or email API here
          console.log('TAT_CHANGE_EMAIL:', {
            taskId: task.id,
            taskTitle: form.title,
            oldTat: originalTat,
            newTat: form.tatDate,
            assigneeEmail: selectedAssignee?.email,
            changedBy: userProfile.name,
            changedAt: new Date().toISOString()
          });
        }

        toast('Task updated ✅', 'success');
      } else {
        await createTask(taskData, userProfile);
        toast('Task created 🎉', 'success');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast(err.message || 'Failed to save task', 'error');
    }
    setLoading(false);
  }

  const minDate = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-hdr">
          <h3>{isEdit ? '✏️ Edit Task' : '➕ New Task'}</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Task Title *</label>
              <input className="form-control" placeholder="e.g. Prepare Q4 Financial Report"
                value={form.title} onChange={e => setField('title', e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" placeholder="Detailed description, instructions, links..."
                value={form.description} onChange={e => setField('description', e.target.value)} />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-control" value={form.priority} onChange={e => setField('priority', e.target.value)}>
                  {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">TAT Date *</label>
                <input className="form-control" type="date" min={minDate}
                  value={form.tatDate} onChange={e => setField('tatDate', e.target.value)} required />
                {tatChanged && (
                  <div className="tat-warn-box">⚠️ Changing TAT will send email notification to all responsible persons</div>
                )}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Assignee *</label>
                <select className="form-control" value={form.assigneeId}
                  onChange={e => setField('assigneeId', e.target.value)} required>
                  <option value="">— Select Person —</option>
                  {assignableUsers.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input className="form-control" placeholder="e.g. Finance, IT, HR"
                  value={form.category} onChange={e => setField('category', e.target.value)} />
              </div>
            </div>

            {isEdit && isManager && (
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={form.status} onChange={e => setField('status', e.target.value)}>
                  {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Tags <span style={{ color: 'var(--text2)', textTransform: 'none', fontWeight: 400 }}>(comma separated)</span></label>
              <input className="form-control" placeholder="urgent, client, review"
                value={form.tags} onChange={e => setField('tags', e.target.value)} />
            </div>

            {/* Future flexible columns - meta fields */}
            {Object.entries(form.meta).map(([key, val]) => (
              <div className="form-group" key={key}>
                <label className="form-label">{key}</label>
                <input className="form-control" value={val}
                  onChange={e => setForm(p => ({ ...p, meta: { ...p.meta, [key]: e.target.value } }))} />
              </div>
            ))}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Saving...' : isEdit ? '💾 Save Changes' : '🚀 Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
