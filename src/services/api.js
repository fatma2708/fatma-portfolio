/**
 * F.A.I. — backend API client.
 *
 * All chat traffic goes through the F.A.I. server (see `server/`). The
 * Groq API key lives ONLY on the server, never in the browser bundle.
 *
 * Contract (POST {FAI_API_URL}/api/chat):
 *   body    { message, conversationHistory?, currentSection?,
 *             currentProject?, language? }
 *   success { response, followUpSuggestions }
 *   error   { error: { code, message } }
 */

const API_URL = (process.env.REACT_APP_FAI_API_URL || "http://localhost:4000").replace(/\/+$/, "");
const DEFAULT_TIMEOUT_MS = 90000;

export class FaiApiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "FaiApiError";
    this.code = code;
  }
}

async function request(path, payload, signal) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener("abort", onAbort, {once: true});
    }
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (error) {
    if (error && error.name === "AbortError") {
      throw new FaiApiError("TIMEOUT", "The request timed out.");
    }
    throw new FaiApiError("NETWORK", `Network error while contacting F.A.I. (${API_URL}).`);
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener("abort", onAbort);
  }

  if (!response.ok) {
    let code = "REQUEST";
    let message = "The F.A.I. server returned an error.";
    try {
      const data = await response.json();
      if (data && data.error) {
        code = data.error.code || code;
        message = data.error.message || message;
      }
    } catch (_) {
      /* non-JSON error body */
    }
    throw new FaiApiError(code, message);
  }

  return response.json();
}

/**
 * Sends a chat message to the F.A.I. server.
 * @param {{message: string, conversationHistory?: Array, currentSection?: string,
 *          currentProject?: string, language?: string, signal?: AbortSignal}} options
 * @returns {Promise<{response: string, followUpSuggestions: string[]}>}
 */
export async function chat({message, conversationHistory, currentSection, currentProject, language, signal}) {
  return request("/api/chat", {message, conversationHistory, currentSection, currentProject, language}, signal);
}

export {DEFAULT_TIMEOUT_MS};

// Web3Forms access keys are public by design: they can only deliver mail to the
// address registered with the key. Override with REACT_APP_WEB3FORMS_KEY if needed.
const WEB3FORMS_KEY = process.env.REACT_APP_WEB3FORMS_KEY || "b120d372-2570-4bf8-81dd-7de918c4fcee";
const GIFT_LABEL = {flower: "a flower", coffee: "a coffee", cookie: "a cookie", fish: "a fish", star: "a star"};

async function sendViaWeb3Forms(payload) {
  const {kind, gift, message, anonymous, name, contact, preferredTime} = payload;
  const label = {note: "Note", gift: "Gift", call: "Call request"}[kind] || "Note";
  const who = anonymous ? "Anonymous" : name || "Someone (no name)";
  const lines = [
    `From: ${who}`,
    ...(!anonymous && contact ? [`Contact: ${contact}`] : []),
    ...(kind === "gift" && GIFT_LABEL[gift] ? [`Gift: ${GIFT_LABEL[gift]}`] : []),
    ...(kind === "call" && preferredTime ? [`Preferred time: ${preferredTime}`] : []),
    "",
    message || "(no message)"
  ];
  const body = {
    access_key: WEB3FORMS_KEY,
    subject: `[Fatmafolio] ${label}`,
    from_name: "Fatmafolio room",
    message: lines.join("\n")
  };
  if (!anonymous && contact && /^\S+@\S+\.\S+$/.test(contact)) body.email = contact;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let response;
  try {
    response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {"Content-Type": "application/json", Accept: "application/json"},
      body: JSON.stringify(body),
      signal: controller.signal
    });
  } catch (error) {
    throw new FaiApiError(error && error.name === "AbortError" ? "TIMEOUT" : "NETWORK", "Could not reach the mail service.");
  } finally {
    clearTimeout(timeout);
  }
  let data = null;
  try {
    data = await response.json();
  } catch (_) {
    /* ignore */
  }
  if (!response.ok || !data || !data.success) {
    throw new FaiApiError(response.status === 429 ? "RATE_LIMIT" : "UPSTREAM", (data && data.message) || "The mail service refused the message.");
  }
  return {delivered: true};
}

/**
 * Sends a note, gift or call request from the cozy world's mailbox / calendar.
 * Delivered through Web3Forms straight from the browser (no backend needed).
 * If the key is explicitly disabled (REACT_APP_WEB3FORMS_KEY="off"), falls back to
 *   POST {FAI_API_URL}/api/notes  with the same payload.
 * Errors: FaiApiError with code NETWORK | TIMEOUT | UPSTREAM | RATE_LIMIT | NOTES_NOT_CONFIGURED.
 */
export async function sendNote(payload) {
  if (payload.website) return {delivered: true}; // honeypot: pretend it worked
  if (WEB3FORMS_KEY && WEB3FORMS_KEY !== "off") return sendViaWeb3Forms(payload);
  return request("/api/notes", payload);
}
