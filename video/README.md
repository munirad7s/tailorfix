# TailorFix on a phone

The Make it fit flow of the prototype, played on a phone, rendered with Remotion.

| Composition | What it is | Used in |
|---|---|---|
| `Screen` | the app with status bar, page pushes and taps, 600 × 1298, 26 s loop | the scroll film (`film/art/demo.mp4`) |
| `PhonePoster` | the phone with the first frame on its screen, transparent around it | the film's poster (`film/art/demo.webp`) |
| `Showcase` | the phone on a white page with a line per step, 1920 × 1080 | `frontend/public/demo/make-it-fit.mp4` |

## Rebuild

```
npm install
npm run capture -- http://localhost:5173   # walks the prototype (default: the live site), writes public/screens/
npm run render                             # writes out/
```

Then copy into the film and the site, with the index at the front so the videos stream:

```
ffmpeg -i out/screen.mp4 -c copy -movflags +faststart ../film/art/demo.mp4
magick out/poster.png -quality 86 -define webp:alpha-quality=100 ../film/art/demo.webp
ffmpeg -i out/make-it-fit-showcase.mp4 -c copy -movflags +faststart ../frontend/public/demo/make-it-fit.mp4
```

The capture needs Chromium (`CHROME_PATH`, default `/usr/bin/chromium`). The phone is drawn
generic: no maker's name or logo.
