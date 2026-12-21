export type PedalLevel = 'off' | 'half' | 'full';
/** Зал: насколько сильное эхо добавляется к звуку рояля. */
export type HallSize = 'off' | 'small' | 'large';

interface Voice {
  midi: number;
  src: AudioBufferSourceNode | null;
  release: GainNode | null;
  down: boolean;
  held: boolean;
  dead: boolean;
  pendingOff?: boolean;
}

type ReleaseMode = 'off' | 'half' | 'steal';

const MAX_VOICES = 64;
/** Записи рояля: одна на каждые три полутона, остальные ноты получаются сдвигом высоты. */
const SAMPLE_NAMES = 'A0 C1 Ds1 Fs1 A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6 Ds6 Fs6 A6 C7 Ds7 Fs7 A7 C8'.split(' ');
const FIRST_SAMPLE = 21;
const SAMPLE_STEP = 3;
const LAST_SAMPLE = FIRST_SAMPLE + (SAMPLE_NAMES.length - 1) * SAMPLE_STEP;

/** Длина эха в секундах и его громкость относительно прямого звука. */
const HALLS: Record<Exclude<HallSize, 'off'>, { seconds: number; wet: number }> = {
  small: { seconds: 1.8, wet: 0.2 },
  large: { seconds: 2.5, wet: 0.34 },
};
/** С нажатой педалью струны отзываются друг на друга — эха чуть больше. */
const PEDAL_SEND: Record<PedalLevel, number> = { off: 1, half: 1.12, full: 1.25 };
/** Общий запас громкости: аккорд из десяти нот не должен упираться в ограничитель. */
const BUS_GAIN = 0.7;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const sampleFor = (midi: number): number =>
  clamp(FIRST_SAMPLE + Math.round((midi - FIRST_SAMPLE) / SAMPLE_STEP) * SAMPLE_STEP, FIRST_SAMPLE, LAST_SAMPLE);

/**
 * Время затухания после отпускания клавиши (постоянная времени, секунды).
 * Как у настоящего рояля: бас глушится медленнее, верх быстрее, а у самых верхних нот глушителей нет.
 */
function releaseTime(midi: number, mode: ReleaseMode): number {
  if (mode === 'steal') return 0.03;
  const high = clamp((midi - 21) / 68, 0, 1);
  if (mode === 'half') return 0.9 - high * 0.4;
  return midi >= 90 ? 0.45 : 0.2 - high * 0.13;
}

/** Частота, с которой записаны файлы рояля: в ней они и раскодируются заранее, ещё до первого нажатия. */
const SAMPLE_RATE = 44100;
/** Какая доля «ширины» записи остаётся: записи сняты двумя микрофонами, и ноты в них гуляют влево-вправо. */
const SAMPLE_WIDTH = 0.6;
/** Насколько нота уходит в сторону по высоте: бас влево, верх вправо. */
const PAN_SPREAD = 0.25;

type Decoder = Pick<BaseAudioContext, 'decodeAudioData'>;

/** Раскодировать звук можно и без нажатия пользователя — через «немой» контекст. */
function makeDecoder(): Decoder | null {
  const Ctor =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor(2, 1, SAMPLE_RATE);
  } catch {
    return null;
  }
}

/**
 * Ставит запись ноты по центру: уравнивает громкость левого и правого канала и сужает стерео.
 * Без этого соседние ноты звучат то слева, то справа; место ноты потом задаётся её высотой.
 */
function centre(buffer: AudioBuffer): void {
  if (buffer.numberOfChannels < 2) return;
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const head = Math.min(left.length, Math.floor(buffer.sampleRate * 1.5));
  let energyLeft = 0;
  let energyRight = 0;
  for (let i = 0; i < head; i++) {
    const l = left[i] ?? 0;
    const r = right[i] ?? 0;
    energyLeft += l * l;
    energyRight += r * r;
  }
  if (!(energyLeft > 0 && energyRight > 0)) return;
  const target = Math.sqrt((energyLeft + energyRight) / 2);
  const gainLeft = clamp(target / Math.sqrt(energyLeft), 0.4, 2.5);
  const gainRight = clamp(target / Math.sqrt(energyRight), 0.4, 2.5);
  for (let i = 0; i < left.length; i++) {
    const l = (left[i] ?? 0) * gainLeft;
    const r = (right[i] ?? 0) * gainRight;
    const mid = (l + r) / 2;
    const side = ((l - r) / 2) * SAMPLE_WIDTH;
    left[i] = mid + side;
    right[i] = mid - side;
  }
}

