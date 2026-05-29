/**
 * Subtle game sound effects powered by the Web Audio API.
 * Synthesized dynamically to avoid external assets and latency.
 */

let audioCtx: AudioContext | null = null;
let isSoundEnabled = true;
let isVictoryEnabled = true;

// Retrieve sound setting from localStorage on load
if (typeof window !== "undefined") {
  try {
    const stored = window.localStorage.getItem("tug_of_war_sound_enabled");
    if (stored !== null) {
      isSoundEnabled = stored === "true";
    }
    const storedVictory = window.localStorage.getItem("tug_of_war_victory_enabled");
    if (storedVictory !== null) {
      isVictoryEnabled = storedVictory === "true";
    }
  } catch (err) {
    console.warn("Could not read sound configuration from localStorage", err);
  }
}

/**
 * Initializes or returns the cached AudioContext.
 * Needs to run on user gesture (click, touch) to be allowed by browsers.
 */
function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  
  // Resume if suspended (common browser policy check)
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch((err) => console.warn("Failed to resume AudioContext:", err));
  }
  
  return audioCtx;
}

/**
 * Update the global sound enabled state
 */
export function setSoundEnabled(enabled: boolean) {
  isSoundEnabled = enabled;
  try {
    window.localStorage.setItem("tug_of_war_sound_enabled", String(enabled));
  } catch (err) {
    console.warn("Could not write sound configuration to localStorage", err);
  }
}

/**
 * Get whether sound is currently enabled
 */
export function getSoundEnabled(): boolean {
  return isSoundEnabled;
}

/**
 * Update the global victory sound enabled state
 */
export function setVictoryEnabled(enabled: boolean) {
  isVictoryEnabled = enabled;
  try {
    window.localStorage.setItem("tug_of_war_victory_enabled", String(enabled));
  } catch (err) {
    console.warn("Could not write victory sound configuration to localStorage", err);
  }
}

/**
 * Get whether victory sound is currently enabled
 */
export function getVictoryEnabled(): boolean {
  return isVictoryEnabled;
}

/**
 * Play a high-quality, subtle button press tap sound
 */
export function playButtonSound() {
  if (!isSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  // Quick frequency sweep Down (similar to electronic touch / click sound)
  osc.frequency.setValueAtTime(800, now);
  osc.frequency.exponentialRampToValueAtTime(300, now + 0.05);

  // Short click volume decay
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.06);
}

/**
 * Play an ascending, pleasing double chime when a user answers correctly
 */
export function playCorrectSound() {
  if (!isSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // First chime: C5 (523.25 Hz)
  const playChime = (freq: number, startTime: number, duration: number, volume: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle"; // Soft, round, bell-like quality
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  };

  // Tone 1: C5 at 0ms delay
  playChime(523.25, now, 0.25, 0.07);
  // Tone 2: E5 (659.25 Hz) at 100ms delay, harmonizing beautifully
  playChime(659.25, now + 0.10, 0.35, 0.07);
}

/**
 * Play a beautiful, energetic, cascading arpeggiation for victory celebration
 */
export function playVictorySound() {
  if (!isSoundEnabled || !isVictoryEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  
  // Ascending notes of a joyful G major or C major pentatonic scale
  // Notes: C5 (523.25), E5 (659.25), G5 (783.99), C6 (1046.50), E6 (1318.51)
  const codeNotes = [523.25, 659.25, 783.99, 1046.50, 1318.51];

  codeNotes.forEach((freq, idx) => {
    const noteTime = now + idx * 0.09; // fast timing
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator(); // double osc for richness
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, noteTime);

    subOsc.type = "triangle";
    subOsc.frequency.setValueAtTime(freq / 2, noteTime); // sub octave warmth

    gain.gain.setValueAtTime(0.001, noteTime);
    gain.gain.linearRampToValueAtTime(0.06, noteTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.45);

    osc.connect(gain);
    subOsc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(noteTime);
    subOsc.start(noteTime);
    
    osc.stop(noteTime + 0.5);
    subOsc.stop(noteTime + 0.5);
  });
}
