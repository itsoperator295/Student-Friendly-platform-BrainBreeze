import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  RefreshCw,
  Gamepad2,
  MessageSquareHeart,
  Flame,
  CalendarDays,
  BookOpen,
  Timer,
  AlertCircle,
  MoonStar,
} from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import {
  AppState,
  FunQuote,
  HabitCategory,
  MiniGameId,
  MoodOption,
  MoodRecommendation,
  NavTab,
} from '../types';
import { getTodayDayOfWeek } from '../lib/storage';
import { formatTime12h, getNextNamaz } from '../lib/namaz';
import { DailyHabitTracker } from './DailyHabitTracker';

interface DashboardViewProps {
  state: AppState;
  onNavigate: (tab: NavTab) => void;
  onLaunchGame: (game: MiniGameId) => void;
  onToggleSessionComplete: (sessionId: string) => void;
  onUpdateDailyQuote: (quote: FunQuote) => void;
  onAddMoodRecommendation: (rec: MoodRecommendation) => void;
  onOpenFocusTimer: () => void;
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (title: string, category: HabitCategory) => void;
  onDeleteHabit: (habitId: string) => void;
}

const MOOD_OPTIONS: { id: MoodOption; label: string; emoji: string }[] = [
  { id: 'Happy', label: 'Happy', emoji: '😊' },
  { id: 'Normal', label: 'Normal', emoji: '🙂' },
  { id: 'Tired', label: 'Tired', emoji: '😴' },
  { id: 'Stressed', label: 'Stressed', emoji: '😣' },
  { id: 'Overwhelmed', label: 'Overwhelmed', emoji: '😵‍💫' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onLaunchGame,
  onToggleSessionComplete,
  onUpdateDailyQuote,
  onAddMoodRecommendation,
  onOpenFocusTimer,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
}) => {
  const [subView, setSubView] = useState<'overview' | 'progress'>('overview');
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [selectedMood, setSelectedMood] = useState<MoodOption | null>(
    state.moodHistory[0]?.mood ?? null,
  );
  const [moodNote, setMoodNote] = useState('');
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodError, setMoodError] = useState<string | null>(null);

  const todayName = getTodayDayOfWeek();
  const formattedDate = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const todaySessions = state.timetable
    .filter((s) => s.day === todayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const todayStudySessions = todaySessions.filter((s) => s.type !== 'break');
  const completedTodayCount = todayStudySessions.filter((s) => s.completed).length;
  const dailyProgressPct =
    todayStudySessions.length > 0
      ? Math.round((completedTodayCount / todayStudySessions.length) * 100)
      : 0;

  const pendingAssignments = state.assignments
    .filter((a) => !a.completed)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const completedAssignmentsCount = state.assignments.filter((a) => a.completed).length;
  const completedSessionsTotal = state.timetable.filter((s) => s.completed && s.type !== 'break').length;
  const totalCompletedTasks = completedAssignmentsCount + completedSessionsTotal;

  // Nearest upcoming exam
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingExams = state.subjects
    .filter((s) => s.examDate && s.examDate >= todayIso)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));
  const nearestExam = upcomingExams[0] ?? null;
  const daysUntilExam = nearestExam
    ? Math.max(
        0,
        Math.ceil(
          (new Date(`${nearestExam.examDate}T09:00:00`).getTime() - Date.now()) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : null;

  const latestMoodRec = state.moodHistory[0] ?? null;

  const handleRefreshQuote = async () => {
    setQuoteLoading(true);
    setQuoteError(null);
    try {
      const res = await fetch('/api/ai/fun-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'all',
          recentQuotes: state.dailyQuote ? [state.dailyQuote.quote] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate quote.');
      }
      onUpdateDailyQuote({
        id: `quote-${Date.now()}`,
        quote: data.quote,
        category: data.category || 'University Life',
        punchlineOrNote: data.punchlineOrNote || '',
      });
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'Unable to fetch quote.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleMoodCheckIn = async (mood: MoodOption) => {
    setSelectedMood(mood);
    setMoodLoading(true);
    setMoodError(null);
    try {
      const res = await fetch('/api/ai/mood-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood,
          note: moodNote,
          pendingAssignmentsCount: pendingAssignments.length,
          studentName: state.profile.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not fetch recommendation.');
      }
      const validGame: MiniGameId =
        data.recommendedGame === 'memory-match' ||
        data.recommendedGame === 'color-harmony' ||
        data.recommendedGame === 'campus-runner' ||
        data.recommendedGame === 'speed-type' ||
        data.recommendedGame === 'car-cruise'
          ? data.recommendedGame
          : 'bubble-pop';
      onAddMoodRecommendation({
        mood,
        recommendedGame: validGame,
        gameReason: data.gameReason,
        breakDurationMinutes: Number(data.breakDurationMinutes) || 5,
        relaxationTitle: data.relaxationTitle,
        relaxationSteps: Array.isArray(data.relaxationSteps) ? data.relaxationSteps : [],
        encouragingMessage: data.encouragingMessage,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setMoodError(err instanceof Error ? err.message : 'Unable to generate recommendation.');
    } finally {
      setMoodLoading(false);
    }
  };

  // Build 7-day productivity data for Progress tab
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const entry = state.stats.weeklyActivity[key] ?? { study: 0, focus: 0, assignments: 0 };
    return {
      key,
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      total: entry.study + entry.focus + entry.assignments,
      ...entry,
    };
  });
  const maxDayTotal = Math.max(4, ...last7Days.map((d) => d.total));

  const formatGameLabel = (game: MiniGameId) => {
    if (game === 'bubble-pop') return 'Bubble Pop';
    if (game === 'memory-match') return 'Memory Match';
    if (game === 'campus-runner') return 'Campus Runner';
    if (game === 'speed-type') return 'Speed Type';
    if (game === 'car-cruise') return 'Highway Rush';
    if (game === 'fighter') return 'Shadow Fighter';
    return 'Color Harmony';
  };

  const cardEase = [0.22, 1, 0.36, 1] as const;

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        {/* Top Hero Welcome Banner + Illustration */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: cardEase }}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
        >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">{formattedDate}</p>
              <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1.5 text-balance">
                Welcome back, {state.profile.name || 'Student'}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2 max-w-xl leading-relaxed">
                {pendingAssignments.length > 0
                  ? `You have ${pendingAssignments.length} pending ${
                      pendingAssignments.length === 1 ? 'assignment' : 'assignments'
                    } and ${todayStudySessions.length - completedTodayCount} study ${
                      todayStudySessions.length - completedTodayCount === 1 ? 'block' : 'blocks'
                    } left today.`
                  : 'Your assignment queue is clear. Keep up the calm, steady momentum.'}
              </p>
            </div>

            {/* Daily Study Progress Bar + Quick Actions */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[var(--text-secondary)]">Daily Study Progress</span>
                  <span className="font-mono-nums font-medium text-[var(--text-primary)]">
                    {completedTodayCount}/{todayStudySessions.length} blocks · {dailyProgressPct}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${dailyProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('companion')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageSquareHeart className="w-4 h-4" />
                  <span>Ask AI Companion</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('games')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-sky)] hover:opacity-90 text-[var(--accent-sky)] text-sm font-medium transition-opacity whitespace-nowrap shrink-0"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Play a Mini-Game</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenFocusTimer}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <Timer className="w-4 h-4" />
                  <span>Start Focus Timer</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[200px] bg-[var(--bg-subtle)]">
            <img
              src="/src/assets/images/hero_study_desk_1795765714250.jpg"
              alt="Calm pastel university study desk illustration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </motion.section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: cardEase }}
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Pending Assignments</span>
            <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {pendingAssignments.length}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {pendingAssignments.filter((a) => a.deadline < new Date().toISOString().slice(0, 16)).length} overdue
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.09, ease: cardEase }}
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Completed Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {totalCompletedTasks}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {completedAssignmentsCount} assignments · {completedSessionsTotal} sessions
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.13, ease: cardEase }}
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Exam Countdown</span>
            <CalendarDays className="w-4 h-4 text-[var(--accent-sky)]" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {daysUntilExam !== null ? `${daysUntilExam}d` : 'None'}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1 truncate">
            {nearestExam ? `${nearestExam.name}` : 'Add exam dates in Planner'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.17, ease: cardEase }}
          whileHover={{ y: -2 }}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Study Streak</span>
            <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {state.stats.studyStreakDays} days
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
            {state.stats.focusSessionsCompleted} Pomodoro sessions
          </p>
        </motion.div>
      </section>

      {/* Next Namaz Quick Card */}
      {(() => {
        const nextNamaz = getNextNamaz(state.namaz.prayers);
        if (!nextNamaz) return null;
        return (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15, ease: cardEase }}
            className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-5 py-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <MoonStar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Next Namaz · {nextNamaz.isTomorrow ? 'Tomorrow' : 'Today'}
                </p>
                <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                  {nextNamaz.prayer.name} at {formatTime12h(nextNamaz.prayer.time)}{' '}
                  <span className="font-mono-nums text-xs font-medium text-[var(--accent-primary)] ml-1">
                    (in {nextNamaz.countdownText})
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('namaz')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
            >
              <span>Manage Namaz Times</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.section>
        );
      })()}

      {/* Segmented Switch: Overview vs Student Progress */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setSubView('overview')}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              subView === 'overview'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Today's Overview
          </button>
          <button
            type="button"
            onClick={() => setSubView('progress')}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              subView === 'progress'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Student Progress & Charts
          </button>
        </div>
      </div>

      {subView === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (7 cols): Today's Timetable + Upcoming Deadlines */}
          <div className="lg:col-span-7 space-y-6">
            {/* Today's Timetable */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.16, ease: cardEase }}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6"
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    Today's Timetable ({todayName})
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Click a block to mark it completed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Full Planner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {todaySessions.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-[var(--border-hairline)] rounded-xl">
                  <p className="text-sm text-[var(--text-secondary)]">
                    No study blocks scheduled for {todayName} yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('planner')}
                    className="mt-3 px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
                  >
                    Build Study Timetable
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {todaySessions.map((session) => (
                    <div
                      key={session.id}
                      className="py-3 flex items-center justify-between gap-4 group"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSessionComplete(session.id)}
                        className="flex items-start gap-3 text-left min-w-0 flex-1"
                      >
                        {session.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${
                              session.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {session.subjectName}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                            {session.topic} · {session.type === 'break' ? 'Break' : session.type === 'revision' ? 'Revision' : 'Study'}
                          </p>
                        </div>
                      </button>
                      <span className="font-mono-nums text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0">
                        {session.startTime} – {session.endTime}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.section>

            {/* Upcoming Assignment Deadlines */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.22, ease: cardEase }}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6"
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                    Upcoming Assignment Deadlines
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Ordered by closest submission date
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('assignments')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Manage All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {pendingAssignments.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
                  All assignments completed! Great work.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)]">
                  {pendingAssignments.slice(0, 4).map((asg) => {
                    const isOverdue = asg.deadline < new Date().toISOString().slice(0, 16);
                    const dueDate = new Date(asg.deadline);
                    const dueText = isNaN(dueDate.getTime())
                      ? asg.deadline
                      : dueDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                    return (
                      <div key={asg.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {asg.title}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                            {asg.subject} · {asg.priority} priority
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isOverdue ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400 whitespace-nowrap">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Overdue ({dueText})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono-nums text-xs text-[var(--text-muted)] whitespace-nowrap">
                              <Clock className="w-3.5 h-3.5" />
                              Due {dueText}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.section>
          </div>

          {/* Right Column (5 cols): Daily Personal Habits + Mood Check-In + Daily Funny Quote */}
          <div className="lg:col-span-5 space-y-6">
            <DailyHabitTracker
              habits={state.habits}
              onToggleHabit={onToggleHabit}
              onAddHabit={onAddHabit}
              onDeleteHabit={onDeleteHabit}
            />

            {/* Mood Check-In & AI-Recommended Activity */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.24, ease: cardEase }}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6"
            >
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Mood Check-In
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Tell BrainBreeze how you feel for a tailored, non-clinical study break suggestion
                </p>
              </div>

              <div className="grid grid-cols-5 gap-2 mb-3">
                {MOOD_OPTIONS.map((m) => (
                  <motion.button
                    key={m.id}
                    type="button"
                    disabled={moodLoading}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleMoodCheckIn(m.id)}
                    className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-center transition-all ${
                      selectedMood === m.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="text-lg leading-none" aria-hidden="true">
                      {m.emoji}
                    </span>
                    <span className="text-[11px] font-medium mt-1.5 truncate max-w-full">
                      {m.label}
                    </span>
                  </motion.button>
                ))}
              </div>

              <input
                type="text"
                value={moodNote}
                onChange={(e) => setMoodNote(e.target.value)}
                placeholder="Optional note (e.g. stuck on graph algorithms)..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] mb-3"
              />

              {moodLoading && (
                <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  Finding a helpful break activity for you...
                </div>
              )}

              {moodError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {moodError}
                </div>
              )}

              {!moodLoading && latestMoodRec && (
                <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--accent-primary)]">
                      AI Recommendation for {latestMoodRec.mood}
                    </span>
                    <span className="font-mono-nums text-[var(--text-muted)]">
                      {latestMoodRec.breakDurationMinutes} min break
                    </span>
                  </div>

                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                    {latestMoodRec.encouragingMessage}
                  </p>

                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5 space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {latestMoodRec.relaxationTitle}
                    </p>
                    <ol className="list-decimal list-inside space-y-1 text-xs text-[var(--text-secondary)]">
                      {latestMoodRec.relaxationSteps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)]">
                        Try {formatGameLabel(latestMoodRec.recommendedGame)}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {latestMoodRec.gameReason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLaunchGame(latestMoodRec.recommendedGame)}
                      className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium whitespace-nowrap shrink-0"
                    >
                      Play Now
                    </button>
                  </div>
                </div>
              )}
            </motion.section>

            {/* Daily Funny Student Quote */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.3, ease: cardEase }}
              className="rounded-2xl bg-[var(--bg-cream)] border border-[var(--border-hairline)] p-6"
            >
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Daily Student Quote
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {state.dailyQuote?.category || 'University Life'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRefreshQuote}
                  disabled={quoteLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${quoteLoading ? 'animate-spin' : ''}`} />
                  <span>New Quote</span>
                </button>
              </div>

              {quoteError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 mb-2">{quoteError}</p>
              )}

              <blockquote className="text-sm sm:text-base font-medium text-[var(--text-primary)] leading-relaxed">
                “{state.dailyQuote?.quote}”
              </blockquote>
              {state.dailyQuote?.punchlineOrNote && (
                <p className="text-xs text-[var(--text-secondary)] mt-2.5">
                  {state.dailyQuote.punchlineOrNote}
                </p>
              )}
              <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('fun')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                >
                  <span>Visit Fun Corner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.section>
          </div>
        </div>
      ) : (
        /* Student Progress & Charts View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: cardEase }}
            className="lg:col-span-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6"
          >
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Weekly Productivity Activity
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Completed study blocks, focus sessions, and assignments over the past 7 days
                </p>
              </div>
              <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
                Total: {last7Days.reduce((acc, d) => acc + d.total, 0)} completions
              </span>
            </div>

            {/* Clean SVG Bar Chart */}
            <div className="h-60 flex items-end gap-3 sm:gap-5 pt-6 pb-2 px-2">
              {last7Days.map((day, idx) => {
                const barHeightPct = Math.round((day.total / maxDayTotal) * 100);
                return (
                  <div key={day.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="font-mono-nums text-xs text-[var(--text-muted)]">
                      {day.total}
                    </span>
                    <div className="w-full max-w-[44px] h-40 rounded-xl bg-[var(--bg-subtle)] flex items-end overflow-hidden p-1">
                      <motion.div
                        initial={{ height: '0%' }}
                        animate={{ height: `${Math.max(day.total > 0 ? 12 : 0, barHeightPct)}%` }}
                        transition={{ duration: 0.45, delay: 0.08 + idx * 0.04, ease: cardEase }}
                        className="w-full rounded-lg bg-[var(--accent-primary)]"
                        title={`${day.label}: ${day.study} study, ${day.focus} focus, ${day.assignments} assignments`}
                      />
                    </div>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.12, ease: cardEase }}
            className="lg:col-span-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-5"
          >
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Milestone Summary
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Live totals across your workspace
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">Study Sessions Completed</span>
                  <span className="font-mono-nums font-medium text-[var(--text-primary)]">
                    {completedSessionsTotal}/{state.timetable.filter((s) => s.type !== 'break').length}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)]"
                    style={{
                      width: `${
                        state.timetable.filter((s) => s.type !== 'break').length > 0
                          ? Math.round(
                              (completedSessionsTotal /
                                state.timetable.filter((s) => s.type !== 'break').length) *
                                100,
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--text-secondary)]">Assignments Completed</span>
                  <span className="font-mono-nums font-medium text-[var(--text-primary)]">
                    {completedAssignmentsCount}/{state.assignments.length}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{
                      width: `${
                        state.assignments.length > 0
                          ? Math.round((completedAssignmentsCount / state.assignments.length) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--bg-subtle)]">
                  <p className="text-xs text-[var(--text-muted)]">Focus Sessions</p>
                  <p className="font-mono-nums text-xl font-semibold text-[var(--text-primary)] mt-1">
                    {state.stats.focusSessionsCompleted}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-sky)]">
                  <p className="text-xs text-[var(--text-muted)]">Study Streak</p>
                  <p className="font-mono-nums text-xl font-semibold text-[var(--text-primary)] mt-1">
                    {state.stats.studyStreakDays}d
                  </p>
                </div>
              </div>
            </div>
          </motion.section>
        </div>
      )}
      </div>
    </MotionConfig>
  );
};
