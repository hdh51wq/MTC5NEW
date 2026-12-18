import { products } from "@/data/products";

/**
 * AR for every stone (user 2026-12-18): the pre-generated AR
 * models exist for 8 stones only. For any other stone, load a
 * base model and swap its material map for the selected stone's
 * catalogue texture before export — same geometry, same UVs,
 * the customer's stone.
 */
export async function swapARTexture(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  THREE: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scene: any,
  slug: string,
): Promise<void> {
  const product = products.find((p) => p.slug === slug);
  if (!product) return;
  const texture = await new THREE.TextureLoader().loadAsync(product.image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.flipY = false;
  scene.traverse((obj: { isMesh?: boolean; material?: unknown }) => {
    if (!obj.isMesh) return;
    const materials = Array.isArray(obj.material)
      ? obj.material
      : [obj.material];
    for (const material of materials as Array<{
      map?: unknown;
      needsUpdate?: boolean;
    }>) {
      if (material && "map" in material) {
        material.map = texture;
        material.needsUpdate = true;
      }
    }
  });
}
