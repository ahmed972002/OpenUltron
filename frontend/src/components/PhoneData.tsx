import { useEffect, useState } from 'react';
import { readMemory, writeMemory } from '../lib/skills';
import { cancelReminder, listReminders, openReminderSettings, reminderState, askReminders, whenSaid, type Reminder, type ReminderState } from '../lib/reminders';
import { capPerDay, setCapPerDay, usage, usageSummary, nearlyOut } from '../lib/quota';
import { calendarState, askCalendar } from '../lib/calendar';

/**
 * The three settings pages that are about his own data: what it remembers, the
 * reminders it holds, what it has used of the free AI, and what leaves the phone.
 * Each one shows the truth it can see, and lets him change or delete it.
 */

type Common = { arabic: boolean; t: (x: string) => string };

const CSS = `
.pd-input{width:100%;padding:12px 14px;border:1px solid var(--edge);border-radius:14px;background:#120606;color:var(--text);font:400 16px/1.35 "Geist Variable",sans-serif}
.pd-fact{display:flex;align-items:center;gap:10px;padding:10px 12px}
.pd-fact input{flex:1;min-width:0}
.pd-x{flex:none;padding:8px 12px;border:1px solid var(--edge);border-radius:12px;background:none;color:var(--muted);font-size:14px}
.pd-x:active{background:rgba(255,255,255,.07)}
.pd-add{display:flex;gap:10px;align-items:center}
.pd-add button{flex:none}
.pd-big{font:500 30px/1.1 "Geist Variable",sans-serif;color:var(--text)}
.pd-sub{font-size:14px;color:var(--muted)}
.pd-num{display:flex;align-items:baseline;gap:8px}
.pd-ask{display:flex;flex-wrap:wrap;gap:10px}
`;

