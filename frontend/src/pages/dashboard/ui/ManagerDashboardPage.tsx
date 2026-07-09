'use strict';
'use client';

import React, { useState, useEffect } from 'react';
import apiClient from '@/shared/api/apiClient';
import { projectApi } from '@/entities/project/api/projectApi';
import { reportApi } from '@/entities/report/api/reportApi';
import { User, Project, Report, DashboardMetrics } from '@/entities/report/model/types';
import DashboardMetricsGrid from '@/widgets/dashboard-metrics/ui/DashboardMetricsGrid';
import DashboardChartsGrid from '@/widgets/dashboard-charts/ui/DashboardChartsGrid';
import AIChatWidget from '@/widgets/ai-chat-widget/ui/AIChatWidget';
import { BlockerInsights } from '@/widgets/blocker-insights';

interface ManagerDashboardPageProps {
  onLogout: () => void;
  currentUser: User;
}

export default function ManagerDashboardPage({ onLogout, currentUser }: ManagerDashboardPageProps) {
  // Tabs: analytics vs project-admin
  const [activeTab, setActiveTab] = useState<'analytics' | 'projects'>('analytics');

  // Main reports & metrics data
  const [reports, setReports] = useState<Report[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Loading states
  const [loadingData, setLoadingData] = useState(true);
  const [loadingProjects, setLoadingProjects] = useState(false);
  
  // Filter variables
  const [filterUser, setFilterUser] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Project Admin Variables
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [editingProj, setEditingProj] = useState<Project | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editActive, setEditActive] = useState(true);

  // Success / Error alerts
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Fetch initial selectors list (users & projects)
  const fetchSelectors = async () => {
    try {
      const activeProjects = await projectApi.getProjects();
      setProjects(activeProjects);
      
      const usersRes = await apiClient.get<{ status: string; data: { users: User[] } }>('/auth/users');
      // filter out managers, or keep them all (managers can write reports too)
      setUsers(usersRes.data.data.users);
    } catch (err) {
      console.error('Failed to load filter directories:', err);
    }
  };

  // Fetch metrics & filtered reports
  const refreshAnalytics = async () => {
    setLoadingData(true);
    setErrorMsg(null);
    try {
      // 1. Fetch dashboard metrics
      const computedMetrics = await reportApi.getDashboardMetrics();
      setMetrics(computedMetrics);

      // 2. Fetch filtered summary reports
      const filters = {
        ...(filterUser && { user: filterUser }),
        ...(filterProject && { project: filterProject }),
        ...(filterStartDate && { startDate: filterStartDate }),
        ...(filterEndDate && { endDate: filterEndDate }),
      };
      const summaryReports = await reportApi.getTeamSummary(filters);
      setReports(summaryReports);
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Failed to aggregate dashboard analytics reports.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    fetchSelectors();
  }, []);

  useEffect(() => {
    refreshAnalytics();
  }, [filterUser, filterProject, filterStartDate, filterEndDate]);

  // Project Operations: Create
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!projName.trim()) return;

    try {
      setLoadingProjects(true);
      await projectApi.createProject({
        name: projName.trim(),
        description: projDesc.trim() || undefined,
      });
      setProjName('');
      setProjDesc('');
      setSuccessMsg('Project created successfully!');
      fetchSelectors(); // refresh dropdown list
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to create new project.');
    } finally {
      setLoadingProjects(false);
    }
  };

  // Project Operations: Update
  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!editingProj || !editName.trim()) return;

    try {
      setLoadingProjects(true);
      await projectApi.updateProject(editingProj._id, {
        name: editName.trim(),
        description: editDesc.trim(),
        isActive: editActive,
      });
      setEditingProj(null);
      setSuccessMsg('Project updated successfully!');
      fetchSelectors();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to update project details.');
    } finally {
      setLoadingProjects(false);
    }
  };

  // Project Operations: Delete
  const handleDeleteProject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this project? This action is permanent.')) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      setLoadingProjects(true);
      await projectApi.deleteProject(id);
      setSuccessMsg('Project deleted successfully.');
      fetchSelectors();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Failed to delete project. Check if reports reference this project.');
    } finally {
      setLoadingProjects(false);
    }
  };

  // Setup editing state
  const startEditProject = (p: Project) => {
    setEditingProj(p);
    setEditName(p.name);
    setEditDesc(p.description || '');
    setEditActive(p.isActive);
  };

  const clearFilters = () => {
    setFilterUser('');
    setFilterProject('');
    setFilterStartDate('');
    setFilterEndDate('');
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="flex-1 bg-zinc-950 text-white min-h-screen flex flex-col">
      {/* Navigation Header */}
      <header className="border-b border-zinc-900 bg-zinc-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md shadow-violet-500/20">
              M
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">Manager Console</h1>
              <p className="text-[10px] text-zinc-550">Consolidated Workspace Insights</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <span className="block text-xs font-semibold text-white">{currentUser.name}</span>
              <span className="block text-[10px] text-zinc-550 capitalize">Manager Dashboard</span>
            </div>
            <button
              onClick={onLogout}
              className="cursor-pointer bg-zinc-850 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 hover:text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Console Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Banner */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-3xl p-6 relative overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 w-80 h-80 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mb-2">
              Manager Control Center 📊
            </h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Track team submissions, inspect pending deliverables, view workload ratios, and manage project workspaces.
            </p>
          </div>
        </div>

        {/* Global Feedback alerts */}
        {errorMsg && (
          <div className="p-4 bg-red-950/40 border border-red-800 text-red-200 text-xs rounded-xl flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0 animate-pulse" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-4 bg-emerald-950/40 border border-emerald-800 text-emerald-250 text-xs rounded-xl flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Tabs Control */}
        <div className="space-y-6">
          <div className="flex border-b border-zinc-850">
            <button
              onClick={() => setActiveTab('analytics')}
              className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                activeTab === 'analytics'
                  ? 'border-violet-500 text-white font-extrabold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Analytics & Submission Log
            </button>
            <button
              onClick={() => setActiveTab('projects')}
              className={`py-3 px-6 text-sm font-bold border-b-2 cursor-pointer transition-all ${
                activeTab === 'projects'
                  ? 'border-violet-500 text-white font-extrabold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Project Administration
            </button>
          </div>

          {/* TAB 1: ANALYTICS CONSOLE */}
          {activeTab === 'analytics' && (
            <div className="space-y-8">
              
              {/* FILTERS CARD */}
              <div className="bg-zinc-900/60 border border-zinc-850 rounded-2xl p-5 backdrop-blur-md space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Console Data Filters
                  </h3>
                  <button
                    onClick={clearFilters}
                    className="text-[10px] uppercase font-bold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Team Member Filter */}
                  <div>
                    <span className="block text-[9px] text-zinc-550 uppercase mb-1">Team Member</span>
                    <select
                      value={filterUser}
                      onChange={(e) => setFilterUser(e.target.value)}
                      className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-violet-500 transition-all"
                    >
                      <option value="">All Team Members</option>
                      {users.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.role.replace('_', ' ')})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Project Workspace Filter */}
                  <div>
                    <span className="block text-[9px] text-zinc-550 uppercase mb-1">Project Workspace</span>
                    <select
                      value={filterProject}
                      onChange={(e) => setFilterProject(e.target.value)}
                      className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-violet-500 transition-all"
                    >
                      <option value="">All Projects</option>
                      {projects.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start Date */}
                  <div>
                    <span className="block text-[9px] text-zinc-550 uppercase mb-1">Start Date</span>
                    <input
                      type="date"
                      value={filterStartDate}
                      onChange={(e) => setFilterStartDate(e.target.value)}
                      className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-violet-500 transition-all [color-scheme:dark]"
                    />
                  </div>

                  {/* End Date */}
                  <div>
                    <span className="block text-[9px] text-zinc-550 uppercase mb-1">End Date</span>
                    <input
                      type="date"
                      value={filterEndDate}
                      onChange={(e) => setFilterEndDate(e.target.value)}
                      className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-violet-500 transition-all [color-scheme:dark]"
                    />
                  </div>
                </div>
              </div>

              {/* METRICS & CHARTS GRID */}
              <DashboardMetricsGrid metrics={metrics} loading={loadingData} />
              <DashboardChartsGrid reports={reports} />
              <BlockerInsights metrics={metrics} loading={loadingData} />

              {/* CONSOLIDATED REPORTS LIST */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                  <span>Filtered Reports Log</span>
                  <span className="text-xs bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-500">
                    {reports.length} records
                  </span>
                </h3>

                {loadingData ? (
                  <div className="flex flex-col items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500 mb-2" />
                    <span className="text-sm text-zinc-500">Compiling matching logs...</span>
                  </div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-12 bg-zinc-900/50 border border-dashed border-zinc-850 rounded-2xl p-6">
                    <span className="text-zinc-650 text-xs italic block">
                      No reports match the selected filter configuration. Try resetting inputs.
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {reports.map((report) => (
                      <div
                        key={report._id}
                        className="bg-zinc-900/60 border border-zinc-850 rounded-xl p-5 relative overflow-hidden group hover:border-zinc-800 transition-all"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-violet-600/20 group-hover:bg-violet-600 transition-colors" />
                        <div className="flex justify-between items-start gap-4 flex-wrap border-b border-zinc-850/50 pb-3 mb-3">
                          <div>
                            <span className="text-xs font-bold text-white block">
                              {typeof report.user === 'object' ? report.user.name : 'Unknown User'}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              Logged on project <span className="text-zinc-400">{typeof report.project === 'object' ? report.project.name : 'Unknown'}</span>
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-zinc-500 block">
                              Week: {formatDate(report.weekStartDate)} – {formatDate(report.weekEndDate)}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] uppercase font-bold bg-zinc-850 text-zinc-400 mt-1">
                              {report.hoursWorked} hours logged
                            </span>
                          </div>
                        </div>

                        {/* Summary Lists */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                          <div>
                            <span className="block text-[9px] text-zinc-550 uppercase mb-1">Completed</span>
                            <ul className="list-disc list-inside space-y-1 text-zinc-350">
                              {report.tasksCompleted.map((t, idx) => (
                                <li key={idx} className="truncate">{t}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <span className="block text-[9px] text-zinc-550 uppercase mb-1">Planned</span>
                            {report.tasksPlanned?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-1 text-zinc-350">
                                {report.tasksPlanned.map((t, idx) => (
                                  <li key={idx} className="truncate">{t}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-zinc-650 italic">None logged</span>
                            )}
                          </div>
                          <div>
                            <span className="block text-[9px] text-zinc-550 uppercase mb-1">Blockers</span>
                            {report.blockers?.length > 0 ? (
                              <ul className="space-y-1">
                                {report.blockers.map((b, idx) => {
                                  const desc = typeof b === 'string' ? b : b.description;
                                  const cat = typeof b === 'string' ? '' : b.category;
                                  const blockedByUserObj = typeof b === 'string' ? null : b.blockedByUserId;
                                  const blockedName = blockedByUserObj && typeof blockedByUserObj === 'object' ? blockedByUserObj.name : '';
                                  return (
                                    <li key={idx} className="leading-relaxed flex items-center gap-1.5 flex-wrap text-rose-350 font-semibold text-xs">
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
                              <span className="text-zinc-650 italic">No blockers logged</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 2: PROJECT ADMINISTRATION */}
          {activeTab === 'projects' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Form 1: Project creation / editing */}
              <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-6 h-fit relative">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
                  {editingProj ? 'Edit Project Properties' : 'Initialize Project Workspace'}
                </h3>
                
                {editingProj ? (
                  <form onSubmit={handleUpdateProject} className="space-y-4">
                    <div>
                      <label className="block text-[10px] text-zinc-500 uppercase mb-1">Project Name</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-500 uppercase mb-1">Description</label>
                      <textarea
                        rows={3}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all resize-none"
                      />
                    </div>
                    <div className="flex items-center gap-2 py-1">
                      <input
                        type="checkbox"
                        id="projActive"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                        className="rounded border-zinc-800 text-violet-500 bg-zinc-950 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                      />
                      <label htmlFor="projActive" className="text-xs font-semibold text-zinc-350 cursor-pointer select-none">
                        Project Workspace Active
                      </label>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button
                        type="submit"
                        disabled={loadingProjects}
                        className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold py-2 px-3 rounded-lg text-xs hover:from-violet-500 hover:to-indigo-500 transition-all cursor-pointer disabled:opacity-50"
                      >
                        Apply Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProj(null)}
                        className="bg-zinc-800 border border-zinc-700 text-white font-semibold py-2 px-3 rounded-lg text-xs hover:bg-zinc-750 transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleCreateProject} className="space-y-4">
                    <div>
                      <label className="block text-[10px] text-zinc-500 uppercase mb-1">Project Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Project Epsilon"
                        value={projName}
                        onChange={(e) => setProjName(e.target.value)}
                        className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all placeholder-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-500 uppercase mb-1">Description</label>
                      <textarea
                        rows={3}
                        placeholder="Project workspace objectives summary..."
                        value={projDesc}
                        onChange={(e) => setProjDesc(e.target.value)}
                        className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all resize-none placeholder-zinc-700"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loadingProjects}
                      className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold py-2 px-3 rounded-lg text-xs hover:from-violet-500 hover:to-indigo-500 transition-all cursor-pointer disabled:opacity-50 pt-2"
                    >
                      Initialize Workspace
                    </button>
                  </form>
                )}
              </div>

              {/* Projects List Panel */}
              <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-6 lg:col-span-2 space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Active workspaces catalog
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider">
                        <th className="py-2.5">Name</th>
                        <th className="py-2.5">Description</th>
                        <th className="py-2.5 text-center">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850">
                      {projects.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="text-center py-6 text-zinc-500 italic">
                            No projects currently registered. Create one using the project builder tool.
                          </td>
                        </tr>
                      ) : (
                        projects.map((proj) => (
                          <tr key={proj._id} className="hover:bg-zinc-950/20 transition-colors">
                            <td className="py-3 font-semibold text-white">{proj.name}</td>
                            <td className="py-3 text-zinc-400 max-w-[200px] truncate" title={proj.description}>
                              {proj.description || <span className="text-zinc-600 italic">No description</span>}
                            </td>
                            <td className="py-3 text-center">
                              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] uppercase font-bold border ${
                                proj.isActive
                                  ? 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20'
                                  : 'bg-zinc-800 text-zinc-500 border-zinc-700'
                              }`}>
                                {proj.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="py-3 text-right space-x-2">
                              <button
                                onClick={() => startEditProject(proj)}
                                className="cursor-pointer text-[10px] font-bold text-violet-400 hover:text-violet-300 transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteProject(proj._id)}
                                className="cursor-pointer text-[10px] font-bold text-zinc-500 hover:text-red-400 transition-colors"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}
        </div>

      </main>

      <footer className="border-t border-zinc-900 mt-auto py-6 bg-zinc-900/10">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs text-zinc-650">
          &copy; {new Date().getFullYear()} ReportHub Manager. Custom analytics pipeline.
        </div>
      </footer>

      <AIChatWidget weekStartDate={filterStartDate} weekEndDate={filterEndDate} />
    </div>
  );
}
