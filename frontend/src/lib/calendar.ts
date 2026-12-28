/**
 * His calendar, and the reminders that come from it.
 *
 * CalendarPlugin.kt reads the phone's own calendars (read only, with his yes) and
 * RemindPlugin.kt rings the reminder, app open or not. Everything here is
 * deterministic: the sentences below are understood without an AI, so "فكرني قبل
 * الموعد بنص ساعة" works with no key, offline, and at once.
 */
import { invoke } from '@tauri-apps/api/core';
import { ensureReminders, scheduleReminder, whenSaid } from './reminders';

export type CalEvent = { id: number; title: string; begin: number; end: number; allDay: boolean; where: string; calendar: string };

export const calendarState = (): Promise<boolean> =>
  invoke<{ granted: boolean }>('plugin:ultroncalendar|state').then((r) => !!r.granted, () => false);

/** Android's own question, asked when he first asks about his day. */
export const askCalendar = (): Promise<boolean> =>
  invoke<{ granted: boolean }>('plugin:ultroncalendar|ask').then((r) => !!r.granted, () => false);

export const upcomingEvents = async (days = 7, limit = 12): Promise<CalEvent[]> => {
  try {
    const r = await invoke<{ events: CalEvent[] }>('plugin:ultroncalendar|upcoming', { days, limit });
    return Array.isArray(r.events) ? r.events.filter((e) => e.begin > 0) : [];
  } catch {
    return [];
  }
};

const ASKED = 'ultron.calendar.asked';

/** Allowed, or ask Android once or twice and then stop asking: denied is an answer, not a reason to nag. */
export async function ensureCalendar(): Promise<boolean> {
  if (await calendarState()) return true;
  const asked = Number(localStorage.getItem(ASKED) || 0);
  if (asked >= 2) return false;
  localStorage.setItem(ASKED, String(asked + 1));
  return askCalendar();
}

/** The first one that has not started yet. */
export const nextEvent = (events: CalEvent[], now = Date.now()): CalEvent | null =>
  events.find((e) => e.end > now) ?? null;

const timeOf = (ms: number, arabic: boolean): string =>
  new Date(ms).toLocaleTimeString(arabic ? 'ar-EG' : 'en-GB', { hour: 'numeric', minute: '2-digit' });

const dayOf = (ms: number, now: number, arabic: boolean): string => {
  const a = new Date(ms);
  const b = new Date(now);
  const same = a.toDateString() === b.toDateString();
  if (same) return arabic ? 'النهاردة' : 'today';
  const tomorrow = new Date(now + 86_400_000).toDateString() === a.toDateString();
  if (tomorrow) return arabic ? 'بكرة' : 'tomorrow';
  return a.toLocaleDateString(arabic ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};

/** "بكرة ٩ الصبح، دكتور" / "tomorrow 9:00, dentist". */
export function eventLine(e: CalEvent, now = Date.now(), arabic = false): string {
  const when = e.allDay ? dayOf(e.begin, now, arabic) : `${dayOf(e.begin, now, arabic)} ${timeOf(e.begin, arabic)}`;
  const where = e.where.trim() ? (arabic ? ` في ${e.where}` : ` at ${e.where}`) : '';
  return `${when}${arabic ? '، ' : ', '}${e.title.trim() || (arabic ? 'موعد' : 'event')}${where}`;
}

/** What goes into the AI's rules, so it can talk about the day without being asked for a list. */
export function calendarNote(events: CalEvent[], now = Date.now(), arabic = false): string {
  const soon = events.filter((e) => e.end > now).slice(0, 5);
  if (!soon.length) return '';
  const lines = soon.map((e) => eventLine(e, now, arabic)).join(' | ');
  return arabic
    ? ` المواعيد الجاية على موبايله (من الكالندر بتاعه): ${lines}. لو سألك عن يومه جاوبه من دول، وما تخترعش مواعيد مش موجودة.`
    : ` His next events on the phone's own calendar: ${lines}. If he asks about his day, answer from these and never invent an event that is not listed.`;
}

/** Arabic-Indic digits, so "٣٠ دقيقة" reads as 30. */
const digits = (s: string): string => s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));

