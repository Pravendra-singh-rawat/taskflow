// src/hooks/useTasks.js
import { useState, useEffect } from 'react';
import {
  collection, query, where, onSnapshot, addDoc, updateDoc,
  doc, serverTimestamp, getDocs, deleteDoc, getDoc
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

export async function getTeamMemberIds(managerId) {
  try {
    const snap = await getDocs(query(collection(db, 'users'), where('managerId', '==', managerId)));
    const ids = snap.docs.map(d => d.id);
    for (const id of [...ids]) {
      const subIds = await getTeamMemberIds(id);
      ids.push(...subIds);
    }
    return ids;
  } catch (e) {
    return [];
  }
}

export function useTasks() {
  const { currentUser, userProfile, isManager } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teamIds, setTeamIds] = useState([]);

  useEffect(() => {
    if (!currentUser || !userProfile) {
      setLoading(false);
      return;
    }

    let unsubscribe;
    const timeout = setTimeout(() => setLoading(false), 6000);

    const setupListener = async () => {
      try {
        let ids = [];
        if (isManager) {
          ids = await getTeamMemberIds(currentUser.uid);
          setTeamIds(ids);
        }

        let q;
        if (userProfile.role === 'admin') {
          q = query(collection(db, 'tasks'));
        } else if (isManager) {
          const visibleIds = [currentUser.uid, ...ids];
          if (visibleIds.length <= 1) {
            q = query(collection(db, 'tasks'), where('assigneeId', '==', currentUser.uid));
          } else {
            q = query(collection(db, 'tasks'), where('assigneeId', 'in', visibleIds.slice(0, 10)));
          }
        } else {
          q = query(collection(db, 'tasks'), where('assigneeId', '==', currentUser.uid));
        }

        unsubscribe = onSnapshot(q,
          (snap) => {
            const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            setTasks(data);
            setLoading(false);
            clearTimeout(timeout);
          },
          (error) => {
            console.error('Tasks error:', error);
            setTasks([]);
            setLoading(false);
            clearTimeout(timeout);
          }
        );
      } catch (error) {
        console.error('Setup error:', error);
        setTasks([]);
        setLoading(false);
        clearTimeout(timeout);
      }
    };

    setupListener();
    return () => { unsubscribe && unsubscribe(); clearTimeout(timeout); };
  }, [currentUser?.uid, userProfile?.role, isManager]);

  return { tasks, loading, teamIds };
}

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
  const payload = { ...updates, activityLog, updatedAt: serverTimestamp() };
  if (updates.status === 'closed') payload.closedAt = serverTimestamp();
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

export function useUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'users'), where('isActive', '==', true));
    const unsub = onSnapshot(q,
      (snap) => {
        setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (error) => {
        console.error('Users error:', error);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  return { users, loading };
}