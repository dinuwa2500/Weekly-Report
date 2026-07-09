'use strict';
'use client';

import React, { useState } from 'react';
import apiClient from '@/shared/api/apiClient';
import { User } from '@/entities/report/model/types';
import { AlertBox } from '@/shared/ui';

interface AuthFormProps {
  onAuthSuccess: (user: User) => void;
}

export default function AuthForm({ onAuthSuccess }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'team_member' | 'manager'>('team_member');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      if (isLogin) {
        const res = await apiClient.post<{ status: string; token: string; data: { user: User } }>(
          '/auth/login',
          { email, password }
        );
        if (res.data.token) {
          localStorage.setItem('token', res.data.token);
        }
        setSuccessMsg('Logged in successfully!');
        setTimeout(() => {
          onAuthSuccess(res.data.data.user);
        }, 800);
      } else {
        const res = await apiClient.post<{ status: string; token: string; data: { user: User } }>(
          '/auth/register',
          { name, email, password, role }
        );
        if (res.data.token) {
          localStorage.setItem('token', res.data.token);
        }
        setSuccessMsg('Account registered successfully! Logging you in...');
        setTimeout(() => {
          onAuthSuccess(res.data.data.user);
        }, 800);
      }
    } catch (err: any) {
      console.error(err);
      const errMsg = err.response?.data?.message || 'Authentication failed. Please verify credentials.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto overflow-hidden rounded-3xl bg-zinc-900 border border-zinc-800 shadow-2xl p-8 backdrop-blur-xl relative">
      {/* Decorative Glow */}
      <div className="absolute -top-24 -left-24 w-48 h-48 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full bg-indigo-600/20 blur-3xl" />

      <div className="relative z-10">
        <h2 className="text-2xl font-bold tracking-tight text-white text-center mb-1">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>
        <p className="text-sm text-zinc-400 text-center mb-6">
          {isLogin ? 'Access your weekly report dashboard' : 'Register to submit weekly status reports'}
        </p>

        {/* Auth Toggle Tabs */}
        <div className="flex p-1 bg-zinc-950 rounded-xl mb-6 border border-zinc-800">
          <button
            type="button"
            className={`flex-1 text-center py-2 text-sm font-semibold rounded-lg transition-all duration-250 cursor-pointer ${
              isLogin ? 'bg-zinc-850 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => {
              setIsLogin(true);
              setError(null);
              setSuccessMsg(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`flex-1 text-center py-2 text-sm font-semibold rounded-lg transition-all duration-250 cursor-pointer ${
              !isLogin ? 'bg-zinc-850 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => {
              setIsLogin(false);
              setError(null);
              setSuccessMsg(null);
            }}
          >
            Register
          </button>
        </div>

        {/* Feedback alerts */}
        {error && (
          <div className="mb-4">
            <AlertBox type="error" message={error} onClose={() => setError(null)} />
          </div>
        )}
        {successMsg && (
          <div className="mb-4">
            <AlertBox type="success" message={successMsg} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-650"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-650"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-650"
            />
          </div>

          {!isLogin && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Role Selection
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'team_member' | 'manager')}
                className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
              >
                <option value="team_member">Team Member (Submits Reports)</option>
                <option value="manager">Manager (Consolidated Dashboards)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] text-white font-semibold py-3 px-4 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-violet-500/50 mt-6 flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20 disabled:opacity-50"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Processing...
              </>
            ) : (
              isLogin ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
