import { useOptions } from "./settings";
const cues = {
  click: [620],
  move: [104, 81],
  wood: [150, 93],
  stone: [235, 129],
  attack: [380, 126],
  hit: [124, 70, 44],
  shot: [520, 920],
  heal: [523, 659, 784],
  death: [262, 196, 131],
  mine: [780, 440],
  build: [196, 262, 392],
  grant: [660, 880],
  trade: [1047, 1319],
  take: [392, 523, 659, 784],
  hire: [294, 440],
  study: [523, 784, 1047, 1319],
  end: [392, 523],
  warning: [330, 247, 330],
  win: [392, 523, 659, 784, 1047],
  loss: [440, 392, 330, 294, 220],
};
const melodies = {
  menu: [0, 7, 12, 16, 14, 7, 9, 4],
  explore: [0, 4, 7, 14, 12, 9, 7, 4],
  study: [0, 7, 11, 14, 16, 19, 16, 11],
  battle: [0, 7, 3, 7, 10, 7, 5, 3],
  late: [0, 7, 12, 15, 14, 12, 10, 7],
  win: [0, 4, 7, 12, 16, 12, 7, 4],
  loss: [0, 3, 7, 10, 7, 5, 3, -2],
};
type Mood = keyof typeof melodies;
let ctx: AudioContext | undefined,
  buses: GainNode[] = [],
  beat = 0,
  next = 0,
  battleUntil = 0,
  mood: Mood = "menu";
export function music(value: Mood) {
  mood = value;
  if (value !== "explore" && value !== "late") battleUntil = 0;
}
// Filter one shared noise buffer for surf, wind, footfalls and impacts.
let noise: AudioBuffer | undefined;
function rustle(
  channel: number,
  time: number,
  frequency: number,
  length: number,
  volume: number,
  pan: number,
) {
  const c = ctx!;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const source = c.createBufferSource(),
    filter = c.createBiquadFilter(),
    gain = c.createGain(),
    stereo = c.createStereoPanner();
  source.buffer = noise;
  source.loop = true;
  stereo.pan.value = Math.max(-1, Math.min(1, pan));
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(frequency, time);
  filter.frequency.exponentialRampToValueAtTime(
    frequency * 0.44,
    time + length,
  );
  gain.gain.setValueAtTime(0.00001, time);
  gain.gain.linearRampToValueAtTime(
    volume,
    time + length * (channel ? 0.4 : 0.06),
  );
  gain.gain.exponentialRampToValueAtTime(0.00001, time + length);
  source.connect(filter).connect(gain).connect(stereo).connect(buses[channel]);
  source.start(time);
  source.stop(time + length);
}
function mix() {
  const o = useOptions.getState();
  buses.forEach((g, i) =>
    g.gain.setTargetAtTime(
      o.sound ? [o.effects, o.music, o.ambient][i] / 100 : 0,
      g.context.currentTime,
      0.04,
    ),
  );
}
useOptions.subscribe(mix);
function voice(
  bus: number,
  time: number,
  hz: number,
  duration: number,
  level: number,
  wave: OscillatorType,
  pan = 0,
  slide = hz,
) {
  if (
    !buses[bus] ||
    [
      useOptions.getState().effects,
      useOptions.getState().music,
      useOptions.getState().ambient,
    ][bus] === 0
  )
    return;
  const c = ctx!,
    osc = c.createOscillator(),
    gain = c.createGain(),
    p = c.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, pan));
  osc.type = wave;
  osc.frequency.setValueAtTime(hz, time);
  osc.frequency.exponentialRampToValueAtTime(slide, time + duration);
  gain.gain.setValueAtTime(0.00001, time);
  gain.gain.exponentialRampToValueAtTime(
    level,
    time + Math.min(duration * 0.25, [0.009, 0.12, 0.6][bus]),
  );
  gain.gain.exponentialRampToValueAtTime(0.00001, time + duration);
  osc.connect(gain).connect(p).connect(buses[bus]);
  osc.start(time);
  osc.stop(time + duration);
}
export function cue(k: keyof typeof cues, pan = 0) {
  if (!ctx || document.hidden || !useOptions.getState().sound) return;
  const now = ctx.currentTime,
    percussion = ["attack", "hit", "move", "wood", "stone", "mine"].includes(k);
  if (k === "hit") battleUntil = now + 5;
  if (percussion || k === "shot")
    rustle(
      0,
      now,
      k === "hit" ? 320 : k === "wood" ? 1400 : k === "stone" ? 3200 : 850,
      k === "hit" ? 0.52 : 0.19,
      k === "hit" ? 0.58 : 0.19,
      pan,
    );
  cues[k].forEach((hz, i) =>
    voice(
      0,
      now + i * (percussion ? 0.04 : 0.105),
      hz,
      percussion ? 0.16 : k === "click" ? 0.14 : 0.58,
      0.105,
      percussion ? "triangle" : "sine",
      pan,
      percussion ? hz * 0.28 : hz,
    ),
  );
}
// Overlapping envelopes allow the score to change key and tempo without a hard cut.
function tick() {
  if (
    !ctx ||
    ctx.state !== "running" ||
    document.hidden ||
    !useOptions.getState().sound
  )
    return;
  const now = ctx.currentTime;
  if (next > now + 0.1) return;
  next = Math.max(next, now);
  const mode = now < battleUntil ? "battle" : mood;
  const base = 196 * 2 ** ([0, -3, 5, -5][Math.floor(beat / 8) % 4] / 12);
  const hz = base * 2 ** (melodies[mode][beat % 8] / 12);
  voice(1, next, hz, 1.9, 0.075, "triangle", Math.sin(beat) * 0.3);
  voice(1, next, hz * 2, 1.1, 0.027, "sine");
  if (beat % 4 === 0)
    for (const n of [1, 1.5]) voice(1, next, (base * n) / 2, 3.8, 0.09, "sine");
  if (mode === "battle" || mode === "late")
    voice(1, next, 112, 0.25, 0.13, "triangle", 0, 42);
  if (beat % 8 === 0) {
    rustle(2, next, 460 + Math.random() * 220, 4.7, 0.16, -0.4);
    if (mode === "explore") rustle(2, next + 1, 1580, 2.4, 0.065, 0.4);
    if (mode === "explore")
      for (let j = 0; j < 3; j++)
        voice(2, next + j * 0.18, 1400, 0.18, 0.036, "sine", 0.55, 2250);
  }
  beat++;
  next += mode === "battle" ? 0.235 : mode === "late" ? 0.32 : 0.46;
}
export function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      buses = [0, 1, 2].map(() => {
        const g = ctx!.createGain();
        g.gain.value = 0;
        g.connect(ctx!.destination);
        return g;
      });
      mix();
      window.setInterval(tick, 85);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) void ctx?.suspend();
        else void ctx?.resume();
      });
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {}
}
