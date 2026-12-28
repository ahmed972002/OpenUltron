/**
 * It speaks first: the short hello it says when the phone's screen opens.
 *
 * A real JARVIS starts the conversation, and this is the honest version of that
 * on a phone: no calendar, mail or news is read here (the app has no permission
 * for any of it), so the hello is built only from the clock and his own settings.
 * It never claims anything it cannot know.
 */
export const BRIEF_GAP_MS = 4 * 60 * 60 * 1000; // at most once every four hours
export const BRIEF_KEY = 'ultron.briefedAt';

export function briefing(name: string, callMe: string, arabic: boolean, at: Date = new Date()): string {
  const h = at.getHours();
  const locale = arabic ? 'ar-EG' : 'en-GB';
  const time = at.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  const weekday = at.toLocaleDateString(locale, { weekday: 'long' });
  const day = at.toLocaleDateString(locale, { day: 'numeric' });
  const month = at.toLocaleDateString(locale, { month: 'long' });
  const who = callMe.trim();
  if (arabic) {
    const hi = h < 12 ? 'صباح الخير' : 'مساء الخير';
    return `${hi}${who ? ` يا ${who}` : ''}. الساعة ${time}، النهاردة ${weekday} ${day} ${month}. ${name} معاك، قولي محتاج إيه.`;
  }
  const hi = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return `${hi}${who ? `, ${who}` : ''}. It's ${time} on ${weekday}, the ${day} of ${month}. ${name} here, ready when you are.`;
}
