// Demo scene, 6 s (180 f): "Panci presto" — night, the shared kitchen of Kos Kotak. Bagas waits by the stove, the
// pressure cooker rattles, BLOWS (lid flies, orange flash, smoke, camera shake), the bulb flickers and dies, the lid
// clatters down (small shake). No dialogue. Cameras, shake and light come from episode/TES-LEDAKAN.part.json;
// this file keeps the world and the blocking. Light: "bohlam" (one bulb) -> flicker -> "malam" (moonlight only).
//  Shot 1 (0-53)    MS: Bagas by the stove, hands on hips, the pot hisses and rattles.
//  Shot 2 (54-77)   CU pot: the lid rattles harder, steam jets.
//  Shot 3 (78-137)  MS wider: BOOM at the cut, Bagas recoils with his arms up; the lid lands on the counter (101,
//                   small shake); the bulb flickers off.
//  Shot 4 (138-179) MCU Bagas in the dark, smoke drifting.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect } from "./grade";
import { GRADE_TOY, useFont } from "./Look";
import { makeToy, idle, blinkAt, plastic, Toy } from "./toy";
import { Plan, camFromPlan, lightFromPlan } from "./part";
import { yawTo } from "./motion";
import { gradeFor, LightPreset } from "./lights";
import PLAN_JSON from "../../episode/TES-LEDAKAN.plan.json";
import { makeDapur } from "./sets/dapur";
import { BAGAS } from "./cast";

const PLAN = PLAN_JSON as unknown as Plan;
export const LEDAKAN_FRAMES = PLAN.frames;
const BOOM = PLAN.shots[2].a, CLANG = BOOM + 23; // the lid lands after a 0.78 s throw
const ss = THREE.MathUtils.smootherstep;
const POT = new THREE.Vector3(0.7, 0.96, -1.85);              // on the left burner of the stove (set.ts)
const BAGAS_AT = new THREE.Vector3(0.12, 0, -1.4);            // beside the stove, an arm's length from the pot
const B_YAW = yawTo(BAGAS_AT, POT) - 1.88;                    // waits with his back half to the stove, open to the camera

// deterministic pseudo-random (frames render out of order)
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

type W = { root: THREE.Group; set: ReturnType<typeof makeDapur>; bagas: Toy; pot: THREE.Group; lid: THREE.Group;
  flash: THREE.PointLight; bulb: THREE.MeshStandardMaterial; smoke: THREE.Sprite[]; steam: THREE.Sprite[]; actors: Record<string, THREE.Object3D> };

function makeWorld(): W {
  const root = new THREE.Group();
  const set = makeDapur();
  root.add(set.root);
  const bagas = makeToy(BAGAS);
  bagas.root.position.copy(BAGAS_AT);
  root.add(bagas.root);
  // pressure cooker: steel body, two black handles, lid with weight valve
  const steel = plastic("#b9bec4", 0.3), black = plastic("#1d1d20", 0.5);
  const pot = new THREE.Group(); pot.position.copy(POT); root.add(pot);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.2, 28), steel); body.position.y = 0.1; body.castShadow = true; pot.add(body);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.04), black); h.position.set(s * 0.2, 0.17, 0); pot.add(h); }
  const lid = new THREE.Group(); lid.position.set(0, 0.2, 0); pot.add(lid);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.03, 28), steel); disc.position.y = 0.015; disc.castShadow = true; lid.add(disc);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 12), black); knob.position.y = 0.055; lid.add(knob);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.035), black); grip.position.set(0.05, 0.045, 0); lid.add(grip);
  // bulb hanging from the ceiling = the motivated source of the rig's lamp (lampAt [0.2, 2.3, -0.2])
  const bulb = new THREE.MeshStandardMaterial({ color: "#fff3d6", emissive: "#ffd89a", emissiveIntensity: 2.5 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), bulb); b.position.set(0.2, 2.3, -0.2); root.add(b);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), black); cord.position.set(0.2, 2.42, -0.2); root.add(cord);
  // blast flash (one extra light, no shadow; its intensity is 0 outside the blast so the light count never changes)
  const flash = new THREE.PointLight("#ffa850", 0, 5, 1.6); flash.position.copy(POT).add(new THREE.Vector3(0, 0.35, 0.1)); root.add(flash);
  // smoke and steam: soft round sprites (radial gradient) on the NOINK layer: no ink outline, no hard sphere edge
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.8)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const soft = new THREE.CanvasTexture(cv); soft.colorSpace = THREE.SRGBColorSpace;
  const puff = (c: string) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: c, transparent: true, opacity: 0, depthWrite: false }));
    m.layers.set(NOINK); m.visible = false; root.add(m); return m;
  };
  const smoke = Array.from({ length: 40 }, () => puff("#6f6a66"));
  const steam = Array.from({ length: 12 }, () => puff("#f4f4f2"));
  return { root, set, bagas, pot, lid, flash, bulb, smoke, steam, actors: { BAGAS: bagas.root, PANCI: pot } };
}

