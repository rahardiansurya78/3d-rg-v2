// 5 s look test (150 f, 30 fps, 1080x1920): Kos Kotak SET-02 kitchen by day. Shot A (0-74) medium-wide: Bagas stares
// at the empty gallon, Bu Ratmi waits with her book; Shot B (75-149) close-up of Bu Ratmi: "Ibu nggak marah. Ibu cuma
// nyatet." Targets from references/STYLE_BIBLE.md: slow push-in 0.08-0.11 %/f, cut ~2.5 s, luma ~.50, no crushed
// blacks, thin dark-grey ink on characters AND world, subtitle 2-3 words caps condensed bold at ~70 % height.
// Post chain reused from the bridge/egg projects: InkPass -> lens blur -> bloom -> NEUTRAL tone map -> grade.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GradeParams } from "./grade";

// warm, soft, lifted blacks: reference p5 ~.23, contrast ~.157, cream highlights (STYLE_BIBLE.md)
export const GRADE_TOY: GradeParams = { ky: [0.1, 0.19, 0.33, 0.58, 0.78, 0.87, 0.92], sat: [0.9, 0.83, 0.8], tintS: [-0.006, 0.006], tintM: [-0.016, 0.008], tintH: [-0.02, 0.01], vig: [0.1, 0.5] };
import { makeKitchen } from "./set";
import { makeToy, idle, blinkAt, plastic, rbox, Mouth, Toy } from "./toy";
import { Overlay, Cue, SUB_FONT } from "./overlay";

export const LOOK_FRAMES = 150;
const CUT = 75;

// ---- timeline -------------------------------------------------------------------------------------------------
const CUES: Cue[] = [
  { a: 0, b: 22, text: "GALON KOS GUE" },
  { a: 22, b: 48, text: "HABIS TIAP MALEM" },
  { a: 48, b: 75, text: "NGGAK ADA YANG NGAKU" },
  { a: 78, b: 111, text: "IBU NGGAK MARAH", who: "BU RATMI" },
  { a: 113, b: 150, text: "IBU CUMA NYATET", who: "BU RATMI" },
];
const SPEAK: [number, number][] = [[78, 108], [113, 142]]; // Bu Ratmi's lines (lip flap)
const flap = (f: number): Mouth => {
  if (!SPEAK.some(([a, b]) => f >= a && f < b)) return 0;
  return ([0, 1, 2, 2, 1, 0, 2, 1] as Mouth[])[f % 8];
};

// ---- world ----------------------------------------------------------------------------------------------------
export type W = { root: THREE.Group; bagas: Toy; ratmi: Toy };
export function makeWorld(): W {
  const root = new THREE.Group();
  const set = makeKitchen();
  root.add(set.root);
  const bagas = makeToy({ skin: "#c68a5a", hair: "spiky", hairColor: "#3a2f2c", top: "#2f6b4f", bottom: "#7d7f82", sandal: "#2f5fb0" });
  bagas.root.position.copy(BAGAS_AT);
  const ratmi = makeToy({ skin: "#e3b083", hair: "rollers", hairColor: "#3b3030", top: "#6b4c8a", topPattern: "flowers", dress: true, bottom: "#6b4c8a", sandal: "#7a4f9a" });
  // the "Buku Dosa Kos": batik notebook in her left hand
  const book = rbox(0.2, 0.26, 0.05, 0.01, plastic("#6e3f22", 0.8), 0, -0.02, 0.06);
  book.rotation.x = 1.0;
  ratmi.handL.add(book);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), plastic("#2a5bd6", 0.4));
  pen.position.set(0.02, 0.02, 0.05); pen.rotation.z = 0.4;
  ratmi.handR.add(pen);
  root.add(bagas.root, ratmi.root);
  return { root, bagas, ratmi };
}

// Staging (real-world logic): Bagas stands at the dispenser looking up at the empty gallon. Bu Ratmi walks in from
// the right (profile, ~0.9 m in 1.6 s) and stops at normal talking distance (~0.85 m). Bagas hears her, his head turns
// first and his body follows. Both end up facing each other, each cheated ~25° toward the camera side (+z).
const BAGAS_AT = new THREE.Vector3(-0.95, 0, -1.0);
const RATMI_FROM = new THREE.Vector3(0.75, 0, -0.62), RATMI_TO = new THREE.Vector3(-0.12, 0, -0.72);
// yaw convention: facing = (sin y, 0, cos y). Face-to-face yaws are 1.25 / -1.9; they stand in an open "V" toward
// the camera side (+z): Bagas cheated 0.4, Bu Ratmi (the speaker) 0.8 so her face reads.
const B_GALLON = -1.0, B_TALK = 1.25 - 0.4;
const R_WALK = Math.atan2(RATMI_TO.x - RATMI_FROM.x, RATMI_TO.z - RATMI_FROM.z), R_TALK = -1.9 + 0.8;
const ss = THREE.MathUtils.smootherstep;

