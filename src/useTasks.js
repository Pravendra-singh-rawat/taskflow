// src/hooks/useTasks.js
import { useState, useEffect } from 'react';
import {
  collection, query, where, onSnapshot, addDoc, updateDoc,
  doc, serverTimestamp, orderBy, getDocs, deleteDoc, getDoc
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

// ─── Fetch all team member UIDs under a manager (recursive) ──────────────────
export async function getTeamMemberIds(managerId) {
  const snap = await getDocs(query(collection(db, 'users'), where('managerId', '==', managerId)));
  const ids = snap.docs.map(d => d.id);
  // Recursively get sub-team members
  for (const id of [...ids]) {
    const subIds = await getTeamMemberIds(id);
    ids.push(...subIds);
  }
  return ids;
}

// ─── Main tasks hook ──────────────────────────────────────────────────────────
export function useTasks() {
  const { currentUser, userProfile, isManager } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teamIds, setTeamIds] = useState([]);

  useEffect(() => {
    if (!currentUser || !userProfile) return;

    let unsubscribe;

    const setupListener = async () => {
      let ids = [];
      if (isManager) {
        ids = await getTeamMemberIds(currentUser.uid);
        setTeamIds(ids);
      }

      // Build query based on role
      let q;
      if (userProfile.role === 'admin') {
        // Admin sees ALL tasks - no orderBy to avoid index requirement
        q = query(collection(db, 'tasks'));
      } else if (isManager) {
        // Manager sees own + team tasks
        const visibleIds = [currentUser.uid, ...ids];
        if (visibleIds.length === 1) {
          q = query(
            collection(db, 'tasks'),
            where('assigneeId', '==', currentUser.uid)
          );
        } else {
          q = query(
            collection(db, 'tasks'),
            where('assigneeId', 'in', visibleIds.slice(0, 10))
          );
        }
      } else {
        // Employee sees only their tasks
        q = query(
          collection(db, 'tasks'),
          where('assigneeId', '==', currentUser.uid)
        );
      }

      unsubscribe = onSnapshot(q, (snap) => {
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setTasks(data);
        setLoading(false);
      });
    };

    setupListener();
    return () => unsubscribe && unsubscribe();
  }, [currentUser, userProfile, isManager]);

  return { tasks, loading, teamIds };
}

// ─── Task CRUD operations ─────────────────────────────────────────────────────
export async function createTask(taskData, creatorProfile) {
  const task = {
    title: taskData.title,
    description: taskData.description || '',
    status: 'open',
    priority: taskData.priority || 'medium',
    assigneeId: taskData.assigneeId,
    assigneeName: taskData.assigneeName,
    assigneeEmail: taskData.assigneeEmail || '',
    createdById: creatorProfile.uid,
    createdByName: creatorProfile.name,
    tatDate: taskData.tatDate,
    tags: taskData.tags || [],
    category: taskData.category || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    closedAt: null,
    // Flexible meta field — add any future columns here
    meta: taskData.meta || {},
    comments: [],
    activityLog: [{
      action: 'created',
      by: creatorProfile.name,
      at: new Date().toISOString(),
      note: `Task created by ${creatorProfile.name}`
    }]
  };
  return addDoc(collection(db, 'tasks'), task);
}

export async function updateTask(taskId, updates, updaterName, note) {
  const taskRef = doc(db, 'tasks', taskId);
  const snap = await getDoc(taskRef);
  const existing = snap.data();

  const logEntry = {
    action: 'updated',
    by: updaterName,
    at: new Date().toISOString(),
    note: note || `Updated by ${updaterName}`
  };

  const activityLog = [...(existing.activityLog || []), logEntry];

  const payload = {
    ...updates,
    activityLog,
    updatedAt: serverTimestamp()
  };

  if (updates.status === 'closed') {
    payload.closedAt = serverTimestamp();
  }

  return updateDoc(taskRef, payload);
}

export async function addComment(taskId, comment, userProfile) {
  const taskRef = doc(db, 'tasks', taskId);
  const snap = await getDoc(taskRef);
  const existing = snap.data();
  const newComment = {
    id: Date.now().toString(),
    text: comment,
    by: userProfile.name,
    byId: userProfile.uid,
    at: new Date().toISOString()
  };
  return updateDoc(taskRef, {
    comments: [...(existing.comments || []), newComment],
    updatedAt: serverTimestamp()
  });
}

export async function deleteTask(taskId) {
  return deleteDoc(doc(db, 'tasks', taskId));
}

// ─── Users hook ───────────────────────────────────────────────────────────────
export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'users'), where('isActive', '==', true));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
  }, []);

  return { users, loading };
}