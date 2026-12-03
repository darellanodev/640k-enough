import { SOUND } from './config.js';

// Sound effects generated with the Web Audio API. No audio files.
export class Sound {
  constructor(muted = false) {
    this.muted = muted;
    this.context = null;
    this.output = null;
    this.voices = 0;
    this.lastPlayed = {};
  }

  // Browsers only allow audio after a player action, so call this from one.
  unlock() {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return; // The game works without sound.

    if (!this.context) {
      this.context = new AudioContext();
      this.output = this.context.createGain();
      this.output.gain.value = SOUND.volume;

      // A low-pass filter takes away the harsh part of square waves.
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2500;
      this.output.connect(filter).connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  play(name) {
    if (this.muted || this.context?.state !== 'running') return;

    const effect = SOUND.effects[name];
    const now = this.context.currentTime;
    // With many pulses, extra sounds are skipped instead of piling up.
    if (now - (this.lastPlayed[name] ?? -1) < effect.minGap) return;
    if (!effect.priority && this.voices + effect.notes.length > SOUND.maxVoices) return;
    this.lastPlayed[name] = now;

    for (const [frequency, start, length] of effect.notes) {
      this.playNote(effect, frequency, now + start, length);
    }
  }

  playNote(effect, frequency, start, length) {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = effect.wave;
    oscillator.frequency.value = frequency;

    // Quick fade in and out, to avoid clicks.
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(effect.gain, start + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + length);

    oscillator.connect(envelope).connect(this.output);
    this.voices++;
    oscillator.onended = () => {
      this.voices--;
      envelope.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + length);
  }
}
