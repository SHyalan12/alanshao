import { useSyncExternalStore } from "react";

// Shared sound effects for the football mini games.
// Everything is synthesized with the Web Audio API, so there are no audio files to download.

export type SoundName = "kick" | "bounce" | "goal" | "save" | "whistle" | "gameOver" | "best";

const STORAGE_KEY = "games-muted";

let muted: boolean | null = null;
const listeners = new Set<() => void>();

function readMuted(): boolean {
  if (muted === null) {
    try {
      muted = localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      muted = false;
    }
  }
  return muted;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Private mode or blocked storage: the choice just lasts for this visit
  }
  listeners.forEach((listener) => listener());
}

export function useMuted(): boolean {
  return useSyncExternalStore(subscribe, readMuted, () => false);
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = 0.3; // Keep everything quiet: these are accents, not a soundtrack
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  return ctx;
}

// Browsers only allow audio to start from a tap or click, so call this from the Play button
export function unlockSound() {
  getContext();
}

type Tone = {
  type: OscillatorType;
  from: number;
  to?: number;
  at?: number;
  duration: number;
  gain: number;
};

function tone(c: AudioContext, out: AudioNode, { type, from, to, at = 0, duration, gain }: Tone) {
  const start = c.currentTime + at;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, start + duration);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(gain, start + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(env).connect(out);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

// A short burst of filtered noise: the "leather" part of a kick
function thud(c: AudioContext, out: AudioNode, gain: number, cutoff: number) {
  const length = Math.floor(c.sampleRate * 0.05);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const env = c.createGain();
  env.gain.value = gain;
  source.connect(filter).connect(env).connect(out);
  source.start();
}

export function playSound(name: SoundName) {
  if (readMuted()) return;
  const c = getContext();
  if (!c || !master) return;
  const out = master;

  switch (name) {
    case "kick":
      tone(c, out, { type: "sine", from: 190, to: 70, duration: 0.11, gain: 0.9 });
      thud(c, out, 0.5, 1400);
      break;
    case "bounce":
      tone(c, out, { type: "sine", from: 130, to: 60, duration: 0.08, gain: 0.45 });
      break;
    case "goal":
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
        tone(c, out, { type: "triangle", from: freq, at: i * 0.09, duration: 0.22, gain: 0.5 })
      );
      break;
    case "save":
      tone(c, out, { type: "triangle", from: 240, to: 110, duration: 0.2, gain: 0.6 });
      thud(c, out, 0.6, 900);
      break;
    case "whistle":
      tone(c, out, { type: "sine", from: 2050, to: 2150, duration: 0.22, gain: 0.22 });
      tone(c, out, { type: "sine", from: 2320, to: 2400, duration: 0.22, gain: 0.14 });
      break;
    case "gameOver":
      tone(c, out, { type: "triangle", from: 392, duration: 0.18, gain: 0.45 });
      tone(c, out, { type: "triangle", from: 261.63, at: 0.16, duration: 0.3, gain: 0.45 });
      break;
    case "best":
      [783.99, 987.77, 1318.5].forEach((freq, i) =>
        tone(c, out, { type: "sine", from: freq, at: i * 0.08, duration: 0.25, gain: 0.4 })
      );
      break;
  }
}
