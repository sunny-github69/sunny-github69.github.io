/* The guide robot. Drawn once here, used on the front page and in the tour.
   Its movement is a handful of springs, so it can change direction at any moment without a jump. */
const createRobot = (host, calm) => {
  host.innerHTML = `
  <svg viewBox="0 0 160 190" aria-hidden="true">
    <g data-p="all">
      <ellipse data-p="jet" cx="80" cy="168" rx="17" ry="20" fill="url(#r-jet)"/>
      <path d="M70 118h20v12H70z" fill="url(#r-steel)"/><path d="M70 122h20M70 126h20" stroke="#0b0f2e" stroke-width="1.5"/>
      <path d="M50 129q30-10 60 0q3 30-22 37h-16q-25-7-22-37z" fill="url(#r-shell)"/>
      <path d="M61 129q2 22 13 36M99 129q-2 22-13 36" fill="none" stroke="#1b2256" stroke-width="1.2" opacity=".7"/>
      <path d="M72 166h16l-3 5H75z" fill="#1a2050"/>
      <circle cx="80" cy="145" r="10.5" fill="#0a0e2c"/><circle cx="80" cy="145" r="10.5" fill="none" stroke="#aab3ea" stroke-width="1.5"/><circle cx="80" cy="145" r="14" fill="url(#r-halo)"/>
      <circle cx="80" cy="145" r="6.5" fill="none" stroke="#3fe9ff" stroke-width="1.5" stroke-dasharray="7 3"/><circle cx="80" cy="145" r="3.2" fill="#e9fdff"/>
      <g data-p="head">
        <g data-p="back">
          <path d="M80 30V13" fill="none" stroke="url(#r-steel)" stroke-width="3.5"/><path d="M80 30V13" fill="none" stroke="#aab3ea" stroke-width="2"/>
          <circle cx="80" cy="10" r="10" fill="#c6ff4a" opacity=".22"/><circle cx="80" cy="10" r="4.5" fill="#c6ff4a"/><circle cx="79" cy="8.5" r="1.5" fill="#fff"/>
          <rect x="8" y="54" width="18" height="40" rx="7" fill="url(#r-steel)"/><rect x="134" y="54" width="18" height="40" rx="7" fill="url(#r-steel)"/>
          <path d="M11.500 62v24M148.500 62v24" stroke="#3fe9ff" stroke-width="2" stroke-linecap="round"/>
        </g>
        <rect x="16" y="26" width="128" height="96" rx="42" fill="url(#r-shell)"/>
        <rect x="17" y="27" width="126" height="94" rx="41" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55"/>
        <path d="M80 27v13M30 104q12 12 30 15M130 104q-12 12-30 15" fill="none" stroke="#1b2256" stroke-width="1.2" opacity=".6"/>
        <path d="M42 39q14-7 27-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".95"/>
        <rect x="26" y="40" width="108" height="71" rx="31" fill="#1a2050"/>
        <g data-p="visor">
          <rect x="29" y="43" width="102" height="65" rx="29" fill="url(#r-visor)"/>
          <g data-p="face" fill="#3fe9ff" stroke="#3fe9ff" stroke-width="0" stroke-linecap="round">
            <g data-p="eyes" class="open">
              <ellipse cx="61.5" cy="73" rx="19" ry="22" fill="url(#r-halo)"/><ellipse cx="98.5" cy="73" rx="19" ry="22" fill="url(#r-halo)"/>
              <rect x="53.5" y="61" width="16" height="24" rx="7" fill="url(#r-eye)"/><rect x="90.5" y="61" width="16" height="24" rx="7" fill="url(#r-eye)"/>
            </g>
            <path class="glad" d="M52 77q9.500-15 19 0M89 77q9.500-15 19 0" fill="none" stroke-width="5"/>
            <path class="asleep" d="M52 73q9.500 8 19 0M89 73q9.500 8 19 0" fill="none" stroke-width="4"/>
            <path class="brows" d="M52 57l15-5M108 57l-15-5" fill="none" stroke-width="3.5"/>
            <path class="smile" d="M72 93q8 5.500 16 0" fill="none" stroke-width="3"/>
            <path class="frown" d="M73 96q7-6 14 0" fill="none" stroke-width="3"/>
            <ellipse data-p="mouth" class="speaking" cx="80" cy="94" rx="7" ry="4.5"/>
          </g>
          <rect x="29" y="43" width="102" height="65" rx="29" fill="url(#r-lines)"/>
          <rect x="29" y="43" width="102" height="65" rx="29" fill="url(#r-shine)"/>
          <rect x="29.5" y="43.5" width="101" height="64" rx="28.5" fill="none" stroke="#7f8dff" stroke-width="1" opacity=".6"/>
        </g>
      </g>
      ${["left", "right"].map((s) => `<path data-p="${s}Arm" fill="none" stroke="#2c3468" stroke-linecap="round"/><path data-p="${s}Shine" fill="none" stroke="#c3caf4" stroke-linecap="round"/><circle cx="${s === "left" ? 44 : 116}" cy="135" r="8" fill="url(#r-shell)"/><path data-p="${s}Finger" fill="none" stroke="#dfe3ff" stroke-width="5.5" stroke-linecap="round"/><circle data-p="${s}Hand" r="8" fill="url(#r-shell)" stroke="#3fe9ff" stroke-width="1"/>`).join("")}
      <path class="asleep" d="M134 34h9l-9 11h9M148 14h7l-7 9h7" fill="none" stroke="#9aa4ec" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;
  const svg = host.firstElementChild, part = Object.fromEntries([...svg.querySelectorAll("[data-p]")].map((el) => [el.dataset.p, el]));
  const spring = (v = 0, k = 55, c = 12.5) => ({ v, to: v, speed: 0, k, c });
  const x = spring(), y = spring(), size = spring(1), lookX = spring(0, 90, 15), lookY = spring(0, 90, 15), lively = spring(0, 20, 9);
  /* Two equal arms, mirrored: side is 1 for the one on the right of the drawing and -1 for the other. */
  const SHOULDER = { out: 36, y: 135 }, FINGER = 13, LONGEST_ARM = 62;
  const arms = [["right", 1], ["left", -1]].map(([name, side]) => ({
    side, from: 80 + side * SHOULDER.out, x: spring(80 + side * 42, 240, 25), y: spring(149, 240, 25), point: spring(0, 200, 26),
    arm: part[`${name}Arm`], shine: part[`${name}Shine`], hand: part[`${name}Hand`], finger: part[`${name}Finger`]
  }));
  const all = [x, y, size, lookX, lookY, lively, ...arms.flatMap((a) => [a.x, a.y, a.point])];
  let clock = 0, last = 0, raf = 0, running = false, waveUntil = 0, talkUntil = 0, blinkAt = 1.6, aim = null, nextSide = -1;

  const turn = (deg, cx, cy) => `rotate(${deg.toFixed(2)} ${cx} ${cy})`;
  const move = (dx, dy) => `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`;
  const pose = () => ({ bob: Math.sin(clock * 2.3) * lively.v, lean: Math.max(-20, Math.min(20, x.speed * 0.035)) + lookX.v * 3 });
  const within = (v, most) => Math.max(-most, Math.min(most, v));
  /* Where the pressing hand should be, in the drawing's own units. The body's position, bob and lean are undone
     first, so the fingertip lands on the exact spot on the screen while the body keeps floating. */
  function pressWith(a) {
    const r = host.getBoundingClientRect(), { bob, lean } = pose(), back = -lean * Math.PI / 180;
    const u = (aim.x - r.left - x.v) / (r.width / 160) - 80, v = (aim.y - aim.lift - r.top - y.v) / (r.height / 190) - bob * 5 - 100;
    const dx = u * Math.cos(back) - v * Math.sin(back) + 80 - a.from, dy = u * Math.sin(back) + v * Math.cos(back) + 100 - SHOULDER.y;
    const far = Math.hypot(dx, dy) || 1, keep = Math.min(LONGEST_ARM, Math.max(0, far - FINGER)) / far;
    a.x.to = a.from + dx * keep; a.y.to = SHOULDER.y + dy * keep; a.point.to = 1;
  }
  /* A free hand waves, gestures while the robot talks, or swings; it trails behind when the body flies. */
  function swing(a) {
    const beat = clock * 2.3 + (a.side > 0 ? 0 : 1.9), life = lively.v;
    let out = 43 + Math.sin(beat) * 5 * life, down = 148 + Math.cos(beat) * 6 * life;
    if (clock < waveUntil) { out = 76 + Math.sin(clock * 13) * 9; down = 112 + Math.cos(clock * 13) * 3; }
    else if (clock < talkUntil && life > 0.1) { const g = clock * 5.5 + (a.side > 0 ? 0 : Math.PI); out = 57 + Math.sin(g) * 6; down = 136 - Math.sin(g) * 13; }
    a.x.to = 80 + a.side * out - within(x.speed * 0.03, 12); a.y.to = down - within(y.speed * 0.03, 12); a.point.to = 0;
  }
  function moveHands() { for (const a of arms) if (aim?.side === a.side) pressWith(a); else swing(a); }
  function paintArm(a) {
    const dx = a.x.v - a.from, dy = a.y.v - SHOULDER.y, far = Math.hypot(dx, dy) || 1, tip = FINGER * a.point.v;
    const hand = `${a.x.v.toFixed(1)} ${a.y.v.toFixed(1)}`;
    const thick = Math.max(6.5, 12 - far * 0.1);
    for (const [path, share] of [[a.arm, 1], [a.shine, 0.34]]) { path.setAttribute("d", `M${a.from} ${SHOULDER.y}L${hand}`); path.setAttribute("stroke-width", (thick * share).toFixed(1)); }
    a.hand.setAttribute("cx", a.x.v.toFixed(1)); a.hand.setAttribute("cy", a.y.v.toFixed(1));
    a.finger.setAttribute("d", `M${hand}l${(dx / far * tip).toFixed(1)} ${(dy / far * tip).toFixed(1)}`);
  }
  function paint() {
    const { bob, lean } = pose(), lx = lookX.v, ly = lookY.v;
    svg.style.translate = `${x.v.toFixed(1)}px ${y.v.toFixed(1)}px`; svg.style.scale = size.v.toFixed(3);
    part.all.setAttribute("transform", `${move(0, bob * 5)} ${turn(lean, 80, 100)}`);
    part.head.setAttribute("transform", `${move(lx * 3, ly * 2.5 - bob * 1.5)} ${turn(lx * 4 + Math.sin(clock * 1.1) * 2 * lively.v, 80, 118)}`);
    part.back.setAttribute("transform", move(-lx * 4, -ly * 2));
    part.visor.setAttribute("transform", move(lx * 4, ly * 3));
    part.face.setAttribute("transform", move(lx * 7, ly * 5));
    if (clock > blinkAt + 0.16) blinkAt = clock + 1.8 + Math.random() * 3;
    const lid = clock > blinkAt ? 0.1 : 1;
    part.eyes.setAttribute("transform", `translate(0 ${73 * (1 - lid)}) scale(1 ${lid})`);
    const talking = clock < talkUntil;
    host.classList.toggle("talking", talking);
    if (talking) part.mouth.setAttribute("ry", (2.5 + Math.abs(Math.sin(clock * 11)) * 3.5).toFixed(2));
    arms.forEach(paintArm);
    const thrust = 0.8 + Math.min(1.1, Math.hypot(x.speed, y.speed) / 420) + bob * 0.12;
    part.jet.setAttribute("transform", `translate(0 ${166 * (1 - thrust)}) scale(1 ${thrust.toFixed(3)})`);
  }
  function tick(now) {
    /* Small fixed slices keep the springs steady and at full speed when frames are slow. */
    let left = Math.min(0.12, (now - last) / 1000 || 0.016); last = now;
    while (left > 0) {
      const dt = Math.min(left, 1 / 90); left -= dt; clock += dt;
      moveHands();
      for (const s of all) { s.speed += ((s.to - s.v) * s.k - s.speed * s.c) * dt; s.v += s.speed * dt; }
    }
    paint();
    const settled = all.every((s) => Math.abs(s.to - s.v) < 0.01 && Math.abs(s.speed) < 0.05);
    raf = running || !settled ? requestAnimationFrame(tick) : 0;
  }
  const go = () => { if (calm.matches || raf) return; last = performance.now(); raf = requestAnimationFrame(tick); };

  const robot = {
    /* calm, happy, worried or asleep: the face for each is chosen in the stylesheet */
    mood(m) { host.dataset.mood = m; },
    start() { running = true; lively.to = 1; go(); },
    rest() { running = false; lively.to = lookX.to = lookY.to = 0; go(); },
    stop() { running = false; cancelAnimationFrame(raf); raf = 0; },
    look(dx, dy) { lookX.to = Math.max(-1, Math.min(1, dx)); lookY.to = Math.max(-1, Math.min(1, dy)); },
    drift(dx, dy) { x.to = dx; y.to = dy; },
    hop(speed = -240) { y.speed += speed; go(); },
    wave(seconds = 1.6) { waveUntil = clock + seconds; },
    talk(seconds) { talkUntil = clock + seconds; },
    centre() { const r = svg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width }; },
    /* Appear where another robot was, then fly to its own place. */
    arriveFrom(from) {
      if (calm.matches) return;
      const r = host.getBoundingClientRect();
      x.v = from.x - r.left - r.width / 2; y.v = from.y - r.top - r.height / 2; size.v = from.width / r.width;
      x.speed = y.speed = size.speed = 0; robot.home();
    },
    home() { aim = null; x.to = y.to = 0; size.to = 1; },
    /* Fly up beside a spot on the screen, inside the given box, and hold a finger over it.
       Each new target takes the other hand, unless the box leaves no room on that side. */
    reach(px, py, box, isNew) {
      if (calm.matches) return;
      const r = host.getBoundingClientRect(), half = r.width / 2, tall = r.height / 2;
      if (isNew) nextSide = -nextSide;
      let side = isNew || !aim ? nextSide : aim.side;
      const cx = Math.max(box.left + half, Math.min(box.right - half, px - side * r.width * 0.62)), cy = Math.max(box.top + tall, Math.min(box.bottom - tall, py - r.height * 0.62));
      if (isNew && (px - cx) * side < 0) side = nextSide = -side;
      x.to = cx - r.left - half; y.to = cy - r.top - tall; aim = { x: px, y: py, side, lift: aim?.lift ?? 16 };
    },
    /* Point at a spot without flying to it. home() takes the hand back. */
    point(px, py) { if (!calm.matches) aim = { x: px, y: py, side: 1, lift: 0 }; },
    /* True once the fingertip is where it was sent. */
    arrived() { return calm.matches || !aim || [x, y, ...arms.filter((a) => a.side === aim.side).flatMap((a) => [a.x, a.y])].every((s) => Math.abs(s.to - s.v) < 2.5 && Math.abs(s.speed) < 60); },
    press() { if (aim) aim.lift = 0; },
    release() { if (aim) aim.lift = 16; }
  };
  robot.mood("calm"); paint();
  return robot;
};
