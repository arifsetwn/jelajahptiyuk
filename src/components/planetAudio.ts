// A short looping wind bed and irregular two-note calls, generated locally.
export function createAmbience() {
  const ctx = new AudioContext();
  const volume = ctx.createGain();
  volume.gain.value = 0;
  volume.connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
  const noise = buffer.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  wind.buffer = buffer;
  wind.loop = true;
  filter.type = "lowpass";
  filter.frequency.value = 520;
  const gust = ctx.createOscillator(),
    depth = ctx.createGain();
  gust.frequency.value = 0.14;
  depth.gain.value = 180;
  gust.connect(depth).connect(filter.frequency);
  wind.connect(filter).connect(volume);
  wind.start();
  gust.start();
  let timer: number | undefined;
  function call() {
    const base = 1750 + Math.random() * 650;
    for (let i = 0; i < 2; i++) {
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.21;
      tone.frequency.setValueAtTime(base + i * 200, t);
      tone.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.065);
      tone.frequency.exponentialRampToValueAtTime(base * 0.93, t + 0.16);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      tone.connect(gain).connect(volume);
      tone.start(t);
      tone.stop(t + 0.17);
    }
    timer = window.setTimeout(call, 4500 + Math.random() * 5300);
  }
  return {
    play() {
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      volume.gain.setTargetAtTime(0.105, ctx.currentTime, 0.35);
      if (timer === undefined) timer = window.setTimeout(call, 800);
    },
    stop() {
      window.clearTimeout(timer);
      timer = undefined;
      void ctx.suspend().catch(() => {});
    },
    dispose() {
      window.clearTimeout(timer);
      void ctx.close().catch(() => {});
    },
  };
}
