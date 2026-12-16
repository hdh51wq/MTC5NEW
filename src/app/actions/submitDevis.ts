"use server";

import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { siteConfig } from "@/data/siteConfig";
import { FINISH_VALUES, type FinishValue } from "@/data/finishes";
import { BOUTIQUE_PRODUCTS } from "@/data/boutiqueProducts";
import { PRODUCT_TYPE_VALUES } from "@/data/productTypes";
import type { ProductTypeValue } from "@/data/productTypes";
import { productSubtypes } from "@/data/productSubtypes";
import {
  buildConfirmationDevisEmailHtml,
  buildUsineDevisEmailHtml,
} from "@/lib/email/templates";
import {
  devisFormSchema,
  parseDevisFormData,
  validateDevisFile,
} from "@/lib/validations/devisSchema";
import {
  appendSheetRow,
  isSheetsConfigured,
} from "@/lib/sheets/appendSubmission";
import {
  getFromAddress,
  getOwnerEmail,
  isTestSender,
} from "@/lib/email/config";
import { buildBoutiqueCompositeJpeg } from "@/lib/email/productImage";
import {
  buildOwnerSubject,
  formHeaders,
  isRateLimited,
  makeReference,
  withReference,
} from "@/lib/email/filtering";

export type SubmitDevisState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      code: "validation" | "file" | "upload" | "email" | "config" | "rateLimit";
      fileError?: "fileTooLarge" | "fileTypeInvalid";
    };

