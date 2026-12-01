/* Circle of Fifths — interactive key explorer
 * Plain JavaScript, no dependencies. Sound via Web Audio API.
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------- Theory
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
  const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10]; // natural minor

  // Major keys clockwise from the top, with alternative spellings for the
  // enharmonic keys at the bottom of the circle.
  const DEFAULT_TONICS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
  const ALT_TONICS = { 5: 'Cb', 6: 'Gb', 7: 'C#' };

  const QUALITY = {
    major: { q: ['', 'm', 'm', '', '', 'm', 'dim'], rn: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'] },
    minor: { q: ['m', 'dim', '', 'm', 'm', '', ''], rn: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] },
  };
  const Q_INTERVALS = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6] };
  const Q_SUFFIX = { '': '', m: 'm', dim: '°' };

  const PROGRESSIONS = {
    major: [
      { name: 'Pop / "Axis"', deg: [0, 4, 5, 3] },
      { name: 'Classic rock & roll', deg: [0, 3, 4, 0] },
      { name: '1950s doo-wop', deg: [0, 5, 3, 4] },
      { name: 'Jazz ii–V–I', deg: [1, 4, 0, 0] },
      { name: 'Sad-pop rotation', deg: [5, 3, 0, 4] },
      { name: 'Pachelbel-style', deg: [0, 4, 5, 2, 3, 0, 3, 4] },
    ],
    minor: [
      { name: 'Minor blues-ish', deg: [0, 3, 4, 0] },
      { name: 'Epic / Aeolian', deg: [0, 5, 2, 6] },
      { name: 'Rock descent', deg: [0, 6, 5, 6] },
      { name: 'Minor ii°–v–i', deg: [1, 4, 0, 0] },
      { name: 'Andalusian-style', deg: [0, 6, 5, 4] },
      { name: 'Ballad', deg: [0, 3, 6, 2] },
    ],
  };

  const parse = (n) => ({ l: LETTERS.indexOf(n[0]), a: { '': 0, '#': 1, '##': 2, b: -1, bb: -2 }[n.slice(1)] });
  const pcOf = (n) => { const p = parse(n); return (((LETTER_PC[p.l] + p.a) % 12) + 12) % 12; };
  const fmt = (n) => n[0] + ({ '': '', '#': '♯', '##': '𝄪', b: '♭', bb: '𝄫' }[n.slice(1)]);
  const mod = (x, m) => ((x % m) + m) % m;

  // Spell a scale letter-by-letter so every letter appears exactly once.
  function spellScale(tonic, steps) {
    const t = parse(tonic);
    const tpc = mod(LETTER_PC[t.l] + t.a, 12);
    return steps.map((s, i) => {
      const l = (t.l + i) % 7;
      let d = mod(tpc + s - LETTER_PC[l], 12);
      if (d > 6) d -= 12;
      const acc = { 0: '', 1: '#', 2: '##', '-1': 'b', '-2': 'bb' }[d];
      return LETTERS[l] + acc;
    });
  }

  const state = { pos: 0, mode: 'major', alt: {} };

  const majorTonic = (q) => (state.alt[q] && ALT_TONICS[q] ? ALT_TONICS[q] : DEFAULT_TONICS[q]);
  const altTonic = (q) => (ALT_TONICS[q] ? (state.alt[q] ? DEFAULT_TONICS[q] : ALT_TONICS[q]) : null);

  function keyAt(q, mode) {
    const mt = majorTonic(q);
    const majScale = spellScale(mt, MAJOR_STEPS);
    const tonic = mode === 'major' ? mt : majScale[5];
    const scale = mode === 'major' ? majScale : spellScale(tonic, MINOR_STEPS);
    return { pos: q, mode, tonic, scale };
  }

  function keySignature(scale) {
    let s = 0, f = 0;
    for (const n of scale) {
      const a = n.slice(1);
      if (a === '#') s++; else if (a === '##') s += 2;
      else if (a === 'b') f++; else if (a === 'bb') f += 2;
    }
    return { s, f };
  }

  function diatonicChords(key) {
    const { q, rn } = QUALITY[key.mode];
    return key.scale.map((root, i) => ({
      root,
      quality: q[i],
      numeral: rn[i],
      name: fmt(root) + Q_SUFFIX[q[i]],
      notes: [root, key.scale[(i + 2) % 7], key.scale[(i + 4) % 7]],
      pc: pcOf(root),
    }));
  }

  const keyLabel = (k) => `${fmt(k.tonic)} ${k.mode}`;

  // ----------------------------------------------------------------- Audio
  let ctx = null, master = null;
  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain();
      master.gain.value = 0.8;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(midi, t, dur, vel = 0.16) {
    const c = audio();
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const o1 = c.createOscillator(), o2 = c.createOscillator();
    const g = c.createGain(), g2 = c.createGain(), lp = c.createBiquadFilter();
    o1.type = 'triangle'; o2.type = 'sawtooth';
    o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = 7;
    g2.gain.value = 0.22;
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3000, t);
    lp.frequency.exponentialRampToValueAtTime(600, t + dur);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.start(t); o2.start(t);
    o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  function chordMidis(chord) {
    const root = 48 + chord.pc; // C3..B3
    const midis = [root - 12, root];
    let prev = root;
    for (const n of chord.notes.slice(1)) {
      const p = pcOf(n);
      let x = prev + 1;
      while (mod(x, 12) !== p) x++;
      midis.push(x);
      prev = x;
    }
    midis.push(root + 12);
    return midis;
  }

  function playChord(chord, when = 0, dur = 1.3) {
    const c = audio();
    const t = c.currentTime + 0.02 + when;
    chordMidis(chord).forEach((m, i) => tone(m, t + i * 0.012, dur, i === 0 ? 0.13 : 0.1));
    // Light the chord's segment on the wheel while it sounds
    light(findSeg(chord.pc, chord.quality), when, dur * 0.75);
  }

  function playNote(midi, when = 0, dur = 0.5, label = null) {
    const c = audio();
    tone(midi, c.currentTime + 0.02 + when, dur, 0.2);
    // Light the note's key on the outer ring while it sounds, spelled as in the
    // current key (e.g. C♯ in D major rather than the segment's default D♭)
    light(findSeg(mod(midi, 12), ''), when, Math.min(dur * 0.6, 0.6), label);
  }

  // Turn a wheel segment (background and letters) a brighter shade of its own
  // colour for `dur` seconds, starting `when` seconds from now. Counts overlaps
  // so a segment hit twice in a row stays lit until the last one ends.
  function light(seg, when, dur, label = null) {
    if (!seg) return;
    const parts = [seg.path, seg.name, seg.num, seg.alt].filter(Boolean);
    setTimeout(() => {
      seg.lit = (seg.lit || 0) + 1;
      parts.forEach((p) => p.classList.add('lit'));
      let saved = null;
      if (label && seg.name.textContent !== label) {
        saved = seg.name.textContent;
        seg.name.textContent = label;
      }
      setTimeout(() => {
        if (saved !== null && seg.name.textContent === label) seg.name.textContent = saved;
        seg.lit -= 1;
        if (seg.lit <= 0) { seg.lit = 0; parts.forEach((p) => p.classList.remove('lit')); }
      }, dur * 1000);
    }, Math.max(0, when * 1000 + 20));
  }

  let timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  const later = (fn, sec) => timers.push(setTimeout(fn, sec * 1000));

  // ----------------------------------------------------------------- Wheel
  const svg = document.getElementById('wheel');
  const NS = 'http://www.w3.org/2000/svg';
  const C = 270;
  const R = { sig: 258, outer: 245, mid: 175, inner: 120, center: 80 };

  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const polar = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  };
  function sector(r1, r2, a0, a1) {
    const [x1, y1] = polar(r2, a0), [x2, y2] = polar(r2, a1);
    const [x3, y3] = polar(r1, a1), [x4, y4] = polar(r1, a0);
    return `M${x1},${y1} A${r2},${r2} 0 0 1 ${x2},${y2} L${x3},${y3} A${r1},${r1} 0 0 0 ${x4},${y4}Z`;
  }

  const rings = [
    { ring: 'major', r1: R.mid, r2: R.outer, name: 214, alt: 236, num: 191, rootOffset: 0 },
    { ring: 'minor', r1: R.inner, r2: R.mid, name: 154, alt: 168, num: 133, rootOffset: 9 },
    { ring: 'dim', r1: R.center + 2, r2: R.inner, name: 107, num: 91, rootOffset: 11 },
  ];
  const ringQuality = { major: '', minor: 'm', dim: 'dim' };
  const segs = []; // {ring, q, path, name, alt, num}
  const sigLabels = [];

  for (let q = 0; q < 12; q++) {
    const mid = -90 + q * 30;
    const a0 = mid - 15, a1 = mid + 15;
    for (const rg of rings) {
      const path = el('path', {
        d: sector(rg.r1, rg.r2, a0, a1),
        class: `seg ${rg.ring}`,
        style: `--h:${mod(q * 30 + 200, 360)}`,
        tabindex: rg.ring === 'dim' ? -1 : 0,
        role: 'button',
      }, svg);
      const [nx, ny] = polar(rg.name, mid);
      const hue = `--h:${mod(q * 30 + 200, 360)}`;
      const name = el('text', { x: nx, y: ny, class: `lbl name ${rg.ring}`, style: hue }, svg);
      let alt = null;
      if (rg.alt && ALT_TONICS[q]) {
        const [ax, ay] = polar(rg.alt, mid);
        alt = el('text', { x: ax, y: ay, class: `lbl alt ${rg.ring}`, style: hue }, svg);
      }
      const [ux, uy] = polar(rg.num, mid);
      const num = el('text', { x: ux, y: uy, class: 'lbl num', style: hue }, svg);
      const seg = { ring: rg.ring, q, path, name, alt, num, rootOffset: rg.rootOffset };
      segs.push(seg);

      const activate = () => onSegment(seg);
      path.addEventListener('click', activate);
      path.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); activate(); }
      });
    }
    const [sx, sy] = polar(R.sig + 1, mid);
    sigLabels.push(el('text', { x: sx, y: sy, class: 'lbl sig' }, svg));
  }

  const disc = el('circle', { cx: C, cy: C, r: R.center - 2, class: 'center-disc' }, svg);
  const centerKey = el('text', { x: C, y: C - 8, class: 'lbl center-key' }, svg);
  const centerMode = el('text', { x: C, y: C + 18, class: 'lbl center-mode' }, svg);
  const centerHint = el('text', { x: C, y: C + 36, class: 'lbl center-hint' }, svg);
  centerHint.textContent = '▶ tap to play';
  disc.addEventListener('click', () => playScale());

  // Chord for a wheel segment, spelled according to current enharmonic choice.
  function segChord(seg) {
    const majScale = spellScale(majorTonic(seg.q), MAJOR_STEPS);
    const root = seg.ring === 'major' ? majScale[0] : seg.ring === 'minor' ? majScale[5] : majScale[6];
    const quality = ringQuality[seg.ring];
    const rootPc = pcOf(root);
    const notes = Q_INTERVALS[quality].map((iv, i) => {
      if (i === 0) return root;
      // spell third/fifth by letter distance (thirds)
      const l = (parse(root).l + i * 2) % 7;
      let d = mod(rootPc + iv - LETTER_PC[l], 12);
      if (d > 6) d -= 12;
      return LETTERS[l] + { 0: '', 1: '#', 2: '##', '-1': 'b', '-2': 'bb' }[d];
    });
    return { root, quality, pc: rootPc, notes, name: fmt(root) + Q_SUFFIX[quality] };
  }

  function onSegment(seg) {
    if (seg.ring === 'dim') {
      playChord(segChord(seg));
      return;
    }
    const mode = seg.ring === 'major' ? 'major' : 'minor';
    const same = state.pos === seg.q && state.mode === mode;
    if (!same) {
      // Keep the spelling shown on the wheel (e.g. C♭ rather than B when coming from E♭ minor)
      const shown = currentChords().find((c) => c.pc === segChord(seg).pc && c.quality === ringQuality[seg.ring]);
      setSpelling(seg.q, mode, shown && shown.root);
      state.pos = seg.q;
      state.mode = mode;
      render();
    }
    playChord(segChord(seg));
  }

  function findSeg(pc, quality) {
    return segs.find((s) => mod(pcOf(DEFAULT_TONICS[s.q]) + s.rootOffset, 12) === pc && ringQuality[s.ring] === quality);
  }

  // ----------------------------------------------------------------- Panel
  const $ = (id) => document.getElementById(id);

  function renderStaff(sig) {
    const staff = $('staff');
    staff.innerHTML = '';
    const top = 26, gap = 12;
    const bottom = top + gap * 4; // E4 line
    for (let i = 0; i < 5; i++) el('line', { x1: 4, x2: 276, y1: top + i * gap, y2: top + i * gap, class: 'staff-line' }, staff);
    const clef = el('text', { x: 6, y: bottom + 8, class: 'clef' }, staff);
    clef.textContent = '𝄞';
    // Steps above E4 (bottom line): E4=0, F4=1, G4=2, A4=3, B4=4, C5=5, D5=6, E5=7, F5=8
    const SHARP_STEPS = [8, 5, 9, 6, 3, 7, 4];
    const FLAT_STEPS = [4, 7, 3, 6, 2, 5, 1];
    const steps = sig.s ? SHARP_STEPS.slice(0, sig.s) : FLAT_STEPS.slice(0, sig.f);
    const glyph = sig.s ? '♯' : '♭';
    steps.forEach((st, i) => {
      const y = bottom - st * (gap / 2) - (sig.s ? 0 : 4);
      const t = el('text', { x: 66 + i * 19, y, class: 'acc' }, staff);
      t.textContent = glyph;
    });
  }

  function sigText(sig) {
    if (!sig.s && !sig.f) return 'No sharps or flats';
    const n = sig.s || sig.f;
    return `${n} ${sig.s ? 'sharp' : 'flat'}${n > 1 ? 's' : ''}`;
  }

  function button(cls, html, onClick) {
    const b = document.createElement('button');
    b.className = cls;
    b.innerHTML = html;
    b.addEventListener('click', onClick);
    return b;
  }

  function scaleMidis(key) {
    const tpc = pcOf(key.tonic);
    let base = 60 + tpc;
    if (tpc >= 7) base -= 12;
    const steps = key.mode === 'major' ? MAJOR_STEPS : MINOR_STEPS;
    return [...steps.map((s) => base + s), base + 12];
  }

  function playScale() {
    clearTimers();
    const key = keyAt(state.pos, state.mode);
    const midis = scaleMidis(key);
    const chips = [...$('scale').children];
    midis.forEach((m, i) => {
      playNote(m, i * 0.28, 0.45, fmt(key.scale[i % 7]));
      const chip = chips[i % 7];
      later(() => chip && chip.classList.add('playing'), i * 0.28);
      later(() => chip && chip.classList.remove('playing'), i * 0.28 + 0.26);
    });
  }

  function playProgression(prog, chords) {
    clearTimers();
    const step = 0.95;
    const chordBtns = [...$('chords').children];
    prog.deg.forEach((d, i) => {
      const ch = chords[d];
      playChord(ch, i * step, step + 0.2);
      later(() => chordBtns[d].classList.add('playing'), i * step);
      later(() => chordBtns[d].classList.remove('playing'), i * step + step - 0.08);
    });
  }

  const currentChords = () => diatonicChords(keyAt(state.pos, state.mode));

  // For the enharmonic positions, pick the spelling whose tonic matches `tonic`.
  function setSpelling(q, mode, tonic) {
    q = mod(q, 12);
    if (!ALT_TONICS[q] || !tonic) return;
    const prev = state.alt[q];
    for (const v of [false, true]) {
      state.alt[q] = v;
      if (keyAt(q, mode).tonic === tonic) return;
    }
    state.alt[q] = prev;
  }

  // Tonic of a neighbouring key, spelled from the current key's scale.
  function neighbourTonic(q, mode) {
    const cur = keyAt(state.pos, state.mode);
    const d = mod(q - state.pos, 12);
    if (mode === state.mode && d === 1) return cur.scale[4];
    if (mode === state.mode && d === 11) return cur.scale[3];
    if (d === 0) return mode === 'major' ? (state.mode === 'major' ? cur.tonic : cur.scale[2]) : (state.mode === 'minor' ? cur.tonic : cur.scale[5]);
    return cur.tonic; // parallel key keeps the same tonic
  }

  function selectKey(q, mode) {
    setSpelling(q, mode, neighbourTonic(q, mode));
    state.pos = mod(q, 12);
    state.mode = mode;
    render();
  }

  function previewKey(q, mode) {
    const saved = { ...state.alt };
    setSpelling(q, mode, neighbourTonic(q, mode));
    const k = keyAt(mod(q, 12), mode);
    state.alt = saved;
    return k;
  }

  function render() {
    const key = keyAt(state.pos, state.mode);
    const chords = diatonicChords(key);
    const majKey = keyAt(state.pos, 'major');
    const sig = keySignature(majKey.scale);

    // Wheel
    for (const seg of segs) {
      const ch = segChord(seg);
      const match = chords.find((c) => c.pc === ch.pc && c.quality === ch.quality);
      // Diatonic chords take the selected key's spelling
      seg.name.textContent = match ? match.name : ch.name;
      if (seg.alt) {
        const at = altTonic(seg.q);
        let altName = seg.ring === 'major' ? fmt(at) : fmt(spellScale(at, MAJOR_STEPS)[5]) + 'm';
        if (match && match.name !== ch.name) altName = ch.name;
        seg.alt.textContent = altName;
      }
      seg.path.classList.toggle('on', !!match);
      seg.path.classList.toggle('off', !match);
      seg.num.textContent = match ? match.numeral : '';
      seg.num.classList.toggle('show', !!match);
      const isTonic = seg.q === state.pos && seg.ring === (state.mode === 'major' ? 'major' : 'minor');
      seg.path.classList.toggle('tonic', isTonic);
      seg.path.setAttribute('aria-label', `${ch.name}${match ? ', ' + match.numeral : ''}`);
      seg.path.setAttribute('aria-pressed', isTonic ? 'true' : 'false');
    }
    sigLabels.forEach((t, q) => {
      const s = keySignature(spellScale(majorTonic(q), MAJOR_STEPS));
      t.textContent = s.s ? `${s.s}♯` : s.f ? `${s.f}♭` : '0';
      t.classList.toggle('cur', q === state.pos);
    });
    centerKey.textContent = fmt(key.tonic);
    centerMode.textContent = key.mode;

    // Header
    $('keyName').textContent = keyLabel(key);
    $('miniKeyName').textContent = keyLabel(key);
    const sigNotes = key.scale.filter((n) => n.length > 1).map(fmt);
    $('keySigText').textContent = sigText(sig) + (sigNotes.length ? ` · ${sigNotes.join(' ')}` : '');
    const rel = keyAt(state.pos, state.mode === 'major' ? 'minor' : 'major');
    $('modeBtn').textContent = `Relative ${rel.mode}: ${fmt(rel.tonic)}`;

    const enh = $('enhBtn');
    if (ALT_TONICS[state.pos]) {
      enh.hidden = false;
      const other = state.alt[state.pos] ? DEFAULT_TONICS[state.pos] : ALT_TONICS[state.pos];
      const otherKey = state.mode === 'major' ? other : spellScale(other, MAJOR_STEPS)[5];
      enh.textContent = `Spell as ${fmt(otherKey)} ${state.mode}`;
    } else {
      enh.hidden = true;
    }

    renderStaff(sig);

    // Scale chips
    const scaleEl = $('scale');
    scaleEl.innerHTML = '';
    const midis = scaleMidis(key);
    key.scale.forEach((n, i) => {
      scaleEl.appendChild(button(`chip${i === 0 ? ' tonic' : ''}`, `${fmt(n)}<small>${i + 1}</small>`, () => playNote(midis[i], 0, 0.5, fmt(n))));
    });

    // Chords
    const chordsEl = $('chords');
    chordsEl.innerHTML = '';
    chords.forEach((c) => {
      chordsEl.appendChild(button('chord',
        `<span class="rn">${c.numeral}</span><span class="cn">${c.name}</span><span class="ct">${c.notes.map(fmt).join(' ')}</span>`,
        () => {
          clearTimers();
          playChord(c);
        }));
    });

    // Progressions
    const progsEl = $('progs');
    progsEl.innerHTML = '';
    PROGRESSIONS[key.mode].forEach((p) => {
      const rn = p.deg.map((d) => chords[d].numeral).join('–');
      const names = p.deg.map((d) => chords[d].name).join(' – ');
      progsEl.appendChild(button('prog',
        `<span><span class="pn">${p.name}</span><span class="pr">${rn}</span><span class="pr">${names}</span></span><span class="pc">▶</span>`,
        () => playProgression(p, chords)));
    });

    // Related keys
    const relEl = $('related');
    relEl.innerHTML = '';
    const parallelPos = key.mode === 'major' ? state.pos - 3 : state.pos + 3;
    const parallelMode = key.mode === 'major' ? 'minor' : 'major';
    const related = [
      { label: 'Relative', q: state.pos, mode: rel.mode },
      { label: 'Parallel', q: parallelPos, mode: parallelMode },
      { label: 'Dominant (a fifth up)', q: state.pos + 1, mode: key.mode },
      { label: 'Subdominant (a fifth down)', q: state.pos - 1, mode: key.mode },
    ];
    related.forEach((r) => {
      const k = previewKey(r.q, r.mode);
      relEl.appendChild(button('rel', `<small>${r.label}</small><b>${keyLabel(k)}</b>`, () => {
        selectKey(r.q, r.mode);
        playChord(diatonicChords(keyAt(state.pos, state.mode))[0]);
      }));
    });
  }

  // ------------------------------------------------------------- Controls
  $('playScale').addEventListener('click', playScale);
  $('modeBtn').addEventListener('click', () => {
    selectKey(state.pos, state.mode === 'major' ? 'minor' : 'major');
    playChord(diatonicChords(keyAt(state.pos, state.mode))[0]);
  });
  $('enhBtn').addEventListener('click', () => {
    state.alt[state.pos] = !state.alt[state.pos];
    render();
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('button, input, textarea')) return;
    if (e.key === 'ArrowRight') { selectKey(state.pos + 1, state.mode); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { selectKey(state.pos - 1, state.mode); e.preventDefault(); }
    else if (e.key.toLowerCase() === 'm') selectKey(state.pos, state.mode === 'major' ? 'minor' : 'major');
    else if (e.key === ' ') { e.preventDefault(); playScale(); }
  });

  // --------------------------------------------------------------- Mobile
  const wrap = document.querySelector('.wheel-wrap');
  const miniBar = $('miniBar');

  // Show the compact key bar once the wheel scrolls off screen (phones).
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting && window.matchMedia('(max-width: 900px)').matches;
      miniBar.classList.toggle('show', show);
      miniBar.setAttribute('aria-hidden', show ? 'false' : 'true');
    }, { threshold: 0.15 }).observe(wrap);
  }
  $('miniKey').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  $('miniPlay').addEventListener('click', playScale);
  $('miniPrev').addEventListener('click', () => selectKey(state.pos - 1, state.mode));
  $('miniNext').addEventListener('click', () => selectKey(state.pos + 1, state.mode));

  // Swipe left/right on the wheel to step around the circle.
  let touch = null;
  svg.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  svg.addEventListener('touchend', (e) => {
    if (!touch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(dy)) {
      selectKey(state.pos + (dx < 0 ? 1 : -1), state.mode);
      playChord(diatonicChords(keyAt(state.pos, state.mode))[0]);
      buzz();
    }
  }, { passive: true });

  // Light haptic tick on supported phones (Android).
  function buzz() { if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {} }
  document.addEventListener('click', (e) => {
    if (e.target.closest('button, .seg, .center-disc')) buzz();
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  render();

  // Expose for tests
  window.__cof = { spellScale, keyAt, keySignature, diatonicChords, MAJOR_STEPS, MINOR_STEPS };
})();
