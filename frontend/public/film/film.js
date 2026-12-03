/* scroll-film runtime */
(function () {
'use strict';
// ---- core.js
// Pure helpers and the seekable timeline. No DOM access at import time, so the
// same file runs in Node tests and in the browser bundle.

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, p) => a + (b - a) * p;
const invlerp = (a, b, v) => (b === a ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a), 0, 1));

const powIn = (n) => (p) => Math.pow(p, n);
const powOut = (n) => (p) => 1 - Math.pow(1 - p, n);
const powInOut = (n) => (p) => (p < 0.5 ? Math.pow(2, n - 1) * Math.pow(p, n) : 1 - Math.pow(-2 * p + 2, n) / 2);
const backOut = (k) => (p) => 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2);
const backIn = (k) => (p) => (k + 1) * p * p * p - k * p * p;

const EASE = {
  linear: (p) => p,
  in2: powIn(2), out2: powOut(2), io2: powInOut(2),
  in3: powIn(3), out3: powOut(3), io3: powInOut(3),
  out4: powOut(4), io4: powInOut(4),
  out5: powOut(5),
  back: backOut(1.6), backSoft: backOut(0.9), backIn: backIn(1.4),
  // there and back again: 0 -> 1 -> 0, for hops and nods
  arc: (p) => 4 * p * (1 - p),
  // a decaying wobble around zero, for shakes: value in [-1, 1], ends at 0
  wobble: (p) => Math.sin(p * Math.PI * 6) * (1 - p),
  step: (p) => (p >= 1 ? 1 : 0),
};

// One animated number. Keys are segments [t0, t1] from -> to. Before the first
// key the track holds that key's `from`; between keys it holds the last `to`.
// A key added without `from` continues from wherever the earlier keys leave it.
class Track {
  constructor(initial = 0) {
    this.initial = initial;
    this.keys = [];
    this.dirty = false;
  }

  key(t0, dur, to, ease, from) {
    this.keys.push({ t0, t1: t0 + Math.max(dur, 0), to, from, ease: ease || EASE.io3, n: this.keys.length });
    this.dirty = true;
    return this;
  }

  finalize() {
    if (!this.dirty) return this;
    this.keys.sort((a, b) => a.t0 - b.t0 || a.n - b.n);
    for (let i = 0; i < this.keys.length; i++) {
      const k = this.keys[i];
      if (k.from === undefined) k.from = i === 0 ? this.initial : this.resolve(i, k.t0);
    }
    this.dirty = false;
    return this;
  }

  // value at time t looking only at keys [0, count)
  resolve(count, t) {
    let lo = 0, hi = count - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.keys[mid].t0 <= t) { found = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (found < 0) return count > 0 ? this.keys[0].from : this.initial;
    const k = this.keys[found];
    // ease(1) is 0 for the there-and-back eases (arc, wobble), so they end on `from`
    const p = t >= k.t1 || k.t1 === k.t0 ? 1 : (t - k.t0) / (k.t1 - k.t0);
    return k.from + (k.to - k.from) * k.ease(p);
  }

  at(t) {
    if (this.dirty) this.finalize();
    return this.resolve(this.keys.length, t);
  }
}

const BASE = { x: 0, y: 0, s: 1, sx: 1, sy: 1, r: 0, o: 1 };

// A node with animated channels. x/y/s/sx/sy/r compose into one transform and
// `o` into opacity. Any other channel is a custom one with its own applier.
class Actor {
  constructor(node, init) {
    this.node = node;
    this.init = Object.assign({}, BASE, init || {});
    this.tracks = {};
    this.custom = [];
    this.lastT = null;
    this.lastO = null;
    this.unit = 'px';
  }

  track(name) {
    return this.tracks[name] || (this.tracks[name] = new Track(this.init[name] === undefined ? 0 : this.init[name]));
  }

  // custom channel: apply(value, actor) runs when the value changes
  on(name, initial, apply) {
    const found = this.custom.find((c) => c.name === name);
    if (found) return found.track;
    const entry = { name, track: new Track(initial), apply, last: undefined };
    this.custom.push(entry);
    return entry.track;
  }

  val(name, t) {
    const tr = this.tracks[name];
    return tr ? tr.at(t) : this.init[name];
  }

  finalize() {
    for (const k in this.tracks) this.tracks[k].finalize();
    for (const c of this.custom) c.track.finalize();
  }

  render(t) {
    const tr = this.tracks;
    if (this.node) {
      if (tr.x || tr.y || tr.s || tr.sx || tr.sy || tr.r || this.lastT === null) {
        const x = this.val('x', t), y = this.val('y', t), s = this.val('s', t);
        const sx = s * this.val('sx', t), sy = s * this.val('sy', t), r = this.val('r', t);
        const str = `translate3d(${x.toFixed(2)}${this.unit},${y.toFixed(2)}${this.unit},0)` +
          (r ? ` rotate(${r.toFixed(2)}deg)` : '') +
          (sx !== 1 || sy !== 1 ? ` scale(${sx.toFixed(4)},${sy.toFixed(4)})` : '');
        if (str !== this.lastT) { this.node.style.transform = str; this.lastT = str; }
      }
      if (tr.o || this.lastO === null) {
        const o = Math.round(clamp(this.val('o', t), 0, 1) * 1000) / 1000;
        if (o !== this.lastO) {
          this.node.style.opacity = o;
          this.node.style.visibility = o === 0 ? 'hidden' : 'visible';
          this.lastO = o;
        }
      }
    }
    for (const c of this.custom) {
      const v = c.track.at(t);
      if (v !== c.last) { c.last = v; c.apply(v, this, t); }
    }
  }
}

class Timeline {
  constructor() {
    this.actors = [];
    this.calls = [];
    this.duration = 0;
  }

  actor(node, init) {
    const a = new Actor(node, init);
    this.actors.push(a);
    return a;
  }

  grow(t) { if (t > this.duration) this.duration = t; return this; }

  to(actor, vals, t0, dur, ease) {
    for (const k in vals) actor.track(k).key(t0, dur, vals[k], ease);
    return this.grow(t0 + dur);
  }

  fromTo(actor, from, to, t0, dur, ease) {
    for (const k in to) actor.track(k).key(t0, dur, to[k], ease, from[k]);
    return this.grow(t0 + dur);
  }

  set(actor, vals, t0) {
    for (const k in vals) actor.track(k).key(t0, 0, vals[k], EASE.step);
    return this.grow(t0);
  }

  // fn(t) runs on every render while the scene is active
  call(fn) { this.calls.push(fn); return this; }

  finalize() { for (const a of this.actors) a.finalize(); return this; }

  render(t) {
    for (let i = 0; i < this.actors.length; i++) this.actors[i].render(t);
    for (let i = 0; i < this.calls.length; i++) this.calls[i](t);
  }
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, p) {
  const x = hexToRgb(a), y = hexToRgb(b);
  const c = x.map((v, i) => Math.round(lerp(v, y[i], clamp(p, 0, 1))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// the readable one of two text colours on a background
function pickText(bg, ink, paper) {
  return contrast(bg, ink) >= contrast(bg, paper) ? ink : paper;
}

// ---- camera.js
// Camera planning for a room. Pure maths, tested in Node.
//
// The set is 1600 x 900 units. A prop stands at x (centre, 0..1600) on the floor
// line (y = 0) and is w wide and h tall. The camera maps set units to the
// screen: sx = W/2 + (X - cx) * s, sy = ay + (Y - cy) * s. By default cy = 0 and
// ay = the floor line, so the floor stays where the room puts it.


const SET_W = 1600;
const SET_H = 900;

function defaultHorizon(W, H) {
  return W / H < 0.9 ? 0.74 : 0.72;
}

// true when the copy has to sit above the art over the full width
function isNarrow(W, H) {
  return W < 720 || W / H < 1.05;
}

function bounds(props) {
  let minX = Infinity, maxX = -Infinity, top = 0;
  for (const p of props) {
    minX = Math.min(minX, p.x - p.w / 2);
    maxX = Math.max(maxX, p.x + p.w / 2);
    top = Math.max(top, p.h + (p.lift || 0));
  }
  return { minX, maxX, top, w: maxX - minX };
}

// The horizontal centre closest to `want`. When everything fits, it keeps all
// of [minX, maxX] in view; when it does not, it stays inside the content.
function centreFor(b, half, want) {
  if (b.w >= half * 2) return clamp(want, b.minX + half, b.maxX - half);
  return clamp(want, b.maxX - half, b.minX + half);
}

function planView(input) {
  const { W, H } = input;
  const props = input.props || [];
  const beats = input.beats && input.beats.length ? input.beats : [{ focus: [] }];
  const margin = input.margin === undefined ? Math.max(16, W * 0.04) : input.margin;
  const top = input.top || 0;
  const gap = Math.max(14, H * 0.025);
  const yH = Math.round(H * (input.horizon || defaultHorizon(W, H)));
  const sBase = H / SET_H;
  const narrow = isNarrow(W, H);
  const copy = input.copy && input.copy.h > 0 ? input.copy : null;
  const base = { yH, s: sBase, cx: SET_W / 2, mode: 'wide', copySide: narrow ? 'top' : 'left', narrow };

  if (!props.length) {
    return Object.assign(base, { perBeat: beats.map(() => ({ cx: SET_W / 2, s: sBase })) });
  }

  // `extra` are places props walk to: the room is as wide as everything that happens in it
  const b = bounds(props.concat(input.extra || []));
  const half = (s) => (W / 2 - margin) / s;

  // which side the copy takes: the one where the props are lower
  let copySide = narrow ? 'top' : input.copySide || 'auto';
  if (copySide === 'auto') {
    if (props.length === 1) {
      copySide = props[0].x < SET_W / 2 ? 'right' : 'left';
    } else {
      const mid = (b.minX + b.maxX) / 2;
      let left = 0, right = 0;
      for (const p of props) {
        const reach = p.h + (p.lift || 0);
        if (p.x <= mid) left = Math.max(left, reach); else right = Math.max(right, reach);
      }
      copySide = right < left ? 'right' : 'left';
    }
  }

  // the highest point a prop may reach, in px from the top
  const copyBottom = copy ? copy.top + copy.h + gap : top + gap;
  const limitFor = (p, s, cx) => {
    if (!copy) return top + gap;
    if (copySide === 'top') return copyBottom;
    const x0 = W / 2 + (p.x - p.w / 2 - cx) * s, x1 = W / 2 + (p.x + p.w / 2 - cx) * s;
    const c0 = copySide === 'left' ? margin : W - margin - copy.w;
    const c1 = c0 + copy.w;
    return x1 > c0 - gap && x0 < c1 + gap ? copyBottom : top + gap;
  };
  const fitHeight = (s, cx) => {
    let out = Infinity;
    for (const p of props) out = Math.min(out, (yH - limitFor(p, s, cx)) / (p.h + (p.lift || 0)));
    return out;
  };

  const sFitW = b.w > 0 ? (W - margin * 2) / b.w : Infinity;
  const tallest = b.top || 1;
  const sReadable = Math.min(sBase, (0.3 * H) / tallest);

  let mode = 'wide';
  let s = sBase;
  if (sFitW < sBase) {
    // fitAll: the scene wants everyone in the picture, however small (the curtain call)
    mode = sFitW >= sReadable || input.fitAll ? 'fit' : 'pan';
    s = mode === 'fit' ? sFitW : Math.max(sReadable, sFitW);
  }

  // some scenes keep their props small on purpose (a chapter card on a phone)
  if (input.maxProp) s = Math.min(s, (input.maxProp * H) / tallest);
  const sMax = s;
  let cx = centreFor(b, half(s), SET_W / 2);
  for (let i = 0; i < 6; i++) {
    const sv = fitHeight(s, cx);
    if (sv >= s - 1e-4) break;
    s = Math.max(sv, 0.05);
    cx = centreFor(b, half(s), SET_W / 2);
  }
  // A prop that touches the copy by a few pixels drops the scale to what fits under the copy.
  // Often a little less zoom and a camera moved sideways clear the copy instead: try the larger
  // scales first, each with the centres that keep the whole room in view, nearest the middle first.
  if (mode !== 'pan' && copy && copySide !== 'top' && s < sMax - 0.02) {
    search: for (let k = 0; k < 24; k++) {
      const sTry = sMax - ((sMax - s) * k) / 24;
      const h = half(sTry);
      if (b.w > h * 2) continue;
      const lo = b.maxX - h, hi = b.minX + h;
      const want = clamp(SET_W / 2, lo, hi);
      const cands = [];
      for (let j = 0; j <= 16; j++) cands.push(lo + ((hi - lo) * j) / 16);
      cands.sort((u, v) => Math.abs(u - want) - Math.abs(v - want));
      for (const c of cands) {
        if (fitHeight(sTry, c) >= sTry - 1e-4) { s = sTry; cx = c; break search; }
      }
    }
  }
  if (mode === 'pan' && b.w * s <= W - margin * 2 + 0.5) mode = 'fit';

  // When the camera pans, a prop that the edge of the screen cuts in half looks
  // like a mistake. Among the views whose edges fall into a gap between props,
  // take the one with the fewest cut props that is closest to the wanted centre
  // and still shows everything in `keep`.
  const tidy = (centre, keep) => {
    const h = half(s) + margin / s;
    const cut = (c) => props.filter((p) => {
      const l = p.x - p.w / 2, r = p.x + p.w / 2;
      return (l < c + h && r > c + h) || (l < c - h && r > c - h);
    }).length;
    // the view may show some empty wall beyond the outermost prop, but not mostly wall
    const slack = h * 0.7;
    const allowed = (c) => c >= b.minX + half(s) - slack && c <= b.maxX - half(s) + slack &&
      !keep.some((k) => k.x - k.w / 2 < c - h + 4 || k.x + k.w / 2 > c + h - 4);
    let best = centre, bestCut = cut(centre);
    if (!bestCut) return centre;
    for (const p of props) {
      const l = p.x - p.w / 2, r = p.x + p.w / 2;
      for (const c of [r + 8 - h, l - 8 - h, l - 8 + h, r + 8 + h]) {
        if (!allowed(c)) continue;
        const n = cut(c);
        if (n < bestCut || (n === bestCut && Math.abs(c - centre) < Math.abs(best - centre) - 0.5)) { best = c; bestCut = n; }
      }
    }
    return best;
  };

  const perBeat = beats.map((beat) => {
    if (mode !== 'pan') return { cx, s };
    // a focus is a prop id, or a box { x, w, h } when the prop has moved
    const focus = (beat.focus || []).map((f) => (typeof f === 'string' ? props.find((p) => p.id === f) : f)).filter(Boolean);
    if (!focus.length) return null;
    const fb = bounds(focus);
    return { cx: tidy(centreFor(b, half(s), (fb.minX + fb.maxX) / 2), focus), s };
  });
  // a beat without a focus keeps the previous framing; the first one frames the end where
  // reading starts: the left, or the right in a right-to-left film
  const leftmost = props.reduce((m, p) => (p.x - p.w / 2 < m.x - m.w / 2 ? p : m), props[0]);
  const rightmost = props.reduce((m, p) => (p.x + p.w / 2 > m.x + m.w / 2 ? p : m), props[0]);
  const opening = input.rtl ? tidy(centreFor(b, half(s), b.maxX - half(s)), [rightmost]) : tidy(centreFor(b, half(s), b.minX + half(s)), [leftmost]);
  let last = { cx: mode === 'pan' ? opening : cx, s };
  for (let i = 0; i < perBeat.length; i++) {
    if (perBeat[i]) last = perBeat[i]; else perBeat[i] = last;
  }

  return { yH, s, cx: mode === 'pan' ? perBeat[0].cx : cx, mode, copySide, narrow, perBeat };
}

function project(view, X, Y) {
  return {
    x: view.W / 2 + (X - view.cx) * view.s,
    y: view.ay + (Y - (view.cy || 0)) * view.s,
  };
}

// ---- text.js
// Text that types itself: every character is in the layout from the start
// (invisible), so nothing reflows while the line appears.


// "*word*" marks emphasis, as in Markdown: the stars hug the words. A star
// with a space next to it stays a star.
function parseInline(str) {
  const s = String(str);
  const out = [];
  const re = /\*(\S(?:[^*\n]*?\S)?)\*/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), em: false });
    out.push({ text: m[1], em: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last), em: false });
  return out;
}

