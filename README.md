# Circle of Fifths

An interactive circle of fifths for exploring keys, key signatures, scales and chords, with sound.

## Features

- **Three-ring wheel**: major keys (outer), relative minors (middle) and diminished chords (inner), with the number of sharps or flats around the edge.
- **Select any of the 24 major and minor keys**: the seven chords that belong to the key light up on the wheel, labelled with Roman numerals (I, ii, iii, IV, V, vi, vii°).
- **Key signature on a treble staff**, with correctly spelled scale notes (e.g. E♯ in F♯ major, C♭ in G♭ major).
- **Enharmonic spelling switch** for the keys at the bottom of the circle: B/C♭, F♯/G♭ and D♭/C♯.
- **Sound** (Web Audio API, no samples): play the scale, any single note, any chord, or a common progression (pop I–V–vi–IV, jazz ii–V–I, Andalusian, and others), with chords flashing on the wheel as they play.
- **Related keys**: jump to the relative, parallel, dominant and subdominant key.
- **Keyboard shortcuts**: ← → move around the circle, M switches major/minor, Space plays the scale.

## Run it

No build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

To host it on GitHub Pages: repository **Settings → Pages → Deploy from a branch → `main` / root**.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styling and responsive layout |
| `app.js` | Music theory (scale spelling, chords, key signatures), wheel drawing and audio |
