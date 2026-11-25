// Procedural 100% Web Audio API nature soundscapes & workout chimes (zero external MP3 dependencies)

export type NatureSoundPreset = 'rain' | 'forest' | 'bowls' | 'mute';

class NatureAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private currentPreset: NatureSoundPreset = 'mute';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3, brown = false): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else {
        // Soft pink-ish approximation
        lastOut = lastOut * 0.65 + white * 0.35;
        data[i] = lastOut;
      }
    }
    return buffer;
  }

  public stopAmbient(): void {
    this.activeTimers.forEach((id) => window.clearInterval(id));
    this.activeTimers = [];
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.activeNodes = [];
    this.currentPreset = 'mute';
  }

  public setPreset(preset: NatureSoundPreset): void {
    if (preset === this.currentPreset) return;
    this.stopAmbient();
    this.currentPreset = preset;
    if (preset === 'mute') return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (preset === 'rain') {
      // Gentle warm forest rain + distant brook rumble
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.createNoiseBuffer(ctx, 4, false);
      rainSrc.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1350;
      bandpass.Q.value = 0.65;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.24;

      rainSrc.connect(bandpass);
      bandpass.connect(rainGain);
      rainGain.connect(this.masterGain);
      rainSrc.start();

      // Deep distant stream bed
      const streamSrc = ctx.createBufferSource();
      streamSrc.buffer = this.createNoiseBuffer(ctx, 4, true);
      streamSrc.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 340;

      const streamGain = ctx.createGain();
      streamGain.gain.value = 0.35;

      streamSrc.connect(lowpass);
      lowpass.connect(streamGain);
      streamGain.connect(this.masterGain);
      streamSrc.start();

      this.activeNodes.push(rainSrc, bandpass, rainGain, streamSrc, lowpass, streamGain);
    } else if (preset === 'forest') {
      // Sweeping mountain breeze through pine canopy
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.createNoiseBuffer(ctx, 5, false);
      windSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 460;
      filter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12; // ~8s breeze swell

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 220;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.26;

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      windSrc.connect(filter);
      filter.connect(windGain);
      windGain.connect(this.masterGain);

      lfo.start();
      windSrc.start();
      this.activeNodes.push(windSrc, filter, lfo, lfoGain, windGain);
    } else if (preset === 'bowls') {
      // Warm harmonic 432Hz + 216Hz subtle singing bowl drone
      const freqs = [216, 432, 648];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;

        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.08 : idx === 1 ? 0.05 : 0.02;

        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start();
        this.activeNodes.push(osc, g);
      });
    }
  }

  public playBreathCue(phase: 'inhale' | 'hold' | 'exhale'): void {
    if (this.currentPreset === 'mute') return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    if (phase === 'inhale') {
      osc.frequency.setValueAtTime(324, now);
      osc.frequency.exponentialRampToValueAtTime(432, now + 0.55);
    } else if (phase === 'hold') {
      osc.frequency.setValueAtTime(528, now);
    } else {
      osc.frequency.setValueAtTime(432, now);
      osc.frequency.exponentialRampToValueAtTime(288, now + 0.7);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  public playWorkoutCue(kind: 'start' | 'rest' | 'finish'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const notes =
      kind === 'start'
        ? [523.25, 659.25]
        : kind === 'rest'
          ? [440, 392]
          : [523.25, 659.25, 783.99];

    notes.forEach((freq, i) => {
      const startAt = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.22, startAt + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(startAt);
      osc.stop(startAt + 0.38);
    });
  }
}

export const natureAudio = new NatureAudioEngine();
