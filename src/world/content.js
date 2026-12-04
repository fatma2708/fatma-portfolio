/* Everything a human might want to edit in the cozy world lives here:
 * texts, cats, secrets, gifts and links. The game engine never hard-codes copy. */

export const resumeUrl = require("../assets/cv/EnglishCv_fatmabenmlouka.pdf");

export const CONTACT_EMAIL = "fatmabenmlouka38@gmail.com";
export const LINKS = {
  github: "https://github.com/fatma2708",
  linkedin: "https://www.linkedin.com/in/fatma-ben-mlouka-229a0b213"
};

/* Cal.com / Calendly link, set at build time: REACT_APP_BOOKING_URL=https://cal.com/you/30min
 * When empty, the calendar offers a "request a call" form instead. */
export const BOOKING_URL = process.env.REACT_APP_BOOKING_URL || "";

export const STR = {
  worldTitle: "Fatma's cozy room",
  introTitle: "Come on in!",
  introCopy: "Pick an avatar and wander around. Click things, pet the cats, leave a note, or book a call with me.",
  namePlaceholder: "Your name (optional)",
  enter: "Enter the room",
  controls: "Move with arrow keys or WASD · E or Space to interact",
  touchControls: "Use the pad to move · tap the pink button to interact",
  mute: "Mute",
  unmute: "Unmute",
  close: "Leave the room",
  secrets: "Secrets",
  rooms: {office: "The Office", living: "Living Room", garden: "Garden"}
};

export const ROOM_NAMES = STR.rooms;

/* Hidden sparkles, one per room. Edit the text freely. */
export const SECRETS = {
  office: {
    icon: "☸️",
    title: "Kubernetes fan",
    text: "Fatma's favorite cloud technology is Kubernetes. Ask her about pods, probes and why everything is a YAML file."
  },
  living: {
    icon: "🚀",
    title: "The big goal",
    text: "Her career goal: become an MLOps Engineer and build AI systems that scale without falling over."
  },
  garden: {
    icon: "🎀",
    title: "Before the code",
    text: "Fatma practiced rhythmic gymnastics for six years. It taught her discipline, which turns out to be very useful for debugging."
  }
};

/* The cats. Colours are free to change: pattern is plain | tabby | calico. */
export const CATS = {
  luna: {
    name: "Luna",
    pitch: 0.82,
    look: {base: "#5b5370", accent: "#7a7090", pattern: "plain", eye: "#ffe08a"}
  },
  biscuit: {
    name: "Biscuit",
    pitch: 1.15,
    look: {base: "#fff1dc", accent: "#ffffff", pattern: "calico", patches: ["#f6b26b", "#8f8a99"]}
  },
  mochi: {
    name: "Mochi",
    pitch: 1,
    look: {base: "#f6b26b", accent: "#fff1dc", stripe: "#d98a3d", pattern: "tabby"}
  }
};

export const CAT_LINES = [
  "mrrp?",
  "*purrs*",
  "meow!",
  "*slow blink*",
  "prrrt!"
];

export const GIFTS = [
  {id: "none", emoji: "💌", label: "Just a note"},
  {id: "flower", emoji: "🌸", label: "Flower"},
  {id: "coffee", emoji: "☕", label: "Coffee"},
  {id: "cookie", emoji: "🍪", label: "Cookie"},
  {id: "fish", emoji: "🐟", label: "Fish for the cats"},
  {id: "star", emoji: "⭐", label: "Gold star"}
];

/* Photos: just drop images in src/assets/world/photos and they appear on the wall. */
// Captions for the photo wall, keyed by the number at the start of each file name
// in src/assets/world/photos (e.g. "03 My team.jpg" -> "03"). No entry = file name.
const PHOTO_CAPTIONS = {
  "01": "My last day at ESPRIT. Thank you for everything 🥹",
  "02": "Workshops and smiles at SOS Mahres with IEEE PES and WIE 💛",
  "03": "My group project team. Better together 💕",
  "04": "Speaking as a TSYP11 ambassador 🎤",
  "05": "Our booth to promote TSYP11 ✨",
  "06": "Me at TSYP12 💙",
  "07": "So proud to be a TSYP11 ambassador 🌟",
  "08": "First place at the IEEE CS challenge, TSYP13 🥇",
  "09": "First place, entrepreneurial challenge, NAW 2023 🏆",
  "10": "A little recognition at the end of my 2-month internship at FelCloud 🥹",
  "11": "Hours of debugging later: our OpenStack integrated project 💻"
};

export function loadPhotos() {
  try {
    const ctx = require.context("../assets/world/photos", false, /\.(png|jpe?g|webp|gif)$/i);
    return ctx.keys().map((key) => {
      const file = key.replace("./", "");
      const num = (file.match(/^(\d+)/) || [])[1];
      const name = file.replace(/^\d+[ _-]*/, "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      return {src: ctx(key), name, caption: (num && PHOTO_CAPTIONS[num]) || name};
    });
  } catch (_) {
    return [];
  }
}
