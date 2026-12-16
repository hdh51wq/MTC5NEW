import { z } from "zod";

export const contactFormSchema = z.object({
  name: z.string().trim().min(1, { message: "nameRequired" }),
  email: z.string().trim().email({ message: "emailInvalid" }),
  message: z.string().trim().min(1, { message: "messageRequired" }),
  honeypot: z.string().optional(),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;

export type ContactFormInput = z.input<typeof contactFormSchema>;

// Files travel as email attachments, so stay under mailbox limits.
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

export const ACCEPTED_FILE_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export const ACCEPTED_FILE_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".dxf"];

export type ContactFileValidationError = "fileTooLarge" | "fileTypeInvalid";

// Same characteristics as the devis form (2026-12-05, user request):
// 30 MB max, DXF accepted. DXF files carry no reliable MIME type, so a
// .dxf is accepted by content instead — the first bytes must look like a
// DXF document (header/section keywords), like validateDevisFile does.
export async function validateContactFile(
  file: File | null | undefined,
): Promise<{ ok: true } | { ok: false; message: ContactFileValidationError }> {
  if (!file || file.size === 0) {
    return { ok: true };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, message: "fileTooLarge" };
  }
  const isDxf = file.name.toLowerCase().endsWith(".dxf");
  if (isDxf) {
    try {
      const sample = (await file.slice(0, 8192).text()).trimStart();
      const hasDxfHeader = /^(0|section|999)\b/i.test(sample);
      const hasDxfSection = /\b(section|header|entities|eof)\b/i.test(sample);
      return hasDxfHeader && hasDxfSection
        ? { ok: true }
        : { ok: false, message: "fileTypeInvalid" };
    } catch {
      return { ok: false, message: "fileTypeInvalid" };
    }
  }
  if (
    !ACCEPTED_FILE_MIME_TYPES.includes(
      file.type as (typeof ACCEPTED_FILE_MIME_TYPES)[number],
    )
  ) {
    return { ok: false, message: "fileTypeInvalid" };
  }
  return { ok: true };
}

export function parseContactFormData(formData: FormData): ContactFormInput {
  const honeypot = formData.get("website");

  return {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    honeypot: honeypot != null ? String(honeypot) : undefined,
  };
}
