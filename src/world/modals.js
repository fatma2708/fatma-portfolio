import React, {useEffect, useMemo, useRef, useState} from "react";
import {renderMarkdown} from "../components/fai/markdown";
import {WELCOME} from "../knowledge";
import {QUESTION_GROUPS, findAnswer} from "../knowledge/qa";
import {sendNote} from "../services/api";
import {missions, certificates, skillThemes} from "../components/fatma-os/FatmaOS";
import {BOOKING_URL, CONTACT_EMAIL, GIFTS, LINKS, SECRETS, loadPhotos, resumeUrl} from "./content";

const TITLES = {
  projects: ["📌", "Project board"],
  skills: ["📚", "The bookshelf"],
  certificates: ["🎓", "Certifications"],
  cv: ["💻", "Fatma's desk"],
  photos: ["📷", "Photo wall"],
  booking: ["📅", "Book a call"],
  mailbox: ["💌", "The mailbox"],
  npc: ["🤖", "F.A.I."],
  secret: ["✨", "You found a secret!"]
};

function Projects() {
  return (
    <div className="cw-list">
      {missions.map((m) => (
        <article key={m.name} className="cw-card">
          <h3>
            {m.name}
            <small>{m.type}</small>
          </h3>
          <p>{m.brief}</p>
          <div className="cw-chips">
            {(m.stack || []).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
          {m.demo && (
            <a className="cw-link" href={m.demo} target="_blank" rel="noreferrer">
              View project ↗
            </a>
          )}
        </article>
      ))}
    </div>
  );
}

function Skills() {
  return (
    <div className="cw-list">
      {skillThemes.map((t) => (
        <article key={t.name} className="cw-card">
          <h3>{t.name}</h3>
          {t.note && <p>{t.note}</p>}
          <div className="cw-chips">
            {(t.skills || []).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

function Certificates() {
  return (
    <div className="cw-certs">
      {certificates.map((c) => {
        const inner = (
          <>
            <div className="cw-cert-img">{c.image ? <img src={c.image} alt="" loading="lazy" /> : <span>{c.monogram}</span>}</div>
            <strong>{c.title}</strong>
            <small>{c.issuer}</small>
          </>
        );
        return c.link ? (
          <a key={c.title} className="cw-cert" href={c.link} target="_blank" rel="noreferrer">
            {inner}
          </a>
        ) : (
          <div key={c.title} className="cw-cert">
            {inner}
          </div>
        );
      })}
    </div>
  );
}

function Cv() {
  return (
    <>
      <p>
        Hi, I'm <strong>Fatma Ben Mlouka</strong>, a Computer Engineering student at ESPRIT specializing in Cloud Computing. I like building intelligent, scalable
        systems and turning ideas into useful products.
      </p>
      <div className="cw-actions">
        <a className="cw-btn primary" href={resumeUrl} download="Fatma_Ben_Mlouka_CV.pdf">
          ⬇ Download my CV
        </a>
        <a className="cw-btn" href={LINKS.github} target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
        <a className="cw-btn" href={LINKS.linkedin} target="_blank" rel="noreferrer">
          LinkedIn ↗
        </a>
        <a className="cw-btn" href={`mailto:${CONTACT_EMAIL}`}>
          Email me
        </a>
      </div>
    </>
  );
}

function Photos() {
  const photos = useMemo(loadPhotos, []);
  const [zoom, setZoom] = useState(null);
  if (!photos.length) {
    return (
      <div className="cw-empty">
        <span aria-hidden="true">📷</span>
        <p>Fatma is still choosing which memories to hang on this wall. Check back soon!</p>
      </div>
    );
  }
  return (
    <>
      {zoom && (
        <button className="cw-zoom" onClick={() => setZoom(null)} aria-label="Close photo">
          <img src={zoom.src} alt={zoom.caption} />
          <span>{zoom.caption}</span>
        </button>
      )}
      <div className="cw-photos">
        {photos.map((p) => (
          <button key={p.name} className="cw-photo" onClick={() => setZoom(p)}>
            <img src={p.src} alt={p.caption} loading="lazy" />
            <span>{p.caption}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function NoteForm({kind, visitorName, audio}) {
  const isCall = kind === "call";
  const [gift, setGift] = useState("none");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState(visitorName || "");
  const [contact, setContact] = useState("");
  const [time, setTime] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState("idle");
  const [errorCode, setErrorCode] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setStatus("sending");
    try {
      await sendNote({
        kind: isCall ? "call" : gift === "none" ? "note" : "gift",
        gift: isCall ? undefined : gift,
        message,
        anonymous: !isCall && anonymous,
        name: anonymous ? undefined : name || undefined,
        contact: anonymous ? undefined : contact || undefined,
        preferredTime: isCall ? time || undefined : undefined,
        website: trap
      });
      audio.sfx("sent");
      setStatus("sent");
    } catch (error) {
      audio.sfx("error");
      setErrorCode(error && error.code ? error.code : "NETWORK");
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div className="cw-empty">
        <span aria-hidden="true">{isCall ? "📅" : "💌"}</span>
        <p>{isCall ? "Request sent! Fatma will get back to you soon." : "Delivered! Fatma will find it in her mailbox."}</p>
        <button
          className="cw-btn"
          onClick={() => {
            setMessage("");
            setStatus("idle");
          }}
        >
          Write another
        </button>
      </div>
    );
  }

  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(isCall ? "Call request from your portfolio" : "A note from your portfolio")}&body=${encodeURIComponent(
    `${message}\n\n${anonymous ? "" : `${name} ${contact}`}${time ? `\nPreferred time: ${time}` : ""}`
  )}`;
  const fallback = ["NOTES_NOT_CONFIGURED", "NETWORK", "TIMEOUT", "UPSTREAM"].includes(errorCode);

  return (
    <form className="cw-form" onSubmit={submit}>
      {!isCall && (
        <fieldset className="cw-gifts">
          <legend>Add a little gift?</legend>
          {GIFTS.map((g) => (
            <button
              type="button"
              key={g.id}
              className={gift === g.id ? "cw-gift on" : "cw-gift"}
              aria-pressed={gift === g.id}
              onClick={() => {
                setGift(g.id);
                audio.sfx("click");
              }}
            >
              <span aria-hidden="true">{g.emoji}</span>
              <small>{g.label}</small>
            </button>
          ))}
        </fieldset>
      )}

      <label>
        {isCall ? "What would you like to talk about?" : "Your note"}
        <textarea
          rows={4}
          maxLength={600}
          required={!isCall}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isCall ? "A project, an opportunity, a question…" : "Say hi, leave some kind words, or ask me anything…"}
        />
      </label>

      {isCall && (
        <label>
          When works for you?
          <input type="text" maxLength={120} value={time} onChange={(e) => setTime(e.target.value)} placeholder="e.g. weekdays after 3pm (GMT+1)" />
        </label>
      )}

      {!isCall && (
        <label className="cw-check">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Keep it anonymous
        </label>
      )}

      {!anonymous && (
        <div className="cw-row">
          <label>
            Name {!isCall && <small>(optional)</small>}
            <input type="text" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            {isCall ? "Email" : "Contact"} {!isCall && <small>(optional)</small>}
            <input
              type={isCall ? "email" : "text"}
              required={isCall}
              maxLength={120}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={isCall ? "you@example.com" : "email or LinkedIn, if you want a reply"}
            />
          </label>
        </div>
      )}

      <input className="cw-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />

      {status === "error" && (
        <p className="cw-error" role="alert">
          {errorCode === "RATE_LIMIT"
            ? "That's a lot of messages! Please wait a few minutes and try again."
            : fallback
            ? "The mailbox is closed right now. "
            : "Something went wrong, please check your message and try again."}
          {fallback && (
            <a href={mailto} className="cw-link">
              Send it by email instead ↗
            </a>
          )}
        </p>
      )}

      <button className="cw-btn primary" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : isCall ? "Request a call 📅" : "Drop it in the mailbox 💌"}
      </button>
    </form>
  );
}

function Booking({visitorName, audio}) {
  if (BOOKING_URL) {
    return (
      <>
        <iframe className="cw-embed" title="Book a call with Fatma" src={BOOKING_URL} loading="lazy" />
        <a className="cw-link" href={BOOKING_URL} target="_blank" rel="noreferrer">
          Open the calendar in a new tab ↗
        </a>
      </>
    );
  }
  return (
    <>
      <p>Let's talk! Tell me what you have in mind and when you're free, and I'll get back to you to confirm a slot.</p>
      <NoteForm kind="call" visitorName={visitorName} audio={audio} />
    </>
  );
}

function Npc() {
  const [messages, setMessages] = useState([{role: "bot", text: WELCOME}]);
  const [group, setGroup] = useState(0);
  const end = useRef(null);

  useEffect(() => {
    if (end.current && end.current.scrollIntoView) end.current.scrollIntoView({block: "nearest"});
  }, [messages]);

  const ask = (q) => setMessages((m) => [...m, {role: "me", text: q}, {role: "bot", text: findAnswer(q)}]);

  return (
    <div className="cw-chat">
      <div className="cw-chat-log" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`cw-msg ${m.role}`}>
            {m.role === "bot" ? renderMarkdown(m.text) : m.text}
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="cw-tabs" role="tablist">
        {QUESTION_GROUPS.map((g, i) => (
          <button key={g.label} role="tab" aria-selected={group === i} className={group === i ? "on" : ""} onClick={() => setGroup(i)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="cw-qs">
        {QUESTION_GROUPS[group].questions.map((x) => (
          <button key={x.q} onClick={() => ask(x.q)}>
            {x.q}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function WorldModal({id, secretId, visitorName, audio, onClose}) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.focus();
  }, []);

  const [emoji, title] = TITLES[id] || ["✨", ""];
  const secret = id === "secret" ? SECRETS[secretId] : null;

  let body = null;
  switch (id) {
    case "projects":
      body = <Projects />;
      break;
    case "skills":
      body = <Skills />;
      break;
    case "certificates":
      body = <Certificates />;
      break;
    case "cv":
      body = <Cv />;
      break;
    case "photos":
      body = <Photos />;
      break;
    case "booking":
      body = <Booking visitorName={visitorName} audio={audio} />;
      break;
    case "mailbox":
      body = (
        <>
          <p>Leave me a note and a little gift. You can stay anonymous, or leave a contact if you'd like a reply.</p>
          <NoteForm kind="note" visitorName={visitorName} audio={audio} />
        </>
      );
      break;
    case "npc":
      body = <Npc />;
      break;
    case "secret":
      body = secret ? (
        <div className="cw-secret">
          <span aria-hidden="true">{secret.icon}</span>
          <h3>{secret.title}</h3>
          <p>{secret.text}</p>
        </div>
      ) : null;
      break;
    default:
      break;
  }

  return (
    <div
      className="cw-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className={`cw-modal cw-modal-${id}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} data-lenis-prevent="true">
        <header>
          <span aria-hidden="true">{emoji}</span>
          <h2>{title}</h2>
          <button className="cw-x" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="cw-body">{body}</div>
      </section>
    </div>
  );
}
