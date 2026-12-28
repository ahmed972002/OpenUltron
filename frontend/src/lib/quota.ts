/**
 * How much of the free Google allowance this phone has used.
 *
 * Google does not tell an app how much of the free tier is left, so this is a tally
 * of what Ultron itself sent today (frontend/src/lib/geminiTts.ts and the Google
 * text model in the HUD), plus every time Google refused with a quota answer. It is
 * what he needs before the voice quietly falls back to the phone's own: a number,
 * a warning, and the day it happened. The daily cap is his to set, because Google's
 * free limits change and are not published per key.
 */
export type Usage = { day: string; voice: number; chars: number; text: number; refused: number; lastRefused: string };

const KEY = 'ultron.usage';
const CAP = 'ultron.usage.cap';
const today = (): string => new Date().toDateString();

const blank = (): Usage => ({ day: today(), voice: 0, chars: 0, text: 0, refused: 0, lastRefused: '' });

export function usage(): Usage {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Usage>;
    if (kept.day !== today()) return blank();
    return { ...blank(), ...kept, day: today() };
  } catch {
    return blank();
  }
}

/** One request to Google: a spoken reply, a text turn, or a refusal. */
export function bump(kind: 'voice' | 'text' | 'refused', n = 1): void {
  const u = usage();
  if (kind === 'voice') u.voice += n;
  else if (kind === 'text') u.text += n;
  else {
    u.refused += n;
    u.lastRefused = new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(u));
  } catch {
    // A full phone loses the tally, not the app.
  }
}

export const countChars = (n: number): void => {
  const u = usage();
  u.chars += n;
  try {
    localStorage.setItem(KEY, JSON.stringify(u));
  } catch {
    // as above
  }
};

/** His own daily budget in spoken replies: 0 means no cap, only counting. */
export function capPerDay(): number {
  const n = Number(localStorage.getItem(CAP) || 0);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export const setCapPerDay = (n: number): void => localStorage.setItem(CAP, String(Math.max(0, Math.floor(n))));

/** Past 80% of the cap he set, or Google refused today: the phone voice is next. */
export function nearlyOut(): boolean {
  const u = usage();
  const cap = capPerDay();
  return u.refused > 0 || (cap > 0 && u.voice >= cap * 0.8);
}

/** One line for the settings row. */
export function usageSummary(arabic: boolean): string {
  const u = usage();
  const cap = capPerDay();
  const parts = arabic
    ? [`${u.voice} رد بالصوت`, `${u.chars.toLocaleString('ar-EG')} حرف`, `${u.text} سؤال نصي`]
    : [`${u.voice} spoken replies`, `${u.chars.toLocaleString()} characters`, `${u.text} text turns`];
  if (cap > 0) parts.push(arabic ? `من ${cap}` : `of ${cap}`);
  if (u.refused > 0) parts.push(arabic ? `جوجل رفض ${u.refused} مرة` : `Google refused ${u.refused}`);
  return parts.join(' · ');
}
