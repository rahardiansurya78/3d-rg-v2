// Character library: every toy in the series as a ToySpec, used identically in every episode (makeToy(BAGAS)).
// Add a character here once (and to the series BIBLE.md with its voice_id), never inline in a scene.
import type { ToySpec } from "./toy";

// ---- Kos Kotak (D:\Belajar\kos-kotak\BIBLE.md) ----
/** Bagas, narrator, 20s: spiky hair, green tee, grey shorts, blue sandals. */
export const BAGAS: ToySpec = { skin: "#c68a5a", hair: "spiky", hairColor: "#3a2f2c", top: "#2f6b4f", bottom: "#7d7f82", sandal: "#2f5fb0" };
/** Bu Ratmi, landlady, 50s: hair rollers, purple flower dress, purple sandals. */
export const BU_RATMI: ToySpec = { skin: "#e3b083", hair: "rollers", hairColor: "#3b3030", top: "#6b4c8a", topPattern: "flowers", dress: true, bottom: "#6b4c8a", sandal: "#7a4f9a" };

// ---- skill test (warung, 10 Dec 2026) ----
/** Tegar, 11, regular customer: bowl cut, yellow tee, blue shorts, red sandals. ElevenLabs voice: "Hary - Young, Expressive". */
export const TEGAR: ToySpec = { skin: "#d39a6a", hair: "bowl", hairColor: "#2b211d", top: "#f2c230", bottom: "#2f5fb0", sandal: "#d6402f" };
/** Bu Sumi, 50s, runs the warung: hair in a bun, teal dress, cream apron, brown sandals. ElevenLabs voice: "KAK RIMA". */
export const SUMI: ToySpec = { skin: "#c98f60", hair: "bun", hairColor: "#2f2626", top: "#2f8f8a", dress: true, bottom: "#2f8f8a", sandal: "#7a5a3a", apron: "#f3ead6" };

export const CAST = { BAGAS, BU_RATMI, TEGAR, SUMI };