function plainText(str) {
  return parseInline(str).map((p) => p.text).join('');
}

function make(tag, cls, parent, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  if (parent) parent.appendChild(node);
  return node;
}

// Splits a text into rows of words. A word is what stands between spaces. It
// can have several runs when emphasis starts or ends inside it ("*so*." is one
// word: the full stop must never wrap to the next line on its own).
function wordsOf(str) {
  const rows = [[]];
  let word = null;
  for (const part of parseInline(str)) {
    for (const piece of part.text.split(/(\n| +)/)) {
      if (piece === '') continue;
      if (piece === '\n') { word = null; rows.push([]); continue; }
      if (/^ +$/.test(piece)) { word = null; continue; }
      if (!word) { word = []; rows[rows.length - 1].push(word); }
      word.push({ text: piece, em: part.em });
    }
  }
  return rows;
}

// Fills `node` with word and character spans. Returns the character list: one
// entry per character, spaces included (a space is a span too, so marks such as
// strike and highlight can cover it).
function splitInto(node, str, charClass) {
  const chars = [];
  wordsOf(str).forEach((row, r) => {
    if (r > 0) make('br', '', node);
    row.forEach((word, i) => {
      if (i > 0) chars.push(make('span', 'sf-sp', node, ' '));
      const w = make('span', 'sf-w', node);
      for (const run of word) {
        const host = run.em ? make('em', 'sf-em', w) : w;
        for (const ch of Array.from(run.text)) chars.push(make('span', charClass || 'sf-c', host, ch));
      }
    });
  });
  return chars;
}

const LTR_CHAR = /[A-Za-z0-9\u00C0-\u024F]/;

class TypedLine {
  constructor(parent, str, cls) {
    this.node = make('p', 'sf-line' + (cls ? ' ' + cls : ''), parent);
    this.chars = splitInto(this.node, str);
    this.count = this.chars.length;
    this.shown = 0;
    this.marked = 0;
    this.pos = null;
  }

  // marks the first n characters (struck through or highlighted, by CSS)
  mark(n) {
    const to = clamp(Math.round(n), 0, this.count);
    if (to === this.marked) return;
    const lo = Math.min(to, this.marked), hi = Math.max(to, this.marked), on = to > this.marked;
    for (let i = lo; i < hi; i++) this.chars[i].classList.toggle('is-mark', on);
    this.marked = to;
  }

  reveal(n) {
    const to = clamp(Math.round(n), 0, this.count);
    if (to === this.shown) return;
    const lo = Math.min(to, this.shown), hi = Math.max(to, this.shown), on = to > this.shown;
    for (let i = lo; i < hi; i++) {
      const c = this.chars[i];
      if (c) c.classList.toggle('is-on', on);
    }
    this.shown = to;
    this.node.dataset.on = to > 0 ? '1' : '0';
  }

  // caret positions relative to (ox, oy): pos[i] is where the caret sits after i characters.
  // In a right-to-left line a character ends on its left side, except a Latin letter or a
  // digit inside it, which still runs left to right.
  measure(ox, oy) {
    const pos = new Array(this.count);
    let last = null;
    this.start = null;
    this.rtl = getComputedStyle(this.node).direction === 'rtl';
    for (let i = 0; i < this.count; i++) {
      const c = this.chars[i];
      const r = c.getBoundingClientRect();
      // a space that the line break swallowed has no box: the caret stays put
      if (r.width > 0 || !last) {
        const y = r.top + r.height / 2 - oy;
        const back = this.rtl && !LTR_CHAR.test(c.textContent);
        if (!this.start) this.start = { x: (back ? r.right : r.left) - ox, y, h: r.height };
        last = { x: (back ? r.left : r.right) - ox, y, h: r.height };
      }
      pos[i] = last;
    }
    const box = this.node.getBoundingClientRect();
    this.box = { x: box.left - ox, y: box.top - oy, w: box.width, h: box.height };
    if (!this.start) this.start = { x: this.box.x, y: this.box.y + this.box.h / 2, h: this.box.h };
    for (let i = 0; i < this.count; i++) if (!pos[i]) pos[i] = this.start;
    this.em = this.start.h;
    this.pos = pos;
    return this;
  }

  caret(n) {
    if (!this.pos || !this.pos.length) return this.start || { x: 0, y: 0 };
    if (n <= 0) return this.start;
    const i = clamp(Math.ceil(n) - 1, 0, this.pos.length - 1);
    return this.pos[i];
  }
}

// Sets the largest font size between min and max that keeps `node` inside
// maxW x maxH. Returns the size in px.
function fitText(node, maxW, maxH, min, max) {
  let lo = min, hi = max;
  node.style.maxWidth = Math.floor(maxW) + 'px';
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    node.style.fontSize = mid + 'px';
    // big words carry a little side padding for italic overhang: allow for it
    if (node.scrollWidth <= maxW + mid * 0.1 + 1 && node.offsetHeight <= maxH + 0.5) lo = mid; else hi = mid;
  }
  node.style.fontSize = Math.floor(lo) + 'px';
  return Math.floor(lo);
}

// ---- stage.js
// What every scene is made of: a room, a set with props standing on the floor,
// a block of copy that types itself, the camera, and the path of the token.




// seconds of film time; scroll distance follows from film.pxPerSec
const TIME = { xin: 1.1, cps: 30, hold: 0.55, fly: 0.28, lead: 0.15 };

class SceneCtx {
  constructor(film, data, index) {
    this.film = film;
    this.d = data;
    this.index = index;
    this.vp = film.vp;
    this.tl = new Timeline();
    this.xin = index === 0 ? 0 : TIME.xin;
    this.stops = [];
    this.segs = [];
    this.props = {};
    this.propList = [];
    this.caps = [];
    this.images = [];
    this.loops = [];
    this.videos = [];
    this.dur = 0;

    const look = film.data.look;
    const room = data.room || {};
    this.wall = room.wall || look.paper;
    this.floor = room.floor || null;
    // the colours of text, bar and token on this wall; a `wall` action changes them with it
    this.tone = this.toneFor(this.wall);
    this.wallChanges = [];

    this.root = make('section', `sf-scene sf-scene--${data.type}`, film.stage);
    this.root.style.zIndex = String(index + 1);
    this.root.style.background = this.wall;
    this.root.style.setProperty('--sf-wall', this.wall);
    this.paintTone();
    if (this.floor) this.root.style.setProperty('--sf-floorfg', pickText(this.floor, look.ink, look.paper));
    this.rootActor = this.tl.actor(this.root);
    // a right-to-left film starts its lines, and so its token, on the right
    this.rtl = film.data.meta.dir === 'rtl';
    this.home = { x: this.sx(this.vp.pad + 8), y: this.vp.top + 14 };
    this.anchor = this.home;
  }

  // an x measured from the side where lines start: the left, or the right in a right-to-left film
  sx(x) {
    return this.rtl ? this.vp.W - x : x;
  }

  // ---------------------------------------------------------------- room + camera

  addSet() {
    this.setEl = make('div', 'sf-set', this.root);
    if (this.floor) {
      this.floorEl = make('i', 'sf-floor', this.setEl);
      this.floorEl.style.background = this.floor;
      make('i', 'sf-floor__shade', this.floorEl);
      make('i', 'sf-wallshade', this.setEl);
    }
    this.camT = { cx: new Track(SET_W / 2), cy: new Track(0), s: new Track(1), ay: new Track(0) };
    this.view = { W: this.vp.W, cx: SET_W / 2, cy: 0, s: 1, ay: 0 };
    this.tl.call((t) => this.applyCamera(t));
    return this.setEl;
  }

