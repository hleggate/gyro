// Tough Crowd: the pictures. Underground-comix ink with a music-hall accent, all drawn in code.
// Every shape is a flat colour printed slightly off-register, a wobbly ink line, and sometimes hatching.
(function (root) {
  'use strict';

  const INK = '#1a1410', PAPER = '#f5e9c9';
  const P = {
    mustard: '#eeb02c', tomato: '#e4542b', teal: '#3f9c90', moss: '#93a83c', plum: '#80426f', pink: '#f0a08c',
    skin: '#f2b795', nose: '#ea8f78', brown: '#8a5a34', soil: '#6b4429', dark: '#3f2a1b', bone: '#fbf5e2',
    sky: '#9fcfc4', straw: '#e5c66a', slate: '#6d7f8c', white: '#fffaf0', robin: '#ea5f24', bird: '#9a7447',
  };
  const VIEW_H = 540, WORLD = 1380;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => { const x = rgb(a), y = rgb(b); f = Math.max(0, Math.min(1, f)); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const TAU = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // The hillside: flat terraces joined by banks.
  const TERRACES = [[-80, 448], [395, 448], [440, 408], [862, 408], [907, 362], [1172, 362], [1222, 330], [1600, 330]];
  function groundY(x) {
    for (let i = 1; i < TERRACES.length; i++) {
      const [x0, y0] = TERRACES[i - 1], [x1, y1] = TERRACES[i];
      if (x <= x1) { const u = Math.max(0, (x - x0) / (x1 - x0)); return y0 + (y1 - y0) * u * u * (3 - 2 * u); }
    }
    return 330;
  }

  function create(ctx) {
    let sid = 0, boil = 0, T = 0;
    const jig = a => (hash(++sid + boil * 57) - 0.5) * 2 * a;

    // ---------- the ink engine ----------
    const dotTile = document.createElement('canvas'); dotTile.width = dotTile.height = 14;
    { const d = dotTile.getContext('2d'); d.fillStyle = INK; for (const [x, y] of [[3.5, 3.5], [10.5, 10.5]]) { d.beginPath(); d.arc(x, y, 2.1, 0, TAU); d.fill(); } }
    const dots = ctx.createPattern(dotTile, 'repeat');
    dots.setTransform(new DOMMatrix().scale(0.5));

    function trace(pts, closed, sharp) {
      const p = new Path2D(), n = pts.length;
      if (sharp || n < 3) { pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); if (closed) p.closePath(); return p; }
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (closed) {
        p.moveTo(...mid(pts[n - 1], pts[0]));
        for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[(i + 1) % n]));
        p.closePath();
      } else {
        p.moveTo(...pts[0]);
        for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[i + 1]));
        p.lineTo(...pts[n - 1]);
      }
      return p;
    }
    // o: fill, w (ink width, 0 = none), j (wobble), sharp, off (misprint), dots (0..1), hatch {gap, angle, w, a}
    function shape(pts, o = {}) {
      const j = o.j ?? 0.6, q = pts.map(([x, y]) => [x + jig(j), y + jig(j)]);
      const p = trace(q, !o.open, o.sharp), off = o.off ?? 1.4;
      if (o.fill) { ctx.fillStyle = o.fill; ctx.save(); ctx.translate(off, off * 0.7); ctx.fill(p); ctx.restore(); }
      if (o.dots) { ctx.save(); ctx.globalAlpha *= o.dots; ctx.fillStyle = dots; ctx.fill(p); ctx.restore(); }
      if (o.hatch) {
        const xs = q.map(v => v[0]), ys = q.map(v => v[1]);
        hatch(p, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), o.hatch);
      }
      if (o.w !== 0) { ctx.strokeStyle = o.ink || INK; ctx.lineWidth = o.w || 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
      return p;
    }
    function hatch(clip, x0, y0, x1, y1, { gap = 5, angle = 0.8, w = 0.9, a = 1 } = {}) {
      ctx.save(); ctx.clip(clip); ctx.globalAlpha *= a;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2, c = Math.cos(angle), s = Math.sin(angle);
      ctx.beginPath();
      for (let d = -r; d <= r; d += gap) {
        const k = d + (hash(d * 3.3) - 0.5) * gap * 0.5;
        ctx.moveTo(cx + c * -r - s * k, cy + s * -r + c * k); ctx.lineTo(cx + c * r - s * k, cy + s * r + c * k);
      }
      ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke(); ctx.restore();
    }
    const oval = (x, y, rx, ry, rot = 0, n = 12) => Array.from({ length: n }, (_, i) => {
      const a = i / n * TAU, k = 1.03, X = Math.cos(a) * rx * k, Y = Math.sin(a) * ry * k;
      return [x + X * Math.cos(rot) - Y * Math.sin(rot), y + X * Math.sin(rot) + Y * Math.cos(rot)];
    });
    const E = (x, y, rx, ry, o = {}) => shape(oval(x, y, rx, ry, o.rot || 0), o);
    const B = (x, y, w, h, o = {}) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { sharp: true, ...o });
    // A brush stroke: fat in the middle, thin at the ends.
    function brush(pts, w = 2, col = INK) {
      const n = pts.length, l = [], r = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
        const k = w / 2 * (0.2 + 0.8 * Math.sin(Math.PI * (n === 2 ? 0.35 + i * 0.4 : i / (n - 1)))), jx = jig(0.3), jy = jig(0.3);
        l.push([pts[i][0] - dy / m * k + jx, pts[i][1] + dx / m * k + jy]); r.unshift([pts[i][0] + dy / m * k + jx, pts[i][1] - dx / m * k + jy]);
      }
      ctx.fillStyle = col; ctx.fill(trace([...l, ...r], true));
    }
    // An arm, a leg or a pipe: coloured line with an ink edge.
    function limb(pts, w, col) {
      const p = trace(pts, false);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = w + 3.4; ctx.stroke(p);
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(p);
    }
    function letters(str, x, y, size, { fill = P.mustard, shade = P.plum, arch = 0, rot = 0, spread = 1, edge = 0.16 } = {}) {
      ctx.save(); ctx.font = `${size}px Chango, "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const ws = [...str].map(c => ctx.measureText(c).width * spread), total = ws.reduce((a, b) => a + b, 0);
      ctx.translate(x, y); ctx.rotate(rot);
      let at = -total / 2;
      [...str].forEach((c, i) => {
        const u = (at + ws[i] / 2) / (total / 2 || 1); at += ws[i];
        ctx.save(); ctx.translate(u * total / 2, arch * u * u + jig(0.6)); ctx.rotate(arch / total * 3.4 * u + jig(0.012));
        const tall = 1 + (arch ? 0.28 * u * u : 0); ctx.scale(1, tall);
        ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = size * edge;
        ctx.strokeText(c, size * 0.06, size * 0.08); ctx.strokeText(c, 0, 0);
        ctx.fillStyle = shade; ctx.fillText(c, size * 0.05, size * 0.06);
        ctx.fillStyle = fill; ctx.fillText(c, 0, 0); ctx.restore();
      });
      ctx.restore();
    }

    // ---------- sky ----------
    function sky(f) {
      const { W, season: s, snow, wink } = f, vw = f.viewW;
      const a = mix(mix('#f7d57c', '#f0c49a', s * 1.4), '#c9d6d6', Math.max(snow, (s - 0.6) * 1.6));
      const b = mix(mix('#f3b95a', '#dba39a', s * 1.4), '#a9bfc6', Math.max(snow, (s - 0.6) * 1.6));
      ctx.fillStyle = a; ctx.fillRect(-10, -10, vw + 20, VIEW_H + 20);
      const mid = f.title || f.banner, cx = vw * (mid ? 0.5 : 0.76), cy = mid ? 62 : 92, N = 13;
      ctx.fillStyle = b;
      for (let i = 0; i < N; i++) {             // twisting rays
        const a0 = i / N * TAU + T * 0.03, L = [], R = [];
        for (let r = 40; r <= 1240; r += 120) {
          const tw = a0 + r * 0.0011;
          L.push([cx + Math.cos(tw) * r, cy + Math.sin(tw) * r]); R.unshift([cx + Math.cos(tw + TAU / N / 2) * r, cy + Math.sin(tw + TAU / N / 2) * r]);
        }
        ctx.fill(trace([...L, ...R], true, true));
      }
      ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = dots; ctx.fillRect(0, 170, vw, 260); ctx.restore();
      sun(cx, cy, wink);
      for (let i = 0; i < 4; i++) {
        const x = ((i * 337 + T * (5 + i)) - f.camX * 0.12) % (vw + 260); cloud((x + vw + 260) % (vw + 260) - 130, 46 + (i * 47) % 110, 0.7 + (i % 3) * 0.2, W.raining > 0);
      }
      passer(f);
    }
    function sun(x, y, wink) {
      E(x, y, 40, 40, { fill: P.mustard, w: 3, off: 3 });
      const p = trace(oval(x, y, 39, 39), true); hatch(p, x + 6, y - 20, x + 44, y + 44, { gap: 5, angle: 0.9, w: 0.9, a: 0.6 });
      for (const [ex, m] of [[-13, 0], [13, 1]]) {
        if (wink && !m) { brush([[x + ex - 8, y - 6], [x + ex, y - 3], [x + ex + 8, y - 6]], 3.5); continue; }
        E(x + ex, y - 7, 7, 8, { fill: P.white, w: 2 });
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + ex - 2 + Math.sin(T * 0.4) * 2, y - 4, 2.8, 0, TAU); ctx.fill();
        shape([[x + ex - 8, y - 7], [x + ex - 8, y - 16], [x + ex + 8, y - 16], [x + ex + 8, y - 8]], { sharp: true, fill: P.mustard, w: 1.6, off: 0 });
      }
      E(x + 13, y - 7, 12, 12, { w: 2 }); brush([[x + 25, y - 5], [x + 30, y + 14], [x + 24, y + 34]], 1.8);     // monocle
      E(x, y + 5, 7, 6, { fill: P.pink, w: 2 });
      for (const d of [-1, 1]) brush([[x, y + 13], [x + 12 * d, y + 18], [x + 24 * d, y + 13], [x + 27 * d, y + 5], [x + 21 * d, y + 5]], 7);
      brush([[x - 7, y + 24], [x, y + 27], [x + 8, y + 23]], 2.4);
    }
    function cloud(x, y, s, dark) {
      const o = { fill: dark ? P.slate : P.white, w: 2.2, off: 2.5 };
      shape([[-46, 8], [-52, -4], [-36, -14], [-22, -10], [-14, -26], [8, -28], [20, -14], [36, -18], [52, -4], [44, 10], [20, 13], [-20, 13]].map(([a, b]) => [x + a * s, y + b * s]), o);
      for (const [a, b] of [[-20, -4], [14, -10], [32, -2]]) brush([[x + a * s, y + b * s], [x + (a + 9) * s, y + (b - 6) * s], [x + (a + 14) * s, y + (b + 2) * s], [x + (a + 7) * s, y + (b + 5) * s]], 2);
    }
    // Every so often something passes over that has no business up there.
    function passer(f) {
      const gap = 34, n = Math.floor(T / gap), u = (T % gap) / 20;
      if (u > 1 || f.zoomed) return;
      const x = -90 + u * (f.viewW + 180), y = 150 + Math.sin(T * 1.3) * 10;
      ctx.save(); ctx.translate(x, y);
      if (n % 3 === 0) {                       // a teapot, flying south
        const fl = Math.sin(T * 9) * 12;
        shape([[-4, -8], [-14, -34 - fl], [8, -30 - fl], [10, -6]], { fill: P.white, w: 2 });
        limb([[20, -2], [32, -8], [36, -18]], 5, P.teal); limb([[-20, -10], [-34, -8], [-30, 8], [-18, 6]], 3, P.teal);
        E(0, 0, 22, 17, { fill: P.teal, w: 2.4, hatch: { gap: 5, a: 0.5 } }); E(0, -17, 9, 3.5, { fill: P.mustard }); E(0, -22, 3, 3, { fill: P.tomato });
      } else if (n % 3 === 1) {                // a trout in a bowler
        const w = Math.sin(T * 5) * 5;
        shape([[-30, 0], [-50, -13 + w], [-46, 0], [-50, 13 + w]], { fill: P.plum, w: 2.2 });
        E(0, 0, 34, 13, { fill: P.pink, w: 2.4, dots: 0.35 }); E(21, -4, 4, 4, { fill: P.white }); ctx.fillStyle = INK; ctx.fillRect(21, -5, 2.5, 2.5);
        brush([[30, 5], [22, 6], [18, 3]], 2); bowler(16, -11, 0.8, -0.1);
      } else {                                 // a double bass under a balloon
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -52); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
        E(0, -72, 17, 21, { fill: P.tomato, w: 2.4 }); brush([[-8, -78], [-6, -84], [0, -87]], 3, P.white);
        limb([[0, -20], [0, 10]], 3, P.dark);
        shape([[-10, 0], [-9, 10], [-15, 22], [-12, 38], [0, 42], [12, 38], [15, 22], [9, 10], [10, 0], [0, -4]], { fill: P.brown, w: 2.4, hatch: { gap: 5, a: 0.5 } });
        for (const d of [-1, 1]) brush([[6 * d, 14], [8 * d, 20], [5 * d, 26]], 2);
      }
      ctx.restore();
    }
    function hills(f) {
      const { season: s, snow, viewW } = f;
      const layers = [[0.12, 300, 46, '#a59ab0', 0.008, 9], [0.26, 345, 38, '#9fae7c', 0.011, 7], [0.45, 388, 28, '#c08a45', 0.016, 6]];
      layers.forEach(([par, base, amp, col, k, gap], n) => {
        const top = x => base - amp * (Math.sin((x + f.camX * par) * k + n * 2) + 0.5 * Math.sin((x + f.camX * par) * k * 2.3 + n));
        const pts = []; for (let x = -20; x <= viewW + 40; x += 20) pts.push([x, top(x)]);
        const c = mix(mix(col, '#a9896f', s * 0.5), '#f4f1e6', snow);
        shape([...pts, [viewW + 40, VIEW_H], [-20, VIEW_H]], { fill: c, w: 0, sharp: true, off: 0, j: 0 });
        ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(trace(pts, false));
        ctx.save(); ctx.globalAlpha = 0.42; ctx.lineWidth = 1;     // engraved contour lines
        for (let r = 1; r <= 6; r++) ctx.stroke(trace(pts.map(([x, y]) => [x, y + r * gap + r * r * 0.7 + Math.sin(x * 0.03 + r) * 2]), false));
        ctx.restore();
      });
    }

    // ---------- the ground, and what's buried in it ----------
    const surface = []; for (let x = -80; x <= WORLD + 80; x += 14) surface.push([x, groundY(x)]);
    function ground(f) {
      const { season: s, snow } = f, grass = mix(mix(P.moss, '#c3a24a', s * 0.9), '#fbf7ea', snow);
      const band = (d0, col) => { ctx.fillStyle = col; ctx.fill(trace([...surface.map(([x, y]) => [x, y + d0]), [WORLD + 90, 700], [-90, 700]], true, true)); };
      band(0, grass); band(15, mix(P.brown, P.pink, 0.15)); band(52, P.soil); band(104, P.dark);
      const line = (d, w, a) => { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke(trace(surface.map(([x, y]) => [x, y + d + Math.sin(x * 0.09 + d) * 1.6]), false)); ctx.restore(); };
      line(0, 3, 1); line(15, 1.8, 1); line(52, 1.6, 0.9); line(104, 1.6, 0.9);
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.beginPath();
      for (let i = 0; i < 260; i++) { const x = hash(i) * (WORLD + 60) - 30, d = 20 + hash(i + 500) * 28, y = groundY(x) + d; ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 2.5); }
      ctx.stroke(); ctx.restore();
      ctx.beginPath();                          // grass ticks
      for (let i = 0; i < 230; i++) { const x = hash(i + 900) * (WORLD + 80) - 40, y = groundY(x), h = 4 + hash(i + 40) * 8; ctx.moveTo(x - 2, y + 1); ctx.quadraticCurveTo(x, y - h * 0.6, x + (hash(i + 77) - 0.5) * 9, y - h); }
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
      const fallen = Math.floor(170 * Math.min(1, s * 1.5) * (1 - snow)), cols = [P.mustard, P.tomato, P.brown];
      for (let i = 0; i < fallen; i++) { const x = hash(i + 1400) * WORLD, y = groundY(x) + hash(i + 1700) * 12; ctx.fillStyle = cols[i % 3]; ctx.beginPath(); ctx.ellipse(x, y, 4, 2, hash(i) * 3, 0, TAU); ctx.fill(); }
      buried(); walls();
    }
    function walls() {
      for (const [x0, y0, y1] of [[406, 448, 412], [873, 408, 366], [1183, 362, 334]])
        for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++)
          E(x0 + r * 7 + c * 15, y0 - 4 - r * (y0 - y1) / 4, 9, 6, { fill: c ? '#b9ad9a' : '#a2978a', w: 1.8 });
    }
    function buried() {
      const at = (x, d, r, fn) => { ctx.save(); ctx.translate(x, groundY(x) + d); ctx.rotate(r); fn(); ctx.restore(); };
      at(95, 66, 0.3, () => { limb([[-34, 0], [18, 0]], 3, P.mustard); limb([[18, 8], [-26, 8]], 3, P.mustard); shape([[18, -4], [34, -14], [36, 12], [18, 4]], { fill: P.mustard }); });   // trombone
      at(300, 70, -0.4, () => bowler(0, 0, 1, 0));
      at(475, 82, 0.2, () => { limb([[-18, 0], [18, 0]], 5, P.bone); for (const a of [-20, 20]) for (const b of [-4, 4]) E(a, b, 5, 4.5, { fill: P.bone }); });
      at(850, 84, -0.2, () => {                                                                                    // alarm clock, still going
        const r = Math.sin(T * 40) * (T % 9 < 1 ? 2 : 0); ctx.translate(r, 0);
        E(-9, -15, 6, 4, { fill: P.tomato }); E(9, -15, 6, 4, { fill: P.tomato }); E(0, 0, 16, 16, { fill: P.white, w: 2.4 }); brush([[0, 1], [0, -10]], 3); brush([[0, 1], [7, 4]], 3);
      });
      at(1040, 92, 0.25, () => { shape([[-12, -20], [4, -20], [5, 0], [22, 5], [23, 13], [-13, 13]], { fill: P.plum, hatch: { gap: 5, a: 0.5 } }); for (let i = 0; i < 3; i++) brush([[-2, -14 + i * 6], [6, -13 + i * 6]], 2); });   // boot
      at(1240, 88, 0, () => { E(0, 0, 18, 11, { fill: P.pink, w: 2.2 }); brush([[-10, -3], [0, -8], [10, -2], [6, 5], [-3, 2]], 2.4); });   // an ear, listening
    }
    function bowler(x, y, s, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
      shape([[-12, 0], [-13, -10], [-6, -17], [6, -17], [13, -10], [12, 0]], { fill: '#4a3b46', w: 2.2, hatch: { gap: 3.6, angle: 1.2, w: 0.8, a: 0.8 } });
      E(0, 0, 19, 3.6, { fill: '#4a3b46', w: 2.2 }); brush([[-12, -4], [0, -2.5], [12, -4]], 2.6, P.tomato);
      ctx.restore();
    }

    // ---------- trees and the house ----------
    function tree(x, s, f, berries) {
      const y = groundY(x) + 3, sway = Math.sin(T * 0.8 + x) * 3;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      shape([[-10, 4], [-6, -40], [-11, -78], [-5, -80], [0, -58], [4, -86], [10, -84], [7, -44], [13, 4]], { fill: P.brown, w: 2.6, hatch: { gap: 4, angle: 1.4, a: 0.7 } });
      brush([[-8, -74], [-26, -96], [-38 + sway, -102]], 5); brush([[6, -80], [14, -108], [30 + sway, -122]], 5); brush([[-3, -76], [-6, -112], [-2 + sway, -134]], 5);
      E(1, -34, 4, 5.5, { fill: P.dark, w: 1.8 });
      const n = Math.round(24 * (1 - f.season * 1.15)), cols = berries ? [P.moss, P.mustard, P.tomato] : [P.mustard, P.tomato, P.mustard];
      for (let i = 0; i < n; i++) {
        const a = hash(i * 7 + x) * TAU, r = Math.sqrt(hash(i * 3 + x)) * 46;
        E(Math.cos(a) * r - 2 + sway, -112 + Math.sin(a) * r * 0.75, 10, 7, { rot: a, fill: cols[i % 3], w: 1.7 });
      }
      if (f.snow) for (const [a, b] of [[-28, -98], [20, -115], [-4, -130]]) E(a, b, 11, 4, { fill: P.white, w: 1.6 });
      ctx.restore();
    }
    function house(f) {
      const x = 1292, y = groundY(x) + 2;
      ctx.save(); ctx.translate(x, y);
      shape([[-50, 0], [-46, -58], [44, -62], [50, 0]], { sharp: true, fill: P.white, w: 2.6, dots: 0.12 });
      // The chimney is a gramophone. It plays smoke.
      limb([[24, -78], [26, -98], [34, -106]], 6, P.dark);
      shape([[30, -104], [30, -112], [54, -134], [64, -116], [42, -100]], { fill: P.mustard, w: 2.4, hatch: { gap: 4, angle: 0.2, a: 0.6 } }); E(59, -125, 6, 12, { rot: -0.5, fill: P.tomato, w: 2.2 });
      for (let i = 0; i < 4; i++) { const u = (T * 0.18 + i / 4) % 1; ctx.save(); ctx.globalAlpha = 1 - u; E(66 + u * 46, -132 - u * 60 + Math.sin(u * 9 + i) * 6, 6 + u * 10, 5 + u * 8, { fill: P.white, w: 1.8 }); ctx.restore(); }
      shape([[-62, -54], [-38, -96], [38, -98], [60, -58], [0, -50]], { sharp: true, fill: f.snow ? P.white : P.tomato, w: 2.8, hatch: { gap: 6, angle: 0.05, a: f.snow ? 0.15 : 0.5 } });
      B(-12, -38, 22, 38, { fill: P.teal, w: 2.4 }); E(5, -18, 2, 2, { fill: P.mustard, w: 1.2 });
      for (const wx of [-38, 20]) { B(wx, -42, 16, 16, { fill: P.mustard, w: 2.2 }); brush([[wx + 8, -42], [wx + 8, -26]], 1.8); brush([[wx, -34], [wx + 16, -34]], 1.8); }
      ctx.restore();
    }

    // ---------- the gate, the road and the shop ----------
    function gate(f) {
      const { W } = f, y = groundY(100);
      if (W.guests !== 'none') car(-10, y + 2);
      for (const x of [62, 158]) B(x - 5, y - 58, 10, 60, { fill: P.brown, w: 2.4, hatch: { gap: 4, angle: 1.5, a: 0.6 } });
      for (let i = 0; i < 4; i++) B(66, y - 50 + i * 12, 88, 5, { fill: P.bone, w: 1.8 });
      brush([[66, y - 8], [154, y - 48]], 5);
      // Honesty box and crate.
      B(252, y - 26, 46, 5, { fill: P.brown }); B(256, y - 21, 5, 22, { fill: P.brown }); B(288, y - 21, 5, 22, { fill: P.brown });
      B(254, y - 44, 18, 18, { fill: P.tomato, w: 2.2 }); brush([[258, y - 38], [268, y - 38]], 3);
      B(275, y - 36, 22, 10, { fill: P.straw, w: 1.8 });
      const n = Math.min(6, Math.ceil(W.crate / 14)); for (let i = 0; i < n; i++) E(278 + i * 3.4, y - 38 - (i % 2) * 3, 5, 3.5, { fill: i % 2 ? P.bone : '#c79a6b', w: 1.4 });
      ctx.save(); ctx.translate(222, y - 110); ctx.rotate(-0.04); B(-4, 0, 8, 112, { fill: P.brown, w: 2 }); B(-46, -20, 92, 28, { fill: P.mustard, w: 2.4 });
      ctx.font = '17px Chango, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText('FUNGUS', 0, -5); ctx.restore();
      if (W.guests !== 'none') for (let i = 0; i < 3; i++) hippy(318 + i * 34, groundY(330) + 5, i, W.guests === 'teaching');
    }
    function car(x, y) {
      ctx.save(); ctx.translate(x, y);
      shape([[-62, -14], [-60, -40], [-34, -44], [-20, -68], [34, -68], [48, -44], [58, -38], [60, -14]], { sharp: true, fill: P.white, w: 2.8, dots: 0.12 });
      shape([[-28, -46], [-16, -62], [4, -62], [4, -46]], { sharp: true, fill: P.sky }); shape([[9, -46], [9, -62], [30, -62], [40, -46]], { sharp: true, fill: P.sky });
      for (const fx of [-40, 22]) { for (let i = 0; i < 5; i++) E(fx + Math.cos(i * TAU / 5) * 6, -28 + Math.sin(i * TAU / 5) * 6, 4, 4, { fill: P.pink, w: 1.3 }); E(fx, -28, 3, 3, { fill: P.mustard, w: 1.3 }); }
      for (const wx of [-36, 36]) { E(wx, -11, 14, 14, { fill: '#4a4048', w: 2.6 }); E(wx, -11, 6, 6, { fill: P.mustard }); }
      ctx.restore();
    }
    const HIPS = [{ robe: P.plum, hair: P.mustard, skin: P.skin }, { robe: P.teal, hair: '#4a3b30', skin: '#c98d62', shades: 1 }, { robe: P.mustard, hair: '#d9d3c4', skin: P.skin, bun: 1 }];
    function hippy(x, y, i, keen) {
      const h = HIPS[i % 3], b = Math.sin(T * 1.6 + i * 2) * (keen ? 1.8 : 0.8);
      ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1);
      E(0, 0, 19, 5, { fill: P.tomato, w: 2 });
      shape([[-17, 0], [-12, -10], [-9, -30 + b], [9, -30 + b], [13, -10], [18, 0], [0, 3]], { fill: h.robe, w: 2.4, hatch: { gap: 5, angle: 1.3, a: 0.45 } });
      shape([[-11, -30 + b], [-13, -48 + b], [0, -57 + b], [11, -48 + b], [9, -26 + b], [-4, -20 + b]], { fill: h.hair, w: 2.2, hatch: { gap: 3, angle: 1.5, a: 0.5 } });
      if (h.bun) E(-2, -60 + b, 6, 6, { fill: h.hair, w: 2 });
      E(3, -42 + b, 8, 9, { fill: h.skin, w: 2 }); E(12, -41 + b, 5.5, 4, { fill: P.nose, w: 1.8 });
      if (h.shades) { E(6, -46 + b, 5, 4, { fill: INK }); } else { brush([[2, -46 + b], [6, -44 + b], [9, -46 + b]], 2.4); }
      brush([[4, -35 + b], [8, -33 + b], [11, -36 + b]], 2);
      for (let k = 0; k < 5; k++) E(-6 + k * 3.4, -26 + Math.sin(k / 4 * Math.PI) * 7 + b, 2, 2, { fill: k % 2 ? P.mustard : P.tomato, w: 1 });
      ctx.restore();
    }

    // ---------- compost ----------
    function bin(x, y, w) {
      for (let i = 0; i < 5; i++) B(x - w / 2 + i * (w - 10) / 4, y - 52 + (i % 2) * 4, 10, 54, { fill: mix(P.brown, P.straw, 0.35), w: 2, off: 1.6 });
    }
    function mound(x, y, w, h, col, speck, wet) {
      if (h < 3) return;
      const pts = [[x - w / 2, y + 2]]; for (let i = 1; i < 8; i++) { const u = i / 8; pts.push([x - w / 2 + u * w, y - h * Math.pow(Math.sin(u * Math.PI), 0.65) - hash(i + 3) * 5]); } pts.push([x + w / 2, y + 2]);
      shape(pts, { fill: col, w: 2.8, hatch: { gap: wet ? 4 : 6, angle: 0.5, a: 0.45 } });
      for (let i = 0; i < 26; i++) {
        const u = 0.1 + hash(i * 5 + 1) * 0.8, v = hash(i * 9 + 2), top = h * Math.pow(Math.sin(u * Math.PI), 0.65), c = speck(i);
        if (c && top > 6) E(x - w / 2 + u * w, y - 3 - v * (top - 5), 5, 2.8, { rot: hash(i) * 3, fill: c, w: 1.2, j: 0.3 });
      }
    }
    function rails(x, y, w) { for (let i = 0; i < 2; i++) B(x - w / 2 - 4, y - 24 + i * 13, w + 8, 9, { fill: P.straw, w: 2.2, hatch: { gap: 7, angle: 0.04, a: 0.4 } }); }
    function heap(f) {
      const { W, M } = f, x = 520, y = groundY(x), h = W.heap, d = M.done(h), hot = Math.max(0, (h.T - 32) / 35);
      bin(x, y, 112);
      mound(x, y, 104, h.loads ? 22 + h.loads * 6.6 * (1 - 0.3 * d) : 0, mix(P.straw, P.dark, 0.25 + d * 1.1), i => hash(i + 60) < d * 1.7 ? null : [P.mustard, P.moss, P.tomato, P.moss][i % 4], M.moisture(h) > 0.62);
      rails(x, y, 112);
      for (let i = 0; i < Math.round(hot * 7); i++) {        // steam, in curls
        const u = (T * 0.32 + i * 0.37) % 1, sx = x - 38 + (i * 29) % 78, sy = y - 24 - h.loads * 5 - u * 88;
        ctx.save(); ctx.globalAlpha = 0.85 * (1 - u);
        brush([[sx, sy + 26], [sx + 8, sy + 17], [sx - 5, sy + 8], [sx + 6, sy], [sx + 12, sy + 6]], 5.5, P.white); brush([[sx, sy + 26], [sx + 8, sy + 17], [sx - 5, sy + 8], [sx + 6, sy], [sx + 12, sy + 6]], 1.6);
        ctx.restore();
      }
    }
    function bay(f) {
      const { W, birdOnFork } = f, x = 700, y = groundY(x), c = W.bay.compost;
      bin(x, y, 100);
      mound(x, y, 92, 14 + Math.min(12, c) * 2.6, P.dark, i => i % 5 ? null : P.straw, true);
      const n = Math.min(8, Math.floor(W.bay.worms / 3));
      for (let i = 0; i < n; i++) worm(x - 34 + i * 9.6, y - 16 - Math.min(12, c) * 1.6 + (i % 3) * 5, i);
      rails(x, y, 100);
      if (!f.forkInHand) pitchfork(646, groundY(646) + 6, 0.06);
      // Fence, for hecklers.
      for (const px of [788, 822, 856]) B(px - 4, groundY(px) - 46, 8, 50, { fill: P.bone, w: 2.2, hatch: { gap: 4, angle: 1.5, a: 0.4 } });
      for (const d of [34, 18]) B(784, y - d, 76, 4, { fill: P.bone, w: 1.7 });
      barrow(598, y);
      if (W.owned.bath) { limb([[572, y], [572, y - 24]], 5, P.slate); shape([[552, y - 32], [592, y - 32], [582, y - 22], [562, y - 22]], { fill: P.slate, w: 2.2 }); E(572, y - 32, 20, 3.6, { fill: P.sky, w: 1.8 }); }
      if (W.owned.stage) {
        B(752, y - 15, 34, 16, { fill: P.plum, w: 2.4 }); for (let i = 0; i < 4; i++) shape([[752 + i * 8.5, y - 15], [760.5 + i * 8.5, y - 15], [756 + i * 8.5, y - 8]], { fill: P.mustard, w: 1.4 });
        brush([[781, y - 15], [781, y - 36]], 2); E(780, y - 38, 3, 3.4, { fill: P.slate, w: 1.5 });
      }
    }
    function worm(x, y, i) {
      const s = Math.sin(T * 3 + i * 1.7) * 2.6;
      limb([[x, y + 6], [x + s, y], [x - s, y - 6], [x + s + 1, y - 11]], 3.4, P.pink);
      ctx.fillStyle = INK; ctx.fillRect(x + s, y - 12, 1.4, 1.8); ctx.fillRect(x + s + 2.4, y - 12, 1.4, 1.8);
      if (i % 4 === 1) { ctx.fillStyle = INK; ctx.fillRect(x + s - 3.4, y - 16, 9, 1.7); ctx.fillRect(x + s - 1.4, y - 21, 5, 5); }   // the odd top hat
    }
    function barrow(x, y) {
      limb([[x + 10, y - 16], [x + 32, y - 21]], 2.4, P.brown); brush([[x + 10, y - 12], [x + 13, y]], 4);
      shape([[x - 24, y - 30], [x + 18, y - 28], [x + 11, y - 11], [x - 14, y - 11]], { sharp: true, fill: P.teal, w: 2.4, hatch: { gap: 5, a: 0.45 } });
      E(x - 19, y - 6, 7, 7, { fill: P.dark, w: 2.4 }); E(x - 19, y - 6, 2, 2, { fill: P.mustard, w: 1 });
    }
    function pitchfork(x, y, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      limb([[0, -14], [0, -60]], 2.6, P.brown); brush([[-6, -62], [0, -63], [6, -62]], 5);
      brush([[-6, 0], [-6, -13], [6, -13], [6, 0]], 2.6); brush([[0, 0], [0, -14]], 2.4);
      ctx.restore();
    }

    // ---------- the mushroom shed ----------
    function shed(f) {
      const { W, M } = f, x = 1048, y = groundY(x) + 2, w = 206, h = 118;
      const arch = Array.from({ length: 15 }, (_, i) => { const a = Math.PI - i / 14 * Math.PI; return [x + Math.cos(a) * w / 2, y - Math.pow(Math.sin(a), 0.75) * h]; });
      shape(arch, { fill: '#efe0b4', w: 3, off: 2.5, sharp: true }); ctx.save(); ctx.clip(trace(arch, true, true));
      ctx.fillStyle = mix('#cdb07c', '#7e9c8c', W.humid); ctx.globalAlpha = 0.45; ctx.fillRect(x - w, y - h, w * 2, h); ctx.globalAlpha = 1;
      for (let i = 0; i < Math.round(W.humid * 34); i++) { ctx.fillStyle = 'rgba(255,250,240,.75)'; ctx.beginPath(); ctx.arc(x - 100 + hash(i) * 200, y - ((hash(i + 9) * 110 + T * 5) % 112), 1.6, 0, TAU); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.translate(x, y - h - 9); B(-70, -13, 140, 25, { fill: P.plum, w: 2.6 }); ctx.font = '14px Chango, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = P.mustard; ctx.fillText('THE SPORAGE', 0, 0.5); ctx.restore();
      B(x - 98, y - 24, 196, 6, { fill: P.brown, w: 2 }); for (const d of [-90, -30, 30, 90]) B(x + d - 3, y - 18, 6, 18, { fill: P.brown, w: 1.8 });
      W.beds.forEach((b, i) => bed(b, x - 63 + i * 63, y - 25, M, i));
    }
    function cap(x, y, r, kind, up, droop, face) {
      const col = droop > 0.4 ? '#9b7d62' : kind === 'oyster' ? '#dcd6d8' : '#c98f5a';
      limb([[x, y], [x + Math.sin(T * 2 + x) * 1.2, y - up]], r * 0.55, P.bone);
      const tx = x + Math.sin(T * 2 + x) * 1.2, k = 1 - droop * 0.3;
      if (kind === 'oyster') shape([[tx - r, y - up + droop * r * 0.6], [tx - r * 0.7, y - up - r * 0.6 * k], [tx + r * 0.4, y - up - r * 0.7 * k], [tx + r * 1.25, y - up - r * 0.1 + droop * r], [tx + r * 0.4, y - up + r * 0.25]], { fill: col, w: 1.9, off: 1 });
      else shape([[tx - r, y - up + 1], [tx - r * 0.85, y - up - r * 0.8 * k], [tx, y - up - r * 1.15 * k], [tx + r * 0.85, y - up - r * 0.8 * k], [tx + r, y - up + 1], [tx, y - up + r * 0.25]], { fill: col, w: 1.9, off: 1 });
      if (face) { ctx.fillStyle = INK; ctx.fillRect(tx - 3, y - up - r * 0.35, 1.7, 2.4); ctx.fillRect(tx + 2, y - up - r * 0.35, 1.7, 2.4); brush([[tx - 2.5, y - up + 0.6], [tx, y - up + 2], [tx + 2.8, y - up + 0.6]], 1.3); }
    }
    function bed(b, x, y, M, i) {
      B(x - 25, y - 15, 50, 16, { fill: b ? (b.kind === 'oyster' ? P.straw : P.dark) : '#c8b48a', w: 2.2, hatch: b ? { gap: 4, angle: b.kind === 'oyster' ? 0.3 : 0.9, a: 0.55 } : null });
      if (!b) return;
      const g = Math.min(1, b.grown / M.bedNeeds(b)), ready = M.bedReady(b), droop = Math.max(0, Math.min(1, (b.over - 5) / 7));
      ctx.save(); ctx.globalAlpha = Math.min(0.85, b.flush ? 0.8 : g * 1.1);       // white mycelium creeping through
      for (let k = 0; k < 7; k++) brush([[x - 21 + k * 7, y - 3], [x - 18 + k * 7, y - 8], [x - 22 + k * 7, y - 13]], 2.6, P.white);
      ctx.restore();
      const size = Math.max(0, (g - 0.55) / 0.45);
      if (size > 0.05) for (let k = 0; k < 4; k++) {        // when they're ripe they do a chorus line
        const hop = ready && droop < 0.3 ? Math.max(0, Math.sin(T * 6 + k * Math.PI / 2)) * 5 : 0;
        cap(x - 18 + k * 12, y - 14 - hop, (4 + (k % 2) * 1.6) * (0.35 + 0.75 * size), b.kind, (7 + (k % 2) * 6) * size + 2, droop, ready);
        if (hop > 0.5) { brush([[x - 20 + k * 12, y - 14 - hop], [x - 24 + k * 12, y - 12]], 1.8); brush([[x - 16 + k * 12, y - 14 - hop], [x - 12 + k * 12, y - 15 - hop]], 1.8); }
      }
    }
    function nestbox(f) {
      if (!f.W.owned.box) return;
      const x = 893, y = groundY(893) - 74; B(x - 12, y - 20, 24, 26, { fill: P.mustard, w: 2.2 }); shape([[x - 17, y - 18], [x, y - 34], [x + 17, y - 18]], { sharp: true, fill: P.tomato, w: 2.4 }); E(x, y - 9, 5, 5, { fill: INK });
      B(x + 14, y - 8, 28, 10, { fill: P.white, w: 1.4 }); ctx.font = '700 7px "Patrick Hand SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; ctx.fillText('NO PETS', x + 28, y - 2.5);
    }

    // ---------- the man ----------
    // pose: idle, walk, dig, laugh, groan, hold, point. pt = 0..1 through the pose.
    function man(m) {
      const y = groundY(m.x) + 2, walk = m.pose === 'walk', ph = m.phase || 0, laugh = m.pose === 'laugh', breathe = Math.sin(T * 2) * 0.6;
      const bend = m.pose === 'dig' ? Math.sin(Math.min(1, m.pt) * Math.PI) : 0, sh = laugh ? Math.sin(T * 26) * 1.6 : 0;
      ctx.save(); ctx.translate(m.x, y); ctx.scale(m.face, 1);
      for (const [d, k] of [[Math.PI, -1], [0, 1]]) {          // legs and enormous boots
        const st = walk ? Math.sin(ph + d) * 13 : k * 7, up = walk ? Math.max(0, Math.cos(ph + d)) * 8 : 0;
        shape([[k * 5 - 6, -32], [k * 5 + 6, -32], [st + 9, -9 - up], [st - 9, -9 - up]], { sharp: true, fill: P.plum, w: 2.2, hatch: { gap: 4, angle: 1.4, a: 0.45 } });
        if (k > 0) { B(st * 0.5 + 0, -24 - up * 0.5, 7, 7, { fill: P.mustard, w: 1.4 }); }
        shape([[st - 9, -11 - up], [st + 4, -12 - up], [st + 19, -8 - up], [st + 21, -1 - up], [st - 10, 0 - up]], { fill: P.brown, w: 2.4 }); brush([[st - 10, 0 - up], [st + 5, 1 - up], [st + 21, -1 - up]], 3.6);
      }
      ctx.translate(sh, breathe); ctx.translate(0, -30); ctx.rotate(bend * 0.55 - (laugh ? 0.12 : 0)); ctx.translate(0, 30);
      const armB = m.pose === 'dig' ? [[-2, -52], [10, -42], [24, -38 + bend * 8]] : [[-6, -52], [-14, -42], [-11, -30]];
      limb(armB, 6.5, P.teal); E(...armB[2], 4.4, 4, { fill: P.skin });
      const body = shape([[-13, -28], [-15, -42], [-9, -57], [8, -57], [14, -42], [13, -28], [0, -25]], { fill: P.white, w: 2.6 });
      ctx.save(); ctx.clip(body); ctx.fillStyle = P.teal; for (let i = 0; i < 4; i++) ctx.fillRect(-20, -55 + i * 8, 40, 4.4); ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke(body);
      // head
      ctx.save(); ctx.translate(2, -56); ctx.rotate(laugh ? -0.28 + sh * 0.03 : m.pose === 'groan' ? 0.3 : m.up ? -0.16 : 0); ctx.translate(-2, 56);
      shape([[-9, -60], [-15, -66], [-12, -76], [-3, -76], [-2, -58]], { fill: P.bone, w: 2, hatch: { gap: 3, angle: 1.1, a: 0.5 } });
      E(2, -65, 11, 11.5, { fill: P.skin, w: 2.4 });
      shape([[-9, -64], [-10, -48], [-3, -36], [5, -31], [9, -40], [15, -50], [13, -58], [4, -56]], { fill: P.bone, w: 2.4 });
      for (let i = 0; i < 5; i++) brush([[-6 + i * 4, -54 + (i % 2) * 2], [-4 + i * 3.4, -46], [0 + i * 2, -39 + Math.abs(i - 2) * 2]], 1.7);
      if (laugh) E(9, -53, 5, 4.6 + Math.abs(sh), { fill: P.tomato, w: 2 }); else if (m.pose === 'groan') brush([[5, -52], [9, -54], [13, -51]], 2.4);
      for (const ex of [4, 11]) {
        if (laugh || m.pose === 'groan') { brush([[ex - 3, -67], [ex, laugh ? -70 : -65], [ex + 3, -67]], 2.4); continue; }
        E(ex, -69, 3.6, 4, { fill: P.white, w: 1.5, j: 0.2 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + 1, -68.4 - (m.up ? 1.2 : 0), 1.5, 0, TAU); ctx.fill();
        brush([[ex - 3.6, -70], [ex, -71.4], [ex + 3.6, -70]], 2.2);
      }
      brush([[0, -74], [4, -76.5], [8, -74.5]], 3); brush([[10, -75], [13, -76], [16, -74]], 3);
      E(15.5, -62, 7.4, 6.2, { fill: P.nose, w: 2.3 }); brush([[14, -65], [17, -66]], 2, P.white);
      bowler(1, -76, 1, -0.07);
      ctx.restore();
      // front arm
      if (m.pose === 'hold') { limb([[6, -52], [22, -50], [38, -48]], 6.5, P.teal); shape([[36, -50], [48, -52], [55, -50], [48, -45], [37, -45]], { fill: P.skin, w: 2 }); }
      else if (m.pose === 'dig') { const a = bend; ctx.save(); ctx.translate(26, -34 + a * 6); ctx.rotate(-0.9 + a * 0.5); pitchfork(0, 34, 0); ctx.restore(); limb([[6, -52], [18, -46], [28, -36 + a * 8]], 6.5, P.teal); E(28, -36 + a * 8, 4.6, 4.2, { fill: P.skin }); }
      else if (m.pose === 'groan') { limb([[6, -50], [18, -46], [14, -60]], 6.5, P.teal); E(13, -65, 6, 5.4, { fill: P.skin, w: 2 }); }
      else if (laugh) { limb([[6, -50], [17, -42], [9, -36]], 6.5, P.teal); E(9, -36, 4.8, 4.4, { fill: P.skin }); }
      else if (m.pose === 'point') { limb([[6, -52], [19, -50], [30, -60]], 6.5, P.teal); E(32, -62, 4.6, 4.2, { fill: P.skin }); }
      else { const s = walk ? Math.sin(ph) * 9 : 0; limb([[7, -52], [13 + s * 0.5, -42], [11 + s, -31]], 6.5, P.teal); E(11 + s, -30, 4.6, 4.2, { fill: P.skin }); }
      ctx.restore();
    }

    // ---------- the robin ----------
    // b: x, y (feet), face, talk 0..1, wing 0..1, tilt, fly, hop, lids 0..1
    function robin(b, s = 1) {
      ctx.save(); ctx.translate(b.x, b.y - (b.hop || 0)); ctx.scale(b.face * s, s);
      const flap = b.fly ? Math.sin(T * 34) : 0;
      if (!b.fly) for (const lx of [-2, 4]) {                 // legs, in spats
        brush([[lx, -6], [lx + 0.6, -1]], 1.5); shape([[lx - 1.6, -3.4], [lx + 2.4, -3.4], [lx + 5, 0], [lx - 1.6, 0]], { sharp: true, fill: P.white, w: 0.9, j: 0.1, off: 0.3 });
        ctx.fillStyle = INK; ctx.fillRect(lx + 0.4, -2.2, 0.8, 0.8);
      }
      ctx.rotate((b.fly ? 0.25 : 0) + (b.tilt || 0));
      const o = { w: 1.3, j: 0.22, off: 0.6 };
      shape([[-9, -13], [-20, -19], [-22, -15], [-10, -8]], { ...o, sharp: true, fill: P.bird, hatch: { gap: 2, angle: 0.4, w: 0.5 } });
      shape([[-11, -13], [-7, -21], [0, -27], [8, -25], [12, -16], [8, -6], [0, -4], [-8, -7]], { ...o, fill: P.bird, hatch: { gap: 2.2, angle: 0.9, w: 0.5, a: 0.7 } });
      shape([[-3, -6], [2, -9], [9, -9], [7, -5.5], [1, -4]], { ...o, w: 0, fill: P.white });
      shape([[0, -29], [7, -31.5], [13, -27], [14, -19], [11, -11], [4, -9], [-1, -14], [-1, -22]], { ...o, w: 1, fill: P.robin });
      // cap of the head
      shape([[-3, -24], [-2, -31], [4, -35], [11, -32], [10, -29.5], [5, -30.5], [1, -26]], { ...o, fill: P.bird, hatch: { gap: 2, angle: 1.2, w: 0.5 } });
      // face: one heavy-lidded eye, one eyebrow with opinions
      E(6.6, -26, 3.2, 3.5, { fill: P.white, w: 1, j: 0.1, off: 0.2 }); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(7.8, -25.4, 1.5, 0, TAU); ctx.fill();
      const lid = b.lids ?? 0.45; if (lid > 0) { ctx.save(); ctx.clip(trace(oval(6.6, -26, 3.3, 3.6), true)); ctx.fillStyle = P.robin; ctx.fillRect(2, -31, 10, 1.4 + lid * 6); ctx.restore(); brush([[3.4, -28.2 + lid * 4], [6.6, -28.6 + lid * 4], [9.8, -28.2 + lid * 4]], 1); }
      const br = b.brow || 0; brush([[2.6, -30.2 - br], [6.4, -32 - br * 1.6], [10.6, -30.4 + br * 0.4]], 2.1);
      const op = (b.talk || 0) * 3.4;
      shape([[12, -26.5], [19.5, -25.4 - op * 0.5], [12.4, -23.6]], { ...o, sharp: true, fill: P.mustard, w: 1.1 });
      if (op > 0.3) shape([[12, -23.8], [18, -23.2 + op], [12, -21.8]], { ...o, sharp: true, fill: P.mustard, w: 1.1 });
      // bow tie
      shape([[9, -18], [4.6, -20.4], [4.6, -15.4]], { ...o, sharp: true, fill: P.plum, w: 0.9 }); shape([[9, -18], [13.6, -20.2], [13.4, -15.6]], { ...o, sharp: true, fill: P.plum, w: 0.9 }); E(9, -18, 1.2, 1.3, { fill: P.mustard, w: 0.7, j: 0.05, off: 0 });
      // wing
      ctx.save(); ctx.translate(-2, -18); ctx.rotate(b.fly ? -1.2 + flap * 1.1 : -(b.wing || 0) * 2.3);
      shape([[2, -2], [-5, -1], [-13, 5], [-14, 8], [-5, 8.5], [2, 4]], { ...o, fill: mix(P.bird, P.dark, 0.22), hatch: { gap: 2, angle: 0.5, w: 0.5 } });
      ctx.restore(); ctx.restore();
    }

    // ---------- weather and noises ----------
    function weather(f) {
      if (f.W.raining > 0 && !f.snow) {
        ctx.beginPath(); for (let i = 0; i < 90; i++) { const u = (hash(i) + T * (1.4 + hash(i + 4) * 0.5)) % 1, x = hash(i + 200) * (f.viewW + 80) - u * 60, y = u * 560 - 20; ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 17); }
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.6; ctx.stroke(); ctx.globalAlpha = 1;
      }
      const n = f.snow ? 70 : f.season > 0.86 ? 26 : 0;
      for (let i = 0; i < n; i++) { const u = (hash(i) + T * (0.06 + hash(i + 4) * 0.05)) % 1; ctx.fillStyle = P.white; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc((hash(i + 50) * f.viewW + Math.sin(T + i) * 14 + f.viewW) % f.viewW, u * 560 - 10, 2 + hash(i + 8) * 2.6, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (!f.snow && f.season < 0.75) for (let i = 0; i < 7; i++) { const u = (hash(i) + T * 0.07) % 1; ctx.save(); ctx.translate((hash(i + 3) * 1.3 - u * 0.3) * f.viewW, u * 460 - 10); ctx.rotate(T * 2 + i); E(0, 0, 6, 3.6, { fill: i % 2 ? P.mustard : P.tomato, w: 1.4 }); ctx.restore(); }
    }
    function spotlight(x, y, r, vw, a) {
      ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.rect(-10, -10, vw + 20, VIEW_H + 20); ctx.ellipse(x, y, r, r * 0.92, 0, 0, TAU, true); ctx.fillStyle = 'rgba(38,22,34,.62)'; ctx.fill('evenodd');
      ctx.fillStyle = dots; ctx.globalAlpha = a * 0.5; ctx.fill('evenodd'); ctx.restore();
    }

    // f: everything about this frame. cam {x, y, z} is the world point in the middle of the screen, and the zoom.
    function frame(f, scale) {
      T = f.t; boil = f.still ? 0 : Math.floor(T * 6) % 4; sid = 0;
      const { cam, viewW } = f; f.camX = cam.x - viewW / 2; f.zoomed = cam.z > 1.25;
      ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.lineJoin = 'round';
      // The background zooms a little less than the foreground.
      const bz = 1 + (cam.z - 1) * 0.35;
      ctx.save(); ctx.translate(viewW / 2, 200); ctx.scale(bz, bz); ctx.translate(-viewW / 2, -200); sky(f); hills(f); ctx.restore();
      ctx.save(); ctx.translate(viewW / 2, VIEW_H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
      tree(20, 1, f, true); tree(352, 0.9, f); tree(893, 1.05, f, true); tree(1200, 0.85, f);
      ground(f); house(f); gate(f); heap(f); shed(f); bay(f); nestbox(f);
      man(f.man); robin(f.bird, 1);
      for (const q of f.floats) { ctx.globalAlpha = Math.min(1, (q.life - q.t) * 2.5); letters(q.text, q.x, q.y - q.t * 24, q.size / cam.z, { fill: q.col || P.mustard, shade: INK, rot: q.rot || 0, edge: 0.3 }); ctx.globalAlpha = 1; }
      ctx.restore();
      weather(f);
      if (f.spot > 0.01) { const x = (f.bird.x - cam.x) * cam.z + viewW / 2, y = (f.bird.y - 14 - cam.y) * cam.z + VIEW_H / 2; spotlight(x, y, 150, viewW, f.spot); }
      if (f.title) {
        ctx.font = '100px Chango, "Arial Black", sans-serif';
        const s = Math.min(92, 100 * (viewW - 70) / ctx.measureText('TOUGH CROWD').width);
        letters('TOUGH CROWD', viewW / 2, 148, s, { arch: 34, fill: P.tomato, shade: P.mustard });
      }
      if (f.banner) { ctx.font = '100px Chango, "Arial Black", sans-serif'; letters(f.banner, viewW / 2, 146, Math.min(60, 100 * (viewW - 70) / ctx.measureText(f.banner).width), { arch: 18, fill: P.mustard, shade: P.tomato }); }
    }
    // For icons: just the robin on a printed sunburst.
    function portrait(size) {
      ctx.setTransform(size / 100, 0, 0, size / 100, 0, 0); T = 0; boil = 0; sid = 0;
      ctx.fillStyle = '#f7d57c'; ctx.fillRect(0, 0, 100, 100); ctx.fillStyle = P.mustard;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, L = [], R = []; for (let r = 0; r <= 90; r += 15) { L.push([50 + Math.cos(a + r * 0.008) * r, 52 + Math.sin(a + r * 0.008) * r]); R.unshift([50 + Math.cos(a + 0.26 + r * 0.008) * r, 52 + Math.sin(a + 0.26 + r * 0.008) * r]); } ctx.fill(trace([...L, ...R], true, true)); }
      shape([[-10, 84], [30, 80], [70, 81], [110, 85], [110, 110], [-10, 110]], { fill: P.dark, w: 1.6 });
      robin({ x: 49, y: 84, face: 1, talk: 1, wing: 0.75, brow: 1, lids: 0.3 }, 2.05);
    }
    return { frame, portrait };
  }

  root.Art = { create, groundY, VIEW_H, WORLD, P, INK, PAPER };
})(window);
