/**
 * Google's voice for the phone's replies: Gemini 3.8 Flash TTS, which speaks
 * Egyptian Arabic properly instead of the phone's own Arabic voice. It runs on the
 * free tier of the same Google key he enters in Settings, AI and keys, so it costs
 * nothing and needs nothing new. When there is no key, when the day's free quota is
 * spent, or when Google cannot be reached, the sentence goes to the phone's own
 * voice instead: it never goes silent.
 */
import { pcKeys } from './brain';
import { bump, countChars } from './quota';
import { onPhone, speakNative } from './phone';
import type { PersonaId } from './persona';
import type { VoicePreset } from './voices';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
/** v1beta only: speech generation is not in v1. */
const MODEL = 'gemini-3.8-flash-tts';
/** The day Google stopped answering, so the rest of that day goes to the phone voice. */
const OFF = 'ultron.tts.gemini.off';
/** Longer than this and the phone's voice reads it. */
const LONGEST = 2000;

/** Each character gets the prebuilt Gemini voice that fits it. */
const BY_PERSONA: Record<PersonaId, string> = {
  jarvis: 'Charon', // informative, even
  ultron: 'Algenib', // gravelly
  friday: 'Kore', // firm
  plain: 'Schedar', // even
};

/** The voice character in Settings, Voice wins when he picked one; 'device' leaves it to the character. */
const BY_PRESET: Record<VoicePreset, string> = { ultron: 'Algenib', jarvis: 'Charon', friday: 'Kore', device: '' };

const voiceFor = (preset: VoicePreset, persona: PersonaId): string => BY_PRESET[preset] || BY_PERSONA[persona] || 'Charon';

let playing: HTMLAudioElement | null = null;
let url: string | null = null;

const resting = (): boolean => localStorage.getItem(OFF) === new Date().toDateString();
const rest = (): void => localStorage.setItem(OFF, new Date().toDateString());

function clean(): void {
  playing?.pause();
  playing = null;
  if (url) URL.revokeObjectURL(url);
  url = null;
}

/** Cut the Gemini voice off, the same way the phone's own voice is stopped. */
export function stopSpoken(): void {
  clean();
}

function b64(bytes: string): Uint8Array {
  const bin = atob(bytes);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** How people write a laugh, in Arabic, English and as an emoji. */
const LAUGH = /(ه{2,}|ها{2,}|he{2,}|ha(?:ha)+|lol|lmao|😂|🤣)/i;
const LAUGHS = /(ه{2,}|ها{2,}|he{2,}|ha(?:ha)+|lol|lmao|😂|🤣)/gi;

/**
 * Gemini 3.8 reads the text as written, so "هههه" can come out spelled letter by
 * letter. It does know the <laugh> tag, so a laughing reply starts with that instead.
 */
function withLaugh(text: string): string {
  if (!LAUGH.test(text)) return text;
  const rest = text.replace(LAUGHS, ' ').replace(/\s+/g, ' ').trim();
  return `<laugh> ${rest}`;
}

/** The audio for one sentence, as Google returns it (WAV for a single unary request). */
async function googleSpeech(text: string, lang: string, voice: string, key: string): Promise<Blob> {
  const r = await fetch(`${BASE}/models/${MODEL}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: withLaugh(text) }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          // ar-EG is the voice's own language: it reads Egyptian Arabic, not MSA.
          languageCode: lang,
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
        },
      },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw Object.assign(new Error(`Google ${r.status}`), { status: r.status });
  const data = (await r.json()) as {
    candidates?: {
      content?: {
        parts?: { inlineData?: { data?: string; mimeType?: string }; inline_data?: { data?: string; mime_type?: string } }[];
      };
    }[];
  };
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const part = parts.find((p) => p?.inlineData?.data ?? p?.inline_data?.data);
  const bytes = part?.inlineData?.data ?? part?.inline_data?.data;
  if (!bytes) throw new Error('no audio');
  const mime = part?.inlineData?.mimeType ?? part?.inline_data?.mime_type ?? 'audio/wav';
  const pcm = b64(bytes);
  // A plain ArrayBuffer, not the view: Blob takes bytes, and the view's buffer type is looser than that.
  const buf = new ArrayBuffer(pcm.length);
  new Uint8Array(buf).set(pcm);
  return new Blob([buf], { type: mime });
}

function play(blob: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    clean();
    url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    playing = audio;
    const done = (): void => {
      clean();
      resolve();
    };
    const bad = (): void => {
      clean();
      reject(new Error('audio'));
    };
    audio.onended = done;
    audio.onerror = bad;
    void audio.play().catch(bad);
  });
}

export type SpeakOptions = { lang: string; male: boolean; rate: number; pitch: number; persona: PersonaId; voice: VoicePreset };

/**
 * Say one reply out loud: Google's voice when it can, the phone's own when it cannot.
 * A missing key or a spent quota is not a reason for him to hear nothing.
 */
export async function speakReply(text: string, s: SpeakOptions): Promise<void> {
  const said = text.trim();
  const key = onPhone() && said && said.length <= LONGEST ? (pcKeys().google ?? '').trim() : '';
  if (key && !resting()) {
    try {
      await play(await googleSpeech(said, s.lang, voiceFor(s.voice, s.persona), key));
      // The free-tier tally in Settings, Free usage: what this phone sent today.
      bump('voice');
      countChars(said.length);
      return;
    } catch (e) {
      const status = (e as { status?: number }).status;
      // Google refusing is the real sign the free allowance is spent: Settings says so.
      if (status === 403 || status === 429) bump('refused');
      // A quota or a key Google refuses will not fix itself in the next sentence.
      if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) rest();
    }
  }
  await speakNative(said, s.lang, s.male, s.rate, s.pitch);
}