export async function submitDevis(
  _prevState: SubmitDevisState,
  formData: FormData,
): Promise<SubmitDevisState> {
  const localeRaw = formData.get("locale");
  const locale = localeRaw === "en" ? "en" : "fr";

  const raw = parseDevisFormData(formData);

  if (raw.honeypot && raw.honeypot.trim().length > 0) {
    return { status: "success" };
  }

  const parsed = devisFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", code: "validation" };
  }

  if (await isRateLimited("devis")) {
    return { status: "error", code: "rateLimit" };
  }
  const reference = makeReference();

  const data = parsed.data;

  const fileEntry = formData.get("fichier");
  const file =
    fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;

  const fileValidation = await validateDevisFile(file);
  if (!fileValidation.ok) {
    return { status: "error", code: "file", fileError: fileValidation.message };
  }

  // Delivery needs at least one working channel: Resend email, or the
  // Google Sheet saved copy. Without either, the lead would be lost.
  const hasEmail = Boolean(process.env.RESEND_API_KEY);
  const hasSheet = isSheetsConfigured();
  if (!hasEmail && !hasSheet) {
    return { status: "error", code: "config" };
  }

  // The visitor file travels as an email attachment to the company
  // mailbox (no file storage needed, works on any host). fileUrl
  // carries the filename for the email body and the Sheet row.
  let fileUrl: string | null = null;
  let fileAttachment: { filename: string; content: Buffer } | null = null;

  if (file) {
    try {
      fileAttachment = {
        filename: file.name.replace(/[^a-zA-Z0-9._-]/g, "_"),
        content: Buffer.from(await file.arrayBuffer()),
      };
      fileUrl = fileAttachment.filename;
    } catch {
      return { status: "error", code: "upload" };
    }
  }

  const tUsine = await getTranslations({ locale: "fr", namespace: "devis.emailUsine" });
  const tConfirm = await getTranslations({ locale, namespace: "devis.emailConfirm" });

  const productTypes = Object.fromEntries(
    PRODUCT_TYPE_VALUES.map((key) => [key, tUsine(`productTypes.${key}`)]),
  ) as Record<ProductTypeValue, string>;
  const finishLabels = Object.fromEntries(
    FINISH_VALUES.map((value) => [value, tUsine(`finishOptions.${value}`)]),
  ) as Record<FinishValue, string>;
  const confirmFinishLabels = Object.fromEntries(
    FINISH_VALUES.map((value) => [value, tConfirm(`finishOptions.${value}`)]),
  ) as Record<FinishValue, string>;
  const boutiqueLabels = data.products.map((product) => {
    const piece = BOUTIQUE_PRODUCTS.find((item) => item.id === product.boutiqueProductId);
    if (!piece) return "";
    const name = locale === "fr" ? piece.nameFr : piece.nameEn;
    return product.boutiqueDimension ? `${name} — ${product.boutiqueDimension}` : name;
  });
  // Absolute origin for email images: the host the form was submitted
  // to (Vercel preview now, OVHcloud domain later), so relative photo
  // paths load in the inbox.
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "";
  const siteOrigin = /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host)
    ? `https://${host}`
    : "https://mtc5d.vercel.app";
  const absolute = (path: string) =>
    path.startsWith("http") ? path : `${siteOrigin}${path}`;

  // Boutique piece: flattened composite (background + chosen stone,
  // exactly as in La Boutique) sent as an inline cid: attachment —
  // a CSS background stack renders stretched in Gmail. Manual
  // product: the stone texture photo by URL.
  const inlineAttachments: {
    filename: string;
    content: Buffer;
    contentType: string;
    contentId: string;
  }[] = [];
  const productImages = await Promise.all(
    data.products.map(async (product, index) => {
      if (product.boutiqueProductId) {
        const piece = BOUTIQUE_PRODUCTS.find(
          (item) => item.id === product.boutiqueProductId,
        );
        if (!piece) return null;
        const layerUrl = piece.layerUrl(product.variete ?? piece.defaultSlug);
        const composite = await buildBoutiqueCompositeJpeg(
          absolute(piece.baseImage),
          layerUrl,
        );
        if (!composite) {
          return { layer: layerUrl, alt: boutiqueLabels[index] || piece.nameFr };
        }
        const contentId = `mtc-product-${index + 1}`;
        inlineAttachments.push({
          filename: `${piece.id}.jpg`,
          content: composite,
          contentType: "image/jpeg",
          contentId,
        });
        return {
          layer: `cid:${contentId}`,
          alt: boutiqueLabels[index] || piece.nameFr,
        };
      }
      const subtype = productSubtypes.find(
        (item) => item.type === product.type && item.id === product.variete,
      );
      return subtype
        ? { layer: absolute(subtype.image), alt: subtype.name[locale] }
        : null;
    }),
  );

  const productSubtypeLabels = data.products.map((product) => {
    if (!product.variete) return "";
    const subtype = productSubtypes.find(
      (item) => item.type === product.type && item.id === product.variete,
    );
    return subtype?.name[locale] ?? product.variete;
  });

  const usineHtml = buildUsineDevisEmailHtml(
    data,
    {
      heading: tUsine("heading"),
      productHeading: tUsine("productHeading"),
      nom: tUsine("nom"),
      prenom: tUsine("prenom"),
      email: tUsine("email"),
      telephone: tUsine("telephone"),
      telephoneCountry: tUsine("telephoneCountry"),
      productType: tUsine("productType"),
      productSubtype: tUsine("productSubtype"),
      finition: tUsine("finition"),
      finitionAutre: tUsine("finitionAutre"),
      typeAutre: tUsine("typeAutre"),
      finishOptions: finishLabels,
      dimensions: tUsine("dimensions"),
      quantite: tUsine("quantite"),
      quantitePieces: tUsine("quantitePieces"),
      boutiquePiece: tUsine("boutiquePiece"),
      boutiqueLabels,
      productImages,
      commentaire: tUsine("commentaire"),
      fileLink: tUsine("fileLink"),
      noFile: tUsine("noFile"),
      productTypes,
      productSubtypeLabels,
    },
    fileUrl,
  );

  const confirmHtml = buildConfirmationDevisEmailHtml({
    data,
    subject: tConfirm("subject"),
    greeting: tConfirm("greeting", { name: data.prenom }),
    body: tConfirm("body"),
    fallbackLabel: tConfirm("fallback"),
    whatsappLabel: tConfirm("whatsapp"),
    fields: {
      telephoneCountry: tConfirm("telephoneCountry"),
      telephone: tConfirm("telephone"),
      productType: tConfirm("productType"),
      productSubtype: tConfirm("productSubtype"),
      finition: tConfirm("finition"),
      finitionAutre: tConfirm("finitionAutre"),
      typeAutre: tConfirm("typeAutre"),
      dimensions: tConfirm("dimensions"),
      quantite: tConfirm("quantite"),
      quantitePieces: tConfirm("quantitePieces"),
      boutiquePiece: tConfirm("boutiquePiece"),
      boutiqueLabels,
      productImages,
      commentaire: tConfirm("commentaire"),
      noComment: tConfirm("noComment"),
      productHeading: tConfirm("productHeading"),
      productTypes: Object.fromEntries(
        PRODUCT_TYPE_VALUES.map((key) => [key, tConfirm(`productTypes.${key}`)]),
      ) as Record<ProductTypeValue, string>,
      productSubtypeLabels,
      finishOptions: confirmFinishLabels,
    },
  });

  const ownerEmail = getOwnerEmail();
  const fromAddress = getFromAddress();
  let ownerEmailOk = false;
  let emailStatus = hasEmail ? "email_failed" : "email_not_configured";

  if (hasEmail) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    try {
      // In test mode (onboarding@resend.dev) Resend only delivers to
      // the account owner's address, so the customer confirmation is
      // skipped instead of failing the whole submission.
      const sends: Promise<unknown>[] = [
        resend.emails.send({
          from: fromAddress,
          to: ownerEmail,
          replyTo: data.email,
          subject: buildOwnerSubject({
            kind: "devis",
            locale,
            detail:
              (boutiqueLabels[0] ||
                productSubtypeLabels[0] ||
                productTypes[data.products[0].type]) +
              (data.products.length > 1
                ? ` (+${data.products.length - 1})`
                : ""),
            name: `${data.prenom} ${data.nom}`,
            reference,
          }),
          headers: formHeaders("devis", reference),
          html: usineHtml,
          attachments: fileAttachment
            ? [...inlineAttachments, fileAttachment]
            : inlineAttachments,
        }),
      ];
      if (!isTestSender()) {
        sends.push(
          resend.emails.send({
            from: fromAddress,
            to: data.email,
            replyTo: ownerEmail,
            subject: withReference(tConfirm("subject"), reference),
            headers: formHeaders("devis", reference),
            html: confirmHtml,
            attachments: inlineAttachments,
          }),
        );
      }
      const results = await Promise.allSettled(sends);
      const ownerResult = results[0];
      ownerEmailOk =
        ownerResult.status === "fulfilled" &&
        !(ownerResult.value as { error?: unknown }).error;
      const confirmOk =
        isTestSender() ||
        (results[1]?.status === "fulfilled" &&
          !(results[1].value as { error?: unknown }).error);
      emailStatus = ownerEmailOk
        ? confirmOk
          ? "email_sent"
          : "email_sent_owner_only"
        : "email_failed";
      if (!ownerEmailOk) {
        console.error("[email] devis owner email failed");
      }
    } catch (error) {
      console.error(
        "[email] devis send failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }

  // Saved copy: one JSON object per product, with every field the
  // visitor entered together in the Produits column, without
  // duplicated label fields: type, variety, dimensions in cm,
  // quantity in m², and finish.
  const sheetProducts = data.products.map((product) => ({
    type: product.type,
    variete: product.variete ?? "",
    longueur_cm: product.longueur,
    largeur_cm: product.largeur,
    epaisseur_cm: product.epaisseur,
    dimensions: product.dimensions,
    ...(product.boutiqueProductId
      ? {
          piece_boutique: product.boutiqueProductId,
          dimension_piece: product.boutiqueDimension ?? "",
          quantite_pieces: product.quantite,
        }
      : { quantite_m2: product.quantite }),
    finition: product.finition,
    ...(product.otherTypeText
      ? { type_autre: product.otherTypeText }
      : {}),
    ...(product.otherFinitionText
      ? { finition_autre: product.otherFinitionText }
      : {}),
  }));

  // Saved copy: appended after sending so the row records the real
  // email outcome. A submission counts as received if the sheet saved
  // OR the owner email was delivered; it only errors if both failed.
  const sheetSaved = await appendSheetRow("devis", [
    new Date().toISOString(),
    "devis",
    data.prenom,
    data.nom,
    data.email,
    data.telephone,
    data.telephoneCountryName,
    JSON.stringify(sheetProducts),
    data.commentaire ?? "",
    fileUrl ?? "",
    emailStatus,
    reference,
    "Nouveau",
    locale.toUpperCase(),
  ]);

  if (!sheetSaved && !ownerEmailOk) {
    return { status: "error", code: hasEmail ? "email" : "config" };
  }

  return { status: "success" };
}

export async function submitDevisFromClient(formData: FormData): Promise<SubmitDevisState> {
  return submitDevis({ status: "idle" }, formData);
}
