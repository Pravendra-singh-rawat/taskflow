// src/components/TaskDetailModal.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateTask, addComment } from '../hooks/useTasks';
import { getTATStatus, getTATLabel, STATUS_LABELS, STATUS_BADGE, PRIORITY_BADGE, PRIORITY_LABELS, STATUSES } from '../utils/taskUtils';
import { format, parseISO, isValid } from 'date-fns';

export default function TaskDetailModal({ task, onClose, onEdit }) {
  const { userProfile, isManager } = useAuth();
  const { toast } = useToast();
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const tatStatus = getTATStatus(task);
  const tatLabel = getTATLabel(task);

  async function handleStatusChange(newStatus) {
    setStatusUpdating(true);
    try {
      await updateTask(task.id, { status: newStatus }, userProfile.name, `Status changed to ${STATUS_LABELS[newStatus]}`);
      toast(`Status → ${STATUS_LABELS[newStatus]}`, 'success');
    } catch {
      toast('Failed to update status', 'error');
    }
    setStatusUpdating(false);
  }

  async function handleComment(e) {
    e.preventDefault();
    if (!comment.trim()) return;
    setPosting(true);
    try {
      await addComment(task.id, comment, userProfile);
      setComment('');
      toast('Comment added', 'success');
    } catch {
      toast('Failed to add comment', 'error');
    }
    setPosting(false);
  }

  const fmtDate = (d) => {
    if (!d) return '—';
    try {
      const parsed = typeof d === 'string' ? parseISO(d) : new Date(d.seconds * 1000);
      return isValid(parsed) ? format(parsed, 'dd MMM yyyy, hh:mm a') : '—';
    } catch { return '—'; }
  };

  const tatColors = { green: 'var(--green)', yellow: 'var(--yellow)', red: 'var(--red)', normal: 'var(--text2)' };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box modal-lg">
        <div className="modal-hdr">
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className={`badge ${PRIORITY_BADGE[task.priority] || 'b-medium'}`}>{PRIORITY_LABELS[task.priority]}</span>
              <span className={`badge ${STATUS_BADGE[task.status] || 'b-open'}`}>{STATUS_LABELS[task.status]}</span>
              {task.category && <span className="badge" style={{ background: 'rgba(168,85,247,0.1)', color: 'var(--purple)', border: '1px solid rgba(168,85,247,0.2)' }}>{task.category}</span>}
            </div>
            <h3 style={{ fontSize: 18 }}>{task.title}</h3>
          </div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {task.description && (
            <div style={{ background: 'var(--surface2)', borderRadius: 8, padding: '12px 14px', marginBottom: 16, fontSize: 13, lineHeight: 1.7, color: 'var(--text2)', border: '1px solid var(--border)' }}>
              {task.description}
            </div>
          )}

          <div className="detail-grid">
            <div className="detail-item">
              <div className="dl">Assignee</div>
              <div className="dv" style={{ fontWeight: 600 }}>👤 {task.assigneeName}</div>
            </div>
            <div className="detail-item">
              <div className="dl">Created By</div>
              <div className="dv">🧑‍💼 {task.createdByName}</div>
            </div>
            <div className="detail-item">
              <div className="dl">TAT / Deadline</div>
              <div className="dv tat-cell">
                <span className={`tat-dot tat-${tatStatus}`} style={{ width: 8, height: 8, borderRadius: '50%', display: 'inline-block', background: tatColors[tatStatus] }}></span>
                <span style={{ color: tatColors[tatStatus], fontWeight: 600 }}>{tatLabel}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="dl">Created At</div>
              <div className="dv">{fmtDate(task.createdAt)}</div>
            </div>
            {task.closedAt && (
              <div className="detail-item">
                <div className="dl">Closed At</div>
                <div className="dv" style={{ color: 'var(--green)' }}>{fmtDate(task.closedAt)}</div>
              </div>
            )}
            {task.tags?.length > 0 && (
              <div className="detail-item" style={{ gridColumn: '1/-1' }}>
                <div className="dl">Tags</div>
                <div className="dv" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {task.tags.map(tag => (
                    <span key={tag} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 12, padding: '2px 9px', fontSize: 11 }}>#{tag}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Status Change Buttons */}
          {(isManager || task.assigneeId === userProfile?.uid) && task.status !== 'closed' && (
            <div>
              <div className="section-title">Update Status</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {STATUSES.filter(s => s !== task.status).map(s => (
                  <button key={s} className={`btn btn-sm ${s === 'closed' ? 'btn-success' : 'btn-ghost'}`}
                    onClick={() => handleStatusChange(s)} disabled={statusUpdating}>
                    {s === 'closed' ? '✅' : s === 'in_progress' ? '▶️' : s === 'review' ? '🔍' : '📋'} {STATUS_LABELS[s]}
                  </button>
                ))}
                {isManager && (
                  <button className="btn btn-sm btn-ghost" onClick={onEdit}>✏️ Edit Task</button>
                )}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="section-title">💬 Comments ({task.comments?.length || 0})</div>
          <div className="comment-list">
            {(task.comments || []).length === 0 && (
              <div style={{ color: 'var(--text2)', fontSize: 13, padding: '8px 0' }}>No comments yet. Be the first!</div>
            )}
            {(task.comments || []).map(c => (
              <div key={c.id} className="comment-item">
                <div className="comment-meta">
                  <strong style={{ color: 'var(--text)' }}>{c.by}</strong>
                  {' · '}{format(parseISO(c.at), 'dd MMM, hh:mm a')}
                </div>
                <div className="comment-text">{c.text}</div>
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} className="comment-row" style={{ marginTop: 10 }}>
            <input className="form-control" placeholder="Add a comment..."
              value={comment} onChange={e => setComment(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-sm" disabled={posting || !comment.trim()}>
              {posting ? '...' : 'Post'}
            </button>
          </form>

          {/* Activity Log */}
          {(task.activityLog || []).length > 0 && (
            <>
              <div className="section-title">📋 Activity Log</div>
              <div className="activity-list">
                {[...(task.activityLog || [])].reverse().map((log, i) => (
                  <div key={i} className="activity-item">
                    <div className="act-dot"></div>
                    <div>
                      <span>{log.note}</span>
                      <div style={{ fontSize: 11, marginTop: 1 }}>
                        {log.at ? format(parseISO(log.at), 'dd MMM yyyy, hh:mm a') : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
