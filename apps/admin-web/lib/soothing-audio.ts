'use client';

import type { PlayableMode } from './games';

export type SoothingTheme =
  | 'recovery'
  | 'zen_flow'
  | 'color_prism'
  | 'agility_calm';

export interface AudioPreferences {
  voiceEnabled: boolean;
  musicEnabled: boolean;
}

const AUDIO_PREFS_KEY = 'therapistrain_audio_prefs_v1';

export function readAudioPrefs(): AudioPreferences {
  if (typeof window === 'undefined') {
    return { voiceEnabled: true, musicEnabled: true };
  }
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { voiceEnabled: true, musicEnabled: true };
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    return {
      voiceEnabled: parsed.voiceEnabled !== false,
      musicEnabled: parsed.musicEnabled !== false,
    };
  } catch {
    return { voiceEnabled: true, musicEnabled: true };
  }
}

export function writeAudioPrefs(prefs: AudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

/** Pick the tailored soothing music theme for any TherapiStrain drill. */
export function getThemeForMode(mode: PlayableMode): SoothingTheme {
  if (mode === 'squeeze_blink' || mode === 'focus_20_20_20') {
    return 'recovery';
  }
  if (
    mode === 'ishihara_plate' ||
    mode === 'hue_odd_one' ||
    mode === 'spectrum_sort' ||
    mode === 'tritan_pulse' ||
    mode === 'camo_shapes'
  ) {
    return 'color_prism';
  }
  if (
    mode === 'zigzag' ||
    mode === 'depth_3d' ||
    mode === 'dichoptic_chase' ||
    mode === 'peripheral_dual' ||
    mode === 'infinity_track' ||
    mode === 'clock_sweep' ||
    mode === 'focus_pulse'
  ) {
    return 'zen_flow';
  }
  return 'agility_calm';
}

/** Calm 1-sentence voice opening cue per drill. */
export function getStartVoiceCue(mode: PlayableMode): string {
  switch (mode) {
    case 'squeeze_blink':
      return 'Relax your shoulders. Follow my voice to close, squeeze, and open your eyes.';
    case 'focus_20_20_20':
      return 'Look at something at least twenty feet away. Soften your gaze and blink naturally.';
    case 'teleportation':
      return 'Keep your head still and tap each glowing target smoothly.';
    case 'tile':
      return 'Scan the grid and tap the one arrow pointing differently.';
    case 'zigzag':
      return 'Follow the floating orb smoothly and tap when it pulses.';
    case 'depth_3d':
      return 'Track the breathing sphere and tap when it aligns with the ring.';
    case 'flash_memory':
      return 'Remember the glowing cells, then tap them back calmly.';
    case 'mot_skills':
      return 'Keep your eyes on the highlighted spheres as they glide.';
    case 'reflex_catcher':
      return 'Tap the glowing emerald stars as they fall, and let dark orbs pass.';
    case 'infinity_track':
      return 'Trace the calm figure-eight flow and tap at the center crossing.';
    case 'clock_sweep':
      return 'Follow the clock sweep around the dial smoothly.';
    case 'focus_pulse':
      return 'Keep your eyes centered and spot the peripheral pulse.';
    case 'mirror_match':
      return 'Compare left and right patterns to choose the exact mirror.';
    case 'peripheral':
      return 'Watch the center anchor and tap the glowing peripheral target.';
    case 'stroop_reflex':
      return 'Stay calm and tap the ink color, not the written word.';
    case 'dichoptic_chase':
      return 'Track both orbs and tap gently when they meet at center.';
    case 'peripheral_dual':
      return 'Balance both sides of your vision and tap when the symbols match.';
    case 'quantum_sequence':
      return 'Tap the glowing numbers in ascending order at a steady pace.';
    case 'ishihara_plate':
      return 'Relax your gaze and identify the hidden number in the color dots.';
    case 'hue_odd_one':
      return 'Scan softly and tap the single subtle hue difference.';
    case 'spectrum_sort':
      return 'Arrange the color tiles smoothly from start hue to end hue.';
    case 'tritan_pulse':
      return 'Spot the soft blue-yellow shift as it glows on the radar.';
    case 'camo_shapes':
      return 'Find the camouflaged shapes woven into the color pattern.';
    default:
      return 'Relax your shoulders, breathe slowly, and begin.';
  }
}

// ---------------------------------------------------------------------------
// Shared Web Audio API Engine (Zero external audio assets — pure soothing synthesis)
// ---------------------------------------------------------------------------

interface AmbientState {
  theme: SoothingTheme;
  masterGain: GainNode;
  oscillators: OscillatorNode[];
  lfoOsc: OscillatorNode;
  chimeInterval: number;
}

let audioCtx: AudioContext | null = null;
let ambientState: AmbientState | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

/** Call inside any user gesture (button click) to unlock Web Audio on Safari/iOS/Chrome. */
export function unlockSoothingAudio(): void {
  getAudioContext();
}

const THEME_CONFIG: Record<
  SoothingTheme,
  {
    padNotes: number[]; // Warm chord frequencies (Hz)
    arpNotes: number[]; // Pentatonic spa chime frequencies (Hz)
    arpMs: number;
    lfoHz: number;
    padGain: number;
  }
> = {
  // Ultra-calm spa drone (C-maj9 warm pad)
  recovery: {
    padNotes: [130.81, 196.0, 246.94, 293.66],
    arpNotes: [392.0, 440.0, 523.25, 587.33, 659.25],
    arpMs: 3600,
    lfoHz: 0.14,
    padGain: 0.085,
  },
  // Floating D-major pentatonic zen pad
  zen_flow: {
    padNotes: [146.83, 220.0, 293.66, 369.99],
    arpNotes: [440.0, 493.88, 587.33, 659.25, 739.99],
    arpMs: 3000,
    lfoHz: 0.18,
    padGain: 0.08,
  },
  // Ethereal F-lydian crystalline pad for Color Vision drills
  color_prism: {
    padNotes: [174.61, 220.0, 261.63, 329.63],
    arpNotes: [349.23, 392.0, 440.0, 493.88, 523.25, 659.25],
    arpMs: 2800,
    lfoHz: 0.2,
    padGain: 0.075,
  },
  // Uplifting calm pentatonic lo-fi pad for reflex & memory drills
  agility_calm: {
    padNotes: [130.81, 196.0, 261.63, 329.63],
    arpNotes: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
    arpMs: 2400,
    lfoHz: 0.22,
    padGain: 0.075,
  },
};

function scheduleSoftBell(
  ctx: AudioContext,
  destination: AudioNode,
  freq: number,
  durationSec = 1.6,
  peakGain = 0.045,
  delaySec = 0
) {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.14, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  harmonic.connect(harmGain);
  harmGain.connect(gain);
  gain.connect(destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + durationSec + 0.05);
  harmonic.stop(now + durationSec + 0.05);
}

/** Start gentle, soothing generative ambient music for the given theme. */
export function startAmbientMusic(theme: SoothingTheme): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ambientState?.theme === theme) return;
  stopAmbientMusic();

  const cfg = THEME_CONFIG[theme];
  const now = ctx.currentTime;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(cfg.padGain, now + 1.4);
  masterGain.connect(ctx.destination);

  // Warm low-pass filter keeps the pad silky and soothing
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(540, now);
  filter.Q.setValueAtTime(0.7, now);
  filter.connect(masterGain);

  // Subtle slow breathing LFO on filter cutoff
  const lfoOsc = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfoOsc.type = 'sine';
  lfoOsc.frequency.setValueAtTime(cfg.lfoHz, now);
  lfoDepth.gain.setValueAtTime(140, now);
  lfoOsc.connect(lfoDepth);
  lfoDepth.connect(filter.frequency);
  lfoOsc.start(now);

  const oscillators: OscillatorNode[] = [];
  cfg.padNotes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    // Gentle detune gives a warm chorus shimmer
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime((idx - 1.5) * 3.5, now);
    oscGain.gain.setValueAtTime(1 / (cfg.padNotes.length * 1.15), now);
    osc.connect(oscGain);
    oscGain.connect(filter);
    osc.start(now);
    oscillators.push(osc);
  });

  // Occasional soft pentatonic spa chimes drifting over the pad
  let stepIdx = 0;
  const chimeInterval = window.setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const note =
      cfg.arpNotes[
        (stepIdx + Math.floor(Math.random() * 2)) % cfg.arpNotes.length
      ];
    stepIdx += 1;
    scheduleSoftBell(audioCtx, masterGain, note, 2.2, 0.28);
  }, cfg.arpMs);

  ambientState = {
    theme,
    masterGain,
    oscillators,
    lfoOsc,
    chimeInterval,
  };
}

