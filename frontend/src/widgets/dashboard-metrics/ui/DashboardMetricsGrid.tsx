'use strict';
'use client';

import React from 'react';
import { DashboardMetrics } from '@/entities/report/model/types';

interface DashboardMetricsGridProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
}

export default function DashboardMetricsGrid({ metrics, loading }: DashboardMetricsGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 animate-pulse">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-32 bg-zinc-900 border border-zinc-850 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="text-center py-6 text-zinc-500 text-xs">
        No analytical metrics loaded.
      </div>
    );
  }

  const {
    totalReportsSubmittedThisWeek,
    totalTeamMembers,
    complianceRate,
    statusBreakdown,
    openBlockersCount,
    openBlockers,
    averageMorale,
  } = metrics;

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        
        {/* Card 1: Reports Submitted */}
        <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 rounded-full blur-2xl" />
          <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">
            Weekly Reports
          </span>
          <span className="block text-3xl font-extrabold text-white mt-1">
            {totalReportsSubmittedThisWeek}
          </span>
          <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
            Submitted for the current week
          </p>
        </div>

        {/* Card 2: Compliance Rate */}
        <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl" />
          <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">
            Compliance Rate
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-extrabold text-emerald-450">
              {complianceRate}%
            </span>
            <span className="text-xs text-zinc-500">
              ({totalReportsSubmittedThisWeek}/{totalTeamMembers} members)
            </span>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-zinc-950 rounded-full h-1.5 mt-3 overflow-hidden border border-zinc-850">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${complianceRate}%` }}
            />
          </div>
        </div>

        {/* Card 3: Status Breakdown */}
        <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl" />
          <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1.5">
            Submission Status
          </span>
          <div className="grid grid-cols-3 gap-2 mt-2">
            <div className="text-center bg-zinc-950/40 p-2 rounded-xl border border-zinc-850/50">
              <span className="block text-[10px] text-zinc-500">Sub</span>
              <span className="text-sm font-bold text-white">{statusBreakdown.submitted || 0}</span>
            </div>
            <div className="text-center bg-zinc-950/40 p-2 rounded-xl border border-zinc-850/50">
              <span className="block text-[10px] text-zinc-500">Late</span>
              <span className="text-sm font-bold text-rose-450">{statusBreakdown.late || 0}</span>
            </div>
            <div className="text-center bg-zinc-950/40 p-2 rounded-xl border border-zinc-850/50">
              <span className="block text-[10px] text-zinc-500">Pend</span>
              <span className="text-sm font-bold text-amber-450">{statusBreakdown.pending || 0}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Open Blockers */}
        <div className={`bg-zinc-900/60 border rounded-2xl p-6 relative overflow-hidden backdrop-blur-md transition-colors ${
          openBlockersCount > 0 ? 'border-rose-900/30 bg-rose-950/5' : 'border-zinc-850'
        }`}>
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl" />
          <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">
            Active Blockers
          </span>
          <span className={`block text-3xl font-extrabold mt-1 ${
            openBlockersCount > 0 ? 'text-rose-455' : 'text-white'
          }`}>
            {openBlockersCount}
          </span>
          <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${openBlockersCount > 0 ? 'bg-rose-500 animate-ping' : 'bg-zinc-650'}`} />
            Unresolved team blockers
          </p>
        </div>

        {/* Card 5: Team Morale Index */}
        <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl" />
          <span className="block text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1">
            Team Morale Index
          </span>
          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-3xl select-none leading-none">
              {(() => {
                const avg = averageMorale || 0;
                if (avg >= 4.5) return '😎';
                if (avg >= 3.5) return '😊';
                if (avg >= 2.5) return '🙂';
                if (avg >= 1.5) return '😕';
                return '😫';
              })()}
            </span>
            <div>
              <span className="block text-2xl font-extrabold text-white leading-none">
                {averageMorale !== undefined && averageMorale > 0 ? averageMorale : 'N/A'}
              </span>
              <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block mt-0.5">
                {(() => {
                  const avg = averageMorale || 0;
                  if (avg === 0) return 'No Data';
                  if (avg >= 4.5) return 'Excellent';
                  if (avg >= 3.5) return 'Good';
                  if (avg >= 2.5) return 'Neutral';
                  if (avg >= 1.5) return 'Struggling';
                  return 'Stressed';
                })()}
              </span>
            </div>
          </div>
          <p className="text-xs text-zinc-400 mt-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Weekly average rating
          </p>
        </div>

      </div>

      {/* Blockers details overlay panel if blockers > 0 */}
      {openBlockersCount > 0 && (
        <div className="bg-zinc-900 border border-rose-950/30 rounded-2xl p-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-rose-350 mb-3 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            Urgent Blockers Attention Center
          </h4>
          <div className="max-h-48 overflow-y-auto pr-2 space-y-3 scrollbar-thin">
            {openBlockers.map((blocker, idx) => (
              <div key={idx} className="bg-zinc-950 border border-zinc-850 p-3 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-white block leading-relaxed">
                    {blocker.text}
                  </span>
                  <span className="text-[10px] text-zinc-500 block">
                    Reported by <span className="text-zinc-300">{blocker.user}</span> on project <span className="text-zinc-300">{blocker.project}</span>
                  </span>
                </div>
                <span className="text-[9px] uppercase font-bold text-zinc-600 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800 self-start sm:self-center">
                  {new Date(blocker.submittedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
