import React, { useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Edit3,
  Trash2,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Clock,
  X,
  ListChecks,
} from 'lucide-react';
import { AppState, AssignmentItem, PriorityLevel, SubTask } from '../types';

interface AssignmentsViewProps {
  state: AppState;
  onAddAssignment: (assignment: AssignmentItem) => void;
  onUpdateAssignment: (assignment: AssignmentItem) => void;
  onDeleteAssignment: (id: string) => void;
  onToggleAssignmentComplete: (id: string) => void;
  onToggleSubtask: (assignmentId: string, subtaskId: string) => void;
  onApplySubtasks: (assignmentId: string, subtasks: SubTask[]) => void;
}

type FilterTab = 'all' | 'pending' | 'upcoming' | 'overdue' | 'completed';

interface AiAssignmentPlan {
  priorityRanking: { assignmentId: string; title: string; reason: string }[];
  dailyGoals: string[];
  breakdownAssignmentId: string;
  breakdown: { title: string; estimatedMinutes: number }[];
}

export const AssignmentsView: React.FC<AssignmentsViewProps> = ({
  state,
  onAddAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onToggleAssignmentComplete,
  onToggleSubtask,
  onApplySubtasks,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AssignmentItem | null>(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(state.subjects[0]?.name ?? '');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [formError, setFormError] = useState<string | null>(null);

  // AI Plan state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AiAssignmentPlan | null>(null);
  const [appliedBreakdownId, setAppliedBreakdownId] = useState<string | null>(null);

  const nowIso = new Date().toISOString().slice(0, 16);
  const sevenDaysLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

  const pendingCount = state.assignments.filter((a) => !a.completed).length;
  const completedCount = state.assignments.filter((a) => a.completed).length;
  const overdueCount = state.assignments.filter((a) => !a.completed && a.deadline < nowIso).length;
  const upcomingCount = state.assignments.filter(
    (a) => !a.completed && a.deadline >= nowIso && a.deadline <= sevenDaysLater,
  ).length;
  const completionPct =
    state.assignments.length > 0
      ? Math.round((completedCount / state.assignments.length) * 100)
      : 0;

  const uniqueSubjects = Array.from(
    new Set([
      ...state.subjects.map((s) => s.name),
      ...state.assignments.map((a) => a.subject),
    ]),
  ).filter(Boolean);

  const filteredAssignments = state.assignments
    .filter((a) => {
      if (filter === 'pending' && a.completed) return false;
      if (filter === 'completed' && !a.completed) return false;
      if (filter === 'overdue' && (a.completed || a.deadline >= nowIso)) return false;
      if (filter === 'upcoming' && (a.completed || a.deadline < nowIso || a.deadline > sevenDaysLater)) {
        return false;
      }
      if (subjectFilter !== 'all' && a.subject !== subjectFilter) return false;
      if (
        search.trim() &&
        !`${a.title} ${a.subject} ${a.description}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.deadline.localeCompare(b.deadline);
    });

  const openAddModal = () => {
    setEditing(null);
    setTitle('');
    setSubject(state.subjects[0]?.name ?? '');
    setDescription('');
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    setDeadline(`${tomorrow.toISOString().slice(0, 10)}T23:59`);
    setPriority('Medium');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (asg: AssignmentItem) => {
    setEditing(asg);
    setTitle(asg.title);
    setSubject(asg.subject);
    setDescription(asg.description);
    setDeadline(asg.deadline);
    setPriority(asg.priority);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Assignment title is required.');
      return;
    }
    if (!subject.trim()) {
      setFormError('Please select or enter a subject.');
      return;
    }
    if (!deadline) {
      setFormError('Submission deadline is required.');
      return;
    }

    if (editing) {
      onUpdateAssignment({
        ...editing,
        title: title.trim(),
        subject: subject.trim(),
        description: description.trim(),
        deadline,
        priority,
      });
    } else {
      onAddAssignment({
        id: `asg-${Date.now()}`,
        title: title.trim(),
        subject: subject.trim(),
        description: description.trim(),
        deadline,
        priority,
        completed: false,
        subtasks: [],
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }
    setModalOpen(false);
  };

  const handleRunAiPlan = async (focusAssignmentId?: string) => {
    setAiLoading(true);
    setAiError(null);
    setAppliedBreakdownId(null);
    try {
      const res = await fetch('/api/ai/assignment-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignments: state.assignments,
          focusAssignmentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate AI assignment plan.');
      }
      setAiPlan(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate assignment plan.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyBreakdown = () => {
    if (!aiPlan || !aiPlan.breakdownAssignmentId || aiPlan.breakdown.length === 0) return;
    const newSubtasks: SubTask[] = aiPlan.breakdown.map((b, i) => ({
      id: `st-${Date.now()}-${i}`,
      title: b.title,
      estimatedMinutes: Number(b.estimatedMinutes) || 30,
      completed: false,
    }));
    onApplySubtasks(aiPlan.breakdownAssignmentId, newSubtasks);
    setAppliedBreakdownId(aiPlan.breakdownAssignmentId);
  };

  const getDeadlineInfo = (asg: AssignmentItem) => {
    if (asg.completed) {
      return { text: 'Completed', tone: 'text-emerald-600 dark:text-emerald-400', isOverdue: false };
    }
    const dueMs = new Date(asg.deadline).getTime();
    const diffHours = Math.round((dueMs - Date.now()) / (1000 * 60 * 60));
    if (diffHours < 0) {
      return { text: 'Overdue', tone: 'text-rose-600 dark:text-rose-400', isOverdue: true };
    }
    if (diffHours <= 24) {
      return { text: `Due in ${Math.max(1, diffHours)}h`, tone: 'text-amber-600 dark:text-amber-400', isOverdue: false };
    }
    const diffDays = Math.ceil(diffHours / 24);
    return { text: `Due in ${diffDays}d`, tone: 'text-[var(--text-secondary)]', isOverdue: false };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Assignments</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Track deadlines, break big coursework into subtasks, and prioritize with AI
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleRunAiPlan()}
            disabled={aiLoading || pendingCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 whitespace-nowrap"
          >
            {aiLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            )}
            <span>{aiLoading ? 'Planning...' : 'Prioritise & Plan with AI'}</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Assignment</span>
          </button>
        </div>
      </div>

      {/* Summary & Progress Bar */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Pending</p>
            <p className="font-mono-nums text-xl font-semibold text-[var(--text-primary)] mt-0.5">
              {pendingCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Upcoming (7d)</p>
            <p className="font-mono-nums text-xl font-semibold text-[var(--accent-sky)] mt-0.5">
              {upcomingCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Overdue</p>
            <p className="font-mono-nums text-xl font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
              {overdueCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Completed</p>
            <p className="font-mono-nums text-xl font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {completedCount}
            </p>
          </div>
        </div>

        <div className="pt-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[var(--text-secondary)] font-medium">Overall Completion</span>
            <span className="font-mono-nums font-medium text-[var(--text-primary)]">
              {completionPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* AI Error / Plan Panel */}
      {aiError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
          {aiError}
        </div>
      )}

      {aiPlan && (
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                AI Assignment Coach Plan
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Suggested order, today's realistic goals, and step-by-step breakdown
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAiPlan(null)}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              aria-label="Close AI plan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                Recommended Priority Order
              </h3>
              <ol className="space-y-2">
                {aiPlan.priorityRanking.map((item, idx) => (
                  <li
                    key={item.assignmentId || idx}
                    className="p-3 rounded-xl bg-[var(--bg-subtle)] text-xs space-y-1"
                  >
                    <p className="font-semibold text-[var(--text-primary)]">
                      {idx + 1}. {item.title}
                    </p>
                    <p className="text-[var(--text-secondary)]">{item.reason}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                Realistic Goals for Today
              </h3>
              <ul className="space-y-2">
                {aiPlan.dailyGoals.map((goal, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-[var(--bg-sky)]/70 text-xs text-[var(--text-primary)] leading-relaxed"
                  >
                    {goal}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                  Task Breakdown
                </h3>
                {aiPlan.breakdown.length > 0 && (
                  <button
                    type="button"
                    onClick={handleApplyBreakdown}
                    disabled={appliedBreakdownId === aiPlan.breakdownAssignmentId}
                    className="px-3 py-1 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 whitespace-nowrap"
                  >
                    {appliedBreakdownId === aiPlan.breakdownAssignmentId
                      ? 'Added to Checklist'
                      : 'Add Subtasks'}
                  </button>
                )}
              </div>
              <ul className="space-y-2">
                {aiPlan.breakdown.map((step, idx) => (
                  <li
                    key={idx}
                    className="p-2.5 rounded-xl border border-[var(--border-hairline)] flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[var(--text-primary)]">{step.title}</span>
                    <span className="font-mono-nums text-[var(--text-muted)] whitespace-nowrap">
                      {step.estimatedMinutes}m
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
          {[
            { id: 'all' as FilterTab, label: `All (${state.assignments.length})` },
            { id: 'pending' as FilterTab, label: `Pending (${pendingCount})` },
            { id: 'upcoming' as FilterTab, label: `Upcoming (${upcomingCount})` },
            { id: 'overdue' as FilterTab, label: `Overdue (${overdueCount})` },
            { id: 'completed' as FilterTab, label: `Completed (${completedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Subjects</option>
            {uniqueSubjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Assignments List */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-hairline)] p-12 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            No assignments match the current filter.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-3 px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
          >
            Add First Assignment
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAssignments.map((asg) => {
            const deadlineInfo = getDeadlineInfo(asg);
            const subDone = asg.subtasks.filter((st) => st.completed).length;
            const subPct =
              asg.subtasks.length > 0 ? Math.round((subDone / asg.subtasks.length) * 100) : null;
            const dueFormatted = new Date(asg.deadline).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={asg.id}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleAssignmentComplete(asg.id)}
                      className="mt-0.5 shrink-0"
                      aria-label={`Mark ${asg.title} as ${asg.completed ? 'pending' : 'completed'}`}
                    >
                      {asg.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5 text-[var(--text-muted)] hover:text-[var(--accent-primary)]" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-base font-semibold ${
                          asg.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {asg.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        {asg.subject} · {asg.priority} Priority · Due {dueFormatted}
                      </p>
                      {asg.description && (
                        <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                          {asg.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${deadlineInfo.tone}`}
                    >
                      {deadlineInfo.isOverdue ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {deadlineInfo.text}
                    </span>

                    {!asg.completed && (
                      <button
                        type="button"
                        onClick={() => handleRunAiPlan(asg.id)}
                        disabled={aiLoading}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-xs font-medium text-[var(--accent-primary)] hover:opacity-85 whitespace-nowrap"
                        title="Break down this assignment into subtasks with Gemini"
                      >
                        <ListChecks className="w-3.5 h-3.5" />
                        <span>Break Down</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(asg)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      aria-label={`Edit ${asg.title}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAssignment(asg.id)}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-rose-600"
                      aria-label={`Delete ${asg.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Subtasks Checklist */}
                {asg.subtasks.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] pl-8 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-secondary)]">
                        Subtasks ({subDone}/{asg.subtasks.length})
                      </span>
                      <span className="font-mono-nums text-[var(--text-muted)]">{subPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-sky)] transition-all duration-300"
                        style={{ width: `${subPct ?? 0}%` }}
                      />
                    </div>
                    <div className="space-y-1.5 pt-1">
                      {asg.subtasks.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onToggleSubtask(asg.id, st.id)}
                          className="w-full flex items-center justify-between gap-3 py-1 text-left group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {st.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0" />
                            )}
                            <span
                              className={`text-xs truncate ${
                                st.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {st.title}
                            </span>
                          </div>
                          <span className="font-mono-nums text-[11px] text-[var(--text-muted)] shrink-0">
                            {st.estimatedMinutes}m
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add/Edit Assignment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {editing ? 'Edit Assignment' : 'New Assignment'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Operating Systems Lab 3"
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Subject</span>
                  <input
                    type="text"
                    list="subject-suggestions"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Select or type subject"
                    required
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                  <datalist id="subject-suggestions">
                    {uniqueSubjects.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Priority</span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Submission Deadline
                </span>
                <input
                  type="datetime-local"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Description / Notes
                </span>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key requirements, rubric details, or deliverables..."
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </label>

              {formError && <p className="text-xs text-rose-600">{formError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium"
                >
                  {editing ? 'Save Assignment' : 'Create Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
