import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authAPI } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('praviz_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await authAPI.me();
      setUser(data.user);
      return data.user;
    } catch {
      localStorage.removeItem('praviz_token');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const data = await authAPI.login({ email, password });
    localStorage.setItem('praviz_token', data.access_token);
    setUser(data.user);
    setAuthModalOpen(false);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authAPI.register(payload);
    localStorage.setItem('praviz_token', data.access_token);
    setUser(data.user);
    setAuthModalOpen(false);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('praviz_token');
    setUser(null);
  };

  const openAuthModal = (tab = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const permissions = user?.permissions || [];
  const entitledIds = user?.entitled_ids || user?.purchased_ids || [];
  const isStaff = Boolean(user?.is_staff);
  const isAdmin = user?.role === 'super_admin' || user?.role === 'admin';

  const hasPermission = useCallback(
    (perm) => permissions.includes(perm),
    [permissions]
  );

  const hasCourseAccess = useCallback(
    (courseId) => {
      if (!user) return false;
      if (permissions.includes('courses:manage')) return true;
      return entitledIds.includes(courseId);
    },
    [user, permissions, entitledIds]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isStaff,
        isAdmin,
        permissions,
        entitledIds,
        hasPermission,
        hasCourseAccess,
        login,
        register,
        logout,
        refreshUser,
        setUser,
        authModalOpen,
        setAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        openAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
