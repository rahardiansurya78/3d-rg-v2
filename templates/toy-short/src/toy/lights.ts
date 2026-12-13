// Light presets for every toy set: one call builds a FIXED rig (sun/moon with shadow, sky-ground hemisphere, soft fill
// from the camera side, one practical lamp without shadow) and set(preset) only changes colours and intensities, so
// the light count and castShadow never change inside a composition (that would recompile every material).
// Notes: references/threejs_catatan.md §Cahaya. Values are a starting point, measured afterwards with measure.py
// against the palette targets (day luma ~.50, night ~.37).
import * as THREE from "three";
import type { GradeParams } from "./grade";

// grades that go with the presets: day = Look.tsx GRADE_TOY; night = lifted blacks, blue-violet shadows and mids,
// warm highlights (from the night test, Night.tsx). Pick with gradeFor(preset) and GradeEffect.set().
export const GRADE_TOY_DAY: GradeParams = { ky: [0.1, 0.19, 0.33, 0.58, 0.78, 0.87, 0.92], sat: [0.9, 0.83, 0.8], tintS: [-0.006, 0.006], tintM: [-0.016, 0.008], tintH: [-0.02, 0.01], vig: [0.1, 0.5] };
export const GRADE_TOY_NIGHT: GradeParams = { ky: [0.11, 0.2, 0.35, 0.6, 0.8, 0.9, 0.95], sat: [1.0, 1.06, 1.0], tintS: [0.03, -0.004], tintM: [0.022, 0.006], tintH: [-0.012, 0.008], vig: [0.22, 0.42] };

export type LightPreset = "siang" | "sore" | "malam" | "bohlam" | "neon";
type V3 = [number, number, number];
export type Spec = {
  sun: [string, number]; sunFrom: V3;      // colour, intensity, direction the light comes FROM (relative to target)
  sky: string; ground: string; hemi: number;
  fill: [string, number];
  lamp: [string, number];                  // practical light (bulb / tube), candela
  skyTop: string; skyBottom: string;       // for the set's sky plane / background
  night: boolean;                          // sets use it for windows, emissive ceilings, grade choice
};

export const PRESETS: Record<LightPreset, Spec> = {
  siang: { sun: ["#ffe6c2", 4.2], sunFrom: [3.5, 6.5, 5.5], sky: "#eaf3ff", ground: "#bfa983", hemi: 1.9, fill: ["#fff4e6", 0.8],
    lamp: ["#ffd9a0", 0], skyTop: "#5d9be0", skyBottom: "#d3e7f7", night: false },
  sore: { sun: ["#ffb26a", 3.4], sunFrom: [6.0, 2.6, 3.0], sky: "#ffd8b0", ground: "#8a6a50", hemi: 1.15, fill: ["#ffe2c4", 0.55],
    lamp: ["#ffd9a0", 0], skyTop: "#7f8fd8", skyBottom: "#ffc58a", night: false },
  malam: { sun: ["#a9bdff", 2.6], sunFrom: [-3.0, 6.0, 3.0], sky: "#4a5c98", ground: "#262035", hemi: 2.6, fill: ["#8ea2e0", 1.0],
    lamp: ["#ffd9a0", 0], skyTop: "#0b1430", skyBottom: "#2c3d6e", night: true },
  bohlam: { sun: ["#9db4ff", 0.35], sunFrom: [-3.0, 6.0, 3.0], sky: "#3a3550", ground: "#1a1410", hemi: 0.7, fill: ["#8a7a9a", 0.3],
    lamp: ["#ffcf8a", 9], skyTop: "#0b1430", skyBottom: "#2c3d6e", night: true },
  neon: { sun: ["#9db4ff", 0.3], sunFrom: [-3.0, 6.0, 3.0], sky: "#4a5a70", ground: "#202428", hemi: 0.8, fill: ["#c8d8ff", 0.3],
    lamp: ["#eef6ff", 8], skyTop: "#0b1430", skyBottom: "#2c3d6e", night: true },
};

export type Rig = { group: THREE.Group; sun: THREE.DirectionalLight; lamp: THREE.PointLight; set: (p: LightPreset, to?: LightPreset, t?: number) => Spec };

/**
 * target: point the sun aims at (centre of the set); bounds: half-size of the shadow camera (fit tightly to the set);
 * lampAt: where the practical bulb / tube hangs; fillFrom: soft fill position (the camera side);
 * override: per-set changes to a preset (an interior lit through a back window needs the sun from behind; a set that
 * was already tuned keeps its own day values), e.g. { siang: { sunFrom: [2.8, 5.2, -7.1], sun: ["#ffe2b8", 5.2] } }.
 */
export function makeLights(o: { target: V3; bounds: number; lampAt: V3; fillFrom?: V3; dist?: number; override?: Partial<Record<LightPreset, Partial<Spec>>> }): Rig {
  const group = new THREE.Group();
  const sun = new THREE.DirectionalLight("#ffffff", 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -o.bounds; sc.right = o.bounds; sc.top = o.bounds; sc.bottom = -o.bounds; sc.near = 0.5; sc.far = 25;
  sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; // radius has no effect with PCFSoftShadowMap
  sun.target.position.set(...o.target);
  const hemi = new THREE.HemisphereLight("#ffffff", "#000000", 1);
  const fill = new THREE.DirectionalLight("#ffffff", 1);
  fill.position.set(...(o.fillFrom ?? [-1.5, 2.2, 4]));
  const lamp = new THREE.PointLight("#ffffff", 0, o.dist ?? 7, 2); // never casts shadow (6 depth passes)
  lamp.position.set(...o.lampAt);
  group.add(sun, sun.target, hemi, fill, lamp);
  const c = new THREE.Color(), c2 = new THREE.Color();
  const mixC = (a: string, b: string, t: number) => c.set(a).lerp(c2.set(b), t).clone();
  const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
  // set(p) applies a preset; set(p, to, t) blends two presets (e.g. the lamp switched on over a few frames)
  const set = (p: LightPreset, to: LightPreset = p, t = 0): Spec => {
    const A = { ...PRESETS[p], ...o.override?.[p] }, B = { ...PRESETS[to], ...o.override?.[to] };
    sun.color.copy(mixC(A.sun[0], B.sun[0], t)); sun.intensity = mixN(A.sun[1], B.sun[1], t);
    const from = A.sunFrom.map((v, i) => mixN(v, B.sunFrom[i], t));
    sun.position.set(o.target[0] + from[0], o.target[1] + from[1], o.target[2] + from[2]);
    hemi.color.copy(mixC(A.sky, B.sky, t)); hemi.groundColor.copy(mixC(A.ground, B.ground, t)); hemi.intensity = mixN(A.hemi, B.hemi, t);
    fill.color.copy(mixC(A.fill[0], B.fill[0], t)); fill.intensity = mixN(A.fill[1], B.fill[1], t);
    lamp.color.copy(mixC(A.lamp[0], B.lamp[0], t)); lamp.intensity = mixN(A.lamp[1], B.lamp[1], t);
    return t < 0.5 ? A : B;
  };
  set("siang");
  return { group, sun, lamp, set };
}

export const gradeFor = (p: LightPreset): GradeParams => (PRESETS[p].night ? GRADE_TOY_NIGHT : GRADE_TOY_DAY);
