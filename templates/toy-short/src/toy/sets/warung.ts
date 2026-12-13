// Test set "Warung kelontong" (skill test, 9 Dec 2026): a small roadside shop front by day. Back wall with stocked
// shelves at z = -2.0, a wooden counter with snack jars across the shop (z -1.15..-0.85, x -0.9..0.9), tin awning on two
// posts, hanging sachet strips, a price board on the back wall (the written prop of the scene), concrete forecourt in
// front where customers stand, street + sky behind the camera side is left open. Built wider than a 9:16 frame.
import * as THREE from "three";
import { plastic, rbox } from "../toy";
import { NOINK } from "../ink";
import { tex, rnd, plaster, label } from "../set";
import { makeLights, LightPreset, Rig } from "../lights";

export type WarungSet = { root: THREE.Group; rig: Rig; priceBoard: THREE.Object3D; setLight: (p: LightPreset, to?: LightPreset, t?: number) => void };

/** price board: the old price crossed out, the new one in red (readable without sound) */
const priceBoard = () => label(512, 384, (g) => {
  g.fillStyle = "#1f3a2c"; g.fillRect(0, 0, 512, 384); // chalkboard
  g.strokeStyle = "#c9a56a"; g.lineWidth = 16; g.strokeRect(8, 8, 496, 368);
  g.fillStyle = "#f4f1e6"; g.textAlign = "center"; g.font = "bold 64px Arial";
  g.fillText("ES TEH", 256, 104);
  g.font = "bold 82px Arial"; g.fillText("3RB", 150, 226);
  g.strokeStyle = "#f4f1e6"; g.lineWidth = 9; g.beginPath(); g.moveTo(66, 236); g.lineTo(236, 176); g.stroke(); // crossed out
  g.fillStyle = "#ff5a4a"; g.font = "bold 100px Arial"; g.fillText("5RB", 368, 236);
  g.fillStyle = "#f4f1e6"; g.font = "bold 40px Arial"; g.fillText("MULAI HARI INI", 256, 320);
});