/** Smoothly fade out and stop any playing ambient music. */
export function stopAmbientMusic(): void {
  if (!ambientState) return;
  const state = ambientState;
  ambientState = null;

  window.clearInterval(state.chimeInterval);
  if (audioCtx) {
    const now = audioCtx.currentTime;
    try {
      state.masterGain.gain.cancelScheduledValues(now);
      state.masterGain.gain.setValueAtTime(
        Math.max(0.0001, state.masterGain.gain.value),
        now
      );
      state.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      window.setTimeout(() => {
        for (const osc of state.oscillators) {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // ignore already stopped
          }
        }
        try {
          state.lfoOsc.stop();
          state.lfoOsc.disconnect();
          state.masterGain.disconnect();
        } catch {
          // ignore
        }
      }, 520);
    } catch {
      // ignore teardown errors
    }
  }
}

// ---------------------------------------------------------------------------
// Soothing Interactive Sound Cues
// ---------------------------------------------------------------------------

const HIT_PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/** Soft ascending pentatonic kalimba chime on target hit. */
export function playHitChime(hitCount = 1): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const freq = HIT_PENTATONIC[(Math.max(0, hitCount - 1)) % HIT_PENTATONIC.length];
  scheduleSoftBell(ctx, ctx.destination, freq, 0.45, 0.075);
}

