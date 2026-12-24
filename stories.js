/* Three demos that tell a story step by step: the AI log analyst, the RAG engine and the automated code review.
   Three more scenes are only shown small on the page: QuickCorrect, the multi-agent toolkit and the platform from the experience section.
   A scene is drawn only from the time in the story, so it can jump to any step and always looks the same there.
   Everything on screen is written in advance. No model is called. */
const createStories = ({ ctx, look, colors }) => {
  const { text: TEXT, lit: LIT, alert: ALERT } = colors, LIME = "#c6ff4a", VIOLET = "#9a86ff", WARM = "#ffc24a", MUTED = "#abb3da", TURN = Math.PI * 2;
  const PLAIN = "Saira, system-ui, sans-serif", CODE = "ui-monospace, Menlo, Consolas, monospace";
  const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => { const c = clamp(v); return c * c * (3 - 2 * c); }, mix = (a, b, t) => a + (b - a) * t;
  let W = 0, H = 0, wide = true, clock = 0;

  /* steps: what the visitor reads, and how many seconds each one takes.
     draw(at, p) gets the current step (-1 before the start) and p(step, from, to): how far that part of a step is, 0 to 1. */
  function story(steps, layout, draw) {
    const starts = []; let total = 0;
    for (const s of steps) { starts.push(total); total += s.takes; }
    const stepAt = (t) => (t < 0 ? -1 : starts.findLastIndex((s) => t >= s));
    return {
      steps, starts, total, stepAt,
      layout(w, h) { W = w; H = h; wide = w >= 560; layout(); },
      draw(t, now) { clock = now; draw(stepAt(t), (k, from = 0, to = 1) => clamp(((t - starts[k]) / steps[k].takes - from) / (to - from))); }
    };
  }

  /* ---------- shared pieces ---------- */
  function write(words, x, y, size, color = TEXT, { weight = 500, font = PLAIN, align = "left" } = {}) {
    ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(words, x, y);
    return ctx.measureText(words).width;
  }
  function wrap(words, width, size, weight) {
    ctx.font = `${weight} ${size}px ${PLAIN}`;
    const rows = [""];
    for (const word of words.split(" ")) {
      const longer = rows.at(-1) ? `${rows.at(-1)} ${word}` : word;
      if (rows.at(-1) && ctx.measureText(longer).width > width) rows.push(word); else rows[rows.length - 1] = longer;
    }
    return rows;
  }
  /* Text that is typed letter by letter. Returns the y of the line after it. */
  function typed(words, x, y, width, size, p, color = TEXT, weight = 500) {
    const rows = wrap(words, width, size, weight), high = size * 1.45; let left = Math.round(words.length * p);
    for (const [i, row] of rows.entries()) {
      if (left <= 0) break;
      const long = write(row.slice(0, left), x, y + i * high, size, color, { weight });
      if (left < row.length || (i === rows.length - 1 && p < 1)) { ctx.fillStyle = LIT; ctx.fillRect(x + long + 3, y + i * high - size * 0.8, 2, size); }
      left -= row.length + 1;
    }
    return y + rows.length * high;
  }
  const faded = (alpha, paint) => { if (alpha <= 0) return; const old = ctx.globalAlpha; ctx.globalAlpha = old * Math.min(1, alpha); paint(); ctx.globalAlpha = old; };
  function box(x, y, w, h, fill, edge, r = 6) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  /* A floating screen. Returns the space inside it and the size of its text. */
  function screen({ x, y, w, h }, title, light = LIT) {
    look.glow(x + w / 2, y + h / 2, w * 0.72, h * 0.72, light, 0.16);
    const f = ctx.createLinearGradient(0, y, 0, y + h); f.addColorStop(0, "rgb(24 32 88 / .93)"); f.addColorStop(1, "rgb(7 10 34 / .95)");
    box(x, y, w, h, f, look.rgba(light, 0.45), 8);
    const beam = y + 6 + ((clock * 34) % Math.max(1, h - 12)); ctx.fillStyle = look.rgba(light, 0.07); ctx.fillRect(x + 1, beam, w - 2, 5);
    ctx.strokeStyle = light; ctx.lineWidth = 2; const k = Math.min(16, w * 0.05); ctx.beginPath();
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { ctx.moveTo(cx + sx * k, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * k); }
    ctx.stroke();
    const size = Math.max(11.5, Math.min(16, w * 0.041)), pad = size * (wide ? 1.2 : 0.9);
    write(title, x + pad, y + pad + size * 0.75, size * 0.92, MUTED, { weight: 600 });
    ctx.fillStyle = look.rgba(light, 0.25); ctx.fillRect(x + pad, y + pad + size * 1.35, w - pad * 2, 1);
    const top = y + pad + size * 1.35;
    return { x: x + pad, y: top + size * 0.7, w: w - pad * 2, h: y + h - pad * 0.8 - top - size * 0.7, size };
  }
  function tick(x, y, r, p, color = LIME) {
    if (p <= 0) return;
    const pop = p < 1 ? 1 + Math.sin(p * Math.PI) * 0.35 : 1; look.glow(x, y, r * 2.4, r * 2.4, color, 0.5 * p);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r * pop * ease(p * 2), 0, TURN); ctx.fill();
    if (p < 0.4) return;
    ctx.strokeStyle = "#0a1600"; ctx.lineWidth = Math.max(1.6, r * 0.26); ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(x - r * 0.45, y + r * 0.02); ctx.lineTo(x - r * 0.1, y + r * 0.38); ctx.lineTo(x + r * 0.48, y - r * 0.34); ctx.stroke();
  }
  function tag(words, x, y, size, color, p = 1) {
    ctx.font = `650 ${size}px ${PLAIN}`; const w = ctx.measureText(words).width + size * 1.2;
    faded(p * 3, () => { box(x, y - size * 1.1, w, size * 1.65, look.rgba(color, 0.18), color, 4); write(words, x + size * 0.6, y + size * 0.1, size, color, { weight: 650 }); });
    return w;
  }
  const flowing = (a, b, count, speed, color, r) => { for (let i = 0; i < count; i++) look.pulse(a, b, (clock * speed + i / count) % 1, color, r); };
  function label(name, x, y, z, color = TEXT) { const size = wide ? 14 : 11; look.text(name, x, y + z / 2 + size + (wide ? 6 : 4), size, color, true); }
  /* The sound of a voice as bars. part is how much of it has been spoken. */
  function voice(x, y, w, h, color, seed, part) {
    const n = Math.floor(w / (wide ? 7 : 5)), step = w / n;
    for (let i = 0; i < n * part; i++) {
      const high = h * (0.16 + 0.84 * Math.abs(Math.sin(i * 0.9 + seed) * Math.sin(i * 0.37 + seed * 2.1))) * (0.8 + 0.2 * Math.sin(clock * 5 + i));
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x + i * step, y - high / 2, step * 0.55, high, 2); ctx.fill();
    }
  }
  const waiting = (at, room) => { if (at < 0) write("Ready.", room.x, room.y + room.size, room.size, MUTED); };

  /* ---------- AI log analyst ---------- */
  const night = { nodes: [], ai: {}, panel: {}, z: 60 };
  const NAMES = ["Orders", "Export", "Login", "Search"], ERRORS = [1, 9, 0, 2], SICK = 1;
  const LOGS = [["Orders", "saved"], ["Export", "timeout"], ["Login", "ok"], ["Search", "slow"], ["Export", "timeout"], ["Orders", "saved"], ["Export", "timeout"], ["Login", "ok"], ["Export", "timeout"], ["Search", "ok"], ["Export", "timeout"], ["Orders", "retry"]];
  const SOURCE = ["void nightlyExport() {", "  rows = table.readAll();", "  for (row : rows)", "    file.write(row);", "}"], CULPRIT = 1;
  function layoutLogs() {
    const area = wide ? { w: W * 0.5, h: H } : { w: W, h: H * 0.47 };
    night.z = wide ? Math.min(72, W * 0.085, H * 0.19) : Math.min(46, W * 0.13, H * 0.145);
    night.nodes = NAMES.map((name, i) => ({ name, x: area.w * (wide ? 0.15 : 0.12) + (i % 2) * area.w * (wide ? 0.27 : 0.25), y: area.h * (wide ? 0.27 : 0.22) + Math.floor(i / 2) * area.h * (wide ? 0.42 : 0.47) }));
    night.ai = { x: area.w * (wide ? 0.81 : 0.8), y: area.h * (wide ? 0.48 : 0.44) };
    night.panel = wide ? { x: W * 0.53, y: H * 0.06, w: W * 0.45, h: H * 0.88 } : { x: 8, y: H * 0.49, w: W - 16, h: H * 0.49 };
  }
  /* Errors over the days: flat, then up right after the release. */
  function sinceRelease(r, top, bottom, p) {
    if (p <= 0 || bottom - top < 40) return;
    const size = r.size * 0.88, floor = bottom - size * 1.6, at = 0.56, rise = (u) => (u < at ? 0.08 + 0.05 * Math.sin(u * 61) * Math.sin(u * 23) : mix(0.1, 0.86, ease((u - at) / 0.16)) + 0.07 * Math.sin(u * 61) * Math.sin(u * 23)), y = (u) => mix(floor, top, rise(u));
    ctx.fillStyle = "rgb(120 140 255 / .3)"; ctx.fillRect(r.x, floor, r.w, 1);
    ctx.setLineDash([4, 5]); ctx.strokeStyle = WARM; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(r.x + r.w * at, top); ctx.lineTo(r.x + r.w * at, floor); ctx.stroke(); ctx.setLineDash([]);
    write("Last release", r.x + r.w * at, floor + size * 1.35, size, WARM, { weight: 600, align: "center" }); write("Errors", r.x, floor + size * 1.35, size, MUTED);
    for (const [from, to, color] of [[0, at, LIT], [at, 1, ALERT]]) {
      if (p <= from) continue;
      for (const [w, a] of [[7, 0.18], [2.2, 1]]) { ctx.strokeStyle = look.rgba(color, a); ctx.lineWidth = w; ctx.lineJoin = "round"; ctx.beginPath(); for (let u = from; u <= Math.min(to, p); u += 0.01) ctx.lineTo(r.x + r.w * u, y(u)); ctx.stroke(); }
    }
    look.bead(r.x + r.w * p, y(p), wide ? 5 : 4, p > at ? ALERT : LIT, { clock });
  }
  const nightPages = [
    (p) => {
      const r = screen(night.panel, "Logs, last few hours"), high = r.size * 1.55, fit = Math.floor(r.h / high), shown = Math.floor(LOGS.length * p(0));
      LOGS.slice(Math.max(0, shown - fit), shown).forEach(([name, what], i) => {
        const y = r.y + r.size + i * high, bad = what === "timeout", size = r.size * 0.92;
        const minute = 20 + (Math.max(0, shown - fit) + i) * 11;
        write(`0${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`, r.x, y, size, "#7f89bd", { font: CODE });
        write(name, r.x + r.w * 0.34, y, size, TEXT, { font: CODE }); write(what, r.x + r.w * 0.68, y, size, bad ? "#ff8ba0" : MUTED, { font: CODE, weight: bad ? 700 : 500 });
      });
    },
    (p) => {
      const r = screen(night.panel, "Errors a minute", p(1, 0.5) > 0 ? ALERT : LIT), high = r.h / NAMES.length;
      NAMES.forEach((name, i) => {
        const y = r.y + high * (i + 0.5), grown = ease(p(1, i * 0.06, 0.6 + i * 0.06)), from = r.x + r.w * 0.27, room = r.w * 0.6, sick = i === SICK, color = sick ? ALERT : LIT;
        write(name, r.x, y + r.size * 0.35, r.size, TEXT, { weight: 600 }); box(from, y - r.size * 0.65, room, r.size * 1.3, "rgb(120 140 255 / .12)", "", 4);
        const w = Math.max(3, (room * ERRORS[i] * grown) / 10); box(from, y - r.size * 0.65, w, r.size * 1.3, color, "", 4); look.glow(from + w / 2, y, w * 0.7, r.size * 1.4, color, 0.4);
        write(String(Math.round(ERRORS[i] * grown)), r.x + r.w, y + r.size * 0.4, r.size * 1.1, sick ? "#ff8ba0" : TEXT, { weight: 700, align: "right" });
      });
      if (p(1, 0.62) > 0) faded(p(1, 0.62, 0.75), () => write("Critical", r.x + r.w * 0.27 + r.size * 0.7, r.y + high * (SICK + 0.5) + r.size * 0.34, r.size, "#2b0510", { weight: 750 }));
    },
    (p) => {
      const r = screen(night.panel, "The code named in the error"), high = Math.min(r.size * 2.7, r.h / SOURCE.length), size = wide ? r.size * 1.05 : r.size * 0.95, found = p(2, 0.62, 0.78), beam = found > 0 ? CULPRIT : mix(-0.4, SOURCE.length - 0.6, 1 - Math.abs(1 - 2 * p(2, 0.05, 0.62)));
      const rowY = (i) => r.y + high * (i + 0.5);
      if (found > 0) { box(r.x - 4, rowY(CULPRIT) - high * 0.46, r.w + 8, high * 0.92, look.rgba(ALERT, 0.24 * found), look.rgba(ALERT, found), 4); look.glow(r.x + r.w / 2, rowY(CULPRIT), r.w * 0.6, high, ALERT, 0.4 * found); }
      SOURCE.forEach((row, i) => write(row, r.x + 4, rowY(i) + r.size * 0.32, size, i === CULPRIT && found > 0 ? "#ffd5dc" : "#c7cef6", { font: CODE, weight: i === CULPRIT && found > 0 ? 700 : 500 }));
      if (found <= 0) look.laser(r.x, rowY(beam), r.x + r.w, rowY(beam), LIT, 0.7);
    },
    (p) => {
      const r = screen(night.panel, "What went wrong"), size = r.size * 1.16;
      const after = typed("The export times out because it reads the whole table. It started after the last release.", r.x, r.y + size * 1.1, r.w, size, p(3, 0.04, 0.6), TEXT, 550);
      sinceRelease(r, after + size * 0.4, r.y + r.h, p(3, 0.5, 0.9));
    },
    (p) => {
      const r = screen(night.panel, "Ticket", WARM), inn = ease(p(4, 0, 0.25)), y = r.y + (1 - inn) * 26;
      faded(inn, () => {
        write("Nightly export times out", r.x, y + r.size * 1.1, r.size * 1.14, TEXT, { weight: 700 }); tag("Critical", r.x, y + r.size * 3, r.size * 0.88, "#ff8ba0");
        ["Error logs attached", "Line of code attached", "Likely cause attached"].forEach((what, i) => {
          const yy = y + r.size * 4.9 + i * Math.min(r.size * 2.8, (r.h - r.size * 5) / 2.6), done = p(4, 0.3 + i * 0.16, 0.44 + i * 0.16);
          ctx.strokeStyle = "rgb(120 140 255 / .5)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(r.x + r.size * 0.6, yy, r.size * 0.55, 0, TURN); ctx.stroke();
          tick(r.x + r.size * 0.6, yy, r.size * 0.6, done); write(what, r.x + r.size * 1.8, yy + r.size * 0.35, r.size, done > 0 ? TEXT : MUTED);
        });
      });
    },
    (p) => {
      const r = screen(night.panel, "Team channel", LIME), size = r.size, inn = ease(p(5, 0, 0.2)), high = Math.min(size * 5.6, r.h * 0.58);
      faded(inn, () => { box(r.x, r.y + size * 0.3, r.w, high, "rgb(63 233 255 / .12)", look.rgba(LIT, 0.5), 8); typed("The nightly export is failing. The cause is found and the ticket is open.", r.x + size * 0.8, r.y + size * 1.9, r.w - size * 1.6, size, p(5, 0.08, 0.6)); });
      [0, 1, 2].forEach((i) => {
        const seen = p(5, 0.62 + i * 0.1, 0.74 + i * 0.1), k = size * (wide ? 0.72 : 0.6), x = r.x + k * 1.6 + i * k * 4.4, y = r.y + high + (r.h - high) * 0.55, color = seen > 0 ? LIME : "#59649f";
        if (seen > 0) look.glow(x, y, k * 3, k * 3, LIME, 0.4 * seen);
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y - k * 0.6, k * 0.62, 0, TURN); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + k * 1.25, k * 1.1, Math.PI, 0); ctx.fill();
      });
      if (p(5, 0.86) > 0) write("Seen", r.x + r.w, r.y + high + (r.h - high) * 0.55 + size * 0.35, size, LIME, { weight: 650, align: "right" });
    }
  ];
  function drawLogs(at, p) {
    const { nodes, ai, panel, z } = night, sick = at >= 1 && (at > 1 || p(1, 0.45) > 0), out = wide ? { x: panel.x, y: ai.y } : { x: ai.x, y: panel.y };
    nodes.forEach((n, i) => { look.fibre(n, ai); if (at === 0) flowing(n, ai, 3, 0.8, i === SICK && p(0) > 0.3 ? ALERT : LIT, wide ? 4.5 : 3.2); });
    look.fibre(ai, out, at >= 0); if (at >= 0) flowing(ai, out, 2, 0.9, at === 5 ? LIME : LIT, wide ? 4.5 : 3.2);
    if (at === 2) flowing(ai, nodes[SICK], 2, 0.7, VIOLET, wide ? 4.5 : 3.2);
    nodes.forEach((n, i) => {
      const ill = i === SICK && sick; look.machine(n.x, n.y, z, { kind: "server", bad: ill && at < 5, light: ill ? WARM : LIT, fill: ill ? (at < 5 ? 1.2 : 0.9) : 0.35, clock: clock + i });
      label(n.name, n.x, n.y, z, ill && at < 5 ? "#ff8ba0" : TEXT);
    });
    const big = z * (wide ? 1.4 : 1.25); if (at >= 0) look.glow(ai.x, ai.y, big * 1.3, big * 1.3, VIOLET, 0.35 + 0.15 * Math.sin(clock * 3));
    look.machine(ai.x, ai.y, big, { kind: "chip", clock: clock * (at >= 0 ? 2 : 1) }); label("AI analyst", ai.x, ai.y, big);
    if (at < 0) waiting(at, screen(panel, "Night shift")); else nightPages[at](p);
  }

  /* ---------- RAG engine ---------- */
  const library = { dots: [], best: [], centre: {}, r: 100, ai: {}, panel: {}, ask: { x: 0.34, y: -0.3, z: 0.42 } };
  {
    /* The same cloud of passages every time: a few topics, each a loose group of dots. */
    let seed = 7; const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const topics = Array.from({ length: 7 }, (_, k) => ({ x: Math.cos(k * 2.4) * 0.62, y: ((k % 5) - 2) * 0.3, z: Math.sin(k * 2.4) * 0.62 }));
    topics.push(library.ask);
    for (let i = 0; i < 210; i++) { const t = topics[i % topics.length]; library.dots.push({ x: t.x + (next() - 0.5) * 0.52, y: t.y + (next() - 0.5) * 0.52, z: t.z + (next() - 0.5) * 0.52, topic: i % topics.length }); }
    /* Three passages close to the question from three sides, and nothing else as close. */
    const { ask } = library, off = (d) => Math.hypot(d.x - ask.x, d.y - ask.y, d.z - ask.z);
    for (const d of library.dots) { const far = off(d); if (far < 0.4) for (const k of ["x", "y", "z"]) d[k] = ask[k] + ((d[k] - ask[k]) * 0.4) / far; }
    library.best = [[0.2, -0.19, 0.06], [-0.24, -0.06, 0.1], [0.06, 0.26, -0.08]].map(([x, y, z]) => ({ x: ask.x + x, y: ask.y + y, z: ask.z + z, topic: 7 }));
    library.dots.push(...library.best); for (const d of library.dots) d.far = off(d);
  }
  const TINTS = ["#7f8dff", LIT, VIOLET, "#5fb8ff"];
  function layoutRag() {
    library.r = wide ? Math.min(W * 0.2, H * 0.4) : Math.min(W * 0.27, H * 0.215);
    library.centre = wide ? { x: W * 0.215, y: H * 0.47 } : { x: W * 0.32, y: H * 0.225 };
    library.ai = wide ? { x: W * 0.505, y: H * 0.47 } : { x: W * 0.83, y: H * 0.2 };
    library.panel = wide ? { x: W * 0.59, y: H * 0.06, w: W * 0.39, h: H * 0.88 } : { x: 8, y: H * 0.47, w: W - 16, h: H * 0.51 };
  }
  function inCloud(d) {
    const turn = clock * 0.22, c = Math.cos(turn), s = Math.sin(turn), x = d.x * c - d.z * s, z = d.x * s + d.z * c, near = 1 / (1.9 - z * 0.6);
    return { x: library.centre.x + x * library.r * near * 1.9, y: library.centre.y + (d.y + z * 0.12) * library.r * near * 1.7, near: clamp((z + 1.1) / 2.2) };
  }
  function drawCloud(at, p) {
    const { centre, r, dots, best, ask } = library, wave = at >= 1 ? ease(p(1, 0.35, 1)) * 2.1 : 0, picked = at >= 2 ? ease(p(2, 0, 0.35)) : 0, q = inCloud(ask);
    look.glow(centre.x, centre.y, r * 1.5, r * 1.3, VIOLET, 0.24);
    ctx.strokeStyle = look.rgba(LIT, 0.16); ctx.lineWidth = 1; for (const tilt of [0.2, 0.32]) { ctx.beginPath(); ctx.ellipse(centre.x, centre.y + r * tilt * 1.6, r * 1.25, r * tilt, 0, 0, TURN); ctx.stroke(); }
    for (const d of dots) {
      const o = inCloud(d), edge = wave > 0 ? clamp(1 - Math.abs(d.far - wave) * 5) : 0, seen = wave > d.far, size = (wide ? 2.7 : 1.7) * (0.6 + o.near);
      const chosen = best.includes(d), alpha = (0.28 + 0.6 * o.near) * (picked > 0 && !chosen ? 1 - picked * 0.72 : 1);
      ctx.fillStyle = look.rgba(edge > 0.3 || seen ? LIT : TINTS[d.topic % 4], alpha); ctx.beginPath(); ctx.arc(o.x, o.y, size + edge * 2, 0, TURN); ctx.fill();
      if (edge > 0.3) look.glow(o.x, o.y, size * 5, size * 5, LIT, edge * 0.7);
    }
    if (at < 1) return;
    const inn = ease(p(1, 0, 0.35)), from = wide ? { x: library.panel.x, y: library.panel.y + 40 } : { x: W * 0.5, y: library.panel.y }, x = mix(from.x, q.x, inn), y = mix(from.y, q.y, inn) - Math.sin(inn * Math.PI) * 40;
    best.forEach((d, i) => {
      const o = inCloud(d), on = ease(p(2, 0.08 + i * 0.16, 0.3 + i * 0.16)); if (at < 2 || on <= 0) return;
      ctx.strokeStyle = look.rgba(LIME, 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(mix(q.x, o.x, on), mix(q.y, o.y, on)); ctx.stroke();
      look.bead(o.x, o.y, (wide ? 7 : 5) * on, LIME, { clock });
    });
    look.bead(x, y, wide ? 8 : 6, "#ffffff", { clock }); if (at === 1 && inn >= 1) { ctx.strokeStyle = look.rgba(LIT, 0.6 * (1 - p(1, 0.35, 1))); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, wave * r * 1.1, 0, TURN); ctx.stroke(); }
  }
  function drawRag(at, p) {
    const { centre, r, ai, panel, best } = library, z = wide ? Math.min(78, W * 0.09) : Math.min(50, W * 0.15), out = wide ? { x: panel.x, y: ai.y } : { x: ai.x, y: panel.y };
    const seen = at < 1 ? 0 : Math.round(2400 * ease(p(1, 0.35, 0.95))), size = wide ? 14 : 11;
    look.fibre({ x: centre.x + r * 1.15, y: ai.y }, ai, at >= 3); look.fibre(ai, out, at >= 3);
    drawCloud(at, p);
    if (at === 3) for (const d of best) look.pulse(inCloud(d), ai, ease((clock * 0.7 + best.indexOf(d) / 3) % 1), LIME, wide ? 5 : 3.5);
    if (at >= 3) flowing(ai, out, 2, 0.9, LIME, wide ? 4.5 : 3.2);
    look.machine(ai.x, ai.y, z, { kind: "chip", light: at >= 3 ? LIME : LIT, clock: clock * (at === 3 ? 2.4 : 1) }); label("AI model", ai.x, ai.y, z);
    look.text(at >= 2 ? "3 passages kept out of 2,400" : at === 1 ? `${seen.toLocaleString("en")} passages compared` : "2,400 passages", centre.x, wide ? H - 18 : panel.y - 8, size, at >= 2 ? LIME : TEXT, true);

    const s = screen(panel, "Your documents, asked in plain words"), ask = "How many days do we have to report a claim?";
    if (at < 0) { waiting(at, s); return; }
    const asked = typed(ask, s.x, s.y + s.size * 1.1, s.w, s.size * 1.06, at === 0 ? p(0, 0.05, 0.8) : 1, "#ffffff", 600);
    if (at === 1) {
      const y = asked + s.size * 0.9; write("Comparing the meaning, not the words", s.x, y, s.size, MUTED);
      box(s.x, y + s.size * 0.9, s.w, 6, "rgb(120 140 255 / .18)", "", 3); box(s.x, y + s.size * 0.9, Math.max(6, (s.w * seen) / 2400), 6, LIT, "", 3); look.glow(s.x + (s.w * seen) / 2400, y + s.size * 0.9 + 3, 16, 12, LIT, 0.8);
    }
    if (at === 2) {
      const room = panel.y + panel.h - asked - s.size * 0.5, high = Math.max(s.size * 1.45, Math.min(s.size * 3.6, room / 3)), roomy = high > s.size * 2.2;
      [["Policy guide, page 12", 0.94], ["Policy guide, page 13", 0.88], ["Claims handbook, page 4", 0.81]].forEach(([title, match], i) => {
        const on = ease(p(2, 0.1 + i * 0.16, 0.4 + i * 0.16)), y = asked + s.size * 0.8 + i * high;
        faded(on, () => { write(title, s.x, y, s.size, TEXT, { weight: 600 }); write(`${Math.round(match * 100)}% match`, s.x + s.w, y, s.size * 0.92, LIME, { weight: 650, align: "right" }); if (!roomy) return; box(s.x, y + s.size * 0.6, s.w, 5, "rgb(120 140 255 / .18)", "", 2); box(s.x, y + s.size * 0.6, s.w * match * on, 5, LIME, "", 2); });
      });
    }
    if (at < 3) return;
    const top = asked + s.size * (wide ? 0.6 : 0.35), after = typed("You have 30 days from the date of the incident.", s.x, top, s.w, s.size * 1.06, at === 3 ? p(3, 0.35, 0.95) : 1, LIME, 600);
    if (at < 4) return;
    const inn = ease(p(4, 0, 0.3)), y = after + s.size * (wide ? 0.2 : -0.5), high = panel.y + panel.h - y - s.size * 0.8;
    faded(inn, () => {
      const page = Math.min(high * 0.78, s.w * 0.3), left = s.x, mark = ease(p(4, 0.35, 0.65));
      box(left, y, page, high, "#dfe4ff", "", 3);
      for (let i = 0; i < 7; i++) { const yy = y + high * (0.14 + i * 0.115); if (i === 3) { ctx.fillStyle = LIME; ctx.fillRect(left + page * 0.08, yy - high * 0.03, page * 0.84 * mark, high * 0.09); } ctx.fillStyle = i === 3 ? "#233000" : "#8b95c9"; ctx.fillRect(left + page * 0.14, yy, page * [0.5, 0.72, 0.66, 0.7, 0.6, 0.72, 0.4][i], Math.max(1.5, high * 0.03)); }
      const tx = left + page + s.size * 0.9; write("Policy guide", tx, y + high * 0.36, s.size, TEXT, { weight: 650 }); write("Page 12", tx, y + high * 0.36 + s.size * 1.5, s.size, MUTED);
      tick(s.x + s.w - s.size * 0.7, y + high * 0.4, s.size * 0.75, p(4, 0.62, 0.8));
    });
  }

  /* ---------- automated code review ---------- */
  const pull = { path: [], main: 0, up: 0, panel: {}, eye: {}, z: 60, x0: 0, x1: 0 };
  function layoutReview() {
    const strip = H * (wide ? 0.31 : 0.33); pull.x0 = W * 0.03; pull.x1 = wide ? W * 0.97 : W * 0.72; pull.main = strip * 0.82; pull.up = strip * 0.34;
    pull.z = wide ? Math.min(96, W * 0.12, H * 0.27) : Math.min(50, W * 0.15); pull.eye = wide ? { x: W * 0.115, y: H * 0.62 } : { x: W * 0.86, y: strip * 0.42 };
    pull.panel = wide ? { x: W * 0.235, y: strip + 8, w: W * 0.745, h: H - strip - 20 } : { x: 8, y: strip + 10, w: W - 16, h: H - strip - 16 };
  }
  /* The branch leaves the main line, runs beside it and comes back at the merge. u is 0 to 1 along the way. */
  const LEAVE = 0.16, JOIN = 0.84, BEND = 0.12;
  const branchY = (u) => mix(pull.main, pull.up, ease((u - LEAVE) / BEND) * (1 - ease((u - JOIN + BEND) / BEND)));
  const along = (u) => mix(pull.x0, pull.x1, u);
  function curve(from, to, color, width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.beginPath(); for (let u = from; u <= to; u += 0.01) ctx.lineTo(along(u), branchY(u)); ctx.stroke(); }
  function drawBranch(at, p) {
    look.fibre({ x: pull.x0, y: pull.main }, { x: pull.x1, y: pull.main }); const r = wide ? 7 : 5, size = wide ? 14 : 11;
    for (const u of [0.05, 0.3, 0.5]) look.bead(along(u), pull.main, r * 0.8, "#7f8dff", { clock });
    write("main", pull.x0, pull.main + size + 6, size, MUTED, { weight: 600 });
    if (at < 0) return;
    const grown = at === 0 ? mix(LEAVE, 0.58, ease(p(0, 0, 0.6))) : at < 5 ? (at === 4 ? mix(0.58, 0.68, ease(p(4, 0.5, 0.8))) : at > 4 ? 0.68 : 0.58) : mix(0.68, JOIN, ease(p(5, 0.1, 0.5)));
    for (const [w, a] of [[8, 0.16], [2, 0.95]]) curve(LEAVE, grown, look.rgba(LIME, a), w);
    for (const u of [0.32, 0.44, 0.56, 0.66]) if (grown >= u) look.bead(along(u), branchY(u), r, u === 0.66 ? "#ffffff" : LIME, { clock });
    if (grown > 0.4) look.text(at >= 5 && p(5, 0.5) > 0 ? "Merged" : "Pull request 4", along(0.44), pull.up - r - 8, size, at >= 5 && p(5, 0.5) > 0 ? LIME : TEXT, true);
    if (at === 4 && p(4, 0.6) > 0) look.text("Fix", along(0.66), pull.up + r + size + 5, size, TEXT, true);
    if (at < 5) return;
    const joined = p(5, 0.48, 0.75); if (joined <= 0) return;
    look.bead(along(JOIN), pull.main, r * 1.3, LIME, { clock }); ctx.strokeStyle = look.rgba(LIME, 1 - joined); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(along(JOIN), pull.main, r + joined * 46, 0, TURN); ctx.stroke();
    flowing({ x: along(JOIN), y: pull.main }, { x: pull.x1, y: pull.main }, 2, 1, LIME, wide ? 4.5 : 3.2);
  }
  const DIFF = [["-", 0.5], ["+", 0.72], ["+", 0.56], [" ", 0.4], ["+", 0.8], ["-", 0.36], ["+", 0.6], [" ", 0.48]], FLAGS = [[2, ALERT, "Serious"], [6, WARM, "Smaller"]];
  function changes(r, p, shown, flagged) {
    const high = r.h / DIFF.length;
    DIFF.forEach(([sign, long], i) => {
      if (i >= shown * DIFF.length) return;
      const y = r.y + high * (i + 0.5), color = sign === "+" ? "#8fd84a" : sign === "-" ? "#ff8ba0" : "#7f89bd", flag = FLAGS.find(([row]) => row === i), lit = flag && flagged > 0 ? clamp(flagged * 3 - FLAGS.indexOf(flag)) : 0;
      if (lit > 0) box(r.x - 4, y - high * 0.46, r.w + 8, high * 0.92, look.rgba(flag[1], 0.2 * lit), look.rgba(flag[1], lit), 4);
      write(sign, r.x, y + r.size * 0.35, r.size, color, { font: CODE, weight: 700 }); box(r.x + r.size * 1.5, y - high * 0.16, (r.w - r.size * 9) * long, Math.max(3, high * 0.32), look.rgba(color, 0.75), "", 3);
      if (lit > 0) write(flag[2], r.x + r.w - 4, y + r.size * 0.35, r.size, flag[1] === ALERT ? "#ff8ba0" : WARM, { weight: 700, align: "right" });
    });
  }
  /* One line of a conversation: who, the sound and the words. */
  function line(r, top, high, who, words, color, seed, part) {
    const x = r.x + r.size * 3.6, y = top + high * 0.36; write(who, r.x, y + r.size * 0.35, r.size, MUTED, { weight: 600 });
    voice(x, y, r.w - r.size * 3.8, high * 0.46, color, seed, part); if (part > 0.25) write(words, x, top + high * 0.86, r.size * 1.04, TEXT, { weight: 600 });
  }
  const pages = [
    (p) => changes(screen(pull.panel, "What changed"), p, p(0, 0.35, 0.95), 0),
    (p) => {
      const spent = Math.round(180 * p(1, 0, 0.6)), r = screen(pull.panel, `AI review, ${Math.floor(spent / 60)}:${String(spent % 60).padStart(2, "0")} minutes`); changes(r, p, 1, p(1, 0.6, 1));
      if (p(1) < 0.6) { const y = r.y + r.h * (0.5 - 0.5 * Math.cos(p(1, 0, 0.6) * TURN)); look.laser(r.x, y, r.x + r.w, y, LIT, 0.7); }
    },
    (p) => {
      const r = screen(pull.panel, "Serious: a “not” gets lost", ALERT), high = r.h / 2, gone = p(2, 0.62, 0.78);
      line(r, r.y, high, "Them", "“We should deploy staging today”", LIT, 1, p(2, 0, 0.3)); faded(1 - gone * 0.62, () => line(r, r.y + high, high, "Me", "“We should not”", LIME, 4, p(2, 0.32, 0.52)));
      if (gone <= 0) return;
      const x = r.x + r.size * 3.6, y = r.y + high * 1.36; ctx.strokeStyle = ALERT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(mix(x, r.x + r.w, ease(gone)), y); ctx.stroke();
      if (gone >= 1) { ctx.font = `650 ${r.size * 0.9}px ${PLAIN}`; const words = "Deleted as an echo"; tag(words, r.x + r.w - ctx.measureText(words).width - r.size * 1.2, r.y + high * 1.88, r.size * 0.9, "#ff8ba0", p(2, 0.78, 0.86)); }
    },
    (p) => {
      const r = screen(pull.panel, "Smaller: a missing name", WARM), high = r.h / 2, size = r.size * 1.25;
      [["Martin Luther King", true], ["Martin Luther King Jr", false]].forEach(([name, known], i) => {
        const y = r.y + high * (i + 0.5), on = p(3, i * 0.3, i * 0.3 + 0.2); if (on <= 0) return;
        faded(on * 2, () => {
          const long = write(name, r.x, y, size, TEXT, { weight: 600 }); const said = known ? "Recognised as a person" : "Not recognised, because of the full stop";
          write(said, r.x, y + size * 1.2, r.size * 0.92, known ? MUTED : WARM);
          if (known) { tick(r.x + long + size, y - size * 0.34, size * 0.5, on, LIT); return; }
          ctx.fillStyle = WARM; ctx.beginPath(); ctx.arc(r.x + long + 4, y - 2, wide ? 3 : 2.4, 0, TURN); ctx.fill(); const ring = p(3, 0.5, 0.7);
          if (ring > 0) { ctx.strokeStyle = WARM; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x + long + 4, y - 2, (wide ? 9 : 6) + 1.5 * Math.sin(clock * 6), 0, TURN * ease(ring)); ctx.stroke(); }
        });
      });
    },
    (p) => {
      const r = screen(pull.panel, "Both fixed", LIME), high = r.h / 2, size = r.size;
      line(r, r.y, high, "Me", "“We should not” stays", LIME, 4, ease(p(4, 0, 0.3)));
      faded(p(4, 0.42, 0.55), () => { write("Martin Luther King Jr.", r.x, r.y + high * 1.5, size * 1.2, TEXT, { weight: 600 }); write("Recognised, full stop included", r.x, r.y + high * 1.5 + size * 1.5, size * 0.92, MUTED); });
      tick(r.x + r.size * 0.8, r.y + high * 0.82, size * 0.6, p(4, 0.3, 0.42)); tick(r.x + r.w - size, r.y + high * 1.46, size * 0.7, p(4, 0.6, 0.72));
    },
    (p) => {
      const r = screen(pull.panel, "Ready to merge", LIME), high = r.h / 3;
      ["Lost “not”: fixed and answered", "Missing names: fixed and answered", "Merged into main"].forEach((what, i) => { const y = r.y + high * (i + 0.5), on = p(5, 0.02 + i * 0.2, 0.16 + i * 0.2); tick(r.x + r.size, y, r.size * 0.8, on); faded(0.35 + on, () => write(what, r.x + r.size * 2.6, y + r.size * 0.38, r.size * 1.08, TEXT, { weight: 600 })); });
    }
  ];
  function drawReview(at, p) {
    const { eye, z, panel } = pull, out = wide ? { x: panel.x, y: eye.y } : { x: eye.x, y: panel.y }, light = at === 2 ? ALERT : at === 3 ? WARM : at >= 4 ? LIME : LIT;
    drawBranch(at, p); look.fibre(eye, out, at >= 0); if (at >= 0) flowing(eye, out, 2, 0.9, light, wide ? 4.5 : 3.2);
    look.machine(eye.x, eye.y, z, { kind: "lens", light, clock: clock * (at === 1 ? 3 : 1) }); label("AI reviewer", eye.x, eye.y, z);
    if (at < 0) waiting(at, screen(panel, "Pull request")); else pages[at](p);
  }

  /* ---------- QuickCorrect ---------- */
  /* Each word as [typed, corrected]. One entry alone stays as it is: names, ticket numbers and words that were fine. */
  const NOTES = [
    [["hey", "Hey"], ["@riya,"], ["pls", "please"], ["chek", "check"], ["ABC-123"], ["before"], ["tommorow", "tomorrow."]],
    [["kal", "Kal"], ["tak"], ["ABC-123"], ["ka"], ["fix"], ["deploy"], ["kr", "kar"], ["dunga,"], ["test"], ["chal"], ["rha", "raha"], ["h", "hai."]]
  ];
  const KEYS = ["⌃", "⌥", "G"], desk = { panel: {}, keys: {}, ai: {}, z: 50 };
  const isKept = (word) => /^@|\d/.test(word);
  function layoutCorrect() {
    desk.panel = { x: W * 0.05, y: H * 0.07, w: W * 0.9, h: H * 0.52 }; desk.z = Math.min(64, H * 0.22, W * 0.14);
    desk.keys = { x: W * 0.27, y: H * 0.8 }; desk.ai = { x: W * 0.74, y: H * 0.79 };
  }
  function keycap(sign, x, y, z, down) {
    const lift = z * 0.16 * (1 - down); look.glow(x, y, z, z * 0.8, LIME, 0.15 + down * 0.6);
    box(x - z / 2, y - z / 2 + z * 0.16, z, z, "#0a0e2c", look.rgba(LIT, 0.35), 8);
    const f = ctx.createLinearGradient(0, y - z / 2, 0, y + z / 2); f.addColorStop(0, down > 0.5 ? "#5d7d1f" : "#4a549c"); f.addColorStop(1, down > 0.5 ? "#2b3c0c" : "#1b2152");
    box(x - z / 2, y - z / 2 + z * 0.16 - lift, z, z * 0.92, f, down > 0.5 ? LIME : look.rgba(LIT, 0.6), 8);
    write(sign, x, y + z * 0.3 - lift, z * 0.42, "#ffffff", { weight: 600, align: "center" });
  }
  function drawCorrect(at, p) {
    const { panel, keys, ai, z } = desk, turn = Math.max(0, Math.floor(at / 4)), k = at < 0 ? 0 : at % 4, q = (a, b) => (at < 0 ? 0 : p(at, a, b)), words = NOTES[turn];
    const fixed = k === 2 ? q(0.1, 0.9) * words.length : k === 3 ? words.length : 0, size = Math.min(wide ? 27 : 19, panel.w * 0.052), press = k === 1 ? Math.sin(Math.PI * q(0.35, 0.95)) : 0, light = k >= 2 ? LIME : LIT;
    look.fibre({ x: keys.x + z * 1.9, y: keys.y }, ai, k > 0); look.fibre(ai, { x: ai.x, y: panel.y + panel.h }, k === 2);
    if (k === 1 && q(0.5, 1) > 0) look.pulse({ x: keys.x + z * 1.9, y: keys.y }, ai, q(0.5, 1), LIME, 5); if (k === 2) flowing(ai, { x: ai.x, y: panel.y + panel.h }, 2, 1.2, LIME, 4.5);
    KEYS.forEach((sign, i) => keycap(sign, keys.x + (i - 1) * z * 1.2, keys.y, z, press)); look.machine(ai.x, ai.y, z * 1.25, { kind: "chip", light, clock: clock * (k === 2 ? 2.4 : 1) });
    const room = screen(panel, turn ? "Message, in Hinglish" : "Message", light), high = size * 1.75; let x = room.x, y = room.y + size * 1.25, letters = k === 0 && at >= 0 ? words.reduce((n, w) => n + w[0].length + 1, 0) * q(0.05, 0.85) : 1e9;
    for (const [i, word] of words.entries()) {
      if (letters <= 0) break;
      const done = i < fixed, now = (done && word[1]) || word[0], changed = done && word.length > 1, kept = done && isKept(word[0]);
      ctx.font = `600 ${size}px ${PLAIN}`; const w = ctx.measureText(now).width; if (x + w > room.x + room.w) { x = room.x; y += high; }
      if (k === 1) box(x - 5, y - size, w + size * 0.55, size * 1.4, look.rgba(LIT, 0.28 * q(0, 0.3)), "", 2);
      if (kept) box(x - 5, y - size * 1.02, w + 10, size * 1.42, look.rgba(LIT, 0.14), look.rgba(LIT, 0.8), 5);
      if (done && i > fixed - 1.2 && k === 2) look.glow(x + w / 2, y - size * 0.3, w, size * 1.6, LIME, 0.7);
      write(now.slice(0, Math.ceil(letters)), x, y, size, changed ? LIME : kept ? LIT : TEXT, { weight: 600 }); letters -= now.length + 1; x += w + size * 0.42;
    }
  }

  /* ---------- multi-agent toolkit ---------- */
  const crew = { agents: [], notes: {}, panel: {}, z: 60 };
  function layoutToolkit() {
    crew.z = wide ? Math.min(78, H * 0.21) : Math.min(58, W * 0.15, H * 0.2);
    crew.agents = [["Security", "scanner"], ["Tests", "keys"], ["Review", "lens"]].map(([name, kind], i) => ({ name, kind, x: wide ? W * (0.1 + i * 0.185) : W * (0.17 + i * 0.33), y: H * (wide ? 0.3 : 0.25) }));
    crew.notes = wide ? { x: W * 0.285, y: H * 0.77 } : { x: W * 0.17, y: H * 0.73 };
    crew.panel = wide ? { x: W * 0.6, y: H * 0.1, w: W * 0.37, h: H * 0.8 } : { x: W * 0.35, y: H * 0.53, w: W * 0.62, h: H * 0.43 };
  }
  function drawToolkit(at, p) {
    const { agents, notes, panel, z } = crew, r = wide ? 8 : 6, dot = wide ? 4.5 : 3.5, learned = at > 3 || (at === 3 && p(3, 0.4) > 0);
    agents.forEach((a, i) => { const know = at >= 2 && (i === 0 || learned); look.fibre(a, notes, at >= 2, know ? LIME : "#7f8dff"); });
    if (at === 2) flowing(agents[0], notes, 2, 1, LIME, dot); if (at === 3) for (const a of agents.slice(1)) flowing(notes, a, 2, 1, LIME, dot);
    agents.forEach((a, i) => {
      const bad = (at === 1 && i === 0 && p(1, 0.45) > 0) || (at === 4 && i === 2 && p(4, 0.2, 0.45) > 0 && p(4, 0.45) <= 0), light = at >= 2 && (i === 0 || learned) ? LIME : LIT;
      look.machine(a.x, a.y, z, { kind: a.kind, bad, light, clock: clock + i }); label(a.name, a.x, a.y, z, bad ? "#ff8ba0" : TEXT);
      const top = a.y - z * 0.62, fall = (clock * 0.55 + i * 0.37) % 1; if (at < 1 || at === 3 || (at === 4 && i !== 2) || (at === 1 && i !== 0)) look.bead(a.x, mix(-r, top, fall), r * (fall > 0.9 ? (1 - fall) * 10 : 1), "#7f8dff", { clock });
    });
    if (at === 1) look.bead(agents[0].x, mix(-r, agents[0].y - z * 0.72, ease(p(1, 0, 0.45))), r, ALERT, { bad: true, clock });
    if (at === 4) { const caught = p(4, 0.22, 0.4); if (caught < 1) look.bead(agents[2].x, mix(-r, agents[2].y - z * 0.72, ease(p(4, 0, 0.22))), r * (1 - caught), ALERT, { bad: true, clock }); tick(agents[2].x + z * 0.5, agents[2].y - z * 0.5, z * 0.2, p(4, 0.45, 0.6)); }
    look.machine(notes.x, notes.y, z * 1.05, { kind: "drum", light: at >= 2 ? LIME : LIT, clock }); label("Shared notes", notes.x, notes.y, z * 1.05);
    const room = screen(panel, "What the team knows", at >= 2 ? LIME : LIT), size = room.size * (wide ? 1.4 : 1.08), rows = ["Filter by customer in every query", "Test the empty case too"];
    let y = room.y + size * 1.1; y = typed(rows[1], room.x, y, room.w, size, 1, MUTED, 550) + size * 0.5;
    if (at >= 2) y = typed(rows[0], room.x, y, room.w, size, at === 2 ? p(2, 0.35, 0.95) : 1, LIME, 650) + size * 0.7;
    if (at === 4 && p(4, 0.45) > 0) tag("Caught at once", room.x, y + size * 0.4, size * 0.95, LIME, p(4, 0.45, 0.6));
  }

  /* The platform: it is built up part by part, in the order of the list beside it. */
  const plant = { nodes: {}, z: 60 };
  function layoutPlatform() {
    const col = [0.16, 0.5, 0.83].map((u) => W * u), row = [0.15, 0.48, 0.81].map((v) => H * v), put = (name, kind, c, r, from) => ({ name, kind, x: col[c], y: row[r], from });
    plant.z = Math.min(W, H) * 0.165;
    plant.nodes = {
      users: put("Users", "globe", 0, 0, 0), gate: put("Access check", "scanner", 1, 0, 0), service: put("Services", "server", 2, 0, 0),
      queue: put("Queue", "slots", 1, 1, 1), worker: put("Lambda", "chip", 1, 2, 1), data: put("Database", "drum", 2, 2, 0),
      files: put("Documents", "screen", 0, 2, 4), reader: put("AI reader", "lens", 0, 1, 4)
    };
  }
  function drawPlatform(at, p) {
    const n = plant.nodes, z = plant.z, here = (from) => at >= from, dot = 3.6;
    const LINKS = [["users", "gate", 0], ["gate", "service", 0], ["service", "data", 0], ["service", "queue", 1], ["queue", "worker", 1], ["worker", "data", 1], ["files", "reader", 4], ["reader", "queue", 4]];
    for (const [a, b, from] of LINKS) { look.fibre(n[a], n[b], here(from), at === from ? LIT : "#7f8dff"); if (here(from)) flowing(n[a], n[b], 1, 0.75, at === 3 && a === "service" && b === "data" ? LIME : at === from ? LIME : LIT, dot); }
    const refused = at === 2 && p(2, 0.4) > 0;
    for (const [id, o] of Object.entries(n)) {
      const copies = id === "service" && at >= 0 ? 1 + Math.round(at > 0 ? 2 : p(0, 0.3, 0.9) * 2) : id === "worker" && at >= 1 ? 1 + Math.round(at > 1 ? 2 : p(1, 0.4, 0.95) * 2) : 1;
      look.machine(o.x, o.y, z, { kind: o.kind, on: here(o.from), copies, bad: id === "gate" && refused && p(2, 0.4, 0.75) < 1, light: at === 3 && id === "data" ? LIME : LIT, clock });
      label(o.name, o.x, o.y, z, here(o.from) ? TEXT : MUTED);
    }
    if (at === 2) {
      if (!refused) look.bead(mix(n.users.x, n.gate.x - z * 0.5, ease(p(2, 0, 0.4))), n.gate.y, 7, ALERT, { bad: true, clock });
      else tag("Not your data", n.gate.x - z * 0.85, n.gate.y + z * 1.25, 12.5, ALERT, p(2, 0.4, 0.6));
    }
    if (at === 3) tag("Index used", n.data.x - z * 0.75, mix(n.service.y, n.data.y, 0.5), 12.5, LIME, p(3, 0.15, 0.4));
  }

  return {
    platform: story([2.6, 3.2, 2.8, 2.6, 3.2].map((takes) => ({ takes })), layoutPlatform, drawPlatform),
    correct: story([2.4, 1.4, 1.8, 2, 2.6, 1.4, 2, 2.2].map((takes) => ({ takes })), layoutCorrect, drawCorrect),
    toolkit: story([1.6, 2, 2.4, 1.8, 3].map((takes) => ({ takes })), layoutToolkit, drawToolkit),
    logs: story([
      { name: "Collect", takes: 3, say: "Reads the last few hours of error logs from every running service." },
      { name: "Sort", takes: 2.8, say: "One service jumps to 9 errors a minute. That is marked critical." },
      { name: "Look at the code", takes: 3, say: "Finds the file and method named in the error." },
      { name: "Explain", takes: 3.4, say: "Says in plain words what went wrong, and since when." },
      { name: "Open a ticket", takes: 2.8, say: "No ticket exists for this yet, so it creates one with the evidence attached." },
      { name: "Tell the team", takes: 3, say: "Posts a short report in the team’s channel, before anyone has to ask." }
    ], layoutLogs, drawLogs),
    rag: story([
      { name: "Ask", takes: 2.6, say: "A question in plain words. Each dot is a passage, and similar ones sit close together." },
      { name: "Search by meaning", takes: 3.2, say: "The question becomes a point in the same space and is compared with every passage." },
      { name: "Keep the best few", takes: 2.6, say: "Three passages out of 2,400 are close enough to use." },
      { name: "Write the answer", takes: 3.2, say: "The model writes the answer from those three passages only." },
      { name: "Show the source", takes: 3, say: "You can check the page yourself. If nothing matches, it says so instead of making something up." }
    ], layoutRag, drawRag),
    review: story([
      { name: "Open", takes: 2.6, say: "A pull request opens, and the AI reviewer starts by itself. Nobody has to ask." },
      { name: "Review", takes: 3, say: "Three minutes later it comes back with two problems, the serious one first." },
      { name: "Lost “not”", takes: 4.6, say: "Someone says “We should deploy staging today”, I answer “We should not”, and my answer could be deleted as an echo." },
      { name: "Missing name", takes: 3, say: "People with names like “Martin Luther King Jr.” were no longer recognised because of the full stop." },
      { name: "Fix both", takes: 3.4, say: "Echo is removed only when both voices overlap, and a “not” always stays." },
      { name: "Merge", takes: 2.8, say: "Only after both comments were fixed and answered." }
    ], layoutReview, drawReview)
  };
};
