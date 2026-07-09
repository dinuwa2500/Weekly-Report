'use strict';
'use client';

import React, { useState, useEffect } from 'react';
import { projectApi } from '@/entities/project/api/projectApi';
import { reportApi } from '@/entities/report/api/reportApi';
import { Blocker, Project, Report, User } from '@/entities/report/model/types';
import { AlertBox } from '@/shared/ui';
import apiClient from '@/shared/api/apiClient';

interface ReportFormProps {
  initialData?: Report | null;
  onSuccess: () => void;
  onCancel?: () => void;
}

export default function ReportForm({ initialData, onSuccess, onCancel }: ReportFormProps) {
  const isEditMode = !!initialData;

  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State matching requested locked layout
  const [formData, setFormData] = useState({
    weekStartDate: '',
    weekEndDate: '',
    project: '',
    tasksCompleted: [] as string[],
    tasksPlanned: [] as string[],
    blockers: [] as Blocker[],
    hoursWorked: 40,
    notes: '',
    links: [''],
    moraleScore: 3,
  });

  // Local input states for tag inputs
  const [completedInput, setCompletedInput] = useState('');
  const [plannedInput, setPlannedInput] = useState('');
  
  // Local input states for blocker sub-documents
  const [blockerDescInput, setBlockerDescInput] = useState('');
  const [blockerUserSelect, setBlockerUserSelect] = useState('');
  const [blockerCategorySelect, setBlockerCategorySelect] = useState<'Technical' | 'Design' | 'Product' | 'External' | 'Other'>('Technical');

  const [teamMembers, setTeamMembers] = useState<User[]>([]);

  // Populate data when editing
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const activeProjects = await projectApi.getProjects();
        setProjects(activeProjects);
        
        // Pre-select project in create mode if projects exist
        if (!isEditMode && activeProjects.length > 0) {
          setFormData((prev) => ({ ...prev, project: activeProjects[0]._id }));
        }
      } catch (err: any) {
        console.error(err);
        setError('Failed to fetch active projects.');
      } finally {
        setLoadingProjects(false);
      }
    };

    const fetchTeamMembers = async () => {
      try {
        const res = await apiClient.get<{ status: string; data: { users: User[] } }>('/auth/team-members');
        setTeamMembers(res.data.data.users);
      } catch (err) {
        console.error('Failed to fetch team members lookup:', err);
      }
    };

    fetchProjects();
    fetchTeamMembers();

    if (initialData) {
      // Convert dates to standard format YYYY-MM-DD for input element
      const formatInputDate = (dateStr: string) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return '';
        return d.toISOString().split('T')[0];
      };

      setFormData({
        weekStartDate: formatInputDate(initialData.weekStartDate),
        weekEndDate: formatInputDate(initialData.weekEndDate),
        project: typeof initialData.project === 'object' ? initialData.project._id : initialData.project,
        tasksCompleted: initialData.tasksCompleted?.length ? [...initialData.tasksCompleted] : [],
        tasksPlanned: initialData.tasksPlanned?.length ? [...initialData.tasksPlanned] : [],
        blockers: initialData.blockers?.length
          ? initialData.blockers.map((b: any) => {
              if (typeof b === 'string') {
                return { description: b, category: 'Technical' };
              }
              return {
                description: b.description || '',
                blockedByUserId: typeof b.blockedByUserId === 'object' && b.blockedByUserId ? b.blockedByUserId._id : b.blockedByUserId,
                category: b.category || 'Technical',
              };
            })
          : [],
        hoursWorked: initialData.hoursWorked ?? 0,
        notes: initialData.notes ?? '',
        links: initialData.links?.length ? [...initialData.links] : [''],
        moraleScore: initialData.moraleScore ?? 3,
      });
    }
  }, [initialData, isEditMode]);

  // Tag list handlers
  const handleTagKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    field: 'tasksCompleted' | 'tasksPlanned',
    inputValue: string,
    setInputValue: React.Dispatch<React.SetStateAction<string>>
  ) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const cleaned = inputValue.trim();
      if (cleaned) {
        setFormData((prev) => {
          const list = [...prev[field]];
          if (!list.includes(cleaned)) {
            list.push(cleaned);
          }
          return { ...prev, [field]: list };
        });
        setInputValue('');
      }
    }
  };

  const handleRemoveTag = (field: 'tasksCompleted' | 'tasksPlanned' | 'blockers', index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  // Blocker sub-document creation handlers
  const handleAddBlocker = () => {
    const desc = blockerDescInput.trim();
    if (!desc) return;

    setFormData((prev) => {
      const exists = prev.blockers.some((b) => b.description.toLowerCase() === desc.toLowerCase());
      if (exists) return prev;

      return {
        ...prev,
        blockers: [
          ...prev.blockers,
          {
            description: desc,
            blockedByUserId: blockerUserSelect || undefined,
            category: blockerCategorySelect,
          },
        ],
      };
    });

    setBlockerDescInput('');
    setBlockerUserSelect('');
    setBlockerCategorySelect('Technical');
  };

  const handleBlockerInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddBlocker();
    }
  };

  // Links list handlers
  const handleAddLink = () => {
    setFormData((prev) => ({
      ...prev,
      links: [...prev.links, ''],
    }));
  };

  const handleRemoveLink = (index: number) => {
    setFormData((prev) => {
      const list = [...prev.links];
      list.splice(index, 1);
      return { ...prev, links: list };
    });
  };

  const handleLinkChange = (index: number, value: string) => {
    setFormData((prev) => {
      const list = [...prev.links];
      list[index] = value;
      return { ...prev, links: list };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Frontend validations
    if (!formData.weekStartDate || !formData.weekEndDate) {
      setError('Please select both start and end week dates.');
      return;
    }

    if (new Date(formData.weekEndDate) < new Date(formData.weekStartDate)) {
      setError('Week end date cannot be earlier than week start date.');
      return;
    }

    if (!formData.project) {
      setError('Please select a project.');
      return;
    }

    // Clean up empty lines from arrays
    const cleanCompleted = formData.tasksCompleted.map((t) => t.trim()).filter(Boolean);
    const cleanPlanned = formData.tasksPlanned.map((t) => t.trim()).filter(Boolean);
    const cleanBlockers = formData.blockers
      .map((b) => ({
        description: b.description.trim(),
        blockedByUserId: typeof b.blockedByUserId === 'object' && b.blockedByUserId ? b.blockedByUserId._id : b.blockedByUserId || undefined,
        category: b.category,
      }))
      .filter((b) => b.description.length > 0);
    const cleanLinks = formData.links.map((l) => l.trim()).filter(Boolean);

    if (cleanCompleted.length === 0) {
      setError('Completed Tasks list must contain at least one task.');
      return;
    }

    // Validate URLs if present
    const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
    for (const link of cleanLinks) {
      if (!urlRegex.test(link)) {
        setError(`"${link}" is not a valid URL. Links must start with http:// or https://`);
        return;
      }
    }

    setSubmitLoading(true);

    const payload = {
      project: formData.project,
      weekStartDate: formData.weekStartDate,
      weekEndDate: formData.weekEndDate,
      tasksCompleted: cleanCompleted,
      tasksPlanned: cleanPlanned,
      blockers: cleanBlockers,
      hoursWorked: Number(formData.hoursWorked),
      notes: formData.notes.trim() || undefined,
      links: cleanLinks.length ? cleanLinks : undefined,
      moraleScore: Number(formData.moraleScore),
    };

    try {
      if (isEditMode && initialData) {
        await reportApi.updateReport(initialData._id, payload);
        setSuccess('Weekly report updated successfully!');
      } else {
        await reportApi.createReport(payload);
        setSuccess('Weekly report submitted successfully!');
      }

      setTimeout(() => {
        onSuccess();
      }, 800);
    } catch (err: any) {
      console.error(err);
      const errMsg = err.response?.data?.message || 'Error occurred while saving report.';
      setError(errMsg);
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
      {/* Accent glows */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-violet-500 flex-shrink-0 animate-pulse" />
        {isEditMode ? 'Modify Weekly Report' : 'Draft Weekly Report'}
      </h2>

      {error && (
        <div className="mb-6">
          <AlertBox type="error" message={error} onClose={() => setError(null)} />
        </div>
      )}

      {success && (
        <div className="mb-6">
          <AlertBox type="success" message={success} onClose={() => setSuccess(null)} />
        </div>
      )}

      {loadingProjects ? (
        <div className="flex flex-col items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500 mb-2" />
          <span className="text-sm text-zinc-400">Loading workspace components...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* FIELD 1: WEEK RANGE */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              1. Week Range Start & End
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-[10px] text-zinc-550 mb-1 uppercase">Start Date</span>
                <input
                  type="date"
                  required
                  value={formData.weekStartDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, weekStartDate: e.target.value }))}
                  className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all [color-scheme:dark]"
                />
              </div>
              <div>
                <span className="block text-[10px] text-zinc-550 mb-1 uppercase">End Date</span>
                <input
                  type="date"
                  required
                  value={formData.weekEndDate}
                  onChange={(e) => setFormData((prev) => ({ ...prev, weekEndDate: e.target.value }))}
                  className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all [color-scheme:dark]"
                />
              </div>
            </div>
          </div>

          {/* FIELD 2: PROJECT SELECTION */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              2. Assign Project Workspace
            </label>
            <select
              value={formData.project}
              onChange={(e) => setFormData((prev) => ({ ...prev, project: e.target.value }))}
              className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all"
            >
              {projects.length === 0 ? (
                <option value="">No active projects available</option>
              ) : (
                projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* FIELD 3: COMPLETED TASKS */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              3. Completed Tasks (Press Enter or Comma to add)
            </label>
            <input
              type="text"
              value={completedInput}
              onChange={(e) => setCompletedInput(e.target.value)}
              onKeyDown={(e) => handleTagKeyDown(e, 'tasksCompleted', completedInput, setCompletedInput)}
              placeholder="Type completed task and press Enter or comma..."
              className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-700"
            />
            {/* Render tags */}
            <div className="flex flex-wrap gap-2 mt-2">
              {formData.tasksCompleted.map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-violet-950/40 border border-violet-900/50 text-violet-300 transition-all duration-155 hover:bg-violet-900/30 animate-fadeIn"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag('tasksCompleted', idx)}
                    className="text-violet-400 hover:text-rose-400 font-bold ml-1 text-xs leading-none transition-colors cursor-pointer"
                    title="Remove"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* FIELD 4: NEXT WEEK'S PLANNED TASKS */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              4. Planned Tasks for Next Week (Press Enter or Comma to add)
            </label>
            <input
              type="text"
              value={plannedInput}
              onChange={(e) => setPlannedInput(e.target.value)}
              onKeyDown={(e) => handleTagKeyDown(e, 'tasksPlanned', plannedInput, setPlannedInput)}
              placeholder="Type planned task and press Enter or comma..."
              className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-700"
            />
            {/* Render tags */}
            <div className="flex flex-wrap gap-2 mt-2">
              {formData.tasksPlanned.map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-950/40 border border-indigo-900/50 text-indigo-300 transition-all duration-155 hover:bg-indigo-900/30 animate-fadeIn"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag('tasksPlanned', idx)}
                    className="text-indigo-400 hover:text-rose-400 font-bold ml-1 text-xs leading-none transition-colors cursor-pointer"
                    title="Remove"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* FIELD 5: BLOCKERS */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              5. Current Blockers (If Any)
            </label>
            
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-4">
              {/* Blocker Description */}
              <div>
                <span className="block text-[10px] text-zinc-500 mb-1 uppercase font-semibold">Blocker Description</span>
                <input
                  type="text"
                  value={blockerDescInput}
                  onChange={(e) => setBlockerDescInput(e.target.value)}
                  onKeyDown={handleBlockerInputKeyDown}
                  placeholder="e.g. Waiting on client API key configurations..."
                  className="w-full bg-zinc-900 text-white border border-zinc-850 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all placeholder-zinc-700"
                />
              </div>

              {/* Category and Blocked By grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Category Select */}
                <div>
                  <span className="block text-[10px] text-zinc-550 mb-1 uppercase font-semibold">Category</span>
                  <select
                    value={blockerCategorySelect}
                    onChange={(e) => setBlockerCategorySelect(e.target.value as any)}
                    className="w-full bg-zinc-900 text-white border border-zinc-850 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Design">Design</option>
                    <option value="Product">Product</option>
                    <option value="External">External</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Blocked By User Select */}
                <div>
                  <span className="block text-[10px] text-zinc-550 mb-1 uppercase font-semibold">Waiting On (Optional)</span>
                  <select
                    value={blockerUserSelect}
                    onChange={(e) => setBlockerUserSelect(e.target.value)}
                    className="w-full bg-zinc-900 text-white border border-zinc-850 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-violet-500 transition-all"
                  >
                    <option value="">Nobody (External/Other)</option>
                    {teamMembers.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name} ({member.role.replace('_', ' ')})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Add Blocker Action */}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAddBlocker}
                  disabled={!blockerDescInput.trim()}
                  className="cursor-pointer bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-[10px] font-bold text-violet-400 hover:text-violet-300 py-1.5 px-3 rounded-lg transition-all disabled:opacity-40"
                >
                  + Add Blocker Item
                </button>
              </div>
            </div>

            {/* Render blocker tags */}
            <div className="flex flex-col gap-2 mt-3">
              {formData.blockers.map((b, idx) => {
                const blockedUser = teamMembers.find((member) => member._id === (typeof b.blockedByUserId === 'object' && b.blockedByUserId ? b.blockedByUserId._id : b.blockedByUserId));
                const blockedName = blockedUser ? blockedUser.name : (typeof b.blockedByUserId === 'object' && b.blockedByUserId ? b.blockedByUserId.name : '');

                const categoryColors = {
                  Technical: 'bg-indigo-950/40 border-indigo-900/60 text-indigo-300',
                  Design: 'bg-pink-950/40 border-pink-900/60 text-pink-300',
                  Product: 'bg-emerald-950/40 border-emerald-900/60 text-emerald-300',
                  External: 'bg-amber-950/40 border-amber-900/60 text-amber-300',
                  Other: 'bg-zinc-950/40 border-zinc-900/60 text-zinc-350',
                };

                const catBadge = categoryColors[b.category] || categoryColors.Other;

                return (
                  <div
                    key={idx}
                    className="flex justify-between items-center gap-3 bg-zinc-900/50 border border-zinc-850/80 p-3 rounded-xl transition-all duration-200 hover:border-zinc-800 animate-fadeIn"
                  >
                    <div className="space-y-1">
                      <span className="text-xs text-white font-medium block leading-relaxed">{b.description}</span>
                      <div className="flex gap-2 items-center flex-wrap">
                        <span className={`text-[9px] uppercase font-extrabold px-2 py-0.5 rounded border ${catBadge}`}>
                          {b.category}
                        </span>
                        {blockedName && (
                          <span className="text-[10px] text-zinc-500 font-medium">
                            Blocked by <span className="text-zinc-300">{blockedName}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag('blockers', idx)}
                      className="text-zinc-550 hover:text-rose-455 font-bold p-1 cursor-pointer transition-colors font-sans"
                      title="Remove blocker"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FIELD 6: HOURS WORKED */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              6. Total Hours Invested
            </label>
            <input
              type="number"
              min={0}
              max={168}
              required
              value={formData.hoursWorked}
              onChange={(e) => setFormData((prev) => ({ ...prev, hoursWorked: Number(e.target.value) }))}
              placeholder="40"
              className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-700"
            />
          </div>

          {/* FIELD 7: NOTES & LINKS */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2">
              7. Notes & Reference Links
            </label>
            <div className="space-y-4">
              <div>
                <span className="block text-[10px] text-zinc-550 mb-1 uppercase">Additional Notes</span>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Met client on Thursday to review deliverables."
                  className="w-full bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-700 resize-y"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="block text-[10px] text-zinc-550 uppercase">URLs & Documentation</span>
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="text-[10px] uppercase font-bold text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    + Add Link
                  </button>
                </div>
                <div className="space-y-2">
                  {formData.links.map((link, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input
                        type="url"
                        placeholder="https://github.com/myproject/issues/45"
                        value={link}
                        onChange={(e) => handleLinkChange(idx, e.target.value)}
                        className="flex-1 bg-zinc-950 text-white border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/30 transition-all placeholder-zinc-700"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(idx)}
                        className="px-3 py-3 bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-red-400 rounded-xl transition-colors cursor-pointer text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* FIELD 8: TEAM MORALE INDEX SLIDER */}
          <div className="border-t border-zinc-850 pt-6">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
              8. Weekly Morale Rating (Sentiment Index)
            </label>
            
            <div className="bg-zinc-950/60 border border-zinc-850 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-6">
              {/* Dynamic emoji card */}
              <div className="h-16 w-16 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center text-4xl shrink-0 transition-transform duration-300 hover:scale-110 select-none">
                {(() => {
                  switch (formData.moraleScore) {
                    case 1: return '😫';
                    case 2: return '😕';
                    case 3: return '🙂';
                    case 4: return '😊';
                    case 5: return '😎';
                    default: return '🙂';
                  }
                })()}
              </div>

              {/* Slider controls */}
              <div className="flex-1 w-full space-y-3">
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={formData.moraleScore}
                  onChange={(e) => setFormData((prev) => ({ ...prev, moraleScore: Number(e.target.value) }))}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-500"
                />
                
                {/* Labels grid */}
                <div className="flex justify-between text-[9px] sm:text-[10px] text-zinc-500 font-bold uppercase tracking-wider select-none px-1">
                  <span>😫 Stressed</span>
                  <span>😕 Struggling</span>
                  <span>🙂 Neutral</span>
                  <span>😊 Good</span>
                  <span>😎 Smooth</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-4 pt-4 border-t border-zinc-850">
            <button
              type="submit"
              disabled={submitLoading}
              className="flex-1 cursor-pointer bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold py-3 px-4 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-violet-500/50 flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20 disabled:opacity-50"
            >
              {submitLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Saving Draft...
                </>
              ) : (
                isEditMode ? 'Update Weekly Report' : 'Submit Weekly Report'
              )}
            </button>
            
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 bg-zinc-850 hover:bg-zinc-800 text-white font-semibold py-3 px-4 rounded-xl text-sm transition-all border border-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
