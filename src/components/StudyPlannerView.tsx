import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Circle,
  Sparkles,
  RefreshCw,
  X,
  Coffee,
  BookOpen,
} from 'lucide-react';
import {
  AppState,
  DayOfWeek,
  PlannerPreferences,
  StudySession,
  SubjectItem,
} from '../types';
import { DAYS_OF_WEEK, getTodayDayOfWeek } from '../lib/storage';

interface StudyPlannerViewProps {
  state: AppState;
  onUpdateSubjects: (subjects: SubjectItem[]) => void;
  onUpdatePreferences: (prefs: PlannerPreferences) => void;
  onSetTimetable: (sessions: StudySession[]) => void;
  onAddSession: (session: StudySession) => void;
  onUpdateSession: (session: StudySession) => void;
  onDeleteSession: (sessionId: string) => void;
  onToggleSessionComplete: (sessionId: string) => void;
}

const SUBJECT_COLORS = ['#6D5BD0', '#3B82F6', '#0D9488', '#D97706', '#DB2777', '#4F46E5'];

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  state,
  onUpdateSubjects,
  onUpdatePreferences,
  onSetTimetable,
  onAddSession,
  onUpdateSession,
  onDeleteSession,
  onToggleSessionComplete,
}) => {
  const [viewMode, setViewMode] = useState<'weekly' | 'daily'>('weekly');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayDayOfWeek());
  const [showConfig, setShowConfig] = useState(false);

  // Subject form
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectExam, setNewSubjectExam] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(SUBJECT_COLORS[0]);
  const [subjectError, setSubjectError] = useState<string | null>(null);

  // AI generation
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [strategyNote, setStrategyNote] = useState<string | null>(null);

  // Session Add/Edit/Reschedule modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formDay, setFormDay] = useState<DayOfWeek>(getTodayDayOfWeek());
  const [formStart, setFormStart] = useState('10:00');
  const [formEnd, setFormEnd] = useState('11:00');
  const [formTopic, setFormTopic] = useState('');
  const [formType, setFormType] = useState<'study' | 'revision' | 'break'>('study');
  const [formError, setFormError] = useState<string | null>(null);

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjectName.trim();
    if (!trimmed) {
      setSubjectError('Enter a subject name.');
      return;
    }
    if (state.subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSubjectError('That subject is already in your list.');
      return;
    }
    setSubjectError(null);
    onUpdateSubjects([
      ...state.subjects,
      {
        id: `sub-${Date.now()}`,
        name: trimmed,
        color: newSubjectColor,
        examDate: newSubjectExam,
      },
    ]);
    setNewSubjectName('');
    setNewSubjectExam('');
    setNewSubjectColor(SUBJECT_COLORS[(state.subjects.length + 1) % SUBJECT_COLORS.length]);
  };

  const handleRemoveSubject = (id: string) => {
    onUpdateSubjects(state.subjects.filter((s) => s.id !== id));
  };

  const togglePreferredDay = (day: DayOfWeek) => {
    const exists = state.plannerPreferences.preferredDays.includes(day);
    const nextDays = exists
      ? state.plannerPreferences.preferredDays.filter((d) => d !== day)
      : [...state.plannerPreferences.preferredDays, day];
    onUpdatePreferences({ ...state.plannerPreferences, preferredDays: nextDays });
  };

  const handleGenerateTimetable = async () => {
    setAiError(null);
    if (state.subjects.length === 0) {
      setAiError('Please add at least one subject in Study Setup before generating.');
      setShowConfig(true);
      return;
    }
    if (state.plannerPreferences.preferredDays.length === 0) {
      setAiError('Select at least one preferred study day.');
      setShowConfig(true);
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjects: state.subjects,
          preferences: state.plannerPreferences,
          assignments: state.assignments,
          studentName: state.profile.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate timetable.');
      }

      const rawSessions = Array.isArray(data.sessions) ? data.sessions : [];
      const normalized: StudySession[] = rawSessions.map(
        (item: Partial<StudySession>, idx: number) => ({
          id: `sess-${Date.now()}-${idx}`,
          subjectId: String(item.subjectId || 'custom'),
          subjectName: String(item.subjectName || 'Study Block'),
          day: DAYS_OF_WEEK.includes(item.day as DayOfWeek)
            ? (item.day as DayOfWeek)
            : state.plannerPreferences.preferredDays[0],
          startTime: /^\d{2}:\d{2}$/.test(String(item.startTime || ''))
            ? String(item.startTime)
            : '10:00',
          endTime: /^\d{2}:\d{2}$/.test(String(item.endTime || ''))
            ? String(item.endTime)
            : '11:00',
          topic: String(item.topic || 'Focused study'),
          type:
            item.type === 'break' || item.type === 'revision' ? item.type : 'study',
          completed: false,
        }),
      );

      onSetTimetable(normalized);
      setStrategyNote(data.strategyNote || 'Your weekly study timetable has been updated.');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate study plan.');
    } finally {
      setGenerating(false);
    }
  };

  const openAddModal = (defaultDay?: DayOfWeek) => {
    setEditingSession(null);
    setFormSubjectId(state.subjects[0]?.id ?? 'custom');
    setFormDay(defaultDay ?? selectedDay);
    setFormStart('10:00');
    setFormEnd('11:00');
    setFormTopic('');
    setFormType('study');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (session: StudySession) => {
    setEditingSession(session);
    setFormSubjectId(session.subjectId);
    setFormDay(session.day);
    setFormStart(session.startTime);
    setFormEnd(session.endTime);
    setFormTopic(session.topic);
    setFormType(session.type);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (formEnd <= formStart) {
      setFormError('End time must be after start time.');
      return;
    }
    if (!formTopic.trim()) {
      setFormError('Please enter a study topic or break note.');
      return;
    }

    // Check overlap on same day
    const overlapping = state.timetable.some(
      (s) =>
        s.id !== editingSession?.id &&
        s.day === formDay &&
        !(formEnd <= s.startTime || formStart >= s.endTime),
    );
    if (overlapping) {
      setFormError(`This time overlaps with another session on ${formDay}.`);
      return;
    }

    const matchedSub = state.subjects.find((s) => s.id === formSubjectId);
    const subjectName =
      formType === 'break'
        ? 'BrainBreeze Pause'
        : matchedSub?.name || editingSession?.subjectName || 'General Study';

    const payload: StudySession = {
      id: editingSession?.id ?? `sess-${Date.now()}`,
      subjectId: formType === 'break' ? 'break' : matchedSub?.id || formSubjectId || 'custom',
      subjectName,
      day: formDay,
      startTime: formStart,
      endTime: formEnd,
      topic: formTopic.trim(),
      type: formType,
      completed: editingSession?.completed ?? false,
    };

    if (editingSession) {
      onUpdateSession(payload);
    } else {
      onAddSession(payload);
    }
    setModalOpen(false);
  };

  const getSubjectColor = (subjectId: string, type: StudySession['type']) => {
    if (type === 'break') return '#3B82F6';
    return state.subjects.find((s) => s.id === subjectId)?.color ?? '#6D5BD0';
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">AI Study Planner</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Personalised weekly schedules balanced around your exam dates, deadlines, and breaks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            className="px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
          >
            {showConfig ? 'Hide Setup' : 'Subjects & Preferences'}
          </button>
          <button
            type="button"
            onClick={() => openAddModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Session</span>
          </button>
          <button
            type="button"
            onClick={handleGenerateTimetable}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {generating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {generating
                ? 'Generating Timetable...'
                : state.timetable.length > 0
                  ? 'Regenerate with AI'
                  : 'Generate with AI'}
            </span>
          </button>
        </div>
      </div>

      {aiError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
          {aiError}
        </div>
      )}

      {strategyNote && (
        <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-start justify-between gap-3">
          <p className="text-sm text-[var(--text-primary)] leading-relaxed">{strategyNote}</p>
          <button
            type="button"
            onClick={() => setStrategyNote(null)}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            aria-label="Dismiss note"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Study Setup & Preferences Panel */}
      {showConfig && (
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Subjects & Exam Dates */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Your Subjects & Exam Dates
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  AI prioritizes subjects with approaching exam dates
                </p>
              </div>

              <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="Subject name (e.g. Organic Chemistry)"
                  className="sm:col-span-6 px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
                />
                <input
                  type="date"
                  value={newSubjectExam}
                  onChange={(e) => setNewSubjectExam(e.target.value)}
                  aria-label="Exam date"
                  className="sm:col-span-4 px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
                >
                  Add
                </button>
              </form>
              {subjectError && <p className="text-xs text-rose-600">{subjectError}</p>}

              <div className="divide-y divide-[var(--border-hairline)]">
                {state.subjects.map((sub) => (
                  <div key={sub.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: sub.color }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {sub.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <input
                        type="date"
                        value={sub.examDate}
                        onChange={(e) =>
                          onUpdateSubjects(
                            state.subjects.map((s) =>
                              s.id === sub.id ? { ...s, examDate: e.target.value } : s,
                            ),
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-secondary)] font-mono-nums"
                        aria-label={`Exam date for ${sub.name}`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSubject(sub.id)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)]"
                        aria-label={`Remove ${sub.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Schedule Preferences */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Availability & Preferences
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Customize hours, study days, and break intervals
                </p>
              </div>

              <div>
                <span className="text-xs font-medium text-[var(--text-secondary)] block mb-2">
                  Preferred Study Days
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((day) => {
                    const active = state.plannerPreferences.preferredDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => togglePreferredDay(day)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block">
                  <span className="text-xs text-[var(--text-muted)]">Hours / Day</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={state.plannerPreferences.dailyHours}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...state.plannerPreferences,
                        dailyHours: Math.max(1, Math.min(12, Number(e.target.value) || 3)),
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono-nums text-[var(--text-primary)]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[var(--text-muted)]">Block (min)</span>
                  <input
                    type="number"
                    min={20}
                    max={120}
                    step={5}
                    value={state.plannerPreferences.sessionLengthMinutes}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...state.plannerPreferences,
                        sessionLengthMinutes: Math.max(20, Math.min(120, Number(e.target.value) || 50)),
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono-nums text-[var(--text-primary)]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[var(--text-muted)]">Break (min)</span>
                  <input
                    type="number"
                    min={5}
                    max={45}
                    step={5}
                    value={state.plannerPreferences.breakDurationMinutes}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...state.plannerPreferences,
                        breakDurationMinutes: Math.max(5, Math.min(45, Number(e.target.value) || 15)),
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono-nums text-[var(--text-primary)]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-[var(--text-muted)]">Best Time</span>
                  <select
                    value={state.plannerPreferences.preferredTimeOfDay}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...state.plannerPreferences,
                        preferredTimeOfDay: e.target.value as PlannerPreferences['preferredTimeOfDay'],
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Study Preferences / Notes</span>
                <textarea
                  rows={2}
                  value={state.plannerPreferences.studyNotes}
                  onChange={(e) =>
                    onUpdatePreferences({ ...state.plannerPreferences, studyNotes: e.target.value })
                  }
                  placeholder="e.g., No study after 9 PM, prioritize problem sets..."
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
                />
              </label>
            </div>
          </div>
        </section>
      )}

      {/* View Mode Switcher: Weekly Calendar vs Daily Schedule */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === 'weekly'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Weekly Calendar</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              viewMode === 'daily'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Daily Schedule</span>
          </button>
        </div>

        {viewMode === 'daily' && (
          <div className="flex flex-wrap gap-1">
            {DAYS_OF_WEEK.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  selectedDay === day
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {day.slice(0, 3)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Timetable Display */}
      {viewMode === 'weekly' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
          {DAYS_OF_WEEK.map((day) => {
            const daySessions = state.timetable
              .filter((s) => s.day === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const isToday = day === getTodayDayOfWeek();

            return (
              <div
                key={day}
                className={`rounded-2xl bg-[var(--bg-surface)] border p-3.5 flex flex-col gap-3 min-h-[260px] ${
                  isToday
                    ? 'border-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{day}</h3>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {isToday ? 'Today' : `${daySessions.length} blocks`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddModal(day)}
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-primary)]"
                    title={`Add session on ${day}`}
                    aria-label={`Add session on ${day}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {daySessions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-6 text-center">Rest day</p>
                  ) : (
                    daySessions.map((session) => {
                      const dotColor = getSubjectColor(session.subjectId, session.type);
                      return (
                        <div
                          key={session.id}
                          className={`rounded-xl p-2.5 border border-[var(--border-hairline)] transition-colors ${
                            session.type === 'break'
                              ? 'bg-[var(--bg-sky)]/60'
                              : 'bg-[var(--bg-canvas)]'
                          } ${session.completed ? 'opacity-65' : ''}`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleSessionComplete(session.id)}
                              className="flex items-start gap-1.5 text-left min-w-0 flex-1"
                              title="Toggle completed"
                            >
                              {session.completed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <Circle
                                  className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                  style={{ color: dotColor }}
                                />
                              )}
                              <div className="min-w-0">
                                <p
                                  className={`text-xs font-semibold truncate ${
                                    session.completed
                                      ? 'line-through text-[var(--text-muted)]'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {session.subjectName}
                                </p>
                                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 mt-0.5">
                                  {session.topic}
                                </p>
                              </div>
                            </button>
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-1">
                            <span className="font-mono-nums text-[10px] text-[var(--text-muted)]">
                              {session.startTime}–{session.endTime}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(session)}
                                className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                title="Edit or reschedule"
                                aria-label="Edit session"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSession(session.id)}
                                className="p-1 rounded text-[var(--text-muted)] hover:text-rose-600"
                                title="Delete session"
                                aria-label="Delete session"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Daily Schedule View */
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {selectedDay} Schedule
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Click any session to toggle completion, edit, or reschedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddModal(selectedDay)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to {selectedDay}</span>
            </button>
          </div>

          {(() => {
            const items = state.timetable
              .filter((s) => s.day === selectedDay)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));

            if (items.length === 0) {
              return (
                <div className="py-12 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
                  <p className="text-sm text-[var(--text-secondary)]">
                    No sessions scheduled on {selectedDay}.
                  </p>
                </div>
              );
            }

            return (
              <div className="divide-y divide-[var(--border-hairline)]">
                {items.map((session) => (
                  <div
                    key={session.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleSessionComplete(session.id)}
                        className="mt-0.5 shrink-0"
                        aria-label="Toggle completed"
                      >
                        {session.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5 text-[var(--text-muted)] hover:text-[var(--accent-primary)]" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {session.type === 'break' ? (
                            <Coffee className="w-4 h-4 text-[var(--accent-sky)] shrink-0" />
                          ) : (
                            <BookOpen className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                          )}
                          <p
                            className={`text-sm font-semibold ${
                              session.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {session.subjectName}
                          </p>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                          {session.topic} ·{' '}
                          {session.type === 'break'
                            ? 'Break'
                            : session.type === 'revision'
                              ? 'Revision Block'
                              : 'Study Block'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-mono-nums text-xs font-medium text-[var(--text-secondary)]">
                        {session.startTime} – {session.endTime}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(session)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                      >
                        Edit / Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)]"
                        aria-label="Delete session"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </section>
      )}

      {/* Manual Session Add/Edit/Reschedule Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {editingSession ? 'Edit or Reschedule Session' : 'Add Study Session'}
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

            <form onSubmit={handleSaveSession} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Block Type</span>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as StudySession['type'])}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="study">Study Session</option>
                    <option value="revision">Revision</option>
                    <option value="break">Break</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Day</span>
                  <select
                    value={formDay}
                    onChange={(e) => setFormDay(e.target.value as DayOfWeek)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {formType !== 'break' && (
                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Subject</span>
                  <select
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    {state.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                    <option value="custom">General Study</option>
                  </select>
                </label>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">Start Time</span>
                  <input
                    type="time"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">End Time</span>
                  <input
                    type="time"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {formType === 'break' ? 'Break Activity' : 'Topic / Goal'}
                </span>
                <input
                  type="text"
                  value={formTopic}
                  onChange={(e) => setFormTopic(e.target.value)}
                  placeholder={
                    formType === 'break'
                      ? 'Walk, hydrate, quick stretch'
                      : 'e.g. Chapter 4 practice problems'
                  }
                  required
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
                  {editingSession ? 'Save Changes' : 'Add Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
