// Procedurally synthesizes the site's small audio set into public/audio/*.wav (mono, 22.05 kHz).
// These are placeholders you can replace with real field recordings of the same names.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SR = 22050;
const out = resolve(import.meta.dirname, '../public/audio');
mkdirSync(out, { recursive: true });

let seed = 12345;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

function wav(name, data) {
  const buf = Buffer.alloc(44 + data.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + data.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(data.length * 2, 40);
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0.95 ? 0.95 / peak : 1;
  data.forEach((v, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * g)) * 32767), 44 + i * 2));
  writeFileSync(resolve(out, `${name}.wav`), buf);
  console.log(`✓ ${name}.wav (${(buf.length / 1024).toFixed(0)} KB)`);
}

const lowpass = (x, a) => {
  const y = new Float32Array(x.length);
  let p = 0;
  for (let i = 0; i < x.length; i++) y[i] = p = p + a * (x[i] - p);
  return y;
};
const brown = (n) => {
  const y = new Float32Array(n);
  let p = 0;
  for (let i = 0; i < n; i++) {
    p = (p + rand() * 0.02) * 0.998;
    y[i] = p;
  }
  return y;
};
/** Make a buffer loop seamlessly by crossfading its tail into its head. */
const loopify = (x, fade) => {
  const n = x.length - fade;
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = x[i];
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    y[i] = x[i] * t + x[n + i] * (1 - t);
  }
  return y;
};

function water(sec, level) {
  const n = SR * sec;
  const b = lowpass(brown(n), 0.08);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const swell = 0.55 + 0.45 * Math.sin(t * 1.3) * Math.sin(t * 0.37 + 1);
    y[i] = b[i] * 6 * swell * level;
  }
  // soft laps against the dock
  for (let k = 0; k < sec * 0.9; k++) {
    const at = Math.floor((k / 0.9 + rand() * 0.3 + 0.3) * SR);
    for (let j = 0; j < SR * 0.25 && at + j < n; j++) {
      const e = Math.exp(-j / (SR * 0.05));
      y[at + j] += rand() * e * 0.06 * level;
    }
  }
  return lowpass(y, 0.25);
}

// Day ambience: water + light breeze
{
  const sec = 12;
  const w = water(sec + 1, 1);
  const breeze = lowpass(Float32Array.from({ length: w.length }, () => rand()), 0.02);
  const y = w.map((v, i) => v + breeze[i] * 0.6 * (0.6 + 0.4 * Math.sin((i / SR) * 0.21)));
  wav('ambience-day', loopify(y, SR));
}

// Night ambience: quieter water + crickets
{
  const sec = 12;
  const y = water(sec + 1, 0.7);
  for (const [freq, period, off, amp] of [
    [4400, 0.72, 0.1, 0.06],
    [4950, 0.95, 0.45, 0.045],
  ]) {
    for (let t0 = off; t0 < sec + 1; t0 += period * (0.9 + Math.abs(rand()) * 0.2)) {
      for (let p = 0; p < 3; p++) {
        const s0 = Math.floor((t0 + p * 0.045) * SR);
        for (let j = 0; j < SR * 0.03 && s0 + j < y.length; j++) {
          const e = Math.sin((Math.PI * j) / (SR * 0.03));
          y[s0 + j] += Math.sin((2 * Math.PI * freq * j) / SR) * e * amp;
        }
      }
    }
  }
  wav('ambience-night', loopify(y, SR));
}

// Cast: whoosh + line zing
{
  const n = Math.floor(SR * 0.7);
  const y = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const env = Math.sin(Math.PI * Math.min(1, t * 1.4)) ** 2;
    const a = 0.05 + 0.25 * env;
    lp = lp + a * (rand() - lp);
    const zing = Math.sin(2 * Math.PI * (2200 - 900 * t) * (i / SR)) * 0.05 * Math.max(0, t - 0.3) * Math.exp(-(t - 0.3) * 4);
    y[i] = lp * env * 0.9 + zing;
  }
  wav('cast', y);
}

// Splash: noise burst with a falling filter + bubbles
{
  const n = Math.floor(SR * 0.8);
  const y = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t * 200) * Math.exp(-t * 7);
    const a = 0.6 * Math.exp(-t * 5) + 0.05;
    lp = lp + a * (rand() - lp);
    y[i] = lp * env;
  }
  for (let b = 0; b < 7; b++) {
    const at = Math.floor((0.08 + Math.abs(rand()) * 0.45) * SR);
    const f0 = 500 + Math.abs(rand()) * 700;
    for (let j = 0; j < SR * 0.05 && at + j < n; j++) {
      const t = j / SR;
      y[at + j] += Math.sin(2 * Math.PI * (f0 + t * 6000) * t) * Math.exp(-t * 60) * 0.12;
    }
  }
  wav('splash', y);
}

// Reel: ratchet clicks (loopable, 1 s)
{
  const n = SR;
  const y = new Float32Array(n);
  const clicks = 18;
  for (let c = 0; c < clicks; c++) {
    const at = Math.floor((c / clicks) * n);
    for (let j = 0; j < 220 && at + j < n; j++) y[at + j] += rand() * Math.exp(-j / 30) * 0.5 + Math.sin(j * 0.9) * Math.exp(-j / 40) * 0.2;
  }
  wav('reel', lowpass(y, 0.6));
}

// Loon: tremolo-free "wail" with echo across the lake
{
  const n = Math.floor(SR * 4.2);
  const y = new Float32Array(n);
  let ph = 0;
  const dur = 2.6;
  for (let i = 0; i < SR * dur; i++) {
    const t = i / SR;
    const u = t / dur;
    const f = u < 0.25 ? 560 + u * 4 * 380 : u < 0.7 ? 940 - (u - 0.25) * 200 : 850 - (u - 0.7) * 600;
    const vib = 1 + Math.sin(t * 2 * Math.PI * 5.5) * 0.006;
    ph += (2 * Math.PI * f * vib) / SR;
    const env = Math.min(1, t * 6) * Math.min(1, (dur - t) * 3);
    y[i] = (Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph)) * env * 0.35;
  }
  for (const [delay, g] of [
    [0.38, 0.32],
    [0.81, 0.18],
    [1.3, 0.09],
  ]) {
    const d = Math.floor(delay * SR);
    for (let i = n - 1; i >= d; i--) y[i] += y[i - d] * g;
  }
  wav('loon', lowpass(y, 0.5));
}
