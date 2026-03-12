// src/context/AuthContext.js
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function register(email, password, profileData) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, 'users', cred.user.uid), {
      uid: cred.user.uid,
      email,
      name: profileData.name,
      role: profileData.role || 'employee', // 'admin' | 'manager' | 'employee'
      department: profileData.department || '',
      managerId: profileData.managerId || null,
      createdAt: serverTimestamp(),
      isActive: true,
      // Flexible extra fields — add any future columns here
      meta: profileData.meta || {}
    });
    return cred;
  }

  async function logout() {
    return signOut(auth);
  }

  async function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
  }

  async function fetchUserProfile(uid) {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      setUserProfile({ id: snap.id, ...snap.data() });
    }
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        await fetchUserProfile(user.uid);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const isManager = userProfile?.role === 'manager' || userProfile?.role === 'admin';
  const isAdmin = userProfile?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      currentUser, userProfile, loading,
      login, register, logout, resetPassword,
      isManager, isAdmin,
      refreshProfile: () => currentUser && fetchUserProfile(currentUser.uid)
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
