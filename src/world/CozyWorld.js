import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import "./world.scss";
import {AVATARS, avatarPreview} from "./avatars";
import {createAudio} from "./audio";
import {ROOM_NAMES, SECRETS, STR} from "./content";
import WorldModal from "./modals";

const STORE_KEY = "fatmafolio.world.v1";

function readSaved() {
  try {
    return JSON.parse(window.localStorage.getItem(STORE_KEY)) || {};
  } catch (_) {
    return {};
  }
}

function writeSaved(patch) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify({...readSaved(), ...patch}));
  } catch (_) {
    /* storage unavailable: the world still works, it just forgets you */
  }
}

function isTouch() {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
}

export default function CozyWorld({onClose}) {
  const saved = useMemo(readSaved, []);
  const [phase, setPhase] = useState("intro");
  const [index, setIndex] = useState(Number.isInteger(saved.avatar) && AVATARS[saved.avatar] ? saved.avatar : 0);
  const [name, setName] = useState(saved.name || "");
  const [secrets, setSecrets] = useState(Array.isArray(saved.secrets) ? saved.secrets : []);
  const [room, setRoom] = useState("office");
  const [hint, setHint] = useState({text: "", action: false});
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [muted, setMuted] = useState(false);
  const touch = useMemo(isTouch, []);

  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const toastTimer = useRef(null);
  const modalRef = useRef(null);
  const audioRef = useRef(null);
  if (!audioRef.current) audioRef.current = createAudio();
  const audio = audioRef.current;
  const bridgeRef = useRef(null);

  const showToast = useCallback((text) => {
    setToast(text);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2400);
  }, []);

  if (!bridgeRef.current) {
    const bridge = {
      avatar: AVATARS[0],
      input: {left: false, right: false, up: false, down: false, action: false},
      audio,
      modalOpen: false,
      secrets: new Set(Array.isArray(saved.secrets) ? saved.secrets : []),
      startRoom: "office",
      setHint: (text, action) => setHint({text, action: !!action}),
      setRoom: (key) => setRoom(key),
      openModal: (id) => {
        bridge.modalOpen = true;
        modalRef.current = {id};
        setModal({id});
      },
      foundSecret: (id) => {
        bridge.secrets.add(id);
        const list = Array.from(bridge.secrets);
        setSecrets(list);
        writeSaved({secrets: list});
        bridge.modalOpen = true;
        modalRef.current = {id: "secret", secretId: id};
        setModal({id: "secret", secretId: id});
      },
      toast: (text) => showToast(text)
    };
    bridgeRef.current = bridge;
  }
  const bridge = bridgeRef.current;

  const closeModal = useCallback(() => {
    bridge.modalOpen = false;
    modalRef.current = null;
    setModal(null);
    audio.sfx("close");
  }, [bridge, audio]);

  const enter = () => {
    bridge.avatar = AVATARS[index];
    audio.init();
    setMuted(audio.isMuted());
    writeSaved({avatar: index, name: name.trim()});
    setPhase("play");
    if (name.trim()) showToast(`Welcome, ${name.trim()}! 🌸`);
  };

  // Mount the Phaser game once the visitor has picked an avatar.
  useEffect(() => {
    if (phase !== "play") return undefined;
    let cancelled = false;
    let game = null;
    import("./game").then(({createGame}) => {
      if (cancelled || !stageRef.current) return;
      game = createGame(stageRef.current, bridge);
      // Test hook, only present in builds made with REACT_APP_E2E=1.
      if (process.env.REACT_APP_E2E) window.__cozyWorld = {game, bridge};
    });
    return () => {
      cancelled = true;
      if (game) game.destroy(true);
    };
  }, [phase, bridge]);

  // Escape closes the open window first, then the room.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (modalRef.current) closeModal();
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeModal, onClose]);

  // Lock page scroll, pause sound when the tab is hidden, clean up on leave.
  useEffect(() => {
    document.documentElement.classList.add("cw-lock");
    if (rootRef.current) rootRef.current.focus();
    const onVisibility = () => (document.hidden ? audio.pause() : audio.resume());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.documentElement.classList.remove("cw-lock");
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(toastTimer.current);
      audio.dispose();
    };
  }, [audio]);

  const toggleMute = () => {
    const next = !muted;
    audio.setMuted(next);
    setMuted(next);
  };

  const hold = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      bridge.input[key] = true;
    },
    onPointerUp: () => {
      bridge.input[key] = false;
    },
    onPointerLeave: () => {
      bridge.input[key] = false;
    },
    onPointerCancel: () => {
      bridge.input[key] = false;
    }
  });

  return (
    <div className="cw" ref={rootRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={STR.worldTitle} data-lenis-prevent="true">
      {phase === "intro" && (
        <div className="cw-intro">
          <div className="cw-card-intro">
            <p className="cw-kicker">Fatmafolio · cozy room</p>
            <h1>{STR.introTitle}</h1>
            <p>{STR.introCopy}</p>
            <div className="cw-avatars" role="radiogroup" aria-label="Choose your avatar">
              {AVATARS.map((a, i) => (
                <button key={a.id} role="radio" aria-checked={i === index} className={i === index ? "on" : ""} onClick={() => setIndex(i)}>
                  <img src={avatarPreview(i)} alt="" />
                  <span>{a.name}</span>
                </button>
              ))}
            </div>
            <input
              className="cw-name"
              type="text"
              maxLength={16}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={STR.namePlaceholder}
              aria-label={STR.namePlaceholder}
              onKeyDown={(e) => {
                if (e.key === "Enter") enter();
              }}
            />
            <button className="cw-enter" onClick={enter} autoFocus>
              {STR.enter} 🐱
            </button>
            <button className="cw-skip" onClick={onClose}>
              Maybe later
            </button>
          </div>
        </div>
      )}

      {phase === "play" && (
        <>
          <div className="cw-stage" ref={stageRef} />

          <div className="cw-hud">
            <div className="cw-left">
              <span className="cw-chip">📍 {ROOM_NAMES[room]}</span>
              <span className="cw-chip" title="Hidden sparkles you have found">
                ✨ {STR.secrets} {secrets.length}/{Object.keys(SECRETS).length}
              </span>
            </div>
            <div className="cw-right">
              <button className="cw-icon" onClick={toggleMute} aria-label={muted ? STR.unmute : STR.mute} title={muted ? STR.unmute : STR.mute}>
                {muted ? "🔇" : "🔊"}
              </button>
              <button className="cw-icon" onClick={onClose} aria-label={STR.close} title={STR.close}>
                ✕
              </button>
            </div>
          </div>

          <div className={touch ? "cw-bottom touch" : "cw-bottom"}>
            {hint.text ? (
              <button
                className={hint.action ? "cw-hint action" : "cw-hint"}
                disabled={!hint.action}
                onClick={() => {
                  bridge.input.action = true;
                }}
                aria-live="polite"
              >
                {hint.action && <kbd>{touch ? "♥" : "E"}</kbd>}
                {hint.text}
              </button>
            ) : (
              <p className="cw-controls">{touch ? STR.touchControls : STR.controls}</p>
            )}
          </div>

          {toast && (
            <div className={touch ? "cw-toast touch" : "cw-toast"} role="status">
              {toast}
            </div>
          )}

          {touch && !modal && (
            <div className="cw-pad" aria-hidden="true">
              <button className="u" {...hold("up")}>
                ▲
              </button>
              <button className="l" {...hold("left")}>
                ◀
              </button>
              <button className="r" {...hold("right")}>
                ▶
              </button>
              <button className="d" {...hold("down")}>
                ▼
              </button>
            </div>
          )}

          {modal && <WorldModal id={modal.id} secretId={modal.secretId} visitorName={name.trim()} audio={audio} onClose={closeModal} />}
        </>
      )}
    </div>
  );
}
