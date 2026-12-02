import { diningARUrls } from "./diningAR";

/**
 * Builds a dining-table AR model at an arbitrary size, IN THE BROWSER
 * (user request 2026-11-26: the customer types their own length and
 * width, instead of picking a fixed preset size).
 *
 * The page loads the stone's base .glb (280x110, texture embedded),
 * bakes the typed size into the geometry (the same bake as the
 * proven export_sizes.mjs — X = length, Z = width, Y = height stays
 * 75 cm), and exports a .glb + .usdz as blob URLs. Those blob URLs
 * are handed to <model-viewer> with ar-scale="fixed", so Quick Look
 * opens the table at exactly the typed size and the customer cannot
 * pinch-resize it. Proven on the user's iPhone 2026-11-26 (Test 4):
 * a browser-made blob .usdz opens in Quick Look at the typed size,
 * locked.
 *
 * three.js is loaded on demand (dynamic import) so it does not
 * enlarge the initial page bundle. Runs only in the browser
 * (needs canvas / FileReader / blob URLs).
 */
export async function generateDiningARModel(
  slug: string,
  lengthCm: number,
  widthCm: number,
): Promise<{ glbUrl: string; usdzUrl: string; sizeM: [number, number] }> {
  const THREE = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
  const { USDZExporter } = await import("three/examples/jsm/exporters/USDZExporter.js");

  const { glb } = diningARUrls(slug);
  const buf = await (await fetch(glb)).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(buf, "");
  const scene = gltf.scene;

  const SX = lengthCm / 280;
  const SZ = widthCm / 110;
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
