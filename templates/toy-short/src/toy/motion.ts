// Reusable motion for toy figures (counterpart of cartoon-3d-short cast.ts walk cycle + actions). Every function is a
// PURE function of the frame number: call them after idle() in pose(f), never accumulate (Remotion renders frames
// out of order and in parallel). Yaw convention: facing = (sin yaw, 0, cos yaw). Toy anatomy (toy.ts): hips 0.42 m
// above the root, shoulders 0.72, legs 0.34 long, arms ~0.45.
import * as THREE from "three";
import type { Toy } from "./toy";

const ss = THREE.MathUtils.smootherstep;
const clamp = THREE.MathUtils.clamp;
export const yawTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z);

/**
 * Walk from `from` to `to` between frames f0 and f1 (eased start and stop), facing the way it walks.
 * A step every `stride` m: legs swing, arms counter-swing, small bob; all of it fades in and out with the speed.
 * Returns progress 0..1. Footfalls (for SFX) are at distances k * stride: see footfalls().
 */
export function walk(t: Toy, f: number, o: { from: THREE.Vector3; to: THREE.Vector3; f0: number; f1: number; stride?: number; swing?: number; arms?: boolean; knees?: boolean }) {
  const stride = o.stride ?? 0.3, swing = o.swing ?? 0.45;
  const k = ss(f, o.f0, o.f1);
  t.root.position.lerpVectors(o.from, o.to, k);
  const moving = Math.sin(Math.PI * clamp((f - o.f0) / (o.f1 - o.f0), 0, 1)); // 0 at start and stop
  const phase = (k * o.from.distanceTo(o.to)) / stride * Math.PI;
  t.legL.rotation.x = swing * moving * Math.sin(phase);
  t.legR.rotation.x = -swing * moving * Math.sin(phase);
  if (o.arms !== false) {
    t.shoulderL.rotation.x = -0.35 * moving * Math.sin(phase);
    t.shoulderR.rotation.x = 0.35 * moving * Math.sin(phase);
  }
  t.root.position.y += 0.018 * moving * Math.abs(Math.sin(phase));
  if (o.knees) { // knee flex: the leg swinging forward bends ~0.5 rad, the standing leg stays straight (opt-in: older
    // scenes were tuned with straight legs, and straight is pixel-identical to the one-piece leg)
    const sw = Math.sin(phase);
    t.knees(0.5 * moving * Math.max(0, sw), 0.5 * moving * Math.max(0, -sw));
  }
  if (f < o.f1) t.root.rotation.y = yawTo(o.from, o.to);
  return k;
}

/** frames where the feet land during walk() (for footstep SFX in .audio.json); numeric inversion of the easing */
export function footfalls(o: { from: THREE.Vector3; to: THREE.Vector3; f0: number; f1: number; stride?: number }) {
  const d = o.from.distanceTo(o.to), stride = o.stride ?? 0.3, out: number[] = [];
  let next = stride;
  for (let f = o.f0; f <= o.f1 && next <= d + 1e-6; f += 0.1) if (ss(f, o.f0, o.f1) * d >= next) { out.push(Math.round(f * 10) / 10); next += stride; }
  return out;
}

/** turn from yaw a to yaw b between f0 and f1, the head leading the body by `lead` frames (people look first) */
export function turn(t: Toy, f: number, o: { from: number; to: number; f0: number; f1: number; lead?: number; headMax?: number }) {
  const lead = o.lead ?? 8, hm = o.headMax ?? 0.9;
  const body = ss(f, o.f0, o.f1), head = ss(f, o.f0 - lead, o.f1 - lead);
  const shortest = Math.atan2(Math.sin(o.to - o.from), Math.cos(o.to - o.from)); // never spin the long way round
  t.root.rotation.y = o.from + shortest * body;
  t.head.rotation.y += clamp(shortest * (head - body), -hm, hm);
  return body;
}

/** point an arm out (side "L"/"R") toward a direction, raised by `lift` (0 = level, 1 = up), between f0 and f1, back at f2 */
export function point(t: Toy, f: number, o: { side: "L" | "R"; f0: number; f1: number; f2?: number; lift?: number; back?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0)));
  const sh = o.side === "L" ? t.shoulderL : t.shoulderR, el = o.side === "L" ? t.elbowL : t.elbowR, s = o.side === "L" ? -1 : 1;
  sh.rotation.z = s * (1.5 * (0.6 + 0.4 * (o.lift ?? 0.3))) * k;
  sh.rotation.x += (o.back ?? 0.35) * k;
  el.rotation.z = -s * 0.3 * k;
  return k;
}

