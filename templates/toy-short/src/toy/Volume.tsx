// Volume 16:9 cards (research: references/reports/youtube.md §Kompilasi): every story in a volume ends on a "TAMAT"
// card, the next one opens with a ~4 s bumper: yellow label "CERITA KEDUA", the title on 2 lines (white + yellow),
// "<SERIAL> · VOL. N". Props come from the volume spec (scripts/merge_volume.py renders them with --props).
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useFont } from "./Look";
import { SUB_FONT } from "./overlay";

export const TAMAT_FRAMES = 60, BUMPER_FRAMES = 120;
const ORD = ["PERTAMA", "KEDUA", "KETIGA", "KEEMPAT", "KELIMA", "KEENAM", "KETUJUH", "KEDELAPAN", "KESEMBILAN", "KESEPULUH"];
export const ordinal = (n: number) => `CERITA ${ORD[n - 1] ?? `KE-${n}`}`;

const ink = (px: number) => ({ WebkitTextStroke: `${px}px #111`, paintOrder: "stroke fill" as const, textShadow: `0 ${px * 0.8}px 0 #111` });
const bg = "radial-gradient(ellipse at 50% 45%, #3a2a6e 0%, #1e1640 70%, #120d28 100%)"; // the volume purple

/** "TAMAT" closing card, 2 s: the word pops in (spring), holds, fades to black for the cut to the next bumper */
export const Tamat: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig();
  useFont();
  const s = spring({ frame: f, fps, config: { damping: 11, stiffness: 160 } });
  const out = interpolate(f, [TAMAT_FRAMES - 12, TAMAT_FRAMES - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const u = width / 1920;
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", opacity: out }}>
      <div style={{ fontFamily: SUB_FONT, fontSize: 230 * u, color: "#ffffff", transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -6}deg)`, ...ink(14 * u) }}>TAMAT</div>
    </AbsoluteFill>
  );
};

/** bumper before story n: label, two-line title, serial + volume; 4 s with staggered pop-ins and a fade out */
export const Bumper: React.FC<{ n: number; title1: string; title2: string; serial: string; vol: number }> = ({ n, title1, title2, serial, vol }) => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig();
  useFont();
  const pop = (d: number) => spring({ frame: f - d, fps, config: { damping: 12, stiffness: 170 } });
  const out = interpolate(f, [BUMPER_FRAMES - 10, BUMPER_FRAMES - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const u = width / 1920;
  const a = pop(0), b = pop(8), c = pop(14), d = pop(26);
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center", opacity: out, fontFamily: SUB_FONT }}>
      <div style={{ background: "#f7d23a", color: "#1a1330", fontSize: 64 * u, padding: `${14 * u}px ${44 * u}px`, borderRadius: 14 * u,
        border: `${6 * u}px solid #111`, transform: `scale(${a}) rotate(-2deg)`, marginBottom: 46 * u }}>{ordinal(n)}</div>
      <div style={{ fontSize: 118 * u, color: "#ffffff", lineHeight: 1.05, transform: `translateY(${(1 - b) * 40 * u}px)`, opacity: b, ...ink(10 * u) }}>{title1}</div>
      <div style={{ fontSize: 118 * u, color: "#f7d23a", lineHeight: 1.05, transform: `translateY(${(1 - c) * 40 * u}px)`, opacity: c, ...ink(10 * u) }}>{title2}</div>
      <div style={{ fontSize: 46 * u, color: "#d8cff5", marginTop: 54 * u, letterSpacing: 4 * u, opacity: d }}>{serial} · VOL. {vol}</div>
    </AbsoluteFill>
  );
};
