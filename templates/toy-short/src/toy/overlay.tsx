// Subtitle only (no brand, handle or hook title), matched to the user's layout sheet at 1080x1920:
// Luckiest Guy, white with a black outline, centred on x=540, text block y≈1387-1448 (green zone, below the purple
// "important" box). Safe zones for 9:16: red (keep empty) = top 0-208, bottom 1597-1920, left 0-108, right x>972
// for y<692 and x>900 below it; purple (key message) = x 216-863, y 755-1112.
import React from "react";
import { AbsoluteFill } from "remotion";

export type Cue = { a: number; b: number; text: string; who?: string };
export const SUB_FONT = "LuckiestGuy";

export const Overlay: React.FC<{ f: number; cues: Cue[]; wide?: boolean }> = ({ f, cues, wide = false }) => {
  const cue = cues.find((c) => f >= c.a && f < c.b);
  if (!cue) return null;
  const k = wide ? 0.7 : 1; // 16:9 (volume): same look, smaller, near the bottom
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", top: wide ? 930 : 1418, width: "100%", transform: "translateY(-50%)", textAlign: "center",
        fontFamily: SUB_FONT, fontSize: 72 * k, lineHeight: 1, color: "#ffffff", textTransform: "uppercase",
        WebkitTextStroke: `${7 * k}px #000000`, paintOrder: "stroke fill",
      }}>
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};
