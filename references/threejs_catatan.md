# Catatan three.js untuk toy-3d-story-short (dari cloudai-x/threejs-skills, MIT)

Disaring 10 Des 2026 dari skill `threejs-lighting`, `-loaders`, `-geometry`, `-textures`, `-animation`, `-performance`
(ditulis untuk three r186 + R3F 9). Proyek toy memakai **three 0.169, @react-three/fiber 8, Remotion** (render offline,
frame acak dan paralel), **library `postprocessing` (pmndrs)**, tokoh dari Group (tanpa skeleton). Yang ditandai ✔
sudah dicek di `node_modules/three` 0.169.

## Aturan dasar Remotion (paling penting)
- **Setiap properti yang bergerak dihitung ulang dari nomor frame di setiap render.** Jangan menumpuk
  (`rotation.y += x`), jangan pakai `Clock`/`Timer`/delta, `useFrame` dengan delta, `requestAnimationFrame`,
  `MathUtils.damp`, `mixer.update(delta)`, crossFade/fadeIn/fadeOut (menyimpan keadaan antar frame).
- Easing: `THREE.MathUtils.clamp`, `lerp`, `smoothstep`, `smootherstep` ✔. Pola: `p = clamp((f - a) / dur, 0, 1)`.
- Klip glTF (kalau suatu hari dipakai): `mixer.setTime(f / fps)` ✔ untuk melompat ke waktu, bukan `update`.
- Sendi tokoh: mesh di dalam Group yang titik asalnya di sendi, lalu putar Group-nya (pola `toy.ts`).

## Cahaya (`src/toy/lights.ts`)
- `useLegacyLights` / `physicallyCorrectLights` sudah tidak ada di 0.169 ✔: jangan dipasang.
- Directional / Hemisphere / Ambient: intensitas = pengali biasa. PointLight / SpotLight: satuan **candela**, decay 2;
  bohlam ±`new PointLight("#ffdcb0", 60–150, 6, 2)`, atur dengan mata; `light.power` (lumen) juga ada ✔.
- **Jumlah lampu dan `castShadow` tiap lampu harus sama di semua frame satu komposisi**: mengubahnya membuat semua
  material dikompilasi ulang (lambat, bisa kedip). Ganti suasana = ganti intensitas/warna, bukan menambah lampu.
- Bayangan: `PCFSoftShadowMap`; `shadow.mapSize` 1024–2048; kamera bayangan dipasang **rapat** di sekitar set
  (`left/right/top/bottom/near/far` lalu `shadow.camera.updateProjectionMatrix()`); `normalBias` ±0,02 dulu, `bias`
  ±-0,0004 kalau masih ada garis jerawat. **`shadow.radius` tidak berpengaruh pada PCFSoftShadowMap** (hanya PCF/VSM).
- Bohlam: PointLight **tanpa** `castShadow` (bayangan point light = 6 kali render kedalaman). Butuh bayangan dari
  lampu → SpotLight (lebih murah).
- Tidak berlaku di 0.169: `SunLight`, `shadow.intensity`, lighting node WebGPU. HDR pakai `RGBELoader` ✔ (bukan
  `HDRLoader`); toy tidak memakai HDR (cahaya diatur preset).

## Model `.glb` (`src/toy/props.ts`)
- `GLTFLoader` dari `three/examples/jsm/loaders/GLTFLoader.js` ✔. Remotion: muat dengan `staticFile()` di dalam
  `delayRender`/`continueRender`, sekali per komposisi, lalu klon per pemakaian.
- `Object3D.clone()` berbagi geometri **dan material**: klon material sebelum mewarnai ulang
  (`o.material = o.material.clone(); o.material.color.set(hex)`), kalau tidak semua salinan ikut berubah.
- Lepas memori: `geometry.dispose()`, `material.dispose()`, tiap `texture.dispose()`; jangan dispose geometri yang
  masih dipakai mesh lain.
- Tidak perlu: Draco/Meshopt/KTX2, FBX/OBJ/USD, PMREM, SkeletonUtils.
- **Aset:** Kenney (CC0) aman. Model lain: cek lisensi komersial dan atribusi dulu.

## Geometri dan kecepatan render
- `mergeGeometries(geos, useGroups)` dari `three/examples/jsm/utils/BufferGeometryUtils.js` ✔: atribut harus sama,
  semua ber-index atau semua tidak. Gabung benda diam per material (rak, lantai, dinding).
- `InstancedMesh` untuk benda kembar: `setMatrixAt` + `instanceMatrix.needsUpdate`; warna per benda `setColorAt` +
  `instanceColor.needsUpdate`; material harus terkena cahaya.
- `CapsuleGeometry(radius, length, …)` ✔; `EdgesGeometry(geo, 15)` untuk garis tepi (toy memakai `InkPass`).
- Ukur: `renderer.info.render.calls/triangles`, `info.memory.geometries/textures`, `info.programs.length` ✔ (baca
  setelah render). Target: draw call turun setelah merge/instancing, `memory.*` tidak naik terus antar frame.
- `renderer.compile(scene, camera)` sebelum frame pertama mengurangi tersendat; `compileAsync` ada ✔.
- Bayangan: tiap lampu `castShadow` menggambar ulang semua benda pemberi bayangan; satu matahari ber-bayangan cukup.
- Jangan membekukan shadow map (`autoUpdate = false`): frame dirender acak.

## Tekstur (`src/toy/paint.ts`)
- `CanvasTexture` + `colorSpace = SRGBColorSpace` untuk warna; peta skalar (roughness/normal) tetap tanpa color space.
- `wrapS = wrapT = RepeatWrapping` + `repeat.set()` sebelum render pertama (atau `needsUpdate` setelahnya).
- Ketajaman: `anisotropy` 8 (atau `renderer.capabilities.getMaxAnisotropy()` ✔).
- Gambar tekstur harus pure: acak pakai `rnd(i)` ber-seed (seperti `set.ts`), bukan `Math.random()`.

## Yang sengaja tidak diambil
Kontrol mouse (`threejs-interaction`), React Three Fiber 9, TSL/WebGPU, `EffectComposer` bawaan three (toy memakai
`postprocessing`), PBR/HDR realistis, `MeshToonMaterial`/`OutlinePass` (gaya toy punya target angka sendiri).
Bagian `threejs-postprocessing` dan `threejs-shaders` (SSAO, bloom lampu, perbaikan tinta) untuk prioritas 5.
