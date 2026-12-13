// Two-person staging test: Bagas hands Bu Ratmi a lunch box in the Kos Kotak kitchen. One frame per setup:
//   0 two-shot (16:9 brief: rule of thirds, mid-thigh to head + headroom, box between them at chest-belly height;
//     rendered at 9:16 the SAME camera shows why it cannot be reused)
//   1 9:16 A: both in one frame, staged in depth (giver near-left, receiver far-right)
//   2 9:16 B: over the shoulder of the giver
//   3-5 9:16 C: MCU giver -> insert hands + box -> CU receiver (cut sequence)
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
import { GRADE_TOY } from "./Look";
import { makeKitchen } from "./set";
import { makeToy, idle, blinkAt, plastic, rbox, Toy, Mouth } from "./toy";
import { Overlay, Cue } from "./overlay";
import { useFont } from "./Look";

const GIVER = new THREE.Vector3(-0.35, 0, 0.1), TAKER = new THREE.Vector3(0.55, 0, 0.1);
const BOX = new THREE.Vector3(0.1, 0.6, 0.12); // between them, chest-belly height (waist .42, shoulder .72)

function lidLabel() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff6d8"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#2a2a2a"; g.font = "bold 64px Arial"; g.textAlign = "center";
  g.fillText("BUAT BU RATMI", 256, 110); g.font = "bold 46px Arial"; g.fillText("dari Bagas :)", 256, 190);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

type W = { root: THREE.Group; giver: Toy; taker: Toy; box: THREE.Group };
function makeWorld(): W {
  const root = new THREE.Group();
  root.add(makeKitchen().root);
  const giver = makeToy({ skin: "#c68a5a", hair: "spiky", hairColor: "#3a2f2c", top: "#2f6b4f", bottom: "#7d7f82", sandal: "#2f5fb0" });
  const taker = makeToy({ skin: "#e3b083", hair: "rollers", hairColor: "#3b3030", top: "#6b4c8a", topPattern: "flowers", dress: true, bottom: "#6b4c8a", sandal: "#7a4f9a" });
  giver.root.position.copy(GIVER); giver.root.rotation.y = Math.PI / 2 - 0.35; // facing her, turned a little to camera
  taker.root.position.copy(TAKER); taker.root.rotation.y = -Math.PI / 2 + 0.35;
  // lunch box: cream tub, blue lid, label on the lid (readable in the insert)
  const box = new THREE.Group(); box.position.copy(BOX); box.rotation.y = 0.25;
  box.add(rbox(0.26, 0.1, 0.18, 0.02, plastic("#f1ede2", 0.5), 0, 0, 0));
  box.add(rbox(0.27, 0.035, 0.19, 0.015, plastic("#2f7fd6", 0.4), 0, 0.065, 0));
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshStandardMaterial({ map: lidLabel(), roughness: 0.8 }));
  lab.rotation.x = -Math.PI / 2; lab.position.y = 0.084; box.add(lab);
  root.add(giver.root, taker.root, box);
  return { root, giver, taker, box };
}

function pose(w: W) {
  const { giver: g, taker: t } = w;
  idle(g, 40, 1); idle(t, 40, 2);
  // both arms forward to the box (shoulder pitch raises the arm forward; a little inward roll)
  for (const [toy, reach] of [[g, -1.2], [t, -1.05]] as const) {
    toy.shoulderL.rotation.x = reach; toy.shoulderR.rotation.x = reach;
    toy.shoulderL.rotation.z = 0.18; toy.shoulderR.rotation.z = -0.18;
    toy.elbowL.rotation.x = -0.25; toy.elbowR.rotation.x = -0.25;
  }
  g.head.rotation.x = 0.12; // shy, looking slightly down
  g.face("smug", 0, 0);
  t.face("surprised", 2, 0);
}

