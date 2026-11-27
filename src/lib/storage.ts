import { AppState, DayOfWeek, StudentAccount } from '../types';

export const STORAGE_KEY = 'brainbreeze_state_v1';
export const LEGACY_STORAGE_KEY = 'mindbreak_ai_state_v1';
export const ACCOUNTS_KEY = 'brainbreeze_accounts_v1';
export const ACTIVE_ACCOUNT_ID_KEY = 'brainbreeze_active_account_v1';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function getRelativeDate(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return getRelativeDate(0);
}

export function getTodayDayOfWeek(): DayOfWeek {
  const idx = new Date().getDay(); // 0 = Sun
  const map: DayOfWeek[] = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  return map[idx];
}

export function createInitialState(name = 'Alex', major = 'Computer Science & Cognitive Science'): AppState {
  const today = getTodayDateString();
  const todayName = getTodayDayOfWeek();

  const subjects = [
    {
      id: 'sub-cs',
      name: 'Data Structures & Algorithms',
      color: '#6D5BD0',
      examDate: getRelativeDate(9),
    },
    {
      id: 'sub-psych',
      name: 'Cognitive Psychology',
      color: '#3B82F6',
      examDate: getRelativeDate(14),
    },
    {
      id: 'sub-econ',
      name: 'Macroeconomics',
      color: '#0D9488',
      examDate: getRelativeDate(21),
    },
    {
      id: 'sub-math',
      name: 'Linear Algebra',
      color: '#D97706',
      examDate: getRelativeDate(6),
    },
  ];

  return {
    profile: {
      name,
      major,
      theme: 'lavender',
    },
    subjects,
    plannerPreferences: {
      dailyHours: 4,
      preferredDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      breakDurationMinutes: 15,
      preferredTimeOfDay: 'afternoon',
      sessionLengthMinutes: 50,
      studyNotes: 'Prefer heavier problem sets earlier in the session and light reading before breaks.',
    },
    timetable: [
      {
        id: 'sess-1',
        subjectId: 'sub-math',
        subjectName: 'Linear Algebra',
        day: todayName,
        startTime: '09:30',
        endTime: '10:30',
        topic: 'Eigenvalues & Diagonalization Practice',
        type: 'study',
        completed: true,
      },
      {
        id: 'sess-2',
        subjectId: 'break',
        subjectName: 'BrainBreeze Pause',
        day: todayName,
        startTime: '10:30',
        endTime: '10:45',
        topic: 'Stretch, hydrate, and rest eyes',
        type: 'break',
        completed: true,
      },
      {
        id: 'sess-3',
        subjectId: 'sub-cs',
        subjectName: 'Data Structures & Algorithms',
        day: todayName,
        startTime: '14:00',
        endTime: '15:15',
        topic: 'Graph Traversal & Shortest Paths',
        type: 'study',
        completed: false,
      },
      {
        id: 'sess-4',
        subjectId: 'sub-psych',
        subjectName: 'Cognitive Psychology',
        day: todayName,
        startTime: '16:00',
        endTime: '17:00',
        topic: 'Working Memory Lecture Review',
        type: 'revision',
        completed: false,
      },
      {
        id: 'sess-5',
        subjectId: 'sub-econ',
        subjectName: 'Macroeconomics',
        day: todayName === 'Wednesday' ? 'Thursday' : 'Wednesday',
        startTime: '11:00',
        endTime: '12:15',
        topic: 'Fiscal Policy & Aggregate Demand Curves',
        type: 'study',
        completed: false,
      },
      {
        id: 'sess-6',
        subjectId: 'sub-cs',
        subjectName: 'Data Structures & Algorithms',
        day: todayName === 'Friday' ? 'Saturday' : 'Friday',
        startTime: '15:00',
        endTime: '16:30',
        topic: 'Dynamic Programming Past Paper Revision',
        type: 'revision',
        completed: false,
      },
    ],
    assignments: [
      {
        id: 'asg-1',
        title: 'Dijkstra & A* Pathfinding Lab Report',
        subject: 'Data Structures & Algorithms',
        description: 'Implement priority-queue Dijkstra, benchmark runtime against BFS on sparse graphs, and write a 3-page analysis.',
        deadline: `${getRelativeDate(2)}T23:59`,
        priority: 'High',
        completed: false,
        subtasks: [
          { id: 'st-1', title: 'Finish min-heap edge relaxation implementation', estimatedMinutes: 40, completed: true },
          { id: 'st-2', title: 'Run benchmark suite & export plots', estimatedMinutes: 30, completed: false },
          { id: 'st-3', title: 'Write complexity comparison section', estimatedMinutes: 45, completed: false },
        ],
        createdAt: getRelativeDate(-3),
      },
      {
        id: 'asg-2',
        title: 'Problem Set 5: Vector Spaces & Orthogonality',
        subject: 'Linear Algebra',
        description: 'Complete questions 1–8 covering Gram-Schmidt orthogonalization and least squares.',
        deadline: `${getRelativeDate(1)}T17:00`,
        priority: 'High',
        completed: false,
        subtasks: [
          { id: 'st-4', title: 'Questions 1–4 (Gram-Schmidt proofs)', estimatedMinutes: 35, completed: false },
          { id: 'st-5', title: 'Questions 5–8 (Least-squares projection)', estimatedMinutes: 40, completed: false },
        ],
        createdAt: getRelativeDate(-4),
      },
      {
        id: 'asg-3',
        title: 'Attention & Dual-Task Literature Summary',
        subject: 'Cognitive Psychology',
        description: 'Summarize two empirical papers on divided attention and draft discussion questions for seminar.',
        deadline: `${getRelativeDate(5)}T18:00`,
        priority: 'Medium',
        completed: false,
        subtasks: [],
        createdAt: getRelativeDate(-2),
      },
      {
        id: 'asg-4',
        title: 'Monetary Policy Brief Draft',
        subject: 'Macroeconomics',
        description: 'Short 800-word policy memo analyzing central bank interest rate decisions.',
        deadline: `${getRelativeDate(-1)}T12:00`,
        priority: 'Medium',
        completed: false,
        subtasks: [],
        createdAt: getRelativeDate(-6),
      },
      {
        id: 'asg-5',
        title: 'Recursion & Trees Quiz Prep Sheet',
        subject: 'Data Structures & Algorithms',
        description: 'One-page cheat sheet covering AVL rotations and tree traversals.',
        deadline: `${getRelativeDate(-2)}T16:00`,
        priority: 'Low',
        completed: true,
        subtasks: [
          { id: 'st-6', title: 'Draw LL, RR, LR, RL rotation diagrams', estimatedMinutes: 20, completed: true },
        ],
        createdAt: getRelativeDate(-7),
      },
    ],
    notes: [
      {
        id: 'note-1',
        title: 'Exam Room & Formula Reminders',
        content: 'Linear Algebra midterm covers eigenvalues, orthogonal projections, and least-squares approximations.\n\nRemember: A^T A x = A^T b for normal equations.\nBring student ID and non-graphing calculator.',
        category: 'Important',
        pinned: true,
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'note-2',
        title: 'Graph Algorithms Quick Notes',
        content: '- BFS: O(V + E), shortest path on unweighted graphs.\n- Dijkstra (min-heap): O((V + E) log V), requires non-negative edge weights.\n- Bellman-Ford: O(V * E), handles negative weights.',
        category: 'Lecture',
        pinned: false,
        updatedAt: new Date().toISOString(),
      },
    ],
    namaz: {
      prayers: [
        { name: 'Fajr', time: '05:15', enabled: true, completedDate: '' },
        { name: 'Dhuhr', time: '12:30', enabled: true, completedDate: '' },
        { name: 'Asr', time: '15:45', enabled: true, completedDate: '' },
        { name: 'Maghrib', time: '17:35', enabled: true, completedDate: '' },
        { name: 'Isha', time: '19:00', enabled: true, completedDate: '' },
      ],
      remindMinutesBefore: 5,
      soundEnabled: true,
    },
    piggyBank: {
      currency: '$',
      transactions: [
        {
          id: 'tx-1',
          type: 'income',
          amount: 150,
          title: 'Monthly pocket money',
          category: 'Pocket Money',
          date: getRelativeDate(-5),
        },
        {
          id: 'tx-2',
          type: 'expense',
          amount: 18,
          title: 'Scientific notebook & highlighters',
          category: 'Books & Study',
          date: getRelativeDate(-3),
        },
        {
          id: 'tx-3',
          type: 'expense',
          amount: 12,
          title: 'Campus lunch & coffee',
          category: 'Food & Chai',
          date: getRelativeDate(-1),
        },
      ],
      goals: [
        {
          id: 'goal-1',
          title: 'Algorithm Design Textbook',
          targetAmount: 45,
          savedAmount: 30,
          priority: 'Must Buy',
          targetDate: getRelativeDate(7),
          note: 'Needed before midterms',
          purchased: false,
        },
        {
          id: 'goal-2',
          title: 'Noise-Canceling Study Headphones',
          targetAmount: 140,
          savedAmount: 50,
          priority: 'Future Goal',
          targetDate: getRelativeDate(45),
          note: 'For library & dorm focus sessions',
          purchased: false,
        },
      ],
    },
    habits: [
      {
        id: 'habit-1',
        title: 'Drink 8 glasses of water',
        category: 'Hydration',
        completedDate: '',
        streak: 3,
      },
      {
        id: 'habit-2',
        title: '10-minute morning meditation',
        category: 'Mindfulness',
        completedDate: '',
        streak: 2,
      },
      {
        id: 'habit-3',
        title: '15-minute fresh air walk',
        category: 'Movement',
        completedDate: '',
        streak: 1,
      },
      {
        id: 'habit-4',
        title: 'Screen-free wind down before bed',
        category: 'Sleep',
        completedDate: '',
        streak: 0,
      },
    ],
    focusSettings: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
    },
    stats: {
      focusSessionsCompleted: 7,
      studyStreakDays: 4,
      lastActiveDate: today,
      weeklyActivity: {
        [getRelativeDate(-6)]: { study: 2, focus: 2, assignments: 0 },
        [getRelativeDate(-5)]: { study: 3, focus: 3, assignments: 1 },
        [getRelativeDate(-4)]: { study: 1, focus: 2, assignments: 0 },
        [getRelativeDate(-3)]: { study: 2, focus: 3, assignments: 1 },
        [getRelativeDate(-2)]: { study: 3, focus: 4, assignments: 1 },
        [getRelativeDate(-1)]: { study: 2, focus: 2, assignments: 0 },
        [today]: { study: 1, focus: 1, assignments: 0 },
      },
    },
    moodHistory: [],
    savedQuotes: [],
    dailyQuote: {
      id: 'q-init',
      quote: 'My study plan says 4 hours of deep focus, but my brain thinks opening 14 browser tabs counts as cardio.',
      category: 'University Life',
      punchlineOrNote: 'Start with just one 25-minute block — your tabs can wait.',
    },
  };
}

