// src/pages/TeamPage.js
import React, { useState } from 'react';
import { useUsers } from '../hooks/useTasks';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useToast } from '../context/ToastContext';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, serverTimestamp } from 'firebase/firestore';
import { auth } from '../firebase';

const ROLE_COLORS = {
  admin: { bg: 'rgba(168,85,247,0.12)', color: '#a855f7', border: 'rgba(168,85,247,0.22)' },
  manager: { bg: 'rgba(108,99,255,0.12)', color: 'var(--accent)', border: 'rgba(108,99,255,0.22)' },
  employee: { bg: 'rgba(59,130,246,0.12)', color: 'var(--blue)', border: 'rgba(59,130,246,0.22)' },
};

const AVATAR_COLORS = ['#6c63ff', '#ff6584', '#22c55e', '#f59e0b', '#3b82f6', '#a855f7', '#ef4444'];
function getAvatarColor(name) {
  let hash = 0;
  for (let c of (name || '')) hash = c.charCodeAt(0) + hash;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

// Empty form template
const EMPTY_FORM = {
  name: '', email: '', password: '', role: 'employee',
  department: '', managerId: '', phone: ''
};

export default function TeamPage() {
  const { users, loading } = useUsers();
  const { userProfile, isAdmin, isManager } = useAuth();
  const { toast } = useToast();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);

  const managers = users.filter(u => u.role === 'manager' || u.role === 'admin');

  // ── Create new employee ───────────────────────────────────────────────────
  async function handleAddEmployee(e) {
    e.preventDefault();
    if (!form.name.trim()) return toast('Name is required', 'error');
    if (!form.email.trim()) return toast('Email is required', 'error');
    if (form.password.length < 6) return toast('Password must be at least 6 characters', 'error');

    setSaving(true);
    try {
      // Create auth account
      const cred = await createUserWithEmailAndPassword(auth, form.email, form.password);

      // Save profile in Firestore
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        name: form.name,
        email: form.email,
        role: form.role,
        department: form.department || '',
        managerId: form.managerId || null,
        phone: form.phone || '',
        isActive: true,
        createdAt: serverTimestamp(),
        createdBy: userProfile.uid,
        meta: {}
      });

      toast(`✅ ${form.name} added successfully!`, 'success');
      setShowAddModal(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        toast('This email is already registered!', 'error');
      } else {
        toast(err.message || 'Failed to create employee', 'error');
      }
    }
    setSaving(false);
  }

  // ── Edit existing user ────────────────────────────────────────────────────
  async function saveUserEdit() {
    if (!editingUser) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', editingUser.id), {
        name: editingUser.name,
        role: editingUser.role,
        department: editingUser.department || '',
        managerId: editingUser.managerId || null,
        phone: editingUser.phone || '',
        isActive: editingUser.isActive
      });
      toast('User updated ✅', 'success');
      setEditingUser(null);
    } catch {
      toast('Failed to update user', 'error');
    }
    setSaving(false);
  }

  // ── Org chart helpers ─────────────────────────────────────────────────────
  const topLevel = users.filter(u => !u.managerId || u.role === 'admin');
  const getReports = (uid) => users.filter(u => u.managerId === uid);

  if (loading) return <div className="page-loader"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="topbar">
        <div className="topbar-title">👥 Team</div>
        <div style={{ fontSize: 13, color: 'var(--text2)', marginRight: 12 }}>{users.length} members</div>
        {(isAdmin || isManager) && (
          <button className="btn btn-primary" onClick={() => { setForm(EMPTY_FORM); setShowAddModal(true); }}>
            ➕ Add Employee
          </button>
        )}
      </div>

      <div className="page-content">

        {/* ── Org Chart ── */}
        <div className="table-card" style={{ marginBottom: 20, padding: 20 }}>
          <h3 style={{ fontFamily: 'var(--font-head)', fontSize: 15, fontWeight: 700, marginBottom: 18 }}>🏢 Organisation Structure</h3>
          {users.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">👥</div><h3>No team members yet</h3><p>Click "Add Employee" to get started</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {topLevel.map(u => {
                const reports = getReports(u.id);
                const rc = ROLE_COLORS[u.role] || ROLE_COLORS.employee;
                return (
                  <div key={u.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div className="avatar" style={{ background: getAvatarColor(u.name), color: 'white', width: 40, height: 40, borderRadius: 10 }}>
                        {(u.name || '?').charAt(0).toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text2)' }}>{u.email} {u.department ? `• ${u.department}` : ''}</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 12, background: rc.bg, color: rc.color, border: `1px solid ${rc.border}` }}>{u.role}</span>
                      {(isAdmin || isManager) && (
                        <button className="btn btn-ghost btn-xs" onClick={() => setEditingUser({ ...u })}>✏️</button>
                      )}
                    </div>
                    {reports.length > 0 && (
                      <div style={{ marginLeft: 52, marginTop: 10, paddingLeft: 16, borderLeft: '2px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {reports.map(r => {
                          const rrc = ROLE_COLORS[r.role] || ROLE_COLORS.employee;
                          return (
                            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div className="avatar" style={{ background: getAvatarColor(r.name), color: 'white', width: 32, height: 32, borderRadius: 8, fontSize: 12 }}>
                                {(r.name || '?').charAt(0).toUpperCase()}
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 500, fontSize: 13 }}>{r.name}</div>
                                <div style={{ fontSize: 11, color: 'var(--text2)' }}>{r.department || ''}</div>
                              </div>
                              <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: rrc.bg, color: rrc.color, border: `1px solid ${rrc.border}` }}>{r.role}</span>
                              {(isAdmin || isManager) && (
                                <button className="btn btn-ghost btn-xs" onClick={() => setEditingUser({ ...r })}>✏️</button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Full Table ── */}
        <div className="table-card">
          <div className="table-head-bar"><h3>All Members</h3></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Reports To</th>
                  <th>Status</th>
                  {(isAdmin || isManager) && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const mgr = users.find(m => m.id === u.managerId);
                  const rc = ROLE_COLORS[u.role] || ROLE_COLORS.employee;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div className="avatar" style={{ background: getAvatarColor(u.name), color: 'white', width: 30, height: 30, borderRadius: 8, fontSize: 12 }}>
                            {(u.name || '?').charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 600 }}>{u.name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text2)', fontSize: 12 }}>{u.email}</td>
                      <td><span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 12, background: rc.bg, color: rc.color, border: `1px solid ${rc.border}` }}>{u.role}</span></td>
                      <td style={{ color: 'var(--text2)' }}>{u.department || '—'}</td>
                      <td style={{ color: 'var(--text2)' }}>{mgr ? mgr.name : '—'}</td>
                      <td><span className={`badge ${u.isActive ? 'b-closed' : 'b-critical'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                      {(isAdmin || isManager) && (
                        <td><button className="btn btn-ghost btn-xs" onClick={() => setEditingUser({ ...u })}>✏️ Edit</button></td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ══ ADD EMPLOYEE MODAL ══════════════════════════════════════════════════ */}
      {showAddModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowAddModal(false)}>
          <div className="modal-box">
            <div className="modal-hdr">
              <h3>➕ Add New Employee</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <form onSubmit={handleAddEmployee}>
              <div className="modal-body">

                {/* Info box */}
                <div style={{ background: 'rgba(108,99,255,0.08)', border: '1px solid rgba(108,99,255,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>
                  💡 A new account will be created. Share the email & password with the employee so they can log in.
                </div>

                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" placeholder="e.g. Rahul Sharma" required
                    value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input className="form-control" type="email" placeholder="rahul@company.com" required
                      value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Temporary Password *</label>
                    <div style={{ position: 'relative' }}>
                      <input className="form-control" type={showPassword ? 'text' : 'password'}
                        placeholder="Min 6 characters" required minLength={6}
                        value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                        style={{ paddingRight: 40 }} />
                      <button type="button" onClick={() => setShowPassword(p => !p)}
                        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text2)', cursor: 'pointer', fontSize: 16 }}>
                        {showPassword ? '🙈' : '👁️'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select className="form-control" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      {isAdmin && <option value="admin">Admin</option>}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <input className="form-control" placeholder="e.g. Finance, IT, HR"
                      value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Reporting Manager</label>
                    <select className="form-control" value={form.managerId} onChange={e => setForm(p => ({ ...p, managerId: e.target.value }))}>
                      <option value="">— Select Manager —</option>
                      {managers.map(m => (
                        <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone (optional)</label>
                    <input className="form-control" placeholder="e.g. 9876543210"
                      value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Creating...' : '✨ Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ EDIT USER MODAL ═════════════════════════════════════════════════════ */}
      {editingUser && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditingUser(null)}>
          <div className="modal-box">
            <div className="modal-hdr">
              <h3>✏️ Edit: {editingUser.name}</h3>
              <button className="modal-close" onClick={() => setEditingUser(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-control" value={editingUser.name}
                  onChange={e => setEditingUser(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-control" value={editingUser.role}
                    onChange={e => setEditingUser(p => ({ ...p, role: e.target.value }))}>
                    <option value="employee">Employee</option>
                    <option value="manager">Manager</option>
                    {isAdmin && <option value="admin">Admin</option>}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-control" value={editingUser.department || ''}
                    onChange={e => setEditingUser(p => ({ ...p, department: e.target.value }))} />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Reporting Manager</label>
                  <select className="form-control" value={editingUser.managerId || ''}
                    onChange={e => setEditingUser(p => ({ ...p, managerId: e.target.value }))}>
                    <option value="">— No Manager —</option>
                    {managers.filter(m => m.id !== editingUser.id).map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-control" value={editingUser.phone || ''}
                    onChange={e => setEditingUser(p => ({ ...p, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={editingUser.isActive ? 'active' : 'inactive'}
                  onChange={e => setEditingUser(p => ({ ...p, isActive: e.target.value === 'active' }))}>
                  <option value="active">✅ Active</option>
                  <option value="inactive">❌ Inactive</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setEditingUser(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveUserEdit} disabled={saving}>
                {saving ? '⏳ Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}