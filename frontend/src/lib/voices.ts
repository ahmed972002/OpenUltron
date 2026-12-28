/**
 * The voices in Settings, Voice. Android's own text-to-speech has no film voices:
 * a character is made of the voice the phone has, its pitch and its speed, so each
 * preset is a starting point he can then nudge with the pitch and speed sliders.
 */
export type VoicePreset = 'ultron' | 'jarvis' | 'friday' | 'device';

export const VOICES: Record<VoicePreset, { label: string; about: string; pitch: number; rate: number; male: boolean }> = {
  // 0 pitch: whatever the phone picks for a male or female voice, unchanged.
  ultron: { label: 'Ultron', about: 'Deep and slow, with a metal edge', pitch: 0.7, rate: 0.9, male: true },
  jarvis: { label: 'JARVIS', about: 'Calm and precise, like a butler', pitch: 0.95, rate: 1, male: true },
  friday: { label: 'FRIDAY', about: 'Bright and quick', pitch: 1.15, rate: 1.05, male: false },
  device: { label: 'Phone voice', about: 'The phone’s own voice, as it comes', pitch: 0, rate: 1, male: true },
};

export const VOICE_LIST: [VoicePreset, string][] = (Object.keys(VOICES) as VoicePreset[]).map((k) => [k, VOICES[k].label]);
