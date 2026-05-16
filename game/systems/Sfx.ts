import { loadAudioSettings } from "@/game/systems/AudioSettings";

let audioContext: AudioContext | null = null;

function getAudioContext() {
  if (typeof window === "undefined" || !loadAudioSettings().seEnabled) {
    return null;
  }

  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioContextConstructor) {
    return null;
  }

  audioContext ??= new AudioContextConstructor();
  void audioContext.resume().catch(() => undefined);
  return audioContext;
}

function playTone({
  duration,
  endFrequency,
  frequency,
  type = "sine",
  volume
}: {
  duration: number;
  endFrequency?: number;
  frequency: number;
  type?: OscillatorType;
  volume: number;
}) {
  const context = getAudioContext();
  if (!context) {
    return;
  }

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.03);
}

export function preloadSfx() {
  // Keep this hook for future mp3/wav SE preloading.
}

export function unlockSfx() {
  getAudioContext();
}

export function playButtonSfx() {
  playTone({ duration: 0.11, endFrequency: 620, frequency: 360, type: "triangle", volume: 0.07 });
  playTone({ duration: 0.16, endFrequency: 980, frequency: 640, type: "sine", volume: 0.045 });
}
