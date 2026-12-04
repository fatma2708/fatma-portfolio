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
Notes are sent from the browser through Web3Forms (key in `src/services/api.js`, override with `REACT_APP_WEB3FORMS_KEY`), no backend needed. Fallback: if the key is set to `off`, the optional `POST /api/notes` endpoint of `server/` is used (needs `RESEND_API_KEY`, `NOTES_TO_EMAIL`, see `server/.env.example`).
