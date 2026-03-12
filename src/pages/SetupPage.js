// src/pages/SetupPage.js
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read their own profile; managers can read team
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId || 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'manager'];
    }
    // Tasks: read based on role (enforced in app), write if authenticated
    match /tasks/{taskId} {
      allow read, write: if request.auth != null;
    }
  }
}`;

const CLOUD_FUNCTION = `// functions/index.js
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');
admin.initializeApp();

// Daily report - triggered by Cloud Scheduler (cron: "0 9 * * *")
exports.sendDailyReport = functions.pubsub
  .schedule('0 9 * * *')
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    const db = admin.firestore();
    const usersSnap = await db.collection('users').where('isActive', '==', true).get();
    
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });

    for (const userDoc of usersSnap.docs) {
      const user = userDoc.data();
      const tasksSnap = await db.collection('tasks')
        .where('assigneeId', '==', userDoc.id).get();
      const tasks = tasksSnap.docs.map(d => d.data());
      
      // Build and send HTML report (use buildDailyReportHTML from taskUtils)
      await transporter.sendMail({
        from: '"TaskFlow" <noreply@yourorg.com>',
        to: user.email,
        subject: \`📋 Daily Task Report — \${new Date().toDateString()}\`,
        html: buildReportHTML(tasks, user.name)
      });
    }
    console.log('Daily reports sent!');
  });

// TAT Change Notification
exports.onTATChange = functions.firestore
  .document('tasks/{taskId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    if (before.tatDate === after.tatDate) return null;
    
    // Send email to assignee and their manager
    // ... email logic here
    console.log('TAT changed for task:', context.params.taskId);
  });`;

const ENV_TEMPLATE = `REACT_APP_FIREBASE_API_KEY=your_api_key_here
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=123456789
REACT_APP_FIREBASE_APP_ID=1:123456789:web:abcdef`;

export default function SetupPage() {
  const { userProfile } = useAuth();
  const [copied, setCopied] = useState('');

  function copy(text, key) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  }

  const Step = ({ num, title, children }) => (
    <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
      <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, fontFamily: 'var(--font-head)', flexShrink: 0 }}>{num}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, marginBottom: 8 }}>{title}</div>
        <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.8 }}>{children}</div>
      </div>
    </div>
  );

  const CodeBlock = ({ code, copyKey }) => (
    <div style={{ position: 'relative', marginTop: 8 }}>
      <pre style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, padding: '12px 14px', fontSize: 11, overflowX: 'auto', lineHeight: 1.6, color: 'var(--text2)' }}>{code}</pre>
      <button className="btn btn-ghost btn-xs" style={{ position: 'absolute', top: 8, right: 8 }} onClick={() => copy(code, copyKey)}>
        {copied === copyKey ? '✅ Copied!' : '📋 Copy'}
      </button>
    </div>
  );

  return (
    <div>
      <div className="topbar">
        <div className="topbar-title">⚙️ Setup Guide</div>
      </div>
      <div className="page-content" style={{ maxWidth: 760 }}>
        <div style={{ marginBottom: 24, padding: '16px 20px', background: 'linear-gradient(135deg, rgba(108,99,255,0.12), rgba(255,101,132,0.08))', border: '1px solid rgba(108,99,255,0.25)', borderRadius: 'var(--radius)' }}>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 16, fontWeight: 700, marginBottom: 4 }}>🚀 TaskFlow Setup Guide</div>
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>Follow these steps to fully configure your TaskFlow installation with Firebase.</div>
        </div>

        <Step num="1" title="Create Firebase Project">
          Go to <a href="https://console.firebase.google.com" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>console.firebase.google.com</a> → Create new project → Name it (e.g. "taskflow-org") → Disable Google Analytics (optional) → Create project.
        </Step>

        <Step num="2" title="Enable Authentication">
          In Firebase Console → Authentication → Get Started → Sign-in method → Enable <strong style={{ color: 'var(--text)' }}>Email/Password</strong> → Save.
        </Step>

        <Step num="3" title="Create Firestore Database">
          Firestore Database → Create Database → Start in <strong style={{ color: 'var(--text)' }}>Production mode</strong> → Choose region (asia-south1 for India) → Enable.
        </Step>

        <Step num="4" title="Set Firestore Security Rules">
          Firestore → Rules → Replace with:
          <CodeBlock code={FIRESTORE_RULES} copyKey="rules" />
        </Step>

        <Step num="5" title="Get Your Config Keys">
          Project Settings (⚙️) → Your apps → Add app (Web &lt;/&gt;) → Register → Copy config → Paste into <code style={{ background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, color: 'var(--accent2)' }}>.env</code> file:
          <CodeBlock code={ENV_TEMPLATE} copyKey="env" />
        </Step>

        <Step num="6" title="Set Up Email Notifications (Optional)">
          For automated daily emails and TAT change notifications, deploy Firebase Cloud Functions:
          <CodeBlock code={CLOUD_FUNCTION} copyKey="functions" />
          Uses Gmail or SendGrid (free: 100 emails/day). Run: <code style={{ background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, color: 'var(--accent2)' }}>firebase deploy --only functions</code>
        </Step>

        <Step num="7" title="Adding Future Columns / Fields">
          TaskFlow is built to be flexible. To add new task fields:
          <ol style={{ paddingLeft: 18, marginTop: 6 }}>
            <li>Use the <code style={{ background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, color: 'var(--accent2)' }}>meta</code> field in tasks — it's a free-form object for any extra data</li>
            <li>Or add new fields in <code style={{ background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, color: 'var(--accent2)' }}>TaskModal.js</code> inside the form</li>
            <li>Firestore is schema-less — new fields work automatically, no migrations needed</li>
            <li>Add the field to the task table in <code style={{ background: 'var(--surface2)', padding: '1px 6px', borderRadius: 4, color: 'var(--accent2)' }}>TasksPage.js</code></li>
          </ol>
        </Step>

        <Step num="8" title="Backup Strategy">
          Firebase free tier = 1GB. When approaching limit:
          <ol style={{ paddingLeft: 18, marginTop: 6 }}>
            <li>Firebase Console → Firestore → Export → Export to Cloud Storage (free 5GB)</li>
            <li>Or use the Reports page → export tasks to Excel/CSV monthly</li>
            <li>Set a reminder to export data quarterly</li>
            <li>Upgrade to Blaze plan only if you exceed 1GB (pay-as-you-go, still very cheap)</li>
          </ol>
        </Step>

        <div style={{ padding: '16px 18px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 'var(--radius)', fontSize: 13, lineHeight: 1.8 }}>
          <strong style={{ color: 'var(--green)' }}>✅ Firebase Free Tier Limits (Spark Plan)</strong><br />
          <span style={{ color: 'var(--text2)' }}>
            • Firestore: 1GB storage, 50K reads/day, 20K writes/day<br />
            • Authentication: Unlimited users<br />
            • Cloud Functions: 125K invocations/month<br />
            • <strong style={{ color: 'var(--text)' }}>No credit card required. Free forever.</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
