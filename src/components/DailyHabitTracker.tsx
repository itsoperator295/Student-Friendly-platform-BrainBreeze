import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Droplets,
  Wind,
  Footprints,
  Moon,
  Sparkles,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { HabitCategory, PersonalHabit } from '../types';
import { getTodayDateString } from '../lib/storage';
import { playSoftPop } from '../lib/sound';

interface DailyHabitTrackerProps {
  habits: PersonalHabit[];
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (title: string, category: HabitCategory) => void;
  onDeleteHabit: (habitId: string) => void;
}

const HABIT_CATEGORIES: HabitCategory[] = [
  'Hydration',
  'Mindfulness',
  'Movement',
  'Sleep',
  'Personal',
];

const QUICK_HABIT_PRESETS: Array<{ title: string; category: HabitCategory }> = [
  { title: 'Drink 2L water today', category: 'Hydration' },
  { title: '10 min calm breathing / meditation', category: 'Mindfulness' },
  { title: 'Stretch shoulders & neck', category: 'Movement' },
  { title: 'Sleep before 11:30 PM', category: 'Sleep' },
];

function CategoryIcon({ category }: { category: HabitCategory }) {
  switch (category) {
    case 'Hydration':
      return <Droplets className="w-3.5 h-3.5 text-sky-500 shrink-0" />;
    case 'Mindfulness':
      return <Wind className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />;
    case 'Movement':
      return <Footprints className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
    case 'Sleep':
      return <Moon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />;
    default:
      return <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />;
  }
}

export const DailyHabitTracker: React.FC<DailyHabitTrackerProps> = ({
  habits,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
}) => {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>('Hydration');

  const today = getTodayDateString();
  const completedTodayCount = habits.filter((h) => h.completedDate === today).length;
  const pct = habits.length > 0 ? Math.round((completedTodayCount / habits.length) * 100) : 0;

  const handleToggle = (habit: PersonalHabit) => {
    const becomingDone = habit.completedDate !== today;
    onToggleHabit(habit.id);
    playSoftPop(becomingDone ? 2 : -1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddHabit(trimmed, newCategory);
    setNewTitle('');
    setAdding(false);
    playSoftPop(2);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Daily Personal Habits
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Small non-academic routines to keep your body and mind refreshed
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
        >
          {adding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{adding ? 'Close' : 'Add Habit'}</span>
        </button>
      </div>

      {/* Progress Indicator */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-secondary)] font-medium">Today's check-ins</span>
          <span className="font-mono-nums font-semibold text-[var(--text-primary)]">
            {completedTodayCount}/{habits.length} ({pct}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Add Habit Inline Form */}
      {adding && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Drink water, meditate 5 mins..."
              maxLength={80}
              required
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as HabitCategory)}
              aria-label="Habit category"
              className="px-2.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            >
              {HABIT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_HABIT_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    onAddHabit(preset.title, preset.category);
                    setAdding(false);
                    playSoftPop(2);
                  }}
                  className="px-2 py-1 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--accent-soft)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors"
                >
                  + {preset.title}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium shrink-0"
            >
              Save Habit
            </button>
          </div>
        </form>
      )}

      {/* Habits List */}
      {habits.length === 0 ? (
        <div className="py-6 text-center border border-dashed border-[var(--border-hairline)] rounded-xl space-y-2">
          <p className="text-xs text-[var(--text-secondary)]">
            No daily habits set yet. Add small self-care goals like drinking water or meditating.
          </p>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            Add your first habit
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
          {habits.map((habit) => {
            const doneToday = habit.completedDate === today;
            return (
              <div
                key={habit.id}
                className="py-2.5 flex items-center justify-between gap-3 group"
              >
                <button
                  type="button"
                  onClick={() => handleToggle(habit)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1"
                >
                  {doneToday ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <CategoryIcon category={habit.category} />
                      <span
                        className={`text-sm font-medium truncate ${
                          doneToday
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {habit.title}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {habit.streak > 0 && (
                    <span className="font-mono-nums text-[11px] text-[var(--text-muted)]">
                      {habit.streak}d
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    className="p-1 rounded-lg text-[var(--text-muted)] opacity-60 hover:opacity-100 hover:text-rose-600 hover:bg-[var(--bg-subtle)] transition-opacity"
                    aria-label={`Remove ${habit.title}`}
                    title="Remove habit"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {habits.length > 0 && completedTodayCount === habits.length && (
        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 pt-1">
          All daily personal habits complete — great self-care today!
        </p>
      )}
    </motion.section>
  );
};
