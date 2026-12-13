// 5 s night test (150 f): Kos Kotak kitchen at 02:10. Shot A (0-74) wide: Bagas hides next to the fridge, phone
// torch on the gallon. Shot B (75-149) close-up: Bagas lit from below by the phone; Bu Ratmi steps out of the dark
// behind him: "Ngapain kamu?". Night look per visual_style.md §4: blue-violet grade, warm practical (phone torch);
// reference dark shots measure luma ~.37 (p10-p90 .25-.41), saturation ~.49.
// Ported to the template (priority 6, 10 Dec 2026) from D:\Video\Animasi\toy-short\src\toy\Night.tsx: the kitchen's
// own night branch is gone, the night now comes from the light rig (lights.ts preset "malam") + GRADE_TOY_NIGHT, and
// the cast from cast.ts. The phone torch stays the scene's own practical light.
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
import { GRADE_TOY_NIGHT } from "./lights";
import { BAGAS, BU_RATMI } from "./cast";
import { makeKitchen } from "./set";
import { makeToy, idle, blinkAt, plastic, rbox, Mouth, Toy } from "./toy";
import { Overlay, Cue } from "./overlay";
import { useFont } from "./Look";

export const NIGHT_FRAMES = 150;
const CUT = 75;

const CUES: Cue[] = [
  { a: 0, b: 26, text: "JAM DUA LEWAT SEPULUH" },
  { a: 26, b: 50, text: "GUE NGUMPET" },
  { a: 50, b: 75, text: "DI SEBELAH KULKAS" },
  { a: 78, b: 110, text: "TERUS ADA YANG NEPUK" },
  { a: 114, b: 150, text: "NGAPAIN KAMU?" },
];
const SPEAK: [number, number][] = [[114, 140]];
const flap = (f: number): Mouth => (SPEAK.some(([a, b]) => f >= a && f < b) ? ([0, 1, 2, 2, 1, 0, 2, 1] as Mouth[])[f % 8] : 0);

type W = { root: THREE.Group; bagas: Toy; ratmi: Toy; torch: THREE.SpotLight; phone: THREE.Object3D };
function makeWorld(): W {
  const root = new THREE.Group();
  const k = makeKitchen();
  k.setLight("malam");
  root.add(k.root);
  const bagas = makeToy(BAGAS);
  bagas.root.position.set(-0.45, 0, -1.25);
  const ratmi = makeToy(BU_RATMI);
  ratmi.root.position.set(0.15, 0, -1.75);
  // phone in Bagas' right hand: dark body, glowing screen (bloom), warm torch spotlight
  const phone = rbox(0.09, 0.16, 0.02, 0.01, plastic("#1b1b1f", 0.4), 0, -0.04, 0.08);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.14), new THREE.MeshBasicMaterial({ color: new THREE.Color("#dfe9ff").multiplyScalar(1.25) }));
  screen.position.set(0, 0, -0.011); screen.rotation.y = Math.PI;
  phone.add(screen);
  bagas.handR.add(phone);
  const torch = new THREE.SpotLight("#ffe9c8", 9, 7, 0.55, 0.7, 1.6);
  torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -0.0005;
  root.add(bagas.root, ratmi.root, torch, torch.target); // torch lives in world space, placed at the phone each frame
  return { root, bagas, ratmi, torch, phone };
}

function pose(w: W, f: number) {
  const { bagas: b, ratmi: r, torch } = w;
  idle(b, f, 1); idle(r, f, 2);
  b.shoulderR.rotation.x = -1.2; b.elbowR.rotation.x = -0.3; // phone held out
  b.shoulderL.rotation.x = -0.2;
  if (f < CUT) {
    b.root.rotation.y = -1.35; // facing the dispenser
    b.head.rotation.y += -0.1;
    w.root.updateMatrixWorld(true); w.phone.getWorldPosition(torch.position); torch.target.position.set(-1.75, 1.15, -1.75); // on the gallon
    b.face("worried", 0, blinkAt(f, 3));
    r.root.visible = false;
  } else {
    b.root.rotation.y = 0.15; // turned to camera, phone held low, torch lighting his face from below
    b.shoulderR.rotation.x = -0.55; b.elbowR.rotation.x = -1.25;
    w.root.updateMatrixWorld(true); w.phone.getWorldPosition(torch.position); torch.target.position.set(-0.45, 1.6, -1.1); // up into his face
    b.face(f < 100 ? "worried" : "surprised", 0, f < 100 ? blinkAt(f, 3) : 0);
    r.root.visible = f >= 96; // steps into the torch light
    const u = THREE.MathUtils.smootherstep(f, 96, 112);
    r.root.position.set(0.15 + 0.2 * u, 0, -1.75 + 0.2 * u);
    r.root.rotation.y = -0.2;
    r.shoulderR.rotation.x = -1.1 * u; r.elbowR.rotation.x = -0.2; // hand toward his shoulder
    r.face("stern", flap(f), blinkAt(f, 7));
  }
}

const tA = new THREE.Vector3(), tB = new THREE.Vector3();
function camera(cam: THREE.PerspectiveCamera, f: number, wide: boolean) {
  if (f < CUT) {
    cam.position.copy(tA.set(1.0, 1.35, 2.35).lerp(tB.set(0.85, 1.3, 2.15), THREE.MathUtils.smootherstep(f / CUT, 0, 1)));
    cam.fov = (wide ? 42 : 50) * (1 - 0.0009 * f);
    cam.lookAt(-0.85, 0.75, -1.45);
    return { focus: 3.7, cInf: 2 };
  }
  const k = f - CUT;
  // close two-shot for the expressions; 9:16 aims a little right so Bu Ratmi's face clears the red lower-right margin
  cam.position.set(-0.75, 1.08, 0.75);
  cam.fov = (wide ? 40 : 43) * (1 - 0.0011 * k);
  cam.lookAt(wide ? -0.12 : 0.15, 1.0, -1.45);
  return { focus: 2.15, cInf: 11 };
}

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const world = useMemo(makeWorld, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { color: "#1e1a24", strength: 1, widthNear: 3.6, widthFar: 2.6, distNear: 1, distFar: 10, creaseScale: 0.75, depthLo: 0.004, depthHi: 0.015, angleLo: 32, angleHi: 48, farOpacity: 0.9, fadeNear: 30, fadeFar: 60 }),
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.1 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADE_TOY_NIGHT, 1),
  }), [cam, scene]);
  pose(world, f);
  const d = camera(cam, f, cam.aspect > 1);
  cam.updateProjectionMatrix();
  fx.lens.focus = d.focus;
  fx.lens.cInf = d.cInf;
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
export const NightTest: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  useFont();
  return (
    <AbsoluteFill style={{ background: "#0b1430" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.05, far: 60 }}>
        <Inner />
      </ThreeCanvas>
      <Overlay f={f} cues={CUES} wide={width > height} />
    </AbsoluteFill>
  );
};
