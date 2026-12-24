import { SOUND } from '../modes/classic/config.js';
import type { SoundEffect, SoundName } from '../modes/classic/config.js';

// Safari used a prefixed name for a long time.
type WindowWithAudio = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

// Sound effects generated with the Web Audio API. No audio files.
export class Sound {
  muted: boolean;
  context: AudioContext | null = null;
  output: GainNode | null = null;
  voices = 0;
  lastPlayed: Partial<Record<SoundName, number>> = {};
  lastVoice = -1;

  constructor(muted = false) {
    this.muted = muted;
  }

  // Browsers only allow audio after a player action, so call this from one.
  unlock(): void {
    const audioWindow = window as WindowWithAudio;
    const AudioContextClass = audioWindow.AudioContext ?? audioWindow.webkitAudioContext;
    if (!AudioContextClass) return; // The game works without sound.

    if (!this.context) {
      const context = new AudioContextClass();
      const output = context.createGain();
      output.gain.value = SOUND.volume;

      // A low-pass filter takes away the harsh part of square waves.
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2500;
      output.connect(filter).connect(context.destination);
      this.context = context;
      this.output = output;
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  play(name: SoundName): void {
    const context = this.context;
    if (this.muted || !context || context.state !== 'running') return;

    const effect: SoundEffect = SOUND.effects[name];
    const now = context.currentTime;
    // With many pulses, extra sounds are skipped instead of piling up.
    if (now - (this.lastPlayed[name] ?? -1) < effect.minGap) return;
    if (!effect.priority && this.voices + effect.notes.length > SOUND.maxVoices) return;
    this.lastPlayed[name] = now;

    for (const [frequency, start, length] of effect.notes) {
      this.playNote(effect, frequency, now + start, length);
    }
  }

  // Short low blip for each typed intro character.
  playVoice(): void {
    const context = this.context;
    if (this.muted || !context || context.state !== 'running') return;

    const voice = SOUND.voice;
    const now = context.currentTime;
    if (now - this.lastVoice < voice.minGap) return;
    if (this.voices >= SOUND.maxVoices) return;
    this.lastVoice = now;

    const frequency = voice.minFrequency + Math.random() * (voice.maxFrequency - voice.minFrequency);
    const duration = voice.minDuration + Math.random() * (voice.maxDuration - voice.minDuration);
    this.playNote(voice, frequency, now, duration);
  }

  playNote(effect: Pick<SoundEffect, 'wave' | 'gain'>, frequency: number, start: number, length: number): void {
    if (!this.context || !this.output) return;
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
