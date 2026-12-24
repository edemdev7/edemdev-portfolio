/**
 * Original ambience, synthesised in the browser: surf, a slow warm chord and a few plucked notes.
 * No audio file to download, and no rights to clear.
 */
const chords = [[146.83, 220, 277.18, 329.63], [123.47, 185, 246.94, 293.66], [98, 196, 246.94, 369.99], [110, 164.81, 220, 277.18]];
const notes = [587.33, 659.25, 739.99, 880, 987.77];

export class Ambience {
  private ctx: AudioContext;
  private master: GainNode;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private playing = false;

  constructor() {
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);
    this.surf();
  }

  private surf() {
    const { ctx } = this, len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate), data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.2; }
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = buffer; src.loop = true;
    filter.type = "lowpass"; filter.frequency.value = 620; gain.gain.value = 0.22;
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 0.09; depth.gain.value = 0.13;
    lfo.connect(depth).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(); lfo.start();
  }

  private chord = (i: number) => {
    if (!this.playing) return;
    const at = this.ctx.currentTime;
    for (const [k, hz] of chords[i % chords.length]!.entries()) {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(), filter = this.ctx.createBiquadFilter();
      osc.type = "triangle"; osc.frequency.value = hz; osc.detune.value = k * 3 - 4;
      filter.type = "lowpass"; filter.frequency.value = 850;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.075, at + 3);
      gain.gain.linearRampToValueAtTime(0, at + 10);
      osc.connect(filter).connect(gain).connect(this.master);
      osc.start(at); osc.stop(at + 10.2);
    }
    for (let n = 0; n < 3; n++) this.timers.push(setTimeout(() => this.pluck(notes[Math.floor(Math.random() * notes.length)]!, 0.05), 1500 + Math.random() * 5500));
    this.timers = this.timers.slice(-12);
    this.timers.push(setTimeout(() => this.chord(i + 1), 8000));
  };

  private pluck(hz: number, level: number) {
    if (!this.playing) return;
    const at = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = "sine"; osc.frequency.value = hz;
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
    osc.connect(gain).connect(this.master);
    osc.start(at); osc.stop(at + 1.2);
  }

  click() { this.pluck(739.99, 0.12); }

  async start() {
    if (this.playing) return;
    this.playing = true;
    await this.ctx.resume();
    this.master.gain.cancelScheduledValues(0);
    this.master.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.9);
    this.chord(0);
  }

  stop() {
    this.playing = false;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.master.gain.cancelScheduledValues(0);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    setTimeout(() => { if (!this.playing) void this.ctx.suspend(); }, 1200);
  }
}
