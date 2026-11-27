import React, { useState, useEffect } from 'react';
import { Bell, BellOff, CheckCircle2, Circle, Clock, MoonStar, Volume2, VolumeX } from 'lucide-react';
import { NamazName, NamazSettings } from '../types';
import { getTodayDateString } from '../lib/storage';
import { formatTime12h, getNextNamaz } from '../lib/namaz';

interface NamazViewProps {
  namaz: NamazSettings;
  onUpdateNamaz: (next: NamazSettings) => void;
  onPreviewReminder: (prayerName: NamazName, time: string) => void;
}

const PRAYER_DESCRIPTIONS: Record<NamazName, string> = {
  Fajr: 'Dawn prayer before sunrise',
  Dhuhr: 'Midday prayer after zenith',
  Asr: 'Late afternoon prayer',
  Maghrib: 'Evening prayer just after sunset',
  Isha: 'Night prayer',
};

export const NamazView: React.FC<NamazViewProps> = ({
  namaz,
  onUpdateNamaz,
  onPreviewReminder,
}) => {
  const [now, setNow] = useState(() => new Date());
  const today = getTodayDateString();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextInfo = getNextNamaz(namaz.prayers, now);
  const completedToday = namaz.prayers.filter((p) => p.completedDate === today).length;

  const handleTimeChange = (name: NamazName, time: string) => {
    onUpdateNamaz({
      ...namaz,
      prayers: namaz.prayers.map((p) => (p.name === name ? { ...p, time } : p)),
    });
  };

  const handleToggleEnabled = (name: NamazName) => {
    onUpdateNamaz({
      ...namaz,
      prayers: namaz.prayers.map((p) =>
        p.name === name ? { ...p, enabled: !p.enabled } : p,
      ),
    });
  };

  const handleToggleCompleted = (name: NamazName) => {
    onUpdateNamaz({
      ...namaz,
      prayers: namaz.prayers.map((p) =>
        p.name === name
          ? { ...p, completedDate: p.completedDate === today ? '' : today }
          : p,
      ),
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Namaz Time Reminder
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Set your daily prayer times and receive an automatic on-screen reminder whenever BrainBreeze is open
          </p>
        </div>

        {nextInfo && (
          <button
            type="button"
            onClick={() => onPreviewReminder(nextInfo.prayer.name, nextInfo.prayer.time)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium whitespace-nowrap self-start sm:self-auto"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Test On-Screen Reminder</span>
          </button>
        )}
      </div>

      {/* Live Next Namaz Banner */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <MoonStar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">
                Current Time ·{' '}
                <span className="font-mono-nums">
                  {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </p>
              {nextInfo ? (
                <>
                  <h2 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mt-1">
                    Next Namaz: {nextInfo.prayer.name} ({formatTime12h(nextInfo.prayer.time)})
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    {nextInfo.isTomorrow ? 'Tomorrow · ' : 'Today · '}
                    Starts in{' '}
                    <span className="font-mono-nums font-semibold text-[var(--accent-primary)]">
                      {nextInfo.countdownText}
                    </span>
                  </p>
                </>
              ) : (
                <h2 className="text-lg font-semibold text-[var(--text-primary)] mt-1">
                  Set prayer times below to see your next Namaz countdown
                </h2>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-3 text-right shrink-0">
            <p className="text-xs text-[var(--text-muted)]">Today's Prayers</p>
            <p className="font-mono-nums text-xl font-semibold text-[var(--text-primary)] mt-0.5">
              {completedToday} / {namaz.prayers.length}
            </p>
          </div>
        </div>
      </section>

      {/* Reminder Preferences Bar */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Show on-screen reminder:
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
            {[
              { mins: 0, label: 'At exact time' },
              { mins: 5, label: '5 min before' },
              { mins: 10, label: '10 min before' },
              { mins: 15, label: '15 min before' },
            ].map((opt) => (
              <button
                key={opt.mins}
                type="button"
                onClick={() => onUpdateNamaz({ ...namaz, remindMinutesBefore: opt.mins })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  namaz.remindMinutesBefore === opt.mins
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onUpdateNamaz({ ...namaz, soundEnabled: !namaz.soundEnabled })}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
            namaz.soundEnabled
              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
              : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
          }`}
        >
          {namaz.soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" />
          )}
          <span>{namaz.soundEnabled ? 'Chime Sound: On' : 'Chime Sound: Off'}</span>
        </button>
      </section>

      {/* 5 Daily Prayers Table / Cards */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        {namaz.prayers.map((prayer) => {
          const isPrayed = prayer.completedDate === today;
          const isNext = nextInfo?.prayer.name === prayer.name;
          return (
            <div
              key={prayer.name}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isNext ? 'bg-[var(--bg-subtle)]/50' : ''
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleToggleCompleted(prayer.name)}
                  className="mt-0.5 shrink-0"
                  aria-label={`Mark ${prayer.name} as ${isPrayed ? 'not prayed' : 'prayed'}`}
                >
                  {isPrayed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-5 h-5 text-[var(--text-muted)] hover:text-[var(--accent-primary)]" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3
                      className={`text-base font-semibold ${
                        isPrayed
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {prayer.name}
                    </h3>
                    {isNext && (
                      <span className="text-xs font-medium text-[var(--accent-primary)]">
                        · Next ({nextInfo.countdownText})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {PRAYER_DESCRIPTIONS[prayer.name]} · {formatTime12h(prayer.time)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <input
                    type="time"
                    value={prayer.time}
                    onChange={(e) => handleTimeChange(prayer.name, e.target.value)}
                    aria-label={`${prayer.name} prayer time`}
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleToggleEnabled(prayer.name)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                    prayer.enabled
                      ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {prayer.enabled ? (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      <span>Reminder On</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      <span>Muted</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