  applyCamera(t) {
    const v = this.view, c = this.camT;
    v.cx = c.cx.at(t); v.cy = c.cy.at(t); v.s = c.s.at(t); v.ay = c.ay.at(t);
    const str = `translate3d(${(v.W / 2 - v.cx * v.s).toFixed(2)}px,${(v.ay - v.cy * v.s).toFixed(2)}px,0) scale(${v.s.toFixed(4)})`;
    if (str !== this.lastCam) { this.setEl.style.transform = str; this.lastCam = str; }
    for (const cap of this.caps) {
      const p = cap.prop;
      const o = p.body.val('o', t);
      const edge = this.vp.pad * 0.5 + cap.w / 2;
      let x = v.W / 2 + (p.x + p.outer.val('x', t) - v.cx) * v.s;
      // a caption of a prop that is on screen never hangs over the edge
      if (x > -p.w * v.s && x < v.W + p.w * v.s) x = clamp(x, edge, v.W - edge);
      const y = v.ay + (cap.above ? -(p.h + p.lift) - v.cy : 12 / v.s - v.cy) * v.s;
      const str2 = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,${cap.above ? '-130%' : '0'})`;
      if (str2 !== cap.last) { cap.node.style.transform = str2; cap.last = str2; }
      const shown = o * cap.track.at(t);
      if (shown !== cap.lastO) { cap.node.style.opacity = shown; cap.lastO = shown; }
    }
  }

  camTo(vals, t0, dur, ease) {
    for (const k in vals) this.camT[k].key(t0, dur, vals[k], ease || EASE.io3);
    this.tl.grow(t0 + dur);
  }

  // where the tops of the props are on screen at time t
  propTop(p, t) {
    const v = this.view;
    return {
      x: v.W / 2 + (p.x + p.outer.val('x', t) - v.cx) * v.s,
      y: v.ay + (-(p.h + p.lift) + p.outer.val('y', t) + p.body.val('y', t) - v.cy) * v.s - 20,
    };
  }

  // ---------------------------------------------------------------- props

  addProp(p, present) {
    const def = this.film.data.art[p.art];
    const h = (p.h || def.h) * (SET_H / 100) * (p.scale || 1);
    const w = h * def.ratio;
    const x = p.x * (SET_W / 100);
    const mount = p.mount || def.mount || 'floor';
    const lift = (p.y || 0) * (SET_H / 100);
    const pad = Math.max(w, h) * 0.9;

    const wrap = make('div', 'sf-prop sf-prop--' + mount, this.setEl);
    wrap.style.cssText = `left:${(x - w / 2).toFixed(1)}px;top:${(-(h + lift)).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;z-index:${p.z === undefined ? 10 : 10 + p.z}`;
    let shadowEl = null;
    if (mount !== 'wall' && this.floor && (p.shadow === undefined ? def.shadow !== false : p.shadow)) {
      shadowEl = make('i', 'sf-prop__shadow', wrap);
      const sw = w * (mount === 'air' ? 0.7 : 1.08), sh = Math.max(10, w * 0.13);
      shadowEl.style.cssText = `left:${((w - sw) / 2).toFixed(1)}px;top:${(h + lift - sh / 2).toFixed(1)}px;width:${sw.toFixed(1)}px;height:${sh.toFixed(1)}px`;
    }
    const clip = make('div', 'sf-prop__clip', wrap);
    clip.style.cssText = `left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad + lift}px`;
    const bodyEl = make('div', 'sf-prop__body', clip);
    bodyEl.style.cssText = `left:${pad}px;top:${pad}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
    bodyEl.dataset.p = 'prop';
    bodyEl.dataset.id = p.id;
    const idleKind = p.idle || def.idle || 'none';
    const idle = make('div', 'sf-prop__idle sf-idle--' + idleKind + (p.flip ? ' is-flip' : ''), bodyEl);
    idle.style.animationDelay = `${-((this.index * 7 + this.propList.length * 13) % 50) / 10}s`;

    const prop = {
      id: p.id, def, x, w, h, lift, mount, wrap, clip, idle, bodyEl,
      outer: this.tl.actor(wrap),
      body: this.tl.actor(bodyEl, { o: present ? 1 : 0 }),
      shadow: shadowEl ? this.tl.actor(shadowEl, { o: present ? 1 : 0 }) : null,
      arts: {}, entered: !!present, joints: null, pose: null, focusable: true,
    };
    prop.clipTrack = prop.body.on('clip', 0, (v) => { clip.style.overflow = v ? 'hidden' : 'visible'; });
    prop.current = this.showArt(prop, p.art, true);
    const glow = p.glow || def.glow;
    if (glow) idle.style.filter = `drop-shadow(0 0 ${Math.round(h * 0.035)}px ${glow}) drop-shadow(0 0 ${Math.round(h * 0.09)}px ${glow})`;
    if (p.caption) {
      const node = make('p', 'sf-cap', this.root, p.caption);
      node.dataset.p = 'cap';
      const track = new Track(present ? 1 : 0);
      // measured now, while the scene is laid out; later it may be hidden
      prop.cap = { prop, node, track, above: mount !== 'floor' && lift > 0, w: node.offsetWidth };
      this.caps.push(prop.cap);
    }
    this.props[p.id] = prop;
    this.propList.push(prop);
    return prop;
  }

