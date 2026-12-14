// Checks src/toy/blocking.ts stage() against the hand-written blocking of Warung.tsx, frame by frame, without a browser.
// usage (template folder): npx esbuild scripts/blocking_ts_check.mjs --bundle --platform=node --outfile=out/bcheck.cjs && node out/bcheck.cjs
import * as THREE from "three";
import { stage } from "../src/toy/blocking";
import { walk, turn, yawTo } from "../src/toy/motion";
import BLOCK from "../episode/TES-V01-E01-P1.blocking.plan.json";

const fake = () => {
  const o = () => new THREE.Object3D();
  return { root: o(), hips: o(), torso: o(), head: o(), shoulderL: o(), elbowL: o(), shoulderR: o(), elbowR: o(), handL: o(), handR: o(), legL: o(), legR: o(), kneeL: o(), kneeR: o(), knees: () => {}, face: () => {} };
};
const reset = (t) => { for (const k of Object.keys(t)) if (t[k]?.rotation) { t[k].rotation.set(0, 0, 0); } t.root.position.set(0, 0, 0); };
// Warung.tsx constants
const SUMI_AT = new THREE.Vector3(-0.15, 0.06, -1.45);
const TEGAR_FROM = new THREE.Vector3(2.15, 0, -0.5), TEGAR_TO = new THREE.Vector3(0.45, 0, -0.5);
const S_JARS = -0.85, S_TALK = yawTo(SUMI_AT, TEGAR_TO) - 0.1;
const T_WALK = yawTo(TEGAR_FROM, TEGAR_TO), T_TALK = yawTo(TEGAR_TO, SUMI_AT) + 0.8;
let worst = 0;
const cmp = (a, b, what, f) => { const d = Math.abs(a - b); worst = Math.max(worst, d); if (d > 1e-9) throw new Error(`${what} f${f}: ${a} vs ${b}`); };
for (let f = 0; f < BLOCK.frames; f++) {
  const t1 = fake(), t2 = fake(), s1 = fake(), s2 = fake();
  [t1, t2, s1, s2].forEach(reset);
  // hand-written (Warung.tsx pose)
  t1.root.position.set(0, 0, 0);
  walk(t1, f, { from: TEGAR_FROM, to: TEGAR_TO, f0: 4, f1: 46 });
  turn(t1, f, { from: T_WALK, to: T_TALK, f0: 38, f1: 54, lead: 0, headMax: 0 });
  s1.root.position.copy(SUMI_AT);
  const b1 = turn(s1, f, { from: S_JARS, to: S_TALK, f0: 34, f1: 58, lead: 8, headMax: 0.7 });
  // from data
  stage(t2, BLOCK, "TEGAR", f, { headMax: 0 });
  const b2 = stage(s2, BLOCK, "SUMI", f, { headMax: 0.7 }).turn;
  for (const [a, b, n] of [[t1, t2, "TEGAR"], [s1, s2, "SUMI"]]) {
    if (f >= 4 || n === "SUMI") { cmp(a.root.position.x, b.root.position.x, n + " x", f); cmp(a.root.position.z, b.root.position.z, n + " z", f); cmp(a.root.position.y, b.root.position.y, n + " y", f); }
    if (f >= 4 || n === "SUMI") cmp(a.root.rotation.y, b.root.rotation.y, n + " yaw", f);
    cmp(a.head.rotation.y, b.head.rotation.y, n + " head", f);
    cmp(a.legL.rotation.x, b.legL.rotation.x, n + " leg", f);
  }
  cmp(b1, b2, "SUMI body turn", f);
}
console.log(`stage() == Warung.tsx for ${BLOCK.frames} frames (max diff ${worst})`);
