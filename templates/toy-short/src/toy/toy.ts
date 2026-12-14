// Blocky toy figures (reference: references/reports/visual_style.md §1): every part a rounded box, ~2.3 heads tall,
// mitten hands, face = a Canvas2D texture on the front of the head (eyes, brows, mouth, blush), drawn only when the
// expression / mouth / blink state changes. Joints are plain Groups so shots can pose them per frame.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { NOINK } from "./ink";

export type Expr = "neutral" | "stern" | "smug" | "surprised" | "worried"
  // added 10 Dec 2026 (comedy needs more reactions): tertawa, menangis, curiga, lega, malu, ngantuk, marah besar
  | "laugh" | "cry" | "suspicious" | "relieved" | "shy" | "sleepy" | "angry";
export type Mouth = 0 | 1 | 2; // closed, half, open (lip flap)

export type ToySpec = {
  skin: string;
  hair: "spiky" | "rollers" | "bun" | "bowl" | "ponytail" | "long" | "bald";
  apron?: string; // apron colour over the top (front panel + neck strap)
  hairColor: string;
  top: string; // shirt / dress colour
  topPattern?: "flowers";
  dress?: boolean; // dress reaches the knees (no shorts)
  bottom: string; // shorts colour
  sandal: string;
  browColor?: string;
  // ---- costume library (14 Dec 2026). All optional: a spec without them builds exactly the figure it built before.
  headwear?: { kind: "hijab" | "peci" | "cap"; color: string }; // hijab hides the hair and drapes over the shoulders
  glasses?: { kind: "round" | "square"; color?: string };
  face?: { mustache?: string; beard?: string; wrinkles?: boolean; mole?: [number, number] }; // drawn on the face texture; mole = canvas px (512²)
  skirt?: "long";   // long skirt / sarung to the ankles (dress colour if dress, else `bottom`); the legs swing inside it
  pants?: boolean;   // long trousers to the ankle in the `bottom` colour (instead of shorts + bare legs)
  sleeves?: "long";  // long sleeves in the `top` colour down to the wrist
  collar?: string;   // shirt collar + button placket (kemeja / seragam) in this colour
  build?: "slim" | "stout"; // narrower / wider body
  scale?: number;    // whole figure (child ±0.8; eyes then sit at ±0.8 m instead of 1.0 m)
};

export type Toy = {
  root: THREE.Group;
  hips: THREE.Group; torso: THREE.Group; head: THREE.Group;
  shoulderL: THREE.Group; elbowL: THREE.Group; shoulderR: THREE.Group; elbowR: THREE.Group;
  handL: THREE.Group; handR: THREE.Group;
  legL: THREE.Group; legR: THREE.Group;
  kneeL: THREE.Group; kneeR: THREE.Group; // knee joints (read-only use): bend them with knees()
  /** bend the knees (rad, > 0 = shin back like a real knee); 0 = straight one-piece legs. Pure per frame: call every frame. */
  knees: (left: number, right?: number) => void;
  face: (e: Expr, m: Mouth, blink: number) => void;
};

const mats = new Map<string, THREE.MeshStandardMaterial>();
export const plastic = (c: string, rough = 0.62) => {
  const k = c + rough;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 }));
  return mats.get(k)!;
};

export const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * 0.999), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

const at = (parent: THREE.Object3D, x: number, y: number, z: number) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};