function stateKeyForAccount(accountId: string | null): string {
  if (!accountId || accountId === 'default-guest') return STORAGE_KEY;
  return `${STORAGE_KEY}_${accountId}`;
}

export function getSavedAccounts(): StudentAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: StudentAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore
  }
}

export function getActiveAccount(): StudentAccount | null {
  try {
    const activeId = localStorage.getItem(ACTIVE_ACCOUNT_ID_KEY);
    if (!activeId) return null;
    const accounts = getSavedAccounts();
    return accounts.find((a) => a.id === activeId) ?? null;
  } catch {
    return null;
  }
}

export function signInAccount(
  name: string,
  email: string,
  major: string,
  isGuest = false,
): StudentAccount {
  const normalizedEmail = email.trim().toLowerCase() || (isGuest ? 'guest@brainbreeze.local' : 'student@brainbreeze.local');
  const cleanName = name.trim() || 'Student';
  const accounts = getSavedAccounts();
  const existing = accounts.find((a) => a.email === normalizedEmail);

  const account: StudentAccount = existing
    ? {
        ...existing,
        name: cleanName,
        major: major.trim() || existing.major,
        isGuest,
        lastLoginAt: new Date().toISOString(),
      }
    : {
        id: isGuest ? 'default-guest' : `acct-${btoa(unescape(encodeURIComponent(normalizedEmail))).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}-${Date.now().toString(36)}`,
        name: cleanName,
        email: normalizedEmail,
        major: major.trim() || 'University Student',
        isGuest,
        lastLoginAt: new Date().toISOString(),
      };

  const updated = [account, ...accounts.filter((a) => a.id !== account.id)];
  saveAccounts(updated);
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_ID_KEY, account.id);
  } catch {
    // Ignore
  }
  return account;
}

