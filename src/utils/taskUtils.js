// src/utils/taskUtils.js
import { differenceInDays, isToday, isTomorrow, isPast, parseISO, format, isValid } from 'date-fns';

// ─── TAT Status Logic ────────────────────────────────────────────────────────
// GREEN  → Task is CLOSED
// YELLOW → TAT is tomorrow (approaching deadline)
// RED    → TAT is past and task is NOT closed
// NORMAL → TAT is 2+ days away
export function getTATStatus(task) {
  if (!task) return 'normal';
  if (task.status === 'closed') return 'green';

  const tat = task.tatDate ? parseISO(task.tatDate) : null;
  if (!tat || !isValid(tat)) return 'normal';

  if (isPast(tat) && !isToday(tat)) return 'red';
  if (isToday(tat) || isTomorrow(tat)) return 'yellow';
  return 'normal';
}

export function getTATLabel(task) {
  const status = getTATStatus(task);
  const tat = task.tatDate ? parseISO(task.tatDate) : null;
  if (!tat || !isValid(tat)) return '—';

  const formatted = format(tat, 'dd MMM yyyy');
  if (status === 'green') return formatted;
  if (status === 'red') {
    const days = differenceInDays(new Date(), tat);
    return `${formatted} (${days}d overdue)`;
  }
  if (status === 'yellow') {
    if (isToday(tat)) return `Today! ⚠️`;
    return `Tomorrow ⚠️`;
  }
  return formatted;
}

export function getTATColor(status) {
  const map = { green: '#22c55e', yellow: '#f59e0b', red: '#ef4444', normal: '#9090b0' };
  return map[status] || map.normal;
}

export function getRowClass(task) {
  const s = getTATStatus(task);
  if (s === 'red') return 'row-red';
  if (s === 'yellow') return 'row-yellow';
  if (s === 'green') return 'row-green';
  return '';
}

// ─── Status helpers ───────────────────────────────────────────────────────────
export const STATUSES = ['open', 'in_progress', 'review', 'closed'];
export const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  review: 'In Review',
  closed: 'Closed'
};
export const STATUS_BADGE = {
  open: 'badge-open',
  in_progress: 'badge-inprogress',
  review: 'badge-review',
  closed: 'badge-closed'
};

export const PRIORITIES = ['critical', 'high', 'medium', 'low'];
export const PRIORITY_LABELS = { critical: '🔴 Critical', high: '🟠 High', medium: '🔵 Medium', low: '⚪ Low' };
export const PRIORITY_BADGE = {
  critical: 'badge-critical',
  high: 'badge-high',
  medium: 'badge-medium',
  low: 'badge-low'
};

// ─── Dashboard stats ──────────────────────────────────────────────────────────
export function computeStats(tasks) {
  const total = tasks.length;
  const closed = tasks.filter(t => t.status === 'closed').length;
  const overdue = tasks.filter(t => getTATStatus(t) === 'red').length;
  const approaching = tasks.filter(t => getTATStatus(t) === 'yellow').length;
  const open = tasks.filter(t => t.status === 'open').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  return { total, closed, overdue, approaching, open, inProgress };
}

// ─── Email report builder ────────────────────────────────────────────────────
export function buildDailyReportHTML(tasks, userName) {
  const stats = computeStats(tasks);
  const rows = tasks.map(t => {
    const tatStatus = getTATStatus(t);
    const color = tatStatus === 'red' ? '#ef4444' : tatStatus === 'yellow' ? '#f59e0b' : tatStatus === 'green' ? '#22c55e' : '#9090b0';
    return `
      <tr style="border-bottom:1px solid #2a2a3d;">
        <td style="padding:10px 12px;font-size:13px;">${t.title}</td>
        <td style="padding:10px 12px;font-size:13px;">${STATUS_LABELS[t.status] || t.status}</td>
        <td style="padding:10px 12px;font-size:13px;color:${color};">${getTATLabel(t)}</td>
        <td style="padding:10px 12px;font-size:13px;">${t.priority || 'medium'}</td>
        <td style="padding:10px 12px;font-size:13px;">${t.assigneeName || '—'}</td>
      </tr>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'DM Sans',sans-serif;">
  <div style="max-width:680px;margin:0 auto;padding:32px 20px;">
    <div style="background:linear-gradient(135deg,#6c63ff,#ff6584);border-radius:12px;padding:24px;margin-bottom:24px;text-align:center;">
      <h1 style="color:white;margin:0;font-size:24px;">📋 Daily Task Report</h1>
      <p style="color:rgba(255,255,255,0.8);margin:6px 0 0;">For: ${userName} &nbsp;|&nbsp; ${format(new Date(),'dd MMM yyyy')}</p>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:24px;">
      <div style="background:#13131a;border:1px solid #2a2a3d;border-radius:10px;padding:16px;text-align:center;">
        <div style="font-size:28px;font-weight:800;color:#3b82f6;">${stats.total}</div>
        <div style="font-size:11px;color:#9090b0;text-transform:uppercase;letter-spacing:1px;">Total</div>
      </div>
      <div style="background:#13131a;border:1px solid #2a2a3d;border-radius:10px;padding:16px;text-align:center;">
        <div style="font-size:28px;font-weight:800;color:#22c55e;">${stats.closed}</div>
        <div style="font-size:11px;color:#9090b0;text-transform:uppercase;letter-spacing:1px;">Closed</div>
      </div>
      <div style="background:#13131a;border:1px solid #2a2a3d;border-radius:10px;padding:16px;text-align:center;">
        <div style="font-size:28px;font-weight:800;color:#ef4444;">${stats.overdue}</div>
        <div style="font-size:11px;color:#9090b0;text-transform:uppercase;letter-spacing:1px;">Overdue</div>
      </div>
      <div style="background:#13131a;border:1px solid #2a2a3d;border-radius:10px;padding:16px;text-align:center;">
        <div style="font-size:28px;font-weight:800;color:#f59e0b;">${stats.approaching}</div>
        <div style="font-size:11px;color:#9090b0;text-transform:uppercase;letter-spacing:1px;">Due Soon</div>
      </div>
    </div>
    <div style="background:#13131a;border:1px solid #2a2a3d;border-radius:10px;overflow:hidden;">
      <table width="100%" cellpadding="0" cellspacing="0" style="color:#e8e8f0;">
        <thead>
          <tr style="background:#1c1c28;">
            <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#9090b0;">Task</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#9090b0;">Status</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#9090b0;">TAT</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#9090b0;">Priority</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#9090b0;">Assignee</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p style="text-align:center;color:#9090b0;font-size:12px;margin-top:20px;">TaskFlow — Org Task Management System</p>
  </div>
</body>
</html>`;
}
