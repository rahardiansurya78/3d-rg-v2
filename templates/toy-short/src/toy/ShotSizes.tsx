// Shot-size chart: one frame per shot size, same kitchen, same pose (look-test frame 120: Bu Ratmi stern, facing
// the camera). Each size frames a vertical span of Bu Ratmi with a fixed vertical FOV, so the SAME camera is rendered
// at 9:16 (ShotSizes) and 16:9 (ShotSizesWide): the frame height decides the size, the width only adds context.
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
import { GRADE_TOY, makeWorld, pose } from "./Look";

const FOV = 35;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
// Bu Ratmi stands at (0.3, 0, -0.4) turned -0.25 rad; feet y 0, eyes ~0.99, roller tops ~1.38
const SUBJ = new THREE.Vector3(0.3, 0, -0.4);
const FWD = new THREE.Vector3(Math.sin(-0.25), 0, Math.cos(-0.25));
const SIDE = new THREE.Vector3(FWD.z, 0, -FWD.x); // a little off-axis so faces read 3/4

// v9 = own vertical framing for 9:16: the same camera as 16:9 crops the sides (a 9:16 frame is only 56 % as wide as
// it is tall), so 9:16 frames a taller span around the same eye line, like the 5 s look test (CU there = 1.46 m tall).
type Size = { code: string; name: string; span?: number; centerY?: number; cInf: number; v9?: { span: number; centerY: number };
  custom?: { pos: [number, number, number]; look: [number, number, number]; fov: number; focus: number; fov9: number } };
export const SIZES: Size[] = [
  { code: "EWS", name: "Extreme Wide / Establishing", cInf: 0, custom: { pos: [2.35, 2.25, 2.1], look: [-0.7, 0.55, -1.0], fov: 62, focus: 4.5, fov9: 78 } },
  // spans follow TOY anatomy (feet 0, knee .18, waist .42, shoulder .72, chin .78, eyes .99, hair top 1.22, rollers 1.40)
  { code: "WS", name: "Wide / Long Shot", span: 2.6, centerY: 0.75, cInf: 0, v9: { span: 3.2, centerY: 1.0 } },
  { code: "FS", name: "Full Shot (kepala sampai kaki)", span: 1.62, centerY: 0.72, cInf: 2, v9: { span: 2.1, centerY: 0.85 } },
  { code: "MLS", name: "Medium Long (lutut ke atas)", span: 1.36, centerY: 0.83, cInf: 4, v9: { span: 1.85, centerY: 0.86 } },
  { code: "MS", name: "Medium Shot (pinggang ke atas)", span: 1.1, centerY: 0.94, cInf: 8, v9: { span: 1.65, centerY: 0.92 } },
  { code: "MCU", name: "Medium Close-Up (bahu ke atas)", span: 0.86, centerY: 1.04, cInf: 10, v9: { span: 1.45, centerY: 0.98 } },
  { code: "CU", name: "Close-Up (wajah penuh)", span: 0.6, centerY: 1.02, cInf: 11, v9: { span: 1.25, centerY: 1.02 } },
  { code: "ECU", name: "Extreme Close-Up (mata dan alis)", span: 0.3, centerY: 1.0, cInf: 12, v9: { span: 0.62, centerY: 1.0 } },
  { code: "INS", name: "Insert (detail benda: galon)", cInf: 12, custom: { pos: [-1.2, 1.3, -1.05], look: [-1.75, 1.15, -1.75], fov: 35, focus: 0.9, fov9: 52 } },
];
export const SIZE_FRAMES = SIZES.length;

const tmp = new THREE.Vector3();
function aim(cam: THREE.PerspectiveCamera, s: Size, wide: boolean) {
  if (s.custom) {
    cam.position.set(...s.custom.pos); cam.fov = wide ? s.custom.fov : s.custom.fov9; cam.lookAt(...s.custom.look);
    return s.custom.focus;
  }
  const span = wide || !s.v9 ? s.span! : s.v9.span, cy = wide || !s.v9 ? s.centerY! : s.v9.centerY;
  // frame the span at the FACE plane (0.21 m in front of the body centre), not at the body centre
  const d = span / 2 / TAN + 0.21;
  const side = wide ? 0.28 : 0.15; // less 3/4 offset in the narrow frame so the face stays centred
  tmp.copy(SUBJ).addScaledVector(FWD, d).addScaledVector(SIDE, d * side);
  cam.position.set(tmp.x, cy, tmp.z);
  cam.fov = FOV;
  cam.lookAt(SUBJ.x, cy, SUBJ.z);
  return d;
}

const Inner: React.FC = () => {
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
  pose(world, 120); // same pose in every size
  // this study keeps Bu Ratmi on her own mark, facing the camera side (the Look scene now stages her elsewhere)
  world.ratmi.root.position.copy(SUBJ); world.ratmi.root.rotation.y = -0.25;
  const s = SIZES[Math.min(f, SIZES.length - 1)];
  fx.lens.focus = aim(cam, s, cam.aspect > 1);
  fx.lens.cInf = s.cInf;
  cam.updateProjectionMatrix();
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
export const ShotSizes: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: FOV, near: 0.03, far: 60 }}>
        <Inner />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
