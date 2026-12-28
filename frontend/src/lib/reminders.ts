/**
 * Reminders that ring while the app is closed.
 *
 * Android's AlarmManager holds the alarm (RemindPlugin.kt), so a reminder he set at
 * noon rings at seven even if Ultron was never opened again, and a restart sets
 * them all again. Two Android switches can hold it back, and both are shown, not
 * hidden: notifications must be allowed, and Realme's battery saver may delay an
 * alarm until the app is opened once more. Nothing here pretends otherwise.
 */
import { invoke } from '@tauri-apps/api/core';

export type Reminder = { id: string; at: number; title: string; text: string };
export type ReminderState = { granted: boolean; exact: boolean };

const newId = (): string => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Whether a reminder can ring right now, and whether Android will ring it on the minute. */
export const reminderState = (): Promise<ReminderState> =>
  invoke<ReminderState>('plugin:ultronremind|state').then((r) => ({ granted: !!r.granted, exact: !!r.exact }), () => ({ granted: false, exact: false }));

/** Android's own question, asked when he sets his first reminder. */
export const askReminders = (): Promise<boolean> =>
  invoke<{ granted: boolean }>('plugin:ultronremind|ask').then((r) => !!r.granted, () => false);

const ASKED = 'ultron.reminders.asked';

/** Allowed, or ask once or twice and then never again: a phone that says no is not asked at every turn. */
export async function ensureReminders(): Promise<boolean> {
  if ((await reminderState()).granted) return true;
  const asked = Number(localStorage.getItem(ASKED) || 0);
  if (asked >= 2) return false;
  localStorage.setItem(ASKED, String(asked + 1));
  return askReminders();
}

export type Scheduled = { id: string; exact: boolean; granted: boolean };

/** Sets it now. Null when the phone refused (an old time, or no alarm service). */
export async function scheduleReminder(r: { at: number; title: string; text: string }): Promise<Scheduled | null> {
  try {
    const out = await invoke<Scheduled>('plugin:ultronremind|schedule', { id: newId(), at: r.at, title: r.title, text: r.text });
    return { id: out.id, exact: !!out.exact, granted: !!out.granted };
  } catch {
    return null;
  }
}

export const listReminders = (): Promise<Reminder[]> =>
  invoke<{ reminders: Reminder[] }>('plugin:ultronremind|list').then((r) => (Array.isArray(r.reminders) ? r.reminders : []), () => []);

export const cancelReminder = (id: string): Promise<void> =>
  invoke('plugin:ultronremind|cancel', { id }).then(() => undefined, () => undefined);

/** Android's notification settings for Ultron, or its battery-optimisation list. */
export const openReminderSettings = (which: 'notifications' | 'battery'): Promise<void> =>
  invoke('plugin:ultronremind|settings', { id: which }).then(() => undefined, () => undefined);

/** "بعد ٢٥ دقيقة" / "in 25 minutes", and "بكرة ٩ الصبح" / "tomorrow at 9". */
export function whenSaid(at: number, now = Date.now(), arabic = false): string {
  const mins = Math.round((at - now) / 60000);
  if (mins <= 0) return arabic ? 'دلوقتي' : 'now';
  if (mins < 60) return arabic ? `بعد ${mins} دقيقة` : `in ${mins} min`;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  const time = new Date(at).toLocaleTimeString(arabic ? 'ar-EG' : 'en-GB', { hour: 'numeric', minute: '2-digit' });
  const sameDay = new Date(at).toDateString() === new Date(now).toDateString();
  const day = sameDay ? '' : arabic ? 'بكرة ' : 'tomorrow ';
  const span = hours < 24 ? (arabic ? `بعد ${hours} ساعة${rest ? ` و${rest} دقيقة` : ''}` : `in ${hours}h${rest ? ` ${rest}m` : ''}`) : '';
  return `${day}${time}${span ? ` (${span})` : ''}`.trim();
}