/** Отклик зала: затухающий стереошум, высокие частоты гаснут быстрее низких. Считается в коде, без файлов. */
function makeImpulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const predelay = Math.floor(rate * 0.012);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let low = 0;
    let energy = 0;
    for (let i = predelay; i < length; i++) {
      const t = (i - predelay) / rate;
      const envelope = Math.exp((-6.9 * t) / seconds) * (1 - Math.exp(-t / 0.008));
      const smoothing = 0.75 - 0.6 * Math.min(1, t / seconds);
      low += smoothing * (Math.random() * 2 - 1 - low);
      const value = low * envelope;
      data[i] = value;
      energy += value * value;
    }
    const scale = energy > 0 ? 1 / Math.sqrt(energy) : 0;
    for (let i = predelay; i < length; i++) data[i] = (data[i] ?? 0) * scale;
  }
  return buffer;
}

/** Мягкое ограничение: до 0,7 звук не меняется, выше — плавно прижимается к единице. */
function softClipCurve(): Float32Array<ArrayBuffer> {
  const size = 2049;
  const curve = new Float32Array(size);
  const knee = 0.7;
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + (1 - knee) * Math.tanh((a - knee) / (1 - knee));
    curve[i] = Math.sign(x) * Math.min(y, 0.98);
  }
  return curve;
}

interface Graph {
  ctx: AudioContext;
  /** сюда приходят все ноты */
  bus: GainNode;
  send: GainNode;
  convolver: ConvolverNode;
  wet: GainNode;
  volume: GainNode;
}

/** Звук рояля: сэмплы Salamander Grand Piano через Web Audio, с залом, стереопанорамой и ограничителем. */
class PianoEngine {
  private graph: Graph | null = null;
  private voices: Voice[] = [];
  private decoding = new Map<number, Promise<void>>();
  /** записи, которые не удалось раскодировать заранее: ждут первого нажатия */
  private pending = new Map<number, ArrayBuffer>();
  private buffers = new Map<number, AudioBuffer>();
  private impulses = new Map<HallSize, AudioBuffer>();
  private volume = 0.8;
  private hall: HallSize = 'small';
  private hallConnected = false;
  pedal: PedalLevel = 'off';

  /**
   * Скачивает и раскодирует записи рояля заранее, чтобы первая нота прозвучала сразу после нажатия.
   * Вызывается при открытии страницы; повторные вызовы ничего не делают.
   */
  preload(): void {
    if (this.decoding.size) return;
    const decoder = makeDecoder();
    SAMPLE_NAMES.forEach((name, index) => {
      const midi = FIRST_SAMPLE + index * SAMPLE_STEP;
      this.decoding.set(
        midi,
        fetch(`./samples/${name}.mp3`)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((data) => {
            if (!data) return;
            const live = this.graph?.ctx ?? decoder;
            if (!live) {
              this.pending.set(midi, data);
              return;
            }
            return this.decode(live, midi, data);
          })
          .catch(() => undefined),
      );
    });
  }

  private decode(decoder: Decoder, midi: number, data: ArrayBuffer): Promise<void> {
    return decoder
      .decodeAudioData(data)
      .then((buffer) => {
        centre(buffer);
        this.buffers.set(midi, buffer);
      })
      .catch(() => undefined);
  }

