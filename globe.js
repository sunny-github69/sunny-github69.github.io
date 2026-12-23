/* The globe behind the guide: dots on a sphere, a few busy routes between hubs and two orbits.
   It turns while the visitor is active, leans towards the pointer and can be spun by dragging. */
const createGlobe = (canvas, calm) => {
  const ctx = canvas.getContext("2d"), DOTS = 720, TAU = Math.PI * 2;
  const COLD = [63, 233, 255], WARM = [154, 134, 255], LIME = "#c6ff4a";
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dots = Array.from({ length: DOTS }, (_, i) => {
    const y = 1 - (i / (DOTS - 1)) * 2, r = Math.sqrt(1 - y * y), a = golden * i, mix = (y + 1) / 2;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, color: `rgb(${COLD.map((c, k) => Math.round(c + (WARM[k] - c) * mix)).join()})` };
  });
  const place = (lat, lon) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return { x: Math.cos(a) * Math.cos(b), y: -Math.sin(a), z: Math.cos(a) * Math.sin(b) }; };
  const hubs = [[28, 77], [51, 0], [40, -74], [1, 104], [-34, 151], [37, -122], [-23, -46], [35, 139], [50, 9]].map(([lat, lon]) => place(lat, lon));
  /* Every route starts from the first hub. Each is lifted off the surface halfway along. */
  const STEPS = 26;
  const routes = hubs.slice(1).map((to, i) => {
    const from = hubs[0], points = [];
    for (let s = 0; s <= STEPS; s++) {
      const t = s / STEPS, x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t, z = from.z + (to.z - from.z) * t;
      const len = Math.hypot(x, y, z) || 1, up = (1 + Math.sin(t * Math.PI) * 0.22) / len;
      points.push({ x: x * up, y: y * up, z: z * up });
    }
    return { points, offset: i * 0.37, speed: 0.22 + (i % 3) * 0.06 };
  });
  let W = 0, R = 0, turn = 2.6, spin = 0, lean = -0.32, leanTo = -0.32, power = 0, clock = 0, last = 0, raf = 0, running = false, held = null;

  function view(p) {
    const cos = Math.cos(turn), sin = Math.sin(turn), x = p.x * cos - p.z * sin, z = p.x * sin + p.z * cos;
    const c = Math.cos(lean), s = Math.sin(lean);
    return { x: W / 2 + x * R, y: W / 2 + (p.y * c - z * s) * R, z: p.y * s + z * c };
  }
  function orbit(size, tilt, angle, color) {
    ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(tilt); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.ellipse(0, 0, R * size, R * size * 0.3, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(Math.cos(angle) * R * size, Math.sin(angle) * R * size * 0.3, 4, 0, TAU); ctx.fill(); ctx.restore();
  }
  function paint() {
    ctx.clearRect(0, 0, W, W);
    for (const p of dots) {
      const v = view(p), near = (v.z + 1) / 2, ripple = 0.75 + 0.25 * Math.sin(p.y * 7 - clock * 2.4);
      ctx.globalAlpha = (0.1 + near * near * 0.85) * ripple; ctx.fillStyle = p.color;
      const size = 0.9 + near * 1.7; ctx.fillRect(v.x - size / 2, v.y - size / 2, size, size);
    }
    ctx.lineWidth = 1.4; ctx.strokeStyle = LIME; ctx.fillStyle = LIME;
    for (const r of routes) {
      const seen = r.points.map(view);
      for (let i = 1; i < seen.length; i++) {
        ctx.globalAlpha = Math.max(0.03, 0.5 * (seen[i].z + 0.35)); ctx.beginPath(); ctx.moveTo(seen[i - 1].x, seen[i - 1].y); ctx.lineTo(seen[i].x, seen[i].y); ctx.stroke();
      }
      const at = seen[Math.floor(((clock * r.speed + r.offset) % 1) * STEPS)];
      ctx.globalAlpha = at.z > -0.2 ? 1 : 0.15; ctx.beginPath(); ctx.arc(at.x, at.y, 2.8, 0, TAU); ctx.fill();
    }
    for (const h of hubs) { const v = view(h); ctx.globalAlpha = v.z > 0 ? 0.95 : 0.12; ctx.beginPath(); ctx.arc(v.x, v.y, 3, 0, TAU); ctx.fill(); }
    orbit(1.16, -0.42, clock * 0.7, "#3fe9ff"); orbit(1.1, 0.62, -clock * 0.5 + 2, "#9a86ff");
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    power += ((running ? 1 : 0) - power) * Math.min(1, dt * 2.2); clock += dt * power;
    if (!held) { turn += (0.22 * power + spin) * dt; spin *= Math.exp(-dt * 1.8); }
    lean += (leanTo - lean) * Math.min(1, dt * 4);
    paint();
    raf = running || power > 0.01 || Math.abs(spin) > 0.01 ? requestAnimationFrame(tick) : 0;
  }
  const go = () => { if (calm.matches || raf || !W) return; last = performance.now(); raf = requestAnimationFrame(tick); };
  new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; if (!W) return;
    canvas.width = canvas.height = Math.round(W * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); R = W * 0.385; paint(); if (running) go();
  }).observe(canvas);
  canvas.addEventListener("pointerdown", (e) => { held = { x: e.clientX, at: performance.now() }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!held) return;
    const by = (e.clientX - held.x) / R, now = performance.now();
    turn -= by; spin = Math.max(-6, Math.min(6, -by / Math.max(0.008, (now - held.at) / 1000))); held = { x: e.clientX, at: now };
    if (calm.matches) paint(); else go();
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { held = null; if (calm.matches) spin = 0; });
  return {
    start() { running = true; go(); },
    rest() { running = false; },
    stop() { running = false; cancelAnimationFrame(raf); raf = 0; },
    look(dy) { leanTo = -0.32 + Math.max(-1, Math.min(1, dy)) * 0.3; }
  };
};
