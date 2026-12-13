// Skill test, 5 s (150 f): "Es teh naik". Built from scratch with the skill rules of 9 Dec 2026.
// DATA-DRIVEN since 10 Dec 2026: cuts, per-format cameras, subtitles and lip flap come from
// episode/TES-V01-E01-P1.plan.json (scripts/plan_part.py <- episode/*.part.json + words.json). This file keeps only the
// world (set + cast) and the blocking (pose per frame).
//  Shot 1 (0-69)    wide: Tegar walks up to the counter from the right; Bu Sumi, arranging jars, looks up (head
//                   first, then body) and they end face to face across the counter.  TEGAR: "ES TEH SATU, BU"
//  Shot 2 (70-113)  Bu Sumi from Tegar's side (listener side, aimed at the speaker); she raises her arm toward the
//                   price board behind her.                                         SUMI: "HARGANYA NAIK"
//  Shot 3 (114-149) insert: price board "ES TEH 3RB (crossed) 5RB" in the key-message zone. TEGAR (off): "LIMA RIBU?!"
// Each shot has its own 9:16 and 16:9 camera; every camera stays on the same side of the Sumi-Tegar line (180° rule).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect } from "./grade";
import { GRADE_TOY, useFont } from "./Look";
import { makeToy, idle, blinkAt, Toy } from "./toy";
import { Overlay } from "./overlay";
import { Plan, camFromPlan, lightFromPlan, mouthFromPlan } from "./part";
import { gradeFor } from "./lights";
import { walk, turn, point, yawTo } from "./motion";
import PLAN_JSON from "../../episode/TES-V01-E01-P1.plan.json";
import { makeWarung, WarungSet } from "./sets/warung";
import { TEGAR, SUMI } from "./cast";

const PLAN = PLAN_JSON as unknown as Plan;
export const WARUNG_FRAMES = PLAN.frames;
const INSERT = PLAN.shots[2].a; // the price-board insert: Tegar's off-screen gasp starts here

// ---- blocking (real-world logic) --------------------------------------------------------------------------------
// facing = (sin yaw, 0, cos yaw). Across-the-counter talking distance ~1.1 m (counter 0.4 m deep between them).
const SUMI_AT = new THREE.Vector3(-0.15, 0.06, -1.45); // on the shop floor step behind the counter
const TEGAR_FROM = new THREE.Vector3(2.15, 0, -0.5), TEGAR_TO = new THREE.Vector3(0.45, 0, -0.5);
const S_JARS = -0.85, S_TALK = yawTo(SUMI_AT, TEGAR_TO) - 0.1;          // she ends nearly facing him and the camera side
const T_WALK = yawTo(TEGAR_FROM, TEGAR_TO), T_TALK = yawTo(TEGAR_TO, SUMI_AT) + 0.8; // speaker: open "V" 0.8 toward the camera
const ss = THREE.MathUtils.smootherstep;

type W = { root: THREE.Group; set: WarungSet; tegar: Toy; sumi: Toy; actors: Record<string, THREE.Object3D> };
function makeWorld(): W {
  const root = new THREE.Group();
  const set = makeWarung();
  root.add(set.root);
  const tegar = makeToy(TEGAR), sumi = makeToy(SUMI);
  sumi.root.position.copy(SUMI_AT);
  root.add(tegar.root, sumi.root);
  // names the plan may use for camera follow / rack focus
  return { root, set, tegar, sumi, actors: { TEGAR: tegar.root, SUMI: sumi.root, PAPAN: set.priceBoard } };
}

function pose(w: W, f: number) {
  const { tegar: t, sumi: s } = w;
  idle(t, f, 3); idle(s, f, 4);
  // Tegar walks in (motion.walk: eased, a step every 0.3 m), stops, turns to her (no head lead: he is looking at her)
  walk(t, f, { from: TEGAR_FROM, to: TEGAR_TO, f0: 4, f1: 46 });
  turn(t, f, { from: T_WALK, to: T_TALK, f0: 38, f1: 54, lead: 0, headMax: 0 });
  if (f >= INSERT) { t.head.rotation.x = -0.12; } // off-screen gasp: no pose needed beyond a lifted head
  t.face(f < INSERT ? "neutral" : "surprised", mouthFromPlan(PLAN, "TEGAR", f), blinkAt(f, 5));

  // Bu Sumi: busy with the jars (looking down), hears him, head up and round first, body follows (motion.turn lead)
  const bodyT = turn(s, f, { from: S_JARS, to: S_TALK, f0: 34, f1: 58, lead: 8, headMax: 0.7 });
  s.head.rotation.x = 0.28 * (1 - ss(f, 26, 38));
  s.shoulderL.rotation.x = -0.7 * (1 - bodyT); s.shoulderR.rotation.x = -0.7 * (1 - bodyT); // hands at the jars
  // shot 2: she lifts her arm out toward the price board behind her while she says it
  const pt = point(s, f, { side: "L", f0: 82, f1: 96, lift: 1 });
  s.head.rotation.y += -0.35 * pt * (1 - ss(f, 100, 108)); // glances at the board, back to him
  s.face(f < 40 ? "neutral" : f < 74 ? "smug" : "stern", mouthFromPlan(PLAN, "SUMI", f), blinkAt(f, 9));
}

// the blocking (pose) always follows PLAN: its dialogue timing; a camera test plan (same words.json) only re-shoots it
const Inner: React.FC<{ plan: Plan }> = ({ plan }) => {
  const f = useCurrentFrame();
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const world = useMemo(makeWorld, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { color: "#4d3d2e", strength: 0.9, widthNear: 3.6, widthFar: 2.6, distNear: 1, distFar: 10, creaseScale: 0.75, depthLo: 0.004, depthHi: 0.015, angleLo: 32, angleHi: 48, farOpacity: 0.9, fadeNear: 30, fadeFar: 60 }),
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.1 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.35, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADE_TOY, 1),
  }), [cam, scene]);
  pose(world, f);
  const l = lightFromPlan(plan, f);
  if (l) { world.set.setLight(l.p, l.to, l.t); fx.grade.set(gradeFor(l.p), l.to && gradeFor(l.to), l.t); }
  const s = camFromPlan(plan, cam, f, cam.aspect > 1, world.actors);
  fx.lens.focus = s.focus; fx.lens.cInf = s.cInf;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
export const Warung: React.FC<{ plan?: Plan }> = ({ plan = PLAN }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  useFont();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.03, far: 60 }}>
        <Inner plan={plan} />
      </ThreeCanvas>
      <Overlay f={f} cues={plan.subs} wide={width > height} />
    </AbsoluteFill>
  );
};