  private ensure(): Graph | null {
    if (!this.graph) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor({ latencyHint: 'interactive' });
      const bus = ctx.createGain();
      bus.gain.value = BUS_GAIN;
      // Зал: в эхо не идут самые низкие частоты, иначе бас гудит.
      const sendFilter = ctx.createBiquadFilter();
      sendFilter.type = 'highpass';
      sendFilter.frequency.value = 160;
      const send = ctx.createGain();
      send.gain.value = 0;
      const convolver = ctx.createConvolver();
      convolver.normalize = false;
      const wet = ctx.createGain();
      wet.gain.value = 0;
      // Компрессор сдерживает громкие аккорды, а мягкий ограничитель после него не даёт звуку хрипеть с педалью.
      // Компрессор один, как и раньше: каждый добавляет около 6 мс задержки.
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      const clip = ctx.createWaveShaper();
      clip.curve = softClipCurve();
      const volume = ctx.createGain();
      volume.gain.value = this.volume;
      bus.connect(limiter);
      bus.connect(sendFilter).connect(send);
      convolver.connect(wet).connect(limiter);
      limiter.connect(clip).connect(volume).connect(ctx.destination);
      this.graph = { ctx, bus, send, convolver, wet, volume };
      this.preload();
      // Браузер без «немого» контекста: записи раскодируются сейчас, после первого нажатия.
      for (const [midi, data] of this.pending) {
        const previous = this.decoding.get(midi) ?? Promise.resolve();
        this.decoding.set(
          midi,
          previous.then(() => this.decode(ctx, midi, data)),
        );
      }
      this.pending.clear();
      // Отклик зала считается после первой ноты, чтобы она не задержалась.
      window.setTimeout(() => this.applyHall(), 0);
    }
    if (this.graph.ctx.state === 'suspended') void this.graph.ctx.resume();
    return this.graph;
  }

  private applyHall(): void {
    const g = this.graph;
    if (!g) return;
    const now = g.ctx.currentTime;
    if (this.hall === 'off') {
      g.wet.gain.setTargetAtTime(0, now, 0.05);
      if (this.hallConnected) {
        g.send.disconnect(g.convolver);
        this.hallConnected = false;
      }
      return;
    }
    const hall = HALLS[this.hall];
    let impulse = this.impulses.get(this.hall);
    if (!impulse) {
      impulse = makeImpulse(g.ctx, hall.seconds);
      this.impulses.set(this.hall, impulse);
    }
    if (g.convolver.buffer !== impulse) g.convolver.buffer = impulse;
    if (!this.hallConnected) {
      g.send.connect(g.convolver);
      this.hallConnected = true;
    }
    g.send.gain.setTargetAtTime(PEDAL_SEND[this.pedal], now, 0.05);
    g.wet.gain.setTargetAtTime(hall.wet, now, 0.05);
  }

  setHall(hall: HallSize): void {
    if (this.hall === hall) return;
    this.hall = hall;
    this.applyHall();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.graph) this.graph.volume.gain.setTargetAtTime(volume, this.graph.ctx.currentTime, 0.02);
  }

  private nearestLoaded(midi: number): number | null {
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

  private drop(voice: Voice): void {
    voice.dead = true;
    this.voices = this.voices.filter((x) => x !== voice);
  }

  noteOn(midi: number, velocity = 0.7): void {
    const graph = this.ensure();
    if (!graph) return;
    const { ctx, bus } = graph;
    for (const voice of this.voices) if (voice.midi === midi && !voice.dead) this.releaseVoice(voice, 'off');
    if (this.voices.length >= MAX_VOICES) {
      const victim = this.voices.find((v) => !v.dead && !v.down) ?? this.voices[0];
      if (victim) this.releaseVoice(victim, 'steal');
    }
    const voice: Voice = { midi, src: null, release: null, down: true, held: false, dead: false };
    this.voices.push(voice);
    const wanted = sampleFor(midi);
    const start = () => {
      if (voice.dead) return;
      const sample = this.buffers.has(wanted) ? wanted : this.nearestLoaded(midi);
      const buffer = sample === null ? undefined : this.buffers.get(sample);
      if (sample === null || !buffer) {
        this.drop(voice);
        return;
      }
      const now = ctx.currentTime;
      const v = clamp(velocity, 0.05, 1);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = 2 ** ((midi - sample) / 12);
      // Тихое нажатие звучит глуше, сильное — ярче; в момент удара звук ярче всего, потом смягчается.
      const pitch = 440 * 2 ** ((midi - 69) / 12);
      const cutoff = Math.min(19000, 1200 + v * v * 15000 + pitch * 2.5);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.5;
      filter.frequency.setValueAtTime(Math.min(20000, cutoff * (1 + v * 0.9)), now);
      filter.frequency.setTargetAtTime(cutoff, now, 0.15);
      const gain = ctx.createGain();
      gain.gain.value = 0.15 + v ** 1.6 * 1.1;
      src.connect(filter).connect(gain);
      // Бас чуть левее, верх чуть правее — как слышит пианист.
      let out: AudioNode = gain;
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.value = clamp((midi - 64) / 44, -1, 1) * PAN_SPREAD;
        gain.connect(pan);
        out = pan;
      }
      out.connect(bus);
      src.start(now);
      voice.src = src;
      voice.release = gain;
      src.onended = () => {
        try {
          out.disconnect();
        } catch {
          // уже отключён
        }
        this.drop(voice);
      };
      if (voice.pendingOff) this.applyOff(voice);
    };
    if (this.buffers.has(wanted)) start();
    else void (this.decoding.get(wanted) ?? Promise.resolve()).then(start);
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
    if (this.graph && this.hallConnected) this.graph.send.gain.setTargetAtTime(PEDAL_SEND[level], this.graph.ctx.currentTime, 0.08);
    for (const voice of this.voices) {
      if (voice.dead || voice.down || !voice.held) continue;
      if (level === 'off') this.releaseVoice(voice, 'off');
      else if (level === 'half') this.releaseVoice(voice, 'half');
    }
  }

  stopAll(): void {
    for (const voice of this.voices) if (!voice.dead) this.releaseVoice(voice, 'off');
  }

  private releaseVoice(voice: Voice, mode: ReleaseMode): void {
    if (!this.graph || voice.dead) return;
    if (!voice.src || !voice.release) {
      this.drop(voice);
      return;
    }
    const now = this.graph.ctx.currentTime;
    const time = releaseTime(voice.midi, mode);
    const gain = voice.release.gain;
    if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(now);
    else gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, time);
    voice.held = false;
    voice.down = false;
    try {
      voice.src.stop(now + time * 8);
    } catch {
      // уже остановлен
    }
  }
}

export const piano = new PianoEngine();
