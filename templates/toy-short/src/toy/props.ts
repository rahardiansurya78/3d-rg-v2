// .glb props (e.g. Kenney furniture, CC0) for toy sets: load once per composition inside delayRender, then place
// recoloured clones. Notes: references/threejs_catatan.md §Model .glb.
//   const kit = useGlb("props/kenney/chair.glb");               // null until loaded (the render waits for it)
//   const chair = kit && placeProp(kit, { at: [1, 0, -0.5], rotY: 0.4, height: 0.55, recolor: { wood: "#b07a48" } });
import { useEffect, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { continueRender, delayRender, staticFile } from "remotion";

const cache = new Map<string, Promise<THREE.Object3D>>();

/** load public/<path> once (shared by every frame and every clone); the frame render waits until it is ready */
export function useGlb(path: string): THREE.Object3D | null {
  const [obj, setObj] = useState<THREE.Object3D | null>(null);
  const [handle] = useState(() => delayRender(`glb ${path}`));
  useEffect(() => {
    if (!cache.has(path)) cache.set(path, new GLTFLoader().loadAsync(staticFile(path)).then((g) => g.scene));
    cache.get(path)!.then((s) => { setObj(s); continueRender(handle); }).catch((e) => { throw new Error(`glb ${path}: ${e}`); });
  }, [path, handle]);
  return obj;
}

export type PropOpts = {
  at?: [number, number, number];
  rotY?: number;
  /** scale uniformly so the prop is this tall (m); toy figures are ~1.2 m, a chair seat ~0.45 m */
  height?: number;
  scale?: number;
  /** recolour by material name (exact or substring) -> hex; "*" recolours every material */
  recolor?: Record<string, string>;
  /** plastic-toy look: matte, no metal */
  roughness?: number;
};

/** a placed clone with its OWN materials (clone() shares materials, so recolouring one would recolour all) */
export function placeProp(src: THREE.Object3D, o: PropOpts = {}): THREE.Object3D {
  const obj = src.clone(true);
  obj.traverse((m) => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true; mesh.receiveShadow = true;
    const one = (mat: THREE.Material) => {
      const c = mat.clone() as THREE.MeshStandardMaterial;
      if (o.recolor && c.color) {
        const key = Object.keys(o.recolor).find((k) => k === "*" || k === c.name || (c.name && c.name.includes(k)));
        if (key) c.color.set(o.recolor[key]);
      }
      if ("roughness" in c) { c.roughness = o.roughness ?? Math.max(c.roughness ?? 0.6, 0.5); c.metalness = 0; }
      return c;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(one) : one(mesh.material);
  });
  if (o.height) {
    const box = new THREE.Box3().setFromObject(obj);
    const h = box.max.y - box.min.y;
    if (h > 0) obj.scale.setScalar(o.height / h);
  } else if (o.scale) obj.scale.setScalar(o.scale);
  const box = new THREE.Box3().setFromObject(obj);
  obj.position.y -= box.min.y; // stand on the floor
  if (o.at) obj.position.add(new THREE.Vector3(...o.at));
  if (o.rotY) obj.rotation.y = o.rotY;
  return obj;
}
