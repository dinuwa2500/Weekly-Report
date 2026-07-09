'use strict';
'use client';

import React from 'react';
import { Report } from '@/entities/report/model/types';

interface ReportHistoryProps {
  reports: Report[];
  loading: boolean;
  onEditReport: (report: Report) => void;
  onRefresh: () => void;
}

export default function ReportHistory({ reports, loading, onEditReport, onRefresh }: ReportHistoryProps) {
  
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusBadge = (status: 'submitted' | 'pending' | 'late') => {
    switch (status) {
      case 'submitted':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-450 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Submitted
          </span>
        );
      case 'late':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-450 border border-rose-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            Late
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-450 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <span>Submission History</span>
          <span className="text-xs font-normal text-zinc-500 bg-zinc-850 px-2 py-0.5 rounded-md">
            {reports.length} {reports.length === 1 ? 'Report' : 'Reports'}
          </span>
        </h3>
        <button
          onClick={onRefresh}
          className="text-xs uppercase font-bold text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1 cursor-pointer"
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18" />
          </svg>
          Sync Log
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center py-16 bg-zinc-900/50 border border-zinc-850 rounded-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500 mb-2" />
          <span className="text-sm text-zinc-500">Syncing history cache...</span>
        </div>
      ) : reports.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/50 border border-zinc-850 border-dashed rounded-3xl p-8">
          <svg className="mx-auto h-12 w-12 text-zinc-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-base font-semibold text-zinc-400">No reports found</p>
          <p className="text-xs text-zinc-550 mt-1 max-w-sm mx-auto">
            You haven't submitted any weekly reports yet. Click on the "Submit Report" tab to write your first status log!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {reports.map((report) => (
            <div
              key={report._id}
              className="bg-zinc-900 border border-zinc-850 rounded-2xl p-6 shadow-md hover:border-zinc-800 hover:shadow-lg transition-all duration-200 relative group overflow-hidden"
            >
              {/* Highlight bar */}
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-violet-600/30 group-hover:bg-violet-600 transition-colors" />

              {/* Header Info */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-zinc-850 mb-4">
                <div>
                  <h4 className="font-bold text-white text-base">
                    {typeof report.project === 'object' ? report.project.name : 'Unknown Project'}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Week of {formatDate(report.weekStartDate)} – {formatDate(report.weekEndDate)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(report.status)}
                  <button
                    onClick={() => onEditReport(report)}
                    className="cursor-pointer text-xs font-semibold bg-zinc-850 hover:bg-zinc-800 text-violet-300 hover:text-violet-200 border border-zinc-800 px-3 py-1.5 rounded-lg transition-all"
                  >
                    Edit Log
                  </button>
                </div>
              </div>

              {/* Report Body Lists */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                {/* Completed Tasks */}
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Completed Tasks
                  </h5>
                  <ul className="space-y-1.5 text-xs text-zinc-300 list-disc list-inside">
                    {report.tasksCompleted?.map((task, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {task}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Planned Tasks */}
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Planned Tasks
                  </h5>
                  {report.tasksPlanned && report.tasksPlanned.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-zinc-300 list-disc list-inside">
                      {report.tasksPlanned.map((task, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {task}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-xs text-zinc-650 italic">None specified</span>
                  )}
                </div>

                {/* Blockers */}
                <div className="space-y-2">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-zinc-550">
                    Blockers
                  </h5>
                  {report.blockers && report.blockers.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-zinc-300">
                      {report.blockers.map((b, idx) => {
                        const desc = typeof b === 'string' ? b : b.description;
                        const cat = typeof b === 'string' ? '' : b.category;
                        const blockedByUserObj = typeof b === 'string' ? null : b.blockedByUserId;
                        const blockedName = blockedByUserObj && typeof blockedByUserObj === 'object' ? blockedByUserObj.name : '';
                        return (
                          <li key={idx} className="leading-relaxed flex items-center gap-1.5 flex-wrap text-rose-350 font-medium">
                            <span className="text-rose-500">•</span>
                            <span>{desc}</span>
                            {cat && (
                              <span className="text-[8px] tracking-wider bg-rose-950/40 border border-rose-900/40 px-1 py-0.2 rounded uppercase font-extrabold text-rose-300">
                                {cat}
                              </span>
                            )}
                            {blockedName && (
                              <span className="text-[9px] text-zinc-550 lowercase">
                                (waiting on {blockedName})
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <span className="text-xs text-zinc-650 italic">No current blockers</span>
                  )}
                </div>
              </div>

              {/* Hours, Notes & Links Footer */}
              <div className="pt-4 border-t border-zinc-850/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs text-zinc-500">
                <div className="flex gap-4 items-center">
                  <div>
                    Hours worked: <span className="font-bold text-zinc-300">{report.hoursWorked} hrs</span>
                  </div>
                  {report.notes && (
                    <div className="truncate max-w-xs" title={report.notes}>
                      Notes: <span className="text-zinc-300">{report.notes}</span>
                    </div>
                  )}
                </div>

                {/* Links */}
                {report.links && report.links.length > 0 && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-[10px] uppercase font-bold text-zinc-550">Reference:</span>
                    {report.links.map((link, idx) => {
                      const label = link.replace(/https?:\/\/(www\.)?/, '').split('/')[0];
                      return (
                        <a
                          key={idx}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-zinc-850 hover:bg-zinc-800 text-violet-300 border border-zinc-800 px-2 py-0.5 rounded text-[10px] transition-colors truncate max-w-[120px]"
                        >
                          {label}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