function pose(w: W, f: number) {
  const t = w.bagas;
  idle(t, f, 5);
  t.root.position.copy(BAGAS_AT); t.root.rotation.y = B_YAW;
  const k = f - BOOM;
  // before: hands on hips, leaning a little toward the pot; looks at it, then (shot 2) frowns at the rattle
  const hips = 1 - ss(f, BOOM, BOOM + 3);
  t.shoulderL.rotation.z = -0.5 * hips; t.shoulderR.rotation.z = 0.5 * hips;
  t.elbowL.rotation.x = -0.9 * hips; t.elbowR.rotation.x = -0.9 * hips;
  t.head.rotation.y = 0.75 * ss(f, 36, 46) * hips; // glances round at the pot when the rattle grows t.head.rotation.x = 0.12 * hips;
  // the blast: recoil back (away from the pot), arms up over the face, then slowly down
  if (k >= 0) {
    const up = ss(k, 0, 5) * (1 - ss(k, 34, 52) * 0.75);
    const back = ss(k, 0, 6);
    t.root.position.x -= 0.22 * back; t.root.position.z += 0.08 * back;
    t.root.position.y += 0.06 * Math.sin(Math.PI * Math.min(1, k / 8)); // a little hop
    t.torso.rotation.x = -0.18 * up;
    t.head.rotation.y = -0.45 * up; t.head.rotation.x = -0.1 * up;
    t.shoulderL.rotation.x = -2.5 * up; t.shoulderR.rotation.x = -2.5 * up;
    t.shoulderL.rotation.z = 0.25 * up; t.shoulderR.rotation.z = -0.25 * up;
    t.elbowL.rotation.x = -1.2 * up; t.elbowR.rotation.x = -1.2 * up;
    if (f >= 138) t.head.rotation.y = -0.15; // shot 4: stunned, looking at the pot side
  }
  const face = f < 54 ? "neutral" : f < BOOM ? "worried" : f < 138 ? "surprised" : f < 160 ? "surprised" : "cry";
  t.face(face, f >= BOOM && f < BOOM + 10 ? 2 : 0, f >= BOOM && f < 138 ? 0 : blinkAt(f, 7));

  // pot: rattle grows until the blast; then the lid flies (ballistic, spinning) and lands at CLANG on the counter
  const L = w.lid;
  L.position.set(0, 0.2, 0); L.rotation.set(0, 0, 0);
  if (k < 0) {
    const a = 0.004 + 0.02 * ss(f, 20, BOOM);
    L.position.y += a * Math.abs(Math.sin(f * 2.7)); L.rotation.z = a * 4 * Math.sin(f * 3.9); L.rotation.x = a * 3 * Math.sin(f * 2.3 + 1);
    w.pot.position.x = POT.x + 0.004 * ss(f, 40, BOOM) * Math.sin(f * 4.1);
  } else {
    w.pot.position.x = POT.x;
    const fly = Math.min(k, CLANG - BOOM) / 30; // seconds of flight
    L.position.set(-0.55 * fly, 0.2 + 3.4 * fly - 4.9 * fly * fly, 0.35 * fly);
    L.rotation.set(9 * fly, 0, 5 * fly);
    if (f >= CLANG) { L.position.y = Math.max(L.position.y, -0.12); L.rotation.set(0.15 * Math.exp(-(f - CLANG) / 4) * Math.sin(f - CLANG), 0, Math.PI * 0.02); }
  }
  // flash: hard white-orange spike, fast decay; bloom picks up the bulb-bright face of the pot
  w.flash.intensity = k >= 0 ? 40 * Math.exp(-k / 4) : 0;
  // steam jets from the valve before the blast
  w.steam.forEach((m, i) => {
    const life = 14, ph = (f + i * (life / w.steam.length)) % life, on = f < BOOM && f > 8;
    m.visible = on; if (!on) return;
    const u = ph / life, s = 0.025 + 0.07 * u;
    m.position.set(POT.x + 0.02 + 0.08 * (rnd(i) - 0.5) * u, POT.y + 0.28 + 0.45 * u, POT.z + 0.03 + 0.05 * (rnd(i + 4) - 0.5) * u);
    m.scale.setScalar(s * 2.6); m.material.opacity = 0.75 * (1 - u) * ss(f, 8, 20) * (0.6 + 0.6 * ss(f, 40, BOOM));
  });
  // smoke: a burst from the pot that rises, grows and thins
  w.smoke.forEach((m, i) => {
    const on = k >= 0; m.visible = on; if (!on) return;
    const u = Math.min(1, k / (70 + 30 * rnd(i + 9))), dir = new THREE.Vector3(rnd(i) - 0.6, 0.6 + rnd(i + 3), rnd(i + 5) - 0.3).normalize();
    const out = 0.12 + 0.38 * (1 - Math.exp(-k / 6)); // a low, wide cloud round the stove, then it rises
    m.position.copy(POT).addScaledVector(dir, out * (0.5 + rnd(i + 1) * 0.6)).add(new THREE.Vector3((rnd(i + 11) - 0.5) * 0.9 * Math.sqrt(u), 0.12 + 0.6 * u + (rnd(i + 13) - 0.5) * 0.3, (rnd(i + 17) - 0.5) * 0.4 * Math.sqrt(u)));
    m.scale.setScalar(2.4 * (0.08 + 0.16 * rnd(i + 2)) * (0.4 + 1.3 * Math.sqrt(u)));
    m.material.opacity = 0.95 * (1 - u) * Math.min(1, k / 2);
  });
}

