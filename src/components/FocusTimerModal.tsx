import React, { useState, useEffect } from 'react';
import { X, Play, Pause, RotateCcw, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { FocusSettings } from '../types';
import { playGentleChime } from '../lib/sound';

type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

interface FocusTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: FocusSettings;
  onUpdateSettings: (next: FocusSettings) => void;
  onCompleteFocusSession: () => void;
  completedSessionsCount: number;
}

export const FocusTimerModal: React.FC<FocusTimerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onCompleteFocusSession,
  completedSessionsCount,
}) => {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(settings.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [draftSettings, setDraftSettings] = useState<FocusSettings>(settings);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const getDurationForMode = (targetMode: TimerMode, s: FocusSettings) => {
    if (targetMode === 'focus') return s.focusMinutes * 60;
    if (targetMode === 'shortBreak') return s.shortBreakMinutes * 60;
    return s.longBreakMinutes * 60;
  };

  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(getDurationForMode(mode, settings));
    }
  }, [settings, mode]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          setJustCompleted(true);
          playGentleChime();
          if (mode === 'focus') {
            onCompleteFocusSession();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, mode, onCompleteFocusSession]);

  const handleModeSwitch = (nextMode: TimerMode) => {
    setIsRunning(false);
    setJustCompleted(false);
    setMode(nextMode);
    setSecondsLeft(getDurationForMode(nextMode, settings));
  };

  const handleReset = () => {
    setIsRunning(false);
    setJustCompleted(false);
    setSecondsLeft(getDurationForMode(mode, settings));
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: FocusSettings = {
      focusMinutes: Math.max(1, Math.min(120, Number(draftSettings.focusMinutes) || 25)),
      shortBreakMinutes: Math.max(1, Math.min(30, Number(draftSettings.shortBreakMinutes) || 5)),
      longBreakMinutes: Math.max(1, Math.min(60, Number(draftSettings.longBreakMinutes) || 15)),
    };
    onUpdateSettings(cleaned);
    setIsRunning(false);
    setJustCompleted(false);
    setSecondsLeft(getDurationForMode(mode, cleaned));
    setShowCustom(false);
  };

  if (!isOpen) return null;

  const totalSeconds = getDurationForMode(mode, settings);
  const progress = totalSeconds > 0 ? ((totalSeconds - secondsLeft) / totalSeconds) * 100 : 0;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-timer-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 id="focus-timer-title" className="text-xl font-semibold text-[var(--text-primary)]">
              Focus Timer
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
              {completedSessionsCount} focus {completedSessionsCount === 1 ? 'session' : 'sessions'} completed
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCustom((v) => !v)}
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
              title="Customize timer durations"
              aria-label="Customize timer durations"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
              aria-label="Close focus timer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Segmented Switch */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] mb-6">
          {[
            { id: 'focus' as TimerMode, label: `Focus (${settings.focusMinutes}m)` },
            { id: 'shortBreak' as TimerMode, label: `Short (${settings.shortBreakMinutes}m)` },
            { id: 'longBreak' as TimerMode, label: `Long (${settings.longBreakMinutes}m)` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleModeSwitch(tab.id)}
              className={`py-2 px-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                mode === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Circular Progress Ring */}
        <div className="flex flex-col items-center justify-center my-2">
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth="10"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={mode === 'focus' ? 'var(--accent-primary)' : 'var(--accent-sky)'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-nums text-4xl font-semibold text-[var(--text-primary)] tracking-tight">
                {mins}:{secs}
              </span>
              <span className="text-xs text-[var(--text-muted)] mt-1">
                {mode === 'focus' ? 'Deep Study Block' : mode === 'shortBreak' ? 'Short Reset' : 'Long Recharge'}
              </span>
            </div>
          </div>

          {justCompleted && (
            <div className="mt-4 flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {mode === 'focus'
                  ? 'Focus session complete! Take a short break.'
                  : 'Break finished! Ready for your next block.'}
              </span>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => {
                setJustCompleted(false);
                setIsRunning((r) => !r);
              }}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'Pause' : secondsLeft < totalSeconds && secondsLeft > 0 ? 'Resume' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Custom Durations Form */}
        {showCustom && (
          <form
            onSubmit={handleSaveCustom}
            className="mt-6 pt-5 border-t border-[var(--border-hairline)] space-y-3"
          >
            <p className="text-xs font-medium text-[var(--text-secondary)]">Custom Durations (minutes)</p>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Focus</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={draftSettings.focusMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, focusMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] font-mono-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Short Break</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={draftSettings.shortBreakMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, shortBreakMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] font-mono-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[var(--text-muted)]">Long Break</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={draftSettings.longBreakMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, longBreakMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] font-mono-nums"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCustom(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Apply Durations
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