/** sit down onto a seat of height `seat` (m) between f0 and f1: thighs level, knees bent so the shins hang down, hips
 *  onto the seat; stand up again at f2. Toy legs are short: on seats above ~0.3 m the feet dangle (that is right). */
export function sit(t: Toy, f: number, o: { f0: number; f1: number; f2?: number; seat?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0)));
  const rise = (o.seat ?? 0.45) + 0.04 - 0.42; // hips (0.42 above the root) come to rest just above the seat top
  t.legL.rotation.x = -1.45 * k; t.legR.rotation.x = -1.45 * k; // thighs level
  t.knees(1.4 * k);                                             // shins hang down
  t.root.position.y += rise * k;
  t.torso.rotation.x += -0.06 * k; // slight lean back into the seat
  return k;
}

/** squat (peek under a table, pick something up, talk to a child): thighs forward, knees deep, feet stay on the floor,
 *  lean forward, hands forward. Sandals tilt ~0.3 rad (no ankle joint), which reads as weight on the toes. */
export function squat(t: Toy, f: number, o: { f0: number; f1: number; f2?: number; depth?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0))) * (o.depth ?? 1);
  const hip = -1.3 * k, knee = 1.6 * k;
  t.legL.rotation.x = hip; t.legR.rotation.x = hip; t.knees(knee);
  // hip joint height so the soles stay on the floor: thigh 0.2 m, knee-to-sole 0.16 m
  const h = 0.2 * Math.cos(hip) + 0.16 * Math.cos(hip + knee) + 0.0;
  t.root.position.y += h - 0.36;
  t.torso.rotation.x += 0.3 * k;
  t.shoulderL.rotation.x += -0.6 * k; t.shoulderR.rotation.x += -0.6 * k;
  return k;
}

/** kneel on both knees (pray, plead, look under a bed): thighs upright, shins flat on the floor behind */
export function kneel(t: Toy, f: number, o: { f0: number; f1: number; f2?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0)));
  t.knees(1.5 * k);
  t.root.position.y += (0.2 + 0.07 - 0.36) * k; // knees 7 cm above the floor (shin thickness), hips 0.2 m above them
  return k;
}

/** bend forward from the waist with straight legs (look into a box, bow) */
export function bend(t: Toy, f: number, o: { f0: number; f1: number; f2?: number; depth?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0))) * (o.depth ?? 1);
  t.torso.rotation.x += 0.6 * k;
  t.head.rotation.x += 0.25 * k;
  t.shoulderL.rotation.x += -0.7 * k; t.shoulderR.rotation.x += -0.7 * k; // hands reach forward and down
  return k;
}

/** head looks down (+) or up (-) by `amount` between f0 and f1 (reading a phone, peeking, looking at a high shelf) */
export function nod(t: Toy, f: number, o: { f0: number; f1: number; amount: number; f2?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0)));
  t.head.rotation.x += o.amount * k;
  return k;
}

/**
 * Arm IK: put the centre of the hand (side "L"/"R") on a WORLD point by solving shoulder pitch/roll and elbow bend
 * (deterministic coordinate descent from three fixed starts, same answer every frame), blended in between f0 and f1
 * (back out at f2). The hand, wrist, forearm and elbow are kept OUTSIDE the head and the torso (boxes of the toy
 * anatomy + a small skin margin): when the target cannot be reached without going through the body, the hand stops on
 * the surface instead. Give the target where the CENTRE of the hand should be: a hand touching skin sits ~0.07 m off
 * the surface (helper touchPoint()). Returns { gap, inside }: gap = metres still left (> 0.02 = does not reach),
 * inside = deepest penetration left (should be ~0). Call after the body is posed (root, torso, head).
 */
