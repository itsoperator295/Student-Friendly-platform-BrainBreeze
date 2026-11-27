import { NamazEntry } from '../types';

export interface NextNamazInfo {
  prayer: NamazEntry;
  isTomorrow: boolean;
  msUntil: number;
  countdownText: string;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function subtractMinutesFromHHMM(hhmm: string, minutesBefore: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = ((h * 60 + m - minutesBefore) % 1440 + 1440) % 1440;
  const rh = Math.floor(total / 60);
  const rm = total % 60;
  return `${String(rh).padStart(2, '0')}:${String(rm).padStart(2, '0')}`;
}

export function getNextNamaz(prayers: NamazEntry[], now = new Date()): NextNamazInfo | null {
  const active = prayers.filter((p) => p.enabled && /^\d{2}:\d{2}$/.test(p.time));
  const pool = active.length > 0 ? active : prayers.filter((p) => /^\d{2}:\d{2}$/.test(p.time));
  if (pool.length === 0) return null;

  const sorted = [...pool].sort((a, b) => a.time.localeCompare(b.time));
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const prayer of sorted) {
    const [h, m] = prayer.time.split(':').map(Number);
    const targetDate = new Date(now);
    targetDate.setHours(h, m, 0, 0);
    if (h * 60 + m > nowMinutes) {
      const msUntil = targetDate.getTime() - now.getTime();
      return {
        prayer,
        isTomorrow: false,
        msUntil,
        countdownText: formatCountdown(msUntil),
      };
    }
  }

  // Otherwise next prayer is tomorrow's earliest
  const first = sorted[0];
  const [fh, fm] = first.time.split(':').map(Number);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(fh, fm, 0, 0);
  const msUntil = tomorrow.getTime() - now.getTime();
  return {
    prayer: first,
    isTomorrow: true,
    msUntil,
    countdownText: formatCountdown(msUntil),
  };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