const SPANS: [RegExp, number][] = [
  [/^(?:نص|نصف) ساعة$/, 30],
  [/^ربع ساعة$/, 15],
  [/^ساعة$/, 60],
  [/^ساعتين$/, 120],
  [/^(\d{1,3}) (?:دقيقة|دقيقه|دقايق|دقائق)$/, 1],
  [/^(\d{1,3}) (?:ساعة|ساعه|ساعات)$/, 60],
  [/^half an hour$/, 30],
  [/^(?:an?|one) hour$/, 60],
  [/^a quarter of an hour$/, 15],
  [/^(\d{1,3}) ?(?:minutes?|mins?|m)$/, 1],
  [/^(\d{1,3}) ?(?:hours?|hrs?|h)$/, 60],
];

/** "30 دقيقة", "نص ساعة", "2 hours": how many minutes before the event, or null. */
export function spanMinutes(text: string): number | null {
  const t = digits(text.trim().toLowerCase()).replace(/\s+/g, ' ');
  for (const [re, unit] of SPANS) {
    const m = t.match(re);
    if (!m) continue;
    const n = m[1] ? Number(m[1]) : 1;
    const mins = n * unit;
    if (mins > 0 && mins <= 24 * 60) return mins;
  }
  return null;
}

/** "7:30", "7 pm", "١٩:٠٠", "الساعة ٧": the next moment the clock shows that. */
function clockAt(text: string, now: Date, tomorrow = false): Date | null {
  const t = digits(text.trim().toLowerCase()).replace(/[.ًٌٍَُِّْ]/g, '').replace(/\s*o'?clock/, '').replace(/^الساعة /, '');
  let h: number;
  let mi = 0;
  let half = '';
  const ar = t.match(/^(\d{1,2})(?::(\d{2}))? ?(ص|م|صباحا|مساء|الصبح|بالليل)?$/);
  if (ar) {
    h = Number(ar[1]);
    mi = Number(ar[2] ?? 0);
    half = ar[3] ?? '';
    if (/^(?:م|مساء|بالليل)$/.test(half) && h < 12) h += 12;
    if (/^(?:ص|صباحا|الصبح)$/.test(half) && h === 12) h = 0;
  } else {
    const m = t.match(/^(\d{1,2})(?::(\d{2}))? ?([ap])m$/);
    if (!m) return null;
    h = Number(m[1]);
    mi = Number(m[2] ?? 0);
    if (h > 12) return null;
    h = (h % 12) + (m[3] === 'p' ? 12 : 0);
  }
  if (h > 23 || mi > 59) return null;
  const at = new Date(now);
  if (tomorrow) at.setDate(at.getDate() + 1);
  at.setHours(h, mi, 0, 0);
  while (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
  return at;
}

const DAY_WORD = /(?:^|\s)(today|tonight|tomorrow|this week|النهاردة|النهارده|بكره|بكرة|الأسبوع|الاسبوع)(?:\s|$)/i;

/** Which event he means: by its words, or the next one. */
function pickEvent(events: CalEvent[], what: string, now: number): CalEvent | null {
  const want = digits(what.toLowerCase())
    .replace(/^(?:the|my|a|an)\s+/, '')
    .replace(/\s+(?:event|appointment|meeting|موعد|ميعاد|اجتماع|مقابلة)$/, '')
    .replace(/[^\p{L}\p{M}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const live = events.filter((e) => e.end > now);
  if (!live.length) return null;
  if (!want || /^(?:next|my next|the next|الموعد|الميعاد|اللي جاي|الجاي|ده|دا|this one)$/.test(want)) return live[0];
  const words = want.split(' ').filter((w) => w.length > 1);
  if (!words.length) return live[0];
  const scored = live
    .map((e) => ({ e, score: words.filter((w) => e.title.toLowerCase().includes(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.length ? scored[0].e : null;
}

/** A question about his day, or a reminder before one. Null when it is something else. */
export async function calendarTurn(said: string, arabic: boolean, now = new Date()): Promise<string | null> {
  const text = digits(said.trim())
    .replace(/^(?:(?:hey|ok|okay)\s+)?(?:ultron[\s,.!]+)?(?:please\s+)?/i, '')
    .replace(/^(?:يا )?(?:ألترون|الترون|الترن)[\s،,.!]+/i, '')
    .replace(/[\s.!?،؟]+$/, '');
  const lower = text.toLowerCase();

  // Remind me <span> before <what>  /  فكرني قبل <what> بـ<span>
  const before =
    lower.match(/^remind me (?:(\d{1,3} ?(?:minutes?|mins?|m|hours?|hrs?|h)|half an hour|an hour|a quarter of an hour)) before (.{2,80})$/i) ??
    lower.match(/^remind me before (.{2,80}?) by (\d{1,3} ?(?:minutes?|mins?|m|hours?|hrs?|h))$/i) ??
    text.match(/^(?:فكرني|ذكرني|فكّرني) (?:قبل )?(.{2,80}?) (?:ب|بـ|قبل)(.{1,20})$/);
  const arBefore = text.match(/^(?:فكرني|ذكرني|فكّرني) (?:قبل )?(.{2,80}?) (?:بـ|ب)?\s*((?:\d{1,3} ?(?:دقيقة|دقيقه|دقايق|دقائق|ساعة|ساعه|ساعات))|نص ساعة|ربع ساعة|ساعة|ساعتين)$/);
  const matched = before ?? arBefore;
  if (matched) {
    const a = matched[1] ?? '';
    const b = matched[2] ?? '';
    // One of the two is the span and the other the event: the span is the one that parses.
    const span = spanMinutes(a) !== null && spanMinutes(b) === null ? spanMinutes(a) : spanMinutes(b);
    const what = spanMinutes(a) !== null && spanMinutes(b) === null ? b : a;
    if (span) {
      const granted = await ensureCalendar();
      if (!granted)
        return arabic
          ? 'مش قادر أشوف الكالندر من غير إذنك. من إعدادات الموبايل: التطبيقات ← ألترون ← الأذونات ← الكالندر، وأنا أظبطلك التذكير.'
          : 'I can’t read your calendar without permission. Android Settings → Apps → Ultron → Permissions → Calendar, and I’ll set the reminder.';
      const events = await upcomingEvents(7, 20);
      const event = pickEvent(events, what, now.getTime());
      if (!event) return arabic ? 'مش لاقي الموعد ده في الكالندر.' : 'I can’t find that event in your calendar.';
      const at = event.begin - span * 60_000;
      if (at <= now.getTime()) return arabic ? `الموعد ده الساعة ${timeOf(event.begin, true)}، فمعادش فيه وقت أذكّرك قبله بـ${span} دقيقة.` : `That one is at ${timeOf(event.begin, false)}, so there is no ${span} minutes left to warn you in.`;
      const allowed = await ensureReminders();
      if (!allowed) return arabic ? 'محتاج تسمح بالإشعارات عشان أفكّرك.' : 'I need notification permission to remind you.';
      const made = await scheduleReminder({ at, title: event.title || (arabic ? 'موعد' : 'Event'), text: arabic ? `${event.title || 'موعد'} الساعة ${timeOf(event.begin, true)}` : `${event.title || 'Event'} at ${timeOf(event.begin, false)}` });
      if (!made) return arabic ? 'مش عارف أظبط التذكير.' : 'I couldn’t set that reminder.';
      return arabic
        ? `تمام، هفكّرك ${whenSaid(at, now.getTime(), true)} قبل «${event.title || 'الموعد'}» اللي الساعة ${timeOf(event.begin, true)}.`
        : `Done. I’ll remind you ${whenSaid(at, now.getTime(), false)} before “${event.title || 'it'}”, which is at ${timeOf(event.begin, false)}.`;
    }
  }

  // What is on today, tomorrow, this week.
  // Deliberately narrow: "عندي سؤال" is a question, not his day, and "what's next" may be about the talk.
  const DAY_WORD_AR = /(?:النهاردة|النهارده|بكرة|بكره|الأسبوع|الاسبوع|الاسبوع ده)/;
  const arAsk =
    text.split(/\s+/).length <= 10 &&
    (/(?:المواعيد|مواعيدي|ميعادي|ميعادى|جدولي|يومي|الكالندر|الأجندة|الاجندة)/.test(text) ||
      (/(?:عندي|عندى|فيه|في)\b/.test(text) && DAY_WORD_AR.test(text)));
  const asks =
    /^(?:what(?:'s| is| are)? (?:on )?(?:my|the) calendar.*|what do i have (?:today|tonight|tomorrow|this week|on(?: my)? calendar).*|what(?:'s| is) coming up(?: (?:today|tomorrow|this week))?\??|my (?:day|schedule|calendar|agenda|next (?:event|appointment|meeting)).*|any (?:events|appointments|meetings) (?:today|tonight|tomorrow|this week).*|anything (?:today|tonight|tomorrow|this week)\??)$/i.test(lower) ||
    arAsk;
  if (!asks) return null;
  const granted = await ensureCalendar();
  if (!granted)
    return arabic
      ? 'لسه مامنعنيش إذن الكالندر. من إعدادات الموبايل: التطبيقات ← ألترون ← الأذونات ← الكالندر، وبعدها أشوف مواعيدك.'
      : 'I don’t have your calendar permission yet. Android Settings → Apps → Ultron → Permissions → Calendar, then I can read your day.';
  const events = await upcomingEvents(7, 20);
  const wantDay = /tomorrow|بكرة|بكره/i.test(text) ? 1 : /week|الأسبوع|الاسبوع/i.test(text) ? 7 : 0;
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const from = midnight.getTime() + wantDay * 86_400_000;
  const to = midnight.getTime() + (wantDay === 7 ? 7 : wantDay === 1 ? 2 : 1) * 86_400_000;
  const list = events.filter((e) => e.begin >= from && e.begin < to && e.end > now.getTime());
  if (!list.length)
    return arabic ? (wantDay === 1 ? 'مفيش حاجة بكرة.' : 'مفيش مواعيد قدامك دلوقتي.') : wantDay === 1 ? 'Nothing tomorrow.' : 'Nothing on your calendar right now.';
  const head = arabic ? (wantDay === 1 ? 'بكرة عندك:' : wantDay === 7 ? 'الأسبوع ده عندك:' : 'اللي جاي عندك:') : wantDay === 1 ? 'Tomorrow you have:' : wantDay === 7 ? 'This week you have:' : 'Coming up:';
  return `${head} ${list.slice(0, 6).map((e) => eventLine(e, now.getTime(), arabic)).join(arabic ? ' • ' : ' • ')}.`;
}

/** "remind me in 20 minutes to call him": our own notification, so it rings with the app closed. */
export async function reminderTurn(said: string, arabic: boolean, now = new Date()): Promise<string | null> {
  const text = digits(said.trim())
    .replace(/^(?:(?:hey|ok|okay)\s+)?(?:ultron[\s,.!]+)?(?:please\s+)?/i, '')
    .replace(/^(?:يا )?(?:ألترون|الترون|الترن)[\s،,.!]+/i, '')
    .replace(/[\s.!?،؟]+$/, '');
  const lower = text.toLowerCase();
  const spanWord = String.raw`(\d{1,3} ?(?:minutes?|mins?|m|hours?|hrs?|h)|half an hour|an hour|a quarter of an hour|نص ساعة|ربع ساعة|ساعة|ساعتين|\d{1,3} ?(?:دقيقة|دقيقه|دقايق|دقائق|ساعة|ساعه|ساعات))`;
  const inMatch =
    lower.match(new RegExp(`^remind me (?:in|after) ${spanWord} (?:to|about|that) (.{2,120})$`, 'i')) ??
    text.match(new RegExp(`^(?:فكرني|ذكرني|فكّرني) (?:بعد|في|كمان) ${spanWord} (?:إن[يى]|ان[يى]|إن|ان|على|بـ|ب)?\\s*(.{2,120})$`)) ??
    lower.match(new RegExp(`^remind me (?:to|about|that) (.{2,120}?) (?:in|after) ${spanWord}$`, 'i'));
  let minutes: number | null = null;
  let what = '';
  if (inMatch) {
    const first = spanMinutes(inMatch[1]);
    minutes = first ?? spanMinutes(inMatch[2]);
    what = (first !== null ? inMatch[2] : inMatch[1]).trim();
  } else {
    const clockMatch =
      lower.match(/^remind me (?:at )?(.+?) (?:to|about|that) (.{2,120})$/i) ??
      text.match(/^(?:فكرني|ذكرني|فكّرني) (?:الساعة |الساعه )?(.+?) (?:إن[يى]|ان[يى]|إن|ان|على|بـ|ب)?\s*(.{2,120})$/);
    if (clockMatch) {
      const at = clockAt(clockMatch[1], now, /tomorrow|بكرة|بكره/i.test(clockMatch[1]));
      if (at) {
        minutes = Math.round((at.getTime() - now.getTime()) / 60_000);
        what = clockMatch[2].trim();
      }
    }
  }
  if (!minutes || minutes < 1 || minutes > 24 * 60 || !what) return null;
  const allowed = await ensureReminders();
  if (!allowed) return null; // the clock app still has it: commands.ts handles that path
  const at = now.getTime() + minutes * 60_000;
  const made = await scheduleReminder({ at, title: what.slice(0, 80), text: what.slice(0, 200) });
  if (!made) return null;
  return arabic ? `تمام، هفكّرك ${whenSaid(at, now.getTime(), true)}: ${what}.` : `Done. I’ll remind you ${whenSaid(at, now.getTime(), false)}: ${what}.`;
}
