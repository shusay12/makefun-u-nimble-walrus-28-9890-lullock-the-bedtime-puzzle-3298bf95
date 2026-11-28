// Sound only, synthesised with WebAudio: a low hum that quiets as the night
// deepens, a soft chime when a petal rests, and a breath tone that follows the
// closing breathing cue. No audio files, no network. The context is created on
// the player's first gesture (the browser will not let it start before that),
// and every gain is gentle: nothing here is loud, and nothing jumps.

import { BREATH, RESTINGS, SOUND } from './config.js';

export function createSound() {
  let context = null;
  let master = null;
  let humGain = null;
  let breathGain = null;
  let started = false;

  /** Create the context and start the hum. Call from a user gesture. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      master.gain.linearRampToValueAtTime(0.9, context.currentTime + 2);

      // The hum: two low sines a fifth apart, through a low-pass filter, so it
      // feels like a room at night rather than a note.
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      humGain = context.createGain();
      humGain.gain.value = SOUND.humStartGain;
      humGain.connect(filter);
      filter.connect(master);
      for (const hz of [SOUND.humBaseHz, SOUND.humFifthHz]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = hz;
        osc.connect(humGain);
        osc.start();
      }
      // A slow swell, one cycle a minute, so the hum breathes almost unnoticed.
      const lfo = context.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 1 / 60;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.006;
      lfo.connect(lfoGain);
      lfoGain.connect(humGain.gain);
      lfo.start();

      // The breath tone: silent until the breathing cue, then it follows the breath.
      breathGain = context.createGain();
      breathGain.gain.value = 0;
      const breathOsc = context.createOscillator();
      breathOsc.type = 'sine';
      breathOsc.frequency.value = SOUND.breathHz;
      breathOsc.connect(breathGain);
      breathOsc.connect(master);
      breathOsc.start();

      started = true;
    } catch {
      // No audio is fine: the game is fully playable silent.
      context = null;
    }
  }

  /** The hum quiets, smoothly, as restings are settled. `settled` is 0..RESTINGS. */
  function setSettled(settled) {
    if (!context || !humGain) return;
    const target = SOUND.humStartGain + (SOUND.humEndGain - SOUND.humStartGain) * (settled / RESTINGS);
    humGain.gain.setTargetAtTime(target, context.currentTime, 1.5);
  }

  /** A soft two-note chime when a petal rests. */
  function chime() {
    if (!context || !master) return;
    const now = context.currentTime;
    for (const hz of SOUND.chimeHz) {
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = hz;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(SOUND.chimeGain, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 3.2);
    }
  }

  /**
   * Follow the breathing cue: `progress` is 0..1 through one breath (in, then out).
   * The tone swells gently as the player breathes in and fades as they breathe out.
   */
  function setBreath(progress, active) {
    if (!context || !breathGain) return;
    if (!active) {
      breathGain.gain.setTargetAtTime(0, context.currentTime, 0.5);
      return;
    }
    const inPhase = progress < BREATH.inSeconds / (BREATH.inSeconds + BREATH.outSeconds);
    const through = inPhase
      ? progress / (BREATH.inSeconds / (BREATH.inSeconds + BREATH.outSeconds))
      : 1 - (progress - BREATH.inSeconds / (BREATH.inSeconds + BREATH.outSeconds)) / (BREATH.outSeconds / (BREATH.inSeconds + BREATH.outSeconds));
    breathGain.gain.setTargetAtTime(SOUND.breathGain * through, context.currentTime, 0.4);
  }

  return { ensure, setSettled, chime, setBreath };
}