export function reach(t: Toy, f: number, o: { side: "L" | "R"; target: THREE.Vector3; f0: number; f1: number; f2?: number; elbowOut?: number }) {
  const k = ss(f, o.f0, o.f1) * (o.f2 === undefined ? 1 : 1 - ss(f, o.f2, o.f2 + (o.f1 - o.f0)));
  const sh = o.side === "L" ? t.shoulderL : t.shoulderR, el = o.side === "L" ? t.elbowL : t.elbowR, hand = o.side === "L" ? t.handL : t.handR;
  const s = o.side === "L" ? -1 : 1;
  const base = { x: sh.rotation.x, z: sh.rotation.z, e: el.rotation.x };
  // collision shapes = the real toy.ts ROUNDED boxes, in their own spaces: [space, centre, half size, corner radius].
  // Rounded corners matter: the chin and the nape sit exactly where the head's 0.13 m rounding is.
  const boxes: [THREE.Object3D, THREE.Vector3, THREE.Vector3, number][] = [
    [t.head, new THREE.Vector3(0, 0.23, 0), new THREE.Vector3(0.25, 0.23, 0.21), 0.13],
    [t.head, new THREE.Vector3(0, 0.45, -0.02), new THREE.Vector3(0.27, 0.13, 0.23), 0.05], // hair cap
    // shirt and shorts a little narrower than drawn: the arm hangs against the side of the body (sleeve inner face at
    // x 0.20), which is contact, not penetration
    [t.torso, new THREE.Vector3(0, 0.16, 0), new THREE.Vector3(0.19, 0.17, 0.13), 0.09],
    [t.torso, new THREE.Vector3(0, -0.02, 0), new THREE.Vector3(0.18, 0.06, 0.125), 0.04],
  ];
  const hp = new THREE.Vector3(), ep = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Vector3();
  // probes along the lower arm: [point, radius]; the upper arm leaves from the shoulder, so it is not tested
  const probes = () => {
    hand.getWorldPosition(hp); el.getWorldPosition(ep);
    return [[hp, 0.06], [w.lerpVectors(hp, ep, 0.5).clone(), 0.04], [ep, 0.03]] as [THREE.Vector3, number][]; // arm may brush the body
  };
  // signed distance to a rounded box (negative inside); penetration = probe radius - distance
  const sdf = (p: THREE.Vector3, h: THREE.Vector3, r: number) => {
    q.set(Math.abs(p.x) - (h.x - r), Math.abs(p.y) - (h.y - r), Math.abs(p.z) - (h.z - r));
    m.set(Math.max(q.x, 0), Math.max(q.y, 0), Math.max(q.z, 0));
    return m.length() + Math.min(Math.max(q.x, q.y, q.z), 0) - r;
  };
  const lp = new THREE.Vector3();
  const penetration = () => {
    let deep = 0;
    for (const [p, r] of probes()) for (const [space, c, h, cr] of boxes) {
      space.worldToLocal(lp.copy(p)).sub(c);
      deep = Math.max(deep, r - sdf(lp, h, cr));
    }
    return deep;
  };
  const pose = (x: number, z: number, e: number) => { sh.rotation.x = x; sh.rotation.z = z; el.rotation.x = e; t.root.updateMatrixWorld(true); };
  const gapNow = () => { hand.getWorldPosition(hp); return hp.distanceTo(o.target); };
  const err = (x: number, z: number, e: number) => {
    pose(x, z, e);
    return gapNow() + 4 * penetration() + 0.002 * Math.abs(z - s * (o.elbowOut ?? 0.3)); // tie-break: elbow a little out
  };
  let bx = 0, bz = 0, be = 0, bestAll = Infinity;
  for (const [x0, z0, e0] of [[-1.2, s * 0.3, -1.5], [-0.4, s * 1.4, -1.8], [-2.2, s * 0.2, -1.0]]) { // three starts
    let x = x0, z = z0, e = e0, best = err(x, z, e);
    for (let step = 0.4; step > 0.002; step *= 0.6) {
      for (let it = 0; it < 6; it++) {
        let moved = false;
        for (const [dx, dz, de] of [[step, 0, 0], [-step, 0, 0], [0, step, 0], [0, -step, 0], [0, 0, step], [0, 0, -step]]) {
          const nx = clamp(x + dx, -3.1, 0.8), nz = clamp(z + dz, -2.8, 2.8), ne = clamp(e + de, -2.7, 0);
          const v = err(nx, nz, ne);
          if (v < best - 1e-6) { best = v; x = nx; z = nz; e = ne; moved = true; }
        }
        if (!moved) break;
      }
    }
    if (best < bestAll - 1e-6) { bestAll = best; bx = x; bz = z; be = e; }
  }
  pose(bx, bz, be);
  const gap = gapNow(), inside = penetration();
  pose(base.x + (bx - base.x) * k, base.z + (bz - base.z) * k, base.e + (be - base.e) * k);
  return { gap, inside };
}

/** where the hand centre goes to TOUCH a point on the body: the surface point pushed out along `out` by the hand's
 *  half thickness (0.07 m). Example: touchPoint(t.head, [0.27, 0.22, 0], [1, 0, 0]) = against the right ear. */
export function touchPoint(space: THREE.Object3D, at: [number, number, number], out: [number, number, number], pad = 0.07) {
  const n = new THREE.Vector3(...out).normalize().multiplyScalar(pad);
  space.updateWorldMatrix(true, false);
  return space.localToWorld(new THREE.Vector3(...at).add(n));
}
