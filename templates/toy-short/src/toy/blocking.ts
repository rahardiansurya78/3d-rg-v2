// Reads a resolved blocking (episode/<PART>.blocking.plan.json, written by scripts/blocking.py from the approved
// <PART>.blocking.json) so pose(f) gets every actor's position, walks and turns from DATA. The scene code keeps only
// what the floor plan cannot say: gestures (point, sit, reach), head tilts, faces and lip flap.
//   import BLOCK_JSON from "../../episode/<PART>.blocking.plan.json";
//   const BLOCK = BLOCK_JSON as unknown as Blocking;
//   function pose(w, f) { idle(t, f, 3); stage(t, BLOCK, "TEGAR", f, { headMax: 0 }); ...gestures...; t.face(...); }
// The resolved blocking of the template's Warung scene (episode/TES-V01-E01-P1.blocking.json) gives exactly the
// positions and yaws hand-written in Warung.tsx (checked frame by frame, scripts/blocking_ts_check.mjs).
// Pure function of the frame (Remotion renders out of order): call it after idle() and before any gesture.
import * as THREE from "three";
import type { Toy } from "./toy";
import { walk, turn } from "./motion";

type V3 = [number, number, number];
export type BlockSeg =
  | { kind: "walk"; f0: number; f1: number; from: V3; to: V3; yaw: number; talks?: boolean }
  | { kind: "turn"; f0: number; f1: number; from: number; to: number; lead: number };
export type BlockActor = { pos: V3; yaw: number; segs: BlockSeg[]; marks: { i: number; f: number; pos: V3; note: string }[] };
export type Blocking = { id: string; fps: number; frames: number; actors: Record<string, BlockActor> };

const va = new THREE.Vector3(), vb = new THREE.Vector3();

/** put actor `who` where the blocking says at frame f (walk cycle with eased start/stop, head-led turns).
 *  opts.knees: knee flex while walking (motion.walk); opts.headMax: limit of the head lead in turns. */
export function stage(t: Toy, b: Blocking, who: string, f: number, opts: { knees?: boolean; headMax?: number } = {}) {
  const a = b.actors[who];
  if (!a) throw new Error(`blocking ${b.id}: no actor ${who}`);
  t.root.position.set(...a.pos);
  t.root.rotation.y = a.yaw;
  let walkK = 0, turnK = 0; // progress 0..1 of the latest walk / turn that has started (e.g. hands follow the body turn)
  for (const s of a.segs) {
    if (f < s.f0 - (s.kind === "turn" ? Math.max(0, s.lead) : 0)) continue; // the head starts `lead` frames early
    if (s.kind === "walk") {
      walkK = walk(t, f, { from: va.set(...s.from), to: vb.set(...s.to), f0: s.f0, f1: s.f1, knees: opts.knees });
      if (f >= s.f1) t.root.rotation.y = s.yaw; // walk() leaves the yaw alone once it has arrived
    } else {
      turnK = turn(t, f, { from: s.from, to: s.to, f0: s.f0, f1: s.f1, lead: s.lead, headMax: opts.headMax });
    }
  }
  return { walk: walkK, turn: turnK };
}

/** frame where actor `who` reaches mark i (1-based), for timing gestures against the blocking */
export const markFrame = (b: Blocking, who: string, i: number) => b.actors[who].marks.find((m) => m.i === i)?.f ?? 0;
