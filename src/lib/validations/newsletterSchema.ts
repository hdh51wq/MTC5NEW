import { z } from "zod";

export const newsletterFormSchema = z.object({
  email: z.string().trim().email(),
  honeypot: z.string().optional(),
});

export type NewsletterFormValues = z.infer<typeof newsletterFormSchema>;
