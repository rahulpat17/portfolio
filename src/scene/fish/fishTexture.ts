/** Paints species-accurate markings onto a canvas texture (side-view layout, see fishGeometry UV notes). */
import * as THREE from 'three';
import type { Species } from '../../content/sections';
import { rng } from '../geo';
import { BODY_V, FIN_U, FIN_V0, FIN_V1 } from './fishGeometry';
import type { SpeciesConfig } from './species';

const W = 512;
const H = 256;

type Ctx = CanvasRenderingContext2D;

const bx = (u: number) => u * W;
const by = (v: number) => (1 - v * BODY_V) * H;
const fy = (t: number) => (1 - (FIN_V0 + t * (FIN_V1 - FIN_V0))) * H;

function blob(ctx: Ctx, u: number, v: number, ru: number, rv: number, color: string, alpha = 1, rot = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(bx(u), by(v), ru * W, rv * H * BODY_V, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bar(ctx: Ctx, u: number, v0: number, v1: number, wU: number, color: string, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, by(v1), 0, by(v0));
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(bx(u - wU), by(v1));
  ctx.lineTo(bx(u + wU), by(v1));
  ctx.lineTo(bx(u + wU * 0.5), by(v0));
  ctx.lineTo(bx(u - wU * 0.5), by(v0));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function finRegion(ctx: Ctx, reg: readonly [number, number], root: string, edge: string) {
  const g = ctx.createLinearGradient(0, fy(0), 0, fy(1));
  g.addColorStop(0, root);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.fillRect(reg[0] * W, fy(1) - 2, (reg[1] - reg[0]) * W, fy(0) - fy(1) + 4);
}

function scales(ctx: Ctx, r: () => number, size: number, alpha: number, color = 'rgba(0,0,0,1)') {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let y = by(1); y < H; y += size * 0.8) {
    const off = (Math.round(y / size) % 2) * size * 0.5;
    for (let x = -size + off; x < W; x += size) {
      ctx.beginPath();
      ctx.arc(x + (r() - 0.5) * 0.6, y, size * 0.55, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

const MARKINGS: Partial<Record<Species, (ctx: Ctx, c: SpeciesConfig, r: () => number) => void>> = {
  largemouthBass(ctx, _c, r) {
    // Dark, broken lateral band
    for (let u = 0.16; u < 0.84; u += 0.022 + r() * 0.015) {
      blob(ctx, u, 0.5 + (r() - 0.5) * 0.06, 0.016 + r() * 0.012, 0.07 + r() * 0.05, '#1f2a14', 0.75, r());
    }
    // Mouth line reaching past the eye
    ctx.strokeStyle = 'rgba(30,30,20,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(bx(0.0), by(0.46));
    ctx.quadraticCurveTo(bx(0.07), by(0.44), bx(0.15), by(0.5));
    ctx.stroke();
  },
  smallmouthBass(ctx, _c, r) {
    for (let i = 0; i < 11; i++) bar(ctx, 0.22 + i * 0.055 + (r() - 0.5) * 0.01, 0.25, 0.95, 0.012, '#3a2a12', 0.55);
    // Bronze cheek streaks
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = 'rgba(60,40,15,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx(0.12), by(0.55 + k * 0.06));
      ctx.lineTo(bx(0.2), by(0.5 + k * 0.06));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(30,25,15,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0.46));
    ctx.lineTo(bx(0.1), by(0.47));
    ctx.stroke();
  },
  northernPike(ctx, _c, r) {
    // Light, bean-shaped spots in loose rows
    for (let row = 0; row < 6; row++) {
      const v = 0.3 + row * 0.1;
      for (let u = 0.17 + (row % 2) * 0.02; u < 0.86; u += 0.04 + r() * 0.012) {
        blob(ctx, u, v + (r() - 0.5) * 0.04, 0.012 + r() * 0.005, 0.03 + r() * 0.01, '#e2dca6', 0.85, 0.3 + r() * 0.4);
      }
    }
    // Duckbill mouth line
    ctx.strokeStyle = 'rgba(25,30,15,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0.47));
    ctx.lineTo(bx(0.12), by(0.47));
    ctx.stroke();
  },
  channelCatfish(ctx, _c, r) {
    for (let i = 0; i < 26; i++) blob(ctx, 0.2 + r() * 0.62, 0.45 + r() * 0.45, 0.004, 0.012, '#1b2128', 0.75);
  },
  walleye(ctx, _c, r) {
    // Faint dark saddles over the back
    for (let i = 0; i < 6; i++) bar(ctx, 0.25 + i * 0.1 + (r() - 0.5) * 0.02, 0.5, 1.0, 0.03, '#2e2610', 0.5);
    // Brassy flecks
    for (let i = 0; i < 120; i++) blob(ctx, 0.1 + r() * 0.75, 0.3 + r() * 0.6, 0.003, 0.008, '#e8cc6a', 0.35);
  },
  lakeSturgeon(ctx, _c, r) {
    for (let i = 0; i < 160; i++) blob(ctx, r() * 0.8, 0.3 + r() * 0.7, 0.004 + r() * 0.006, 0.015, r() > 0.5 ? '#3a342a' : '#8d8370', 0.35);
    // Row lines where the scutes sit
    ctx.strokeStyle = 'rgba(170,160,140,0.35)';
    ctx.lineWidth = 3;
    for (const v of [0.55, 0.98, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(bx(0.12), by(v));
      ctx.lineTo(bx(0.72), by(v));
      ctx.stroke();
    }
  },
  commonCarp(ctx, _c, r) {
    scales(ctx, r, 13, 0.55, '#3d2a10');
    scales(ctx, r, 13, 0.25, '#f1d48a');
  },
  bluegill(ctx, _c, r) {
    for (let i = 0; i < 7; i++) bar(ctx, 0.27 + i * 0.075, 0.25, 0.95, 0.018, '#1e3328', 0.45);
    // Solid dark ear flap
    blob(ctx, 0.205, 0.6, 0.022, 0.07, '#0d1410', 0.95);
    for (let i = 0; i < 40; i++) blob(ctx, r() * 0.8, 0.1 + r() * 0.3, 0.005, 0.01, '#f0c060', 0.4);
  },
  yellowPerch(ctx, _c, r) {
    for (let i = 0; i < 7; i++) {
      const u = 0.24 + i * 0.075 + (r() - 0.5) * 0.01;
      bar(ctx, u, 0.25, 1.0, 0.02, '#2a2e10', 0.75);
    }
  },
  longnoseGar(ctx, _c, r) {
    // Scattered dark olive spots, denser toward the tail
    for (let i = 0; i < 90; i++) {
      const u = 0.3 + Math.sqrt(r()) * 0.55;
      blob(ctx, u, 0.35 + r() * 0.6, 0.006 + r() * 0.006, 0.02 + r() * 0.02, '#26301a', 0.7);
    }
    // Long jaw line down the snout
    ctx.strokeStyle = 'rgba(30,30,18,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0.5));
    ctx.lineTo(bx(0.19), by(0.5));
    ctx.stroke();
  },
  muskellunge(ctx, _c, r) {
    // Dark, broken vertical bars and spots on a light body
    for (let u = 0.18; u < 0.84; u += 0.035 + r() * 0.012) {
      bar(ctx, u + (r() - 0.5) * 0.01, 0.3, 0.95, 0.008 + r() * 0.006, '#2f2c18', 0.6);
      if (r() > 0.4) blob(ctx, u + 0.015, 0.3 + r() * 0.5, 0.006, 0.025, '#2f2c18', 0.55);
    }
    ctx.strokeStyle = 'rgba(25,30,15,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0.47));
    ctx.lineTo(bx(0.12), by(0.47));
    ctx.stroke();
  },
  lakeTrout(ctx, _c, r) {
    // Pale cream spots over the whole dark back and sides
    for (let i = 0; i < 260; i++) blob(ctx, 0.04 + r() * 0.8, 0.3 + r() * 0.7, 0.005 + r() * 0.005, 0.016 + r() * 0.012, '#e9e2c4', 0.75);
  },
  kingSalmon(ctx, _c, r) {
    // Small black spots across the back
    for (let i = 0; i < 120; i++) blob(ctx, 0.15 + r() * 0.68, 0.62 + r() * 0.38, 0.004 + r() * 0.004, 0.012 + r() * 0.01, '#141a1c', 0.8);
  },
};

const FIN_EXTRAS: Partial<Record<Species, (ctx: Ctx, c: SpeciesConfig, r: () => number) => void>> = {
  walleye(ctx) {
    // White tip on the lower tail lobe, dark blotch at the rear of the spiny dorsal
    ctx.fillStyle = '#f6f3ea';
    ctx.fillRect(FIN_U.tailLower[0] * W + W * 0.02, fy(1) - 2, W * 0.03, (fy(0.55) - fy(1)) + 2);
    ctx.fillStyle = 'rgba(20,16,8,0.85)';
    ctx.fillRect(FIN_U.dorsal[0] * W + W * 0.1, fy(0.7), W * 0.04, fy(0) - fy(0.7));
  },
  bluegill(ctx) {
    ctx.fillStyle = 'rgba(10,15,12,0.85)';
    ctx.fillRect(FIN_U.dorsal[1] * W - W * 0.06, fy(0.6), W * 0.05, fy(0) - fy(0.6));
  },
  northernPike(ctx, _c, r) {
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(30,20,10,0.6)';
      ctx.beginPath();
      ctx.ellipse(r() * W, fy(r()), 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  kingSalmon(ctx, _c, r) {
    // Black spots on both tail lobes and the dorsal fin
    ctx.fillStyle = 'rgba(15,18,20,0.75)';
    for (const reg of [FIN_U.tailUpper, FIN_U.tailLower, FIN_U.dorsal]) {
      for (let i = 0; i < 22; i++) {
        ctx.beginPath();
        ctx.ellipse((reg[0] + r() * (reg[1] - reg[0])) * W, fy(r()), 2.5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  muskellunge(ctx, _c, r) {
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = 'rgba(30,20,10,0.55)';
      ctx.beginPath();
      ctx.ellipse(r() * W, fy(r()), 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  lakeSturgeon(ctx) {
    ctx.fillStyle = '#a99f8b';
    ctx.fillRect(FIN_U.extra[0] * W, 0, (FIN_U.extra[1] - FIN_U.extra[0]) * W, fy(0) + 2);
  },
};

export function paintFish(c: SpeciesConfig, canvas?: HTMLCanvasElement): HTMLCanvasElement {
  const cv = canvas ?? document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const r = rng(c.id.length * 97 + c.id.charCodeAt(0));

  // Body gradient: back → side → belly
  const g = ctx.createLinearGradient(0, by(1), 0, by(0));
  g.addColorStop(0, c.colors.back);
  g.addColorStop(0.32, c.colors.back);
  g.addColorStop(0.52, c.colors.side);
  g.addColorStop(0.8, c.colors.belly);
  g.addColorStop(1, c.colors.belly);
  ctx.fillStyle = g;
  ctx.fillRect(0, by(1) - 4, W, H - by(1) + 4);

  // Soft mottling for a less CG look
  for (let i = 0; i < 220; i++) blob(ctx, r(), 0.2 + r() * 0.8, 0.01 + r() * 0.02, 0.03 + r() * 0.05, r() > 0.5 ? '#000' : '#fff', 0.035);

  MARKINGS[c.id]?.(ctx, c, r);

  // Fine scale texture + lateral line + gill cover
  if (c.id !== 'channelCatfish' && c.id !== 'lakeSturgeon') scales(ctx, r, 6, 0.08);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bx(0.2), by(0.72));
  ctx.quadraticCurveTo(bx(0.5), by(0.7), bx(0.8), by(0.55));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx(0.08), by(0.5), W * 0.13, -0.6, 0.7);
  ctx.stroke();

  // Fin strip
  ctx.clearRect(0, 0, W, fy(0) + 3);
  for (const reg of Object.values(FIN_U)) finRegion(ctx, reg, c.colors.fin, c.colors.finEdge);
  // translucent fin rays
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 5) {
    ctx.beginPath();
    ctx.moveTo(x, fy(0));
    ctx.lineTo(x, fy(1));
    ctx.stroke();
  }
  FIN_EXTRAS[c.id]?.(ctx, c, r);
  return cv;
}

const texCache = new Map<string, THREE.CanvasTexture>();

export function fishTexture(c: SpeciesConfig): THREE.CanvasTexture {
  const hit = texCache.get(c.id);
  if (hit) return hit;
  const t = new THREE.CanvasTexture(paintFish(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  texCache.set(c.id, t);
  return t;
}