export function switchToAccount(accountId: string): StudentAccount | null {
  const accounts = getSavedAccounts();
  const found = accounts.find((a) => a.id === accountId);
  if (!found) return null;
  const updatedAccount: StudentAccount = {
    ...found,
    lastLoginAt: new Date().toISOString(),
  };
  saveAccounts([updatedAccount, ...accounts.filter((a) => a.id !== accountId)]);
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_ID_KEY, accountId);
  } catch {
    // Ignore
  }
  return updatedAccount;
}

export function signOutCurrentAccount(): void {
  try {
    localStorage.removeItem(ACTIVE_ACCOUNT_ID_KEY);
  } catch {
    // Ignore
  }
}

export function loadState(account?: StudentAccount | null): AppState {
  try {
    const key = stateKeyForAccount(account?.id ?? null);
    const raw = localStorage.getItem(key) ?? (!account ? localStorage.getItem(LEGACY_STORAGE_KEY) : null);
    const defaults = createInitialState(account?.name || 'Alex', account?.major || 'Computer Science & Cognitive Science');
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const rawTheme = parsed.profile?.theme as string | undefined;
    const safeTheme =
      rawTheme === 'sky' || rawTheme === 'midnight' || rawTheme === 'lavender'
        ? rawTheme
        : 'lavender';
    return {
      ...defaults,
      ...parsed,
      notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
      piggyBank: {
        currency: parsed.piggyBank?.currency || defaults.piggyBank.currency,
        transactions: Array.isArray(parsed.piggyBank?.transactions)
          ? parsed.piggyBank.transactions
          : defaults.piggyBank.transactions,
        goals: Array.isArray(parsed.piggyBank?.goals)
          ? parsed.piggyBank.goals
          : defaults.piggyBank.goals,
      },
      habits: Array.isArray(parsed.habits) ? parsed.habits : defaults.habits,
      namaz: {
        ...defaults.namaz,
        ...(parsed.namaz ?? {}),
        prayers: Array.isArray(parsed.namaz?.prayers)
          ? parsed.namaz.prayers
          : defaults.namaz.prayers,
      },
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
        theme: safeTheme,
        ...(account ? { name: parsed.profile?.name || account.name, major: parsed.profile?.major || account.major } : {}),
      },
      plannerPreferences: {
        ...defaults.plannerPreferences,
        ...(parsed.plannerPreferences ?? {}),
      },
      focusSettings: {
        ...defaults.focusSettings,
        ...(parsed.focusSettings ?? {}),
      },
      stats: {
        ...defaults.stats,
        ...(parsed.stats ?? {}),
      },
    };
  } catch {
    return createInitialState(account?.name, account?.major);
  }
}

export function saveState(state: AppState, accountId?: string | null): void {
  try {
    localStorage.setItem(stateKeyForAccount(accountId ?? null), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
