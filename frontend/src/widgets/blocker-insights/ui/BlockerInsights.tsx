'use strict';
'use client';

import React from 'react';
import { DashboardMetrics } from '@/entities/report/model/types';

interface BlockerInsightsProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
}

export default function BlockerInsights({ metrics, loading }: BlockerInsightsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
        <div className="h-64 bg-zinc-900 border border-zinc-850 rounded-2xl" />
        <div className="h-64 bg-zinc-900 border border-zinc-850 rounded-2xl" />
      </div>
    );
  }

  if (!metrics) return null;

  const { topBlockedByUsers = [], blockerCategoryCounts = {} } = metrics;

  // Find the highest blocker count to scale the progress bars
  const maxBlockCount = topBlockedByUsers.length > 0 
    ? Math.max(...topBlockedByUsers.map(u => u.count)) 
    : 1;

  // Pre-load default categories to ensure all cards render
  const categories: { name: string; count: number; color: string; bg: string; border: string }[] = [
    { name: 'Technical', count: blockerCategoryCounts.Technical || 0, color: 'text-indigo-400', bg: 'bg-indigo-950/20', border: 'border-indigo-900/40' },
    { name: 'Design', count: blockerCategoryCounts.Design || 0, color: 'text-pink-400', bg: 'bg-pink-950/20', border: 'border-pink-900/40' },
    { name: 'Product', count: blockerCategoryCounts.Product || 0, color: 'text-emerald-400', bg: 'bg-emerald-950/20', border: 'border-emerald-900/40' },
    { name: 'External', count: blockerCategoryCounts.External || 0, color: 'text-amber-400', bg: 'bg-amber-950/20', border: 'border-amber-900/40' },
    { name: 'Other', count: blockerCategoryCounts.Other || 0, color: 'text-zinc-400', bg: 'bg-zinc-950/30', border: 'border-zinc-900/40' },
  ];

  const totalBlockers = categories.reduce((sum, c) => sum + c.count, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      {/* 1. TOP BLOCKED-BY USERS CARD */}
      <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 rounded-full blur-3xl" />
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Top Cross-Team Blocker Sources
          </h3>
          <p className="text-[10px] text-zinc-550 mb-5">
            Team members whose pending actions are currently stalling other profiles
          </p>

          {topBlockedByUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-2xl mb-1">✅</span>
              <span className="text-xs text-zinc-500 italic">No team blocks reported. Smooth execution!</span>
            </div>
          ) : (
            <div className="space-y-4">
              {topBlockedByUsers.map((user, idx) => {
                const percentage = Math.round((user.count / maxBlockCount) * 100);
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-medium">
                      <span className="text-white font-bold">{user.name}</span>
                      <span className="text-zinc-400 font-bold">
                        {user.count} {user.count === 1 ? 'delay' : 'delays'}
                      </span>
                    </div>
                    {/* Visual Progress bar */}
                    <div className="w-full bg-zinc-950 rounded-full h-2 overflow-hidden border border-zinc-850">
                      <div
                        className="bg-gradient-to-r from-violet-600 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="text-[9px] uppercase font-bold text-zinc-600 tracking-wide mt-6 border-t border-zinc-850/50 pt-3 select-none">
          ⚠️ Recommendations: Address dependency queues to unblock tracks.
        </div>
      </div>

      {/* 2. BLOCKERS BY CATEGORY CARD */}
      <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-full blur-3xl" />
        <div>
          <div className="flex justify-between items-baseline mb-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Blocker Category Breakdown
            </h3>
            {totalBlockers > 0 && (
              <span className="text-[10px] text-zinc-500 font-bold bg-zinc-950 px-2 py-0.5 rounded-full border border-zinc-850">
                {totalBlockers} total
              </span>
            )}
          </div>
          <p className="text-[10px] text-zinc-550 mb-5">
            Audit classification of blockers to isolate technical or design dependencies
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {categories.map((cat, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${cat.bg} ${cat.border}`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{cat.name}</span>
                <span className={`text-2xl font-black mt-2 block ${cat.color}`}>{cat.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-[9px] uppercase font-bold text-zinc-600 tracking-wide mt-6 border-t border-zinc-850/50 pt-3 select-none">
          📋 Categorized dependency logs help target structural issues.
        </div>
      </div>

    </div>
  );
}
