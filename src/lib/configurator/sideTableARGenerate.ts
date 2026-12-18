import { tableARUrls, TABLE_AR_BASE_SIZE, TABLE_AR_SLUGS } from "./sideTableAR";
import { swapARTexture } from "./arTextureSwap";
import type { SideTable3DId } from "@/components/configurator/SideTableShowroom";

/**
 * Builds a side-table AR model at an arbitrary size, IN THE BROWSER
 * (same pattern as generateSinkARModel, user request 2026-11-30: the
 * customer types their own size instead of picking a fixed preset).
 *
 * The page loads the table's base .glb (at its real size — Herakleia
 * 45x40, Knidos 40 diameter, Nysa 35x35, texture embedded), bakes
 * the typed size into the geometry (X = first size, Z = second size,
 * Y = height stays), and exports a .glb + .usdz as blob URLs. Those
 * blob URLs are handed to <model-viewer> with ar-scale="fixed", so
 * Quick Look opens the piece at exactly the typed size and the
 * customer cannot pinch-resize it. Proven on the user's iPhone
 * 2026-11-26 for the dining table (Test 4): a browser-made blob
 * .usdz opens in Quick Look at the typed size, locked.
 * (model-viewer scale does NOT reach Quick Look, so the size must be
 * baked into the file — here it is baked at generation time.)
 *
 * three.js is loaded on demand (dynamic import) so it does not
 * enlarge the initial page bundle. Runs only in the browser
 * (needs canvas / FileReader / blob URLs).
 */
export async function generateSideTableARModel(
  table: SideTable3DId,
  slug: string,
  sizeAcm: number,
  sizeBcm: number,
): Promise<{ glbUrl: string; usdzUrl: string; sizeM: [number, number] }> {
  const THREE = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
  const { USDZExporter } = await import("three/examples/jsm/exporters/USDZExporter.js");

  const hasModel = TABLE_AR_SLUGS.includes(slug);
  const { glb } = hasModel ? tableARUrls(table, slug) : tableARUrls(table, TABLE_AR_SLUGS[0]);
  const buf = await (await fetch(glb)).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(buf, "");
  const scene = gltf.scene;
  if (!hasModel) await swapARTexture(THREE, scene, slug);

  const base = TABLE_AR_BASE_SIZE[table];
  const SX = sizeAcm / base.a;
  const SZ = sizeBcm / base.b;
  // Bake any node transform into the geometry, reset the transforms,
  // then bake the typed size into the geometry.
  scene.updateMatrixWorld(true);
  scene.traverse((obj) => {
    const mesh = obj as unknown as {
      isMesh?: boolean;
      geometry: { applyMatrix4: (m: unknown) => void; scale: (x: number, y: number, z: number) => void };
      position: { set: (x: number, y: number, z: number) => void };
      rotation: { set: (x: number, y: number, z: number) => void };
      scale: { set: (x: number, y: number, z: number) => void };
      updateMatrix: () => void;
    };
    if (!mesh.isMesh) return;
    mesh.geometry.applyMatrix4(obj.matrixWorld);
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);
    mesh.updateMatrix();
  });
  scene.traverse((obj) => {
    const mesh = obj as unknown as {
      isMesh?: boolean;
      geometry: { scale: (x: number, y: number, z: number) => void };
    };
    if (mesh.isMesh) mesh.geometry.scale(SX, 1, SZ);
  });
  const bbox = new THREE.Box3().setFromObject(scene);
  const sizeM: [number, number] = [bbox.max.x - bbox.min.x, bbox.max.z - bbox.min.z];

  const glbBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
    new GLTFExporter().parse(
      scene,
      (result) => resolve(result as ArrayBuffer),
      reject,
      { binary: true },
    );
  });
  const usdzBuf = await new USDZExporter().parseAsync(scene);
  const glbUrl = URL.createObjectURL(new Blob([glbBuf], { type: "model/gltf-binary" }));
  const usdzUrl = URL.createObjectURL(new Blob([usdzBuf], { type: "model/vnd.usdz+zip" }));
  return { glbUrl, usdzUrl, sizeM };
}
