import sharp from "sharp";

/**
 * Boutique piece photo for the devis email (2026-12-16): the same
 * composite the visitor sees in La Boutique — base photo with its
 * background, chosen-stone layer on top — flattened server-side into
 * ONE jpeg and sent as an inline (cid:) attachment. A CSS
 * background-image + transparent layer stack renders stretched in
 * Gmail, so the email must carry a single flattened image.
 * Returns null on any failure; the caller falls back to the layer URL.
 */
export async function buildBoutiqueCompositeJpeg(
  baseUrl: string,
  layerUrl: string,
): Promise<Buffer | null> {
  try {
    const [baseResponse, layerResponse] = await Promise.all([
      fetch(baseUrl, { signal: AbortSignal.timeout(8000) }),
      fetch(layerUrl, { signal: AbortSignal.timeout(8000) }),
    ]);
    if (!baseResponse.ok || !layerResponse.ok) return null;
    const [baseBuffer, layerBuffer] = await Promise.all([
      baseResponse.arrayBuffer().then((data) => Buffer.from(data)),
      layerResponse.arrayBuffer().then((data) => Buffer.from(data)),
    ]);

    const width = 992;
    const base = sharp(baseBuffer).resize({ width });
    const { height } = await base
      .clone()
      .metadata()
      .then(async (metadata) => ({
        height: metadata.width
          ? Math.round((metadata.height ?? width) * (width / metadata.width))
          : width,
      }));
    const layer = await sharp(layerBuffer)
      .resize({ width, height, fit: "cover" })
      .png()
      .toBuffer();

    return await base
      .composite([{ input: layer }])
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch (error) {
    console.error(
      "[email] boutique composite failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return null;
  }
}
