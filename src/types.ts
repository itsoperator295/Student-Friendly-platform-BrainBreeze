export type NavTab =
  | 'dashboard'
  | 'planner'
  | 'assignments'
  | 'notepad'
  | 'piggybank'
  | 'calculator'
  | 'namaz'
  | 'companion'
  | 'games'
  | 'fun'
  | 'settings';

export type ThemeId = 'lavender' | 'sky' | 'midnight';

export interface StudentAccount {
  id: string;
  name: string;
  email: string;
  major: string;
  isGuest?: boolean;
  lastLoginAt: string;
}

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type PriorityLevel = 'Low' | 'Medium' | 'High';

export type MoodOption = 'Happy' | 'Normal' | 'Tired' | 'Stressed' | 'Overwhelmed';

export type MiniGameId =
  | 'bubble-pop'
  | 'memory-match'
  | 'color-harmony'
  | 'campus-runner'
  | 'speed-type'
  | 'car-cruise'
  | 'fighter';

export interface SubjectItem {
  id: string;
  name: string;
  color: string;
  examDate: string; // YYYY-MM-DD or ''
}

export interface StudySession {
  id: string;
  subjectId: string;
  subjectName: string;
  day: DayOfWeek;
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  topic: string;
  type: 'study' | 'revision' | 'break';
  completed: boolean;
}

export interface SubTask {
  id: string;
  title: string;
  estimatedMinutes: number;
  completed: boolean;
}

export interface AssignmentItem {
  id: string;
  title: string;
  subject: string;
  description: string;
  deadline: string; // YYYY-MM-DDTHH:MM
  priority: PriorityLevel;
  completed: boolean;
  subtasks: SubTask[];
  createdAt: string;
}

export interface PlannerPreferences {
  dailyHours: number;
  preferredDays: DayOfWeek[];
  breakDurationMinutes: number;
  preferredTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'flexible';
  sessionLengthMinutes: number;
  studyNotes: string;
}

export interface FocusSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export interface MoodRecommendation {
  mood: MoodOption;
  recommendedGame: MiniGameId;
  gameReason: string;
  breakDurationMinutes: number;
  relaxationTitle: string;
  relaxationSteps: string[];
  encouragingMessage: string;
  generatedAt: string;
}

export interface FunQuote {
  id: string;
  quote: string;
  category: string;
  punchlineOrNote: string;
}

export interface ChatProposedAction {
  type:
    | 'none'
    | 'reschedule_session'
    | 'add_session'
    | 'delete_session'
    | 'add_assignment'
    | 'complete_assignment';
  summary: string;
  sessionId?: string;
  assignmentId?: string;
  day?: DayOfWeek;
  startTime?: string;
  endTime?: string;
  subjectName?: string;
  topic?: string;
  sessionType?: 'study' | 'revision' | 'break';
  title?: string;
  deadline?: string;
  priority?: PriorityLevel;
  description?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedFollowUps?: string[];
  proposedAction?: ChatProposedAction;
  actionStatus?: 'pending' | 'confirmed' | 'cancelled';
}

export interface ProductivityDay {
  date: string; // YYYY-MM-DD
  label: string; // Mon, Tue...
  studySessionsCompleted: number;
  focusSessionsCompleted: number;
  assignmentsCompleted: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: 'Important' | 'Lecture' | 'Exam Formula' | 'Personal';
  pinned: boolean;
  updatedAt: string;
}

export type NamazName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface NamazEntry {
  name: NamazName;
  time: string; // HH:MM (24h)
  enabled: boolean;
  completedDate: string; // YYYY-MM-DD or ''
}

export interface NamazSettings {
  prayers: NamazEntry[];
  remindMinutesBefore: number;
  soundEnabled: boolean;
}

export type PiggyCategory =
  | 'Pocket Money'
  | 'Part-Time'
  | 'Food & Chai'
  | 'Books & Study'
  | 'Transport'
  | 'Shopping'
  | 'Other';

export interface PiggyTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  title: string;
  category: PiggyCategory;
  date: string; // YYYY-MM-DD
}

export interface PiggyGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  priority: 'Must Buy' | 'Future Goal';
  targetDate: string; // YYYY-MM-DD or ''
  note: string;
  purchased: boolean;
}

export interface PiggyBankData {
  currency: string;
  transactions: PiggyTransaction[];
  goals: PiggyGoal[];
}

export type HabitCategory = 'Hydration' | 'Mindfulness' | 'Movement' | 'Sleep' | 'Personal';

export interface PersonalHabit {
  id: string;
  title: string;
  category: HabitCategory;
  completedDate: string; // YYYY-MM-DD or ''
  streak: number;
}

export interface AppState {
  profile: {
    name: string;
    major: string;
    theme: ThemeId;
  };
  subjects: SubjectItem[];
  timetable: StudySession[];
  plannerPreferences: PlannerPreferences;
  assignments: AssignmentItem[];
  notes: NoteItem[];
  piggyBank: PiggyBankData;
  habits: PersonalHabit[];
  namaz: NamazSettings;
  focusSettings: FocusSettings;
  stats: {
    focusSessionsCompleted: number;
    studyStreakDays: number;
    lastActiveDate: string;
    weeklyActivity: Record<string, { study: number; focus: number; assignments: number }>;
  };
  moodHistory: MoodRecommendation[];
  savedQuotes: FunQuote[];
  dailyQuote: FunQuote | null;
}
