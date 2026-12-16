"use server";

import { Resend } from "resend";
import { newsletterFormSchema } from "@/lib/validations/newsletterSchema";
import {
  appendSheetRow,
  isSheetsConfigured,
} from "@/lib/sheets/appendSubmission";
import { getFromAddress, getOwnerEmail } from "@/lib/email/config";
import {
  buildOwnerSubject,
  formHeaders,
  isRateLimited,
  makeReference,
} from "@/lib/email/filtering";

export type SubmitNewsletterState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      code: "validation" | "config";
    };

/**
 * Newsletter signup. Client decision (2026-12-16): every form emails
 * the company mailbox, newsletter included, tagged [NEWSLETTER] so a
 * mailbox filter can keep signups out of the main inbox. The Google
 * Sheet (tab "Newsletter") stays as the saved copy. A signup counts
 * as received if the sheet saved OR the owner email was delivered;
 * until at least one channel is configured it returns a config error
 * and nothing is silently lost.
 */
export async function submitNewsletter(
  _prevState: SubmitNewsletterState,
  formData: FormData,
): Promise<SubmitNewsletterState> {
  const emailRaw = formData.get("email");
  const honeypotRaw = formData.get("honeypot");
  const locale = formData.get("locale") === "en" ? "en" : "fr";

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

  if (await isRateLimited("newsletter")) {
    return { status: "success" };
  }
  const reference = makeReference();

  const hasEmail = Boolean(process.env.RESEND_API_KEY);
  const hasSheet = isSheetsConfigured();
  if (!hasEmail && !hasSheet) {
    return { status: "error", code: "config" };
  }

  let ownerEmailOk = false;
  let emailStatus = hasEmail ? "email_failed" : "email_not_configured";
  if (hasEmail) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const result = await resend.emails.send({
        from: getFromAddress(),
        to: getOwnerEmail(),
        replyTo: parsed.data.email,
        subject: buildOwnerSubject({
          kind: "newsletter",
          locale,
          detail: "Nouvelle inscription",
          name: parsed.data.email,
          reference,
        }),
        headers: formHeaders("newsletter", reference),
        text: `Nouvelle inscription à la newsletter : ${parsed.data.email}\nRéférence : ${reference}`,
      });
      ownerEmailOk = !result.error;
      emailStatus = ownerEmailOk ? "email_sent" : "email_failed";
      if (!ownerEmailOk) {
        console.error("[email] newsletter owner email failed");
      }
    } catch (error) {
      console.error(
        "[email] newsletter send failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }

  const sheetSaved = await appendSheetRow("newsletter", [
    new Date().toISOString(),
    "newsletter",
    parsed.data.email,
    emailStatus,
    reference,
    locale.toUpperCase(),
  ]);

  if (!sheetSaved && !ownerEmailOk) {
    return { status: "error", code: "config" };
  }

  return { status: "success" };
}

export async function submitNewsletterFromClient(
  formData: FormData,
): Promise<SubmitNewsletterState> {
  return submitNewsletter({ status: "idle" }, formData);
}
