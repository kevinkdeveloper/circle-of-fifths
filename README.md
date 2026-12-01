# Circle of Fifths

An interactive circle of fifths for exploring keys, key signatures, scales and chords, with sound.

## Features

- **Three-ring wheel**: major keys (outer), relative minors (middle) and diminished chords (inner), with the number of sharps or flats around the edge.
- **Select any of the 24 major and minor keys**: the seven chords that belong to the key light up on the wheel, labelled with Roman numerals (I, ii, iii, IV, V, vi, vii°).
- **Key signature on a treble staff**, with correctly spelled scale notes (e.g. E♯ in F♯ major, C♭ in G♭ major).
- **Enharmonic spelling switch** for the keys at the bottom of the circle: B/C♭, F♯/G♭ and D♭/C♯.
- **Sound** (Web Audio API, no samples): play the scale, any single note or any chord. Each segment on the wheel lights up in a brighter shade of its colour while it sounds.
- **Metal scales and modes** on the selected root: natural minor, harmonic minor, Phrygian, Phrygian dominant, Locrian, Dorian, Hungarian minor, double harmonic and minor pentatonic. Each shows its spelled notes and interval formula with the characteristic notes highlighted, and can play the scale or a short distorted riff in that scale.
- **Related keys**: jump to the relative, parallel, dominant and subdominant key.
- **Built for phones**: swipe the wheel to step around the circle, large touch targets, a compact key bar with play/next/previous that appears when you scroll down, and a side-by-side layout in landscape.
- **Installable app**: add it to your home screen from the browser and it opens full screen like a normal app, and works offline after the first visit.
- **Keyboard shortcuts**: ← → move around the circle, M switches major/minor, Space plays the scale.

## Run it

No build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

To host it on GitHub Pages: repository **Settings → Pages → Deploy from a branch → `main` / root**.

### Install on your phone

Open the GitHub Pages link on your phone, then:
- **iPhone (Safari)**: Share → *Add to Home Screen*. Turn the silent switch off to hear sound.
- **Android (Chrome)**: ⋮ menu → *Install app* (or *Add to Home screen*).

Offline support needs the page served over HTTPS (GitHub Pages does this), not opened as a local file.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styling and responsive layout |
| `app.js` | Music theory (scale spelling, chords, key signatures), wheel drawing, audio and touch controls |
| `manifest.webmanifest` | App name, icons and colours for installing to a home screen |
| `sw.js` | Service worker that caches the app for offline use |
| `icons/` | App icons |
