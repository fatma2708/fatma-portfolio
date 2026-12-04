import type { NoteInput } from "../schemas/note.schema.js";
import type { AppConfig } from "../types/config.js";
import { HttpError } from "../utils/http.js";

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clean = (text: string): string => text.replace(CONTROL, "").trim();

export interface NoteMailer {
  send(args: { subject: string; text: string; replyTo?: string }): Promise<void>;
}

/** Delivers notes through Resend's HTTP API (no SDK needed). */
export class ResendMailer implements NoteMailer {
  constructor(
    private readonly apiKey: string,
    private readonly to: string,
    private readonly from: string
  ) {}

  async send({ subject, text, replyTo }: { subject: string; text: string; replyTo?: string }): Promise<void> {
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: this.from, to: [this.to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
        signal: AbortSignal.timeout(10_000)
      });
    } catch {
      throw new HttpError(502, "UPSTREAM", "The mail provider could not be reached.");
    }
    if (!response.ok) throw new HttpError(502, "UPSTREAM", "The mail provider refused the message.");
  }
}

export class NotesService {
  constructor(private readonly mailer: NoteMailer | null) {}

  static fromConfig(config: AppConfig): NotesService {
    if (!config.resendApiKey || !config.notesToEmail) return new NotesService(null);
    return new NotesService(new ResendMailer(config.resendApiKey, config.notesToEmail, config.notesFromEmail));
  }

  async submit(input: NoteInput): Promise<void> {
    // Bots fill the hidden field: pretend it worked, deliver nothing.
    if (input.website) return;
    if (!this.mailer) {
      throw new HttpError(503, "NOTES_NOT_CONFIGURED", "The mailbox is not connected yet.");
    }

    const anonymous = input.anonymous && input.kind !== "call";
    const name = anonymous ? "" : clean(input.name);
    const contact = anonymous ? "" : clean(input.contact);
    const label = { note: "Note", gift: "Gift", call: "Call request" }[input.kind];
    const lines = [
      `${label} from the cozy room`,
      `From: ${anonymous ? "Anonymous" : name || "Someone (no name)"}`,
      ...(contact ? [`Contact: ${contact}`] : []),
      ...(input.kind === "gift" && input.gift !== "none" ? [`Gift: ${input.gift}`] : []),
      ...(input.kind === "call" && input.preferredTime ? [`Preferred time: ${clean(input.preferredTime)}`] : []),
      "",
      clean(input.message) || "(no message)"
    ];
    const replyTo = /^\S+@\S+\.\S+$/.test(contact) ? contact : undefined;
    await this.mailer.send({ subject: `[Fatmafolio] ${label}`, text: lines.join("\n"), replyTo });
  }
}
