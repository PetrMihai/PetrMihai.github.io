/* The split-flap engine: cells that flip through glyphs, and segments (runs of cells). */
import { isReduced } from './motion';
import { rand, sleep } from './util';

/* ---------- Optional flap clatter, synthesised, off by default ---------- */

type AudioCtor = typeof AudioContext;

export const sound = {
  on: false,
  ctx: null as AudioContext | null,
  buffer: null as AudioBuffer | null,
  last: 0,
  init() {
    if (this.ctx) return;
    const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    const length = Math.floor(this.ctx.sampleRate * 0.028);
    this.buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 7);
  },
  tick() {
    if (!this.on || !this.ctx || !this.buffer) return;
    const t = this.ctx.currentTime;
    if (t - this.last < 0.016) return;
    this.last = t;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = 0.75 + Math.random() * 0.5;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600 + Math.random() * 1800;
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.16 + Math.random() * 0.1;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  },
};

/* ---------- Cells ---------- */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export const FLAP_INK = '#F4EFE3';
const FALL: Keyframe[] = [
  { transform: 'rotateX(0deg)', filter: 'brightness(1)' },
  { transform: 'rotateX(-90deg)', filter: 'brightness(0.45)' },
];
const RISE: Keyframe[] = [
  { transform: 'rotateX(90deg)', filter: 'brightness(0.55)' },
  { transform: 'rotateX(0deg)', filter: 'brightness(1)' },
];

class Cell {
  readonly el: HTMLElement;
  private readonly top: HTMLElement;
  private readonly bottom: HTMLElement;
  private readonly fall: HTMLElement;
  private readonly rise: HTMLElement;
  ch: string;
  color: string;
  private job = 0;
  private anims: Animation[] | null = null;
  private queue: Promise<void> = Promise.resolve();

  constructor(el: HTMLElement, ch: string, color: string) {
    this.el = el;
    const [top, bottom, fall, rise] = Array.from(el.children) as HTMLElement[];
    this.top = top;
    this.bottom = bottom;
    this.fall = fall;
    this.rise = rise;
    this.ch = ch;
    this.color = color;
  }

  private paint(half: HTMLElement, ch: string, color: string) {
    const glyph = half.firstElementChild as HTMLElement;
    glyph.textContent = ch === ' ' ? '' : ch;
    glyph.style.color = color;
  }

  set(ch: string, color: string) {
    this.job++;
    if (this.anims) {
      const running = this.anims;
      this.anims = null;
      running.forEach((a) => a.cancel());
    }
    this.el.classList.remove('fl');
    this.ch = ch;
    this.color = color;
    this.paint(this.top, ch, color);
    this.paint(this.bottom, ch, color);
  }

  // One physical flip: the top leaf (current character) falls, then the
  // back of that leaf (next character's lower half) lands over the bottom.
  private step(next: string, color: string, dur: number): Promise<void> {
    const cur = this.ch;
    const curColor = this.color;
    this.paint(this.top, next, color);
    this.paint(this.fall, cur, curColor);
    this.paint(this.rise, next, color);
    this.paint(this.bottom, cur, curColor);
    this.el.classList.add('fl');
    const a = this.fall.animate(FALL, { duration: dur, easing: 'cubic-bezier(.55,0,.9,.55)', fill: 'forwards' });
    const b = this.rise.animate(RISE, { duration: dur * 1.15, delay: dur, easing: 'cubic-bezier(.3,.6,.55,1)', fill: 'backwards' });
    const anims = [a, b];
    this.anims = anims;
    sound.tick();
    return b.finished.then(
      () => {
        if (this.anims !== anims) return;
        this.anims = null;
        this.paint(this.bottom, next, color);
        this.ch = next;
        this.color = color;
        this.el.classList.remove('fl');
        a.cancel();
        b.cancel();
      },
      () => {},
    );
  }

  run(target: string, color: string, steps: number, delay: number, dur: number) {
    const job = ++this.job;
    this.queue = this.queue.then(async () => {
      if (delay) await sleep(delay);
      for (let i = 0; i < steps; i++) {
        if (job !== this.job) return;
        await this.step(GLYPHS[rand(0, GLYPHS.length - 1)], FLAP_INK, dur);
      }
      if (job !== this.job) return;
      if (this.ch !== target || this.color !== color) await this.step(target, color, dur * 1.25);
    });
    return this.queue;
  }
}

/* ---------- Segments: a run of cells, hydrated from the server-rendered board ---------- */

/** Every flip runs at this multiple of the prototype's timing (1.5 = the letters take 50% longer to change). */
export const TEMPO = 1.5;

export interface FlipOptions {
  color?: string;
  delay?: number;
  per?: number;
  steps?: [number, number];
  dur?: number;
  jitter?: number;
  /** Let some blank cells flip too, like a real board waking up. */
  wake?: boolean;
}

const fitTo = (text: string, length: number) => text.toUpperCase().padEnd(length, ' ').slice(0, length);

export class Seg {
  readonly el: HTMLElement;
  readonly cells: Cell[];
  /** The text the server rendered on this segment. */
  readonly initial: string;
  color: string;
  text: string;

  constructor(el: HTMLElement) {
    this.el = el;
    this.color = el.dataset.color || FLAP_INK;
    this.initial = el.dataset.text ?? '';
    const cellEls = Array.from(el.children).filter((c): c is HTMLElement => c.classList.contains('cell'));
    this.text = fitTo(this.initial, cellEls.length);
    this.cells = cellEls.map((c, i) => new Cell(c, this.text[i], this.color));
  }

  fit(text: string) {
    return fitTo(text, this.cells.length);
  }

  set(text: string, color = this.color) {
    const t = this.fit(text);
    this.text = t;
    this.color = color;
    this.cells.forEach((cell, i) => cell.set(t[i], color));
  }

  flip(text: string, { color = this.color, delay = 0, per = 18, steps = [1, 2], dur = 56, jitter = 36, wake = false }: FlipOptions = {}) {
    if (isReduced()) {
      this.set(text, color);
      return Promise.resolve();
    }
    const t = this.fit(text);
    this.text = t;
    this.color = color;
    return Promise.all(
      this.cells.map((cell, i) => {
        const target = t[i];
        let n: number;
        if (target === ' ' && cell.ch === ' ') {
          if (!wake || Math.random() < 0.55) return null;
          n = rand(1, 2);
        } else if (target === ' ') {
          n = rand(0, 1);
        } else {
          n = rand(steps[0], steps[1]);
        }
        if (n === 0 && cell.ch === target && cell.color === color) return null;
        return cell.run(target, color, n, (delay + i * per + Math.random() * jitter) * TEMPO, dur * TEMPO);
      }),
    );
  }
}