// bulb flicker after the blast: on/off pattern before the plan's bohlam -> malam change finishes
const FLICKER = [1, 0, 1, 1, 0, 0, 1, 0, 0, 0];
function flickerAt(f: number) { const i = f - 104; return i >= 0 && i < FLICKER.length ? FLICKER[i] : -1; }

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  cam.layers.enable(NOINK); // the face plane, sky and smoke are on the NOINK layer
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
  const l = lightFromPlan(PLAN, f);
  if (l) {
    const fl = flickerAt(f);
    const p: LightPreset = fl === -1 ? l.p : fl ? "bohlam" : "malam";
    const to = fl === -1 ? l.to : undefined, t = fl === -1 ? l.t : 0;
    world.set.setLight(p, to, t);
    const on = fl === -1 ? (l.to ? 1 - l.t : 1) * (l.p === "bohlam" ? 1 : 0) : fl;
    world.bulb.emissiveIntensity = 2.5 * on;
    fx.grade.set(gradeFor(p), to && gradeFor(to), t);
  }
  const lit = world.bulb.emissiveIntensity / 2.5, fl = world.flash.intensity / 40;
  const tint = new THREE.Color("#3c4466").lerp(new THREE.Color("#c9b9a2"), lit).lerp(new THREE.Color("#ffb070"), Math.min(1, fl));
  for (const m of world.smoke) m.material.color.copy(new THREE.Color("#7a726b").multiply(tint));
  for (const m of world.steam) m.material.color.copy(new THREE.Color("#ffffff").multiply(tint));
  const s = camFromPlan(PLAN, cam, f, cam.aspect > 1, world.actors);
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
export const Ledakan: React.FC = () => {
  const { width, height } = useVideoConfig();
  useFont();
  return (
    <AbsoluteFill style={{ background: "#10131c" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.03, far: 60 }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
