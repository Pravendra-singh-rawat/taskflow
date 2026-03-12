// src/pages/ReportsPage.js
import React, { useState, useMemo } from 'react';
import { useTasks } from '../hooks/useTasks';
import { useAuth } from '../context/AuthContext';
import { computeStats, getTATStatus, buildDailyReportHTML, STATUS_LABELS } from '../utils/taskUtils';
import { format } from 'date-fns';

export default function ReportsPage() {
  const { tasks, loading } = useTasks();
  const { userProfile } = useAuth();
  const [emailSent, setEmailSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewTab, setPreviewTab] = useState('summary');

  const stats = useMemo(() => computeStats(tasks), [tasks]);

  const overdueTasks = useMemo(() => tasks.filter(t => getTATStatus(t) === 'red'), [tasks]);
  const approachingTasks = useMemo(() => tasks.filter(t => getTATStatus(t) === 'yellow'), [tasks]);
  const closedTasks = useMemo(() => tasks.filter(t => t.status === 'closed'), [tasks]);

  const htmlReport = useMemo(() => buildDailyReportHTML(tasks, userProfile?.name || 'User'), [tasks, userProfile]);

  async function sendEmailReport() {
    setSending(true);
    // In production: call Firebase Cloud Function
    // await fetch('/api/send-daily-report', { method: 'POST', body: JSON.stringify({ userId: userProfile.uid }) })
    await new Promise(r => setTimeout(r, 1500)); // Simulate API call
    console.log('DAILY_REPORT_EMAIL:', {
      to: userProfile?.email,
      subject: `📋 Daily Task Report — ${format(new Date(), 'dd MMM yyyy')}`,
      html: htmlReport
    });
    setEmailSent(true);
    setSending(false);
    setTimeout(() => setEmailSent(false), 4000);
  }

  if (loading) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="topbar">
        <div className="topbar-title">📊 Reports & Email</div>
        <div className="topbar-actions">
          <button className="btn btn-primary" onClick={sendEmailReport} disabled={sending || emailSent}>
            {sending ? '⏳ Sending...' : emailSent ? '✅ Report Sent!' : '📧 Send Daily Report'}
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Email Setup Info */}
        <div className="setup-card" style={{ marginBottom: 20 }}>
          <h3>📧 Email Report System</h3>
          <p>Daily reports can be sent automatically using Firebase Cloud Functions + Gmail API or SendGrid (free tier).</p>
          <ol style={{ marginTop: 8, paddingLeft: 18 }}>
            <li>Deploy the included <code>functions/sendDailyReport.js</code> to Firebase</li>
            <li>Set up a Cloud Scheduler to trigger it daily at your preferred time</li>
            <li>Add your email API key (SendGrid free = 100 emails/day)</li>
            <li>Every user gets their own task report; managers get team summaries</li>
          </ol>
        </div>

        {/* Summary Stats */}
        <div className="stat-grid" style={{ marginBottom: 20 }}>
          <div className="stat-card s-blue"><div className="stat-label">Total Tasks</div><div className="stat-value">{stats.total}</div></div>
          <div className="stat-card s-green"><div className="stat-label">Completed</div><div className="stat-value">{stats.closed}</div></div>
          <div className="stat-card s-red"><div className="stat-label">Overdue</div><div className="stat-value">{stats.overdue}</div></div>
          <div className="stat-card s-yellow"><div className="stat-label">Due Soon</div><div className="stat-value">{stats.approaching}</div></div>
        </div>

        {/* Preview Tabs */}
        <div className="table-card" style={{ padding: 0 }}>
          <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 15, fontWeight: 700, marginBottom: 12 }}>📨 Report Preview</h3>
            <div className="tabs" style={{ marginBottom: 0 }}>
              {['summary', 'overdue', 'approaching', 'html'].map(tab => (
                <button key={tab} className={`tab ${previewTab === tab ? 'active' : ''}`} onClick={() => setPreviewTab(tab)}>
                  {tab === 'summary' ? '📋 Summary' : tab === 'overdue' ? `🔴 Overdue (${overdueTasks.length})` : tab === 'approaching' ? `🟡 Due Soon (${approachingTasks.length})` : '💻 Email HTML'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: 18 }}>
            {previewTab === 'summary' && (
              <div>
                <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>
                  Report for <strong style={{ color: 'var(--text)' }}>{userProfile?.name}</strong> — {format(new Date(), 'dd MMMM yyyy')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                  {[
                    { label: 'Total Tasks', val: stats.total, color: 'var(--blue)' },
                    { label: 'Completed', val: stats.closed, color: 'var(--green)' },
                    { label: 'Open', val: stats.open, color: 'var(--text)' },
                    { label: 'In Progress', val: stats.inProgress, color: 'var(--yellow)' },
                    { label: 'Overdue', val: stats.overdue, color: 'var(--red)' },
                    { label: 'Due Soon', val: stats.approaching, color: 'var(--yellow)' },
                    { label: 'Completion Rate', val: `${stats.total ? Math.round((stats.closed / stats.total) * 100) : 0}%`, color: 'var(--green)' },
                  ].map(item => (
                    <div key={item.label} style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px' }}>
                      <div style={{ fontSize: 11, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>{item.label}</div>
                      <div style={{ fontSize: 24, fontFamily: 'var(--font-head)', fontWeight: 800, color: item.color }}>{item.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {previewTab === 'overdue' && (
              <div>
                {overdueTasks.length === 0 ? (
                  <div className="empty-state"><div className="empty-icon">🎉</div><h3>No overdue tasks!</h3><p>Great job keeping up with deadlines</p></div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr><th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>Task</th><th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>Assignee</th><th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>TAT</th></tr></thead>
                    <tbody>
                      {overdueTasks.map(t => (
                        <tr key={t.id}>
                          <td style={{ padding: '10px 12px', fontSize: 13 }}>{t.title}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13, color: 'var(--text2)' }}>{t.assigneeName}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13, color: 'var(--red)', fontWeight: 600 }}>{t.tatDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {previewTab === 'approaching' && (
              <div>
                {approachingTasks.length === 0 ? (
                  <div className="empty-state"><div className="empty-icon">✅</div><h3>No tasks due soon</h3></div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr><th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>Task</th><th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>Assignee</th><th style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>TAT</th></tr></thead>
                    <tbody>
                      {approachingTasks.map(t => (
                        <tr key={t.id}>
                          <td style={{ padding: '10px 12px', fontSize: 13 }}>{t.title}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13, color: 'var(--text2)' }}>{t.assigneeName}</td>
                          <td style={{ padding: '10px 12px', fontSize: 13, color: 'var(--yellow)', fontWeight: 600 }}>{t.tatDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {previewTab === 'html' && (
              <div>
                <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 10 }}>This HTML is sent as the email body. Copy it to test in any email client:</p>
                <div className="email-preview">
                  <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: 11 }}>{htmlReport.substring(0, 2000)}...</pre>
                </div>
                <button className="btn btn-secondary btn-sm" style={{ marginTop: 10 }}
                  onClick={() => { navigator.clipboard.writeText(htmlReport); }}>
                  📋 Copy Full HTML
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Auto-schedule info */}
        <div style={{ marginTop: 20, padding: '16px 18px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: 13, color: 'var(--text2)', lineHeight: 1.8 }}>
          <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 6 }}>⏰ Automated Daily Email Schedule</strong>
          To auto-send emails daily, deploy the Firebase function and set a Cloud Scheduler trigger:<br />
          <code style={{ background: 'var(--surface2)', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: 'var(--accent2)' }}>0 9 * * *</code> → Sends every day at 9:00 AM IST<br />
          <code style={{ background: 'var(--surface2)', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: 'var(--accent2)' }}>0 18 * * 1-5</code> → Sends Mon-Fri at 6:00 PM IST (end of day)
        </div>
      </div>
    </div>
  );
}
