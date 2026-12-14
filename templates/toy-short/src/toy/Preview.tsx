// Library preview sheets (one still per frame): frame i = LIGHT_ORDER[i] on the warung set, seen from the plan's
// shot-1 camera. Used to check lights.ts presets (and later textures / props) before they go into a part.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect } from "./grade";
import { GRADE_TOY } from "./Look";
import { makeWarung } from "./sets/warung";
import { makeToy, idle, rbox, plastic } from "./toy";
import { TEGAR, SUMI } from "./cast";
import { LightPreset, gradeFor } from "./lights";

export const LIGHT_ORDER: LightPreset[] = ["siang", "sore", "malam", "bohlam", "neon"];

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const w = useMemo(() => {
    const set = makeWarung();
    const t = makeToy(TEGAR), s = makeToy(SUMI);
    t.root.position.set(0.45, 0, -0.5); t.root.rotation.y = -1.6;
    s.root.position.set(-0.15, 0.06, -1.45); s.root.rotation.y = 0.45;
    set.root.add(t.root, s.root);
    return { set, t, s };
  }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { color: "#4d3d2e", strength: 0.9, widthNear: 3.6, widthFar: 2.6, distNear: 1, distFar: 10, creaseScale: 0.75, depthLo: 0.004, depthHi: 0.015, angleLo: 32, angleHi: 48, farOpacity: 0.9, fadeNear: 30, fadeFar: 60 }),
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.1 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.35, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADE_TOY, 1),
  }), [cam, scene]);
  const preset = LIGHT_ORDER[Math.min(f, LIGHT_ORDER.length - 1)];
  w.set.setLight(preset); fx.grade.set(gradeFor(preset));
  idle(w.t, 40, 3); idle(w.s, 40, 4); w.t.face("neutral", 0, 0); w.s.face("smug", 0, 0);
  const wide = cam.aspect > 1;
  cam.position.set(...(wide ? [-0.6, 1.2, 2.6] : [-0.55, 1.25, 2.5]) as [number, number, number]);
  cam.fov = wide ? 34 : 58; cam.lookAt(...(wide ? [0.3, 0.85, -0.95] : [0.17, 0.85, -0.95]) as [number, number, number]); cam.updateProjectionMatrix();
  fx.lens.focus = 3.5; fx.lens.cInf = 2;
  return (
    <>
      <primitive object={w.set.root} dispose={null} />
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

export const LightPreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.03, far: 60 }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- texture sheet: one slab per paint.ts pattern under flat daylight (frame 0) ----------------------------------
import { wood, fabric, brick, roofTile, asphalt } from "./paint";
import { makeLights } from "./lights";
const TexInner: React.FC = () => {
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const root = useMemo(() => {
    const g = new THREE.Group();
    const maps = [wood(), fabric("#2f6b9e", "#e8e2d0", "kotak"), fabric("#8a2f4a", "#f0d9a8", "garis"), brick(), roofTile(), asphalt()];
    maps.forEach((m, i) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.05), new THREE.MeshStandardMaterial({ map: m, roughness: 0.8 }));
      mesh.position.set((i % 3) - 1, i < 3 ? 0.5 : -0.5, 0); g.add(mesh);
    });
    const rig = makeLights({ target: [0, 0, 0], bounds: 2, lampAt: [0, 2, 1] }); rig.set("siang"); g.add(rig.group);
    return g;
  }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  cam.position.set(0, 0, 3.2); cam.fov = 45; cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  scene.background = new THREE.Color("#1d1d1d");
  return <primitive object={root} dispose={null} />;
};
export const TexturePreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 45, near: 0.03, far: 60 }}><TexInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- prop sheet: one local .glb loaded, three recoloured clones on the warung forecourt (frame 0) -----------------
import { useGlb, placeProp } from "./props";
const PropInner: React.FC = () => {
  const { camera: c, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const src = useGlb("props/uji_slamet.glb");
  const set = useMemo(() => makeWarung(), []);
  const placed = useMemo(() => {
    if (!src) return null;
    const g = new THREE.Group();
    g.add(placeProp(src, { at: [-0.9, 0, -0.3], rotY: 0.5, height: 1.2 }));
    g.add(placeProp(src, { at: [0.1, 0, -0.2], rotY: 0.1, height: 1.2, recolor: { tee: "#d6402f", sarung: "#2f6b9e" } }));
    g.add(placeProp(src, { at: [1.1, 0, -0.3], rotY: -0.5, height: 0.8, recolor: { "*": "#9aa0a6" } }));
    return g;
  }, [src]);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  cam.position.set(0, 1.2, 3.0); cam.fov = 45; cam.lookAt(0.1, 0.6, -0.6); cam.updateProjectionMatrix();
  return <>{<primitive object={set.root} dispose={null} />}{placed && <primitive object={placed} dispose={null} />}</>;
};
export const PropPreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 45, near: 0.03, far: 60 }}><PropInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- action sheet: motion.ts on Bagas in the dapur (frame i = ACTIONS[i]), last frame = dapur under "bohlam" -------
import { makeDapur } from "./sets/dapur";
import { BAGAS } from "./cast";
import { walk as mWalk, turn as mTurn, point as mPoint, sit as mSit, bend as mBend, nod as mNod, squat as mSquat, kneel as mKneel } from "./motion";
export const ACTIONS = ["berdiri", "jalan", "jalan+lutut", "menoleh", "menunjuk", "duduk", "jongkok", "berlutut", "membungkuk", "menunduk", "bohlam"];
const ActInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const w = useMemo(() => { const d = makeDapur(); const b = makeToy(BAGAS); d.root.add(b.root); return { d, b }; }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { color: "#4d3d2e", strength: 0.9, widthNear: 3.6, widthFar: 2.6, distNear: 1, distFar: 10, creaseScale: 0.75, depthLo: 0.004, depthHi: 0.015, angleLo: 32, angleHi: 48, farOpacity: 0.9, fadeNear: 30, fadeFar: 60 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADE_TOY, 1),
  }), [cam, scene]);
  const a = ACTIONS[Math.min(f, ACTIONS.length - 1)];
  const b = w.b;
  idle(b, 40, 1);
  b.root.position.set(-0.1, 0, -0.55); b.root.rotation.y = 0.35; b.head.rotation.set(0, b.head.rotation.y, b.head.rotation.z);
  for (const g of [b.legL, b.legR, b.torso]) g.rotation.set(0, 0, 0);
  for (const g of [b.shoulderL, b.shoulderR, b.elbowL, b.elbowR]) g.rotation.set(g === b.shoulderL || g === b.shoulderR ? g.rotation.x : 0, 0, 0);
  const P = (x: number, z: number) => new THREE.Vector3(x, 0, z);
  if (a === "jalan") mWalk(b, 20, { from: P(-0.9, -0.9), to: P(0.4, -0.3), f0: 0, f1: 40 });
  if (a === "jalan+lutut") mWalk(b, 20, { from: P(-0.9, -0.9), to: P(0.4, -0.3), f0: 0, f1: 40, knees: true });
  if (a === "jongkok") mSquat(b, 40, { f0: 0, f1: 16 });
  if (a === "berlutut") mKneel(b, 40, { f0: 0, f1: 16 });
  if (a === "menoleh") mTurn(b, 30, { from: 0.35, to: 1.6, f0: 20, f1: 44, lead: 10 });
  if (a === "menunjuk") mPoint(b, 40, { side: "L", f0: 0, f1: 14, lift: 0.6 });
  if (a === "duduk") { b.root.position.set(1.0, 0, -0.4); b.root.rotation.y = -0.9; mSit(b, 40, { f0: 0, f1: 20, seat: 0.49 }); }
  if (a === "membungkuk") mBend(b, 40, { f0: 0, f1: 16 });
  if (a === "menunduk") mNod(b, 40, { f0: 0, f1: 12, amount: 0.45 });
  w.d.rig.set(a === "bohlam" ? "bohlam" : "siang"); fx.grade.set(gradeFor(a === "bohlam" ? "bohlam" : "siang"));
  b.face(a === "menoleh" ? "surprised" : "neutral", 0, 0);
  const at = a === "duduk" ? [1.0, 0.6, -0.4] : [-0.1, 0.6, -0.55];
  cam.position.set(at[0] - 0.6, 1.05, at[2] + 2.1); cam.fov = 42; cam.lookAt(at[0], at[1], at[2]); cam.updateProjectionMatrix();
  return (
    <>
      <primitive object={w.d.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};
export const ActionPreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: false, stencil: false }} camera={{ fov: 40, near: 0.03, far: 60 }}><ActInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- expression sheet: frame i = EXPRS[i] on Bu Sumi's face, close-up, flat daylight ------------------------------
import type { Expr } from "./toy";
export const EXPRS: Expr[] = ["neutral", "stern", "smug", "surprised", "worried", "laugh", "cry", "suspicious", "relieved", "shy", "sleepy", "angry"];
const ExprInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const w = useMemo(() => {
    const g = new THREE.Group(); const t = makeToy(SUMI); g.add(t.root);
    const rig = makeLights({ target: [0, 1, 0], bounds: 2, lampAt: [0, 2, 1] }); rig.set("siang"); g.add(rig.group);
    return { g, t };
  }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  idle(w.t, 40, 4);
  w.t.face(EXPRS[Math.min(f, EXPRS.length - 1)], 0, 0);
  cam.layers.enable(NOINK); // the face plane lives on the NOINK layer (normally enabled by InkPass)
  cam.position.set(0, 1.0, 1.25); cam.fov = 32; cam.lookAt(0, 0.98, 0); cam.updateProjectionMatrix();
  return <primitive object={w.g} dispose={null} />;
};
export const ExprPreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 32, near: 0.03, far: 60 }}><ExprInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- elbow test: frame i = ELBOW_TESTS[i]; side views of increasing elbow bend, then two everyday poses -----------
export const ELBOW_TESTS = ["siku 0°", "siku 45°", "siku 90°", "siku 120°", "siku 145°", "HP di telinga", "tangan di dagu", "garuk kepala"];
const ElbowInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const w = useMemo(() => {
    const g = new THREE.Group(); const t = makeToy(BAGAS); g.add(t.root);
    const phone = rbox(0.05, 0.1, 0.012, 0.008, plastic("#222", 0.3), 0, -0.02, 0.07); phone.visible = false; t.handR.add(phone);
    const rig = makeLights({ target: [0, 1, 0], bounds: 2, lampAt: [0, 2, 1] }); rig.set("siang"); g.add(rig.group);
    return { g, t, phone };
  }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const name = ELBOW_TESTS[Math.min(f, ELBOW_TESTS.length - 1)];
  const t = w.t;
  idle(t, 40, 1);
  for (const g of [t.shoulderR, t.elbowR, t.handR, t.shoulderL, t.elbowL]) g.rotation.set(0, 0, 0);
  t.face("neutral", 0, 0); w.phone.visible = false;
  const side = f < 5;
  if (side) { t.shoulderR.rotation.x = -0.35; t.elbowR.rotation.x = -[0, 0.785, 1.571, 2.094, 2.53][f]; }
  if (name === "HP di telinga") { t.shoulderR.rotation.set(-0.25, 0, 0.55); t.elbowR.rotation.x = -2.5; t.handR.rotation.set(0, -0.6, 0); w.phone.visible = true; t.head.rotation.z = -0.12; }
  if (name === "tangan di dagu") { t.shoulderR.rotation.set(-0.9, 0, -0.15); t.elbowR.rotation.x = -2.3; t.face("suspicious", 0, 0); }
  if (name === "garuk kepala") { t.shoulderR.rotation.set(-0.3, 0, 2.3); t.elbowR.rotation.set(-1.8, 0, 0); t.face("worried", 0, 0); }
  cam.layers.enable(NOINK);
  if (side) { cam.position.set(1.15, 0.85, 0.35); cam.lookAt(0, 0.75, 0.05); }
  else { cam.position.set(0.35, 1.0, 1.25); cam.lookAt(0.05, 0.85, 0); }
  cam.fov = 34; cam.updateProjectionMatrix();
  return <primitive object={w.g} dispose={null} />;
};
export const ElbowPreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 34, near: 0.03, far: 60 }}><ElbowInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- phone-to-ear comparison: frame i = PHONE_TESTS[i] (same toy, same light; camera per variant) ---------------
import { reach as mReach, touchPoint } from "./motion";
export const PHONE_TESTS = ["A secukupnya", "A dipaksakan", "A + sudut kamera", "B lengan molor", "C HP di depan dada",
  "tangan di dagu", "garuk puncak kepala", "garuk belakang kepala", "garuk belakang telinga"];
const PhoneInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const w = useMemo(() => {
    const g = new THREE.Group(); const t = makeToy(BAGAS); g.add(t.root);
    const phone = rbox(0.016, 0.13, 0.065, 0.008, plastic("#22262b", 0.3), -0.078, 0.02, 0.0); t.handR.add(phone); // palm side, toward the head
    const rig = makeLights({ target: [0, 1, 0], bounds: 2, lampAt: [0, 2, 1] }); rig.set("siang"); g.add(rig.group);
    return { g, t, phone };
  }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const v = PHONE_TESTS[Math.min(f, PHONE_TESTS.length - 1)];
  const t = w.t;
  idle(t, 40, 1);
  for (const g of [t.shoulderR, t.elbowR, t.handR]) { g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); }
  t.head.rotation.z = 0; t.head.rotation.x = 0; t.torso.rotation.z = 0; w.phone.position.set(-0.078, 0.02, 0); w.phone.rotation.set(0, 0, 0);
  t.face("neutral", 1, 0);
  const ear = (dx: number) => { t.root.updateMatrixWorld(true); return t.head.localToWorld(new THREE.Vector3(0.27 + dx, 0.22, 0.0)); };
  let left = { gap: 0, inside: 0 };
  if (v === "A secukupnya") { t.head.rotation.z = -0.15; t.torso.rotation.z = -0.04; t.shoulderR.position.y = 0.3; left = mReach(t, 40, { side: "R", target: ear(0.13), f0: 0, f1: 1 }); }
  if (v === "A dipaksakan") { t.head.rotation.z = -0.5; t.torso.rotation.z = -0.1; left = mReach(t, 40, { side: "R", target: ear(0.13), f0: 0, f1: 1 }); }
  if (v === "A + sudut kamera") { t.head.rotation.z = -0.15; t.torso.rotation.z = -0.04; left = mReach(t, 40, { side: "R", target: ear(0.22), f0: 0, f1: 1 }); }
  if (v === "B lengan molor") { t.elbowR.scale.set(1, 1.3, 1); left = mReach(t, 40, { side: "R", target: ear(0.13), f0: 0, f1: 1 }); }
  if (v === "C HP di depan dada") { t.head.rotation.x = 0.4; t.face("neutral", 0, 0); w.phone.rotation.set(0, Math.PI / 2, -1.2); w.phone.position.set(0, 0.0, 0.07);
    t.root.updateMatrixWorld(true); left = mReach(t, 40, { side: "R", target: t.torso.localToWorld(new THREE.Vector3(0.08, 0.2, 0.3)), f0: 0, f1: 1 }); }
  // hand-to-head targets in HEAD space (head box: x +-0.25, y 0..0.46, z +-0.21; hair to y ~0.6)
  const onHead = (x: number, y: number, z: number) => { t.root.updateMatrixWorld(true); return t.head.localToWorld(new THREE.Vector3(x, y, z)); };
  const noPhone = () => { w.phone.visible = false; };
  w.phone.visible = true;
  // targets = where the hand CENTRE goes to touch the surface point (touchPoint pushes it out by the hand thickness)
  if (v === "tangan di dagu") { noPhone(); t.head.rotation.z = -0.06; t.face("suspicious", 0, 0); t.root.updateMatrixWorld(true); left = mReach(t, 40, { side: "R", target: touchPoint(t.head, [0.03, 0.05, 0.2], [0, -0.35, 1]), f0: 0, f1: 1 }); }
  if (v === "garuk puncak kepala") { noPhone(); t.head.rotation.x = 0.12; t.face("worried", 0, 0); t.root.updateMatrixWorld(true); left = mReach(t, 40, { side: "R", target: touchPoint(t.head, [0.12, 0.58, 0.0], [0, 1, 0]), f0: 0, f1: 1 }); }
  if (v === "garuk belakang kepala") { noPhone(); t.head.rotation.x = 0.1; t.face("worried", 0, 0); t.root.updateMatrixWorld(true); left = mReach(t, 40, { side: "R", target: touchPoint(t.head, [0.14, 0.32, -0.25], [0.3, 0, -1]), f0: 0, f1: 1 }); }
  if (v === "garuk belakang telinga") { noPhone(); t.head.rotation.x = 0.1; t.head.rotation.z = -0.06; t.face("shy", 0, 0); t.root.updateMatrixWorld(true); left = mReach(t, 40, { side: "R", target: touchPoint(t.head, [0.26, 0.14, -0.12], [1, -0.2, -0.6]), f0: 0, f1: 1 }); }
  if (v !== "B lengan molor") t.shoulderR.position.y = 0.29;
  console.log(`PHONE ${v}: gap ${left.gap.toFixed(3)} m, inside body ${left.inside.toFixed(3)} m`);
  cam.layers.enable(NOINK);
  if (v === "A + sudut kamera") { cam.position.set(1.05, 1.0, 1.45); cam.lookAt(0.12, 0.85, 0); } // hand + phone cover the gap
  else if (v.startsWith("garuk")) { cam.position.set(1.15, 1.1, 1.45); cam.lookAt(0.08, 0.92, 0); } // three-quarter: shows the hand behind / on top
  else { cam.position.set(0.55, 1.0, 1.85); cam.lookAt(0.1, 0.82, 0); }
  cam.fov = 34; cam.updateProjectionMatrix();
  return <primitive object={w.g} dispose={null} />;
};
export const PhonePreview: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 34, near: 0.03, far: 60 }}><PhoneInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- character sheet (lembar tokoh): frames 0-3 = turnaround (depan, 3/4, samping, belakang), 4.. = EXPRS close-ups.
// One toy from CAST (props {"who": "SUMI"}) or a spec under test (props {"spec": {...ToySpec}}); scripts/char_sheet.py
// renders every frame and tiles them into one sheet to approve before the character goes into a part.
import { getInputProps } from "remotion";
import { CAST } from "./cast";
import type { ToySpec } from "./toy";
export const CHAR_VIEWS = ["depan", "3/4", "samping", "belakang"];
export const CHAR_FRAMES = CHAR_VIEWS.length + EXPRS.length;
const CharInner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const w = useMemo(() => {
    const p = getInputProps() as { who?: string; spec?: ToySpec };
    const spec = p.spec ?? (CAST as Record<string, ToySpec>)[p.who ?? "SUMI"];
    if (!spec) throw new Error(`CharSheet: no CAST entry ${p.who}`);
    const g = new THREE.Group(); const t = makeToy(spec); g.add(t.root);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshStandardMaterial({ color: "#e8e2d6", roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
    const rig = makeLights({ target: [0, 1, 0], bounds: 2, lampAt: [0, 2, 1] }); rig.set("siang"); g.add(rig.group);
    return { g, t, k: spec.scale ?? 1 };
  }, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  idle(w.t, 40, 4);
  w.t.root.rotation.y = 0;
  cam.layers.enable(NOINK);
  const k = w.k;
  if (f < CHAR_VIEWS.length) {
    w.t.face("neutral", 0, 0);
    w.t.root.rotation.y = [0, -0.7, -Math.PI / 2, Math.PI][f];
    cam.position.set(0, 0.75 * k, 3.1); cam.fov = 30; cam.lookAt(0, 0.66 * k, 0);
  } else {
    w.t.face(EXPRS[Math.min(f - CHAR_VIEWS.length, EXPRS.length - 1)], 0, 0);
    cam.position.set(0, 1.0 * k, 1.25); cam.fov = 32; cam.lookAt(0, 0.98 * k, 0);
  }
  cam.updateProjectionMatrix();
  return <primitive object={w.g} dispose={null} />;
};
export const CharSheet: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 30, near: 0.03, far: 60 }}><CharInner /></ThreeCanvas>
    </AbsoluteFill>
  );
};
