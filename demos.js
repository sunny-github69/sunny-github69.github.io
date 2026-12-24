/* Small working demos, opened from the page into one dialog.
   Balls are requests, drawn as beads of light by look.js. They come in at the top right, go through one mechanism and leave at the bottom right.
   The same demos also play small on the cards of the page, one at a time, while no demo is open. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const TEXT = "#eef0ff", LIT = "#3fe9ff", COLORS = ["#c6ff4a", "#3fe9ff", "#b9a8ff"], ALERT = "#ff4f6d";
  const GRAVITY = 1400, STEP = 1 / 120, MAX_BALLS = 200;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const dialog = $("demo"), box = $("stage"), canvas = $("machine"), ctx = canvas.getContext("2d"), look = createLook(ctx);
  let W = 0, H = 0, R = 10, gx = 0, pipeW = 30, stage = null, name = "";
  let balls = [], notes = [], pending = [];
  let paused = calm.matches, clock = 0, carry = 0, last = 0, nextDrop = 0, raf = 0;
  const mouse = { x: -999, y: -999, on: false };
  const limiter = { rate: 3, ready: 0, passed: 0, refused: 0 };
  const pool = { count: 4, slots: [], scaled: 0 };
  const booths = [
    { name: "Security", msg: "Security stopped it: the query could read another customer’s data. Fixed and sent on." },
    { name: "Tests", msg: "Tests stopped it: nothing covered the new code. A test was added and it went on." },
    { name: "Review", msg: "Review stopped it: one method was doing four jobs. Split up and sent on." }
  ];
  const doors = [
    { name: "Login", code: "401", msg: "Turned away at login: no valid session." },
    { name: "Access", code: "403", msg: "Turned away at access: that data belongs to another customer." },
    { name: "Input", code: "400", msg: "Turned away at input: the text tried to act as SQL. Values are always passed as parameters." }
  ];
  const table = { index: false, batch: false, cells: [], ready: 0, timeouts: 0 };
  const flowJob = { nodes: [], ready: 0, failNext: false, broken: null };
  const rand = (a, b) => a + Math.random() * (b - a);
  /* caption: the line under the AI security picture on the page, while that picture plays. */
  let caption = null;
  const say = (text) => { for (const el of [$("status"), caption]) if (el && el.textContent !== text) el.textContent = text; };

  /* ---------- layout, in pixels of the stage box ---------- */
  const seg = (x1, y1, x2, y2, extra) => ({ x1, y1, x2, y2, ...extra });
  const LEFT = 6;
  function shape() {
    const wall = gx + pipeW / 2, lip = gx - pipeW / 2;
    const s = { segs: [], in: 8, out: H };
    s.ramp = (y, drop, end) => {
      s.a = seg(wall, y, end, y + drop);
      s.segs.push(s.a, seg(wall, 0, wall, y));
      s.rampY = (x) => y + drop * ((wall - x) / (wall - end));
    };
    s.lower = (x0, slope) => {
      s.lowY = H - 46 - slope;
      s.segs.push(seg(x0, s.lowY, lip, H - 20), seg(wall, H - 66, wall, H));
    };
    return s;
  }
  const layouts = {
    limit(s, span) {
      s.gate = LEFT + Math.max(60, span * 0.17);
      s.ramp(H * 0.3, 26 + span * 0.04, s.gate); s.lower(LEFT, span * 0.04);
      s.segs.push(seg(s.gate, s.a.y2, s.gate, s.a.y2 - 90, { gate: true }), seg(LEFT, s.a.y2 - 60, LEFT, s.lowY));
      s.cap = Math.max(8, Math.floor((gx - s.gate) * 0.7 / (R * 2)));
    },
    secure(s, span) {
      s.ramp(H * 0.52, 22 + span * 0.035, LEFT + Math.max(50, span * 0.08)); s.lower(LEFT, span * 0.035);
      s.segs.push(seg(LEFT, s.a.y2 - 60, LEFT, s.lowY));
      doors.forEach((d, k) => { d.x = gx - span * (0.24 + k * 0.27); d.floor = s.rampY(d.x); d.w = Math.min(110, span * 0.19); d.h = Math.min(140, d.floor - 34); });
    },
    query(s, span) {
      const lip = gx - pipeW / 2;
      s.gate = LEFT + Math.max(44, span * 0.09);
      s.ramp(62, 22 + span * 0.035, s.gate); s.lower(LEFT, span * 0.035);
      s.segs.push(seg(s.gate, s.a.y2, s.gate, s.a.y2 - 90, { gate: true }), seg(LEFT, s.a.y2 - 60, LEFT, s.lowY));
      const pitch = W < 560 ? 17 : 24, top = s.a.y2 + 20, nx = Math.floor((lip - 14 - s.gate) / pitch), ny = Math.max(3, Math.floor((s.lowY - 24 - top) / pitch));
      table.pitch = pitch; table.bottom = top + ny * pitch;
      table.cells = Array.from({ length: nx * ny }, (_, k) => {
        const row = Math.floor(k / nx), col = row % 2 ? nx - 1 - (k % nx) : k % nx;
        return { x: s.gate + (col + 0.5) * pitch, y: top + (row + 0.5) * pitch, lit: -9, hit: false };
      });
      showRows();
    },
    steps(s, span) {
      const w = Math.max(64, Math.min(150, span * 0.18)), lip = gx - pipeW / 2;
      s.ramp(46, 22 + span * 0.035, LEFT + w * 0.55);
      s.tank = { x: LEFT, w, bottom: H - 34, top: s.rampY(LEFT + w) + 40 };
      const t = s.tank;
      s.segs.push(seg(LEFT, s.a.y2 - 60, LEFT + 10, t.bottom), seg(LEFT + 10, t.bottom, LEFT + w - 10, t.bottom), seg(LEFT + w - 10, t.bottom, LEFT + w, t.top));
      s.lower(LEFT + w + 14, span * 0.03);
      const fx = LEFT + w + 10, fw = lip - fx, fy = s.a.y2 + 14, fh = s.lowY - 20 - fy, size = Math.min(56, fw * 0.17, fh / 3 - 20);
      const node = (label, u, v) => ({ name: label, x: fx + fw * u, y: fy + fh * v, busy: -9, bad: -9 });
      flowJob.size = size;
      flowJob.nodes = [node("Check", 0.12, 0.53), node("Part A", 0.38, 0.18), node("Part B", 0.38, 0.53), node("Part C", 0.38, 0.88), node("Merge", 0.65, 0.53), node("S3", 0.9, 0.53)];
    },
    queue(s, span) {
      const w = Math.max(80, Math.min(190, span * 0.22)), lip = gx - pipeW / 2;
      s.ramp(50, 22 + span * 0.035, LEFT + w * 0.55);
      s.tank = { x: LEFT, w, bottom: H - 10, top: s.rampY(LEFT + w) + 26 };
      s.segs.push(seg(LEFT, s.a.y2 - 60, LEFT, H - 10), seg(LEFT, H - 10, LEFT + w, H - 10), seg(LEFT + w, s.tank.top, LEFT + w, H - 10));
      s.lower(LEFT + w + 14, span * 0.035);
      const x = LEFT + w + 18, aw = lip - 6 - x, y = s.a.y2 + 18, ah = s.lowY - 12 - y, cols = aw > 440 ? 6 : 3, rows = 6 / cols;
      pool.size = Math.min(76, aw / cols - 10, ah / rows - 10);
      pool.slots = Array.from({ length: 6 }, (_, k) => ({ x: x + (aw / cols) * ((k % cols) + 0.5), y: y + (ah / rows) * (Math.floor(k / cols) + 0.5), ball: null }));
    },
    agents(s, span) {
      s.ramp(H * 0.56, 22 + span * 0.035, LEFT + Math.max(50, span * 0.08)); s.lower(LEFT, span * 0.035);
      s.segs.push(seg(LEFT, s.a.y2 - 60, LEFT, s.lowY));
      booths.forEach((b, k) => {
        b.x = gx - span * (0.24 + k * 0.27); b.w = Math.min(150, span * 0.24);
        b.floor = s.rampY(b.x); b.top = 32; b.h = b.floor - R * 2 - 18 - b.top; b.y = b.top + b.h * 0.76;
      });
    }
  };
  /* ---------- system design: which part fills up first? The numbers are illustrative. ---------- */
  const LOADS = [100, 1000, 10000, 50000];
  const PER_SERVER = 800, SCALE_AT = 0.7, PER_DB = 2000, REPLICAS = 3, WRITES = 0.1, CACHE_MISS = 0.1, QUEUE_SMOOTHS = 0.2;
  const plan = { load: 0, parts: { lb: false, cache: false, queue: false, replicas: false }, nodes: {}, size: 60 };
  function capacity() {
    const { lb, cache, queue, replicas } = plan.parts, total = LOADS[plan.load];
    const servers = lb ? Math.ceil(total / (PER_SERVER * SCALE_AT)) : 1;
    const reads = total * (1 - WRITES) * (cache ? CACHE_MISS : 1), writes = total * WRITES * (queue ? QUEUE_SMOOTHS : 1);
    return { servers, api: total / (servers * PER_SERVER), db: (writes + (replicas ? 0 : reads)) / PER_DB, copies: replicas ? reads / (REPLICAS * PER_DB) : 0, reads, writes };
  }
  function advice(c) {
    const { cache, queue, replicas } = plan.parts;
    if (c.api > 1) return "One server cannot keep up. Put more of them behind a load balancer.";
    if (!cache && c.reads > PER_DB) return "The database answers the same reads again and again. Add a cache in front of it.";
    if (c.copies > 1) return "Even the replicas are full. Add a cache in front of them.";
    if (c.db > 1 && !queue && c.writes > PER_DB) return "Writes arrive faster than the database can store them. Let a queue smooth them out.";
    if (c.db > 1 && !replicas) return "What the cache misses is still too much for one database. Add read replicas.";
    if (c.db > 0.85) return "It holds, but the database has no room to spare.";
    const used = Object.values(plan.parts).filter(Boolean).length;
    if (plan.load === 0) return used ? "It works, but this load does not need the extra parts yet." : "One server and one database are plenty here. Now raise the load.";
    return plan.load === LOADS.length - 1 ? "50,000 requests a second, and every part has room to spare." : "Every part has room to spare. Raise the load again.";
  }
  function drawPlan() {
    const n = plan.nodes, z = plan.size, p = plan.parts, c = capacity(), small = W < 560;
    const flowLine = (a, b, on, share) => {
      look.fibre(a, b, on);
      if (!on) return;
      const lights = Math.min(10, 1 + Math.round(plan.load * 2.6 * share));
      for (let i = 0; i < lights; i++) look.pulse(a, b, (clock * 0.55 + i / lights) % 1, COLORS[i % 3], small ? 3.5 : 5);
    };
    if (p.lb) { flowLine(n.users, n.lb, true, 1); flowLine(n.lb, n.api, true, 1); } else flowLine(n.users, n.api, true, 1);
    flowLine(n.api, n.cache, p.cache, 1); flowLine(n.api, n.db, true, p.cache ? 0.3 : 1);
    flowLine(n.api, n.queue, p.queue, 0.4); flowLine(n.queue, n.db, p.queue, 0.2); flowLine(n.db, n.copies, p.replicas, 0.4);
    const part = (at, text, kind, on, fill, copies = 1) => {
      look.machine(at.x, at.y, z, { kind, on, fill, copies, clock });
      const size = small ? 11 : 14, y = at.y + z / 2 + size + 6;
      ctx.globalAlpha = on ? 1 : 0.65; look.text(text, at.x, y, size, TEXT, true); ctx.globalAlpha = 1;
      if (on && fill !== undefined) look.text(fill > 1 ? "Full" : Math.max(1, Math.round(fill * 100)) + "%", at.x, y + size + 5, size, look.levelColor(fill), true);
    };
    part(n.users, "Users", "globe", true); part(n.lb, small ? "Balancer" : "Load balancer", "ports", p.lb);
    part(n.cache, "Cache", "memory", p.cache); part(n.api, c.servers > 1 ? c.servers + " servers" : "1 server", "server", true, c.api, c.servers);
    part(n.db, "Database", "drum", true, c.db); part(n.queue, "Queue", "slots", p.queue);
    part(n.copies, "Replicas", "drum", p.replicas, p.replicas ? c.copies : undefined, REPLICAS);
    say(advice(c));
  }
  function layoutPlan() {
    const z = plan.size = Math.min(76, W * 0.135, H * 0.17), col = (u) => z / 2 + 12 + (W - z - 24 - z * 0.42) * u, row = (v) => H * v;
    plan.nodes = { users: { x: col(0), y: row(0.48) }, lb: { x: col(0.24), y: row(0.48) }, api: { x: col(0.49), y: row(0.48) }, cache: { x: col(0.75), y: row(0.15) }, db: { x: col(0.75), y: row(0.48) }, queue: { x: col(0.75), y: row(0.81) }, copies: { x: col(1), y: row(0.48) } };
  }
  layouts.scale = layoutPlan;
  const defence = createDefence({ ctx, say, look, colors: { text: TEXT, lit: LIT, alert: ALERT } });
  layouts.shield = () => defence.layout(W, H);
  /* The demos that tell a story: play.t is the time in it, -1 before the start. */
  const stories = createStories({ ctx, look, colors: { text: TEXT, lit: LIT, alert: ALERT } }), play = { t: -1, on: false, at: -1 };
  for (const [key, story] of Object.entries(stories)) layouts[key] = () => story.layout(W, H);
  function layout(w = box.clientWidth, h = box.clientHeight) {
    W = w; H = h;
    R = Math.max(7, Math.min(12, W / 75)); pipeW = R * 2 + 10; gx = W - pipeW / 2 - 6;
    stage = shape(); layouts[name](stage, gx - LEFT);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.dpr = dpr; look.build(W, H, dpr);
  }

  /* ---------- balls ---------- */
  function enter(props) {
    if (balls.length >= MAX_BALLS) return null;
    const b = { x: gx + rand(-3, 3), y: stage.in, vx: -60, vy: 120, r: R * rand(0.88, 1), c: (Math.random() * 3) | 0, threat: -1, door: 0, mode: "free", rest: 0, size: 1, bad: -1, seen: 0, ...props };
    balls.push(b); return b;
  }
  const fade = (b) => { b.dying = true; };
  function flow(dt) {
    if (demos[name].every && clock > nextDrop) { enter(); nextDrop = clock + demos[name].every * rand(0.7, 1.3); }
    for (const p of pending) if (!p.done && clock >= p.at) { p.done = true; p.run(); }
    if (pending.length) pending = pending.filter((p) => !p.done);
    demos[name].run?.(dt);
    for (const b of balls) if (b.dying) b.size -= dt * 1.6;
    balls = balls.filter((b) => b.size > 0 && b.y < H + 40);
    for (const n of notes) n.age += dt;
    notes = notes.filter((n) => n.age < 1.1);
  }

  /* ---------- mechanisms ---------- */
  function runLimiter() {
    const s = stage, line = balls.filter((b) => b.mode === "free" && !b.passed && !b.refused);
    for (const b of line) {
      if (b.counted) continue;
      b.counted = true;
      if (line.filter((o) => o.counted).length <= s.cap) continue;
      b.refused = true; b.vx = rand(-160, -60); b.vy = rand(-40, 60); fade(b); b.size = 1.5;
      if (!notes.some((n) => n.age < 0.35)) notes.push({ x: b.x - 40, y: b.y + 40, text: "429", age: 0 });
      $("refused").textContent = ++limiter.refused;
    }
    if (clock < limiter.ready) return;
    const first = line.filter((b) => !b.refused && b.x - s.gate < R * 2.4 && b.y > s.a.y2 - 60).sort((a, b) => a.x - b.x)[0];
    if (!first) return;
    first.passed = true; first.vx = -190; limiter.ready = clock + 1 / limiter.rate;
    $("passed").textContent = ++limiter.passed;
  }

  function queueMessage(waiting) {
    if (clock - pool.scaled < 4 && pool.scaled) return "It was filling up, so another worker was added.";
    if (waiting > 26) return pool.count < 6 ? "The queue is growing. Add a worker." : "Every worker is busy. It will catch up.";
    if (waiting > 12) return "A bit of a wait, but nothing is lost.";
    return "The queue is keeping up.";
  }
  function setWorkers(n) { pool.count = Math.max(1, Math.min(6, n)); $("workers").textContent = pool.count; }
  function runWorkers() {
    const t = stage.tank;
    const waiting = balls.filter((b) => b.mode === "free" && !b.passed && b.x < t.x + t.w && b.y > t.top).sort((a, b) => b.y - a.y);
    pool.slots.forEach((slot, k) => {
      const b = slot.ball;
      if (b) {
        const p = Math.min(1, (clock - b.t0) / 0.35), e = 1 - (1 - p) ** 3;
        b.x = b.fx + (slot.x - b.fx) * e; b.y = b.fy + (slot.y - b.fy) * e - Math.sin(p * Math.PI) * 30;
        if (clock - b.t0 > b.work) { slot.ball = null; b.mode = "free"; b.passed = true; b.y = slot.y + pool.size / 2 - R; b.vx = 40; b.vy = 60; }
        return;
      }
      if (k >= pool.count || !waiting.length) return;
      const next = waiting.shift();
      Object.assign(next, { mode: "held", fx: next.x, fy: next.y, t0: clock, work: rand(1, 1.7), vx: 0, vy: 0 });
      slot.ball = next;
    });
    if (waiting.length > 34 && pool.count < 6 && clock - pool.scaled > 4) { setWorkers(pool.count + 1); pool.scaled = clock; }
    say(queueMessage(waiting.length));
  }

  function runDoors(b) {
    const door = doors[b.door];
    if (!door || b.x > door.x) return;
    if (b.threat !== b.door) { b.door++; door.ok = clock; return; }
    door.no = clock; say(door.msg);
    b.refused = true; b.vx = 260; b.vy = -420; b.size = 1.4; fade(b);
    notes.push({ x: door.x, y: door.floor - door.h * 0.45, text: door.code, age: -0.8 });
  }

  /* Four round trips without batching; every row without an index. */
  const FOUND = 3, READERS = 3, RELEASE = 0.14, PATIENCE = 7;
  const trips = () => (table.batch ? 1 : 4);
  const pacePerRow = (fast) => (fast ? 0.05 : 0.65 / table.cells.length);
  const secondsEach = () => Math.max(RELEASE, ((table.index ? FOUND : table.cells.length) * trips() * pacePerRow(table.index)) / READERS);
  function showRows() { $("rowsRead").textContent = (table.index ? FOUND : table.cells.length) * trips(); }
  function runTable() {
    const s = stage, line = balls.filter((b) => b.mode === "free" && !b.passed && !b.refused);
    const stuck = line.filter((b) => b.counted && Math.abs(b.vx) < 70).length;
    for (const b of line) {
      if (b.counted) continue;
      b.counted = true;
      if (stuck * secondsEach() < PATIENCE) continue;
      b.refused = true; b.vx = rand(-160, -60); b.size = 1.5; fade(b); $("timeouts").textContent = ++table.timeouts;
      if (!notes.some((n) => n.age < 0.35)) notes.push({ x: b.x - 50, y: b.y + 40, text: "timeout", age: 0 });
    }
    const busy = balls.filter((b) => b.mode === "query");
    if (clock > table.ready && busy.length < READERS) {
      const first = line.filter((b) => !b.refused && b.x - s.gate < R * 9 && b.y > s.a.y2 - 90).sort((a, b) => a.x - b.x)[0];
      if (first) {
        table.ready = clock + RELEASE;
        Object.assign(first, { mode: "query", t0: clock, fx: first.x, fy: first.y, at: 0, fast: table.index, trips: trips(), vx: 0, vy: 0 });
        first.rows = Array.from({ length: FOUND }, () => (Math.random() * table.cells.length) | 0).sort((a, b) => a - b);
      }
    }
    for (const b of busy) walkTable(b);
  }
  function walkTable(b) {
    const cells = table.cells, path = b.fast ? b.rows : null, per = b.fast ? FOUND : cells.length;
    const pace = pacePerRow(b.fast), total = per * b.trips;
    const k = Math.min(total, Math.floor((clock - b.t0) / pace));
    while (b.at < k) {
      const i = path ? path[b.at % per] : b.at % per, cell = cells[i] ?? cells[0];
      cell.lit = clock; cell.hit = b.rows.includes(i); cell.c = b.c; b.x = cell.x; b.y = cell.y; b.at++;
    }
    if (k < total) return;
    Object.assign(b, { mode: "free", passed: true, y: table.bottom + R, vx: 0, vy: 40 });
  }

  /* Timeline of one file, in seconds: move, work, split, work, join, work, store. */
  const BEAT = { check: 0.4, split: 0.95, model: 1.35, join: 2.25, merge: 2.65, store: 3.1, end: 3.6 };
  const RETRY = 1.5;
  function runSteps() {
    const s = stage, t = s.tank;
    const waiting = balls.filter((b) => b.mode === "free" && !b.passed && b.x < t.x + t.w && b.y > t.top);
    const live = balls.filter((b) => b.mode === "steps");
    if (waiting.length && clock > flowJob.ready && live.length < 14) {
      const b = waiting.reduce((a, o) => (o.y > a.y ? o : a));
      flowJob.ready = clock + (waiting.length > 14 ? 0.24 : 0.42);
      Object.assign(b, { mode: "steps", t0: clock, fx: b.x, fy: b.y, fail: false, late: 0, vx: 0, vy: 0 });
    }
    for (const b of live) followSteps(b);
  }
  function followSteps(b) {
    const n = flowJob.nodes; let t = clock - b.t0;
    if (flowJob.failNext && t >= BEAT.model && t < BEAT.model + 0.1) { flowJob.failNext = false; b.fail = true; flowJob.broken = b; say("Part B failed. A and C keep their results while it waits and tries again."); }
    if (b.fail && t > BEAT.model + 0.3 && t < BEAT.model + 0.3 + RETRY - 0.5) n[2].bad = clock;
    if (b.fail && t > BEAT.model + RETRY && !b.told) { b.told = true; say("Second try worked. The file carried on as if nothing happened."); }
    b.late = b.fail ? RETRY : 0;
    if (t > BEAT.model && t < BEAT.join) [1, 2, 3].forEach((k) => { n[k].busy = clock; });
    if (b.late && t >= BEAT.join) { if (t < BEAT.join + RETRY) n[2].busy = clock; t = Math.max(BEAT.join - 0.001, t - RETRY); }
    if (t > BEAT.check && t < BEAT.split) n[0].busy = clock;
    if (t > BEAT.merge && t < BEAT.store) n[4].busy = clock;
    if (t > BEAT.store + 0.35) n[5].busy = clock;
    const go = (a, z, from, to) => { const p = Math.max(0, Math.min(1, (t - a) / (z - a))), e = p * p * (3 - 2 * p); return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }; };
    b.parts = null;
    if (t < BEAT.split) Object.assign(b, go(0, BEAT.check, { x: b.fx, y: b.fy }, n[0]));
    else if (t < BEAT.join) b.parts = [1, 2, 3].map((k) => go(BEAT.split, BEAT.model, n[0], n[k]));
    else if (t < BEAT.merge) b.parts = [1, 2, 3].map((k) => go(BEAT.join, BEAT.merge, n[k], n[4]));
    else Object.assign(b, go(BEAT.store, BEAT.store + 0.35, n[4], n[5]));
    if (t < BEAT.end) return;
    Object.assign(b, { mode: "free", passed: true, x: n[5].x, y: n[5].y + flowJob.size / 2, vx: 0, vy: 40 });
  }

  function runBooths(b) {
    const booth = booths[b.seen];
    if (!booth || b.x > booth.x) return;
    booth.flash = clock;
    if (b.bad === b.seen) Object.assign(b, { mode: "caught", fx: b.x, fy: b.y, t0: clock });
    else b.seen++;
  }
  function holdCaught(b) {
    const booth = booths[b.seen], t = clock - b.t0, up = Math.min(1, t / 0.3);
    b.x = b.fx + (booth.x - b.fx) * up; b.y = b.fy + (booth.y - b.fy) * up;
    if (t > 0.3 && !b.told) { b.told = true; say(booth.msg); }
    if (t < HELD) { booth.flash = clock; return; }
    Object.assign(b, { mode: "free", bad: -1, told: false, seen: b.seen + 1, vx: -40, vy: 0, y: booth.floor - R * 2.4 });
  }

  /* ---------- physics ---------- */
  function bounce(b, nx, ny, depth, spring) {
    b.x += nx * depth; b.y += ny * depth;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    const e = vn < -60 ? spring : 0;
    b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
  }
  function hitSegments(b) {
    if (b.refused) return;
    for (const s of stage.segs) {
      if (s.gate && b.passed) continue;
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
      const t = Math.max(0, Math.min(1, ((b.x - s.x1) * dx + (b.y - s.y1) * dy) / (dx * dx + dy * dy)));
      const ox = b.x - s.x1 - dx * t, oy = b.y - s.y1 - dy * t, d2 = ox * ox + oy * oy, reach = b.r + 4;
      if (d2 >= reach * reach || d2 === 0) continue;
      const d = Math.sqrt(d2); bounce(b, ox / d, oy / d, reach - d, 0.32);
    }
  }
  function hitMouse(b) {
    if (!mouse.on) return;
    const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy), reach = b.r + 26;
    if (d >= reach || d === 0) return;
    bounce(b, dx / d, dy / d, Math.min(reach - d, 5), 0.6); b.vx += (dx / d) * 40; b.vy += (dy / d) * 40;
  }
  function hitEachOther(free) {
    const cell = R * 2 + 1, grid = new Map();
    for (const b of free) {
      const cx = Math.floor(b.x / cell), cy = Math.floor(b.y / cell);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const near = grid.get((cx + i) * 100003 + cy + j);
        if (near) for (const o of near) {
          const dx = b.x - o.x, dy = b.y - o.y, d2 = dx * dx + dy * dy, reach = b.r + o.r;
          if (d2 >= reach * reach || d2 === 0) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (reach - d) / 2;
          b.x += nx * push; b.y += ny * push; o.x -= nx * push; o.y -= ny * push;
          const vn = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
          if (vn >= 0) continue;
          const imp = vn * (vn < -60 ? 0.62 : 0.5);
          b.vx -= imp * nx; b.vy -= imp * ny; o.vx += imp * nx; o.vy += imp * ny;
        }
      }
      const key = cx * 100003 + cy, list = grid.get(key);
      if (list) list.push(b); else grid.set(key, [b]);
    }
  }
  const mayWait = (b) => ["limit", "queue", "query", "steps"].includes(name) && !b.passed;
  function nudgeIfStuck(b, dt) {
    if (mayWait(b) || Math.hypot(b.vx, b.vy) > 22) { b.rest = 0; return; }
    b.rest += dt;
    if (b.rest < 1.3) return;
    b.rest = 0; b.vy = -rand(220, 420); b.vx = rand(-150, 150);
  }
  function moveFree(b, dt) {
    b.vy += GRAVITY * dt;
    const drag = 1 - 0.35 * dt; b.vx *= drag; b.vy *= drag;
    const v = Math.hypot(b.vx, b.vy); if (v > 1000) { b.vx *= 1000 / v; b.vy *= 1000 / v; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    hitSegments(b);
    if (!b.refused) demos[name].meet?.(b);
    hitMouse(b); nudgeIfStuck(b, dt);
  }
  function step(dt) {
    clock += dt; flow(dt);
    const free = [];
    for (const b of balls) {
      if (b.mode === "free") free.push(b);
      else if (b.mode === "caught") holdCaught(b);
    }
    for (const b of free) moveFree(b, dt);
    hitEachOther(free.filter((b) => b.mode === "free" && !b.refused));
  }

  /* ---------- drawing ---------- */
  function drawBall(b) {
    if (b.parts) { for (const p of b.parts) drawBall({ ...b, ...p, parts: null, r: b.r * 0.68 }); return; }
    const size = Math.max(0, Math.min(1, b.size));
    ctx.globalAlpha = b.refused ? 0.6 : 1;
    look.bead(b.x, b.y, b.r * size, COLORS[b.c], { vx: b.vx, vy: b.vy, bad: b.bad >= 0 || b.threat >= 0, clock });
    ctx.globalAlpha = 1;
  }
  function drawLimiter(s) {
    const open = clock < limiter.ready && limiter.ready - clock > 0.6 / limiter.rate;
    look.laser(s.gate, s.a.y2 - 96, s.gate, s.a.y2 - 2, open ? COLORS[0] : ALERT, open ? 0.08 : 1);
  }
  function drawDoors(s) {
    for (const d of doors) {
      const state = clock - (d.no ?? -9) < 0.7 ? "no" : clock - (d.ok ?? -9) < 0.18 ? "ok" : "idle", top = d.floor - d.h;
      look.gate(d.x, d.w, top, s.rampY, state, clock);
      look.text(d.name, d.x, top - 20, W < 500 ? 13 : 16, state === "no" ? ALERT : TEXT, true);
    }
  }
  function drawTable() {
    for (const c of table.cells) { const age = clock - c.lit; look.cell(c.x, c.y, table.pitch - 3, c.hit ? COLORS[c.c] : "#9a86ff", age < (c.hit ? 1 : 0.35) ? (c.hit ? 1 : 1 - age / 0.4) : 0); }
  }
  function drawSteps(s) {
    const n = flowJob.nodes, z = flowJob.size, small = W < 500, t = s.tank;
    look.glass(t.x + 6, s.a.y2 - 40, t.x + t.w - 6, t.bottom); look.text("S3 upload", t.x + t.w / 2, t.bottom + 26, small ? 12 : 14);
    for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]]) look.fibre(n[a], n[b]);
    for (const k of n) {
      const busy = clock - k.busy < 0.1;
      look.machine(k.x, k.y, z, { kind: k.name === "S3" ? "drum" : "bay", bad: clock - k.bad < 0.1, busy, light: busy ? COLORS[0] : LIT, clock });
      look.text(k.name, k.x, k.y - z * 0.6 - 8, small ? 11 : 14, TEXT, true);
    }
  }
  function drawWorkers(s) {
    const t = s.tank; look.glass(t.x + 4, t.top, t.x + t.w - 4, t.bottom);
    pool.slots.forEach(({ x, y, ball }, k) => {
      const progress = ball ? Math.max(0, Math.min(1, (clock - ball.t0 - 0.3) / (ball.work - 0.3))) : undefined;
      look.machine(x, y, pool.size, { kind: "bay", on: k < pool.count || !!ball, busy: !!ball, progress, clock });
    });
  }
  function drawBooths() {
    const passing = balls.filter((o) => !o.dying);
    for (const b of booths) {
      const held = passing.find((o) => o.mode === "caught" && booths[o.seen] === b);
      const near = held ?? passing.reduce((best, o) => (Math.hypot(o.x - b.x, o.y - b.floor) < Math.hypot((best?.x ?? 1e9) - b.x, (best?.y ?? 1e9) - b.floor) ? o : best), null);
      const eye = near ? Math.atan2(near.y - b.top - 40, near.x - b.x) : Math.PI / 2;
      look.camera(b.x, b.top, b.w, b.floor, eye, held ? "caught" : clock - (b.flash ?? -9) < 0.25 ? "seen" : "idle", clock);
      look.text(b.name, b.x, b.top - 10, W < 500 ? 13 : 16, held ? ALERT : TEXT, true);
    }
  }
  function draw() {
    ctx.setTransform(canvas.dpr, 0, 0, canvas.dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    look.backdrop(W, H); demos[name].draw(stage);
    for (const g of stage.segs) if (!g.gate) look.rail(g);
    for (const b of balls) drawBall(b);
    if (name === "limit") drawLimiter(stage);
    if (name === "query") look.laser(stage.gate, stage.a.y2 - 76, stage.gate, stage.a.y2 - 4, COLORS[0]);
    for (const n of notes) { ctx.globalAlpha = Math.max(0, Math.min(1, 2.2 - n.age * 2)); look.text(n.text, n.x, n.y + n.age * 60, 18, "#ff8ba0", true); ctx.globalAlpha = 1; }
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!paused) { carry += dt; while (carry >= STEP) { step(STEP); carry -= STEP; } showJobs(); }
    draw(); raf = requestAnimationFrame(frame);
  }

  /* ---------- the demos ---------- */
  const demos = {
    scale: { title: "System design at scale", text: "Start small, then raise the load. The part that fills up turns red. Add only what the system needs next.", rest: "", draw: drawPlan },
    review: { title: "Automated code review", text: "A real pull request on MeetingNotes. It was meant to remove microphone echo from transcripts.", note: "A real example, shortened. The full review is public: ", link: ["pull request 4", "https://github.com/sunny-github69/meeting-notes/pull/4"], story: stories.review, run: runStory, draw: drawStory },
    secure: { title: "API security", text: "Each light is a request. It has to pass three checks before it reaches any data. Try to sneak something past.", rest: "Everyone so far has the right pass.", every: 0.7, meet: runDoors, draw: drawDoors },
    query: { title: "Query optimisation", text: "Each cell is a row in the database. A slow query reads all of them, four times, while other requests wait and time out. Send some traffic, then turn on the two fixes.", rest: "", every: 1.3, run: runTable, draw: drawTable },
    steps: { title: "Cloud workflows", text: "A file lands in S3. A Lambda checks it, three parts run at the same time, and the results are merged and stored. If one part fails, only that part runs again.", rest: "Files are flowing through.", every: 1.2, run: runSteps, draw: drawSteps },
    queue: { title: "Scaling on demand", text: "Requests wait in the queue until a worker is free. A busy hour makes things slower, and nothing gets lost.", rest: "The queue is keeping up.", every: 0.5, run: runWorkers, draw: drawWorkers },
    limit: { title: "Rate limiting", text: "The gate lets a fair number through each second. When too many arrive at once, the rest are told to try again.", rest: "", every: 0.5, run: runLimiter, draw() {} },
    agents: { title: "AI agents", text: "Three small agents watch every change, and each one looks for a single kind of problem. Slip a bad change into the line.", rest: "Nothing suspicious so far.", every: 0.8, meet: runBooths, draw: drawBooths },
    shield: { title: "AI security", text: "One AI system with a guard at every step. Pick an attack, then switch the defences off and watch it again. A scripted example.", rest: "Pick an attack.", run: defence.step, draw: defence.draw },
    logs: { title: "AI log analyst", text: "What happens when a service starts failing at night.", story: stories.logs, run: runStory, draw: drawStory },
    rag: { title: "RAG engine", text: "How a question gets an answer from your own documents instead of a guess.", story: stories.rag, run: runStory, draw: drawStory },
    correct: { story: stories.correct, run: runStory, draw: drawStory },
    toolkit: { story: stories.toolkit, run: runStory, draw: drawStory },
    platform: { story: stories.platform, run: runStory, draw: drawStory }
  };

  /* ---------- buttons that start something ----------
     Until the result is in, the button has its own colour and fills up, then it goes back to normal by itself.
     done() says how far it is, from 0 to 1. It runs on the clock of the demo, so Pause stops it too. */
  let jobs = [];
  const finish = (el) => { el.classList.remove("running"); el.style.removeProperty("--done"); };
  function clearJobs() { for (const j of jobs) finish(j.el); jobs = []; }
  function track(el, done) {
    jobs = jobs.filter((j) => j.el !== el); jobs.push({ el, done, best: 0, full: 0 });
    el.style.setProperty("--done", 0); el.classList.add("running");
  }
  function showJobs() {
    jobs = jobs.filter((j) => {
      if (j.best >= 1 && clock - j.full > 0.45) { finish(j.el); return false; }
      if (j.best >= 1) return true;
      j.best = Math.max(j.best, Math.min(1, j.done())); j.full = clock;
      j.el.style.setProperty("--done", j.best.toFixed(3)); return true;
    });
  }
  const timed = (seconds) => { const from = clock; return () => (clock - from) / seconds; };
  /* Half of the bar is for arriving, the other half for being dealt with. */
  const settled = (b) => !b || b.passed || b.refused || !balls.includes(b);
  const share = (b) => (b === undefined ? 0 : settled(b) ? 1 : b.mode === "steps" ? 0.5 + (0.5 * (clock - b.t0)) / (BEAT.end + b.late) : 0.5 * Math.max(0, Math.min(1, (gx - b.x) / (gx - stage.a.x2))));
  const crowd = (group) => () => group.reduce((sum, b) => sum + share(b), 0) / group.length;
  const toDoor = (b) => () => (settled(b) ? 1 : (0.97 * (gx - b.x)) / (gx - doors[b.threat].x));
  const HELD = 1.8;
  const toBooth = (b, k) => () => (!b || !balls.includes(b) || b.seen > k ? 1 : b.mode === "caught" ? 0.7 + (0.3 * (clock - b.t0)) / HELD : (0.7 * (gx - b.x)) / (gx - booths[k].x));
  const secondTry = () => {
    const from = clock;
    return () => { const b = flowJob.broken; return b ? (b.passed ? 1 : 0.4 + (0.6 * (clock - b.t0 - BEAT.model)) / (BEAT.end + RETRY - BEAT.model)) : Math.min(0.4, (clock - from) / 8); };
  };
  function startAttack(key) { const seconds = defence.attack(key); clearJobs(); track(document.querySelector(`.chips [data-attack="${key}"]`), timed(seconds)); }

  /* ---------- the demos that tell a story ---------- */
  function drawStory() { demos[name].story.draw(play.t, clock); }
  function showStep() {
    const story = demos[name].story, at = story.stepAt(play.t); if (at === play.at) return;
    play.at = at;
    if (!dialog.open) { playing?.host.querySelectorAll("[data-step]").forEach((li) => li.classList.toggle("now", +li.dataset.step === at)); return; }
    if (at >= 0) say(story.steps[at].say);
    [...$("script").children].forEach((li, i) => { li.className = i < at ? "done" : i === at ? "now" : ""; if (i === at) li.firstElementChild.setAttribute("aria-current", "step"); else li.firstElementChild.removeAttribute("aria-current"); });
  }
  function runStory(dt) {
    if (!play.on) return;
    const { total } = demos[name].story; play.t = Math.min(total, play.t + dt); play.on = play.t < total; showStep();
  }
  function playFrom(k) {
    const { story } = demos[name]; play.t = story.starts[k]; play.on = true; play.at = -1; showStep();
    $("play").textContent = "Run it again"; track($("play"), () => play.t / story.total);
  }
  function openStory(d) {
    Object.assign(play, { t: -1, on: false, at: -1 }); $("play").textContent = "Run it"; $("script").replaceChildren();
    $("status").classList.toggle("told", !!d.story); if (d.story) box.after($("status")); else dialog.append($("status"));
    if (!d.story) return;
    $("script").append(...d.story.steps.map((step, k) => {
      const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.className = "quiet"; b.textContent = step.name;
      on(b, "click", () => playFrom(k)); li.append(b); return li;
    }));
    const link = document.createElement("a"); if (d.link) { link.textContent = d.link[0]; link.href = d.link[1]; }
    $("scriptNote").replaceChildren(d.note ?? "A scripted example with made-up data.", ...(d.link ? [link] : []));
  }

  /* ---------- open and close ---------- */
  function reset() {
    clearJobs(); balls = []; notes = []; pending = []; clock = carry = nextDrop = 0;
    limiter.ready = limiter.passed = limiter.refused = table.ready = table.timeouts = flowJob.ready = pool.scaled = 0;
    flowJob.failNext = false; flowJob.broken = null; table.index = table.batch = $("useIndex").checked = $("useBatch").checked = false;
    for (const o of [...doors, ...booths]) o.ok = o.no = o.flash = -9;
    for (const id of ["passed", "refused", "timeouts"]) $(id).textContent = 0;
    setWorkers(4); defence.reset(); $("guard").checked = true;
    plan.load = 0; $("load").value = 0; showLoad();
    document.querySelectorAll("[data-part]").forEach((c) => { c.checked = plan.parts[c.dataset.part] = false; });
  }
  function open(key, touring = false) {
    stopCards(); dialog.dataset.show = key; clearJobs();
    const d = demos[key]; name = key; openStory(d);
    $("demoTitle").textContent = d.title; $("demoText").textContent = d.text; $("status").textContent = d.rest ?? "";
    document.querySelectorAll(".controls").forEach((c) => c.classList.toggle("on", c.dataset.for.split(" ").includes(key)));
    cancelAnimationFrame(raf); if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0;
    layout(); reset(); setPaused(calm.matches);
    for (let i = 0; i < 5 / STEP; i++) step(STEP);
    if (d.story && !touring && !paused) playFrom(0);
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  dialog.addEventListener("close", () => { if (dialog.open) return; endTour(); cancelAnimationFrame(raf); play.on = false; clearJobs(); balls = []; mouse.on = false; nextCard(); });
  $("close").addEventListener("click", () => dialog.close());
  if (!("closedBy" in HTMLDialogElement.prototype)) dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  document.querySelectorAll("[data-demo]").forEach((b) => b.addEventListener("click", () => {
    greeter.stop(); globe.stop(); buddy.stop(); open(b.dataset.demo);
    if (b.dataset.attack) startAttack(b.dataset.attack);
  }));
  new ResizeObserver(() => {
    if (!dialog.open || (box.clientWidth === W && box.clientHeight === H)) return;
    balls = []; layout();
  }).observe(box);

  /* ---------- controls ---------- */
  /* Returns the group: a place stays undefined until its ball has come in. */
  const pour = (n, over) => { const group = new Array(n).fill(undefined); for (let i = 0; i < n; i++) pending.push({ at: clock + (i / n) * over, run: () => { group[i] = enter(); } }); return group; };
  function showLoad() { const text = LOADS[plan.load].toLocaleString("en"); $("loadOut").textContent = text; $("load").setAttribute("aria-valuetext", text); }
  function setPaused(v) { paused = v; $("pause").textContent = v ? "Play" : "Pause"; if (tour.at >= 0) helper[v ? "rest" : "start"](); }
  const on = (el, type, run) => el.addEventListener(type, (e) => { setPaused(false); run(e); });
  $("pause").addEventListener("click", () => setPaused(!paused));
  on($("rate"), "input", (e) => { limiter.rate = +e.target.value; $("rateOut").textContent = e.target.value; });
  on($("load"), "input", (e) => { plan.load = +e.target.value; showLoad(); });
  document.querySelectorAll("[data-part]").forEach((c) => on(c, "change", () => { plan.parts[c.dataset.part] = c.checked; }));
  on($("play"), "click", () => playFrom(0));
  on($("burst"), "click", (e) => track(e.currentTarget, crowd(pour(30, 1.6))));
  on($("flood"), "click", (e) => track(e.currentTarget, crowd(pour(40, 5))));
  on($("more"), "click", (e) => { setWorkers(pool.count + 1); track(e.currentTarget, timed(0.5)); });
  on($("less"), "click", (e) => { setWorkers(pool.count - 1); track(e.currentTarget, timed(0.5)); });
  on($("traffic"), "click", (e) => track(e.currentTarget, crowd(pour(40, 6))));
  on($("useIndex"), "change", (e) => { table.index = e.target.checked; showRows(); });
  on($("useBatch"), "change", (e) => { table.batch = e.target.checked; showRows(); });
  document.querySelectorAll(".chips [data-attack]").forEach((b) => on(b, "click", () => startAttack(b.dataset.attack)));
  on($("guard"), "change", (e) => { const again = defence.guard(e.target.checked); if (again) startAttack(again); });
  on($("dropFile"), "click", (e) => { say("A new file is on its way to S3."); track(e.currentTarget, crowd(pour(3, 0.4))); });
  on($("failStep"), "click", (e) => { flowJob.failNext = true; flowJob.broken = null; say("The next file is in for a rough time."); pour(1, 0); track(e.currentTarget, secondTry()); });
  document.querySelectorAll("[data-bad]").forEach((b) => on(b, "click", () => { say("On its way down the line."); track(b, toBooth(enter({ bad: +b.dataset.bad }), +b.dataset.bad)); }));
  document.querySelectorAll("[data-threat]").forEach((b) => on(b, "click", () => { say("Walking up to the doors."); track(b, toDoor(enter({ threat: +b.dataset.threat }))); }));
  box.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = box.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; });
  box.addEventListener("pointerleave", () => { mouse.on = false; });

  /* ---------- the tour: the guide opens each demo, flies to its controls, presses them and says what is happening ---------- */
  const globe = createGlobe($("globe"), calm);
  const greeter = createRobot(document.querySelector("#tour .bot"), calm), helper = createRobot(document.querySelector("#guide .bot"), calm);
  const buddy = createRobot(document.querySelector("#buddy .bot"), calm), homes = document.querySelectorAll("#tour .bot, #buddy .bot");
  const nap = (ms) => new Promise((done) => setTimeout(done, ms));
  const part = (k) => [`[data-part="${k}"]`];
  /* Each stop is a demo and its beats. A beat has: at (second), say, press (list of [selector, slider value]),
     mood (the guide's face once that is done) and after (a result to wait for, because demos do not run to a fixed clock).
     The last beat has nothing to say and only marks the end.
     takes is how many seconds the stop lasts in practice, waits included. The timeline is drawn from it. */
  const TOUR = [
    { demo: "shield", takes: 38, beats: [
      { at: 0, say: "AI systems get attacked in new ways, so this one has a guard at every step." },
      { at: 4, say: "Here is an order hidden inside a web page.", press: [['.chips [data-attack="inject"]']] },
      { at: 11, say: "Now the same attack with the defences off.", press: [["#guard"]], mood: "worried", after: /^Stopped/ },
      { at: 18, say: "Back on. And next, an attack nobody has seen before.", press: [["#guard"], ['.chips [data-attack="heal"]']], after: /^The model obeyed/ },
      { at: 24, say: "It repaired itself and learned. The second try stops at the door.", mood: "happy", after: /at the door/ },
      { at: 29 }] },
    { demo: "agents", takes: 11, beats: [
      { at: 0, say: "These are my colleagues. Each one looks for one kind of problem.", mood: "happy" },
      { at: 4, say: "Here is a change with a missing test. Watch the middle one.", press: [['[data-bad="1"]']] },
      { at: 10, after: /stopped it/ }] },
    { demo: "review", takes: 21, beats: [
      { at: 0, say: "Every change gets reviewed. This is a real one from Sunny’s own app.", press: [["#play"]] },
      { at: 8, say: "Look, my colleague found a bug that would have changed what people said." },
      { at: 16, say: "Fixed first, merged after.", mood: "happy" },
      { at: 21 }] },
    { demo: "logs", takes: 20, beats: [
      { at: 0, say: "When something fails at night, this agent finds out why.", press: [["#play"]] },
      { at: 13, say: "The team wakes up to an answer, not to an alarm.", mood: "happy" },
      { at: 20 }] },
    { demo: "rag", takes: 17, beats: [
      { at: 0, say: "And this engine answers from your own documents.", press: [["#play"]] },
      { at: 12, say: "It shows the page too, so nobody has to trust it blindly.", mood: "happy" },
      { at: 17 }] },
    { demo: "scale", takes: 31, beats: [
      { at: 0, say: "Sunny starts with the load a system has today. This one is small, so one server is enough." },
      { at: 5, say: "Now ten times more traffic. The server fills up.", press: [["#load", 1]], mood: "worried" },
      { at: 10, say: "More servers behind a load balancer fix that.", press: [part("lb")], mood: "happy" },
      { at: 14, say: "Ten times more again, and now the database is the problem.", press: [["#load", 2]], mood: "worried" },
      { at: 19, say: "A cache answers the repeated reads, and a queue smooths the writes.", press: [part("cache"), part("queue")], mood: "happy" },
      { at: 25, say: "At 50,000 a second, read replicas share the rest.", press: [["#load", 3], part("replicas")], mood: "happy" },
      { at: 31 }] },
    { demo: "secure", takes: 22, beats: [
      { at: 0, say: "Every request passes three checks: login, access and input." },
      { at: 4, say: "This one has no login.", press: [['[data-threat="0"]']] },
      { at: 9, say: "This one wants another customer’s data.", press: [['[data-threat="1"]']], after: /^Turned away/ },
      { at: 15, say: "And this one hides SQL in its input. None of them get in.", press: [['[data-threat="2"]']], after: /^Turned away/ },
      { at: 19, after: /^Turned away/ }] },
    { demo: "queue", takes: 19, beats: [
      { at: 0, say: "Slow work goes into a queue, so nobody has to wait for it." },
      { at: 4, say: "Here comes a busy hour.", press: [["#flood"]], mood: "worried" },
      { at: 9, say: "The queue grows, so I’ll add two workers.", press: [["#more"], ["#more"]] },
      { at: 15, say: "It catches up again, and no request was lost.", mood: "happy" },
      { at: 19 }] },
    { demo: "steps", takes: 16, beats: [
      { at: 0, say: "Big jobs are split into steps, and some of them run side by side." },
      { at: 4, say: "Let me break one of them.", press: [["#failStep"]], mood: "worried" },
      { at: 11, say: "Only the broken step ran again. The rest kept their results.", mood: "happy", after: /^Second try/ },
      { at: 15 }] },
    { demo: "limit", takes: 11, beats: [
      { at: 0, say: "The gate lets through a fair number each second." },
      { at: 4, say: "Thirty at once is too many, so the rest are told to try again.", press: [["#burst"]] },
      { at: 11 }] },
    { demo: "query", takes: 24, beats: [
      { at: 0, say: "A slow query reads every row. Let me send some traffic.", press: [["#traffic"]], mood: "worried" },
      { at: 8, say: "Requests pile up. An index finds the right rows straight away.", press: [["#useIndex"]] },
      { at: 13, say: "And one query does the work of four. Now it keeps up.", press: [["#useBatch"]], mood: "happy" },
      { at: 19, say: "That’s the tour. If you liked it, Sunny is one message away.", mood: "happy", wave: true },
      { at: 24 }] }
  ];
  const LONGEST_WAIT = 20;
  const tour = { at: -1, beat: 0, time: 0, waited: 0, held: false, timer: 0, visit: 0, spent: 0 };

  /* Wait for the hand to get there, but never longer than the limit. */
  async function touching(limit) { const until = performance.now() + limit; do await nap(40); while (!helper.arrived() && performance.now() < until); }
  async function pressAll(list) {
    const visit = tour.visit, gone = () => visit !== tour.visit || tour.held;
    for (const [selector, value] of list) {
      while (paused && !gone()) await nap(100);
      if (gone()) return;
      const el = document.querySelector(selector), slides = value !== undefined;
      el.scrollIntoView({ block: "nearest" });
      const r = el.getBoundingClientRect(), edge = dialog.getBoundingClientRect(), THUMB = 16;
      const reach = (part, isNew) => helper.reach(r.left + (slides ? THUMB / 2 + (r.width - THUMB) * part : r.width / 2), r.top + Math.min(r.height * 0.55, 24), edge, isNew);
      reach(el.value / el.max, true);
      await touching(2500);
      while (paused && !gone()) await nap(100);
      if (gone()) return;
      helper.press(); await touching(600);
      el.classList.add("pressed"); setTimeout(() => el.classList.remove("pressed"), 700);
      if (slides) { reach(value / el.max); await touching(900); el.value = value; el.dispatchEvent(new Event("input")); } else el.click();
      await nap(170); helper.release(); await nap(200);
    }
  }
  /* ---------- the timeline: one piece per stop, as long as the stop lasts ---------- */
  const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const WHOLE = TOUR.reduce((sum, s) => sum + s.takes, 0);
  $("track").append(...TOUR.map((s) => { const i = document.createElement("i"); i.style.flexGrow = s.takes; return i; }));
  function showTime() {
    const before = TOUR.slice(0, tour.at).reduce((sum, s) => sum + s.takes, 0), here = Math.min(tour.spent, TOUR[tour.at].takes);
    [...$("track").children].forEach((i, k) => i.style.setProperty("--done", k < tour.at ? 1 : k > tour.at ? 0 : here / TOUR[k].takes));
    $("timeSpent").textContent = `${clockText(before + here)} of ${clockText(WHOLE)}`;
    $("timeNext").textContent = tour.held ? "Waiting for you" : tour.at < TOUR.length - 1 ? `Next: ${demos[TOUR[tour.at + 1].demo].title}` : "Last stop";
  }
  async function perform(b) {
    const visit = tour.visit;
    $("guideText").textContent = b.say; helper.talk(b.say.length * 0.045); helper.look(0.35, 0.8);
    helper.mood(b.press ? "calm" : b.mood ?? "calm");
    if (b.wave) { helper.wave(3); helper.hop(); }
    if (!b.press) return;
    await pressAll(b.press);
    if (visit !== tour.visit) return;
    helper.home(); if (!tour.held) helper.mood(b.mood ?? "calm");
  }
  function stop(k) {
    Object.assign(tour, { at: k, beat: 0, time: 0, waited: 0, held: false, spent: 0 }); tour.visit++;
    open(TOUR[k].demo, true); setPaused(false); helper.home();
    $("guide").hidden = $("timeline").hidden = false; $("demoText").hidden = true; dialog.classList.add("touring");
    $("guideCount").textContent = `${k + 1} of ${TOUR.length}`;
    $("back").disabled = k === 0; $("next").textContent = k === TOUR.length - 1 ? "Finish" : "Next"; showTime();
  }
  function nextBeat(dt) {
    const b = TOUR[tour.at].beats[tour.beat];
    if (!b) return;
    if (b.after && tour.time >= b.at - 2 && !b.after.test($("status").textContent) && (tour.waited += dt) < LONGEST_WAIT) return;
    tour.time += dt;
    if (tour.time < b.at) return;
    tour.beat++; tour.waited = 0;
    if (b.say) perform(b); else if (tour.at < TOUR.length - 1) stop(tour.at + 1);
  }
  function startTour(guide) {
    const from = guide.centre();
    clearInterval(tour.timer); stop(0); $("next").focus();
    greeter.stop(); globe.stop(); buddy.stop(); for (const bot of homes) bot.style.visibility = "hidden"; helper.arriveFrom(from);
    let before = performance.now();
    tour.timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(0.5, (now - before) / 1000); before = now;
      if (!paused && !tour.held) { tour.spent += dt; nextBeat(dt); }
      if (tour.at >= 0) showTime();
    }, 100);
  }
  function endTour() {
    if (tour.at < 0) { wake(); stirBuddy(); return; }
    clearInterval(tour.timer); tour.at = -1; tour.visit++; helper.stop();
    $("guide").hidden = $("timeline").hidden = true; $("demoText").hidden = false; dialog.classList.remove("touring");
    for (const bot of homes) bot.style.visibility = "";
    wake(); stirBuddy(); const guide = greeterSeen ? greeter : buddy; guide.wave(); guide.hop();
  }
  $("tour").addEventListener("click", () => startTour(greeter));
  $("next").addEventListener("click", () => (tour.at === TOUR.length - 1 ? dialog.close() : stop(tour.at + 1)));
  $("back").addEventListener("click", () => stop(Math.max(0, tour.at - 1)));
  /* When visitors try a control themselves, the guide waits for them. */
  document.querySelectorAll(".controls").forEach((c) => c.addEventListener("click", (e) => {
    if (!e.isTrusted || tour.at < 0 || !e.target.closest("button, input, label")) return;
    tour.held = true; helper.home(); helper.mood("happy");
    $("guideText").textContent = "Go ahead, try it yourself. Press Next when you are ready.";
  }));

  /* ---------- the demos on the cards ----------
     There is one engine, so one card plays at a time: the one under the pointer or with the focus, otherwise the cards on
     screen take turns. The others keep their last picture. With reduced motion, or motion paused, there are only pictures. */
  const load = (n) => () => { plan.load = n; }, grow = (key) => () => { plan.parts[key] = true; };
  /* room: the least width a demo needs on a very small card. lasts: seconds a card plays. picture: the second shown before it has played. beats: what happens, and when. */
  const SHOWS = {
    agents: { lasts: 12, picture: 1.9, beats: [[0.4, () => enter({ bad: 0 })], [4, () => enter({ bad: 2 })], [7, () => enter({ bad: 1 })]] },
    review: { picture: 9.7 },
    scale: { lasts: 13, picture: 9.5, beats: [[1.2, load(1)], [2.8, grow("lb")], [4.2, load(2)], [5.8, grow("cache")], [7.2, load(3)], [8.6, grow("queue")], [9.8, grow("replicas")]] },
    secure: { lasts: 11, picture: 2.4, beats: [[0.3, () => enter({ threat: 1 })], [3.6, () => enter({ threat: 2 })], [6.4, () => enter({ threat: 0 })]] },
    queue: { room: 400, lasts: 12, picture: 4, beats: [[0.4, () => pour(26, 3)]] },
    steps: { room: 400, lasts: 11, picture: 3, beats: [[0.2, () => pour(3, 0.6)], [4, () => { flowJob.failNext = true; pour(2, 0.4); }]] },
    limit: { lasts: 11, picture: 3.2, beats: [[0.6, () => pour(26, 2.4)], [6, () => pour(20, 2)]] },
    query: { lasts: 13, picture: 2.5, beats: [[0.2, () => pour(8, 3)], [6, () => { table.index = true; }], [8, () => pour(14, 3)]] },
    logs: { picture: 5.4 }, rag: { picture: 8 }, correct: { picture: 7 }, toolkit: { picture: 10.5 }, platform: { picture: 13.8 }, shield: { picture: 2.1 }
  };
  const cards = [...document.querySelectorAll("[data-peek]")].map((el) => {
    const screen = document.createElement("canvas"); screen.setAttribute("aria-hidden", "true"); el.append(screen);
    return { el, key: el.dataset.peek, screen, host: el.closest("li, article, .defend"), seen: false };
  });
  let playing = null, chosen = null, cardRaf = 0, painting = false;
  const unpainted = [];
  /* A card is small, so its demo is laid out larger and then scaled down. */
  function prepare(card) {
    const { story } = demos[card.key], r = card.el.getBoundingClientRect(), w = Math.max(r.width, r.width > 440 ? 640 : r.width > 200 ? 400 : SHOWS[card.key].room ?? 300), dpr = Math.min(devicePixelRatio || 1, 2);
    name = card.key; Object.assign(play, { t: story ? 0 : -1, on: false, at: -1 }); layout(w, (w * r.height) / r.width); reset();
    card.screen.width = r.width * dpr; card.screen.height = r.height * dpr;
    if (story) { play.on = true; return; }
    advance(4); for (const [at, run] of card.key === "shield" ? nextAttack(card) : SHOWS[card.key].beats) pending.push({ at: clock + at, run });
  }
  /* The AI security picture shows one attack at a time: the one pointed at in the list, otherwise the next in line. */
  function nextAttack(card) {
    const key = card.first ? card.attack ?? defence.keys[(card.turn = ((card.turn ?? -1) + 1) % defence.keys.length)] : "inject", START = 0.2, READ = 2.6;
    caption = card.host.querySelector(".caption"); card.lasts = START + defence.takes(key) + READ;
    if (card.first) for (const b of card.host.querySelectorAll("[data-attack]")) b.classList.toggle("now", b.dataset.attack === key);
    return [[START, () => defence.attack(key)]];
  }
  function advance(seconds) { for (let i = 0; i < seconds / STEP; i++) step(STEP); }
  function paint(card) { draw(); card.screen.getContext("2d").drawImage(canvas, 0, 0, card.screen.width, card.screen.height); card.el.classList.add("on"); }
  /* A card that is cut short goes back to its first picture, so it never stays on a half-empty scene. */
  function stopCards() {
    cancelAnimationFrame(cardRaf);
    if (playing) { playing.screen.getContext("2d").drawImage(playing.first, 0, 0, playing.screen.width, playing.screen.height); if (caption) caption.textContent = playing.words; }
    finishCard();
  }
  function finishCard() { playing?.host.querySelectorAll(".now").forEach((el) => el.classList.remove("now")); playing = caption = null; }
  function nextCard() {
    stopCards(); if (dialog.open) return;
    if (unpainted.length) { if (!painting) { painting = true; idle(paintNext); } return; }
    if (still || calm.matches) return;
    const seen = cards.filter((c) => c.seen && c.first), after = seen.find((c) => cards.indexOf(c) > nextCard.last) ?? seen[0], card = chosen?.first ? chosen : after;
    if (card) playCard(card);
  }
  nextCard.last = -1;
  function playCard(card) {
    stopCards(); playing = card; nextCard.last = cards.indexOf(card); prepare(card);
    const lasts = card.lasts ?? SHOWS[card.key].lasts ?? demos[card.key].story.total + 0.6; let before = performance.now(), spent = 0, owed = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - before) / 1000); before = now; spent += dt; owed += dt;
      while (owed >= STEP) { step(STEP); owed -= STEP; }
      paint(card); if (spent < lasts) cardRaf = requestAnimationFrame(tick); else { finishCard(); nextCard(); }
    };
    cardRaf = requestAnimationFrame(tick);
  }
  /* The first pictures are painted one by one, in quiet moments, shortly before the cards scroll into view. */
  const idle = (run) => (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 150 }) : setTimeout(run, 60));
  function paintNext() {
    painting = false; if (dialog.open) return;
    const card = unpainted.shift(); if (!card) return;
    prepare(card); advance(SHOWS[card.key].picture); paint(card); card.words = caption?.textContent; caption = null;
    card.first = document.createElement("canvas"); card.first.width = card.screen.width; card.first.height = card.screen.height; card.first.getContext("2d").drawImage(card.screen, 0, 0);
    nextCard();
  }
  /* The engine is shared, so a card that is playing in view is not interrupted to paint others that are still out of view. */
  const near = new IntersectionObserver((changes) => {
    for (const e of changes) if (e.isIntersecting) { near.unobserve(e.target); unpainted.push(cards.find((c) => c.el === e.target)); }
    if (unpainted.length && !playing) nextCard();
  }, { rootMargin: "900px" });
  const onScreen = new IntersectionObserver((changes) => {
    for (const e of changes) cards.find((c) => c.el === e.target).seen = e.intersectionRatio >= 0.6;
    if (!playing?.seen || cards.some((c) => c.seen && !c.first)) nextCard();
  }, { threshold: 0.6 });
  for (const card of cards) {
    near.observe(card.el); onScreen.observe(card.el);
    const choose = () => { chosen = card; if (playing !== card) nextCard(); }, leave = () => { if (chosen === card) chosen = null; };
    card.host.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !cards.some((c) => c.host.querySelector(":focus-visible"))) choose(); }); card.host.addEventListener("pointerleave", leave);
    card.host.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) choose(); }); card.host.addEventListener("focusout", leave);
    if (card.key !== "shield") continue;
    for (const b of card.host.querySelectorAll("[data-attack]")) {
      const show = () => { card.attack = b.dataset.attack; chosen = card; nextCard(); }, off = () => { card.attack = null; };
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(); }); b.addEventListener("pointerleave", off);
      b.addEventListener("focus", () => { if (b.matches(":focus-visible")) show(); }); b.addEventListener("blur", off);
    }
  }

  /* The front page robot stays awake while the visitor is active, and dozes off after a few quiet seconds. */
  const AWAKE_FOR = 5000;
  let dozing = 0, greeterSeen = true, still = false;
  function wake() {
    if (calm.matches || dialog.open || !greeterSeen || still) return;
    if (greeterSeen && document.querySelector("#tour .bot").dataset.mood === "asleep") greeter.hop();
    greeter.mood($("tour").matches(":hover") ? "happy" : "calm"); greeter.start(); globe.start();
    clearTimeout(dozing); dozing = setTimeout(() => { greeter.drift(0, 0); greeter.rest(); globe.rest(); greeter.mood("asleep"); }, AWAKE_FOR);
  }
  addEventListener("pointermove", (e) => {
    if (dialog.open || !greeterSeen || still) return;
    const c = greeter.centre(), dx = (e.clientX - c.x) / 320, dy = (e.clientY - c.y) / 260;
    greeter.look(dx, dy); globe.look(dy); greeter.drift(Math.max(-1, Math.min(1, dx)) * 16, Math.max(-1, Math.min(1, dy)) * 10); wake();
  }, { passive: true });
  for (const type of ["scroll", "keydown", "pointerdown"]) addEventListener(type, wake, { passive: true });
  /* One button stops everything that moves by itself on the page. */
  $("motion").addEventListener("click", () => {
    still = !still; document.documentElement.classList.toggle("still", still);
    $("motion").setAttribute("aria-label", still ? "Play motion" : "Pause motion");
    if (still) { clearTimeout(dozing); greeter.drift(0, 0); greeter.rest(); globe.rest(); greeter.mood("calm"); clearTimeout(buddyDoze); buddy.rest(); buddy.mood("calm"); } else { wake(); stirBuddy(); }
    if (still) stopCards(); else nextCard();
  });
  $("tour").addEventListener("pointerenter", () => { if (still) return; greeter.wave(); greeter.hop(-160); });
  new IntersectionObserver(([entry]) => { greeterSeen = entry.isIntersecting; if (greeterSeen) wake(); else { clearTimeout(dozing); greeter.stop(); globe.stop(); } showBuddy(); }).observe($("tour"));

  /* The small robot in the corner: it comes along once the front page robot is out of view, and says one line per section.
     Pressing it starts the tour. The visitor can send it away for the rest of the visit. */
  const LINES = {
    "ai-security": "Open an attack, then switch the defences off.", experience: "This is how a request travels.", practice: "These are all live. Open one and play.",
    skills: "Pick a project to see what is inside.", projects: "Small tools for real problems.", contact: "That’s everything. Say hello!"
  };
  const corner = $("buddy"), told = new Set();
  let buddyOut = false, buddyDoze = 0, hush = 0, section = "", sentAway = false;
  try { sentAway = sessionStorage.getItem("robot") === "away"; } catch { /* storage can be switched off, then it simply comes back */ }
  function stirBuddy() {
    if (!buddyOut || still || calm.matches || dialog.open) return;
    if (corner.querySelector(".bot").dataset.mood === "asleep") buddy.mood("calm");
    buddy.start(); clearTimeout(buddyDoze); buddyDoze = setTimeout(() => { buddy.look(0, 0); buddy.rest(); buddy.mood("asleep"); }, AWAKE_FOR);
  }
  function showBuddy() {
    const out = !greeterSeen && !sentAway; if (out === buddyOut) return;
    if (!out && corner.contains(document.activeElement)) $("tour").focus({ preventScroll: true });
    buddyOut = out; corner.classList.toggle("on", out);
    if (!out) { buddy.stop(); clearTimeout(buddyDoze); corner.classList.remove("says"); return; }
    const from = greeter.centre(); if (!still) buddy.arriveFrom({ ...from, y: Math.max(-90, from.y) }); stirBuddy(); tell();
  }
  function tell() {
    if (!buddyOut || dialog.open || told.has(section) || !LINES[section]) return;
    told.add(section); corner.firstElementChild.textContent = LINES[section]; corner.classList.add("says"); stirBuddy();
    buddy.talk(LINES[section].length * 0.045); buddy.mood(section === "contact" ? "happy" : "calm"); if (section === "contact") buddy.wave();
    clearTimeout(hush); hush = setTimeout(() => corner.classList.remove("says"), 4500);
  }
  /* A section counts once it has been in the middle of the screen for a moment, so jumping past it stays quiet. */
  const middle = new IntersectionObserver((changes) => { for (const e of changes) if (e.isIntersecting) { section = e.target.id; setTimeout(() => { if (section === e.target.id) tell(); }, 400); } }, { rootMargin: "-45% 0px -50%" });
  for (const id of Object.keys(LINES)) middle.observe($(id));
  $("buddyGo").addEventListener("click", () => { corner.classList.remove("says"); startTour(buddy); });
  $("buddyGo").addEventListener("pointerenter", () => { if (!still) { stirBuddy(); buddy.wave(); } });
  $("buddyOff").addEventListener("click", () => { sentAway = true; showBuddy(); try { sessionStorage.setItem("robot", "away"); } catch { /* see above */ } });
  addEventListener("pointermove", (e) => { if (!buddyOut || dialog.open || still) return; const c = buddy.centre(); buddy.look((e.clientX - c.x) / 400, (e.clientY - c.y) / 400); stirBuddy(); }, { passive: true });
  for (const type of ["scroll", "keydown", "pointerdown"]) addEventListener(type, stirBuddy, { passive: true });

  /* The welcome: the robot flies in, waves, introduces itself and points at the invitation. It plays once. */
  const bubble = $("bubble"), halves = Math.round(WHOLE / 30), minutes = `${Math.floor(halves / 2)}${halves % 2 ? "½" : ""}`;
  function speak(head, text) {
    bubble.querySelector("b").textContent = head; bubble.lastElementChild.textContent = text;
    if (calm.matches) return;
    bubble.animate([{ opacity: 0, translate: "0 10px", scale: "0.94" }, { opacity: 1, translate: "0 0", scale: "1" }], { duration: 320, easing: "cubic-bezier(.2, .9, .3, 1.2)" });
    greeter.talk((head.length + text.length) * 0.045);
  }
  const invite = () => speak("Want a tour?", `Click me. It takes about ${minutes}\u00a0minutes.`);
  async function welcome(wasSlow) {
    if (calm.matches || scrollY > innerHeight / 2) { invite(); return; }
    const busy = () => dialog.open || still;
    const lines = [
      wasSlow ? [() => greeter.wave(1.8), "Here I am!", "Thanks for waiting on that slow connection.", 3200] : [() => greeter.wave(1.8), "Hi, welcome!", "Good to see you here.", 2400],
      [() => greeter.hop(-200), "I’m Sunny’s guide", "I can show you how everything here works.", 2900]
    ];
    speak(lines[0][1], lines[0][2]);
    if (!wasSlow) greeter.arriveFrom({ x: -90, y: innerHeight * 0.75, width: 60 }); wake(); await nap(700);
    for (const [act, head, text, ms] of lines) {
      if (busy()) break;
      wake(); if (head !== bubble.querySelector("b").textContent) speak(head, text);
      act(); await nap(ms);
    }
    invite();
    if (busy() || !greeterSeen) return;
    wake(); greeter.mood("happy"); bubble.classList.add("invite");
    const r = bubble.getBoundingClientRect(), beside = r.left > $("tour").firstElementChild.getBoundingClientRect().right;
    if (beside) greeter.point(r.left + 12, r.top + r.height * 0.75); else greeter.point(r.left + r.width * 0.72, r.top + 8);
    await nap(3200); if (!dialog.open) greeter.home();
  }
  /* boot, in the head of index.html, spoke for the robot until now. It also kept the button a visitor pressed too early. */
  const { slow, wanted } = window.boot.ready();
  if (wanted) { invite(); wanted.click(); } else welcome(slow);

  async function news(head, text, mood) {
    if (!dialog.open) wake();
    speak(head, text); greeter.mood(mood); await nap(5000);
    if (bubble.querySelector("b").textContent === head) invite();
  }
  addEventListener("offline", () => news("You are offline", "No problem, the tour and the demos still work.", "worried"));
  addEventListener("online", () => {
    for (const img of document.images) if (img.complete && !img.naturalWidth) img.src = img.src;
    news("Back online", "Everything is here again.", "happy");
  });

  /* ---------- page: the light that follows the pointer over the cards, and the progress bar fallback ---------- */
  for (const card of document.querySelectorAll(".topics li")) card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--x", `${e.clientX - r.left}px`); card.style.setProperty("--y", `${e.clientY - r.top}px`);
  }, { passive: true });
  if (!CSS.supports("animation-timeline: scroll()")) {
    const bar = document.querySelector(".progress i");
    const show = () => { const room = document.documentElement.scrollHeight - innerHeight; bar.style.setProperty("--p", room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0); };
    addEventListener("scroll", show, { passive: true }); addEventListener("resize", show); show();
  }
})();
