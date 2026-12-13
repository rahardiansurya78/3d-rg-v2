// Painted Canvas2D textures for toy sets (counterpart of cartoon-3d-short paint.ts, simplified to the soft "toy" look:
// flat base colour, gentle tonal noise, dark seams painted in as tints, no photo detail). Every pattern is a pure
// function of its arguments (seeded rnd, no Math.random) so parallel renders are identical.
// Usage: new THREE.MeshStandardMaterial({ map: wood("#b07a48"), roughness: 0.7 }), then map.repeat.set(u, v) for size.
import * as THREE from "three";
import { tex, rnd } from "./set";

const shade = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  const h = { h: 0, s: 0, l: 0 };
  c.getHSL(h);
  return `#${c.setHSL(h.h, h.s, Math.max(0, Math.min(1, h.l * k))).getHexString()}`;
};
const noise = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a0: number, seed: number) => {
  const a = a0 * 1.8; n = Math.round(n * 2); // look v2: denser surface detail (reference tekstur_detail 1.54 vs ours 0.92)
  for (let i = 0; i < n; i++) {
    const v = rnd(i + seed) > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${a * (0.5 + rnd(i + seed + 7))})`;
    g.fillRect(rnd(i + seed + 1) * w, rnd(i + seed + 2) * h, 2 + rnd(i + seed + 3) * 8, 2 + rnd(i + seed + 4) * 5);
  }
};

/** wooden planks: n boards per tile, soft grain lines, dark gaps; repeat along the boards */
export const wood = (base = "#b07a48", n = 4, seed = 1) => tex(512, 512, (g) => {
  const s = 512 / n;
  for (let b = 0; b < n; b++) {
    g.fillStyle = shade(base, 0.92 + rnd(b + seed) * 0.16); g.fillRect(0, b * s, 512, s);
    for (let k = 0; k < 7; k++) { // grain
      g.strokeStyle = `rgba(60,30,10,${0.06 + rnd(b * 9 + k + seed) * 0.06})`; g.lineWidth = 2;
      g.beginPath(); const y = b * s + (k + 0.5) * s / 7;
      g.moveTo(0, y); for (let x = 0; x <= 512; x += 64) g.lineTo(x, y + Math.sin((x / 512) * 6.28 * (1 + rnd(k + b)) + k) * 3); g.stroke();
    }
    if (rnd(b + seed + 3) > 0.4) { g.fillStyle = "rgba(60,30,10,.18)"; g.beginPath(); g.ellipse(80 + rnd(b) * 350, b * s + s / 2, 12, 5, 0, 0, 6.28); g.fill(); } // knot
    g.fillStyle = "rgba(40,20,10,.45)"; g.fillRect(0, b * s, 512, 3); // gap between boards
  }
}, [1, 1]);

/** woven cloth: two-colour check (sarung / kemeja) or stripes, soft weave noise */
export const fabric = (a = "#2f6b9e", b = "#e8e2d0", kind: "kotak" | "garis" = "kotak", seed = 2) => tex(256, 256, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  g.fillStyle = b; g.globalAlpha = 0.55;
  for (let i = 0; i < 8; i++) {
    if (i % 2) { g.fillRect(i * 32, 0, 14, 256); if (kind === "kotak") g.fillRect(0, i * 32, 256, 14); }
  }
  g.globalAlpha = 1;
  for (let y = 0; y < 256; y += 3) { g.fillStyle = `rgba(0,0,0,${0.03 + (y % 6 ? 0 : 0.03)})`; g.fillRect(0, y, 256, 1); } // weave
  noise(g, 256, 256, 600, 0.03, seed);
}, [2, 2]);

/** brick wall: running bond, slightly varied bricks, light mortar */
export const brick = (base = "#b5563a", mortar = "#d9cbb4", seed = 3) => tex(512, 512, (g) => {
  g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
  const bw = 128, bh = 48, m = 8;
  for (let r = 0; r * bh < 512; r++) for (let c = -1; c * bw < 512; c++) {
    const x = c * bw + (r % 2 ? bw / 2 : 0), y = r * bh;
    g.fillStyle = shade(base, 0.85 + rnd(r * 13 + c + seed) * 0.3);
    g.fillRect(x + m / 2, y + m / 2, bw - m, bh - m);
  }
  noise(g, 512, 512, 1500, 0.04, seed);
}, [2, 2]);

/** clay roof tiles (genteng): overlapping rows with a dark shadow line under each row */
export const roofTile = (base = "#c4613f", seed = 4) => tex(512, 512, (g) => {
  const rows = 8, cols = 4, h = 512 / rows, w = 512 / cols;
  g.fillStyle = shade(base, 0.55); g.fillRect(0, 0, 512, 512); // gaps read as deep shadow, never black
  for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
    const x = c * w + (r % 2 ? w / 2 : 0), y = r * h;
    const grd = g.createLinearGradient(x, 0, x + w, 0); // rounded tile: lit crown, darker flanks
    grd.addColorStop(0, shade(base, 0.82)); grd.addColorStop(0.45, shade(base, 1.12 + rnd(r * 7 + c + seed) * 0.08)); grd.addColorStop(1, shade(base, 0.78));
    g.fillStyle = grd; g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + w - 2, y); g.lineTo(x + w - 2, y + h - 10);
    g.quadraticCurveTo(x + w / 2, y + h + 6, x + 2, y + h - 10); g.closePath(); g.fill();
  }
  for (let r = 1; r < rows; r++) { g.fillStyle = "rgba(60,20,10,.28)"; g.fillRect(0, r * h, 512, 3); }
}, [2, 2]);

/** asphalt road: dark grey with aggregate speckles, faint patches, optional painted edge line */
export const asphalt = (base = "#4a4b4f", line = true, seed = 5) => tex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(0,0,0,${0.025 + rnd(i + seed) * 0.03})`; g.beginPath(); g.ellipse(rnd(i + seed + 1) * 512, rnd(i + seed + 2) * 512, 90 + rnd(i) * 80, 60 + rnd(i + 3) * 40, rnd(i + 4) * 3, 0, 6.28); g.fill(); } // faint repairs
  for (let i = 0; i < 5000; i++) { const v = rnd(i + seed * 31) > 0.5 ? 200 : 20; g.fillStyle = `rgba(${v},${v},${v},${0.08 + rnd(i + 5) * 0.1})`; g.fillRect(rnd(i + 11) * 512, rnd(i + 12) * 512, 1 + rnd(i + 13) * 2, 1 + rnd(i + 14) * 2); }
  if (line) { g.fillStyle = "rgba(240,236,220,.85)"; g.fillRect(452, 0, 18, 512); }
}, [1, 1]);
