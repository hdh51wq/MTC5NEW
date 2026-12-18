import {
  BOUTIQUE_3D_BASE_SIZE,
  buildBoutiqueMeshes,
  type Boutique3DId,
} from "./boutiqueGeometry";

/**
 * Builds a Boutique piece AR model at an arbitrary size, IN THE
 * BROWSER, from the same procedural geometry as the 3D viewer
 * (boutiqueGeometry.ts) with the selected stone's texture baked
 * in — so AR works for EVERY stone, not only the 8 pre-generated
 * ones (user 2026-12-18). Exports .glb + .usdz blob URLs for
 * <model-viewer> with ar-scale="fixed": Quick Look / Scene Viewer
 * open the piece at exactly the typed size, locked.
 * Geometry is built in cm; the export scales to metres.
 */
export async function generateBoutiqueARModel(
  id: Boutique3DId,
  textureUrl: string,
  sizeAcm: number,
  sizeBcm: number,
): Promise<{ glbUrl: string; usdzUrl: string }> {
  const THREE = await import("three");
  const { GLTFExporter } = await import(
    "three/examples/jsm/exporters/GLTFExporter.js"
  );
  const { USDZExporter } = await import(
    "three/examples/jsm/exporters/USDZExporter.js"
  );

  const texture = await new THREE.TextureLoader().loadAsync(textureUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.25,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const scene = new THREE.Scene();
  for (const mesh of buildBoutiqueMeshes(id, material)) scene.add(mesh);

  const base = BOUTIQUE_3D_BASE_SIZE[id];
  const sx = (sizeAcm / base.a) * 0.01;
  const sz = (sizeBcm / base.b) * 0.01;
  scene.traverse((obj) => {
    const mesh = obj as unknown as {
      isMesh?: boolean;
      geometry: { scale: (x: number, y: number, z: number) => void };
    };
    if (mesh.isMesh) mesh.geometry.scale(sx, 0.01, sz);
  });

  const glbBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
    new GLTFExporter().parse(
      scene,
      (result) => resolve(result as ArrayBuffer),
      reject,
      { binary: true },
    );
  });
  const usdzBuf = await new USDZExporter().parseAsync(scene);
  return {
    glbUrl: URL.createObjectURL(
      new Blob([glbBuf], { type: "model/gltf-binary" }),
    ),
    usdzUrl: URL.createObjectURL(
      new Blob([usdzBuf], { type: "model/vnd.usdz+zip" }),
    ),
  };
}
