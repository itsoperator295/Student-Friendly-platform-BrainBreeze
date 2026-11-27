import React, { useState } from 'react';
import { Check, Download, RotateCcw, Trash2 } from 'lucide-react';
import { AppState, ThemeId } from '../types';

interface SettingsViewProps {
  state: AppState;
  onUpdateProfile: (name: string, major: string, theme: ThemeId) => void;
  onUpdateFocusSettings: (focus: number, shortBreak: number, longBreak: number) => void;
  onUpdateBreakPreference: (breakDurationMinutes: number, dailyHours: number) => void;
  onClearCompleted: () => void;
  onResetAllData: () => void;
}

const THEMES: { id: ThemeId; name: string; description: string; previewBg: string; previewAccent: string }[] = [
  {
    id: 'lavender',
    name: 'Lavender Cream',
    description: 'Soft lavender, pastel purple, and warm cream',
    previewBg: '#FAF8FC',
    previewAccent: '#6D5BD0',
  },
  {
    id: 'sky',
    name: 'Sky Breeze',
    description: 'Crisp sky blue and airy white',
    previewBg: '#F5F9FF',
    previewAccent: '#3B82F6',
  },
  {
    id: 'midnight',
    name: 'Midnight Study',
    description: 'Calm low-glare slate for late-night study',
    previewBg: '#12111A',
    previewAccent: '#8B7AE8',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateProfile,
  onUpdateFocusSettings,
  onUpdateBreakPreference,
  onClearCompleted,
  onResetAllData,
}) => {
  const [name, setName] = useState(state.profile.name);
  const [major, setMajor] = useState(state.profile.major);
  const [theme, setTheme] = useState<ThemeId>(state.profile.theme);

  const [focusMin, setFocusMin] = useState(state.focusSettings.focusMinutes);
  const [shortMin, setShortMin] = useState(state.focusSettings.shortBreakMinutes);
  const [longMin, setLongMin] = useState(state.focusSettings.longBreakMinutes);
  const [dailyHours, setDailyHours] = useState(state.plannerPreferences.dailyHours);
  const [breakDuration, setBreakDuration] = useState(state.plannerPreferences.breakDurationMinutes);

  const [savedBanner, setSavedBanner] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim() || 'Student';
    onUpdateProfile(cleanedName, major.trim(), theme);
    onUpdateFocusSettings(
      Math.max(1, Math.min(120, Number(focusMin) || 25)),
      Math.max(1, Math.min(30, Number(shortMin) || 5)),
      Math.max(1, Math.min(60, Number(longMin) || 15)),
    );
    onUpdateBreakPreference(
      Math.max(5, Math.min(45, Number(breakDuration) || 15)),
      Math.max(1, Math.min(12, Number(dailyHours) || 4)),
    );
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brainbreeze-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Personalise your profile, visual theme, study defaults, and saved data
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile Settings */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Student Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Display Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={40}
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Major / Field of Study
              </span>
              <input
                type="text"
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                maxLength={80}
                placeholder="e.g. Computer Science"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </label>
          </div>
        </section>

        {/* Theme Selector */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Preferred Theme</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Choose a colour palette comfortable for your eyes
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {THEMES.map((t) => {
              const selected = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    onUpdateProfile(name.trim() || 'Student', major.trim(), t.id);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-subtle)]'
                      : 'border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: t.previewBg }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: t.previewAccent }}
                      />
                    </div>
                    {selected && <Check className="w-4 h-4 text-[var(--accent-primary)]" />}
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{t.name}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Study & Focus Preferences */}
        <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Study & Focus Timer Defaults
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="block">
              <span className="text-xs text-[var(--text-muted)]">Study Hrs/Day</span>
              <input
                type="number"
                min={1}
                max={12}
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--text-muted)]">Planner Break</span>
              <input
                type="number"
                min={5}
                max={45}
                value={breakDuration}
                onChange={(e) => setBreakDuration(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--text-muted)]">Pomodoro (m)</span>
              <input
                type="number"
                min={1}
                max={120}
                value={focusMin}
                onChange={(e) => setFocusMin(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--text-muted)]">Short Break</span>
              <input
                type="number"
                min={1}
                max={30}
                value={shortMin}
                onChange={(e) => setShortMin(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[var(--text-muted)]">Long Break</span>
              <input
                type="number"
                min={1}
                max={60}
                value={longMin}
                onChange={(e) => setLongMin(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedBanner ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="w-4 h-4" />
                Settings saved
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium"
            >
              Save Preferences
            </button>
          </div>
        </section>
      </form>

      {/* Saved Data & Reset */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Manage Saved Information
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 font-mono-nums">
            {state.subjects.length} subjects · {state.timetable.length} timetable sessions ·{' '}
            {state.assignments.length} assignments · {state.savedQuotes.length} saved quotes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Backup (JSON)</span>
          </button>

          <button
            type="button"
            onClick={onClearCompleted}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove Completed Assignments</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Application Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
              <span className="text-xs text-rose-700 dark:text-rose-300 px-1">
                Reset all data to defaults?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-medium"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1 rounded-lg text-xs font-medium text-[var(--text-secondary)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
