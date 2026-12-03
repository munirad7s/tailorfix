# Make it fit: the scroll film

A short scroll film about the feature: a jacket that is too big, the long way back, the new
"Make it fit" button, the tailor and the repair café, and who wins (you, the tailor, Zalando's
revenue, the street, the air). English, about 3 minutes, desktop and phone.

- `film.json` is the whole film (text, scenes, actions). The rest is built from it.
- `art/*.svg` are drawn props. `art/*.webp` are painted pictures that replace them:
  the four people by Codex, the jacket (both sizes), sewing machine, dress form, van and parcel by agy.
- `art/demo.mp4` and `art/demo.webp`: the prototype itself, playing on a phone in chapter 2.
  Rendered with Remotion from a capture of the real flow; how to rebuild: `video/README.md`.
- The look follows Zalando's own design: white and light-grey rooms, black type in Zalando Sans,
  orange only as the accent, no paper grain.
- Built and checked with the scroll-film skill (github.com/munirad7s/scroll-film):

```
node <skill>/scripts/film.mjs verify film   # build into film/dist and play it on desktop + phone
node <skill>/scripts/film.mjs serve film    # http://127.0.0.1:4173/
```

Live at https://tailorfix.adas.team/film/ : the built film is copied into the prototype's public
folder and goes out with every deploy. After changing `film.json`:

```
node <skill>/scripts/film.mjs verify film
rsync -a --delete film/dist/ frontend/public/film/
cd frontend && pnpm build && npx wrangler deploy
```

Numbers in the film and their sources: `docs/feedback/2026-11-30-colin.md` (Numbers).
