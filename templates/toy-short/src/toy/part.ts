// Reads a resolved part plan (episode/<PART>.plan.json, written by scripts/plan_part.py) so a scene gets its cuts,
// per-format cameras, subtitles and lip flap from DATA instead of hand-written constants. The scene keeps only what is
// genuinely its own: the world (set + cast) and the blocking (pose per frame).
import * as THREE from "three";
import type { Mouth } from "./toy";
import type { Cue } from "./overlay";
import type { LightPreset } from "./lights";

type V3 = [number, number, number];
export type CamKey = { pos: V3; look: V3; fov: number; focus?: number; cInf?: number };
/** all optional extras are resolved to absolute frames by plan_part.py (f / f0); a shot without them is unchanged */
export type ShotCam = CamKey & {
  move?: "push" | "none"; to?: CamKey;
  keys?: (Partial<CamKey> & { f: number })[];          // more camera keys inside the shot (smootherstep between keys)
  follow?: { who: string; y?: number; truck?: boolean; amt?: number }; // look (and with truck, the camera) tracks an actor
  punch?: { f: number; k: number; dur: number };        // snap zoom on a word: fov x k over dur frames, held to the cut
  rack?: { f: number; dur: number; to: number | string; y?: number };
  shake?: { f: number; amp: number; dur: number; hz?: number }[]; // camera shake (blast, slam): amp m, decays over dur // focus pull to a distance (m) or to an actor (y above its origin, default its head)
};
export type ShotLight = { p: LightPreset; to?: LightPreset; a?: number; b?: number };
export type PlanShot = { id: number; a: number; b: number; size: string; what: string; drop: boolean; cam: { v: ShotCam; w: ShotCam }; light?: ShotLight };
export type Plan = { id: string; fps: number; frames: number; shots: PlanShot[]; subs: Cue[]; mouth: Record<string, string> };

const PUSH = 0.001; // slow push-in, 0.1 %/f (STYLE_BIBLE 0.08-0.11)
const ss = THREE.MathUtils.smootherstep;
const lerp3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number];

export const shotAt = (plan: Plan, f: number) => plan.shots.find((s) => f >= s.a && f < s.b) ?? plan.shots[plan.shots.length - 1];

const out3 = new THREE.Vector3(), dir3 = new THREE.Vector3();
const actorAt = (o: THREE.Object3D, y: number): V3 => {
  o.updateWorldMatrix(true, false); o.getWorldPosition(out3); return [out3.x, out3.y + y, out3.z];
};
const easeOut = (x: number) => 1 - (1 - THREE.MathUtils.clamp(x, 0, 1)) ** 3;

/** place the camera for frame f from the plan; returns the lens values (focus, cInf) for the post chain.
 *  actors: the scene's named objects (cast roots, props) for follow and rack-to-actor; positions are read at frame f,
 *  so call it AFTER the pose of frame f. */