function flowerTexture(base: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const pts = [[40, 40], [150, 70], [220, 170], [80, 150], [180, 230], [20, 230], [120, 10]];
  for (const [x, y] of pts) {
    g.fillStyle = "#e9dcf2";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.beginPath(); g.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "#e7b45c"; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

// ---- face -------------------------------------------------------------------------------------------------
const FW = 512, FH = 512;
const NEW_EXPR = new Set<Expr>(["laugh", "cry", "suspicious", "relieved", "shy", "sleepy", "angry"]);

/** the seven newer expressions; the five original ones keep their exact drawing in drawFace below */
function drawFaceNew(g: CanvasRenderingContext2D, e: Expr, m: Mouth, blink: number, brow: string) {
  g.clearRect(0, 0, FW, FH);
  const ink = "#1d1518";
  // blush: shy / laugh glow, angry flushes red, sleepy pale
  const blush = { laugh: 0.5, cry: 0.4, suspicious: 0.25, relieved: 0.35, shy: 0.75, sleepy: 0.2, angry: 0.55 }[e as string] ?? 0.35;
  g.fillStyle = e === "angry" ? `rgba(225,70,60,${blush})` : `rgba(235,110,110,${blush})`;
  for (const x of [150, 362]) { g.beginPath(); g.ellipse(x, 300, e === "shy" ? 44 : 34, e === "shy" ? 26 : 20, 0, 0, Math.PI * 2); g.fill(); }
  if (e === "shy") { g.strokeStyle = "rgba(200,70,70,.6)"; g.lineWidth = 4; for (const x of [130, 150, 170, 342, 362, 382]) { g.beginPath(); g.moveTo(x, 288); g.lineTo(x - 8, 312); g.stroke(); } }
  // eyes
  const open = Math.max(0.08, 1 - blink);
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = "round";
  for (const [x, side] of [[190, 1], [322, -1]] as const) {
    if (e === "laugh" || e === "relieved") { // closed happy arcs: laugh = ^ ^, relieved = soft downward curves
      g.lineWidth = 11; g.beginPath();
      if (e === "laugh") { g.moveTo(x - 22, 255); g.quadraticCurveTo(x, 222, x + 22, 255); }
      else { g.moveTo(x - 22, 240); g.quadraticCurveTo(x, 262, x + 22, 240); }
      g.stroke(); continue;
    }
    const h = { cry: 34, suspicious: 18, shy: 34, sleepy: 14, angry: 26 }[e as string] ?? 38;
    const dx = e === "shy" ? -10 : e === "suspicious" ? 8 * side : 0; // shy looks away, suspicious side-eye
    g.beginPath(); g.ellipse(x + dx, 245, 20, h * open, 0, 0, Math.PI * 2); g.fill();
    if (e === "sleepy" || e === "suspicious") { // heavy upper lid: flat cut across the top of the eye
      g.fillStyle = "rgba(0,0,0,0)"; g.save(); g.globalCompositeOperation = "destination-out";
      g.fillRect(x - 30, 245 - h - 4, 60, h * (e === "sleepy" ? 0.9 : 0.7)); g.restore(); g.fillStyle = ink;
      g.lineWidth = 7; g.beginPath(); g.moveTo(x - 24 + dx, 245 - h * (e === "sleepy" ? 0.1 : 0.3)); g.lineTo(x + 24 + dx, 245 - h * (e === "sleepy" ? 0.1 : 0.3)); g.stroke();
    }
    if (open > 0.5 && e !== "sleepy") { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + dx + 7, 245 - h * 0.45, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = ink; }
    if (e === "cry") { // tears: a wet line under each eye running down the cheek
      g.fillStyle = "rgba(110,180,240,.9)"; g.beginPath(); g.roundRect(x - 10, 268, 20, 90, 10); g.fill();
      g.beginPath(); g.ellipse(x, 360, 13, 16, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = ink;
    }
  }
  // brows: [tilt, y] per eye (left eye, right eye); suspicious = one up one down
  const B: Record<string, [number, number, number, number]> = {
    laugh: [-0.15, 168, -0.15, 168], cry: [-0.42, 176, -0.42, 176], suspicious: [0.3, 196, -0.18, 160],
    relieved: [-0.2, 172, -0.2, 172], shy: [-0.28, 176, -0.28, 176], sleepy: [-0.12, 196, -0.12, 196], angry: [0.52, 200, 0.52, 200],
  };
  const [t1, y1, t2, y2] = B[e];
  g.fillStyle = brow;
  for (const [x, t, y, sgn] of [[190, t1, y1, 1], [322, t2, y2, -1]] as const) {
    g.save(); g.translate(x, y); g.rotate(t * sgn); g.beginPath(); g.roundRect(-38, -10, 76, e === "angry" ? 24 : 20, 10); g.fill(); g.restore();
  }
  if (e === "angry") { // cartoon anger mark on the forehead
    g.strokeStyle = "#c83a32"; g.lineWidth = 7;
    for (const [ax, ay] of [[390, 120], [404, 134]] as const) { g.beginPath(); g.moveTo(ax - 14, ay); g.quadraticCurveTo(ax, ay - 6, ax + 14, ay); g.stroke(); }
  }
  // mouth (m > 0 = talking: generic open mouth, bigger for laugh / angry)
  g.strokeStyle = "#3a1f1f"; g.fillStyle = "#4a1d22"; g.lineWidth = 9; g.lineCap = "round";
  if (e === "laugh") { // wide open D-mouth even when not talking
    const h = m === 2 ? 44 : 34;
    g.beginPath(); g.moveTo(206, 322); g.quadraticCurveTo(256, 322, 306, 322); g.quadraticCurveTo(300, 322 + h * 1.6, 256, 322 + h * 1.6); g.quadraticCurveTo(212, 322 + h * 1.6, 206, 322); g.fill();
    g.fillStyle = "#d9737a"; g.beginPath(); g.ellipse(256, 322 + h * 1.15, 26, h * 0.4, 0, 0, Math.PI * 2); g.fill();
    return;
  }
  if (m > 0) {
    const h = (m === 1 ? 14 : 26) * (e === "angry" ? 1.25 : 1);
    g.beginPath(); g.ellipse(256, 340, e === "angry" ? 34 : 26, h, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#d9737a"; g.beginPath(); g.ellipse(256, 340 + h * 0.45, 16, h * 0.4, 0, 0, Math.PI * 2); g.fill();
    return;
  }
  g.beginPath();
  if (e === "cry") { g.moveTo(222, 350); g.quadraticCurveTo(239, 330, 256, 346); g.quadraticCurveTo(273, 330, 290, 350); } // wobbly frown
  else if (e === "suspicious") { g.moveTo(232, 338); g.lineTo(282, 330); }                                              // flat, one side up
  else if (e === "relieved") g.arc(256, 314, 30, 0.2 * Math.PI, 0.8 * Math.PI);                                      // small content smile
  else if (e === "shy") { g.moveTo(232, 338); g.quadraticCurveTo(244, 330, 256, 338); g.quadraticCurveTo(268, 346, 280, 338); } // wavy
  else if (e === "sleepy") g.ellipse(256, 342, 10, 13, 0, 0, Math.PI * 2);                                            // small "o" (yawn)
  else if (e === "angry") { g.moveTo(222, 350); g.quadraticCurveTo(256, 318, 290, 350); }                             // deep frown
  g.stroke();
}

function drawFace(g: CanvasRenderingContext2D, e: Expr, m: Mouth, blink: number, brow: string) {
  if (NEW_EXPR.has(e)) return drawFaceNew(g, e, m, blink, brow);
  g.clearRect(0, 0, FW, FH);
  // blush
  g.fillStyle = "rgba(235,110,110,0.35)";
  for (const x of [150, 362]) { g.beginPath(); g.ellipse(x, 300, 34, 20, 0, 0, Math.PI * 2); g.fill(); }
  // eyes
  const eyeH = e === "surprised" ? 46 : e === "smug" ? 22 : 38;
  const open = Math.max(0.08, 1 - blink);
  for (const x of [190, 322]) {
    g.fillStyle = "#1d1518";
    g.beginPath(); g.ellipse(x, 245, e === "surprised" ? 24 : 20, eyeH * open, 0, 0, Math.PI * 2); g.fill();
    if (open > 0.5) {
      g.fillStyle = "#ffffff";
      g.beginPath(); g.arc(x + 7, 245 - eyeH * 0.45, 6, 0, Math.PI * 2); g.fill();
    }
  }
  // brows: thick rounded bars, angle = the main expression tool
  const tilt = { neutral: 0, stern: 0.32, smug: -0.12, surprised: -0.05, worried: -0.32 }[e];
  const by = e === "surprised" ? 160 : e === "stern" ? 190 : 180;
  g.fillStyle = brow;
  for (const [x, s] of [[190, 1], [322, -1]] as const) {
    g.save(); g.translate(x, by); g.rotate(tilt * s);
    g.beginPath(); g.roundRect(-38, -10, 76, 20, 10); g.fill(); g.restore();
  }
  // mouth
  g.strokeStyle = "#3a1f1f"; g.fillStyle = "#4a1d22"; g.lineWidth = 9; g.lineCap = "round";
  if (m === 0) {
    g.beginPath();
    if (e === "smug" || e === "neutral") g.arc(256, 318, 34, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (e === "worried" || e === "stern") { g.moveTo(228, 338); g.quadraticCurveTo(256, 326, 284, 338); }
    else g.ellipse(256, 340, 12, 16, 0, 0, Math.PI * 2);
    g.stroke();
  } else {
    const h = m === 1 ? 14 : 26;
    g.beginPath(); g.ellipse(256, 340, 26, h, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#d9737a"; g.beginPath(); g.ellipse(256, 340 + h * 0.45, 16, h * 0.4, 0, 0, Math.PI * 2); g.fill();
  }
}

/** per-character marks on top of any expression: wrinkles (age), mole, mustache, beard (beard opens with the mouth) */
function drawExtras(g: CanvasRenderingContext2D, x: NonNullable<ToySpec["face"]>, m: Mouth) {
  g.lineCap = "round";
  if (x.wrinkles) {
    g.strokeStyle = "rgba(90,50,40,.45)"; g.lineWidth = 4;
    for (const [cx, sd] of [[190, -1], [322, 1]] as const) for (const dy of [-8, 6]) { g.beginPath(); g.moveTo(cx + 34 * sd, 240 + dy); g.lineTo(cx + 50 * sd, 236 + dy * 1.6); g.stroke(); }
    for (const dy of [0, 12]) { g.beginPath(); g.moveTo(222, 122 + dy); g.quadraticCurveTo(256, 114 + dy, 290, 122 + dy); g.stroke(); } // forehead
  }
  if (x.mole) { g.fillStyle = "#3a2320"; g.beginPath(); g.arc(x.mole[0], x.mole[1], 7, 0, Math.PI * 2); g.fill(); }
  if (x.beard) { g.fillStyle = x.beard; g.beginPath(); g.ellipse(256, m ? 420 : 404, 70, 40, 0, 0, Math.PI * 2); g.fill(); }
  if (x.mustache) {
    g.fillStyle = x.mustache;
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(256 + 26 * sd, 302, 30, 11, 0.18 * sd, 0, Math.PI * 2); g.fill(); }
  }
}

// ---- figure -------------------------------------------------------------------------------------------------
export function makeToy(s: ToySpec): Toy {
  const root = new THREE.Group();
  const skin = plastic(s.skin, 0.55);
  const hair = plastic(s.hairColor, 0.42);
  const topMat = s.topPattern
    ? new THREE.MeshStandardMaterial({ map: flowerTexture(s.top), roughness: 0.7 })
    : plastic(s.top, 0.72);
  const bottom = plastic(s.bottom, 0.75);
  const sandal = plastic(s.sandal, 0.5);
  const bw = s.build === "slim" ? 0.86 : s.build === "stout" ? 1.18 : 1; // body width factor
  const bd = s.build === "stout" ? 1.12 : 1;                              // body depth factor
  const legMat = s.pants ? bottom : skin;
  const armMat = s.sleeves === "long" ? topMat : skin;
  if (s.scale) root.scale.setScalar(s.scale);

  const hips = at(root, 0, 0.42, 0);
  const torso = at(hips, 0, 0, 0);
  torso.add(rbox(0.44 * bw, 0.34, 0.28 * bd, 0.09, topMat, 0, 0.16, 0));
  if (s.dress) torso.add(rbox(0.48 * bw, 0.3, 0.31 * bd, 0.06, topMat, 0, -0.1, 0));
  else hips.add(rbox(0.42 * bw, 0.12, 0.27 * bd, 0.04, bottom, 0, -0.02, 0));
  if (s.skirt === "long") hips.add(rbox(0.5 * bw, 0.36, 0.34 * bd, 0.07, s.dress ? topMat : bottom, 0, -0.2, 0));
  if (s.collar) {
    const cm = plastic(s.collar, 0.6);
    for (const sd of [-1, 1]) { const c = rbox(0.13, 0.05, 0.1, 0.015, cm, 0.07 * sd, 0.325, 0.1 * bd); c.rotation.z = -0.35 * sd; torso.add(c); }
    torso.add(rbox(0.035, 0.3, 0.02, 0.008, cm, 0, 0.15, 0.141 * bd)); // button placket
  }
  if (s.apron) {
    const ap = plastic(s.apron, 0.8);
    torso.add(rbox(0.34 * bw, 0.46, 0.03, 0.012, ap, 0, 0.05, 0.155 * bd + (s.dress ? 0.01 : 0)));
    torso.add(rbox(0.3, 0.03, 0.04, 0.01, ap, 0, 0.3, 0.13 * bd)); // neck strap
  }

  // head
  const head = at(torso, 0, 0.34, 0);
  head.add(rbox(0.5, 0.46, 0.42, 0.13, skin, 0, 0.23, 0));
  for (const x of [-0.27, 0.27]) head.add(rbox(0.07, 0.13, 0.1, 0.03, skin, x, 0.22, 0));
  const hijab = s.headwear?.kind === "hijab";
  if (hijab) {
    // hijab: hood around the face (face plane stays free) + drape over the shoulders; no hair
    const hm = plastic(s.headwear!.color, 0.78);
    head.add(rbox(0.66, 0.6, 0.44, 0.22, hm, 0, 0.23, -0.04));               // rounded hood; front (z 0.18) stays behind the face
    head.add(rbox(0.5, 0.08, 0.26, 0.04, hm, 0, -0.03, 0.05));               // wrap under the chin
    torso.add(rbox(0.62 * bw, 0.22, 0.4 * bd, 0.1, hm, 0, 0.26, 0.0));       // drape over shoulders and chest
  } else if (s.hair === "bald") {
    for (const x of [-0.255, 0.255]) head.add(rbox(0.03, 0.09, 0.18, 0.015, hair, x, 0.31, -0.09)); // fringe of hair above the ears
    head.add(rbox(0.46, 0.09, 0.04, 0.02, hair, 0, 0.29, -0.205));
  } else if (s.hair === "ponytail" || s.hair === "long") {
    head.add(rbox(0.54, 0.14, 0.46, 0.05, hair, 0, 0.46, -0.01));
    head.add(rbox(0.54, 0.36, 0.13, 0.05, hair, 0, 0.3, -0.18));
    head.add(rbox(0.5, 0.08, 0.08, 0.03, hair, 0, 0.42, 0.19)); // fringe
    for (const x of [-0.26, 0.26]) head.add(rbox(0.06, s.hair === "long" ? 0.42 : 0.24, 0.36, 0.02, hair, x, s.hair === "long" ? 0.22 : 0.34, -0.02));
    if (s.hair === "long") head.add(rbox(0.54, 0.5, 0.1, 0.05, hair, 0, 0.1, -0.2)); // hair down the back to the shoulders
    else {
      const tie = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), plastic("#c0392b", 0.5)); tie.position.set(0, 0.48, -0.27); head.add(tie);
      const tail = rbox(0.12, 0.34, 0.1, 0.05, hair, 0, 0.32, -0.3); tail.rotation.x = 0.25; head.add(tail);
    }
  } else if (s.hair === "spiky") {
    head.add(rbox(0.54, 0.12, 0.46, 0.04, hair, 0, 0.47, -0.01));
    head.add(rbox(0.54, 0.3, 0.12, 0.04, hair, 0, 0.34, -0.18));
    for (const [x, rz, h] of [[-0.14, 0.35, 0.16], [0.02, -0.2, 0.2], [0.17, -0.55, 0.15]] as const) {
      const sp = rbox(0.18, h, 0.36, 0.04, hair, x, 0.54, 0.01);
      sp.rotation.z = rz;
      head.add(sp);
    }
    for (const x of [-0.25, 0.25]) head.add(rbox(0.06, 0.16, 0.36, 0.02, hair, x, 0.38, -0.02));
  } else if (s.hair === "bun") {
    // hair pulled back flat, round bun (konde) at the back of the head
    head.add(rbox(0.54, 0.12, 0.46, 0.05, hair, 0, 0.46, -0.01));
    head.add(rbox(0.54, 0.36, 0.12, 0.05, hair, 0, 0.3, -0.18));
    for (const x of [-0.26, 0.26]) head.add(rbox(0.06, 0.2, 0.34, 0.02, hair, x, 0.36, -0.03));
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), hair);
    bun.position.set(0, 0.42, -0.27); bun.castShadow = true; head.add(bun);
  } else if (s.hair === "bowl") {
    // bowl cut: thick cap with a straight fringe over the forehead
    head.add(rbox(0.56, 0.16, 0.48, 0.07, hair, 0, 0.46, -0.01));
    head.add(rbox(0.56, 0.36, 0.14, 0.06, hair, 0, 0.3, -0.18));
    head.add(rbox(0.5, 0.09, 0.08, 0.03, hair, 0, 0.4, 0.19)); // fringe (above the brows)
    for (const x of [-0.27, 0.27]) head.add(rbox(0.07, 0.24, 0.4, 0.03, hair, x, 0.34, -0.01));
  } else {
    head.add(rbox(0.54, 0.14, 0.46, 0.05, hair, 0, 0.46, -0.01));
    head.add(rbox(0.54, 0.34, 0.13, 0.05, hair, 0, 0.3, -0.18));
    for (const x of [-0.26, 0.26]) head.add(rbox(0.06, 0.22, 0.36, 0.02, hair, x, 0.34, -0.02));
    const pink = plastic("#e46aa6", 0.45);
    for (const x of [-0.15, 0, 0.15]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 20), pink);
      r.rotation.x = Math.PI / 2;
      r.position.set(x, 0.57, 0.02);
      r.castShadow = true;
      head.add(r);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.205, 12), plastic("#7a2a52", 0.6));
      hole.rotation.x = Math.PI / 2;
      hole.position.copy(r.position);
      head.add(hole);
    }
  }

  if (s.headwear?.kind === "peci" || s.headwear?.kind === "cap") {
    const hm = plastic(s.headwear.color, s.headwear.kind === "peci" ? 0.55 : 0.7);
    head.add(rbox(0.5, 0.16, 0.42, 0.04, hm, 0, 0.58, -0.01));                                     // crown
    if (s.headwear.kind === "cap") head.add(rbox(0.42, 0.03, 0.22, 0.012, hm, 0, 0.5, 0.29));    // visor
  }
  if (s.glasses) {
    // frames sit just in front of the face plane, centred on the painted eyes (canvas 190/322, 245 of 512)
    const gm = plastic(s.glasses.color ?? "#1d1518", 0.35);
    for (const x of [-0.054, 0.054]) {
      const ring = s.glasses.kind === "round"
        ? new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 28), gm)
        : new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 4, 4), gm);
      if (s.glasses.kind === "square") ring.rotation.z = Math.PI / 4;
      ring.position.set(x, 0.229, 0.222); head.add(ring);
    }
    head.add(rbox(0.03, 0.01, 0.01, 0.004, gm, 0, 0.235, 0.222));                                  // bridge (no temples: seen from the front they read as dots on the face)
  }

  // face texture on the front of the head (NOINK: the plane never adds or hides ink lines)
  const fc = document.createElement("canvas");
  fc.width = FW; fc.height = FH;
  const fg = fc.getContext("2d")!;
  const ftex = new THREE.CanvasTexture(fc);
  ftex.colorSpace = THREE.SRGBColorSpace;
  ftex.anisotropy = 4;
  const fmat = new THREE.MeshStandardMaterial({ map: ftex, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  const fplane = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), fmat);
  fplane.position.set(0, 0.22, 0.2105);
  fplane.layers.set(NOINK);
  fplane.renderOrder = 2;
  head.add(fplane);
  let key = "";
  const face = (e: Expr, m: Mouth, blink: number) => {
    const k = `${e}|${m}|${blink.toFixed(2)}`;
    if (k === key) return;
    key = k;
    drawFace(fg, e, m, blink, s.browColor ?? "#1d1518");
    if (s.face) drawExtras(fg, s.face, m);
    ftex.needsUpdate = true;
  };
  face("neutral", 0, 0);

  // arms: short sleeve + skin forearm + mitten hand
  const arm = (side: 1 | -1) => {
    const sh = at(torso, (0.27 + 0.22 * (bw - 1)) * side, 0.29, 0);
    sh.add(rbox(0.14, 0.12, 0.15, 0.04, topMat, 0, -0.04, 0));
    sh.add(rbox(0.11, 0.12, 0.12, 0.04, armMat, 0, -0.14, 0));
    const el = at(sh, 0, -0.19, 0);
    el.add(rbox(0.105, 0.13, 0.115, 0.04, armMat, 0, -0.06, 0));
    const hand = at(el, 0, -0.16, 0.01);
    hand.add(rbox(0.14, 0.13, 0.14, 0.064, skin, 0, 0, 0));
    hand.add(rbox(0.05, 0.08, 0.06, 0.02, skin, -0.075 * side, 0.02, 0.03)); // thumb
    return { sh, el, hand };
  };
  const L = arm(-1), R = arm(1);

  // legs: hip joint -> thigh -> KNEE joint -> shin + sandal. A straight knee shows the ORIGINAL one-piece leg (so every
  // standing / walking shot is pixel-identical to before and has no ink crease); a bent knee swaps in thigh + roller +
  // shin. Always bend with t.knees(left, right) (rad, > 0 = shin swings back like a real knee): it does the swap.
  const KNEE = -0.2;
  const leg = (side: 1 | -1) => {
    const hp = at(hips, 0.1 * bw * side, -0.06, 0);
    if (!s.dress) hp.add(rbox(0.17, 0.12, 0.19, 0.04, bottom, 0, -0.04, 0));
    const whole = rbox(0.13, 0.26, 0.14, 0.04, legMat, 0, -0.2, 0); hp.add(whole);       // straight: one piece (as before)
    const thigh = rbox(0.13, 0.15, 0.14, 0.04, legMat, 0, -0.145, 0); hp.add(thigh);     // bent: thigh -0.07 .. -0.22
    const kn = at(hp, 0, KNEE, 0);
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.124, 20), legMat);
    roller.rotation.z = Math.PI / 2; kn.add(roller);
    const shin = rbox(0.13, 0.15, 0.14, 0.04, legMat, 0, -0.055, 0); kn.add(shin);       // shin -0.18 .. -0.33 (hip space)
    kn.add(rbox(0.16, 0.04, 0.26, 0.015, sandal, 0, -0.14, 0.04));
    kn.add(rbox(0.03, 0.04, 0.1, 0.01, sandal, 0, -0.11, 0.06));
    const bend = (a: number) => {
      const bent = Math.abs(a) > 1e-3;
      kn.rotation.x = bent ? a : 0;
      whole.visible = !bent; thigh.visible = roller.visible = shin.visible = bent;
    };
    bend(0);
    return { hp, kn, bend };
  };
  const LL = leg(-1), LR = leg(1);
  const legL = LL.hp, legR = LR.hp, kneeL = LL.kn, kneeR = LR.kn;
  const knees = (l: number, r: number = l) => { LL.bend(l); LR.bend(r); };
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.layers.mask !== 1 << NOINK) (o as THREE.Mesh).castShadow = true; });
  fplane.castShadow = false;

  return { root, hips, torso, head, shoulderL: L.sh, elbowL: L.el, shoulderR: R.sh, elbowR: R.el, handL: L.hand, handR: R.hand, legL, legR, kneeL, kneeR, knees, face };
}

