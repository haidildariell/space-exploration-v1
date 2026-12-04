// Procedural sound from the Web Audio API only — no audio files, nothing loaded.
// Short oscillator blips for scans and discoveries; everything is best-effort and
// silently does nothing until the first user gesture unlocks the context.

let context = null;

function ensureContext() {
  if (context) return context;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  } catch {
    context = null;
  }
  return context;
}

function blip(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.08) {
  const ac = ensureContext();
  if (!ac || ac.state === 'suspended') { if (ac) ac.resume(); if (!ac) return; }
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playScanPing() {
  blip(880, 1320, 0.18, 'sine', 0.06);
}

export function playDiscoveryChime() {
  blip(523, 523, 0.12, 'triangle', 0.09);
  setTimeout(() => blip(784, 784, 0.16, 'triangle', 0.09), 90);
  setTimeout(() => blip(1046, 1046, 0.24, 'triangle', 0.08), 190);
}

export function playRefuel() {
  blip(220, 660, 0.3, 'sawtooth', 0.04);
}

export function playAlarm() {
  blip(392, 392, 0.14, 'square', 0.05);
  setTimeout(() => blip(392, 392, 0.14, 'square', 0.05), 180);
}

export function playSlingshot() {
  blip(160, 1400, 0.45, 'sawtooth', 0.05);
}
