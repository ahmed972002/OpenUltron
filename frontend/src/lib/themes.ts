/**
 * The look that goes with the character he picks in Settings, Conversation, the way
 * the films give each of them their own colour: JARVIS cyan and calm, Ultron red,
 * FRIDAY amber, Plain neutral. The orb, the accents and the background all read
 * these, so the whole phone turns with the choice instead of just a label.
 */
import type { PersonaId } from './persona';

export type Theme = {
  /** the accent colour the character brings with it */
  accent: string;
  /** which of Settings' colours that is, so the colour picker still shows the truth */
  key: 'ultron' | 'neon' | 'arc' | 'crimson' | 'gold' | 'emerald' | 'violet';
  bg: string;
  /** the phone's second colour, mixed into the dock glow */
  warm: string;
  panel: string;
  text: string;
  muted: string;
};

export const THEMES: Record<PersonaId, Theme> = {
  jarvis: { accent: '#3ee6ff', key: 'arc', bg: '#01080e', warm: '#5ad6ff', panel: 'rgba(4,20,28,.42)', text: '#e4fbff', muted: '#8fb9c6' },
  ultron: { accent: '#ff2a1f', key: 'ultron', bg: '#070203', warm: '#ff9a5a', panel: 'rgba(18,4,6,.42)', text: '#ffe8e4', muted: '#c49a95' },
  friday: { accent: '#ffb020', key: 'gold', bg: '#0a0600', warm: '#ffd07a', panel: 'rgba(28,17,2,.42)', text: '#fff3df', muted: '#c9a86f' },
  plain: { accent: '#8fa9c0', key: 'neon', bg: '#05070a', warm: '#9fb3c8', panel: 'rgba(14,18,24,.42)', text: '#e9eef5', muted: '#9aa7b5' },
};

export const themeOf = (persona: PersonaId): Theme => THEMES[persona] ?? THEMES.jarvis;
