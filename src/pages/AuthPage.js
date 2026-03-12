// src/pages/AuthPage.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export default function AuthPage() {
  const [tab, setTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const { toast } = useToast();

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '', email: '', password: '', role: 'employee',
    department: '', managerId: ''
  });
  const [managers, setManagers] = useState([]);

  React.useEffect(() => {
    if (tab === 'register') {
      getDocs(collection(db, 'users')).then(snap => {
        const mgrs = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u => u.role === 'manager' || u.role === 'admin');
        setManagers(mgrs);
      }).catch(() => {});
    }
  }, [tab]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
      toast('Welcome back! 👋', 'success');
    } catch (err) {
      toast(err.message || 'Login failed', 'error');
    }
    setLoading(false);
  }

  async function handleRegister(e) {
    e.preventDefault();
    if (!regForm.name.trim()) return toast('Name is required', 'error');
    setLoading(true);
    try {
      await register(regForm.email, regForm.password, {
        name: regForm.name,
        role: regForm.role,
        department: regForm.department,
        managerId: regForm.managerId || null
      });
      toast('Account created! Welcome 🎉', 'success');
    } catch (err) {
      toast(err.message || 'Registration failed', 'error');
    }
    setLoading(false);
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-title">📋 TaskFlow</div>
          <div className="auth-logo-sub">Org Task Management</div>
        </div>

        <div className="auth-tabs">
          <button className={`auth-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>Sign In</button>
          <button className={`auth-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => setTab('register')}>Register</button>
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-control" type="email" placeholder="you@company.com" required
                value={loginForm.email} onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-control" type="password" placeholder="••••••••" required
                value={loginForm.password} onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))} />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              type="submit" disabled={loading}>
              {loading ? '⏳ Signing in...' : '🚀 Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" type="text" placeholder="Ramesh Kumar" required
                value={regForm.name} onChange={e => setRegForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-control" type="email" placeholder="you@company.com" required
                  value={regForm.email} onChange={e => setRegForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-control" type="password" placeholder="Min 6 chars" required minLength={6}
                  value={regForm.password} onChange={e => setRegForm(p => ({ ...p, password: e.target.value }))} />
              </div>
            </div>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-control" value={regForm.role} onChange={e => setRegForm(p => ({ ...p, role: e.target.value }))}>
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input className="form-control" type="text" placeholder="e.g. Finance"
                  value={regForm.department} onChange={e => setRegForm(p => ({ ...p, department: e.target.value }))} />
              </div>
            </div>
            {managers.length > 0 && (
              <div className="form-group">
                <label className="form-label">Reporting Manager</label>
                <select className="form-control" value={regForm.managerId} onChange={e => setRegForm(p => ({ ...p, managerId: e.target.value }))}>
                  <option value="">— Select Manager —</option>
                  {managers.map(m => <option key={m.id} value={m.id}>{m.name} ({m.department || m.role})</option>)}
                </select>
              </div>
            )}
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              type="submit" disabled={loading}>
              {loading ? '⏳ Creating...' : '✨ Create Account'}
            </button>
          </form>
        )}

        <div style={{ marginTop: 20, padding: '14px', background: 'rgba(108,99,255,0.08)', borderRadius: 8, fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--accent)' }}>🔧 First time setup?</strong><br />
          Register as <strong>Admin</strong> first, then add your team members. See the Setup Guide after login.
        </div>
      </div>
    </div>
  );
}