/** Deterministic idle life per frame: breathing, small sway, blinks every 2-5 s (4 frames). */
export function idle(t: Toy, f: number, seed: number) {
  const s = seed * 7.13;
  t.knees(0); // reset every frame (frames render out of order): poses that bend the knees set them again after idle()
  t.torso.scale.y = 1 + 0.012 * Math.sin(f * 0.11 + s);
  t.torso.rotation.z = 0.025 * Math.sin(f * 0.045 + s);
  t.head.rotation.z = 0.03 * Math.sin(f * 0.06 + s * 1.7);
  t.head.rotation.y = 0.05 * Math.sin(f * 0.035 + s * 0.6);
  t.shoulderL.rotation.x = 0.05 * Math.sin(f * 0.08 + s);
  t.shoulderR.rotation.x = 0.05 * Math.sin(f * 0.08 + s + 1);
}

export function blinkAt(f: number, seed: number) {
  // blink starts at pseudo-random frames 60-150 apart
  let start = 20 + ((seed * 37) % 40);
  while (start + 4 <= f) start += 60 + Math.floor(Math.abs(Math.sin(start * 12.9898 + seed) * 43758.5453) % 90);
  const k = f - start;
  return k >= 0 && k < 4 ? [0.6, 1, 1, 0.5][k] : 0;
}
