import { z } from "zod";

const GIFTS = ["none", "flower", "coffee", "cookie", "fish", "star"] as const;

export const NoteSchema = z
  .object({
    kind: z.enum(["note", "gift", "call"]),
    message: z.string().trim().max(600, "Message must be at most 600 characters.").optional().default(""),
    gift: z.enum(GIFTS).optional().default("none"),
    anonymous: z.boolean().optional().default(false),
    name: z.string().trim().max(60, "Name is too long.").optional().default(""),
    contact: z.string().trim().max(120, "Contact is too long.").optional().default(""),
    preferredTime: z.string().trim().max(120, "Preferred time is too long.").optional().default(""),
    // Honeypot: real visitors never see or fill this field.
    website: z.string().max(200).optional().default("")
  })
  .superRefine((value, ctx) => {
    if (value.website) return;
    if ((value.kind === "note" || value.kind === "gift") && !value.message) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["message"], message: "Message must not be empty." });
    }
    if (value.kind === "call") {
      const email = z.string().email().safeParse(value.contact);
      if (!email.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["contact"],
          message: "A valid email is required to book a call."
        });
      }
    }
  });

export type NoteInput = z.infer<typeof NoteSchema>;
