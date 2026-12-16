"use server";

import { Resend } from "resend";
import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/data/siteConfig";
import {
  buildConfirmationContactMessageEmailHtml,
  buildUsineContactMessageEmailHtml,
} from "@/lib/email/templates";
import {
  contactFormSchema,
  parseContactFormData,
  validateContactFile,
} from "@/lib/validations/contactSchema";
import {
  appendSheetRow,
  isSheetsConfigured,
} from "@/lib/sheets/appendSubmission";
import {
  getFromAddress,
  getOwnerEmail,
  isTestSender,
} from "@/lib/email/config";
import {
  buildOwnerSubject,
  formHeaders,
  isRateLimited,
  makeReference,
  withReference,
} from "@/lib/email/filtering";

export type SubmitContactState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      code: "validation" | "file" | "upload" | "email" | "config" | "rateLimit";
      fileError?: "fileTooLarge" | "fileTypeInvalid";
    };

export async function submitContactMessage(
  _prevState: SubmitContactState,
  formData: FormData,
): Promise<SubmitContactState> {
  const localeRaw = formData.get("locale");
  const locale = localeRaw === "en" ? "en" : "fr";

  const raw = parseContactFormData(formData);

  if (raw.honeypot && raw.honeypot.trim().length > 0) {
    return { status: "success" };
  }

  const parsed = contactFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", code: "validation" };
  }

  // The QUESTIONS ? help panel reuses this action with source=questions
  // so its mail is tagged [QUESTIONS] instead of [CONTACT].
  const kind = formData.get("source") === "questions" ? "questions" : "contact";
  if (await isRateLimited(kind)) {
    return { status: "error", code: "rateLimit" };
  }
  const reference = makeReference();

  const data = parsed.data;

  const fileEntry = formData.get("fichier");
  const file =
    fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;

  const fileValidation = await validateContactFile(file);
  if (!fileValidation.ok) {
    return { status: "error", code: "file", fileError: fileValidation.message };
  }

  // Delivery needs at least one working channel: Resend email, or the
  // Google Sheet saved copy. Without either, the message would be lost.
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

  const tUsine = await getTranslations({
    locale: "fr",
    namespace: "contact.emailUsine",
  });
  const tConfirm = await getTranslations({
    locale,
    namespace: "contact.emailConfirm",
  });

  const usineHtml = buildUsineContactMessageEmailHtml(
    data,
    {
      heading: tUsine("heading"),
      name: tUsine("name"),
      email: tUsine("email"),
      message: tUsine("message"),
      fileLink: tUsine("fileLink"),
      noFile: tUsine("noFile"),
    },
    fileUrl,
  );

  const confirmHtml = buildConfirmationContactMessageEmailHtml({
    subject: tConfirm("subject"),
    greeting: tConfirm("greeting", { name: data.name }),
    body: tConfirm("body"),
    fallbackLabel: tConfirm("fallback"),
    whatsappLabel: tConfirm("whatsapp"),
  });

  const ownerEmail = getOwnerEmail();
  const fromAddress = getFromAddress();
  let ownerEmailOk = false;
  let emailStatus = hasEmail ? "email_failed" : "email_not_configured";

  if (hasEmail) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    try {
      const sends: Promise<unknown>[] = [
        resend.emails.send({
          from: fromAddress,
          to: ownerEmail,
          replyTo: data.email,
          subject: buildOwnerSubject({
            kind,
            locale,
            detail: data.message,
            name: data.name,
            reference,
          }),
          headers: formHeaders(kind, reference),
          html: usineHtml,
          attachments: fileAttachment ? [fileAttachment] : undefined,
        }),
      ];
      if (!isTestSender()) {
        sends.push(
          resend.emails.send({
            from: fromAddress,
            to: data.email,
            replyTo: ownerEmail,
            subject: withReference(tConfirm("subject"), reference),
            headers: formHeaders(kind, reference),
            html: confirmHtml,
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
        console.error("[email] contact owner email failed");
      }
    } catch (error) {
      console.error(
        "[email] contact send failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    }
  }

  const sheetSaved = await appendSheetRow("contact", [
    new Date().toISOString(),
    kind,
    data.name,
    data.email,
    "",
    "",
    data.message,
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

export async function submitContactMessageFromClient(
  formData: FormData,
): Promise<SubmitContactState> {
  return submitContactMessage({ status: "idle" }, formData);
}
