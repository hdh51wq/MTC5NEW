// TEST PROTOTYPE (2026-11-15): admin UI for client self-service marble
// adding, TABLES scene only. The client picks a slab texture (catalogue
// or upload), names the marble, generates the tabletop layer in the
// browser (Roomvo-style mapper — see src/lib/admin/tablesMapper.ts),
// previews the composite on the original photo, then publishes: the
// layer + texture go to the public Blob store and the dynamic list JSON
// is updated, so the tables page offers the new marble on next load
// with no redeploy.

"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { configuratorMarbles } from "@/data/configuratorMarbles";
import { publishTablesMarble } from "@/app/actions/adminMarbles";
import {
  TABLES_BASE_PHOTO_URL,
  TABLES_MARBLE_MASK_URL,
  canvasToBlob,
  generateTablesLayer,
  loadImage,
} from "@/lib/admin/tablesMapper";

const CATEGORIES = [
  { value: "marbre", label: "Marbre" },
  { value: "granit", label: "Granit" },
  { value: "travertin", label: "Travertin" },
  { value: "onyx", label: "Onyx" },
  { value: "patagonia", label: "Patagonia" },
  { value: "autre", label: "Autre" },
] as const;

type Category = (typeof CATEGORIES)[number]["value"];

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function slugFor(nameFr: string, category: Category): string {
  const base = slugify(nameFr);
  if (!base) return "";
  const prefix = `${category}-`;
  return base.startsWith(prefix) ? base : `${prefix}${base}`;
}

const DEFAULT_PRODUCT = configuratorMarbles.find(
  (product) => product.slug === "marbre-vert-guatemala",
);

