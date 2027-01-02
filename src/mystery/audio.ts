import type { Ghost } from "./rules";

let context: AudioContext | undefined;
export function unlockMystery() {
  if (!window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {
    /* Audio is optional. */
  }
}

export function sound(
  id: Ghost,
  pan: number,
  distance: number,
  duration: number,
) {
  const ctx = context;
  if (!ctx || ctx.state !== "running") return;
  const bus = ctx.createStereoPanner();
  bus.pan.value = Math.max(-1, Math.min(1, pan));
  bus.connect(ctx.destination);
  const level = 0.045 * Math.min(1, 10 / distance);
  const start = ctx.currentTime;
  function tone(
    delay: number,
    freq: number,
    end: number,
    length: number,
    volume: number,
  ) {
    const t = start + delay,
      osc = ctx!.createOscillator(),
      gain = ctx!.createGain();
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * level, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + length);
  }
  if (id === "pocong") {
    for (const t of [0, 0.24]) tone(t, 1050, 760, 0.17, 0.48);
    for (let i = 1; i <= 3; i++)
      tone(0.65 + ((duration - 1.25) * i) / 3, 165, 62, 0.24, 1);
  } else {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length);
    const wind = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    wind.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = 620;
    gain.gain.value = level;
    wind.connect(filter).connect(gain).connect(bus);
    wind.start();
    for (let i = 0; i < 3; i++)
      tone(duration - 0.88 + i * 0.21, 575 - i * 34, 355 - i * 26, 0.24, 0.24);
  }
  return () => bus.disconnect();
}
