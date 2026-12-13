// SET-02 "Dapur bersama" of Kos Kotak (D:\Belajar\kos-kotak\BIBLE.md): mint plaster walls, cream floor tiles with
// grout, a window with sky + sunlight patch on the floor, water dispenser with a blue unbranded gallon, sticker
// fridge, duty roster board, counter + stove, wooden table + orange stools, wall clock. Textures are painted with
// Canvas2D (soft noise on plaster, grout lines, written props so the story reads without sound).
import * as THREE from "three";
import { plastic, rbox } from "./toy";
import { NOINK } from "./ink";
import { makeLights, Rig, LightPreset } from "./lights";

export const tex = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...rep);
  t.anisotropy = 8;
  return t;
};

export const rnd = (i: number) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

export const plaster = (base: string) => tex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = rnd(i) > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${0.04 + rnd(i + 9) * 0.05})`;
    g.fillRect(rnd(i + 1) * 512, rnd(i + 2) * 512, 2 + rnd(i + 3) * 10, 2 + rnd(i + 4) * 6);
  }
}, [3, 2]);

export const tiles = (base: string, grout: string, n = 4, px = 512) => tex(px, px, (g) => {
  const s = px / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = rnd(x * 7 + y * 13) * 10 - 5;
    g.fillStyle = base; g.fillRect(x * s, y * s, s, s);
    g.fillStyle = `rgba(${k > 0 ? 255 : 120},${k > 0 ? 250 : 110},${k > 0 ? 240 : 90},${Math.abs(k) / 120})`;
    g.fillRect(x * s, y * s, s, s);
  }
  g.strokeStyle = grout; g.lineWidth = 5;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, px); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(px, i * s); g.stroke(); }
});

export const label = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const t = tex(w, h, draw);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
};

export type KitchenSet = { root: THREE.Group; sun: THREE.DirectionalLight; gallon: THREE.Object3D; rig: Rig;
  /** light preset + the set's own night look (window sky, clouds, ceiling glow); never called = the day set as tuned */
  setLight: (p: LightPreset, to?: LightPreset, t?: number) => void };

export function makeKitchen(): KitchenSet {
  const root = new THREE.Group();
  const W = 5.2, D = 4.4, H = 2.5; // room: x -2.6..2.6, z -2.2..2.2
  const wall = new THREE.MeshStandardMaterial({ map: plaster("#a9c9b1"), roughness: 0.95 });
  const floorMat = new THREE.MeshStandardMaterial({ map: tiles("#eadfc4", "#cdbd9c"), roughness: 0.55 });
  (floorMat.map as THREE.Texture).repeat.set(W / 1.2, D / 1.2);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), floorMat);
  floor.position.y = -0.05; floor.receiveShadow = true; root.add(floor);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.95, emissive: "#8f8a80", emissiveIntensity: 0.55 }));
  ceil.position.y = H + 0.05; ceil.receiveShadow = true; root.add(ceil);

  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; root.add(b); return b;
  };
  // back wall (z = -2.2) with a window opening x 0.6..2.0, y 0.95..2.05
  const wz = -D / 2 - 0.05, wx0 = 0.6, wx1 = 2.0, wy0 = 0.95, wy1 = 2.05;
  box(wx0 + W / 2, H, 0.1, wall, (-W / 2 + wx0) / 2, H / 2, wz);
  box(W / 2 - wx1, H, 0.1, wall, (wx1 + W / 2) / 2, H / 2, wz);
  box(wx1 - wx0, wy0, 0.1, wall, (wx0 + wx1) / 2, wy0 / 2, wz);
  box(wx1 - wx0, H - wy1, 0.1, wall, (wx0 + wx1) / 2, (wy1 + H) / 2, wz);
  // window frame (wood) + mullion
  const wood = plastic("#8a5a3a", 0.7);
  for (const [w, h, x, y] of [[wx1 - wx0 + 0.1, 0.06, (wx0 + wx1) / 2, wy0], [wx1 - wx0 + 0.1, 0.06, (wx0 + wx1) / 2, wy1],
    [0.06, wy1 - wy0, wx0, (wy0 + wy1) / 2], [0.06, wy1 - wy0, wx1, (wy0 + wy1) / 2], [0.04, wy1 - wy0, (wx0 + wx1) / 2, (wy0 + wy1) / 2]] as const)
    box(w, h, 0.14, wood, x, y, wz);
  box(wx1 - wx0 + 0.16, 0.04, 0.22, wood, (wx0 + wx1) / 2, wy0 - 0.02, wz + 0.06); // sill
  // left and right walls, front wall behind the camera is left out (camera side)
  box(0.1, H, D, wall, -W / 2 - 0.05, H / 2, 0);
  box(0.1, H, D, wall, W / 2 + 0.05, H / 2, 0);
  // wall tiles (backsplash) on the back wall behind the counter
  const splash = new THREE.MeshStandardMaterial({ map: tiles("#e9dfc9", "#c9b998", 3), roughness: 0.4 });
  (splash.map as THREE.Texture).repeat.set(4, 1);
  box(2.2, 0.55, 0.02, splash, 1.4, 1.17, wz + 0.06).castShadow = false;
  // skirting
  box(W, 0.08, 0.02, plastic("#d9ceb6", 0.8), 0, 0.04, wz + 0.06);

  // outside: sky + a neighbour house, far behind the window (NOINK sky, inked house)
  const skyMat = new THREE.MeshBasicMaterial({ map: tex(16, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#5d9be0"); gr.addColorStop(1, "#cfe4f6"); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); }), fog: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), skyMat);
  sky.position.set(1.3, 2, -9); sky.layers.set(NOINK); root.add(sky);
  const cloudMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), cloudMat);
    c.scale.set(2.2, 0.7, 0.5); c.position.set(0.2 + i * 1.6, 3.1 + rnd(i) * 0.5, -8.5); c.layers.set(NOINK); root.add(c);
  }
  const house = box(2.6, 1.8, 2, plastic("#e8d8b8", 0.9), 2.4, 0.9, -6.2);
  house.castShadow = false;
  const roof = box(2.9, 0.12, 2.3, plastic("#c4613f", 0.7), 2.4, 1.85, -6.2); roof.rotation.x = 0.0; roof.castShadow = false;
  box(0.5, 0.6, 0.05, plastic("#7a9fc2", 0.3), 1.8, 1.0, -5.19).castShadow = false;
  const groundOut = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), plastic("#9cbf78", 1));
  groundOut.rotation.x = -Math.PI / 2; groundOut.position.set(1.3, 0.4, -6); groundOut.receiveShadow = true; root.add(groundOut);

  // dispenser + gallon (left back)
  const white = plastic("#eceae4", 0.45);
  const disp = new THREE.Group(); disp.position.set(-1.75, 0, -1.75); root.add(disp);
  disp.add(rbox(0.38, 0.95, 0.38, 0.03, white, 0, 0.475, 0));
  disp.add(rbox(0.3, 0.26, 0.04, 0.02, plastic("#d6d3cc", 0.5), 0, 0.65, 0.2));
  disp.add(rbox(0.05, 0.06, 0.06, 0.01, plastic("#d33a2c", 0.4), -0.06, 0.74, 0.22));
  disp.add(rbox(0.05, 0.06, 0.06, 0.01, plastic("#2c6fd3", 0.4), 0.06, 0.74, 0.22));
  const gallon = new THREE.Group(); gallon.position.set(0, 0.95, 0); disp.add(gallon);
  const gal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 28), new THREE.MeshStandardMaterial({ color: "#5aa0e6", roughness: 0.15, transparent: true, opacity: 0.72 }));
  gal.position.y = 0.23; gal.castShadow = true; gallon.add(gal);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.06, 16), gal.material); neck.position.y = 0.01; gallon.add(neck);
  disp.add(rbox(0.5, 0.06, 0.5, 0.02, wood, 0, 0.03, 0));

  // fridge with name stickers
  const fridge = new THREE.Group(); fridge.position.set(-1.05, 0, -1.85); root.add(fridge);
  fridge.add(rbox(0.62, 1.3, 0.55, 0.04, plastic("#b9bcbf", 0.35), 0, 0.65, 0));
  fridge.add(rbox(0.04, 0.3, 0.05, 0.015, plastic("#8f9396", 0.3), -0.25, 0.95, 0.29));
  const stick = label(256, 384, (g) => {
    g.clearRect(0, 0, 256, 384);
    const tags: [string, string, number, number][] = [["BAGAS", "#f6d36b", 30, 40], ["UCOK", "#9fd3f0", 120, 110], ["SARI", "#f3a8c8", 40, 190], ["JANGAN AMBIL\nPUNYA ORANG!", "#ffffff", 30, 270]];
    for (const [t, c, x, y] of tags) {
      const lines = t.split("\n");
      g.font = "bold 30px Arial";
      const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 20;
      g.fillStyle = c; g.fillRect(x, y, w, 40 * lines.length + 6);
      g.fillStyle = "#2a2a2a";
      lines.forEach((l, i) => g.fillText(l, x + 10, y + 34 + i * 40));
    }
  });
  stick.transparent = true;
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.75), stick); sp.position.set(0, 0.75, 0.281); sp.layers.set(NOINK); fridge.add(sp);

  // duty roster board on the back wall
  const board = label(512, 360, (g) => {
    g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, 512, 360);
    g.fillStyle = "#222"; g.font = "bold 44px Arial"; g.textAlign = "center"; g.fillText("JADWAL PIKET", 256, 58);
    const days = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT"], who = ["BAGAS", "UCOK", "SARI", "BAGAS", "UCOK"];
    g.font = "bold 26px Arial";
    days.forEach((d, i) => {
      g.fillStyle = i % 2 ? "#e2efdc" : "#cfe5c7"; g.fillRect(30, 80 + i * 52, 452, 48);
      g.fillStyle = "#333"; g.textAlign = "left"; g.fillText(d, 50, 113 + i * 52); g.textAlign = "right"; g.fillText(who[i], 462, 113 + i * 52);
    });
  });
  const bd = new THREE.Group(); bd.position.set(-0.2, 1.62, wz + 0.07); root.add(bd);
  bd.add(rbox(0.98, 0.7, 0.03, 0.01, plastic("#5a5a5a", 0.5), 0, 0, -0.01));
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.64), board); bp.position.z = 0.012; bd.add(bp);

  // wall clock (left wall)
  const clock = label(256, 256, (g) => {
    g.fillStyle = "#fff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
    g.lineWidth = 14; g.strokeStyle = "#2a2a2a"; g.stroke();
    g.fillStyle = "#2a2a2a"; g.font = "bold 30px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); }
    g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50 * Math.sin(-0.5), 128 - 50 * Math.cos(-0.5)); g.stroke(); // 23:00 hour hand
    g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 40); g.stroke();
  });
  const ck = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), clock); ck.position.set(-W / 2 + 0.01, 1.85, -0.6); ck.rotation.y = Math.PI / 2; root.add(ck);

  // counter + stove + sink (right back), table + stools (right front)
  const counterTop = plastic("#e2d6bd", 0.5);
  box(2.2, 0.08, 0.62, counterTop, 1.4, 0.84, -1.85);
  box(2.1, 0.8, 0.56, plastic("#d8ccb2", 0.8), 1.4, 0.4, -1.88);
  const stove = new THREE.Group(); stove.position.set(0.85, 0.88, -1.85); root.add(stove);
  stove.add(rbox(0.6, 0.08, 0.36, 0.02, plastic("#34363a", 0.4), 0, 0.04, 0));
  for (const x of [-0.15, 0.15]) stove.add(rbox(0.14, 0.03, 0.14, 0.02, plastic("#111", 0.6), x, 0.09, 0));
  box(0.5, 0.04, 0.36, plastic("#c9cdd0", 0.2), 1.75, 0.885, -1.85);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.12, 20), plastic("#e8573c", 0.5)); pot.position.set(2.2, 0.94, -1.8); pot.castShadow = true; root.add(pot);
  const table = new THREE.Group(); table.position.set(1.55, 0, 0.35); root.add(table);
  table.add(rbox(1.2, 0.07, 0.75, 0.02, plastic("#b07a48", 0.7), 0, 0.74, 0));
  for (const [x, z] of [[-0.52, -0.3], [0.52, -0.3], [-0.52, 0.3], [0.52, 0.3]]) table.add(rbox(0.07, 0.72, 0.07, 0.01, plastic("#8a5a3a", 0.7), x, 0.36, z));
  for (const [x, z] of [[1.0, -0.4], [2.05, 0.6]]) {
    const st = new THREE.Group(); st.position.set(x, 0, z); root.add(st);
    st.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 24), plastic("#e8743a", 0.5)).translateY(0.46));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6; st.add(rbox(0.035, 0.44, 0.035, 0.01, plastic("#9aa0a6", 0.3), Math.cos(a) * 0.12, 0.22, Math.sin(a) * 0.12)); }
  }
  // gas cylinder under the counter
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 24), plastic("#e2632f", 0.4)); gas.position.set(0.55, 0.21, -1.35); gas.castShadow = true; root.add(gas);
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.mask !== 1 << NOINK) { o.castShadow ||= false; o.receiveShadow = true; } });

  // light: preset rig (lights.ts). Day = the values this set was tuned with in the 5 s look test (sun through the
  // back window, warm sky fill, cool fill from the camera side); night presets come in through the same window.
  const back: [number, number, number] = [2.8, 5.2, -7.1];
  const rig = makeLights({ target: [-0.3, 0, 0.5], bounds: 4, lampAt: [0.2, 2.3, -0.2], fillFrom: [-1.5, 2.4, 4], dist: 7, override: {
    siang: { sun: ["#ffe2b8", 5.2], sunFrom: back, sky: "#fbf1df", ground: "#c2ac86", hemi: 2.0, fill: ["#dfe8f2", 0.9] },
    sore: { sunFrom: [4.5, 2.6, -6.5] }, malam: { sunFrom: back }, bohlam: { sunFrom: back }, neon: { sunFrom: back } } });
  root.add(rig.group);
  const sun = rig.sun;
  const daySky = skyMat.map, skies = new Map<string, THREE.Texture>();
  const ceilMat = ceil.material as THREE.MeshStandardMaterial;
  const setLight = (p: LightPreset, to?: LightPreset, t?: number) => {
    const s = rig.set(p, to, t);
    if (!s.night) { skyMat.map = daySky; cloudMat.color.set("#ffffff"); ceilMat.emissive.set("#8f8a80"); return; }
    const k = s.skyTop + s.skyBottom;
    if (!skies.has(k)) skies.set(k, tex(16, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, s.skyTop); gr.addColorStop(1, s.skyBottom); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); }));
    skyMat.map = skies.get(k)!; cloudMat.color.set("#33426e"); ceilMat.emissive.set("#2a3560"); // the old night kitchen's values
  };
  return { root, sun, gallon, rig, setLight };
}
