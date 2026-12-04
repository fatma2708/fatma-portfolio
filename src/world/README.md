# Cozy room (interactive world)

A small Phaser game opened from the nav ("Enter my room") or the contact section.
It is lazy-loaded, so it costs nothing until a visitor opens it. Art and sound are generated in code (no assets).

## Edit content
Everything texts-related lives in `content.js`: links, secrets, cat names and lines, gift list.
Room layouts (furniture, doors, interaction spots) are plain data in `rooms.js`; sprites are drawn in `art.js`.

## Photos
Drop images (`.jpg`, `.jpeg`, `.png`, `.webp`) in `src/assets/world/photos/`. Prefix the file name with a number ("12 My photo.jpg") to set the order; captions live in `PHOTO_CAPTIONS` in `content.js` (keyed by that number).

## Book a call
Set `REACT_APP_BOOKING_URL` (e.g. your Cal.com link) in Vercel. It is embedded in the calendar.
Without it, visitors get a "request a call" form that goes through the mailbox.

## Mailbox (notes, gifts, call requests)
The front calls `POST /api/notes` on the existing backend. Configure on Railway:
`RESEND_API_KEY`, `NOTES_TO_EMAIL`, optionally `NOTES_FROM_EMAIL` (see `server/.env.example`).
Limit: 5 per IP / 10 min, honeypot against bots. If not configured, the UI offers a `mailto:` fallback.