export function makeWarung(): WarungSet {
  const root = new THREE.Group();
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; root.add(b); return b;
  };
  const wood = plastic("#8a5a3a", 0.7), woodLight = plastic("#b9844f", 0.65);

  // ground: concrete forecourt with soft noise, a strip of asphalt far in front
  const concrete = new THREE.MeshStandardMaterial({ map: tex(512, 512, (g) => {
    g.fillStyle = "#cfc8b8"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++) { const v = rnd(i) > 0.5 ? 255 : 60; g.fillStyle = `rgba(${v},${v},${v},${0.03 + rnd(i + 5) * 0.04})`; g.fillRect(rnd(i + 1) * 512, rnd(i + 2) * 512, 2 + rnd(i + 3) * 8, 2 + rnd(i + 4) * 8); }
    g.strokeStyle = "rgba(90,80,70,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 256); g.lineTo(512, 256); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
  }, [4, 3]), roughness: 0.9 });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(9, 0.1, 7), concrete);
  ground.position.set(0, -0.05, 0.6); ground.receiveShadow = true; root.add(ground);

  // shop: back wall (warm yellow plaster), side walls, floor step under the shop
  const wall = new THREE.MeshStandardMaterial({ map: plaster("#e9cf87"), roughness: 0.95 });
  box(3.6, 2.3, 0.1, wall, 0, 1.15, -2.05);
  box(0.1, 2.3, 1.3, wall, -1.8, 1.15, -1.45);
  box(0.1, 2.3, 1.3, wall, 1.8, 1.15, -1.45);
  box(3.6, 0.06, 1.3, plastic("#a99f8c", 0.9), 0, 0.03, -1.45); // shop floor step

  // shelves on the back wall, stocked with coloured boxes, bottles and jars
  for (const y of [0.55, 0.95, 1.35]) {
    box(2.8, 0.04, 0.32, woodLight, 0, y, -1.86);
    let x = -1.32;
    let i = Math.round(y * 100);
    while (x < 1.3) {
      const w = 0.1 + rnd(i) * 0.14, h = 0.14 + rnd(i + 1) * 0.16;
      const col = ["#e04b3a", "#f2b632", "#3a8fd6", "#5fb36a", "#f07fb0", "#ffffff", "#8c5bd6"][Math.floor(rnd(i + 2) * 7)];
      if (rnd(i + 3) > 0.7) {
        const bt = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.3, w * 0.3, h + 0.06, 14), plastic(col, 0.3));
        bt.position.set(x + w / 2, y + 0.02 + (h + 0.06) / 2, -1.84); bt.castShadow = true; root.add(bt);
      } else root.add(rbox(w, h, 0.18, 0.015, plastic(col, 0.55), x + w / 2, y + 0.02 + h / 2, -1.84));
      x += w + 0.025; i += 7;
    }
  }
  box(2.9, 1.2, 0.04, wood, 0, 1.0, -2.0).castShadow = false; // shelf back board
  for (const x of [-1.42, 1.42]) box(0.05, 1.2, 0.34, wood, x, 1.0, -1.86);

  // price board on the back wall, above the shelves and left of centre (behind the shopkeeper's shoulder)
  const pb = new THREE.Group(); pb.position.set(-0.62, 1.95, -1.99); root.add(pb); // clear of the top-shelf stock
  pb.add(rbox(0.66, 0.5, 0.03, 0.01, wood, 0, 0, -0.012));
  const pbp = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), priceBoard()); pbp.position.z = 0.01; pbp.layers.set(NOINK); pb.add(pbp);

  // counter: wooden base + top, glass jars of crackers with red lids, a calculator, a stack of cups
  box(1.8, 0.58, 0.3, wood, 0, 0.29, -1.0);
  box(1.9, 0.05, 0.4, woodLight, 0, 0.6, -1.0);
  for (const [x, c] of [[-0.6, "#f2d38a"], [-0.32, "#e8a05c"], [0.55, "#f6e7b8"]] as const) {
    const jar = new THREE.Group(); jar.position.set(x, 0.625, -1.02); root.add(jar);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 20), new THREE.MeshStandardMaterial({ color: "#dfeff3", roughness: 0.1, transparent: true, opacity: 0.45 }));
    glass.position.y = 0.12; jar.add(glass);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.17, 16), plastic(c, 0.8)); fill.position.y = 0.09; jar.add(fill);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 20), plastic("#d8362c", 0.4)); lid.position.y = 0.26; lid.castShadow = true; jar.add(lid);
  }
  root.add(rbox(0.14, 0.03, 0.18, 0.01, plastic("#2f3236", 0.4), 0.2, 0.64, -0.98));
  for (let k = 0; k < 4; k++) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 14), plastic("#f4f4f0", 0.3)); cup.position.set(0.82, 0.675 + k * 0.025, -1.08); root.add(cup); }

  // awning: two posts + sloped tin roof + fascia with the shop sign; sachet strips hang from the fascia
  for (const x of [-1.75, 1.75]) box(0.08, 2.15, 0.08, wood, x, 1.07, -0.6);
  const tin = new THREE.MeshStandardMaterial({ map: tex(256, 64, (g) => { for (let x = 0; x < 256; x += 16) { g.fillStyle = (x / 16) % 2 ? "#9fb0b8" : "#b9c8ce"; g.fillRect(x, 0, 16, 64); } }, [6, 1]), roughness: 0.5, metalness: 0.2 });
  const roof = box(3.9, 0.04, 1.75, tin, 0, 2.28, -1.25); roof.rotation.x = -0.12;
  const sign = label(1024, 160, (g) => {
    g.fillStyle = "#2c6e9e"; g.fillRect(0, 0, 1024, 160);
    g.fillStyle = "#ffffff"; g.font = "bold 92px Arial"; g.textAlign = "center"; g.fillText("WARUNG BU SUMI", 512, 112);
  });
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.26, 0.04), sign); fascia.position.set(0, 2.1, -0.4); root.add(fascia);
  const sachet = (i: number) => ["#e8452f", "#f6c230", "#2f8fe0", "#40b15c"][i % 4];
  for (let s = 0; s < 6; s++) {
    const x = -1.45 + s * 0.58 + (s > 2 ? 0.0 : 0);
    if (Math.abs(x) < 0.3) continue; // keep the middle clear for faces
    for (let k = 0; k < 4; k++) {
      const p = rbox(0.12, 0.15, 0.01, 0.005, plastic(sachet(s + k), 0.4), x, 1.88 - k * 0.16, -0.42);
      p.rotation.z = (rnd(s * 9 + k) - 0.5) * 0.15; root.add(p);
    }
  }

  // sky + neighbouring walls far behind (seen past the shop sides in the wide shots)
  const skyTex = (top: string, bottom: string) => tex(16, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); });
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex("#5d9be0", "#d3e7f7"), fog: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), skyMat);
  sky.position.set(0, 3, -7); sky.layers.set(NOINK); root.add(sky);
  box(2.4, 1.9, 0.2, plastic("#d7d0c0", 0.9), -3.2, 0.95, -2.6).castShadow = false;
  box(2.6, 2.2, 0.2, plastic("#c9dfe0", 0.9), 3.3, 1.1, -2.8).castShadow = false;
  const plant = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), plastic("#4f9a4a", 0.8)); plant.position.set(2.25, 0.42, -1.1); plant.castShadow = true; root.add(plant);
  root.add(rbox(0.36, 0.3, 0.36, 0.03, plastic("#c4613f", 0.7), 2.25, 0.15, -1.1));

  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.mask !== 1 << NOINK) (o as THREE.Mesh).receiveShadow = true; });

  // light: preset rig (lights.ts); a bulb hangs under the awning for the night presets
  const rig = makeLights({ target: [0, 0, -1], bounds: 4, lampAt: [0.15, 1.95, -0.75], dist: 6 });
  root.add(rig.group);
  // the bulb itself: cord + glass, glowing only when the preset turns the lamp on (NOINK so it stays a soft blob)
  root.add(rbox(0.012, 0.18, 0.012, 0.004, plastic("#222", 0.6), 0.15, 2.07, -0.75));
  const bulbMat = new THREE.MeshStandardMaterial({ color: "#fff3d6", emissive: "#ffcf8a", emissiveIntensity: 0, roughness: 0.3 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bulbMat); bulb.position.set(0.15, 1.96, -0.75); root.add(bulb);
  const skies = new Map<string, THREE.Texture>();
  const setLight = (p: LightPreset, to?: LightPreset, t?: number) => {
    const s = rig.set(p, to, t);
    const k = s.skyTop + s.skyBottom;
    if (!skies.has(k)) skies.set(k, skyTex(s.skyTop, s.skyBottom));
    skyMat.map = skies.get(k)!;
    bulbMat.emissive.copy(rig.lamp.color); bulbMat.emissiveIntensity = rig.lamp.intensity > 0 ? 2.5 : 0;
  };
  setLight("siang");
  return { root, rig, priceBoard: pb, setLight };
}