export function camFromPlan(plan: Plan, cam: THREE.PerspectiveCamera, f: number, wide: boolean, actors: Record<string, THREE.Object3D> = {}) {
  const s = shotAt(plan, f);
  const c = wide ? s.cam.w : s.cam.v;
  const k = f - s.a, t = ss(f, s.a, s.b - 1);
  let pos = c.pos, look = c.look, fov = c.fov, focus = c.focus ?? 2.5, cInf = c.cInf ?? 8;
  if (c.keys?.length) { // key 0 = the shot camera at the cut; each next key fills in what it leaves out from the key before
    const ks: (CamKey & { f: number })[] = [{ ...c, focus, cInf, f: s.a }];
    for (const x of c.keys) { const p = ks[ks.length - 1]; ks.push({ pos: x.pos ?? p.pos, look: x.look ?? p.look, fov: x.fov ?? p.fov, focus: x.focus ?? p.focus, cInf: x.cInf ?? p.cInf, f: x.f }); }
    let i = 0; while (i < ks.length - 2 && f >= ks[i + 1].f) i++;
    const A = ks[i], B = ks[i + 1], u = ss(f, A.f, Math.max(A.f + 1, B.f));
    pos = lerp3(A.pos, B.pos, u); look = lerp3(A.look, B.look, u); fov = A.fov + (B.fov - A.fov) * u;
    focus = A.focus! + (B.focus! - A.focus!) * u; cInf = A.cInf! + (B.cInf! - A.cInf!) * u;
  } else if (c.to) { // glide from cam to cam.to over the shot
    pos = lerp3(c.pos, c.to.pos, t); look = lerp3(c.look, c.to.look, t); fov = c.fov + (c.to.fov - c.fov) * t;
    focus = focus + ((c.to.focus ?? focus) - focus) * t; cInf = cInf + ((c.to.cInf ?? cInf) - cInf) * t;
  } else if (c.move !== "none") { // push in along the look line
    const p = 1 - PUSH * k;
    pos = lerp3(look, pos, p);
  }
  if (c.follow && actors[c.follow.who]) { // pan to the actor; truck = the camera keeps its offset from the look point
    const at = actorAt(actors[c.follow.who], c.follow.y ?? 1.0), amt = c.follow.amt ?? 1;
    const nl = lerp3(look, at, amt);
    if (c.follow.truck) pos = [pos[0] + nl[0] - look[0], pos[1] + nl[1] - look[1], pos[2] + nl[2] - look[2]];
    look = nl;
  }
  if (c.shake) for (const q of c.shake) { // deterministic: sums of sines with fixed phases, decaying (frames render out of order)
    const u = (f - q.f) / Math.max(1, q.dur);
    if (u < 0 || u >= 1) continue;
    const env = q.amp * (1 - u) ** 2, w = 2 * Math.PI * (q.hz ?? 9) * (f - q.f) / 30;
    const n = (a: number, b: number) => Math.sin(w * a + b) * 0.6 + Math.sin(w * a * 2.3 + b * 1.7) * 0.4;
    const d: V3 = [env * n(1, 0.3), env * n(0.9, 2.1), env * 0.5 * n(1.1, 4.0)];
    pos = [pos[0] + d[0], pos[1] + d[1], pos[2] + d[2]];
    look = [look[0] + d[0] * 1.8, look[1] + d[1] * 1.8, look[2] + d[2]]; // look moves more: the picture jolts, not slides
  }
  if (c.punch && f >= c.punch.f) fov *= 1 + (c.punch.k - 1) * easeOut((f - c.punch.f) / Math.max(1, c.punch.dur));
  cam.position.set(...pos); cam.fov = fov; cam.lookAt(...look); cam.updateProjectionMatrix();
  if (c.rack && f >= c.rack.f) { // focus pull: to a distance or to the depth of an actor's head along the view axis
    const r = c.rack.to;
    let to = typeof r === "number" ? r : focus;
    if (typeof r === "string" && actors[r]) {
      const p = actorAt(actors[r], c.rack.y ?? 1.05); cam.getWorldDirection(dir3);
      to = dir3.dot(out3.set(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]));
    }
    focus = focus + (to - focus) * ss(f, c.rack.f, c.rack.f + Math.max(1, c.rack.dur));
  }
  return { focus, cInf, shot: s };
}

/** light preset for frame f from the plan (null = the plan sets no light: leave the scene's own light alone).
 *  Apply with set.setLight(r.p, r.to, r.t) and grade.set(gradeFor(r.p), r.to && gradeFor(r.to), r.t). */
export function lightFromPlan(plan: Plan, f: number): { p: LightPreset; to?: LightPreset; t: number } | null {
  const l = shotAt(plan, f).light;
  if (!l) return null;
  if (!l.to) return { p: l.p, t: 0 };
  return { p: l.p, to: l.to, t: ss(f, l.a ?? 0, Math.max((l.a ?? 0) + 1, l.b ?? 0)) };
}

/** lip flap for a speaker at frame f, from the per-frame syllable string in the plan */
export const mouthFromPlan = (plan: Plan, who: string, f: number): Mouth => {
  const m = plan.mouth[who];
  return m && f >= 0 && f < m.length ? (Number(m[f]) as Mouth) : 0;
};
