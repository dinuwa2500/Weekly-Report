'use strict';
'use client';

import React, { useState, useEffect } from 'react';
import AuthForm from '@/features/auth/ui/AuthForm';
import ReportForm from '@/features/submit-report/ui/ReportForm';
import ReportHistory from '@/features/submit-report/ui/ReportHistory';
import { reportApi } from '@/entities/report/api/reportApi';
import { User, Report } from '@/entities/report/model/types';
import apiClient from '@/shared/api/apiClient';

interface MemberReportsPageProps {
  currentUser?: User | null;
  onLogout?: () => void;
}

export default function MemberReportsPage({ currentUser, onLogout }: MemberReportsPageProps = {}) {
  const [user, setUser] = useState<User | null>(currentUser || null);
  const [authLoading, setAuthLoading] = useState(currentUser ? false : true);
  
  // Dashboard state
  const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit');
  const [history, setHistory] = useState<Report[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [editingReport, setEditingReport] = useState<Report | null>(null);

  // Sync user prop if passed
  useEffect(() => {
    if (currentUser !== undefined) {
      setUser(currentUser);
      setAuthLoading(false);
    }
  }, [currentUser]);

  // Authenticate user on mount
  useEffect(() => {
    if (currentUser) return;
    const checkAuthStatus = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setAuthLoading(false);
        return;
      }
      try {
        const response = await apiClient.get<{ status: string; data: { user: User } }>('/auth/me');
        setUser(response.data.data.user);
      } catch (err) {
        console.error('Auth state validation failed:', err);
        localStorage.removeItem('token');
      } finally {
        setAuthLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  // Fetch report history when user is logged in
  const fetchReportHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const reports = await reportApi.getHistory();
      setHistory(reports);
    } catch (err) {
      console.error('Failed to load report history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchReportHistory();
    }
  }, [user]);

  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
  };

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    }
    localStorage.removeItem('token');
    if (onLogout) {
      onLogout();
    } else {
      setUser(null);
      setHistory([]);
      setEditingReport(null);
      setActiveTab('submit');
    }
  };

  // Form submit success callback
  const handleFormSuccess = () => {
    setEditingReport(null);
    fetchReportHistory();
    setActiveTab('history');
  };

  // Edit action triggered from History list
  const handleEditReport = (report: Report) => {
    setEditingReport(report);
    setActiveTab('submit');
  };

  // Dashboard Stats Calculations
  const totalReports = history.length;
  const totalHoursWorked = history.reduce((sum, r) => sum + (r.hoursWorked || 0), 0);
  const distinctProjectsCount = new Set(
    history.map((r) => (typeof r.project === 'object' ? r.project._id : r.project))
  ).size;

  if (authLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-zinc-950 min-h-screen text-zinc-400">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-500 mb-4" />
        <span className="text-sm tracking-wider uppercase">Loading User Session...</span>
      </div>
    );
  }

  // Not logged in: Show auth screen
  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center bg-zinc-950 px-4 min-h-screen py-16">
        <AuthForm onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  return (
    <div className="flex-1 bg-zinc-950 text-white min-h-screen flex flex-col">
      {/* Top Navigation Hub */}
      <header className="border-b border-zinc-900 bg-zinc-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md shadow-violet-500/20">
              W
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">ReportHub</h1>
              <p className="text-[10px] text-zinc-500">Weekly Workspace Analytics</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <span className="block text-xs font-semibold text-white">{user.name}</span>
              <span className="block text-[10px] text-zinc-500 capitalize">{user.role.replace('_', ' ')}</span>
            </div>
            <button
              onClick={handleLogout}
              className="cursor-pointer bg-zinc-850 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Work Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Welcome Banner */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-3xl p-6 relative overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mb-2">
              Hello, {user.name.split(' ')[0]} 👋
            </h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Write, track, and analyze your team weekly reports. Keeping your tasks up-to-date helps teams stay transparent and aligned.
            </p>
          </div>
        </div>

        {/* Dynamic Metric Widgets */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center text-lg font-bold">
              📊
            </div>
            <div>
              <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Reports Submitted</span>
              <span className="text-xl font-bold text-white">{totalReports}</span>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center text-lg font-bold">
              ⏱️
            </div>
            <div>
              <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Total Hours Logged</span>
              <span className="text-xl font-bold text-white">{totalHoursWorked} hrs</span>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-lg font-bold">
              📁
            </div>
            <div>
              <span className="block text-[10px] text-zinc-500 uppercase font-semibold">Assigned Projects</span>
              <span className="text-xl font-bold text-white">{distinctProjectsCount}</span>
            </div>
          </div>
        </div>

        {/* Dashboard Tabs & Action Forms */}
        <div className="space-y-6">
          {/* Tabs header */}
          <div className="flex border-b border-zinc-850">
            <button
              onClick={() => {
                setActiveTab('submit');
                setEditingReport(null);
              }}
              className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                activeTab === 'submit' && !editingReport
                  ? 'border-violet-500 text-white font-extrabold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {editingReport ? 'Edit Draft' : 'Submit Weekly Report'}
            </button>
            <button
              onClick={() => {
                setActiveTab('history');
                setEditingReport(null);
              }}
              className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                activeTab === 'history'
                  ? 'border-violet-500 text-white font-extrabold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Report History
            </button>
          </div>

          {/* Form Tab */}
          {activeTab === 'submit' && (
            <div className="max-w-3xl">
              <ReportForm
                initialData={editingReport}
                onSuccess={handleFormSuccess}
                onCancel={editingReport ? () => { setEditingReport(null); setActiveTab('history'); } : undefined}
              />
            </div>
          )}

          {/* History Tab */}
          {activeTab === 'history' && (
            <ReportHistory
              reports={history}
              loading={historyLoading}
              onEditReport={handleEditReport}
              onRefresh={fetchReportHistory}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-zinc-900 mt-auto py-6 bg-zinc-900/10">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-zinc-600">
          &copy; {new Date().getFullYear()} ReportHub. Followed Feature-Sliced Design (FSD) architecture guidelines.
        </div>
      </footer>
    </div>
  );
}
