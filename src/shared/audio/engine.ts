export type PedalLevel = 'off' | 'half' | 'full';

interface Voice {
  midi: number;
  src: AudioBufferSourceNode | null;
  release: GainNode | null;
  down: boolean;
  held: boolean;
  dead: boolean;
  pendingOff?: boolean;
}

/** Время затухания после отпускания клавиши, секунды. */
const RELEASE_TIME = { off: 0.1, half: 0.7 } as const;
const MAX_VOICES = 64;
/** Записи рояля: одна на каждые три полутона, остальные ноты получаются сдвигом высоты. */
const SAMPLE_NAMES = 'A0 C1 Ds1 Fs1 A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6 Ds6 Fs6 A6 C7 Ds7 Fs7 A7 C8'.split(' ');

/** Звук рояля: сэмплы Salamander Grand Piano через Web Audio. */
class PianoEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voices: Voice[] = [];
  private buffers = new Map<number, AudioBuffer>();
  private loading: Promise<unknown> | null = null;
  private volume = 0.8;
  pedal: PedalLevel = 'off';

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor({ latencyHint: 'interactive' });
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(compressor).connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      void this.load();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private load(): Promise<unknown> {
    if (this.loading) return this.loading;
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve();
    this.loading = Promise.all(
      SAMPLE_NAMES.map((name, index) =>
        fetch(`./samples/${name}.mp3`)
          .then((res) => res.arrayBuffer())
          .then((data) => ctx.decodeAudioData(data))
          .then((buffer) => {
            this.buffers.set(21 + index * 3, buffer);
          })
          .catch(() => undefined),
      ),
    );
    return this.loading;
  }

  private nearest(midi: number): number | null {
    let best: number | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const key of this.buffers.keys()) {
      const distance = Math.abs(key - midi);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = key;
      }
    }
    return best;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.02);
  }

  noteOn(midi: number, velocity = 0.7): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const master = this.master;
    for (const voice of this.voices) if (voice.midi === midi && !voice.dead) this.releaseVoice(voice, 'off');
    if (this.voices.length >= MAX_VOICES) {
      const victim = this.voices.find((v) => !v.dead && !v.down) ?? this.voices[0];
      if (victim) this.releaseVoice(victim, 'off');
    }
    const voice: Voice = { midi, src: null, release: null, down: true, held: false, dead: false };
    this.voices.push(voice);
    const start = () => {
      if (voice.dead) return;
      const sample = this.nearest(midi);
      if (sample === null) return;
      const buffer = this.buffers.get(sample);
      if (!buffer) return;
      const now = ctx.currentTime;
      const v = Math.min(1, Math.max(0.05, velocity));
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = 2 ** ((midi - sample) / 12);
      // Тихое нажатие звучит глуше, сильное — ярче.
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200 + v * v * 17000;
      filter.Q.value = 0.5;
      const gain = ctx.createGain();
      gain.gain.value = 0.15 + v ** 1.6 * 1.1;
      src.connect(filter).connect(gain).connect(master);
      src.start(now);
      voice.src = src;
      voice.release = gain;
      src.onended = () => {
        voice.dead = true;
        try {
          gain.disconnect();
        } catch {
          // уже отключён
        }
        this.voices = this.voices.filter((x) => x !== voice);
      };
      if (voice.pendingOff) this.applyOff(voice);
    };
    if (this.buffers.size) start();
    else void this.load().then(start);
  }

  noteOff(midi: number): void {
    for (const voice of this.voices) {
      if (voice.midi !== midi || !voice.down || voice.dead) continue;
      voice.down = false;
      if (voice.src) this.applyOff(voice);
      else voice.pendingOff = true;
    }
  }

  private applyOff(voice: Voice): void {
    voice.pendingOff = false;
    if (this.pedal === 'full') voice.held = true;
    else this.releaseVoice(voice, this.pedal === 'half' ? 'half' : 'off');
  }

  setPedal(level: PedalLevel): void {
    this.pedal = level;
    for (const voice of this.voices) {
      if (voice.dead || voice.down || !voice.held) continue;
      if (level === 'off') this.releaseVoice(voice, 'off');
      else if (level === 'half') this.releaseVoice(voice, 'half');
    }
  }

  stopAll(): void {
    for (const voice of this.voices) if (!voice.dead) this.releaseVoice(voice, 'off');
  }

  private releaseVoice(voice: Voice, mode: keyof typeof RELEASE_TIME): void {
    if (!this.ctx || voice.dead) return;
    if (!voice.src || !voice.release) {
      voice.dead = true;
      this.voices = this.voices.filter((x) => x !== voice);
      return;
    }
    const now = this.ctx.currentTime;
    const gain = voice.release.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(now);
    else gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, RELEASE_TIME[mode]);
    voice.held = false;
    voice.down = false;
    try {
      voice.src.stop(now + RELEASE_TIME[mode] * 8);
    } catch {
      // уже остановлен
    }
  }
}

export const piano = new PianoEngine();
