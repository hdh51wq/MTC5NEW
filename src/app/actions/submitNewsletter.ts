"use server";

import { newsletterFormSchema } from "@/lib/validations/newsletterSchema";
import {
  appendSheetRow,
  isSheetsConfigured,
} from "@/lib/sheets/appendSubmission";

export type SubmitNewsletterState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      code: "validation" | "config";
    };

/**
 * Newsletter signup. Delivery is the Google Sheet (tab "Newsletter"):
 * the same saved-copy channel as the contact/devis forms. Until the
 * Sheets env vars are set, submissions return a config error and the
 * form shows the generic error message — nothing is silently lost.
 */
export async function submitNewsletter(
  _prevState: SubmitNewsletterState,
  formData: FormData,
): Promise<SubmitNewsletterState> {
  const emailRaw = formData.get("email");
  const honeypotRaw = formData.get("honeypot");

  if (typeof honeypotRaw === "string" && honeypotRaw.trim().length > 0) {
    return { status: "success" };
  }

  const parsed = newsletterFormSchema.safeParse({
    email: typeof emailRaw === "string" ? emailRaw : "",
    honeypot: typeof honeypotRaw === "string" ? honeypotRaw : "",
  });
  if (!parsed.success) {
    return { status: "error", code: "validation" };
  }

  if (!isSheetsConfigured()) {
    return { status: "error", code: "config" };
  }

  const saved = await appendSheetRow("newsletter", [
    new Date().toISOString(),
    "newsletter",
    parsed.data.email,
  ]);
  if (!saved) {
    return { status: "error", code: "config" };
  }

  return { status: "success" };
}

export async function submitNewsletterFromClient(
  formData: FormData,
): Promise<SubmitNewsletterState> {
  return submitNewsletter({ status: "idle" }, formData);
}
