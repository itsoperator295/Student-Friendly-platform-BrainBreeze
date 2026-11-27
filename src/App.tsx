import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  CheckSquare,
  MessageSquareHeart,
  Gamepad2,
  Laugh,
  Settings,
  Timer,
  Menu,
  X,
  LogIn,
  LogOut,
  NotebookPen,
  MoonStar,
  CheckCircle2,
  PiggyBank,
  Calculator,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppState,
  AssignmentItem,
  ChatMessage,
  ChatProposedAction,
  DayOfWeek,
  FocusSettings,
  FunQuote,
  HabitCategory,
  MiniGameId,
  MoodRecommendation,
  NamazName,
  NamazSettings,
  NavTab,
  NoteItem,
  PiggyBankData,
  PlannerPreferences,
  StudentAccount,
  StudySession,
  SubjectItem,
  SubTask,
  ThemeId,
} from './types';
import {
  createInitialState,
  DAYS_OF_WEEK,
  getActiveAccount,
  getSavedAccounts,
  getTodayDateString,
  loadState,
  saveState,
  signInAccount,
  signOutCurrentAccount,
  switchToAccount,
} from './lib/storage';
import { formatTime12h, subtractMinutesFromHHMM } from './lib/namaz';
import { playGentleChime } from './lib/sound';
import { DashboardView } from './components/DashboardView';
import { StudyPlannerView } from './components/StudyPlannerView';
import { AssignmentsView } from './components/AssignmentsView';
import { NotepadView } from './components/NotepadView';
import { PiggyBankView } from './components/PiggyBankView';
import { CalculatorView } from './components/CalculatorView';
import { NamazView } from './components/NamazView';
import { CompanionView } from './components/CompanionView';
import { GameZoneView } from './components/GameZoneView';
import { FunCornerView } from './components/FunCornerView';
import { SettingsView } from './components/SettingsView';
import { FocusTimerModal } from './components/FocusTimerModal';
import { AuthScreen } from './components/AuthScreen';

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { id: 'planner', label: 'Study Planner', Icon: CalendarDays },
  { id: 'assignments', label: 'Assignments', Icon: CheckSquare },
  { id: 'notepad', label: 'Notepad', Icon: NotebookPen },
  { id: 'piggybank', label: 'Piggy Bank', Icon: PiggyBank },
  { id: 'calculator', label: 'Calculator', Icon: Calculator },
  { id: 'namaz', label: 'Namaz Times', Icon: MoonStar },
  { id: 'companion', label: 'AI Companion', Icon: MessageSquareHeart },
  { id: 'games', label: 'Game Zone', Icon: Gamepad2 },
  { id: 'fun', label: 'Fun Corner', Icon: Laugh },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

function createWelcomeMessage(name: string): ChatMessage {
  return {
    id: `welcome-msg-${Date.now()}`,
    role: 'assistant',
    content: `Hi ${name || 'there'}! I am BrainBreeze AI, your study and relaxation companion. I can see your saved timetable, subjects, and assignment deadlines—ask me to explain a topic, help prioritize work, reschedule a block, or suggest a quick breather.`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    suggestedFollowUps: [
      'Which assignment is most urgent?',
      'Explain a study strategy for my next exam',
    ],
  };
}

