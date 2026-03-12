# 📋 TaskFlow — Org Task Management System

A complete task management system built with **React + Firebase** for your organisation.

## ✨ Features

- **Role-based access**: Admin → Manager → Employee hierarchy
- **TAT (Turnaround Time) system**: 
  - 🟡 Yellow = Due tomorrow (alert)
  - 🔴 Red = Overdue and not closed
  - 🟢 Green = Task closed
- **Manager views**: See all team member tasks
- **Employee views**: See only personal tasks
- **Real-time updates**: Firestore live sync
- **Daily email reports**: Firebase Cloud Functions
- **TAT change notifications**: Auto-email when deadline changes
- **Comments & Activity log**: Full task history
- **Dashboard**: Stats, charts, team performance
- **Flexible schema**: Add new columns anytime via `meta` field

---

## 🚀 Quick Start

### 1. Clone and install
```bash
git clone <your-repo>
cd taskflow
npm install
```

### 2. Firebase Setup
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create new project
3. Enable **Authentication → Email/Password**
4. Create **Firestore Database** (region: asia-south1 for India)
5. Add **Web App** → copy config

### 3. Configure environment
```bash
cp .env.example .env
# Edit .env with your Firebase config values
```

### 4. Set Firestore Rules
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId || 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['admin', 'manager'];
    }
    match /tasks/{taskId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 5. Run
```bash
npm start
```

### 6. First user
- Register with role **Admin**
- Then invite/register team members
- Assign managers to employees

---

## 📧 Email Setup (Optional)

Deploy Firebase Cloud Functions for automated emails:

```bash
npm install -g firebase-tools
firebase login
firebase init functions
cd functions && npm install nodemailer
firebase deploy --only functions
```

Set environment variables in Firebase:
```bash
firebase functions:config:set email.user="your@gmail.com" email.pass="your_app_password"
```

---

## 🏗️ Project Structure

```
src/
├── context/
│   ├── AuthContext.js      # User auth & role management
│   └── ToastContext.js     # Notifications
├── hooks/
│   └── useTasks.js         # Firestore real-time hooks + CRUD
├── utils/
│   └── taskUtils.js        # TAT logic, email HTML builder
├── pages/
│   ├── AuthPage.js         # Login / Register
│   ├── DashboardPage.js    # Stats & charts
│   ├── TasksPage.js        # Task list with filters
│   ├── TeamPage.js         # Org structure & user management
│   ├── ReportsPage.js      # Email reports
│   └── SetupPage.js        # Setup guide
├── components/
│   ├── Sidebar.js          # Navigation
│   ├── TaskModal.js        # Create/Edit task
│   └── TaskDetailModal.js  # Task detail view
└── styles/
    └── global.css          # All styles
```

---

## 🔧 Adding New Fields (Future-proof)

### Method 1: Meta field (zero code change)
Tasks already have a `meta: {}` object. Store any extra data there:
```js
meta: { clientName: "Tata Steel", invoiceNo: "INV-001", region: "North" }
```

### Method 2: Add a proper field
1. Add to `TaskModal.js` form
2. Add to `createTask()` in `useTasks.js`
3. Add column to table in `TasksPage.js`
4. No database migration needed (Firestore is schema-less)

---

## 💾 Backup Strategy

Firebase free tier = **1GB Firestore**.

**Monthly backup**:
- Firebase Console → Firestore → Import/Export → Export
- Download JSON backup to local machine

**Automated backup**:
- Export to Google Cloud Storage (5GB free)
- Set Cloud Scheduler to run monthly

---

## 📊 Firebase Free Tier Limits

| Feature | Free Limit |
|---------|-----------|
| Firestore storage | 1 GB |
| Reads | 50,000/day |
| Writes | 20,000/day |
| Auth users | Unlimited |
| Cloud Functions | 125K/month |
| **Cost** | **₹0 forever** |

---

## 🇮🇳 India-Friendly

- Firebase is hosted by Google — reliable in India
- Choose **asia-south1 (Mumbai)** region for lowest latency
- No VPN required, never been blocked in India
- Google Cloud infrastructure with 99.99% SLA
