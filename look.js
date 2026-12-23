/* How the demos look: a dark machine room with metal cabinets, fibre cables, lasers and beads of light.
   Everything is painted on the demo's canvas. Nothing here decides what happens, it only draws it. */
const createLook = (ctx) => {
  const LIT = "#3fe9ff", WARM = "#ffc24a", ALERT = "#ff4f6d", EDGE = "#a9b4ff", TEXT = "#eef0ff";
  const rgba = (hex, a) => `rgb(${parseInt(hex.slice(1, 3), 16)} ${parseInt(hex.slice(3, 5), 16)} ${parseInt(hex.slice(5, 7), 16)} / ${a})`;
  const TURN = Math.PI * 2;

  /* ---------- small pictures that are painted once and stamped many times ---------- */
  const stamps = new Map();
  function stamp(key, size, paint) {
    if (!stamps.has(key)) {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const g = c.getContext("2d"); g.translate(size / 2, size / 2); paint(g, size / 2); stamps.set(key, c);
    }
    return stamps.get(key);
  }
  const glowOf = (color) => stamp("glow" + color, 128, (g, r) => {
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, rgba(color, 0.9)); f.addColorStop(0.25, rgba(color, 0.42)); f.addColorStop(0.6, rgba(color, 0.1)); f.addColorStop(1, rgba(color, 0));
    g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2);
  });
  /* A glass bead lit from inside: bright core, coloured body, dark edge, one reflection. */
  const beadOf = (color) => stamp("bead" + color, 128, (g, half) => {
    const r = half - 2, f = g.createRadialGradient(-r * 0.12, -r * 0.12, 0, 0, 0, r);
    f.addColorStop(0, "#fff"); f.addColorStop(0.24, "#fff"); f.addColorStop(0.46, color); f.addColorStop(0.8, rgba(color, 0.72)); f.addColorStop(1, "#0a0e2c");
    g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TURN); g.fill();
    g.strokeStyle = rgba(color, 0.95); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r - 1.5, 0, TURN); g.stroke();
    g.strokeStyle = "rgb(255 255 255 / .85)"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.arc(0, 0, r * 0.72, -2.5, -1.7); g.stroke();
  });
  function glow(x, y, rx, ry, color, alpha) {
    const old = ctx.globalAlpha; ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = old * alpha;
    ctx.drawImage(glowOf(color), x - rx, y - ry, rx * 2, ry * 2);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = old;
  }
  /* A streak of light that fades out behind something moving. */
  function trail(x, y, angle, length, r, color, alpha) {
    if (length < r) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.beginPath(); ctx.rect(-length, -r * 2, length, r * 4); ctx.clip();
    glow(0, 0, length, r * 1.5, color, alpha); ctx.restore();
  }

  function bead(x, y, r, color, { vx = 0, vy = 0, bad = false, clock = 0 } = {}) {
    if (r < 0.5) return;
    const c = bad ? ALERT : color, speed = Math.hypot(vx, vy);
    if (speed > 60) trail(x, y, Math.atan2(vy, vx), Math.min(r * 8, speed * 0.11), r, c, 0.75);
    glow(x, y, r * 2.3, r * 2.3, c, 0.55);
    ctx.drawImage(beadOf(c), x - r, y - r, r * 2, r * 2);
    if (!bad) return;
    const k = r * 0.42; ctx.lineCap = "round"; ctx.strokeStyle = "#3a0614"; ctx.lineWidth = Math.max(1.8, r * 0.24);
    ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke();
    ctx.strokeStyle = rgba(ALERT, 0.9); ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = clock * 2 + (i * TURN) / 3; ctx.moveTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); ctx.arc(x, y, r * 1.5, a, a + 1.2); }
    ctx.stroke();
  }

  /* ---------- the room ---------- */
  let room = null;
  function build(W, H, dpr) {
    room = document.createElement("canvas"); room.width = W * dpr; room.height = H * dpr;
    const g = room.getContext("2d"); g.scale(dpr, dpr);
    const far = H * 0.56, sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#04061a"); sky.addColorStop(0.55, "#0a0f33"); sky.addColorStop(0.57, "#0b1036"); sky.addColorStop(1, "#03050f");
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    /* rows of cabinets fading into the distance, on both sides */
    for (let k = 0; k < 9; k++) for (const side of [-1, 1]) {
      const near = 1 - k / 9, x = W / 2 + side * W * (0.09 + 0.52 * near ** 1.7), w = W * 0.05 * near, h = H * (0.16 + 0.62 * near ** 1.5);
      g.fillStyle = `rgb(${20 + k * 2} ${26 + k * 2} ${70 + k * 3} / .5)`; g.fillRect(x - w / 2, far - h * 0.62, w, h);
      for (let i = 0; i < 9; i++) { g.fillStyle = rgba((i * 7 + k * 3) % 5 ? "#3fe9ff" : "#9a86ff", 0.05 + 0.13 * near); g.fillRect(x - w * 0.32, far - h * 0.56 + (h * 0.9 * i) / 9, w * (0.2 + ((i * 5 + k) % 4) * 0.12), Math.max(1, 1.6 * near)); }
    }
    const haze = g.createRadialGradient(W / 2, far, 0, W / 2, far, W * 0.5);
    haze.addColorStop(0, "rgb(108 92 255 / .3)"); haze.addColorStop(0.5, "rgb(63 120 255 / .09)"); haze.addColorStop(1, "transparent");
    g.fillStyle = haze; g.fillRect(0, 0, W, H);
    /* the polished floor */
    g.lineWidth = 1;
    for (let k = -14; k <= 14; k++) {
      const f = g.createLinearGradient(0, far, 0, H); f.addColorStop(0, "rgb(120 140 255 / 0)"); f.addColorStop(1, "rgb(120 140 255 / .2)");
      g.strokeStyle = f; g.beginPath(); g.moveTo(W / 2 + k * W * 0.018, far); g.lineTo(W / 2 + k * W * 0.13, H); g.stroke();
    }
    for (let k = 1; k <= 9; k++) { const t = (k / 9) ** 2.1; g.strokeStyle = `rgb(120 140 255 / ${0.04 + t * 0.16})`; g.beginPath(); g.moveTo(0, far + (H - far) * t); g.lineTo(W, far + (H - far) * t); g.stroke(); }
    const dim = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, W * 0.72);
    dim.addColorStop(0, "transparent"); dim.addColorStop(1, "rgb(2 3 12 / .7)"); g.fillStyle = dim; g.fillRect(0, 0, W, H);
  }
  const backdrop = (W, H) => { if (room) ctx.drawImage(room, 0, 0, W, H); };

  /* ---------- rails and cables ---------- */
  function stroke(x1, y1, x2, y2, color, width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  /* A steel rail with a shine along the top and a strip of light underneath. */
  function rail({ x1, y1, x2, y2 }) {
    const long = Math.hypot(x2 - x1, y2 - y1) || 1; let nx = -(y2 - y1) / long, ny = (x2 - x1) / long;
    if (ny > 0 || (ny === 0 && nx > 0)) { nx = -nx; ny = -ny; }
    const shifted = (d, color, w) => stroke(x1 + nx * d, y1 + ny * d, x2 + nx * d, y2 + ny * d, color, w);
    ctx.lineCap = "round"; shifted(0, "#070a22", 10); shifted(0, "#39427c", 8); shifted(0.8, "#6d78bd", 4.5); shifted(2, "#dfe4ff", 1.3); shifted(-2.4, "#141a44", 2);
    ctx.globalCompositeOperation = "lighter"; shifted(-4.5, rgba(LIT, 0.1), 7); shifted(-4, rgba(LIT, 0.6), 1.2); ctx.globalCompositeOperation = "source-over";
  }
  function fibre(a, b, on = true, color = "#7f8dff") {
    ctx.lineCap = "round";
    if (!on) { ctx.setLineDash([3, 8]); stroke(a.x, a.y, b.x, b.y, rgba(EDGE, 0.3), 1.5); ctx.setLineDash([]); return; }
    stroke(a.x, a.y, b.x, b.y, "rgb(4 6 22 / .8)", 6);
    ctx.globalCompositeOperation = "lighter"; stroke(a.x, a.y, b.x, b.y, rgba(color, 0.16), 7); stroke(a.x, a.y, b.x, b.y, rgba(color, 0.75), 1.6); ctx.globalCompositeOperation = "source-over";
  }
  /* A pulse of light inside a cable, t from 0 to 1. */
  function pulse(a, b, t, color, r) {
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, angle = Math.atan2(b.y - a.y, b.x - a.x);
    trail(x, y, angle, Math.min(r * 9, Math.hypot(b.x - a.x, b.y - a.y) * t), r * 1.1, color, 0.9);
    glow(x, y, r * 2.4, r * 2.4, color, 0.8); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, TURN); ctx.fill();
  }
  /* A laser between two emitters. */
  function laser(x1, y1, x2, y2, color, power = 1) {
    ctx.lineCap = "round";
    if (power > 0.02) {
      ctx.globalCompositeOperation = "lighter"; stroke(x1, y1, x2, y2, rgba(color, 0.14 * power), 15); stroke(x1, y1, x2, y2, rgba(color, 0.4 * power), 6); ctx.globalCompositeOperation = "source-over";
      stroke(x1, y1, x2, y2, `rgb(255 255 255 / ${0.9 * power})`, 2);
    }
    for (const [x, y] of [[x1, y1], [x2, y2]]) {
      const f = ctx.createLinearGradient(x - 9, 0, x + 9, 0); f.addColorStop(0, "#20285e"); f.addColorStop(0.4, "#aab3ea"); f.addColorStop(1, "#171d48");
      ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(x - 9, y - 5, 18, 10, 3); ctx.fill(); ctx.fillStyle = color; ctx.fillRect(x - 3, y - 1.5, 6, 3);
    }
  }

  /* ---------- cabinets ---------- */
  function face(points, from, to, y1, y2) {
    const f = ctx.createLinearGradient(0, y1, 0, y2); f.addColorStop(0, from); f.addColorStop(1, to);
    ctx.fillStyle = f; ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
  }
  function shell(x, y, w, h, light) {
    const l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2, d = w * 0.17, e = w * 0.12;
    glow(x + d / 2, b + 2, w * 0.95, h * 0.2, light, 0.4);
    face([[l, t], [l + d, t - e], [r + d, t - e], [r, t]], "#8f9ad8", "#4a549c", t - e, t);
    face([[r, t], [r + d, t - e], [r + d, b - e], [r, b]], "#262e69", "#090c26", t, b);
    face([[l, t], [r, t], [r, b], [l, b]], "#2f3775", "#0e1336", t, b);
    ctx.lineWidth = 1; ctx.strokeStyle = rgba(EDGE, 0.75); ctx.beginPath(); ctx.moveTo(l, b); ctx.lineTo(l, t); ctx.lineTo(r, t); ctx.lineTo(r + d, t - e); ctx.stroke();
    ctx.strokeStyle = rgba(EDGE, 0.28); ctx.beginPath(); ctx.moveTo(l, t); ctx.lineTo(l + d, t - e); ctx.lineTo(r + d, t - e); ctx.lineTo(r + d, b - e); ctx.lineTo(r, b); ctx.lineTo(l, b); ctx.moveTo(r, t); ctx.lineTo(r, b); ctx.stroke();
    ctx.fillStyle = "#05071c"; ctx.beginPath(); ctx.roundRect(l + w * 0.08, t + h * 0.08, w * 0.84, h * 0.84, w * 0.04); ctx.fill();
  }
  const lamp = (x, y, r, color, bright) => { ctx.fillStyle = rgba(color, 0.25 + bright * 0.75); ctx.beginPath(); ctx.arc(x, y, r, 0, TURN); ctx.fill(); if (bright > 0.4) glow(x, y, r * 4, r * 4, color, bright * 0.7); };
  const flicker = (clock, k) => 0.55 + 0.45 * Math.sin(clock * (1.6 + (k % 3) * 0.7) + k * 2.4);
  const levelColor = (fill) => (fill > 1 ? ALERT : fill > 0.85 ? WARM : LIT);
  const bar = (x, y, w, h, color, on) => { ctx.fillStyle = on ? color : "#1b2152"; ctx.fillRect(x, y, w, h); if (on) glow(x + w / 2, y + h / 2, w * 0.75, h * 2.6, color, 0.5); };

  /* What is on the front of each kind of cabinet. x, y is the top left of the panel, w and h its size. */
  const PANELS = {
    server(x, y, w, h, o) {
      const rows = 5, gap = h / rows, lit = Math.min(rows, Math.ceil(o.fill * rows));
      for (let k = 0; k < rows; k++) {
        const yy = y + gap * k, on = k >= rows - lit, c = levelColor(o.fill);
        const f = ctx.createLinearGradient(0, yy, 0, yy + gap); f.addColorStop(0, "#343c78"); f.addColorStop(0.15, "#1a204c"); f.addColorStop(1, "#0e1230");
        ctx.fillStyle = f; ctx.fillRect(x, yy + 1, w, gap - 2);
        lamp(x + w * 0.09, yy + gap / 2, Math.max(1, w * 0.03), o.fill > 1 ? ALERT : "#c6ff4a", flicker(o.clock, k));
        bar(x + w * 0.2, yy + gap / 2 - 1, w * 0.42, 2, c, on);
        ctx.fillStyle = "#04061a"; for (let i = 0; i < 4; i++) ctx.fillRect(x + w * (0.7 + i * 0.065), yy + gap * 0.25, w * 0.03, gap * 0.5);
      }
    },
    ports(x, y, w, h, o) {
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
        const px = x + w * (0.05 + k * 0.24), py = y + h * (0.08 + i * 0.32); ctx.fillStyle = "#1f2659"; ctx.fillRect(px, py, w * 0.18, h * 0.2); ctx.fillStyle = "#03040f"; ctx.fillRect(px + w * 0.03, py + h * 0.05, w * 0.12, h * 0.15);
        lamp(px + w * 0.09, py - h * 0.005, Math.max(0.8, w * 0.022), (i + k) % 3 ? LIT : "#c6ff4a", flicker(o.clock * 1.3, i * 4 + k));
      }
    },
    memory(x, y, w, h, o) {
      for (let k = 0; k < 4; k++) {
        const px = x + w * (0.04 + k * 0.245), f = ctx.createLinearGradient(px, 0, px + w * 0.18, 0); f.addColorStop(0, "#4d58a4"); f.addColorStop(1, "#1d2354"); ctx.fillStyle = f; ctx.fillRect(px, y + h * 0.12, w * 0.18, h * 0.84);
        ctx.fillStyle = "#070a20"; for (let i = 0; i < 3; i++) ctx.fillRect(px + w * 0.035, y + h * (0.24 + i * 0.24), w * 0.11, h * 0.16);
        const bad = k < (o.spoiled ?? 0); bar(px, y + h * 0.04, w * 0.18, Math.max(2, h * 0.06), bad ? ALERT : o.light, true);
      }
    },
    slots(x, y, w, h, o) {
      for (let i = 0; i < 4; i++) {
        const py = y + h * (0.03 + i * 0.25); ctx.fillStyle = "#171d49"; ctx.fillRect(x, py, w, h * 0.19);
        for (let k = 0; k < 4; k++) { const t = (k / 4 + o.clock * 0.16 + i * 0.09) % 1; ctx.fillStyle = rgba(o.light, 0.3 + 0.7 * t); ctx.fillRect(x + w * t * 0.86, py + h * 0.05, w * 0.12, h * 0.09); }
      }
    },
    chip(x, y, w, h, o) {
      const cx = x + w / 2, cy = y + h / 2, s = w * 0.27, beat = 0.75 + 0.25 * Math.sin(o.clock * 2.2);
      ctx.strokeStyle = rgba(o.light, 0.55); ctx.lineWidth = 1;
      for (let k = -1; k <= 1; k++) { const q = k * s * 0.62; ctx.beginPath(); ctx.moveTo(x, cy + q * 1.5); ctx.lineTo(cx - s * 1.35, cy + q); ctx.lineTo(cx + s * 1.35, cy + q); ctx.lineTo(x + w, cy + q * 1.5); ctx.moveTo(cx + q * 1.5, y); ctx.lineTo(cx + q, cy - s * 1.35); ctx.lineTo(cx + q, cy + s * 1.35); ctx.lineTo(cx + q * 1.5, y + h); ctx.stroke(); }
      const f = ctx.createLinearGradient(cx - s, cy - s, cx + s, cy + s); f.addColorStop(0, "#c8cef5"); f.addColorStop(0.45, "#5b66b0"); f.addColorStop(1, "#1d2457");
      ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(cx - s, cy - s, s * 2, s * 2, s * 0.18); ctx.fill();
      ctx.fillStyle = "#04061a"; ctx.beginPath(); ctx.roundRect(cx - s * 0.72, cy - s * 0.72, s * 1.44, s * 1.44, s * 0.12); ctx.fill();
      glow(cx, cy, s * 1.9, s * 1.9, o.light, beat); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, s * 0.24, 0, TURN); ctx.fill();
      ctx.strokeStyle = o.light; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, s * 0.5, o.clock * 1.4, o.clock * 1.4 + 4.2); ctx.stroke();
    },
    screen(x, y, w, h, o) {
      ctx.fillStyle = rgba(o.light, 0.08); ctx.fillRect(x, y, w, h);
      [0.62, 0.86, 0.5, 0.74, 0.3].forEach((long, i) => { ctx.fillStyle = rgba(o.light, i === 4 ? 0.5 + 0.5 * Math.sin(o.clock * 3) ** 2 : 0.7); ctx.fillRect(x + w * 0.08, y + h * (0.12 + i * 0.18), w * long * 0.95, Math.max(1.5, h * 0.05)); });
      glow(x + w / 2, y + h / 2, w * 0.8, h * 0.8, o.light, 0.22);
    },
    parcel(x, y, w, h, o) {
      const f = ctx.createLinearGradient(x, y, x + w, y + h); f.addColorStop(0, "#4a5499"); f.addColorStop(1, "#151a43"); ctx.fillStyle = f; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#070a20"; ctx.fillRect(x + w * 0.4, y, w * 0.2, h); ctx.fillRect(x, y + h * 0.42, w, h * 0.16);
      ctx.fillStyle = "#0b1030"; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * 0.2, 0, TURN); ctx.fill(); lamp(x + w / 2, y + h / 2, w * 0.09, o.light, 1);
    },
    keys(x, y, w, h, o) {
      for (let i = 0; i < 9; i++) { const on = (i * 5 + Math.floor(o.clock * 0.8)) % 4 === 0; ctx.fillStyle = on ? rgba(o.light, 0.85) : "#262e68"; ctx.beginPath(); ctx.roundRect(x + w * (0.04 + (i % 3) * 0.33), y + h * (0.04 + Math.floor(i / 3) * 0.33), w * 0.26, h * 0.26, w * 0.04); ctx.fill(); }
    },
    scanner(x, y, w, h, o) {
      ctx.fillStyle = rgba(o.light, 0.07); ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = rgba(o.light, 0.22); ctx.lineWidth = 1; ctx.beginPath(); for (let k = 1; k < 5; k++) { ctx.moveTo(x + (w * k) / 5, y); ctx.lineTo(x + (w * k) / 5, y + h); ctx.moveTo(x, y + (h * k) / 5); ctx.lineTo(x + w, y + (h * k) / 5); } ctx.stroke();
      const yy = y + h * (0.5 + 0.44 * Math.sin(o.clock * 1.8)); bar(x, yy, w, 2, o.light, true);
    },
    lens(x, y, w, h, o) {
      const cx = x + w / 2, cy = y + h / 2; for (const [r, c] of [[0.46, "#7d88cc"], [0.4, "#151a42"], [0.31, "#3d478c"], [0.27, "#04061a"]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, w * r, 0, TURN); ctx.fill(); }
      const a = o.clock * 0.7; lamp(cx + Math.cos(a) * w * 0.08, cy + Math.sin(a) * w * 0.05, w * 0.1, o.light, 1); ctx.fillStyle = "rgb(255 255 255 / .6)"; ctx.beginPath(); ctx.arc(cx - w * 0.12, cy - w * 0.13, w * 0.035, 0, TURN); ctx.fill();
    },
    /* an open chamber: the bead being worked on floats in it */
    bay(x, y, w, h, o) {
      const cx = x + w / 2, cy = y + h / 2, f = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.6); f.addColorStop(0, rgba(o.light, o.busy ? 0.4 : 0.12)); f.addColorStop(1, "rgb(4 6 26 / .2)");
      ctx.fillStyle = f; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = rgba(o.light, o.busy ? 0.9 : 0.35); ctx.lineWidth = 1.5; const k = w * 0.2;
      ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = cx + sx * w * 0.44, py = cy + sy * h * 0.44; ctx.moveTo(px - sx * k, py); ctx.lineTo(px, py); ctx.lineTo(px, py - sy * k); } ctx.stroke();
      if (o.progress === undefined) return;
      ctx.strokeStyle = rgba(o.light, 0.2); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, w * 0.36, 0, TURN); ctx.stroke();
      ctx.strokeStyle = o.light; ctx.beginPath(); ctx.arc(cx, cy, w * 0.36, -Math.PI / 2, -Math.PI / 2 + o.progress * TURN); ctx.stroke();
    }
  };

  /* Storage: a stack of steel drums with rings of light. */
  function drum(x, y, z, o) {
    const w = z * 0.92, ry = z * 0.13, top = y - z / 2 + ry * 0.6, body = z - ry * 1.4, rings = 4;
    glow(x, y + z / 2, w * 0.8, z * 0.2, o.light, 0.4);
    const f = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); f.addColorStop(0, "#1a2050"); f.addColorStop(0.24, "#8e98d8"); f.addColorStop(0.42, "#434d92"); f.addColorStop(0.8, "#151a42"); f.addColorStop(1, "#3a4384");
    ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(x, top + body, w / 2, ry, 0, 0, Math.PI); ctx.lineTo(x - w / 2, top); ctx.ellipse(x, top, w / 2, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
    for (let k = 0; k < rings; k++) {
      const yy = top + (body * (k + 0.85)) / rings, on = o.fill === undefined || k >= rings - Math.ceil(Math.min(1, o.fill) * rings), c = o.fill === undefined ? o.light : levelColor(o.fill);
      ctx.strokeStyle = "#04061a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, yy, w / 2, ry, 0, 0.05, Math.PI - 0.05); ctx.stroke();
      ctx.strokeStyle = on ? c : "#252c63"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(x, yy, w / 2 - 1, ry, 0, 0.05, Math.PI - 0.05); ctx.stroke(); if (on) glow(x, yy + ry * 0.8, w * 0.55, ry * 1.5, c, 0.4);
    }
    const lid = ctx.createLinearGradient(x - w / 2, top - ry, x + w / 2, top + ry); lid.addColorStop(0, "#c3caf4"); lid.addColorStop(0.5, "#6a75bd"); lid.addColorStop(1, "#353e80");
    ctx.fillStyle = lid; ctx.beginPath(); ctx.ellipse(x, top, w / 2, ry, 0, 0, TURN); ctx.fill(); ctx.fillStyle = "#0b1030"; ctx.beginPath(); ctx.ellipse(x, top, w * 0.3, ry * 0.55, 0, 0, TURN); ctx.fill(); glow(x, top, w * 0.3, ry * 0.8, o.light, 0.9);
  }
  /* The outside world: a globe of light above a projector. */
  function hologram(x, y, z, o) {
    const r = z * 0.4, cy = y - z * 0.08, base = y + z * 0.44;
    const cone = ctx.createLinearGradient(0, base, 0, cy); cone.addColorStop(0, rgba(o.light, 0.4)); cone.addColorStop(1, rgba(o.light, 0)); ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(x - z * 0.13, base); ctx.lineTo(x - r, cy); ctx.lineTo(x + r, cy); ctx.lineTo(x + z * 0.13, base); ctx.fill();
    ctx.fillStyle = "#6670b5"; ctx.beginPath(); ctx.ellipse(x, base, z * 0.3, z * 0.08, 0, 0, TURN); ctx.fill(); ctx.fillStyle = "#0b1030"; ctx.beginPath(); ctx.ellipse(x, base - 1, z * 0.2, z * 0.045, 0, 0, TURN); ctx.fill(); glow(x, base, z * 0.35, z * 0.12, o.light, 0.8);
    glow(x, cy, r * 1.5, r * 1.5, o.light, 0.35); ctx.strokeStyle = rgba(o.light, 0.85); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, cy, r, 0, TURN); ctx.stroke();
    ctx.strokeStyle = rgba(o.light, 0.45); for (let k = 0; k < 4; k++) { const w = Math.abs(Math.cos(o.clock * 0.5 + (k * Math.PI) / 4)) * r; ctx.beginPath(); ctx.ellipse(x, cy, w, r, 0, 0, TURN); ctx.stroke(); }
    for (const v of [-0.5, 0, 0.5]) { const w = Math.sqrt(1 - v * v) * r; ctx.beginPath(); ctx.ellipse(x, cy + v * r, w, w * 0.18, 0, 0, TURN); ctx.stroke(); }
  }
  /* A part that is not there yet: only its outline, in light. */
  function outline(x, y, z) {
    const w = z * 0.9, d = w * 0.17, e = w * 0.12, l = x - w / 2, t = y - w / 2;
    ctx.fillStyle = "rgb(120 140 255 / .06)"; ctx.fillRect(l, t, w, w); ctx.strokeStyle = rgba(EDGE, 0.5); ctx.lineWidth = 1.2; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.rect(l, t, w, w); ctx.moveTo(l, t); ctx.lineTo(l + d, t - e); ctx.lineTo(l + w + d, t - e); ctx.lineTo(l + w + d, t + w - e); ctx.lineTo(l + w, t + w); ctx.moveTo(l + w, t); ctx.lineTo(l + w + d, t - e); ctx.stroke(); ctx.setLineDash([]);
  }
  /* One machine, centred on x, y and z pixels tall. kind is a panel above, "drum" or "globe". */
  function machine(x, y, z, { kind, on = true, bad = false, copies = 1, light = LIT, fill, clock = 0, ...rest }) {
    if (!on) { outline(x, y, z); return; }
    const o = { ...rest, clock, fill, light: bad ? ALERT : light };
    if (bad || fill > 1) glow(x, y, z * 1.15, z * 1.15, ALERT, 0.6);
    for (let k = Math.min(3, copies) - 1; k >= 0; k--) {
      const cx = x + k * z * 0.12, cy = y - k * z * 0.12;
      if (kind === "drum") drum(cx, cy, z, o);
      else if (kind === "globe") hologram(cx, cy, z, o);
      else { const w = z * 0.9; shell(cx, cy, w, w, fill > 1 ? ALERT : o.light); if (k === 0) PANELS[kind](cx - w * 0.38, cy - w * 0.38, w * 0.76, w * 0.76, { fill: 0.3, ...o, fill: fill ?? 0.3 }); }
    }
  }

  /* ---------- gates and cameras ---------- */
  function post(x, top, bottom, color) {
    const f = ctx.createLinearGradient(x - 6, 0, x + 6, 0); f.addColorStop(0, "#1a2050"); f.addColorStop(0.35, "#aeb7ee"); f.addColorStop(0.6, "#4b559c"); f.addColorStop(1, "#11163a");
    ctx.fillStyle = f; ctx.beginPath(); ctx.roundRect(x - 6, top, 12, bottom - top, 3); ctx.fill();
    ctx.lineCap = "round"; stroke(x, top + 12, x, Math.max(top + 12, bottom - 10), rgba(color, 0.3), 6); stroke(x, top + 12, x, Math.max(top + 12, bottom - 10), color, 1.6);
  }
  /* A walk-through scanner: two posts, a beam across the top and a curtain of light. */
  function gate(x, w, top, floorAt, state, clock) {
    const color = state === "no" ? ALERT : state === "ok" ? "#c6ff4a" : LIT, l = x - w / 2, r = x + w / 2, power = state === "idle" ? 0.16 : 0.42;
    const f = ctx.createLinearGradient(0, top, 0, floorAt(x)); f.addColorStop(0, rgba(color, power * 1.5)); f.addColorStop(1, rgba(color, power * 0.3));
    ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(l, top); ctx.lineTo(r, top); ctx.lineTo(r, floorAt(r) - 4); ctx.lineTo(l, floorAt(l) - 4); ctx.fill();
    ctx.strokeStyle = rgba(color, 0.22); ctx.lineWidth = 1; ctx.beginPath(); for (let k = 1; k < 7; k++) { const px = l + (w * k) / 7; ctx.moveTo(px, top); ctx.lineTo(px, floorAt(px) - 5); } ctx.stroke();
    const sweep = top + 14 + (floorAt(x) - top - 28) * (0.5 + 0.5 * Math.sin(clock * 1.7 + x)); bar(l + 6, sweep, w - 12, 1.5, color, true);
    post(l, top, floorAt(l) - 3, color); post(r, top, floorAt(r) - 3, color);
    const m = ctx.createLinearGradient(0, top - 12, 0, top + 6); m.addColorStop(0, "#c3caf4"); m.addColorStop(0.35, "#5a65ae"); m.addColorStop(1, "#141a44"); ctx.fillStyle = m; ctx.beginPath(); ctx.roundRect(l - 9, top - 12, w + 18, 18, 4); ctx.fill();
    bar(x - w * 0.25, top - 4, w * 0.5, 2.5, color, true); if (state === "no") glow(x, (top + floorAt(x)) / 2, w, floorAt(x) - top, ALERT, 0.6);
  }
  /* A camera on the ceiling that looks at one spot and lights it with a cone. */
  function camera(x, top, w, floor, eye, state, clock) {
    const color = state === "caught" ? ALERT : LIT, r = Math.min(w * 0.23, (floor - top) * 0.17), cy = top + r * 1.35, power = state === "idle" ? 0.2 : 0.42;
    const f = ctx.createLinearGradient(0, cy, 0, floor); f.addColorStop(0, rgba(color, power * 1.4)); f.addColorStop(1, rgba(color, power * 0.25));
    ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(x - r * 0.5, cy); ctx.lineTo(x + r * 0.5, cy); ctx.lineTo(x + w * 0.5, floor); ctx.lineTo(x - w * 0.5, floor); ctx.fill();
    const t = 0.5 + 0.5 * Math.sin(clock * 1.9 + x), yy = cy + r + (floor - cy - r) * t, half = r * 0.5 + (w * 0.5 - r * 0.5) * ((yy - cy) / (floor - cy)); bar(x - half, yy, half * 2, 1.2, color, true);
    post(x, top - 40, top, color);
    const m = ctx.createLinearGradient(0, top, 0, top + r * 2.7); m.addColorStop(0, "#bcc4f2"); m.addColorStop(0.18, "#5c67b1"); m.addColorStop(0.7, "#232a62"); m.addColorStop(1, "#0c1032");
    ctx.fillStyle = m; ctx.beginPath(); ctx.roundRect(x - r * 1.9, top, r * 3.8, r * 2.7, r * 0.45); ctx.fill(); ctx.strokeStyle = rgba(EDGE, 0.6); ctx.lineWidth = 1; ctx.stroke();
    for (const [k, c] of [[1.12, "#8b95d6"], [1, "#11163b"], [0.82, "#39438a"], [0.72, "#03040f"]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, cy, r * k, 0, TURN); ctx.fill(); }
    const ex = x + Math.cos(eye) * r * 0.24, ey = cy + Math.sin(eye) * r * 0.24; ctx.strokeStyle = rgba(color, 0.7); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ex, ey, r * 0.42, 0, TURN); ctx.stroke(); lamp(ex, ey, r * 0.24, color, 1);
    ctx.strokeStyle = "rgb(255 255 255 / .55)"; ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.beginPath(); ctx.arc(x, cy, r * 0.6, -2.5, -1.8); ctx.stroke();
    for (const s of [-1, 1]) lamp(x + s * r * 1.5, top + r * 0.5, Math.max(1.2, r * 0.09), s > 0 ? "#c6ff4a" : color, flicker(clock, s + 3));
  }

  /* ---------- data cells, glass and text ---------- */
  const tile = () => stamp("tile", 64, (g, r) => {
    const f = g.createLinearGradient(0, -r, 0, r); f.addColorStop(0, "#46509a"); f.addColorStop(0.2, "#272e68"); f.addColorStop(1, "#10153a");
    g.fillStyle = f; g.beginPath(); g.roundRect(-r + 2, -r + 2, r * 2 - 4, r * 2 - 4, 9); g.fill(); g.strokeStyle = "rgb(169 180 255 / .35)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#070a22"; g.beginPath(); g.roundRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1, 5); g.fill();
  });
  function cell(x, y, z, color, heat) {
    ctx.drawImage(tile(), x - z / 2, y - z / 2, z, z);
    if (heat <= 0) return;
    ctx.globalAlpha = heat; ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x - z * 0.3, y - z * 0.3, z * 0.6, z * 0.6, 2); ctx.fill(); ctx.globalAlpha = 1; glow(x, y, z * 1.2, z * 1.2, color, heat * 0.8);
  }
  function glass(l, t, r, b) {
    const f = ctx.createLinearGradient(l, 0, r, 0); f.addColorStop(0, "rgb(140 160 255 / .2)"); f.addColorStop(0.2, "rgb(140 160 255 / .04)"); f.addColorStop(0.85, "rgb(140 160 255 / .04)"); f.addColorStop(1, "rgb(140 160 255 / .16)");
    ctx.fillStyle = f; ctx.fillRect(l, t, r - l, b - t); ctx.fillStyle = "rgb(255 255 255 / .1)"; ctx.fillRect(l + (r - l) * 0.12, t + 8, 3, Math.max(0, b - t - 20));
  }
  function text(words, x, y, size, color = TEXT, plate = false) {
    ctx.font = `600 ${size}px Saira, system-ui, sans-serif`; ctx.textAlign = "center";
    if (plate) { const w = ctx.measureText(words).width + 10; ctx.fillStyle = "rgb(4 6 24 / .82)"; ctx.beginPath(); ctx.roundRect(x - w / 2, y - size, w, size + 6, 4); ctx.fill(); }
    ctx.fillStyle = color; ctx.fillText(words, x, y);
  }

  return { build, backdrop, bead, glow, rail, fibre, pulse, laser, machine, gate, camera, cell, glass, text, levelColor, rgba };
};
