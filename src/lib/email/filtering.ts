import { headers } from "next/headers";

/**
 * Email filtering package (2026-12-16, client request): every form
 * submission to the company mailbox carries
 *   - a subject tag per form: [DEVIS] / [CONTACT] / [QUESTIONS] /
 *     [NEWSLETTER], plus the visitor language [FR] / [EN], so mailbox
 *     filters can auto-sort into folders/labels;
 *   - the key info in the subject itself (stone/piece, or the first
 *     words of the message) for triage without opening;
 *   - a reference (MTC-YYMMDD-XXXX) shared by the owner email, the
 *     visitor confirmation and the Google Sheet row, so staff can
 *     search one code everywhere;
 *   - X-MTC-Form / X-MTC-Reference headers as a filter fallback.
 * Reply-To is set to the visitor in the actions, and each form keeps
 * its honeypot. Host-independent: works on Vercel preview now and on
 * OVHcloud in production.
 */

export type FormKind = "devis" | "contact" | "questions" | "newsletter";

const FORM_TAGS: Record<FormKind, string> = {
  devis: "DEVIS",
  contact: "CONTACT",
  questions: "QUESTIONS",
  newsletter: "NEWSLETTER",
};

/** e.g. MTC-261216-A3F9 — date + 4 random chars, no database needed. */
export function makeReference(now = new Date()): string {
  const yy = String(now.getUTCFullYear()).slice(2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `MTC-${yy}${mm}${dd}-${suffix}`;
}

function cleanSubjectPart(value: string, maxLength: number): string {
  const cleaned = value.replace(/[\r\n[\]]+/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 1).trimEnd()}…`
    : cleaned;
}

/**
 * "[DEVIS][FR] Calacatta Micheal Angelo — Ahmed B. · MTC-261216-A3F9"
 * `detail` is the triage info (stone/piece or message opening);
 * `name` is the visitor name (or email for newsletter).
 */
export function buildOwnerSubject(input: {
  kind: FormKind;
  locale: "fr" | "en";
  detail: string;
  name: string;
  reference: string;
}): string {
  const tag = `[${FORM_TAGS[input.kind]}][${input.locale.toUpperCase()}]`;
  const detail = cleanSubjectPart(input.detail, 60);
  const name = cleanSubjectPart(input.name, 40);
  const middle = [detail, name].filter(Boolean).join(" — ");
  return `${tag} ${middle} · ${input.reference}`;
}

/** Confirmation subject keeps its wording, plus the reference. */
export function withReference(subject: string, reference: string): string {
  return `${subject} · ${reference}`;
}

export function formHeaders(kind: FormKind, reference: string) {
  return {
    "X-MTC-Form": kind,
    "X-MTC-Reference": reference,
  };
}

/**
 * Simple per-IP rate limit: max 5 submissions per form per 10 minutes.
 * In-memory, so it resets when the server restarts and is per-instance;
 * enough to stop casual bot floods alongside the honeypot. Turnstile
 * can be layered on later once its keys exist.
 */
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const submissions = new Map<string, number[]>();

export async function isRateLimited(kind: FormKind): Promise<boolean> {
  let ip = "unknown";
  try {
    const headerList = await headers();
    ip =
      headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      headerList.get("x-real-ip") ||
      "unknown";
  } catch {
    // Outside a request context: do not block.
    return false;
  }
  const key = `${kind}:${ip}`;
  const now = Date.now();
  const recent = (submissions.get(key) ?? []).filter(
    (time) => now - time < RATE_LIMIT_WINDOW_MS,
  );
  if (recent.length >= RATE_LIMIT_MAX) {
    submissions.set(key, recent);
    return true;
  }
  recent.push(now);
  submissions.set(key, recent);
  return false;
}