export default function App() {
  const [activeAccount, setActiveAccount] = useState<StudentAccount | null>(() => getActiveAccount());
  const [savedAccounts, setSavedAccounts] = useState<StudentAccount[]>(() => getSavedAccounts());
  const [signedOut, setSignedOut] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [state, setState] = useState<AppState>(() => loadState(getActiveAccount()));
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [activeGame, setActiveGame] = useState<MiniGameId>('car-cruise');
  const [focusModalOpen, setFocusModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNamazAlert, setActiveNamazAlert] = useState<{
    name: NamazName;
    time: string;
    minutesBefore: number;
  } | null>(null);
  const lastAlertKeyRef = React.useRef<string>('');

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(loadState(getActiveAccount()).profile.name),
  ]);

  // Persist state on change for the current account
  useEffect(() => {
    if (!signedOut) {
      saveState(state, activeAccount?.id ?? null);
    }
  }, [state, activeAccount, signedOut]);

  // Live on-screen Namaz reminder check whenever app is open
  useEffect(() => {
    if (signedOut) return;

    const checkNamaz = () => {
      const now = new Date();
      const today = getTodayDateString();
      const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const lead = state.namaz.remindMinutesBefore;

      for (const prayer of state.namaz.prayers) {
        if (!prayer.enabled || prayer.completedDate === today) continue;
        const triggerHHMM = subtractMinutesFromHHMM(prayer.time, lead);
        if (nowHHMM === triggerHHMM) {
          const alertKey = `${today}_${prayer.name}_${triggerHHMM}`;
          if (lastAlertKeyRef.current !== alertKey) {
            lastAlertKeyRef.current = alertKey;
            setActiveNamazAlert({
              name: prayer.name,
              time: prayer.time,
              minutesBefore: lead,
            });
            if (state.namaz.soundEnabled) {
              playGentleChime();
            }
          }
        }
      }
    };

    checkNamaz();
    const id = window.setInterval(checkNamaz, 5000);
    return () => window.clearInterval(id);
  }, [state.namaz, signedOut]);

  // Sync theme classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-sky');
    if (state.profile.theme === 'midnight') {
      root.classList.add('dark');
    } else if (state.profile.theme === 'sky') {
      root.classList.add('theme-sky');
    }
  }, [state.profile.theme]);

  const handleLogin = (name: string, email: string, major: string, isGuest = false) => {
    const account = signInAccount(name, email, major, isGuest);
    const loaded = loadState(account);
    setActiveAccount(account);
    setSavedAccounts(getSavedAccounts());
    setState(loaded);
    setChatMessages([createWelcomeMessage(loaded.profile.name)]);
    setSignedOut(false);
    setAuthModalOpen(false);
  };

  const handleSelectSavedAccount = (accountId: string) => {
    const account = switchToAccount(accountId);
    if (!account) return;
    const loaded = loadState(account);
    setActiveAccount(account);
    setSavedAccounts(getSavedAccounts());
    setState(loaded);
    setChatMessages([createWelcomeMessage(loaded.profile.name)]);
    setSignedOut(false);
    setAuthModalOpen(false);
  };

  const handleSignOut = () => {
    signOutCurrentAccount();
    setActiveAccount(null);
    setSavedAccounts(getSavedAccounts());
    setSignedOut(true);
    setMobileMenuOpen(false);
  };

  const bumpTodayActivity = useCallback(
    (
      prev: AppState,
      field: 'study' | 'focus' | 'assignments',
      delta: number,
    ): AppState['stats'] => {
      const today = getTodayDateString();
      const currentDay = prev.stats.weeklyActivity[today] ?? {
        study: 0,
        focus: 0,
        assignments: 0,
      };
      const nextDay = {
        ...currentDay,
        [field]: Math.max(0, currentDay[field] + delta),
      };
      const streak =
        prev.stats.lastActiveDate === today
          ? prev.stats.studyStreakDays
          : prev.stats.studyStreakDays + 1;

      return {
        ...prev.stats,
        lastActiveDate: today,
        studyStreakDays: streak,
        weeklyActivity: {
          ...prev.stats.weeklyActivity,
          [today]: nextDay,
        },
      };
    },
    [],
  );

  // Timetable & Subject handlers
  const handleUpdateSubjects = (subjects: SubjectItem[]) => {
    setState((prev) => ({ ...prev, subjects }));
  };

  const handleUpdatePreferences = (plannerPreferences: PlannerPreferences) => {
    setState((prev) => ({ ...prev, plannerPreferences }));
  };

  const handleSetTimetable = (timetable: StudySession[]) => {
    setState((prev) => ({ ...prev, timetable }));
  };

  const handleAddSession = (session: StudySession) => {
    setState((prev) => ({ ...prev, timetable: [...prev.timetable, session] }));
  };

  const handleUpdateSession = (session: StudySession) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.map((s) => (s.id === session.id ? session : s)),
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((s) => s.id !== sessionId),
    }));
  };

  const handleToggleSessionComplete = (sessionId: string) => {
    setState((prev) => {
      const target = prev.timetable.find((s) => s.id === sessionId);
      if (!target) return prev;
      const becomingDone = !target.completed;
      const nextTimetable = prev.timetable.map((s) =>
        s.id === sessionId ? { ...s, completed: becomingDone } : s,
      );
      const nextStats =
        target.type !== 'break'
          ? bumpTodayActivity(prev, 'study', becomingDone ? 1 : -1)
          : prev.stats;
      return { ...prev, timetable: nextTimetable, stats: nextStats };
    });
  };

  // Assignment handlers
  const handleAddAssignment = (assignment: AssignmentItem) => {
    setState((prev) => ({ ...prev, assignments: [assignment, ...prev.assignments] }));
  };

  const handleUpdateAssignment = (assignment: AssignmentItem) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === assignment.id ? assignment : a)),
    }));
  };

  const handleDeleteAssignment = (id: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
    }));
  };

  const handleToggleAssignmentComplete = (id: string) => {
    setState((prev) => {
      const target = prev.assignments.find((a) => a.id === id);
      if (!target) return prev;
      const becomingDone = !target.completed;
      return {
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id ? { ...a, completed: becomingDone } : a,
        ),
        stats: bumpTodayActivity(prev, 'assignments', becomingDone ? 1 : -1),
      };
    });
  };

  const handleToggleSubtask = (assignmentId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              subtasks: a.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st,
              ),
            }
          : a,
      ),
    }));
  };

  const handleApplySubtasks = (assignmentId: string, subtasks: SubTask[]) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId ? { ...a, subtasks: [...a.subtasks, ...subtasks] } : a,
      ),
    }));
  };

  // Notepad handlers
  const handleAddNote = (note: NoteItem) => {
    setState((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
  };

  const handleUpdateNote = (note: NoteItem) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === note.id ? note : n)),
    }));
  };

  const handleDeleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  };

  // Piggy Bank handler
  const handleUpdatePiggyBank = (piggyBank: PiggyBankData) => {
    setState((prev) => ({ ...prev, piggyBank }));
  };

  // Personal Habits handlers
  const handleToggleHabit = (habitId: string) => {
    const today = getTodayDateString();
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterday = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;

    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const alreadyDone = h.completedDate === today;
        if (alreadyDone) {
          return {
            ...h,
            completedDate: '',
            streak: Math.max(0, h.streak - 1),
          };
        }
        const continued = h.completedDate === yesterday || (h.completedDate === '' && h.streak > 0);
        return {
          ...h,
          completedDate: today,
          streak: continued ? h.streak + 1 : 1,
        };
      }),
    }));
  };

  const handleAddHabit = (title: string, category: HabitCategory) => {
    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: `habit-${Date.now()}`,
          title,
          category,
          completedDate: '',
          streak: 0,
        },
      ],
    }));
  };

  const handleDeleteHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  };

  // Namaz handlers
  const handleUpdateNamaz = (namaz: NamazSettings) => {
    setState((prev) => ({ ...prev, namaz }));
  };

  const handleMarkNamazPrayed = (name: NamazName) => {
    const today = getTodayDateString();
    setState((prev) => ({
      ...prev,
      namaz: {
        ...prev.namaz,
        prayers: prev.namaz.prayers.map((p) =>
          p.name === name ? { ...p, completedDate: today } : p,
        ),
      },
    }));
    setActiveNamazAlert(null);
  };

  // Focus Timer handlers
  const handleUpdateFocusSettings = (focusSettings: FocusSettings) => {
    setState((prev) => ({ ...prev, focusSettings }));
  };

  const handleCompleteFocusSession = useCallback(() => {
    setState((prev) => {
      const bumped = bumpTodayActivity(prev, 'focus', 1);
      return {
        ...prev,
        stats: {
          ...bumped,
          focusSessionsCompleted: prev.stats.focusSessionsCompleted + 1,
        },
      };
    });
  }, [bumpTodayActivity]);

  // Fun Corner & Mood handlers
  const handleUpdateDailyQuote = (dailyQuote: FunQuote) => {
    setState((prev) => ({ ...prev, dailyQuote }));
  };

  const handleSaveQuote = (quote: FunQuote) => {
    setState((prev) => {
      if (prev.savedQuotes.some((q) => q.quote === quote.quote)) return prev;
      return { ...prev, savedQuotes: [quote, ...prev.savedQuotes] };
    });
  };

  const handleRemoveSavedQuote = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedQuotes: prev.savedQuotes.filter((q) => q.id !== id),
    }));
  };

  const handleAddMoodRecommendation = (rec: MoodRecommendation) => {
    setState((prev) => ({
      ...prev,
      moodHistory: [rec, ...prev.moodHistory].slice(0, 10),
    }));
  };

  // AI Companion confirmed mutation handler
  const handleApplyProposedAction = (action: ChatProposedAction): string => {
    if (action.type === 'reschedule_session' && action.sessionId) {
      const existing = state.timetable.find((s) => s.id === action.sessionId);
      if (!existing) {
        return 'I could not find that exact session in your current timetable—nothing was changed.';
      }
      const nextDay: DayOfWeek = DAYS_OF_WEEK.includes(action.day as DayOfWeek)
        ? (action.day as DayOfWeek)
        : existing.day;
      handleUpdateSession({
        ...existing,
        day: nextDay,
        startTime: action.startTime || existing.startTime,
        endTime: action.endTime || existing.endTime,
        topic: action.topic || existing.topic,
      });
      return `Done! Rescheduled "${existing.subjectName}" to ${nextDay} (${action.startTime || existing.startTime}–${action.endTime || existing.endTime}).`;
    }

    if (action.type === 'add_session') {
      const matchedSub = state.subjects.find(
        (s) => s.name.toLowerCase() === (action.subjectName || '').toLowerCase(),
      );
      const nextDay: DayOfWeek = DAYS_OF_WEEK.includes(action.day as DayOfWeek)
        ? (action.day as DayOfWeek)
        : 'Monday';
      handleAddSession({
        id: `sess-${Date.now()}`,
        subjectId: matchedSub?.id || 'custom',
        subjectName: action.subjectName || matchedSub?.name || 'Study Session',
        day: nextDay,
        startTime: action.startTime || '15:00',
        endTime: action.endTime || '16:00',
        topic: action.topic || 'Focused review',
        type:
          action.sessionType === 'break' || action.sessionType === 'revision'
            ? action.sessionType
            : 'study',
        completed: false,
      });
      return `Added "${action.subjectName || 'Study Session'}" on ${nextDay} (${action.startTime || '15:00'}–${action.endTime || '16:00'}) to your timetable.`;
    }

    if (action.type === 'delete_session' && action.sessionId) {
      const existing = state.timetable.find((s) => s.id === action.sessionId);
      if (!existing) {
        return 'That session was already removed from your timetable.';
      }
      handleDeleteSession(action.sessionId);
      return `Removed "${existing.subjectName}" on ${existing.day} from your timetable.`;
    }

    if (action.type === 'add_assignment') {
      handleAddAssignment({
        id: `asg-${Date.now()}`,
        title: action.title || 'New Assignment',
        subject: action.subjectName || state.subjects[0]?.name || 'General',
        description: action.description || '',
        deadline:
          action.deadline || `${new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)}T23:59`,
        priority:
          action.priority === 'High' || action.priority === 'Low' ? action.priority : 'Medium',
        completed: false,
        subtasks: [],
        createdAt: getTodayDateString(),
      });
      return `Added assignment "${action.title || 'New Assignment'}" to your Assignment Manager.`;
    }

    if (action.type === 'complete_assignment' && action.assignmentId) {
      const existing = state.assignments.find((a) => a.id === action.assignmentId);
      if (!existing) {
        return 'I could not locate that assignment.';
      }
      if (!existing.completed) {
        handleToggleAssignmentComplete(action.assignmentId);
      }
      return `Marked "${existing.title}" as completed. Nice work!`;
    }

    return 'Workspace updated.';
  };

  // Settings handlers
  const handleUpdateProfile = (name: string, major: string, theme: ThemeId) => {
    setState((prev) => ({ ...prev, profile: { name, major, theme } }));
  };

  const handleClearCompleted = () => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => !a.completed),
    }));
  };

  const handleResetAllData = () => {
    const fresh = createInitialState(
      activeAccount?.name || 'Alex',
      activeAccount?.major || 'Computer Science & Cognitive Science',
    );
    setState(fresh);
  };

  const handleLaunchGame = (game: MiniGameId) => {
    setActiveGame(game);
    setActiveTab('games');
  };

  if (signedOut) {
    return (
      <AuthScreen
        savedAccounts={savedAccounts}
        onLogin={handleLogin}
        onSelectSavedAccount={handleSelectSavedAccount}
      />
    );
  }

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] z-30">
        <div className="px-6 py-5 border-b border-[var(--border-hairline)]">
          <span className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            BrainBreeze
          </span>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Study Smarter. Relax Better.
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-hairline)] space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/student_avatar_1795765714677.jpg"
              alt={`${state.profile.name} profile avatar`}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-[var(--border-hairline)] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {state.profile.name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {activeAccount && !activeAccount.isGuest
                  ? activeAccount.email
                  : state.profile.major || 'University Student'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <LogIn className="w-3 h-3" />
              <span>{activeAccount ? 'Switch' : 'Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-[var(--bg-surface)]/95 backdrop-blur-xs border-b border-[var(--border-hairline)] px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="md:hidden font-display font-bold text-[var(--text-primary)] whitespace-nowrap">
                BrainBreeze
              </span>
              <span className="md:hidden text-[var(--text-muted)]" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[var(--text-secondary)] truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{activeAccount ? activeAccount.name : 'Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={() => setFocusModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Focus Timer</span>
            </button>
          </div>
        </header>

        {/* Mobile Dropdown Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 space-y-2 z-20">
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.Icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {activeTab === 'dashboard' && (
                <DashboardView
                  state={state}
                  onNavigate={setActiveTab}
                  onLaunchGame={handleLaunchGame}
                  onToggleSessionComplete={handleToggleSessionComplete}
                  onUpdateDailyQuote={handleUpdateDailyQuote}
                  onAddMoodRecommendation={handleAddMoodRecommendation}
                  onOpenFocusTimer={() => setFocusModalOpen(true)}
                  onToggleHabit={handleToggleHabit}
                  onAddHabit={handleAddHabit}
                  onDeleteHabit={handleDeleteHabit}
                />
              )}

              {activeTab === 'planner' && (
                <StudyPlannerView
                  state={state}
                  onUpdateSubjects={handleUpdateSubjects}
                  onUpdatePreferences={handleUpdatePreferences}
                  onSetTimetable={handleSetTimetable}
                  onAddSession={handleAddSession}
                  onUpdateSession={handleUpdateSession}
                  onDeleteSession={handleDeleteSession}
                  onToggleSessionComplete={handleToggleSessionComplete}
                />
              )}

              {activeTab === 'assignments' && (
                <AssignmentsView
                  state={state}
                  onAddAssignment={handleAddAssignment}
                  onUpdateAssignment={handleUpdateAssignment}
                  onDeleteAssignment={handleDeleteAssignment}
                  onToggleAssignmentComplete={handleToggleAssignmentComplete}
                  onToggleSubtask={handleToggleSubtask}
                  onApplySubtasks={handleApplySubtasks}
                />
              )}

              {activeTab === 'notepad' && (
                <NotepadView
                  notes={state.notes}
                  onAddNote={handleAddNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                />
              )}

              {activeTab === 'piggybank' && (
                <PiggyBankView
                  piggyBank={state.piggyBank}
                  onUpdatePiggyBank={handleUpdatePiggyBank}
                />
              )}

              {activeTab === 'calculator' && <CalculatorView />}

              {activeTab === 'namaz' && (
                <NamazView
                  namaz={state.namaz}
                  onUpdateNamaz={handleUpdateNamaz}
                  onPreviewReminder={(name, time) => {
                    setActiveNamazAlert({
                      name,
                      time,
                      minutesBefore: state.namaz.remindMinutesBefore,
                    });
                    if (state.namaz.soundEnabled) {
                      playGentleChime();
                    }
                  }}
                />
              )}

              {activeTab === 'companion' && (
                <CompanionView
                  state={state}
                  messages={chatMessages}
                  onSetMessages={setChatMessages}
                  onApplyProposedAction={handleApplyProposedAction}
                />
              )}

              {activeTab === 'games' && (
                <GameZoneView activeGame={activeGame} onSelectGame={setActiveGame} />
              )}

              {activeTab === 'fun' && (
                <FunCornerView
                  state={state}
                  onSaveQuote={handleSaveQuote}
                  onRemoveSavedQuote={handleRemoveSavedQuote}
                  onUpdateDailyQuote={handleUpdateDailyQuote}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  state={state}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdateFocusSettings={(focusMinutes, shortBreakMinutes, longBreakMinutes) =>
                    handleUpdateFocusSettings({
                      focusMinutes,
                      shortBreakMinutes,
                      longBreakMinutes,
                    })
                  }
                  onUpdateBreakPreference={(breakDurationMinutes, dailyHours) =>
                    setState((prev) => ({
                      ...prev,
                      plannerPreferences: {
                        ...prev.plannerPreferences,
                        breakDurationMinutes,
                        dailyHours,
                      },
                    }))
                  }
                  onClearCompleted={handleClearCompleted}
                  onResetAllData={handleResetAllData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Persistent Focus Timer Modal */}
      <FocusTimerModal
        isOpen={focusModalOpen}
        onClose={() => setFocusModalOpen(false)}
        settings={state.focusSettings}
        onUpdateSettings={handleUpdateFocusSettings}
        onCompleteFocusSession={handleCompleteFocusSession}
        completedSessionsCount={state.stats.focusSessionsCompleted}
      />

      {/* On-Screen Namaz Time Reminder Alert */}
      {activeNamazAlert && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-50 w-full max-w-sm rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--accent-primary)] shadow-2xl p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <MoonStar className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--accent-primary)]">
                  Namaz Time Reminder
                </p>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {activeNamazAlert.name} · {formatTime12h(activeNamazAlert.time)}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveNamazAlert(null)}
              className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              aria-label="Dismiss reminder"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {activeNamazAlert.minutesBefore === 0
              ? `It is now time for ${activeNamazAlert.name} prayer.`
              : `${activeNamazAlert.name} prayer starts in ${activeNamazAlert.minutesBefore} minutes (${formatTime12h(activeNamazAlert.time)}).`}
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleMarkNamazPrayed(activeNamazAlert.name)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Prayed</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('namaz');
                setActiveNamazAlert(null);
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              View Times
            </button>
            <button
              type="button"
              onClick={() => setActiveNamazAlert(null)}
              className="px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Sign In / Switch Student Modal */}
      {authModalOpen && (
        <AuthScreen
          isModal
          savedAccounts={savedAccounts}
          onClose={() => setAuthModalOpen(false)}
          onLogin={handleLogin}
          onSelectSavedAccount={handleSelectSavedAccount}
        />
      )}
    </div>
  );
}