export default function MarbleAdmin() {
  const [textureSource, setTextureSource] = useState<"catalogue" | "upload">(
    "catalogue",
  );
  const [catalogueSlug, setCatalogueSlug] = useState(
    DEFAULT_PRODUCT?.slug ?? "marbre-vert-guatemala",
  );
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [nameFr, setNameFr] = useState(
    DEFAULT_PRODUCT?.name.fr ?? "Vert Guatemala",
  );
  const [nameEn, setNameEn] = useState(
    DEFAULT_PRODUCT?.name.en ?? "Guatemala Green",
  );
  const [slug, setSlug] = useState("marbre-vert-guatemala");
  const [category, setCategory] = useState<Category>("marbre");
  const [nameEnEdited, setNameEnEdited] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [compositeUrl, setCompositeUrl] = useState<string | null>(null);
  const [layerUrl, setLayerUrl] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    textureMeanLum: number;
    opaquePx: number;
  } | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{
    ok: boolean;
    message: string;
    jsonUrl?: string;
  } | null>(null);

  // Blobs ready to publish (set by Generate, sent by Publish).
  const layerBlobRef = useRef<Blob | null>(null);
  const textureBlobRef = useRef<Blob | null>(null);

  const selectedCatalogueProduct = configuratorMarbles.find(
    (product) => product.slug === catalogueSlug,
  );
  const texturePreviewUrl =
    textureSource === "upload"
      ? uploadUrl
      : selectedCatalogueProduct?.image ?? null;

  const pickCatalogueProduct = (productSlug: string) => {
    const product = configuratorMarbles.find((p) => p.slug === productSlug);
    if (!product) return;
    setCatalogueSlug(productSlug);
    setTextureSource("catalogue");
    setNameFr(product.name.fr);
    setNameEn(product.name.en);
    setSlug(product.slug);
    setCategory(product.productType as Category);
    setNameEnEdited(false);
    setSlugEdited(false);
    // A new texture means the previous preview/publish is stale.
    setCompositeUrl(null);
    setLayerUrl(null);
    setStats(null);
    setPublishResult(null);
    layerBlobRef.current = null;
    textureBlobRef.current = null;
  };

  const handleGenerate = async () => {
    setGenerateError(null);
    setPublishResult(null);
    setGenerating(true);
    try {
      const textureSrc =
        textureSource === "upload"
          ? uploadUrl
          : selectedCatalogueProduct?.image;
      if (!textureSrc) throw new Error("Choisissez une texture.");
      const [textureImg, baseImg, maskImg] = await Promise.all([
        loadImage(textureSrc),
        loadImage(TABLES_BASE_PHOTO_URL),
        loadImage(TABLES_MARBLE_MASK_URL),
      ]);
      const result = generateTablesLayer(textureImg, baseImg, maskImg);

      // Composite preview: original photo + new layer.
      const preview = document.createElement("canvas");
      preview.width = 1024;
      preview.height = 1024;
      const pctx = preview.getContext("2d");
      if (!pctx) throw new Error("Canvas 2D indisponible.");
      pctx.drawImage(baseImg, 0, 0, 1024, 1024);
      pctx.drawImage(result.layerCanvas, 0, 0);
      setCompositeUrl(preview.toDataURL("image/jpeg", 0.85));
      setLayerUrl(result.layerCanvas.toDataURL("image/png"));
      setStats({
        textureMeanLum: result.textureMeanLum,
        opaquePx: result.opaquePx,
      });

      // Blobs for Publish.
      layerBlobRef.current = await canvasToBlob(
        result.layerCanvas,
        "image/webp",
        0.92,
      );
      // Texture re-encoded as WebP, longest side capped at 1200 px.
      const maxSide = 1200;
      const scale = Math.min(
        1,
        maxSide / Math.max(textureImg.naturalWidth, textureImg.naturalHeight),
      );
      const texCanvas = document.createElement("canvas");
      texCanvas.width = Math.max(
        1,
        Math.round(textureImg.naturalWidth * scale),
      );
      texCanvas.height = Math.max(
        1,
        Math.round(textureImg.naturalHeight * scale),
      );
      const tctx = texCanvas.getContext("2d");
      if (!tctx) throw new Error("Canvas 2D indisponible.");
      tctx.drawImage(textureImg, 0, 0, texCanvas.width, texCanvas.height);
      textureBlobRef.current = await canvasToBlob(texCanvas, "image/webp", 0.9);
    } catch (error) {
      setGenerateError(
        error instanceof Error ? error.message : "Génération impossible.",
      );
      setCompositeUrl(null);
      setLayerUrl(null);
      setStats(null);
      layerBlobRef.current = null;
      textureBlobRef.current = null;
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async () => {
    const layer = layerBlobRef.current;
    const texture = textureBlobRef.current;
    if (!layer || !texture) {
      setPublishResult({
        ok: false,
        message: "Générez d'abord l'aperçu.",
      });
      return;
    }
    setPublishing(true);
    setPublishResult(null);
    const formData = new FormData();
    formData.append("layer", layer, `marble-${slug}.webp`);
    formData.append("texture", texture, `${slug}.webp`);
    formData.append("nameFr", nameFr);
    formData.append("nameEn", nameEn);
    formData.append("slug", slug);
    formData.append("category", category);
    const result = await publishTablesMarble(formData);
    setPublishing(false);
    if (result.ok) {
      setPublishResult({
        ok: true,
        message: `« ${result.entry.nameFr} » est publié. Il apparaît dans le configurateur Tables au prochain chargement, sans redéploiement.`,
        jsonUrl: result.jsonUrl,
      });
    } else {
      setPublishResult({ ok: false, message: result.error });
    }
  };

  return (
    <div className="mt-6 flex flex-col gap-6">
      {/* Step 1 — texture */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-lg font-bold text-brand-dark">
          1. Texture de la dalle
        </h2>
        <p className="mt-1 text-sm text-brand-dark/65">
          Choisissez une texture du catalogue, ou envoyez une photo de la
          dalle (de face, bien éclairée, sans reflet).
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-semibold text-brand-dark">
            Texture du catalogue
            <select
              value={textureSource === "catalogue" ? catalogueSlug : ""}
              onChange={(event) => pickCatalogueProduct(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 text-brand-dark outline-none focus:border-brand-orange"
            >
              {configuratorMarbles.map((product) => (
                <option key={product.slug} value={product.slug}>
                  {product.name.fr} ({product.productType})
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-brand-dark">
            Ou envoyer une photo
            <input
              type="file"
              accept="image/*"
              className="mt-1.5 block w-full text-sm text-brand-dark/75 file:mr-3 file:rounded-full file:border-0 file:bg-brand-dark file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-orange"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (!file) return;
                if (uploadUrl) URL.revokeObjectURL(uploadUrl);
                setUploadFile(file);
                setUploadUrl(URL.createObjectURL(file));
                setTextureSource("upload");
                setCompositeUrl(null);
                setLayerUrl(null);
                setStats(null);
                setPublishResult(null);
                layerBlobRef.current = null;
                textureBlobRef.current = null;
              }}
            />
          </label>
          {uploadFile ? (
            <p className="text-xs text-brand-dark/60">
              Fichier envoyé : {uploadFile.name}
            </p>
          ) : null}
          {texturePreviewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={texturePreviewUrl}
              alt="Texture choisie"
              className="mt-1 aspect-square w-40 rounded-xl object-cover shadow"
            />
          ) : null}
        </div>
      </section>

      {/* Step 2 — names */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-lg font-bold text-brand-dark">
          2. Nom du marbre
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-brand-dark">
            Nom français *
            <input
              value={nameFr}
              onChange={(event) => {
                const value = event.target.value;
                setNameFr(value);
                if (!nameEnEdited) setNameEn(value);
                if (!slugEdited) setSlug(slugFor(value, category));
              }}
              required
              className="mt-1.5 w-full rounded-xl border border-black/15 px-3 py-2.5 font-normal text-brand-dark outline-none focus:border-brand-orange"
            />
          </label>
          <label className="text-sm font-semibold text-brand-dark">
            Nom anglais
            <input
              value={nameEn}
              onChange={(event) => {
                setNameEn(event.target.value);
                setNameEnEdited(true);
              }}
              className="mt-1.5 w-full rounded-xl border border-black/15 px-3 py-2.5 font-normal text-brand-dark outline-none focus:border-brand-orange"
            />
          </label>
          <label className="text-sm font-semibold text-brand-dark">
            Slug (identifiant, sans espaces)
            <input
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value);
                setSlugEdited(true);
              }}
              className="mt-1.5 w-full rounded-xl border border-black/15 px-3 py-2.5 font-normal text-brand-dark outline-none focus:border-brand-orange"
            />
          </label>
          <label className="text-sm font-semibold text-brand-dark">
            Catégorie
            <select
              value={category}
              onChange={(event) => {
                const value = event.target.value as Category;
                setCategory(value);
                if (!slugEdited) setSlug(slugFor(nameFr, value));
              }}
              className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3 py-2.5 font-normal text-brand-dark outline-none focus:border-brand-orange"
            >
              {CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Step 3 — generate + preview */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-lg font-bold text-brand-dark">
          3. Générer l&apos;aperçu
        </h2>
        <p className="mt-1 text-sm text-brand-dark/65">
          Le calque est généré dans votre navigateur : la texture est
          détournée sur le plateau de la table (le pied reste en béton
          gris, le bol et les vases restent découpés). Vérifiez le rendu
          avant de publier.
        </p>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="mt-4 rounded-full bg-brand-dark px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-orange disabled:opacity-50"
        >
          {generating ? "Génération…" : "Générer l'aperçu"}
        </button>
        {generateError ? (
          <p className="mt-3 text-sm font-medium text-red-700">
            {generateError}
          </p>
        ) : null}
        {compositeUrl ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-brand-dark">
              Aperçu — table avec le nouveau plateau
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={compositeUrl}
              alt="Aperçu de la table avec le nouveau marbre"
              className="mt-2 w-full max-w-md rounded-2xl shadow"
            />
            {layerUrl ? (
              <>
                <p className="mt-4 text-sm font-semibold text-brand-dark">
                  Calque seul (sur fond sombre — le transparent est le
                  reste de la photo)
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={layerUrl}
                  alt="Calque du marbre seul"
                  className="mt-2 w-full max-w-md rounded-2xl bg-[#1c1a18] shadow"
                />
              </>
            ) : null}
            {stats ? (
              <p className="mt-3 text-xs leading-relaxed text-brand-dark/60">
                Luminosité moyenne de la texture :{" "}
                {Math.round(stats.textureMeanLum)} / 255 — pixels opaques
                du calque : {stats.opaquePx.toLocaleString("fr-FR")}{" "}
                (masque attendu : ~89 900 px — un écart important
                signalerait un problème de détourage).
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Step 4 — publish */}
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <h2 className="font-display text-lg font-bold text-brand-dark">
          4. Publier
        </h2>
        <p className="mt-1 text-sm text-brand-dark/65">
          Envoie le calque et la texture dans le stockage Blob et met à
          jour la liste des marbres de la scène Tables. Le nouveau marbre
          apparaît au prochain chargement de la page, sans redéploiement.
        </p>
        <button
          type="button"
          onClick={handlePublish}
          disabled={publishing || !compositeUrl}
          className="mt-4 rounded-full bg-brand-orange px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
        >
          {publishing ? "Publication…" : "Publier ce marbre"}
        </button>
        {!compositeUrl ? (
          <p className="mt-2 text-xs text-brand-dark/60">
            Générez d&apos;abord l&apos;aperçu (étape 3).
          </p>
        ) : null}
        {publishResult ? (
          <div
            className={`mt-4 rounded-xl px-4 py-3 text-sm leading-relaxed ${
              publishResult.ok
                ? "bg-green-50 text-green-900 ring-1 ring-green-200"
                : "bg-red-50 text-red-900 ring-1 ring-red-200"
            }`}
          >
            <p className="font-medium">{publishResult.message}</p>
            {publishResult.ok ? (
              <p className="mt-2">
                <Link
                  href="/fr/configurateur-tables"
                  className="font-semibold underline underline-offset-2"
                >
                  Voir la page Tables →
                </Link>
                {publishResult.jsonUrl ? (
                  <>
                    {" · "}
                    <a
                      href={publishResult.jsonUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      Liste JSON
                    </a>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