/** Gentle low wooden tap on miss (never harsh). */
export function playSoftMiss(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(210, now);
  osc.frequency.exponentialRampToValueAtTime(165, now + 0.16);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

/** Warm singing-bowl cue for closing or opening eyes. */
export function playBlinkCue(kind: 'close' | 'open'): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (kind === 'close') {
    // Gentle descending fifth (G4 -> D4)
    scheduleSoftBell(ctx, ctx.destination, 392.0, 0.9, 0.065, 0);
    scheduleSoftBell(ctx, ctx.destination, 293.66, 1.2, 0.06, 0.16);
  } else {
    // Gentle ascending fifth (D4 -> A4)
    scheduleSoftBell(ctx, ctx.destination, 293.66, 0.8, 0.06, 0);
    scheduleSoftBell(ctx, ctx.destination, 440.0, 1.2, 0.07, 0.16);
  }
}

/** Soft shimmer chime when switching eye-roll direction. */
export function playRollCue(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  scheduleSoftBell(ctx, ctx.destination, 329.63, 1.0, 0.06, 0);
  scheduleSoftBell(ctx, ctx.destination, 493.88, 1.3, 0.06, 0.14);
}

/** Serene ascending zen harp arpeggio on completing a drill or break. */
export function playSessionCompleteChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const chord = [261.63, 329.63, 392.0, 523.25];
  chord.forEach((freq, idx) => {
    scheduleSoftBell(ctx, ctx.destination, freq, 1.5, 0.065, idx * 0.11);
  });
}

// ---------------------------------------------------------------------------
// Calm Web Speech API Voice Coach
// ---------------------------------------------------------------------------

function pickCalmVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredNames = [
    'Samantha',
    'Karen',
    'Serena',
    'Moira',
    'Tessa',
    'Google US English',
    'Daniel',
  ];
  for (const name of preferredNames) {
    const found = voices.find(
      (v) => v.name.toLowerCase().includes(name.toLowerCase()) && v.lang.startsWith('en')
    );
    if (found) return found;
  }
  return voices.find((v) => v.lang.startsWith('en')) ?? voices[0] ?? null;
}

/** Speak a calm, soothing voice instruction via Web Speech Synthesis. */
export function speakCalmVoice(
  text: string,
  options: { interrupt?: boolean; rate?: number } = {}
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (options.interrupt !== false) {
      synth.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickCalmVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || 'en-US';
    utterance.rate = options.rate ?? 0.92;
    utterance.pitch = 1.0;
    utterance.volume = 0.9;
    synth.speak(utterance);
  } catch {
    // Ignore speech synthesis failures on unsupported browsers
  }
}

export function stopCalmVoice(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
