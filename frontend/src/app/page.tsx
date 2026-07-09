'use strict';
'use client';

import React, { useState, useEffect } from 'react';
import apiClient from '@/shared/api/apiClient';
import AuthForm from '@/features/auth/ui/AuthForm';
import MemberReportsPage from '@/pages/member-reports/ui/MemberReportsPage';
import ManagerDashboardPage from '@/pages/dashboard/ui/ManagerDashboardPage';
import { User } from '@/entities/report/model/types';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Authenticate session on mount
  useEffect(() => {
    const checkAuthStatus = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const response = await apiClient.get<{ status: string; data: { user: User } }>('/auth/me');
        setUser(response.data.data.user);
      } catch (err) {
        console.error('Session validation failed:', err);
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
  };

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      console.error('Logout request failed:', err);
    }
    localStorage.removeItem('token');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-zinc-950 min-h-screen text-zinc-400">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500 mb-4" />
        <span className="text-sm tracking-wider uppercase">Loading Session state...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center bg-zinc-950 px-4 min-h-screen py-16">
        <AuthForm onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  // Route to different dashboards based on role
  if (user.role === 'manager') {
    return <ManagerDashboardPage currentUser={user} onLogout={handleLogout} />;
  }

  return <MemberReportsPage currentUser={user} onLogout={handleLogout} />;
}
