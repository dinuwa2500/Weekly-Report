'use strict';
'use client';

import React, { useState } from 'react';
import { Report } from '@/entities/report/model/types';

interface DashboardChartsGridProps {
  reports: Report[];
}

export default function DashboardChartsGrid({ reports }: DashboardChartsGridProps) {
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; label: string; value: string } | null>(null);

  // --- DATA PREPARATION 1: Tasks Completed Trend ---
  // Group reports by weekStartDate, sum tasksCompleted length. Sort ascending.
  const getTrendData = () => {
    const groups: { [key: string]: { date: Date; count: number } } = {};
    reports.forEach((r) => {
      const dateStr = new Date(r.weekStartDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const taskCount = r.tasksCompleted?.length || 0;
      if (groups[dateStr]) {
        groups[dateStr].count += taskCount;
      } else {
        groups[dateStr] = { date: new Date(r.weekStartDate), count: taskCount };
      }
    });

    return Object.keys(groups)
      .map((key) => ({
        label: key,
        value: groups[key].count,
        date: groups[key].date,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(-6); // last 6 active weeks
  };

  // --- DATA PREPARATION 2: Submission Status Grid by Team Member ---
  // Count reports count per User
  const getMemberData = () => {
    const members: { [key: string]: { name: string; submitted: number; late: number; pending: number } } = {};
    reports.forEach((r) => {
      const uName = typeof r.user === 'object' ? r.user.name : 'Unknown User';
      const uId = typeof r.user === 'object' ? r.user._id : r.user;
      
      if (!members[uId]) {
        members[uId] = { name: uName, submitted: 0, late: 0, pending: 0 };
      }
      
      if (r.status === 'submitted') members[uId].submitted++;
      else if (r.status === 'late') members[uId].late++;
      else members[uId].pending++;
    });

    return Object.values(members).slice(0, 5); // limit to top 5 members for display spacing
  };

  // --- DATA PREPARATION 3: Task/Hours Distribution by Project ---
  // Count total tasks or hours logged per project
  const getProjectData = () => {
    const projects: { [key: string]: { name: string; hours: number; tasks: number } } = {};
    let totalTasks = 0;
    
    reports.forEach((r) => {
      const pName = typeof r.project === 'object' ? r.project.name : 'Unknown Project';
      const pId = typeof r.project === 'object' ? r.project._id : r.project;
      const tasksCount = r.tasksCompleted?.length || 0;
      const hours = r.hoursWorked || 0;

      if (!projects[pId]) {
        projects[pId] = { name: pName, hours: 0, tasks: 0 };
      }
      projects[pId].tasks += tasksCount;
      projects[pId].hours += hours;
      totalTasks += tasksCount;
    });

    return Object.values(projects).map((p) => ({
      name: p.name,
      tasks: p.tasks,
      hours: p.hours,
      percentage: totalTasks > 0 ? Math.round((p.tasks / totalTasks) * 100) : 0,
    }));
  };

  const trendData = getTrendData();
  const memberData = getMemberData();
  const projectData = getProjectData();

  // --- Chart 1 Parameters: SVG Line Graph ---
  const widthLine = 500;
  const heightLine = 200;
  const paddingLine = 35;
  const chartWidthLine = widthLine - paddingLine * 2;
  const chartHeightLine = heightLine - paddingLine * 2;

  const maxValLine = trendData.length > 0 ? Math.max(...trendData.map((d) => d.value), 5) : 5;

  const getCoordinatesLine = () => {
    if (trendData.length === 0) return [];
    return trendData.map((d, index) => {
      const x = paddingLine + (index / (trendData.length - 1 || 1)) * chartWidthLine;
      const y = paddingLine + chartHeightLine - (d.value / maxValLine) * chartHeightLine;
      return { x, y, label: d.label, value: d.value };
    });
  };

  const linePoints = getCoordinatesLine();
  const pathD = linePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaD = linePoints.length > 0 
    ? `${pathD} L ${linePoints[linePoints.length - 1].x} ${heightLine - paddingLine} L ${linePoints[0].x} ${heightLine - paddingLine} Z`
    : '';

  // --- Chart 3 Parameters: SVG Donut Ring ---
  let accumulatedPercent = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
      
      {/* Dynamic Tooltip */}
      {hoveredPoint && (
        <div
          className="absolute bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl text-[10px] text-zinc-300 shadow-2xl z-50 pointer-events-none transition-all duration-150"
          style={{ left: hoveredPoint.x + 15, top: hoveredPoint.y - 15 }}
        >
          <span className="block font-bold text-white mb-0.5">{hoveredPoint.label}</span>
          <span>Value: <span className="text-violet-400 font-extrabold">{hoveredPoint.value}</span></span>
        </div>
      )}

      {/* CHART 1: TASKS COMPLETED TREND */}
      <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-md">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Tasks Completed Trend
          </h4>
          <span className="text-[10px] text-zinc-550">Changelogs volume mapped across week timelines</span>
        </div>

        {trendData.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-zinc-650 italic">
            No historical entries found to plot trend.
          </div>
        ) : (
          <div className="mt-4">
            <svg viewBox={`0 0 ${widthLine} ${heightLine}`} className="w-full h-auto overflow-visible">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((val, idx) => {
                const yPos = paddingLine + chartHeightLine * val;
                return (
                  <line
                    key={idx}
                    x1={paddingLine}
                    y1={yPos}
                    x2={widthLine - paddingLine}
                    y2={yPos}
                    stroke="#27272a"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Gradient Area Fill */}
              {areaD && <path d={areaD} fill="url(#chartGradient)" />}

              {/* Primary Line */}
              {pathD && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#a78bfa"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Interaction Nodes */}
              {linePoints.map((pt, idx) => (
                <circle
                  key={idx}
                  cx={pt.x}
                  cy={pt.y}
                  r="5"
                  fill="#09090b"
                  stroke="#a78bfa"
                  strokeWidth="2.5"
                  className="cursor-pointer hover:r-7 transition-all"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const parentRect = e.currentTarget.parentElement?.parentElement?.getBoundingClientRect();
                    if (parentRect) {
                      setHoveredPoint({
                        x: rect.left - parentRect.left,
                        y: rect.top - parentRect.top,
                        label: `Week of ${pt.label}`,
                        value: `${pt.value} tasks completed`,
                      });
                    }
                  }}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              ))}

              {/* X Axis Labels */}
              {linePoints.map((pt, idx) => (
                <text
                  key={idx}
                  x={pt.x}
                  y={heightLine - 10}
                  fill="#71717a"
                  fontSize="9"
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {pt.label}
                </text>
              ))}
            </svg>
          </div>
        )}
      </div>

      {/* CHART 2: SUBMISSION COMPLIANCE BY USER */}
      <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-md">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Compliance Grid
          </h4>
          <span className="text-[10px] text-zinc-550">Weekly submission status parameters per member</span>
        </div>

        {memberData.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-zinc-650 italic">
            No member reports logged.
          </div>
        ) : (
          <div className="mt-4 space-y-3.5 py-1">
            {memberData.map((member, idx) => {
              const total = member.submitted + member.late + member.pending;
              const subPct = total > 0 ? (member.submitted / total) * 100 : 0;
              const latePct = total > 0 ? (member.late / total) * 100 : 0;
              const pendPct = total > 0 ? (member.pending / total) * 100 : 0;

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-bold text-zinc-300 truncate max-w-[120px]">
                      {member.name}
                    </span>
                    <span className="text-zinc-500 font-medium">
                      {member.submitted} Sub / {member.late} Late
                    </span>
                  </div>
                  {/* Stacked indicator bar */}
                  <div className="w-full h-3 bg-zinc-950 rounded-md overflow-hidden flex border border-zinc-850/50">
                    {member.submitted > 0 && (
                      <div
                        className="bg-emerald-500 h-full transition-all duration-300"
                        style={{ width: `${subPct}%` }}
                        title={`Submitted: ${member.submitted}`}
                      />
                    )}
                    {member.late > 0 && (
                      <div
                        className="bg-rose-500 h-full transition-all duration-300"
                        style={{ width: `${latePct}%` }}
                        title={`Late: ${member.late}`}
                      />
                    )}
                    {member.pending > 0 && (
                      <div
                        className="bg-amber-500 h-full transition-all duration-300"
                        style={{ width: `${pendPct}%` }}
                        title={`Pending: ${member.pending}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CHART 3: PROJECT WORKLOAD DISTRIBUTION */}
      <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-5 flex flex-col justify-between backdrop-blur-md">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
            Workload Distribution
          </h4>
          <span className="text-[10px] text-zinc-550">Ratio of work tasks allocated per project workspace</span>
        </div>

        {projectData.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-zinc-650 italic">
            No projects linked to report submissions.
          </div>
        ) : (
          <div className="mt-4 flex flex-col sm:flex-row items-center gap-6 justify-center">
            {/* Donut drawing */}
            <div className="relative h-28 w-28 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#1f1f23" strokeWidth="12" />
                {projectData.map((proj, idx) => {
                  const strokeWidth = 12;
                  const radius = 40;
                  const circumference = 2 * Math.PI * radius;
                  const strokeDasharray = circumference;
                  const strokeDashoffset = circumference - (proj.percentage / 100) * circumference;
                  
                  // Circular segment colors
                  const colors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];
                  const color = colors[idx % colors.length];
                  
                  const offsetAngle = (accumulatedPercent / 100) * circumference;
                  accumulatedPercent += proj.percentage;

                  return (
                    <circle
                      key={idx}
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="transparent"
                      stroke={color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      style={{ strokeDashoffset: strokeDashoffset }}
                      transform={`rotate(${offsetAngle / (circumference / 360)} 50 50)`}
                      className="transition-all duration-300"
                    />
                  );
                })}
              </svg>
              <div className="absolute text-center bg-zinc-900 rounded-full h-[62px] w-[62px] flex flex-col justify-center border border-zinc-850">
                <span className="text-xs font-bold text-white">Tasks</span>
                <span className="text-[10px] text-zinc-500">Breakdown</span>
              </div>
            </div>

            {/* Labels legend */}
            <div className="flex-1 space-y-2.5">
              {projectData.map((proj, idx) => {
                const colors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];
                const color = colors[idx % colors.length];

                return (
                  <div key={idx} className="flex items-center gap-2 text-[10px]">
                    <span className="w-2.5 h-2.5 rounded-md flex-shrink-0" style={{ backgroundColor: color }} />
                    <div className="truncate max-w-[100px] text-zinc-350" title={proj.name}>
                      {proj.name}
                    </div>
                    <span className="ml-auto font-bold text-white">{proj.percentage}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