  // puts an art into the prop (stacked with what is there) and returns its node
  showArt(prop, artId, visible) {
    if (prop.arts[artId]) return prop.arts[artId];
    const def = this.film.data.art[artId];
    const holder = make('div', 'sf-art', prop.idle);
    if (!visible) holder.style.opacity = 0;
    if (def.kind === 'svg') {
      holder.innerHTML = def.svg;
      if (def.rig && !prop.joints) this.bindRig(prop, holder, def.rig);
    } else if (def.kind === 'video') {
      // the poster stays underneath: the video shows only once it really plays
      const img = make('img', 'sf-art__img', holder);
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      this.images.push({ img, src: def.src });
      const s = def.screen || { x: 0, y: 0, w: 100, h: 100, r: 0 };
      const video = make('video', 'sf-art__video', holder);
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.disablePictureInPicture = true;
      video.setAttribute('aria-hidden', 'true');
      Object.assign(video.style, { left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`, borderRadius: `${s.r}% / ${(s.r * (s.w / s.h) * def.ratio).toFixed(3)}%` });
      video.addEventListener('playing', () => video.classList.add('is-playing'));
      this.videos.push({ video, clips: def.video });
    } else {
      const srcs = def.frames || [def.src];
      holder.frames = srcs.map((src, i) => {
        const img = make('img', 'sf-art__img', holder);
        img.alt = '';
        img.decoding = 'async';
        img.draggable = false;
        if (i > 0) img.style.opacity = 0;
        this.images.push({ img, src });
        return img;
      });
      if (def.loop && srcs.length > 1) { holder.loop = def.loop; holder.k = 0; this.loops.push(holder); }
    }
    prop.arts[artId] = holder;
    return holder;
  }

  // a video gets its files when its scene comes near, and plays only while the scene is on screen
  prepareVideos() {
    for (const v of this.videos) {
      if (v.ready) continue;
      v.ready = true;
      for (const clip of v.clips) {
        const source = make('source', '', v.video);
        source.src = clip;
        source.type = /\.webm$/i.test(clip) ? 'video/webm' : 'video/mp4';
      }
      v.video.preload = 'auto';
    }
  }

  playVideos(on) {
    for (const v of this.videos) {
      if (!on) { v.video.pause(); continue; }
      this.prepareVideos();
      const started = v.video.play();
      if (started) started.catch(() => {});
    }
  }

  // frames with a `loop` play by themselves: one picture every 1 / loop seconds
  tick(phase) {
    for (const holder of this.loops) {
      const n = holder.frames.length;
      const k = ((Math.floor(phase * holder.loop) % n) + n) % n;
      if (k === holder.k) continue;
      holder.frames[holder.k].style.opacity = 0;
      holder.frames[k].style.opacity = 1;
      holder.k = k;
    }
  }

  bindRig(prop, holder, rig) {
    prop.joints = {};
    prop.pose = Object.assign({}, rig.poses[rig.pose] || {});
    holder.querySelectorAll('[data-j]').forEach((g) => {
      const name = g.getAttribute('data-j');
      const initial = prop.pose[name] || 0;
      g.setAttribute('transform', `rotate(${initial})`);
      prop.joints[name] = prop.body.on('j:' + name, initial, (v) => g.setAttribute('transform', `rotate(${v.toFixed(2)})`));
    });
    prop.rig = rig;
  }

  list(target) {
    if (target === 'all') return this.propList;
    const ids = Array.isArray(target) ? target : [target];
    return ids.map((id) => this.props[id]).filter(Boolean);
  }

  // ---------------------------------------------------------------- actions
  // every action returns the time it ends

  enter(p, t0, from) {
    const tl = this.tl;
    const kind = from || (p.mount === 'floor' ? 'below' : 'pop');
    const far = (this.vp.W / this.view.s) * 0.75 + p.w;
    tl.set(p.body, { o: 1 }, t0);
    let dur = 0.62;
    if (kind === 'below') {
      p.clipTrack.initial = p.entered ? p.clipTrack.initial : 1;
      p.clipTrack.key(t0, 0, 1, EASE.step);
      tl.fromTo(p.body, { y: p.h + p.lift + 4 }, { y: 0 }, t0, dur, EASE.back);
      p.clipTrack.key(t0 + dur, 0, 0, EASE.step);
    } else if (kind === 'left' || kind === 'right') {
      dur = 0.8;
      tl.fromTo(p.outer, { x: kind === 'left' ? -far : far }, { x: 0 }, t0, dur, EASE.out4);
      tl.fromTo(p.body, { r: kind === 'left' ? -4 : 4 }, { r: 0 }, t0, dur, EASE.back);
    } else if (kind === 'above') {
      dur = 0.7;
      tl.fromTo(p.body, { y: -(this.vp.H / this.view.s) - p.h }, { y: 0 }, t0, dur, EASE.backSoft);
    } else if (kind === 'fade') {
      dur = 0.5;
      tl.fromTo(p.body, { o: 0 }, { o: 1 }, t0, dur, EASE.out2);
    } else {
      dur = 0.5;
      tl.fromTo(p.body, { s: 0.01 }, { s: 1 }, t0, dur, EASE.back);
    }
    if (p.shadow) tl.fromTo(p.shadow, { o: 0, sx: 0.4 }, { o: 1, sx: 1 }, t0 + dur * 0.35, dur * 0.65, EASE.out2);
    if (p.cap) p.cap.track.key(t0 + dur * 0.6, 0.3, 1, EASE.out2);
    p.entered = true;
    p.readyAt = t0 + dur;
    return t0 + dur;
  }

  exit(p, t0, to) {
    const tl = this.tl;
    const kind = to || (p.mount === 'floor' ? 'below' : 'pop');
    const far = (this.vp.W / this.view.s) * 0.75 + p.w;
    let dur = 0.45;
    if (kind === 'below') {
      p.clipTrack.key(t0, 0, 1, EASE.step);
      tl.to(p.body, { y: p.h + p.lift + 4 }, t0, dur, EASE.in3);
    } else if (kind === 'left' || kind === 'right') {
      dur = 0.6;
      tl.to(p.outer, { x: kind === 'left' ? -far : far }, t0, dur, EASE.in3);
    } else if (kind === 'above') {
      dur = 0.55;
      tl.to(p.body, { y: -(this.vp.H / this.view.s) - p.h }, t0, dur, EASE.in3);
    } else if (kind === 'fade') {
      tl.to(p.body, { o: 0 }, t0, dur, EASE.in2);
    } else {
      tl.to(p.body, { s: 0.01 }, t0, dur, EASE.backIn);
    }
    if (p.shadow) tl.to(p.shadow, { o: 0 }, t0, dur * 0.6, EASE.in2);
    if (p.cap) p.cap.track.key(t0, 0.2, 0, EASE.in2);
    tl.set(p.body, { o: 0 }, t0 + dur);
    return t0 + dur;
  }

  act(verb, p, o, t0) {
    const tl = this.tl;
    switch (verb) {
      case 'enter': return this.enter(p, t0, o.from);
      case 'exit': return this.exit(p, t0, o.to);
      case 'hop': {
        const n = o.times || 1, d = 0.46;
        for (let i = 0; i < n; i++) {
          tl.to(p.body, { y: -p.h * (o.height || 0.16) }, t0 + i * d, d, EASE.arc);
          tl.to(p.body, { sy: 0.94 }, t0 + i * d, 0.1, EASE.arc);
          if (p.shadow) tl.to(p.shadow, { sx: 0.7 }, t0 + i * d, d, EASE.arc);
        }
        return t0 + n * d;
      }
      case 'shake':
        tl.to(p.body, { x: p.w * 0.07 }, t0, 0.6, EASE.wobble);
        return t0 + 0.6;
      case 'nod':
        tl.to(p.body, { r: o.deg || 7 }, t0, 0.5, EASE.arc);
        return t0 + 0.5;
      case 'tilt':
        tl.to(p.body, { r: o.deg === undefined ? -8 : o.deg }, t0, 0.45, EASE.back);
        return t0 + 0.45;
      case 'spin':
        tl.to(p.body, { sx: -1 }, t0, 0.3, EASE.io2);
        tl.to(p.body, { sx: 1 }, t0 + 0.3, 0.3, EASE.io2);
        return t0 + 0.6;
      case 'grow':
        tl.to(p.body, { s: o.to || 1.3 }, t0, 0.55, EASE.back);
        return t0 + 0.55;
      case 'shrink':
        tl.to(p.body, { s: o.to || 0.6 }, t0, 0.5, EASE.io3);
        return t0 + 0.5;
      case 'move': {
        const dx = o.x * (SET_W / 100) - p.x;
        const dur = clamp(Math.abs(dx - p.outer.track('x').at(t0)) / 520, 0.6, 1.6);
        tl.to(p.outer, { x: dx }, t0, dur, EASE.io2);
        const steps = Math.max(2, Math.round(dur / 0.22));
        for (let i = 0; i < steps; i++) tl.to(p.body, { y: -p.h * 0.025 }, t0 + (i * dur) / steps, dur / steps, EASE.arc);
        return t0 + dur;
      }
      case 'lift':
        tl.to(p.outer, { y: -(o.y || 10) * (SET_H / 100) }, t0, 0.7, EASE.io3);
        if (p.shadow) tl.to(p.shadow, { o: 0.45, sx: 0.7 }, t0, 0.7, EASE.io3);
        return t0 + 0.7;
      case 'drop':
        tl.to(p.outer, { y: 0 }, t0, 0.45, EASE.in3);
        tl.to(p.body, { sy: 0.9 }, t0 + 0.45, 0.22, EASE.arc);
        if (p.shadow) tl.to(p.shadow, { o: 1, sx: 1 }, t0, 0.45, EASE.in3);
        return t0 + 0.67;
      case 'fall':
        tl.to(p.body, { r: o.deg || 88 }, t0, 0.5, EASE.in3);
        tl.to(p.body, { y: -p.h * 0.03 }, t0 + 0.5, 0.2, EASE.arc);
        return t0 + 0.7;
      case 'stand':
        tl.to(p.body, { r: 0, s: 1 }, t0, 0.5, EASE.back);
        return t0 + 0.5;
      case 'dim':
        tl.to(p.body, { o: o.to === undefined ? 0.35 : o.to }, t0, 0.4, EASE.io2);
        return t0 + 0.4;
      case 'glow': {
        // lights the prop up in a colour (neon, lamps, screens); "to": 0 switches it off
        const c = o.color || this.film.data.look.accent;
        const idle = p.idle;
        const glows = p.glows || (p.glows = []);
        const tr = p.body.on('glow', 0, (v, actor, t) => {
          let col = glows[0].c;
          for (const g of glows) if (t >= g.t) col = g.c;
          idle.style.filter = v > 0.01 ? `drop-shadow(0 0 ${(p.h * 0.03 * v).toFixed(1)}px ${col}) drop-shadow(0 0 ${(p.h * 0.085 * v).toFixed(1)}px ${col})` : '';
        });
        const to = o.to === undefined ? 1 : o.to;
        if (glows.length && tr.at(t0) > 0.5 && to > 0.5 && c !== glows[glows.length - 1].c) {
          // already lit: dip, change the colour in the dark half, come back
          tr.key(t0, 0.22, 0.3, EASE.io2);
          glows.push({ t: t0 + 0.22, c });
          tr.key(t0 + 0.22, 0.4, to, EASE.out2);
          tl.grow(t0 + 0.62);
          return t0 + 0.62;
        }
        glows.push({ t: t0, c });
        tr.key(t0, 0.5, to, EASE.out2);
        tl.grow(t0 + 0.5);
        return t0 + 0.5;
      }
      case 'swap': {
        const next = this.showArt(p, o.art, false);
        const prev = p.current;
        p.swaps = (p.swaps || 0) + 1;
        const sw = p.body.on('art:' + p.swaps, 0, (v) => {
          next.style.opacity = v;
          if (prev) prev.style.opacity = 1 - v;
        });
        tl.to(p.body, { sx: 0.02 }, t0, 0.22, EASE.in2);
        sw.key(t0 + 0.22, 0, 1, EASE.step);
        tl.to(p.body, { sx: 1 }, t0 + 0.22, 0.3, EASE.back);
        tl.grow(t0 + 0.52);
        p.current = next;
        return t0 + 0.52;
      }
      case 'pose': {
        if (!p.joints || !p.rig.poses[o.to]) return t0;
        const target = p.rig.poses[o.to];
        for (const name in p.joints) p.joints[name].key(t0, 0.45, target[name] || 0, EASE.back);
        tl.to(p.body, { y: -p.h * 0.02 }, t0, 0.45, EASE.arc);
        tl.grow(t0 + 0.45);
        return t0 + 0.45;
      }
      case 'frame': {
        const holder = p.current;
        if (!holder || !holder.frames || holder.loop) return t0;
        const n = holder.frames.length;
        const tr = p.body.on('frame', 0, (v) => {
          const k = clamp(Math.round(v), 0, n - 1);
          holder.frames.forEach((img, i) => { img.style.opacity = i === k ? 1 : 0; });
        });
        const to = o.to === undefined ? n - 1 : o.to;
        const dur = o.dur || Math.max(0.3, Math.abs(to - tr.at(t0)) * 0.09);
        tr.key(t0, dur, to, EASE.linear);
        tl.grow(t0 + dur);
        return t0 + dur;
      }
      default:
        return t0;
    }
  }

  toneFor(wall) {
    const look = this.film.data.look;
    const fg = pickText(wall, look.ink, look.paper);
    // a pale accent (lime, lemon) cannot be seen on a light wall: there the token and the marks take the text colour
    return { fg, bg: fg === look.ink ? look.paper : look.ink, mark: contrast(wall, look.accent) >= 1.5 ? look.accent : fg };
  }

  paintTone() {
    const tone = this.tone;
    this.root.style.color = tone.fg;
    this.root.style.setProperty('--sf-fg', tone.fg);
    this.root.style.setProperty('--sf-bg', tone.bg);
    this.root.style.setProperty('--sf-mark', tone.mark);
    if (this.film.head === this) this.film.tint(this);
  }

  // camera and room actions that are not about one prop
  stageAct(verb, o, t0) {
    if (verb === 'zoom') {
      const p = this.props[o.zoom];
      if (!p) return t0;
      // as tall as `fill` asks for, but never wider than the screen
      const s = clamp(Math.min((this.vp.H * (o.fill || 0.6)) / p.h, (this.vp.W * 0.86) / p.w), this.plan.s, this.plan.s * 4);
      this.camTo({ cx: p.x, cy: -(p.lift + p.h / 2), s, ay: this.vp.H * 0.55 }, t0, 1.0, EASE.io3);
      return t0 + 1.0;
    }
    if (verb === 'unzoom') {
      const b = this.plan.perBeat[this.beatIndex] || this.plan;
      this.camTo({ cx: b.cx, cy: 0, s: this.plan.s, ay: this.plan.yH }, t0, 0.9, EASE.io3);
      return t0 + 0.9;
    }
    if (verb === 'wall' || verb === 'floor') {
      const from = verb === 'wall' ? this.wall : this.floor;
      const to = o[verb];
      const node = verb === 'wall' ? this.root : this.floorEl;
      if (!node) return t0;
      const tr = this.rootActor.on('mix:' + verb + ':' + t0.toFixed(3), 0, (v, actor, t) => {
        node.style.background = mixHex(from, to, v);
        if (verb !== 'wall') return;
        // text, bar and token change sides with the wall, halfway through
        let tone = this.tone0;
        for (const ch of this.wallChanges) if (ch.track.at(t) >= 0.5) tone = ch.tone;
        if (tone !== this.tone) { this.tone = tone; this.paintTone(); }
      });
      tr.key(t0, 0.6, 1, EASE.io2);
      if (verb === 'wall') {
        if (!this.tone0) this.tone0 = this.tone;
        this.wallChanges.push({ track: tr, tone: this.toneFor(to) });
        this.wall = to;
      } else this.floor = to;
      this.tl.grow(t0 + 0.6);
      return t0 + 0.6;
    }
    return t0;
  }

  // runs one beat's list of actions; returns the time the last one ends
  runActions(list, t0, typeEnd) {
    let end = t0;
    let focus = null;
    (list || []).forEach((a) => {
      const verb = Object.keys(a).find((k) => ACTIONS.has(k));
      if (!verb) return;
      let at = a.after === 'line' ? typeEnd : t0;
      at += a.delay || 0;
      if (STAGE_ACTIONS.has(verb)) {
        end = Math.max(end, this.stageAct(verb, a, at));
        if (verb === 'zoom' && !focus) focus = this.props[a.zoom];
        return;
      }
      const targets = this.list(a[verb]);
      targets.forEach((p, i) => {
        if (!p.entered && verb !== 'enter') this.enter(p, at, undefined);
        // nothing acts on a prop that is still arriving: a hop that starts
        // mid-entrance would land where the entrance began
        const start = at + i * (a.stagger === undefined ? 0.09 : a.stagger);
        end = Math.max(end, this.act(verb, p, a, verb === 'enter' ? start : Math.max(start, p.readyAt || 0)));
      });
      // the token points at what the line is about, not at something on its way out
      if (!focus && targets.length && verb !== 'exit') focus = targets[targets.length > 2 ? Math.floor(targets.length / 2) : 0];
    });
    return { end, focus };
  }

  // ---------------------------------------------------------------- copy

  addCopy(cls) {
    this.copy = make('div', 'sf-copy' + (cls ? ' ' + cls : ''), this.root);
    return this.copy;
  }

  // Groups lines into blocks that fit the allowed height. Lines must already be
  // children of `host`. Returns the blocks and the tallest block's height.
  blockLines(host, lines, clears, maxH) {
    const blocks = [];
    const firstLine = lines.find(Boolean);
    const gap = firstLine ? parseFloat(getComputedStyle(firstLine.node).fontSize) * 0.34 : 0;
    const heights = lines.map((line) => (line ? line.node.offsetHeight : 0));
    let current = null;
    lines.forEach((line, i) => {
      if (!line) return;
      const add = (current && current.lines.length ? gap : 0) + heights[i];
      if (!current || clears[i] || current.lines.length >= 3 || current.h + add > maxH) {
        current = { node: make('div', 'sf-block', host), lines: [], h: 0 };
        blocks.push(current);
      }
      current.h += (current.lines.length ? gap : 0) + heights[i];
      current.lines.push(line);
      current.node.appendChild(line.node);
      line.block = current;
    });
    const tallest = blocks.reduce((m, b) => Math.max(m, b.node.offsetHeight), 0);
    return { blocks, tallest };
  }

  // schedules the typing of a line; returns its end time
  type(line, t0, cps) {
    const dur = Math.max(0.4, line.count / (cps || TIME.cps));
    if (!line.actor) {
      line.actor = this.tl.actor(line.node);
      line.track = line.actor.on('n', 0, (v) => line.reveal(v));
    }
    line.track.key(t0, dur, line.count, EASE.linear, 0);
    this.readChars = (this.readChars || 0) + line.count;
    this.tl.grow(t0 + dur);
    return t0 + dur;
  }

  // ---------------------------------------------------------------- token path

  resolve(a, t) {
    if (!a) return this.home;
    if (a.prop) return this.propTop(a.prop, t);
    if (a.line) {
      const c = a.line.caret(a.n === undefined ? (a.track || a.line.track).at(t) : a.n);
      return { x: c.x + a.line.em * (a.line.rtl ? -0.32 : 0.32), y: c.y + a.line.em * 0.02 };
    }
    return a;
  }

  tokFly(to, t0, dur) {
    this.segs.push({ t0, t1: t0 + dur, a: this.anchor, b: to });
    this.anchor = to;
    this.tl.grow(t0 + dur);
    return t0 + dur;
  }

  tokFollow(line, t0, t1) {
    const a = { line };
    this.segs.push({ t0, t1, a, b: a });
    this.anchor = { line, n: line.count };
  }

  tokenAt(t) {
    const segs = this.segs;
    if (!segs.length) return this.resolve(this.anchor, t);
    let seg = segs[0];
    for (let i = 0; i < segs.length; i++) { if (segs[i].t0 <= t) seg = segs[i]; else break; }
    if (t <= seg.t0) return this.resolve(seg.a, t);
    if (t >= seg.t1 || seg.a === seg.b) return this.resolve(seg.b, t);
    const p = EASE.io2((t - seg.t0) / (seg.t1 - seg.t0));
    const a = this.resolve(seg.a, t), b = this.resolve(seg.b, t);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const hop = seg.straight ? 0 : Math.sin(p * Math.PI) * Math.min(90, 18 + dist * 0.16);
    return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) - hop };
  }

  // ---------------------------------------------------------------- finishing

  // a place where watch mode waits and the keys land; `read` is the wait in seconds
  stop(t) {
    this.stops.push({ t, read: clamp(0.45 + (this.readChars || 0) * 0.03, 0.6, 4) });
    this.readChars = 0;
  }

  finish(t) {
    // a short rest after the last stop, so no stop sits on a scene boundary
    this.dur = Math.max(t, this.tl.duration) + 0.12;
    if (this.camT) for (const k in this.camT) this.camT[k].finalize();
    for (const cap of this.caps) cap.track.finalize();
    this.tl.finalize();
  }

  planFor(beats, copyBox, copySide, horizon, extra) {
    const vp = this.vp;
    this.plan = planView({
      W: vp.W, H: vp.H, top: vp.top, margin: vp.pad, horizon,
      props: this.propList.filter((p) => p.focusable).map((p) => ({ id: p.id, x: p.x, w: p.w, h: p.h * (1 + (p.def.reach || 0)), lift: p.lift })),
      copy: copyBox, copySide, beats, maxProp: this.maxProp, fitAll: this.fitAll, extra, rtl: this.rtl,
    });
    const first = this.plan.perBeat[0] || this.plan;
    this.camT.cx.initial = first.cx;
    this.camT.s.initial = this.plan.s;
    this.camT.ay.initial = this.plan.yH;
    this.view.s = this.plan.s;
    this.view.cx = first.cx;
    this.view.ay = this.plan.yH;
    return this.plan;
  }
}

const STAGE_ACTIONS = new Set(['zoom', 'unzoom', 'wall', 'floor']);
const ACTIONS = new Set(['enter', 'exit', 'hop', 'shake', 'nod', 'tilt', 'spin', 'grow', 'shrink', 'move', 'lift', 'drop', 'fall', 'stand', 'dim', 'glow', 'swap', 'pose', 'frame', 'zoom', 'unzoom', 'wall', 'floor']);

// How the next scene arrives over the previous one. Keys go on the incoming
// scene's first `xin` seconds and on the outgoing scene after its own end.
function applyTransition(prev, cur, kind, vp) {
  const d = cur.xin;
  if (!prev || !d) return;
  const out = prev.dur;
  if (kind === 'rise') {
    cur.tl.fromTo(cur.rootActor, { y: vp.H }, { y: 0 }, 0, d, EASE.io3);
    prev.tl.to(prev.rootActor, { y: -vp.H * 0.22 }, out, d, EASE.io3);
  } else if (kind === 'slide') {
    cur.tl.fromTo(cur.rootActor, { x: vp.W }, { x: 0 }, 0, d, EASE.io3);
    prev.tl.to(prev.rootActor, { x: -vp.W * 0.25 }, out, d, EASE.io3);
  } else if (kind === 'wipe') {
    const tr = cur.rootActor.on('wipe', 0, (v) => {
      cur.root.style.clipPath = v >= 1 ? 'none' : `inset(0 ${((1 - v) * 100).toFixed(2)}% 0 0)`;
    });
    tr.key(0, d, 1, EASE.io3, 0);
    prev.tl.to(prev.rootActor, { x: vp.W * 0.06 }, out, d, EASE.io3);
  } else if (kind === 'iris') {
    const max = Math.hypot(vp.W, vp.H);
    const tr = cur.rootActor.on('iris', 0, (v) => {
      const c = cur.irisAt || { x: vp.W / 2, y: vp.H / 2 };
      cur.root.style.clipPath = v >= 1 ? 'none' : `circle(${(v * max).toFixed(1)}px at ${c.x.toFixed(1)}px ${c.y.toFixed(1)}px)`;
    });
    tr.key(0, d, 1, EASE.in2, 0);
  }
  cur.tl.grow(d);
  prev.tl.grow(out + d);
}

// ---- scenes.js
// The scene kinds. Each builder fills a SceneCtx: it creates the nodes, lays
// them out for the current viewport and writes the scene's timeline.





// ---- shared pieces

// big text that arrives word by word; returns the inner spans in order
function bigWords(node, str) {
  const inners = [];
  wordsOf(str).forEach((row, r) => {
    if (r) make('br', '', node);
    row.forEach((word) => {
      const inner = make('span', 'sf-bw__in', make('span', 'sf-bw', node));
      for (const run of word) {
        if (run.em) make('em', 'sf-em', inner, run.text); else inner.appendChild(document.createTextNode(run.text));
      }
      inners.push(inner);
      node.appendChild(document.createTextNode(' '));
    });
  });
  return inners;
}

// schedules the words; returns the end time
function riseWords(sc, inners, t0, total) {
  const each = 0.5;
  const step = inners.length > 1 ? Math.max(0.05, (total - each) / (inners.length - 1)) : 0;
  inners.forEach((node, i) => {
    const a = sc.tl.actor(node, { o: 0 });
    a.unit = '%';
    sc.tl.fromTo(a, { y: 108, o: 0 }, { y: 0, o: 1 }, t0 + i * step, each, EASE.out4);
  });
  return t0 + (inners.length - 1) * step + each;
}

function endOf(node) {
  const r = node.getBoundingClientRect();
  const rtl = getComputedStyle(node).direction === 'rtl';
  return { x: rtl ? r.left - r.height * 0.14 : r.right + r.height * 0.14, y: r.bottom - r.height * 0.24 };
}

// the props a beat is about: the targets of its first action. Something that leaves is not
// what the beat is about, or the camera would follow it out of the room.
function focusIds(beat) {
  const options = ['after', 'delay', 'stagger', 'from', 'to', 'x', 'y', 'deg', 'art', 'times', 'height', 'fill', 'wall', 'floor', 'dur', 'unzoom', 'color'];
  for (const a of beat.do || []) {
    for (const k in a) {
      if (options.includes(k)) continue;
      if (k === 'exit' || k === 'fall') break;
      if (typeof a[k] === 'string') return [a[k]];
      if (Array.isArray(a[k])) return a[k];
    }
  }
  return [];
}

// ---- tableau: a room, props on the floor, lines that type in, things that happen

function tableau(sc) {
  const d = sc.d, tl = sc.tl, vp = sc.vp;
  sc.addSet();
  (d.props || []).forEach((p) => sc.addProp(p, p.on === 'start'));
  const beats = d.beats || [];
  const copy = sc.addCopy();
  const lines = beats.map((b) => (b.line ? new TypedLine(copy, b.line, b.big ? 'sf-line--big' : '') : null));
  lines.forEach((l) => { if (l) l.node.dataset.p = 'text'; });
  const { tallest } = sc.blockLines(copy, lines, beats.map((b) => !!b.clear), vp.H * (vp.narrow ? 0.25 : 0.4));
  const box = copy.getBoundingClientRect();
  // a prop that walks takes the camera's attention with it: plan with the
  // places the props are in after each beat, not with where they started
  const at = {};
  sc.propList.forEach((p) => { at[p.id] = p.x; });
  const visited = [];
  const focusOf = beats.map((b) => {
    (b.do || []).forEach((a) => {
      if (a.move === undefined || typeof a.x !== 'number') return;
      sc.list(a.move).forEach((p) => {
        at[p.id] = a.x * (SET_W / 100);
        visited.push({ id: `${p.id}@${visited.length}`, x: at[p.id], w: p.w, h: p.h, lift: p.lift });
      });
    });
    return focusIds(b).map((id) => (sc.props[id] ? { id, x: at[id], w: sc.props[id].w, h: sc.props[id].h } : null)).filter(Boolean);
  });
  // a beat that is about nothing new (only a line, or something leaving) keeps the camera where it was
  focusOf.forEach((f, i) => { if (!f.length && i > 0) focusOf[i] = focusOf[i - 1]; });
  const plan = sc.planFor(
    focusOf.map((focus) => ({ focus })),
    lines.some(Boolean) ? { top: vp.top, w: box.width, h: tallest } : null,
    d.copy, d.horizon, visited,
  );
  if (plan.copySide === 'right') copy.classList.add('sf-copy--right');
  lines.forEach((l) => l && l.measure(0, 0));

  let t = sc.xin + TIME.lead;
  const explicit = new Set();
  beats.forEach((b) => (b.do || []).forEach((a) => { if (a.enter) sc.list(a.enter).forEach((p) => explicit.add(p.id)); }));
  sc.propList.filter((p) => !p.entered && !explicit.has(p.id)).forEach((p, i) => sc.enter(p, t + i * 0.09));

  let block = null, lastLine = null;
  beats.forEach((b, k) => {
    sc.beatIndex = k;
    const line = lines[k];
    const b0 = t;
    if (k > 0 && Math.abs(plan.perBeat[k].cx - plan.perBeat[k - 1].cx) > 1) sc.camTo({ cx: plan.perBeat[k].cx }, b0, 0.9);
    let typeStart = b0, typeEnd = b0;
    if (line) {
      if (line.block !== block) {
        if (block) tl.to(block.actor, { o: 0, y: -16 }, b0, 0.3, EASE.in2);
        block = line.block;
        block.actor = block.actor || tl.actor(block.node);
        typeStart = b0 + (lastLine ? 0.18 : 0);
      } else if (lastLine && lastLine.actor) {
        tl.to(lastLine.actor, { o: 0.5 }, b0, 0.3, EASE.io2);
      }
      typeStart = sc.tokFly({ line, n: 0 }, typeStart, TIME.fly);
      typeEnd = sc.type(line, typeStart);
      sc.tokFollow(line, typeStart, typeEnd);
      lastLine = line;
    }
    const res = sc.runActions(b.do, typeStart, typeEnd);
    let end = Math.max(typeEnd, res.end);
    if (res.focus) end = Math.max(end, sc.tokFly({ prop: res.focus }, typeEnd + 0.06, 0.42));
    if (vp.narrow && res.focus && res.focus.cap) for (const c of sc.caps) if (c !== res.focus.cap) c.track.key(b0, 0.25, 0, EASE.in2);
    t = end + TIME.hold;
    sc.stop(t);
  });
  sc.finish(t);
}

// ---- title: the first room, complete at scroll 0; scrolling strikes the set

function title(sc) {
  const d = sc.d, tl = sc.tl, vp = sc.vp, meta = sc.film.data.meta;
  sc.addSet();
  (d.props || []).forEach((p) => sc.addProp(p, true));
  const head = make('div', 'sf-title', sc.root);
  const word = make('h1', 'sf-title__word', head);
  word.dataset.p = 'text';
  make('span', 'sf-title__main', word, meta.title);
  if (meta.suffix) make('span', 'sf-title__suffix', word, meta.suffix);
  const tag = make('div', 'sf-title__tag', head);
  const tags = (meta.tagline || []).map((line) => {
    const tl2 = new TypedLine(tag, line, 'sf-line--mono');
    tl2.node.dataset.p = 'text';
    tl2.reveal(tl2.count);
    return tl2;
  });
  const narrow = vp.narrow;
  fitText(word, narrow ? vp.W - vp.pad * 2 : vp.W * 0.5, vp.H * (narrow ? 0.14 : 0.18), 34, 260);
  const by = meta.byline ? make('p', 'sf-title__by', sc.root, meta.byline) : null;
  const hint = make('p', 'sf-hint', sc.root, d.hint || 'scroll');
  const box = head.getBoundingClientRect();
  sc.planFor([{ focus: [] }], { top: vp.top, w: box.width, h: box.height }, d.copy || (sc.rtl ? 'right' : 'left'), d.horizon);
  tags.forEach((l) => l.measure(0, 0));
  const lastTag = tags[tags.length - 1];
  sc.anchor = lastTag ? { line: lastTag, n: lastTag.count } : endOf(word);
  sc.isTitle = true;

  let t = 0.05;
  const headA = tl.actor(head);
  tl.to(headA, { y: -vp.H * 0.12, o: 0 }, t + 0.15, 0.85, EASE.in2);
  if (by) tl.to(tl.actor(by), { o: 0 }, t, 0.4, EASE.in2);
  tl.to(tl.actor(hint), { o: 0 }, t, 0.25, EASE.in2);
  let end = t + 1.0;
  sc.propList.forEach((p, i) => { end = Math.max(end, sc.exit(p, t + 0.3 + i * 0.1)); });
  sc.finish(end + 0.25);
}

// ---- statement: one sentence, as large as the screen allows

function statement(sc) {
  const d = sc.d, vp = sc.vp;
  const wrap = make('div', 'sf-statement', sc.root);
  const big = make('p', 'sf-big' + (d.serif ? ' sf-big--serif' : ''), wrap);
  big.dataset.p = 'text';
  const inners = bigWords(big, d.text);
  const sub = d.sub ? new TypedLine(wrap, d.sub, 'sf-sub') : null;
  if (sub) sub.node.dataset.p = 'text';
  fitText(big, vp.W - vp.pad * 2, vp.H * (sub ? 0.46 : 0.56), 26, Math.min(vp.W * 0.17, vp.H * 0.3));
  if (sub) sub.measure(0, 0);

  let t = sc.xin + TIME.lead;
  const total = clamp(inners.length * 0.16, 0.6, 1.6);
  const wordsEnd = riseWords(sc, inners, t, total);
  const last = inners[inners.length - 1];
  sc.anchor = { x: sc.sx(vp.pad), y: vp.H * 0.5 };
  let end = sc.tokFly(endOf(last.parentNode), wordsEnd - 0.2, 0.4);
  if (sub) {
    const s0 = sc.tokFly({ line: sub, n: 0 }, end + 0.1, TIME.fly);
    end = sc.type(sub, s0);
    sc.tokFollow(sub, s0, end);
  }
  t = end + TIME.hold + 0.2;
  sc.stop(t);
  sc.finish(t);
}

// ---- chapter: the card that opens a numbered part

function chapter(sc) {
  const d = sc.d, vp = sc.vp, tl = sc.tl;
  const right = d.align === 'right';
  const stacked = vp.narrow && !!d.prop;
  const wrap = make('div', 'sf-chap' + (right ? ' sf-chap--right' : '') + (stacked ? ' sf-chap--top' : ''), sc.root);
  const num = d.number ? make('p', 'sf-chap__num', sc.root, d.number) : null;
  if (num && right) num.classList.add('sf-chap__num--left');
  const kicker = d.kicker ? new TypedLine(wrap, d.kicker, 'sf-line--mono sf-chap__kicker') : null;
  const head = make('h2', 'sf-chap__head', wrap);
  head.dataset.p = 'text';
  const inners = bigWords(head, d.heading);
  // with a prop there is a floor: the heading belongs on the wall above it
  const floorY = d.prop && !stacked ? Math.round(vp.H * (d.horizon || 0.72)) : 0;
  if (floorY) wrap.style.bottom = Math.round(vp.H - floorY + vp.H * 0.04) + 'px';
  const headRoom = stacked ? vp.H * 0.3 : floorY ? (floorY - vp.top) * 0.72 : vp.H * 0.44;
  fitText(head, vp.narrow ? vp.W - vp.pad * 2 : vp.W * 0.56, headRoom, 26, stacked ? Math.min(vp.W * 0.15, vp.H * 0.09) : Math.min(vp.W * 0.1, vp.H * 0.17));
  if (kicker) kicker.measure(0, 0);
  if (d.prop) {
    sc.addSet();
    sc.addProp(Object.assign({ id: 'p', x: stacked ? 50 : right ? 26 : 74 }, d.prop), false);
    // the copy is what is written, not the full-height column it sits in
    const hb = head.getBoundingClientRect();
    const top = kicker ? kicker.node.getBoundingClientRect().top : hb.top;
    if (stacked) sc.maxProp = 0.44;
    const plan = sc.planFor([{ focus: [] }], { top, w: hb.width, h: hb.bottom - top }, stacked ? 'top' : right ? 'right' : 'left', d.horizon);
    // the numeral stands on the floor, behind the prop
    if (num) num.style.bottom = Math.round(vp.H - plan.yH) + 'px';
  }

  let t = sc.xin * 0.55;
  if (num) {
    const a = tl.actor(num, { o: 0 });
    tl.fromTo(a, { x: right ? -vp.W * 0.08 : vp.W * 0.08, o: 0 }, { x: 0, o: 1 }, t, 1.2, EASE.out4);
  }
  if (kicker) { sc.type(kicker, t, 60); }
  const wordsEnd = riseWords(sc, inners, sc.xin + 0.1, clamp(inners.length * 0.14, 0.5, 1.2));
  if (d.prop) sc.enter(sc.props.p, sc.xin + 0.25);
  sc.anchor = { x: right ? vp.W - vp.pad : vp.pad, y: vp.H * 0.3 };
  const last = inners[inners.length - 1];
  const end = sc.tokFly(endOf(last.parentNode), wordsEnd - 0.15, 0.4);
  t = end + TIME.hold + 0.25;
  sc.stop(t);
  sc.finish(t);
}

// ---- list: a ruled page; items are written, then struck, ticked or marked

function list(sc) {
  const d = sc.d, vp = sc.vp, tl = sc.tl;
  const page = make('div', 'sf-page', sc.root);
  const head = d.heading ? new TypedLine(page, d.heading, 'sf-page__head') : null;
  if (head) head.node.dataset.p = 'text';
  const ul = make('div', 'sf-page__list', page);
  const mark = d.mark || 'none';
  const items = (d.items || []).map((text) => {
    const row = make('div', 'sf-item sf-item--' + mark, ul);
    const line = new TypedLine(row, text, 'sf-item__t');
    line.node.dataset.p = 'text';
    const m = mark !== 'none' ? make('i', 'sf-mark sf-mark--' + mark, row) : null;
    return { row, line, m };
  });
  // shrink the page type until everything fits under the bar
  const maxH = (vp.H - vp.top - vp.pad) * 0.8;
  let size = Math.round(Math.min(vp.narrow ? 26 : 44, vp.W * 0.062));
  for (let i = 0; i < 40 && size > 13; i++) {
    page.style.fontSize = size + 'px';
    if (page.offsetHeight <= maxH) break;
    size -= 1;
  }
  if (head) head.measure(0, 0);
  items.forEach((it) => it.line.measure(0, 0));

  let t = sc.xin + TIME.lead;
  sc.anchor = { x: sc.sx(vp.pad), y: vp.top + 20 };
  if (head) {
    const s0 = sc.tokFly({ line: head, n: 0 }, t, TIME.fly);
    t = sc.type(head, s0, 40);
    sc.tokFollow(head, s0, t);
    t += 0.2;
  }
  const each = d.markEach !== false && mark !== 'none';
  const doMark = (it, t0) => {
    if (!it.m) return t0;
    if (mark === 'check') {
      tl.fromTo(tl.actor(it.m, { s: 0.01 }), { s: 0.01 }, { s: 1 }, t0, 0.3, EASE.back);
      return t0 + 0.3;
    }
    // strike and highlight run through the characters, so wrapped items work
    const line = it.line;
    const tr = line.actor.on('mark', 0, (v) => line.mark(v));
    const s0 = sc.tokFly({ line, n: 0 }, t0, 0.16);
    const dur = clamp(line.count / 90, 0.25, 0.6);
    tr.key(s0, dur, line.count, EASE.io2, 0);
    const follow = { line, track: tr };
    sc.segs.push({ t0: s0, t1: s0 + dur, a: follow, b: follow });
    sc.anchor = { line, n: line.count };
    tl.grow(s0 + dur);
    return s0 + dur;
  };
  items.forEach((it) => {
    const s0 = sc.tokFly({ line: it.line, n: 0 }, t, TIME.fly * 0.8);
    t = sc.type(it.line, s0, 42);
    sc.tokFollow(it.line, s0, t);
    if (each) t = doMark(it, t + 0.12);
    t += 0.22;
    sc.stop(t);
  });
  if (!each && mark !== 'none') {
    items.forEach((it) => { t = doMark(it, t + 0.05); });
    t += 0.2;
    sc.stop(t);
  }
  t += TIME.hold * 0.6;
  sc.finish(t);
}

// ---- grid: many things arrive, most are thrown away, a few stay

function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tile(parent, rnd, colors, size) {
  const node = make('div', 'sf-tile', parent);
  const pick = () => colors[Math.floor(rnd() * colors.length)];
  const bg = pick();
  node.style.background = bg;
  node.style.width = node.style.height = size + 'px';
  const n = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < n; i++) {
    const sh = make('i', 'sf-tile__s', node);
    let c = pick();
    if (c === bg) c = colors[(colors.indexOf(c) + 2) % colors.length];
    const k = 0.28 + rnd() * 0.34;
    const kind = Math.floor(rnd() * 3);
    sh.style.cssText = `width:${(k * 100).toFixed(0)}%;height:${(kind === 2 ? k * 50 : k * 100).toFixed(0)}%;left:${(rnd() * (100 - k * 100)).toFixed(0)}%;top:${(rnd() * (100 - k * 100)).toFixed(0)}%;background:${c};border-radius:${kind === 0 ? '50%' : kind === 1 ? '8%' : '0'}`;
  }
  return node;
}

function grid(sc) {
  const d = sc.d, vp = sc.vp, tl = sc.tl;
  const copy = sc.addCopy(sc.rtl ? 'sf-copy--right' : '');
  const texts = d.lines || [];
  const lines = texts.map((s) => (s ? new TypedLine(copy, s) : null));
  lines.forEach((l) => { if (l) l.node.dataset.p = 'text'; });
  const { tallest } = sc.blockLines(copy, lines, lines.map(() => false), vp.H * 0.5);
  const crect = copy.getBoundingClientRect();
  const cbox = { bottom: crect.top + tallest };
  lines.forEach((l) => l && l.measure(0, 0));

  const count = clamp(d.count || 24, 4, 80), keep = clamp(d.keep || 3, 1, Math.min(5, count));
  const area = vp.narrow
    ? { x: vp.pad, y: cbox.bottom + vp.H * 0.04, w: vp.W - vp.pad * 2, h: vp.H - cbox.bottom - vp.H * 0.04 - vp.pad }
    : { x: sc.rtl ? vp.pad : vp.W * 0.46, y: vp.top + vp.H * 0.04, w: vp.W * 0.54 - vp.pad, h: vp.H - vp.top - vp.H * 0.04 - vp.pad };
  const cols = clamp(Math.ceil(Math.sqrt((count * area.w) / area.h)), 2, count);
  const rows = Math.ceil(count / cols);
  const cell = Math.min(area.w / cols, area.h / rows);
  const size = Math.max(10, cell * 0.8);
  const ox = area.x + (area.w - cols * cell) / 2 + (cell - size) / 2;
  const oy = area.y + (area.h - rows * cell) / 2 + (cell - size) / 2;
  const host = make('div', 'sf-grid', sc.root);
  const rnd = seeded(count * 97 + keep * 13 + sc.index * 7);
  const colors = sc.film.data.look.colors.filter((c) => c.toLowerCase() !== sc.wall.toLowerCase());
  const tiles = [];
  for (let i = 0; i < count; i++) {
    const node = tile(host, rnd, colors, size);
    node.dataset.p = 'prop';
    const x = ox + (i % cols) * cell, y = oy + Math.floor(i / cols) * cell;
    node.style.left = x + 'px';
    node.style.top = y + 'px';
    tiles.push({ node, x, y, a: tl.actor(node, { o: 0 }), order: rnd() });
  }
  // the keepers are spread over the grid, not the first ones
  const kept = new Set();
  for (let i = 0; i < keep; i++) kept.add(Math.floor(((i + 0.5) / keep) * count));

  let t = sc.xin + TIME.lead;
  sc.anchor = sc.home;
  const typeLine = (line, t0) => {
    if (!line) return t0;
    const s0 = sc.tokFly({ line, n: 0 }, t0, TIME.fly);
    const e = sc.type(line, s0);
    sc.tokFollow(line, s0, e);
    return e;
  };
  // 1: they arrive
  let end = typeLine(lines[0], t);
  const spread = clamp(count * 0.03, 0.6, 1.5);
  tiles.forEach((tile2) => {
    const at = t + 0.1 + tile2.order * spread;
    tl.fromTo(tile2.a, { s: 0.01, o: 0 }, { s: 1, o: 1 }, at, 0.36, EASE.back);
  });
  t = Math.max(end, t + spread + 0.5) + TIME.hold;
  sc.stop(t);
  // 2: most are thrown away
  if (lines[1] && lines[0]) tl.to(lines[0].actor, { o: 0.5 }, t, 0.3, EASE.io2);
  end = typeLine(lines[1], t);
  tiles.forEach((tile2, i) => {
    if (kept.has(i)) return;
    const at = t + 0.15 + tile2.order * 0.7;
    tl.to(tile2.a, { y: vp.H - tile2.y + size, r: (tile2.order - 0.5) * 140 }, at, 0.55, EASE.in3);
    tl.set(tile2.a, { o: 0 }, at + 0.56);
  });
  t = Math.max(end, t + 1.4) + TIME.hold;
  sc.stop(t);
  // 3: the few move to the middle and grow
  if (lines[2] && lines[1]) tl.to(lines[1].actor, { o: 0.5 }, t, 0.3, EASE.io2);
  end = typeLine(lines[2], t);
  const big = Math.min(area.w / (keep + 0.6), area.h * 0.5);
  const scale = big / size * 0.84;
  [...kept].forEach((idx, i) => {
    const tile2 = tiles[idx];
    const tx = area.x + area.w / 2 + (i - (keep - 1) / 2) * big - size / 2;
    const ty = area.y + area.h / 2 - size / 2;
    tl.to(tile2.a, { x: tx - tile2.x, y: ty - tile2.y, s: scale }, t + 0.1 + i * 0.08, 0.8, EASE.io3);
  });
  t = Math.max(end, t + 1.1) + TIME.hold;
  sc.stop(t);
  sc.finish(t);
}

// ---- number: a figure that counts up

function number(sc) {
  const d = sc.d, vp = sc.vp, tl = sc.tl;
  const wrap = make('div', 'sf-number', sc.root);
  const num = make('p', 'sf-num', wrap);
  num.dataset.p = 'text';
  const lang = sc.film.data.meta.lang || 'en';
  const decimals = d.decimals || 0;
  const fmt = (v) => (d.prefix || '') + v.toLocaleString(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + (d.suffix || '');
  num.textContent = fmt(d.value);
  fitText(num, vp.W - vp.pad * 2, vp.H * 0.4, 40, Math.min(vp.W * 0.3, vp.H * 0.42));
  const label = d.label ? new TypedLine(wrap, d.label, 'sf-sub') : null;
  if (label) { label.node.dataset.p = 'text'; label.measure(0, 0); }
  const from = d.from || 0;
  num.textContent = fmt(from);

  let t = sc.xin + TIME.lead;
  const a = tl.actor(num, { o: 0 });
  tl.fromTo(a, { o: 0, y: vp.H * 0.04 }, { o: 1, y: 0 }, t, 0.4, EASE.out3);
  const tr = a.on('count', 0, (v) => { num.textContent = fmt(decimals ? lerp(from, d.value, v) : Math.round(lerp(from, d.value, v))); });
  tr.key(t + 0.1, 1.5, 1, EASE.out3, 0);
  tl.grow(t + 1.6);
  sc.anchor = { x: sc.sx(vp.pad), y: vp.H * 0.5 };
  let end = t + 1.6;
  if (label) {
    const s0 = sc.tokFly({ line: label, n: 0 }, t + 0.9, TIME.fly);
    end = Math.max(end, sc.type(label, s0));
    sc.tokFollow(label, s0, end);
  } else {
    sc.tokFly(endOf(num), t + 1.2, 0.4);
  }
  t = end + TIME.hold + 0.2;
  sc.stop(t);
  sc.finish(t);
}

// ---- quote: someone else's words, set large in the serif

function quote(sc) {
  const d = sc.d, vp = sc.vp;
  const wrap = make('figure', 'sf-quote', sc.root);
  make('span', 'sf-quote__mark', wrap, '“');
  const big = make('blockquote', 'sf-quote__text', wrap);
  big.dataset.p = 'text';
  const inners = bigWords(big, d.text);
  const by = d.by ? new TypedLine(wrap, d.by, 'sf-line--mono sf-quote__by') : null;
  fitText(big, Math.min(vp.W - vp.pad * 2, 1300), vp.H * 0.46, 22, Math.min(vp.W * 0.075, vp.H * 0.13));
  if (by) { by.node.dataset.p = 'text'; by.measure(0, 0); }

  let t = sc.xin + TIME.lead;
  const wordsEnd = riseWords(sc, inners, t, clamp(inners.length * 0.12, 0.7, 2.2));
  sc.anchor = { x: sc.sx(vp.pad), y: vp.H * 0.4 };
  let end = wordsEnd;
  if (by) {
    const s0 = sc.tokFly({ line: by, n: 0 }, wordsEnd - 0.1, TIME.fly);
    end = sc.type(by, s0, 40);
    sc.tokFollow(by, s0, end);
  } else {
    end = sc.tokFly(endOf(inners[inners.length - 1].parentNode), wordsEnd - 0.2, 0.4);
  }
  t = end + TIME.hold + 0.25;
  sc.stop(t);
  sc.finish(t);
}

// ---- outro: everyone comes back, the title returns, the links appear

function outro(sc) {
  const d = sc.d, vp = sc.vp, tl = sc.tl, meta = sc.film.data.meta;
  sc.addSet();
  (d.props || []).forEach((p) => sc.addProp(p, false));
  const head = make('div', 'sf-outro', sc.root);
  const word = make('p', 'sf-title__word sf-outro__word', head);
  word.dataset.p = 'text';
  make('span', 'sf-title__main', word, meta.title);
  if (meta.suffix) make('span', 'sf-title__suffix', word, meta.suffix);
  const lines = (d.lines || []).map((s) => {
    const l = new TypedLine(head, s, 'sf-outro__line');
    l.node.dataset.p = 'text';
    return l;
  });
  fitText(word, vp.narrow ? vp.W - vp.pad * 2 : vp.W * 0.42, vp.H * (vp.narrow ? 0.1 : 0.13), 26, 180);
  const links = make('div', 'sf-end', sc.film.overlay);
  (d.links || []).forEach((lk) => {
    const a = make('a', 'sf-end__a' + (lk.primary ? ' sf-end__a--cta' : ''), links, lk.label);
    a.href = lk.href;
    if (lk.download) a.setAttribute('download', lk.download);
    if (/^https?:/.test(lk.href)) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  const again = make('button', 'sf-end__a', links, d.replay || 'replay');
  again.type = 'button';
  again.addEventListener('click', () => sc.film.goTo(0));
  if ((meta.legal || []).length) {
    const legal = make('p', 'sf-end__legal', links);
    meta.legal.forEach((lk) => { make('a', '', legal, lk.label).href = lk.href; });
  }
  sc.cleanup = () => links.remove();

  const box = head.getBoundingClientRect();
  const lbox = links.getBoundingClientRect();
  sc.fitAll = true;
  sc.planFor([{ focus: [] }], { top: vp.top, w: vp.W, h: box.bottom - vp.top + lbox.height + vp.H * 0.02 }, 'top', d.horizon || 0.84);
  links.style.top = Math.round(box.bottom + vp.H * 0.018) + 'px';
  lines.forEach((l) => l.measure(0, 0));

  let t = sc.xin + TIME.lead;
  const wa = tl.actor(word, { o: 0 });
  tl.fromTo(wa, { o: 0, y: vp.H * 0.05 }, { o: 1, y: 0 }, t, 0.7, EASE.out4);
  sc.propList.forEach((p, i) => sc.enter(p, t + 0.15 + i * 0.07));
  t += 0.6;
  sc.anchor = endOf(word);
  lines.forEach((l) => {
    const s0 = sc.tokFly({ line: l, n: 0 }, t, TIME.fly);
    t = sc.type(l, s0);
    sc.tokFollow(l, s0, t);
    t += 0.25;
    sc.stop(t);
  });
  t = Math.max(t, sc.xin + 1.4);
  const la = tl.actor(links, { o: 0 });
  const on = la.on('live', 0, (v) => links.classList.toggle('is-live', v > 0.5));
  tl.fromTo(la, { o: 0, y: 14 }, { o: 1, y: 0 }, t, 0.5, EASE.out3);
  on.key(t + 0.2, 0, 1, EASE.step);
  t += 0.9;
  sc.stop(t);
  sc.finish(t + 0.4);
}

const SCENES = { tableau, title, statement, chapter, list, grid, number, quote, outro };

// ---- main.js
// The film: builds the scenes for the current viewport, maps scroll to time,
// renders, moves the token, and runs the bar, the index, watch mode and keys.





const PX_PER_SEC = 420;

class Film {
  constructor(data) {
    this.data = data;
    this.pxPerSec = data.pxPerSec || PX_PER_SEC;
    this.scenes = [];
    this.stops = [];
    this.t = 0;
    this.target = 0;
    this.T = 1;
    this.watching = false;
    this.dwell = 0;
    this.jump = null;
    this.lastTok = { x: 0, y: 0, at: 0 };
    this.ui = data.ui;
  }

  // ------------------------------------------------------------------ dom shell

  shell() {
    const d = this.data, ui = this.ui;
    this.stage = document.getElementById('sf-stage');
    this.spacer = document.getElementById('sf-scroll');
    this.overlay = make('div', 'sf-overlay', document.body);
    this.token = make('div', 'sf-token', this.stage);
    this.token.innerHTML = `<div class="sf-token__in">${d.look.tokenSvg}</div>`;
    if (d.look.grain !== false) make('div', 'sf-grain', this.stage);
    this.curtain = make('div', 'sf-curtain', this.stage);

    const hud = make('header', 'sf-hud', document.body);
    const left = make('div', 'sf-hud__l', hud);
    const home = make('button', 'sf-hud__home', left);
    home.type = 'button';
    home.setAttribute('aria-label', ui.home);
    home.innerHTML = d.look.tokenSvg;
    home.addEventListener('click', () => this.cutTo(0));
    make('span', 'sf-pill sf-hud__title', left, d.meta.title + (d.meta.suffix || ''));
    this.crumb = make('span', 'sf-pill sf-hud__crumb', left);
    this.crumbT = make('span', '', this.crumb);
    const right = make('div', 'sf-hud__r', hud);
    this.watchBtn = make('button', 'sf-pill sf-hud__watch', right, ui.watch);
    this.watchBtn.type = 'button';
    this.watchBtn.setAttribute('aria-pressed', 'false');
    this.watchBtn.addEventListener('click', () => (this.watching ? this.stopWatch() : this.startWatch()));
    this.indexBtn = make('button', 'sf-pill sf-hud__index', right, ui.index);
    this.indexBtn.type = 'button';
    this.indexBtn.setAttribute('aria-expanded', 'false');
    this.indexBtn.addEventListener('click', () => this.toggleIndex());
    this.bar = make('b', '', make('i', 'sf-hud__bar', hud));
    this.hud = hud;

    const nav = make('nav', 'sf-index', document.body);
    nav.setAttribute('aria-label', ui.index);
    nav.hidden = true;
    const ol = make('ol', 'sf-index__list', nav);
    this.indexItems = d.chapters.map((ch, i) => {
      const li = make('li', '', ol);
      const b = make('button', 'sf-index__b', li);
      b.type = 'button';
      make('span', 'sf-index__n', b, String(i + 1).padStart(2, '0'));
      make('span', 'sf-index__h', b, ch.label);
      b.addEventListener('click', () => { this.toggleIndex(false); this.cutTo(this.chapterT[i]); });
      return b;
    });
    const foot = make('p', 'sf-index__foot', nav);
    make('a', 'sf-index__read', foot, ui.read).href = '?read';
    // imprint, privacy and the like: two clicks from anywhere in the film
    (d.meta.legal || []).forEach((lk) => { make('a', 'sf-index__read', foot, lk.label).href = lk.href; });
    this.nav = nav;
  }

  // ------------------------------------------------------------------ building

  measure() {
    const W = document.documentElement.clientWidth, H = window.innerHeight;
    const pad = Math.round(clamp(W * 0.028, 16, 44));
    document.documentElement.style.setProperty('--sf-pad', pad + 'px');
    const hudBottom = this.hud.getBoundingClientRect().bottom;
    const top = Math.round(hudBottom + clamp(H * 0.03, 10, 34));
    document.documentElement.style.setProperty('--sf-top', top + 'px');
    this.vp = { W, H, pad, top, narrow: W < 720 || W / H < 1.05 };
    document.documentElement.classList.toggle('sf-narrow', this.vp.narrow);
  }

  build() {
    for (const sc of this.scenes) { if (sc.cleanup) sc.cleanup(); sc.root.remove(); }
    this.scenes = [];
    this.stops = [0];
    this.reads = new Map();
    this.measure();
    let T = 0, prev = null;
    this.chapterT = this.data.chapters.map(() => 0);
    const seen = new Set();
    this.data.scenes.forEach((sd, i) => {
      const sc = new SceneCtx(this, sd, i);
      this.scenes.push(sc);
      (SCENES[sd.type] || SCENES.tableau)(sc);
      sc.T0 = T;
      sc.chapter = sd.chapter;
      if (prev) {
        const kind = sd.transition || (sd.chapter !== prev.chapter ? 'iris' : i % 2 ? 'rise' : 'wipe');
        applyTransition(prev, sc, kind, this.vp);
        prev.tl.finalize();
        if (kind === 'iris') { prev.tl.render(prev.dur); sc.irisAt = prev.tokenAt(prev.dur); }
      }
      sc.tl.finalize();
      for (const s of sc.stops) {
        const at = Math.round((T + s.t) * 1000) / 1000;
        this.stops.push(at);
        this.reads.set(at, s.read);
      }
      if (!seen.has(sd.chapter)) { seen.add(sd.chapter); this.chapterT[sd.chapter] = T + (i === 0 ? 0 : sc.xin + 0.02); }
      T += sc.dur;
      sc.root.style.display = 'none';
      sc.active = false;
      prev = sc;
    });
    this.T = T;
    this.stops.push(T);
    this.stops = [...new Set(this.stops.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b);
    this.spacer.style.height = Math.ceil(T * this.pxPerSec + this.vp.H) + 'px';
  }

  loadImages(index) {
    const waits = [];
    for (let i = Math.max(0, index - 1); i <= Math.min(this.scenes.length - 1, index + 2); i++) {
      const sc = this.scenes[i];
      if (!sc.loading) {
        sc.prepareVideos();
        sc.loading = Promise.all(sc.images.map((it) => {
          it.img.src = it.src;
          return it.img.decode ? it.img.decode().catch(() => {}) : Promise.resolve();
        }));
      }
      waits.push(sc.loading);
    }
    return Promise.all(waits);
  }

  // ------------------------------------------------------------------ rendering

  render(t) {
    const scenes = this.scenes;
    let owner = scenes[0];
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const next = scenes[i + 1];
      const end = sc.T0 + sc.dur + (next ? next.xin : 0);
      const active = t >= sc.T0 - 1e-6 && (t < end || (!next && t <= end + 1e-6));
      if (active !== sc.active) {
        sc.active = active;
        sc.root.style.display = active ? 'block' : 'none';
        if (active) this.loadImages(i); else sc.tl.render(t - sc.T0);
        // while the gate seeks frame by frame the poster stands in for the video
        if (sc.videos.length) sc.playVideos(active && !this.seeking);
      }
      // a scene owns the screen from just after its start, so a stop that sits
      // on a boundary still belongs to the scene that has just ended
      if (active) { sc.tl.render(t - sc.T0); if (i === 0 || t > sc.T0 + 1e-4) owner = sc; }
    }
    this.owner = owner;

    // token
    const local = t - owner.T0;
    const prev = scenes[owner.index - 1];
    let pos;
    if (prev && local < owner.xin) {
      const a = prev.tokenAt(prev.dur + local), b = owner.tokenAt(owner.xin);
      const p = EASE.io2(clamp(local / owner.xin, 0, 1));
      pos = { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) - Math.sin(p * Math.PI) * 60 };
    } else {
      pos = owner.tokenAt(local);
    }
    const edge = this.vp.pad * 0.6;
    const tx = Math.round(clamp(pos.x, edge, this.vp.W - edge) * 10) / 10, ty = Math.round(clamp(pos.y, edge, this.vp.H - edge) * 10) / 10;
    if (tx !== this.lastTok.x || ty !== this.lastTok.y) {
      this.token.style.transform = `translate3d(${tx}px,${ty}px,0)`;
      this.lastTok = { x: tx, y: ty, at: performance.now() };
      if (this.tokRest) { this.token.classList.remove('is-rest'); this.tokRest = false; }
    } else if (!this.tokRest && performance.now() - this.lastTok.at > 500) {
      this.token.classList.add('is-rest');
      this.tokRest = true;
    }

    // bar: follows the scene that covers the top of the screen
    const head = prev && local < owner.xin * 0.6 ? prev : owner;
    if (head !== this.head) {
      this.head = head;
      this.tint(head);
      const ch = this.data.chapters[head.chapter];
      const label = ch ? ch.crumb : '';
      if (label !== this.crumbLabel) {
        this.crumbLabel = label;
        this.crumbT.textContent = label;
        this.crumb.classList.toggle('is-empty', !label);
      }
      this.indexItems.forEach((b, i) => b.classList.toggle('is-current', i === head.chapter));
    }
    const prog = clamp(t / this.T, 0, 1);
    if (Math.abs(prog - (this.lastProg || 0)) > 0.0005) {
      this.bar.style.transform = `scaleX(${prog.toFixed(4)})`;
      this.lastProg = prog;
    }
  }

  frame(now) {
    const dt = Math.min(0.1, (now - (this.lastNow || now)) / 1000);
    this.lastNow = now;
    if (this.jump) {
      const p = clamp((now - this.jump.start) / this.jump.dur, 0, 1);
      window.scrollTo(0, lerp(this.jump.from, this.jump.to, EASE.io3(p)));
      if (p >= 1) this.jump = null;
    } else if (this.watching) {
      this.advanceWatch(dt);
    }
    this.target = clamp(window.scrollY / this.pxPerSec, 0, this.T);
    const diff = this.target - this.t;
    if (Math.abs(diff) < 0.0008) this.t = this.target;
    else this.t += diff * (1 - Math.exp(-dt * (this.jump ? 16 : 9)));
    if (this.t !== this.lastT) { this.render(this.t); this.lastT = this.t; }
    else if (!this.tokRest && now - this.lastTok.at > 500) { this.token.classList.add('is-rest'); this.tokRest = true; }
    this.tickLoops(now);
    if (this.embedded && !this.endTold && this.t >= this.T - 0.02) { this.endTold = true; setTimeout(() => this.tell('ended'), 2600); }
    this.raf = requestAnimationFrame((n) => this.frame(n));
  }

  // looping frames run on the clock and run faster while the reader scrolls;
  // once the gate has taken over with seek() they follow the film's time alone
  tickLoops(now) {
    const phase = (this.seeking ? 0 : now / 1000) + this.t;
    for (const sc of this.scenes) if (sc.active && sc.loops.length) sc.tick(phase);
  }

  // ------------------------------------------------------------------ moving around

  goTo(t) {
    const to = clamp(t, 0, this.T) * this.pxPerSec;
    const dist = Math.abs(to - window.scrollY);
    if (dist < 2) return;
    this.jump = { from: window.scrollY, to, start: performance.now(), dur: clamp(dist / 2.2, 450, 1300) };
  }

  // a jump far away happens behind a short curtain, not as a blur through every scene
  cutTo(t) {
    const tt = clamp(t, 0, this.T);
    if (Math.abs(tt - this.t) * this.pxPerSec < this.vp.H * 2.5) return this.goTo(tt);
    this.stopWatch();
    this.curtain.classList.add('is-on');
    setTimeout(() => {
      this.jump = null;
      window.scrollTo(0, tt * this.pxPerSec);
      this.t = this.target = tt;
      this.render(tt);
      this.lastT = tt;
      requestAnimationFrame(() => this.curtain.classList.remove('is-on'));
    }, 190);
  }

  step(dir) {
    const eps = 0.04;
    const at = this.jump ? this.jump.to / this.pxPerSec : this.target;
    let to;
    if (dir > 0) to = this.stops.find((s) => s > at + eps);
    else to = [...this.stops].reverse().find((s) => s < at - eps);
    if (to !== undefined) this.goTo(to);
  }

  startWatch() {
    if (this.t >= this.T - 0.05) { window.scrollTo(0, 0); this.t = this.target = 0; }
    this.watching = true;
    this.dwell = 0.3;
    this.watchPos = window.scrollY / this.pxPerSec;
    this.watchBtn.textContent = this.ui.stop;
    this.watchBtn.setAttribute('aria-pressed', 'true');
    document.documentElement.classList.add('sf-watching');
  }

  stopWatch() {
    if (!this.watching) return;
    this.watching = false;
    this.watchBtn.textContent = this.ui.watch;
    this.watchBtn.setAttribute('aria-pressed', 'false');
    document.documentElement.classList.remove('sf-watching');
  }

  advanceWatch(dt) {
    const pace = this.data.meta.pace || 1;
    if (this.dwell > 0) { this.dwell -= dt * pace; return; }
    const before = this.watchPos;
    let next = before + dt * pace;
    const stop = this.stops.find((s) => s > before + 1e-4 && s <= next);
    if (stop !== undefined) { next = stop; this.dwell = this.reads.get(stop) || 0.8; }
    this.watchPos = next;
    window.scrollTo(0, next * this.pxPerSec);
    if (next >= this.T) { this.stopWatch(); this.handOver(); }
  }

  // The film has played to its end by itself. Inside another page it says so (the frame's owner
  // decides what happens next); on its own it goes on to the address in meta.after.
  handOver() {
    if (this.embedded) return;
    const after = this.data.meta.after;
    if (!after) return;
    // the last picture stands for a moment without its buttons, then the next page comes
    document.documentElement.classList.add('sf-leaving');
    this.afterTimer = setTimeout(() => location.assign(after), 2600);
  }

  // a film in a frame reports to the page around it: "playing" once it is on screen, "ended" at its last moment
  tell(event) {
    if (this.embedded) window.parent.postMessage({ type: 'scroll-film', event }, location.origin);
  }

  toggleIndex(force) {
    const open = force === undefined ? this.nav.hidden : force;
    this.nav.hidden = !open;
    this.indexBtn.setAttribute('aria-expanded', String(open));
    this.indexBtn.textContent = open ? this.ui.close : this.ui.index;
    document.documentElement.classList.toggle('sf-index-open', open);
    if (open) { this.stopWatch(); (this.indexItems[this.head ? this.head.chapter : 0] || this.indexItems[0]).focus(); }
  }

  listen() {
    const user = () => { this.touched = true; clearTimeout(this.afterTimer); document.documentElement.classList.remove('sf-leaving'); if (this.watching) this.stopWatch(); this.jump = null; };
    window.addEventListener('wheel', user, { passive: true });
    window.addEventListener('touchstart', (e) => { if (!e.target.closest('.sf-hud')) user(); }, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (e.key === 'Escape') { this.toggleIndex(false); this.stopWatch(); return; }
      if (!this.nav.hidden) return;
      const onButton = tag === 'button' || tag === 'a';
      if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !onButton && !e.shiftKey)) {
        e.preventDefault(); this.stopWatch(); this.step(1);
      } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && !onButton && e.shiftKey)) {
        e.preventDefault(); this.stopWatch(); this.step(-1);
      } else if (e.key === 'Home') { e.preventDefault(); this.cutTo(0); }
      else if (e.key === 'End') { e.preventDefault(); this.cutTo(this.T); }
    });
    let timer = 0, lastW = this.vp.W, lastH = this.vp.H;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const W = document.documentElement.clientWidth, H = window.innerHeight;
        if (W === lastW && Math.abs(H - lastH) < 110) return;
        lastW = W; lastH = H;
        const ratio = this.T ? this.t / this.T : 0;
        this.build();
        const t = ratio * this.T;
        window.scrollTo(0, t * this.pxPerSec);
        this.t = this.target = t;
        this.head = null;
        this.render(t);
        this.lastT = t;
      }, 180);
    });
  }

  // ------------------------------------------------------------------ probe (used by the verify gate)

  probe() {
    const rect = (n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const sc = this.owner;
    const texts = [], props = [];
    const W = this.vp.W, H = this.vp.H;
    // what nobody can see covers nothing: characters not typed yet, lines that have not started, faded-out blocks
    const seen = (el) => {
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        if (e.classList.contains('sf-c') && !e.classList.contains('is-on')) return false;
        if (e.classList.contains('sf-line') && e.dataset.on !== '1') return false;
        const cs = getComputedStyle(e);
        if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.08) return false;
      }
      return true;
    };
    // the share of five sample points of a text at which something else is on top
    const hidden = (n, r) => {
      let hit = 0, total = 0, by = '';
      for (const [fx, fy] of [[0.5, 0.5], [0.15, 0.3], [0.85, 0.3], [0.15, 0.75], [0.85, 0.75]]) {
        const x = r.x + r.w * fx, y = r.y + r.h * fy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        total++;
        const top = document.elementsFromPoint(x, y).find(seen);
        if (top && !n.contains(top) && !top.contains(n)) { hit++; by = (top.className && String(top.className).split(' ')[0]) || top.tagName.toLowerCase(); }
      }
      return { share: total ? hit / total : 0, by };
    };
    const scan = (root) => {
      root.querySelectorAll('[data-p="text"]').forEach((n) => {
        let on;
        if (n.classList.contains('sf-line')) on = n.dataset.on === '1' && parseFloat(n.style.opacity || 1) > 0.3;
        else {
          const inner = n.querySelectorAll('.sf-bw__in');
          on = inner.length ? [...inner].some((i) => parseFloat(i.style.opacity || 1) > 0.5) : parseFloat(getComputedStyle(n).opacity) > 0.5;
        }
        for (let p = n.parentElement; on && p && p !== root; p = p.parentElement) if (p.style.opacity !== '' && parseFloat(p.style.opacity) < 0.3) on = false;
        if (on) { const r = rect(n); const h = hidden(n, r); texts.push(Object.assign(r, { str: n.textContent.slice(0, 60), size: parseFloat(getComputedStyle(n).fontSize), hidden: h.share, hiddenBy: h.by })); }
      });
      root.querySelectorAll('[data-p="prop"]').forEach((n) => {
        if (n.style.visibility === 'hidden' || parseFloat(n.style.opacity || 1) < 0.5) return;
        const art = n.querySelector('.sf-art') || n;
        props.push(Object.assign(rect(art), { id: n.dataset.id || '' }));
      });
    };
    // idle motion is measured at rest, or a turning prop would report the box of its corners
    const idles = [...sc.root.querySelectorAll('.sf-prop__idle')];
    idles.forEach((n) => { n.style.animationName = 'none'; });
    scan(sc.root);
    idles.forEach((n) => { n.style.animationName = ''; });
    sc.root.querySelectorAll('[data-p="cap"]').forEach((n) => { if (parseFloat(n.style.opacity || 0) > 0.5) texts.push(Object.assign(rect(n), { str: n.textContent.slice(0, 60), cap: true, size: parseFloat(getComputedStyle(n).fontSize) })); });
    this.overlay.querySelectorAll('.sf-end.is-live a, .sf-end.is-live button').forEach((n) => texts.push(Object.assign(rect(n), { str: n.textContent.slice(0, 60), link: true })));
    const pending = sc.images.filter((it) => it.img.src && !(it.img.complete && it.img.naturalWidth > 0)).length;
    return {
      t: this.t, scene: sc.index, type: sc.d.type, chapter: sc.chapter, texts, props,
      hud: rect(this.hud), token: this.lastTok, vp: { W: this.vp.W, H: this.vp.H }, pending,
      fg: sc.tone.fg, wall: sc.wall,
      mode: sc.plan ? sc.plan.mode : null,
      zoomed: !!(sc.plan && sc.view && sc.view.s > sc.plan.s * 1.04),
    };
  }

  seek(t) {
    const tt = clamp(t, 0, this.T);
    this.jump = null;
    window.scrollTo(0, tt * this.pxPerSec);
    this.t = this.target = tt;
    if (!this.seeking) for (const sc of this.scenes) if (sc.videos.length) sc.playVideos(false);
    this.seeking = true;
    this.render(tt);
    this.tickLoops(0);
    this.lastT = tt;
    return this.probe();
  }

  info() {
    return {
      duration: this.T, pxPerSec: this.pxPerSec, stops: this.stops, chapters: this.chapterT,
      short: !!this.data.meta.short, autoplay: !!this.data.meta.autoplay,
      // how long the film takes when it plays by itself: its own time plus the reading time at every stop
      playTime: (this.T + this.stops.reduce((sum, s) => sum + (this.reads.get(s) || 0.8), 0)) / (this.data.meta.pace || 1),
      scenes: this.scenes.map((s) => ({ i: s.index, type: s.d.type, chapter: s.chapter, t0: s.T0, dur: s.dur, xin: s.xin, plan: s.plan ? { mode: s.plan.mode, s: s.plan.s, copySide: s.plan.copySide } : null })),
      vp: this.vp,
    };
  }

  // the bar and the token take the colours of the scene under the top of the screen
  tint(scene) {
    const tone = scene.tone;
    document.documentElement.style.setProperty('--sf-hud-fg', tone.fg);
    document.documentElement.style.setProperty('--sf-hud-bg', tone.bg);
    this.token.style.color = tone.mark;
  }

  // ------------------------------------------------------------------ start

  async boot() {
    this.shell();
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
    this.build();
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    let start = 0;
    const hash = decodeURIComponent(location.hash.slice(1));
    const ci = this.data.chapters.findIndex((c) => c.id === hash);
    if (ci > 0) start = this.chapterT[ci];
    window.scrollTo(0, start * this.pxPerSec);
    this.t = this.target = start;
    this.render(start);
    await Promise.race([this.loadImages(this.owner.index), new Promise((r) => setTimeout(r, 4000))]);
    this.listen();
    document.documentElement.classList.remove('sf-loading');
    if (start === 0) {
      document.documentElement.classList.add('sf-intro');
      setTimeout(() => document.documentElement.classList.remove('sf-intro'), 1600);
    }
    this.raf = requestAnimationFrame((n) => this.frame(n));
    this.tell('playing');
    // a film that plays by itself starts once its title has stood for a moment
    const params = new URLSearchParams(location.search);
    if (start === 0 && (this.data.meta.autoplay || params.has('play') || params.has('intro'))) {
      setTimeout(() => { if (!this.touched && !this.seeking) this.startWatch(); }, 2200);
    }
  }
}

function startFilm() {
  const data = window.__FILM__;
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!data || params.has('read') || (still && !params.has('film'))) {
    root.classList.remove('sf-on', 'sf-loading');
    root.classList.add('sf-reading');
    window.__film = { ready: Promise.resolve('reading'), reading: true };
    return;
  }
  const film = new Film(data);
  film.embedded = window.parent !== window;
  if (film.embedded) {
    // in a frame the film is a guest: its own buttons go, and its links open in the page around it
    root.classList.add('sf-embedded');
    const base = document.createElement('base');
    base.target = '_top';
    document.head.appendChild(base);
  }
  if (data.meta.autoplay) root.classList.add('sf-auto');
  window.__film = film;
  film.ready = film.boot().then(() => 'film').catch((err) => {
    // a film that cannot start falls back to the text, never to a blank page
    console.error('[scroll-film] ' + (err && err.stack ? err.stack : err));
    root.classList.remove('sf-on', 'sf-loading');
    root.classList.add('sf-reading');
    return 'error';
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startFilm);
else startFilm();

})();