type Cam = { pos: [number, number, number]; look: [number, number, number]; fov: number; focus: number; cInf: number };
export const SETUPS: { code: string; cam: Cam }[] = [
  // two-shot: vertical span 1.45 m (mid-thigh .12 -> 1.57 with headroom), 16:9 width 2.58 m -> thirds 0.86 m apart
  { code: "TWO", cam: { pos: [0.1, 0.98, 2.8], look: [0.1, 0.94, 0.1], fov: 35, focus: 2.6, cInf: 5 } },
  { code: "A", cam: { pos: [-1.95, 1.25, 1.6], look: [0.3, 0.86, 0.05], fov: 34, focus: 2.7, cInf: 6 } },
  { code: "B", cam: { pos: [-1.5, 1.25, 1.05], look: [0.45, 0.82, 0.1], fov: 42, focus: 2.2, cInf: 9 } },
  { code: "C1", cam: { pos: [0.97, 0.99, 2.22], look: [-0.16, 0.74, 0.1], fov: 35, focus: 2.5, cInf: 9 } },
  { code: "C2", cam: { pos: [0.1, 1.12, 0.74], look: [0.1, 0.64, 0.12], fov: 46, focus: 0.85, cInf: 11 } }, // lid label in the purple (key message) zone
  { code: "C3", cam: { pos: [-0.65, 1.07, 2.05], look: [0.37, 0.82, 0.1], fov: 51, focus: 2.3, cInf: 10 } }, // box clear of the red left margin
  // 16:9 versions of the C sequence (render with HandoverWide): "dirty" singles keep the other person at the edge,
  // subject on a third line; the insert shows both pairs of hands
  { code: "C1W", cam: { pos: [0.12, 1.0, 1.22], look: [-0.1, 0.9, 0.1], fov: 31, focus: 1.2, cInf: 9 } },
  { code: "C2W", cam: { pos: [0.1, 1.08, 0.66], look: [0.1, 0.66, 0.12], fov: 37, focus: 0.68, cInf: 11 } }, // lid label = key message, centred
  { code: "C3W", cam: { pos: [-0.2, 1.04, 1.38], look: [0.28, 0.96, 0.1], fov: 31, focus: 1.45, cInf: 10 } },
];
export const HANDOVER_FRAMES = SETUPS.length;

const Inner: React.FC<{ anim?: boolean }> = ({ anim = false }) => {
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
  let s: Cam;
  if (anim) { // option 2 "mirror": same cuts in both formats, each shot framed per format, slow push-in
    poseAt(world, f);
    const i = f < CUT1 ? 0 : f < CUT2 ? 1 : 2, k = f - [0, CUT1, CUT2][i];
    s = SETUPS.find((x) => x.code === `C${i + 1}${cam.aspect > 1 ? "W" : ""}`)!.cam;
    const push = 1 - 0.0011 * k;
    cam.position.set(s.look[0] + (s.pos[0] - s.look[0]) * push, s.look[1] + (s.pos[1] - s.look[1]) * push, s.look[2] + (s.pos[2] - s.look[2]) * push);
  } else {
    pose(world);
    s = SETUPS[Math.min(f, SETUPS.length - 1)].cam;
    cam.position.set(...s.pos);
  }
  cam.fov = s.fov; cam.lookAt(...s.look); cam.updateProjectionMatrix();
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
export const Handover: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 35, near: 0.03, far: 60 }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// ---- option 2 as a moving 5 s test ---------------------------------------------------------------------------------
export const HANDC_FRAMES = 150;
const CUT1 = 45, CUT2 = 90; // C1 giver | C2 insert | C3 receiver
const sm = THREE.MathUtils.smootherstep;
const SPEAK_C: ["g" | "t", number, number][] = [["g", 6, 38], ["t", 98, 146]];
const mouthAt = (who: "g" | "t", f: number): Mouth =>
  SPEAK_C.some(([w, a, b]) => w === who && f >= a && f < b) ? ([0, 1, 2, 2, 1, 0, 2, 1] as Mouth[])[f % 8] : 0;
const CUES_C: Cue[] = [
  { a: 4, b: 40, text: "INI... BUAT IBU", who: "BAGAS" },
  { a: 45, b: 66, text: "NASI GORENG" },
  { a: 66, b: 90, text: "TELORNYA DUA" },
  { a: 96, b: 120, text: "BUAT IBU?", who: "BU RATMI" },
  { a: 120, b: 150, text: "KAMU NGUTANG APA?", who: "BU RATMI" },
];
function arms(t: Toy, reach: number) {
  t.shoulderL.rotation.x = reach; t.shoulderR.rotation.x = reach;
  t.shoulderL.rotation.z = 0.18; t.shoulderR.rotation.z = -0.18;
  t.elbowL.rotation.x = -0.25; t.elbowR.rotation.x = -0.25;
}
function poseAt(w: W, f: number) {
  const { giver: g, taker: t, box } = w;
  idle(g, f, 1); idle(t, f, 2);
  const give = sm(f, 0, 40), take = sm(f, 40, 80), pull = sm(f, 96, 130);
  arms(g, -0.75 - 0.45 * give + 0.4 * pull); // Bagas pushes the box out, lets go as she pulls it in
  arms(t, -0.3 - 0.75 * take);
  box.position.set(-0.1 + 0.2 * give + 0.18 * pull, 0.56 + 0.04 * give + 0.03 * pull, 0.12);
  g.head.rotation.x = 0.12;
  g.face("smug", mouthAt("g", f), blinkAt(f, 3));
  t.face(f < 92 ? "neutral" : f < 120 ? "surprised" : "stern", mouthAt("t", f), blinkAt(f, 7));
}
export const HandoverC: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  useFont();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 35, near: 0.03, far: 60 }}>
        <Inner anim />
      </ThreeCanvas>
      <Overlay f={f} cues={CUES_C} wide={width > height} />
    </AbsoluteFill>
  );
};
