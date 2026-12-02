// TEST PROTOTYPE (2026-11-15): admin server actions for client
// self-service marble adding, TABLES scene only. See
// src/lib/admin/marbles.ts for the overall design.
//
// Security: the password check is server-side only (process.env.
// ADMIN_PASSWORD is never sent to the client). On a successful login
// the server sets an httpOnly cookie whose value is the SHA-256 of the
// password — the publish action re-computes that hash server-side and
// compares, so the cookie cannot be forged without knowing the
// password. No server-side session store is needed (stateless).

"use server";

import { put } from "@vercel/blob";
import { cookies } from "next/headers";
import { createHash } from "crypto";
import {
  TABLES_HERO_SEED,
  type DynamicTablesMarble,
} from "@/lib/admin/marbles";

const ADMIN_COOKIE = "mtc_admin";

function adminHash(): string {
  return createHash("sha256")
    .update(process.env.ADMIN_PASSWORD ?? "")
    .digest("hex");
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD) return false;
  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  return value === adminHash();
}

export async function loginAdmin(
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const password = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected || password !== expected) {
    return { ok: false, error: "Mot de passe incorrect." };
  }
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, adminHash(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return { ok: true };
}

export type PublishResult =
  | {
      ok: true;
      entry: DynamicTablesMarble;
      jsonUrl: string;
    }
  | { ok: false; error: string };

export async function publishTablesMarble(
  formData: FormData,
): Promise<PublishResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Non autorisé — reconnectez-vous." };
  }

  const nameFr = String(formData.get("nameFr") ?? "").trim();
  const nameEn = String(formData.get("nameEn") ?? "").trim() || nameFr;
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const category = String(formData.get("category") ?? "marbre") as
    | DynamicTablesMarble["category"]
    | string;
  const layer = formData.get("layer");
  const texture = formData.get("texture");

  if (!nameFr) return { ok: false, error: "Le nom français est requis." };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { ok: false, error: "Slug invalide (lettres, chiffres, tirets)." };
  }
  if (!(layer instanceof File) || !(texture instanceof File)) {
    return { ok: false, error: "Fichiers manquants (calque et texture)." };
  }
  if (
    !["marbre", "granit", "travertin", "patagonia", "onyx", "autre"].includes(
      category,
    )
  ) {
    return { ok: false, error: "Catégorie invalide." };
  }

  // Upload layer + texture to the public Blob store. No `token` is
  // passed: the store is linked to the project and @vercel/blob
  // authenticates with OIDC on Vercel (BLOB_STORE_ID, no static token).
  let layerUrl: string;
  let textureUrl: string;
  try {
    const layerBlob = await put(
      `tables/layers/marble-${slug}.webp`,
      layer,
      {
        access: "public",
        addRandomSuffix: false,
        contentType: "image/webp",
      },
    );
    layerUrl = layerBlob.url;
    const textureBlob = await put(`tables/textures/${slug}.webp`, texture, {
      access: "public",
      addRandomSuffix: false,
      contentType: "image/webp",
    });
    textureUrl = textureBlob.url;
  } catch (error) {
    return {
      ok: false,
      error: `Échec de l'envoi vers Blob : ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }

  // The Blob public origin is derived from the upload result (not
  // hardcoded), so the JSON is always read/written at the right place.
  const origin = new URL(layerUrl).origin;
  const jsonUrl = `${origin}/tables-marbles.json`;

  // Read the current dynamic list; seed with the 4 heroes if it does
  // not exist yet (first publish) or is unreadable.
  let list: DynamicTablesMarble[];
  try {
    const res = await fetch(jsonUrl, { cache: "no-store" });
    if (res.ok) {
      const data: unknown = await res.json();
      list = Array.isArray(data) ? (data as DynamicTablesMarble[]) : [...TABLES_HERO_SEED];
    } else {
      list = [...TABLES_HERO_SEED];
    }
  } catch {
    list = [...TABLES_HERO_SEED];
  }

  const entry: DynamicTablesMarble = {
    slug,
    nameFr,
    nameEn,
    layerUrl,
    textureUrl,
    category: category as DynamicTablesMarble["category"],
  };
  const existing = list.findIndex((item) => item.slug === slug);
  if (existing >= 0) {
    // Re-publishing the same slug updates the entry instead of
    // duplicating it (re-generating a marble is idempotent).
    list[existing] = entry;
  } else {
    list.push(entry);
  }

  try {
    await put(
      "tables-marbles.json",
      new Blob([JSON.stringify(list, null, 2)], {
        type: "application/json",
      }),
      {
        access: "public",
        addRandomSuffix: false,
        contentType: "application/json",
      },
    );
  } catch (error) {
    return {
      ok: false,
      error: `Calque et texture envoyés, mais la liste n'a pas pu être mise à jour : ${
        error instanceof Error ? error.message : String(error)
      }`,
    };
  }

  return { ok: true, entry, jsonUrl };
}