/** What it keeps about him, on this phone, and how to fix anything wrong in it. */
export function MemoryPage({ arabic, t }: Common) {
  const [items, setItems] = useState<string[]>(() => readMemory());
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');

  const commit = (next: string[]): void => {
    writeMemory(next);
    setItems(readMemory());
  };
  const add = (): void => {
    const fact = draft.trim();
    if (!fact) return;
    if (/\b(passwords?|pin|otp|cvv|card number)\b/i.test(fact)) {
      setNote(t('It doesn’t keep passwords, codes or card numbers.'));
      return;
    }
    commit([...items.filter((x) => x.toLowerCase() !== fact.toLowerCase()), fact]);
    setDraft('');
    setNote('');
  };

  return (
    <>
      <style>{CSS}</style>
      <p className="jv-hint">
        {t('What it remembers about you stays on this phone and goes with each question, so it knows you without being told again. Correct or delete anything here.')}
      </p>
      {items.length ? (
        <div className="ps-card">
          {items.map((fact, i) => (
            <div className="pd-fact" key={`${i}-${fact}`}>
              <input
                className="pd-input"
                value={fact}
                aria-label={t('What it remembers')}
                onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))}
                onBlur={(e) => commit(items.map((x, j) => (j === i ? e.target.value.trim() : x)).filter(Boolean))}
              />
              <button className="pd-x" aria-label={t('Delete')} onClick={() => commit(items.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="jv-hint">{t('Nothing yet. Tell it “remember that …”, or add it here.')}</p>
      )}
      <div className="pd-add">
        <input
          className="pd-input"
          value={draft}
          placeholder={t('Something to remember')}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button className="jv-reset" disabled={!draft.trim()} onClick={add}>{t('Add')}</button>
      </div>
      {note && <p className="jv-hint" role="alert">{note}</p>}
      {items.length > 0 && (
        <button className="jv-reset" onClick={() => commit([])}>{t('Delete everything it remembers')}</button>
      )}
    </>
  );
}

/** The reminders it holds for him, and the two Android switches that decide whether they ring. */
export function RemindersPage({ arabic, t }: Common) {
  const [state, setState] = useState<ReminderState | null>(null);
  const [list, setList] = useState<Reminder[]>([]);
  const [cal, setCal] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const refresh = (): void => {
    void reminderState().then(setState);
    void listReminders().then((r) => setList([...r].sort((a, b) => a.at - b.at)));
    void calendarState().then(setCal);
    setNow(Date.now());
  };
  useEffect(refresh, []);

  return (
    <>
      <style>{CSS}</style>
      <p className="jv-hint">
        {t('A reminder rings as a notification at the minute you asked for, even when the app is closed. Android may hold it back if the battery saver is strict: allow Ultron in the battery settings below.')}
      </p>
      <div className="ps-card">
        <div className="ps-row">
          <span>
            <b>{t('Notifications allowed')}</b>
            <small>{state?.granted ? t('Yes, reminders can ring') : t('Not yet: Android needs your yes')}</small>
          </span>
          {state && !state.granted && <button className="jv-reset" onClick={() => void askReminders().then(refresh)}>{t('Allow')}</button>}
        </div>
        <div className="ps-row">
          <span>
            <b>{t('On the exact minute')}</b>
            <small>
              {state?.exact
                ? t('Yes: Android rings it exactly')
                : t('Not exactly: Android may be a few minutes late')}
            </small>
          </span>
          {state && !state.exact && <button className="jv-reset" onClick={() => void openReminderSettings('battery')}>{t('Battery settings')}</button>}
        </div>
        <div className="ps-row">
          <span>
            <b>{t('Your calendar')}</b>
            <small>{cal ? t('Read allowed: it can see what is coming up') : t('Not allowed: it cannot see your events')}</small>
          </span>
          {cal === false && <button className="jv-reset" onClick={() => void askCalendar().then(() => calendarState().then(setCal))}>{t('Allow')}</button>}
        </div>
      </div>

      <h3>{t('Waiting for you')}</h3>
      {list.length ? (
        <div className="ps-card">
          {list.map((r) => (
            <div className="ps-row" key={r.id}>
              <span>
                <b>{r.title}</b>
                <small>{whenSaid(r.at, now, arabic)}{r.text && r.text !== r.title ? ` · ${r.text}` : ''}</small>
              </span>
              <button className="pd-x" onClick={() => void cancelReminder(r.id).then(refresh)}>{t('Cancel')}</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="jv-hint">{t('None. Say “remind me in 20 minutes to …”, or “remind me 30 minutes before …” for an event in your calendar.')}</p>
      )}
    </>
  );
}

/** What the free Google allowance has cost today, counted on this phone. */
export function UsagePage({ arabic, t }: Common) {
  const [u, setU] = useState(() => usage());
  const [cap, setCap] = useState(() => capPerDay());
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setU(usage()), 5000);
    return () => clearInterval(timer);
  }, []);
  const warn = nearlyOut();
  return (
    <>
      <style>{CSS}</style>
      <p className="jv-hint">
        {t('Google does not tell an app how much of its free allowance is left, so this counts what this phone sent today. When Google refuses, the replies are spoken by the phone’s own voice until tomorrow.')}
      </p>
      <div className="ps-card">
        <div className="ps-text">
          <div className="pd-num"><span className="pd-big">{u.voice}</span><span className="pd-sub">{t('spoken replies')}</span></div>
          <div className="pd-sub">{u.chars.toLocaleString(arabic ? 'ar-EG' : 'en-GB')} {t('characters')} · {u.text} {t('text turns')}</div>
        </div>
        <div className="ps-text">
          <b>{t('Google refusals today')}</b>
          <p>{u.refused ? `${u.refused}${u.lastRefused ? ` · ${u.lastRefused}` : ''}` : t('None: the free allowance answered every time')}</p>
        </div>
      </div>
      {warn && <p className="jv-hint" role="alert">{t('Close to the limit: after that the phone voice speaks, and it switches back by itself tomorrow.')}</p>}
      <label>
        {t('Your daily budget, in spoken replies')}
        <input
          className="pd-input"
          type="number"
          min={0}
          step={10}
          value={cap}
          onChange={(e) => {
            setCap(Number(e.target.value));
            setSaved(false);
          }}
        />
        <small>{t('Only a warning for you: 0 means no budget, just counting.')}</small>
      </label>
      <button
        className="jv-reset jv-go"
        onClick={() => {
          setCapPerDay(cap);
          setSaved(true);
        }}
      >
        {saved ? t('Saved') : t('Save')}
      </button>
      <p className="jv-hint">{usageSummary(arabic)}</p>
    </>
  );
}

/** What leaves the phone, and to whom. One page, plainly. */
export function PrivacyPage({ arabic, t }: Common) {
  const rows: [string, string][] = arabic
    ? [
        ['الردود', 'كلامك بيروح لشركة الذكاء اللي اخترتها بمفتاحك (جوجل أو إنفيديا أو OpenRouter أو غيرهم) عشان تجهز الرد.'],
        ['الصوت', 'لو حطيت مفتاح جوجل، نص الرد بيروح لجوجل عشان تقراه بصوت مصري. من غير مفتاح، الموبايل هو اللي بيقرا، ومفيش حاجة بتطلع.'],
        ['السمع', 'المايك بيسجّل، والتعرف على الكلام بيحصل على الموبايل أو على خدمة جوجل حسب اللي متسطب على تليفونك.'],
        ['الكالندر', 'قراءة بس، وبإذنك. المواعيد بتتبعت للذكاء كجزء من سياق سؤالك، وما بتتبعتش لحد تاني.'],
        ['الذاكرة', 'اللي بتقوله ليّ بيتخزن على الموبايل بس، وبيتبعت للذكاء مع سؤالك عشان يفتكره.'],
        ['بايلوت', 'لما تشغله، الكلام اللي على الشاشة بيتبعت للذكاء عشان يعرف يدوس فين. بيقف أول ما تقوله.'],
        ['البحث', 'لو سألت عن حاجة على النت، الاستعلام بيروح لمحرك البحث.'],
        ['التحديثات', 'مقفولة في النسخة دي، فالتطبيق مش بيسأل جيت هاب عن تحديث.'],
        ['اللي بيفضل على الموبايل', 'المفاتيح، الذاكرة، التذكيرات، والإعدادات. مفيش نسخ احتياطي سحابي.'],
      ]
    : [
        ['Replies', 'Your words go to the AI you chose, with your own key (Google, NVIDIA, OpenRouter or another), to write the answer.'],
        ['Voice', 'With a Google key, the reply text goes to Google so it can speak it. Without one, the phone speaks it and nothing leaves.'],
        ['Listening', 'The microphone records, and speech-to-text runs on the phone or on Google’s service, depending on what your phone has.'],
        ['Calendar', 'Read only, with your permission. Events go to the AI as part of your question, and nowhere else.'],
        ['Memory', 'What you tell it to remember is kept on this phone and sent to the AI with your question so it can use it.'],
        ['Pilot', 'When it is on, the words on the screen go to the AI so it can find what to tap. It stops the moment you say so.'],
        ['Search', 'When you ask about something on the web, the query goes to the search engine.'],
        ['Updates', 'Off in this build: the app does not ask GitHub for a new version.'],
        ['What stays on the phone', 'Your keys, memory, reminders and settings. Nothing is backed up to a cloud.'],
      ];
  return (
    <>
      <style>{CSS}</style>
      <p className="jv-hint">{t('Every way something leaves this phone, in plain words. Nothing else is sent.')}</p>
      <div className="ps-card">
        {rows.map(([name, text]) => (
          <div className="ps-text" key={name}>
            <b>{name}</b>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </>
  );
}
