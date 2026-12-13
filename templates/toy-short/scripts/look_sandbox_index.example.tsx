// Sandbox entry for a look-match round (copy to scripts/look_sandbox_index.tsx and change the folder): renders the
// look test and the example part from ONE sandbox copy (src/toy_<aspect>/), so the main src/toy stays untouched.
//   npx remotion still scripts/look_sandbox_index.tsx LookTest out/look/tinta_10.png --frame=10 --gl=angle ...
import React from "react";
import { Composition, registerRoot } from "remotion";
import { LookTest, LOOK_FRAMES } from "../src/toy_tinta/Look";
import { Warung, WARUNG_FRAMES } from "../src/toy_tinta/Warung";

const Root: React.FC = () => (
  <>
    <Composition id="LookTest" component={LookTest} durationInFrames={LOOK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TES-V01-E01-P1" component={Warung} durationInFrames={WARUNG_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
registerRoot(Root);
