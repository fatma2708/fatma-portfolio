import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { buildDependencies } from "../container.js";
import { NoteSchema } from "../schemas/note.schema.js";
import { NotesService } from "../services/notes.service.js";

const sent: { subject: string; text: string; replyTo?: string }[] = [];
const mailer = { send: async (m: { subject: string; text: string; replyTo?: string }) => void sent.push(m) };

async function boot(notes: NotesService) {
  const deps = await buildDependencies({ config: { env: "test", logLevel: "silent" }, notes });
  const server = createApp(deps).listen(0);
  await new Promise<void>(r => server.once("listening", () => r()));
  const addr = server.address();
  const url = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}/api/notes`;
  const post = (body: unknown) =>
    fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { server, post };
}

describe("NoteSchema", () => {
  it("requires a message for notes and gifts", () => {
    expect(NoteSchema.safeParse({ kind: "note", message: "  " }).success).toBe(false);
    expect(NoteSchema.safeParse({ kind: "gift", message: "hi", gift: "cookie" }).success).toBe(true);
  });
  it("requires an email for calls", () => {
    expect(NoteSchema.safeParse({ kind: "call", contact: "nope" }).success).toBe(false);
    expect(NoteSchema.safeParse({ kind: "call", contact: "a@b.co" }).success).toBe(true);
  });
  it("rejects too long messages and unknown gifts", () => {
    expect(NoteSchema.safeParse({ kind: "note", message: "x".repeat(601) }).success).toBe(false);
    expect(NoteSchema.safeParse({ kind: "gift", message: "x", gift: "car" }).success).toBe(false);
  });
});

describe("POST /api/notes", () => {
  let server: Server;
  let post: (b: unknown) => Promise<Response>;

  beforeAll(async () => {
    ({ server, post } = await boot(new NotesService(mailer)));
  });
  afterAll(() => new Promise<void>(r => server.close(() => r())));

  it("delivers a named note with reply-to", async () => {
    const res = await post({ kind: "note", message: "Hello!", name: "Sam", contact: "sam@x.io" });
    expect(res.status).toBe(200);
    expect(sent.at(-1)?.text).toContain("From: Sam");
    expect(sent.at(-1)?.replyTo).toBe("sam@x.io");
  });

  it("drops identity when anonymous", async () => {
    await post({ kind: "gift", gift: "fish", message: "meow", anonymous: true, name: "Sam", contact: "sam@x.io" });
    const last = sent.at(-1)!;
    expect(last.text).toContain("Anonymous");
    expect(last.text).not.toContain("Sam");
    expect(last.replyTo).toBeUndefined();
  });

  it("silently ignores honeypot submissions", async () => {
    const before = sent.length;
    const res = await post({ kind: "note", message: "buy now", website: "http://spam" });
    expect(res.status).toBe(200);
    expect(sent.length).toBe(before);
  });

  it("returns 400 on invalid input", async () => {
    expect((await post({ kind: "note", message: "" })).status).toBe(400);
  });

  it("rate limits after 5 requests", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i += 1) statuses.push((await post({ kind: "note", message: "hi" })).status);
    expect(statuses).toContain(429);
  });
});

describe("POST /api/notes without mail config", () => {
  it("answers 503 NOTES_NOT_CONFIGURED", async () => {
    const { server, post } = await boot(new NotesService(null));
    const res = await post({ kind: "note", message: "hi" });
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("NOTES_NOT_CONFIGURED");
    await new Promise<void>(r => server.close(() => r()));
  });
});
