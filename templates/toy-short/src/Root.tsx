import React from "react";
import { Composition } from "remotion";
import { LookTest, LOOK_FRAMES } from "./toy/Look";
import { ShotSizes, SIZE_FRAMES } from "./toy/ShotSizes";
import { Handover, HANDOVER_FRAMES, HandoverC, HANDC_FRAMES } from "./toy/Handover";
import { Warung, WARUNG_FRAMES } from "./toy/Warung";
import { Ledakan, LEDAKAN_FRAMES } from "./toy/Ledakan";
import { NightTest, NIGHT_FRAMES } from "./toy/Night";
import { Tamat, Bumper, TAMAT_FRAMES, BUMPER_FRAMES } from "./toy/Volume";
import type { Plan } from "./toy/part";
import TES_KAMERA from "../episode/TES-KAMERA.plan.json";
import { LightPreview, LIGHT_ORDER, TexturePreview, ActionPreview, ACTIONS, ExprPreview, EXPRS, ElbowPreview, ELBOW_TESTS, PhonePreview, PHONE_TESTS, CharSheet, CHAR_FRAMES } from "./toy/Preview";

export const Root: React.FC = () => (
  <>
    <Composition id="LookTest" component={LookTest} durationInFrames={LOOK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LookTestWide" component={LookTest} durationInFrames={LOOK_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="ShotSizes" component={ShotSizes} durationInFrames={SIZE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ShotSizesWide" component={ShotSizes} durationInFrames={SIZE_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Handover" component={Handover} durationInFrames={HANDOVER_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HandoverWide" component={Handover} durationInFrames={HANDOVER_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="HandoverC" component={HandoverC} durationInFrames={HANDC_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HandoverCWide" component={HandoverC} durationInFrames={HANDC_FRAMES} fps={30} width={1920} height={1080} />
    {/* data-driven example part (episode/TES-V01-E01-P1.plan.json): warung set, Tegar + Bu Sumi */}
    <Composition id="TES-V01-E01-P1" component={Warung} durationInFrames={WARUNG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TES-V01-E01-W" component={Warung} durationInFrames={WARUNG_FRAMES} fps={30} width={1920} height={1080} />
    {/* demo: pressure-cooker blast (shake, flash, bulb flicker, smoke) from episode/TES-LEDAKAN.part.json */}
    <Composition id="TES-LEDAKAN" component={Ledakan} durationInFrames={LEDAKAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TES-LEDAKAN-W" component={Ledakan} durationInFrames={LEDAKAN_FRAMES} fps={30} width={1920} height={1080} />
    {/* night look test (kitchen, rig preset "malam" + night grade, phone torch) */}
    <Composition id="NightTest" component={NightTest} durationInFrames={NIGHT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="NightTestWide" component={NightTest} durationInFrames={NIGHT_FRAMES} fps={30} width={1920} height={1080} />
    {/* volume 16:9 cards; scripts/merge_volume.py renders Bumper with --props per story */}
    <Composition id="Tamat" component={Tamat} durationInFrames={TAMAT_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Bumper" component={Bumper} durationInFrames={BUMPER_FRAMES} fps={30} width={1920} height={1080}
      defaultProps={{ n: 2, title1: "PANCI PRESTO", title2: "MELEDAK JAM 11", serial: "KOS KOTAK", vol: 1 }} />
    {/* camera-feature test: same scene and dialogue, re-shot from episode/TES-KAMERA.part.json (keys, follow, punch, rack, light) */}
    <Composition id="TES-KAMERA" component={Warung} defaultProps={{ plan: TES_KAMERA as unknown as Plan }} durationInFrames={WARUNG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TES-KAMERA-W" component={Warung} defaultProps={{ plan: TES_KAMERA as unknown as Plan }} durationInFrames={WARUNG_FRAMES} fps={30} width={1920} height={1080} />
    {/* library check sheets (one still per frame); PropPreview in Preview.tsx needs public/props/<model>.glb first */}
    <Composition id="LightPreview" component={LightPreview} durationInFrames={LIGHT_ORDER.length} fps={30} width={1080} height={1920} />
    <Composition id="LightPreviewWide" component={LightPreview} durationInFrames={LIGHT_ORDER.length} fps={30} width={1920} height={1080} />
    <Composition id="TexturePreview" component={TexturePreview} durationInFrames={1} fps={30} width={1500} height={1000} />
    <Composition id="ActionPreview" component={ActionPreview} durationInFrames={ACTIONS.length} fps={30} width={1080} height={1350} />
    <Composition id="ExprPreview" component={ExprPreview} durationInFrames={EXPRS.length} fps={30} width={800} height={800} />
    <Composition id="ElbowPreview" component={ElbowPreview} durationInFrames={ELBOW_TESTS.length} fps={30} width={800} height={800} />
    {/* lembar tokoh: props {"who": "<CAST name>"} or {"spec": {...}}; tiled by scripts/char_sheet.py */}
    <Composition id="CharSheet" component={CharSheet} durationInFrames={CHAR_FRAMES} fps={30} width={720} height={900} />
    <Composition id="PhonePreview" component={PhonePreview} durationInFrames={PHONE_TESTS.length} fps={30} width={800} height={1000} />
  </>
);