export function pose(w: W, f: number) {
  const { bagas: b, ratmi: r } = w;
  idle(b, f, 1); idle(r, f, 2);
  // Bagas: hands on hips; looks up at the gallon, hears her (head leads), then turns his body to her
  b.shoulderL.rotation.z = -0.55; b.elbowL.rotation.z = 1.5; b.shoulderR.rotation.z = 0.55; b.elbowR.rotation.z = -1.5;
  const headT = ss(f, 40, 52), bodyT = ss(f, 46, 72);
  b.root.rotation.y = B_GALLON + (B_TALK - B_GALLON) * bodyT;
  b.head.rotation.x = -0.18 * (1 - headT);
  b.head.rotation.y += 0.9 * (headT - bodyT); // head turns ahead of the body, then settles
  b.face(f < 44 ? "worried" : "surprised", 0, blinkAt(f, 3));

  // Bu Ratmi: walk in (eased), step cycle on the legs, then turn to face Bagas
  const walk = ss(f, 22, 70);
  r.root.position.lerpVectors(RATMI_FROM, RATMI_TO, walk);
  const moving = Math.sin(Math.PI * Math.min(1, Math.max(0, (f - 22) / 48))); // 0 at start/stop, 1 mid-walk
  const phase = walk * RATMI_FROM.distanceTo(RATMI_TO) / 0.3 * Math.PI; // one step every 0.3 m
  r.legL.rotation.x = 0.42 * moving * Math.sin(phase); r.legR.rotation.x = -0.42 * moving * Math.sin(phase);
  r.root.position.y = 0.018 * moving * Math.abs(Math.sin(phase));
  r.root.rotation.y = R_WALK + (R_TALK - R_WALK) * ss(f, 62, 80);
  r.shoulderL.rotation.x = -0.35; r.elbowL.rotation.x = -1.35; r.shoulderL.rotation.z = -0.05;
  r.shoulderR.rotation.x = -0.6 + (f >= 113 ? 0.12 * Math.sin(f * 0.5) : 0); r.elbowR.rotation.x = -0.9;
  if (f >= CUT) r.head.rotation.x = -0.06;
  r.face(f >= CUT ? "stern" : "neutral", flap(f), blinkAt(f, 7));
}

// camera keys per shot: position, look target, fov; every hold pushes in (fov shrinks ~0.1 %/f)
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
function camera(cam: THREE.PerspectiveCamera, f: number, wide = false) {
  if (f < CUT) {
    const u = f / CUT;
    tmpA.set(0.75, 1.5, 2.7).lerp(tmpB.set(0.62, 1.46, 2.5), THREE.MathUtils.smootherstep(u, 0, 1));
    cam.position.copy(tmpA);
    cam.fov = (wide ? 42 : 66) * (1 - 0.0009 * f); // 9:16 wider so Bu Ratmi stays out of the red right margin
    if (wide) cam.lookAt(-0.3, 0.85, -0.95); else cam.lookAt(-0.42, 0.85, -0.95);
    return { focus: 4.0, cInf: 2 };
  }
  const k = f - CUT;
  // Both formats shoot from Bagas's side (camera left), aimed toward Bu Ratmi, so the speaker's face reads 3/4.
  // 16:9: two-shot, Bagas in the left part, Bu Ratmi in the right part. 9:16: single on Bu Ratmi, Bagas's shoulder at the edge.
  if (wide) cam.position.set(-0.5, 1.1, 1.45); else cam.position.set(-0.72, 1.1, 0.78);
  cam.fov = (wide ? 33 : 46) * (1 - 0.0011 * k);
  if (wide) cam.lookAt(-0.45, 0.84, -0.85); else cam.lookAt(-0.2, 0.9, -0.72);
  cam.rotateZ(0.02);
  return { focus: wide ? 2.3 : 1.65, cInf: 11 };
}

// ---- render ---------------------------------------------------------------------------------------------------
const makeBloom = () => new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.35, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
type PostToggles = { ink: boolean; lens: boolean; grade: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, grade: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera: c, scene, gl } = useThree();
  const cam = c as THREE.PerspectiveCamera;
  const world = useMemo(makeWorld, []);
  const on = useMemo(toggles, []);
  useMemo(() => { gl.shadowMap.type = THREE.PCFSoftShadowMap; }, [gl]);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, cam, { color: "#4d3d2e", strength: 0.9, widthNear: 3.6, widthFar: 2.6, distNear: 1, distFar: 10, creaseScale: 0.75, depthLo: 0.004, depthHi: 0.015, angleLo: 32, angleHi: 48, farOpacity: 0.9, fadeNear: 30, fadeFar: 60 }),
    lens: new LensBlur({ maxCoC: 20, nearScale: 1.1 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADE_TOY, 1),
  }), [cam, scene]);
  fx.ink.debug = (getInputProps() as { post?: { inkDebug?: number } }).post?.inkDebug ?? 0;
  pose(world, f);
  const d = camera(cam, f, cam.aspect > 1); // 16:9 volume renders re-frame the same shots
  cam.updateProjectionMatrix();
  fx.lens.focus = d.focus;
  fx.lens.cInf = d.cInf;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        {on.ink ? <primitive object={fx.ink} dispose={null} /> : <></>}
        {on.lens ? <primitive object={fx.lens.pre} dispose={null} /> : <></>}
        {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : <></>}
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        {on.grade ? <primitive object={fx.grade} dispose={null} /> : <></>}
      </EffectComposer>
    </>
  );
};

export const useFont = () => {
  const [h] = useState(() => delayRender("font"));
  useEffect(() => {
    const ff = new FontFace(SUB_FONT, `url(${staticFile("fonts/LuckiestGuy-Regular.ttf")})`);
    ff.load().then((x) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(x); continueRender(h); });
  }, [h]);
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
export const LookTest: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  useFont();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={width} height={height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 40, near: 0.05, far: 60 }}>
        <Inner />
      </ThreeCanvas>
      <Overlay f={f} cues={CUES} wide={width > height} />
    </AbsoluteFill>
  );
};
