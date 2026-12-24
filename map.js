/* The skills map: pick a piece of work and the skills behind it light up, with wires to their groups.
   data-work names the work, data-in on a skill lists the work it was used in. The page reads the same without this file. */
(() => {
  "use strict";
  const map = document.getElementById("map"), svg = map.querySelector(".wires"), says = document.getElementById("mapSays");
  const works = [...map.querySelectorAll("[data-work]")], skills = [...map.querySelectorAll("[data-in]")], groups = [...map.querySelectorAll(".skills > div")];
  const uses = (skill, work) => skill.dataset.in.split(" ").includes(work);
  let picked = works.find((b) => b.getAttribute("aria-pressed") === "true").dataset.work;

  const shape = (name) => { const el = document.createElementNS("http://www.w3.org/2000/svg", "path"); el.setAttribute("class", name); el.setAttribute("pathLength", 1); svg.append(el); return el; };
  const wires = works.flatMap((from) => groups.filter((to) => skills.some((s) => to.contains(s) && uses(s, from.dataset.work))).map((to) => ({ from, to, paths: [shape("wire"), shape("spark")] })));

  /* Where an element sits inside the map. Read from the layout, so the arrival movement of the rows does not shift it. */
  function spot(el) { let x = 0, y = 0; for (let at = el; at && at !== map; at = at.offsetParent) { x += at.offsetLeft; y += at.offsetTop; } return { left: x, right: x + el.offsetWidth, y, h: el.offsetHeight }; }
  /* Wires leave the right side of the work, spread out a little, and arrive at the name of the group. */
  function place() {
    for (const w of wires) {
      const a = spot(w.from), b = spot(w.to.firstElementChild), own = wires.filter((o) => o.from === w.from);
      const y1 = a.y + a.h * (0.25 + (0.5 * (own.indexOf(w) + 0.5)) / own.length), x2 = b.left - 12, y2 = b.y + b.h / 2, mid = (a.right + x2) / 2;
      for (const p of w.paths) p.setAttribute("d", `M${a.right} ${y1.toFixed(1)}C${mid} ${y1.toFixed(1)} ${mid} ${y2} ${x2} ${y2}`);
    }
  }
  /* Lights up a piece of work, or everything one skill was used in. */
  function show(work, skill) {
    const on = (s) => (skill ? s === skill : uses(s, work)), wired = (w) => (skill ? uses(skill, w.from.dataset.work) && w.to.contains(skill) : w.from.dataset.work === work);
    for (const s of skills) s.classList.toggle("lit", on(s));
    for (const g of groups) g.classList.toggle("lit", skills.some((s) => g.contains(s) && on(s)));
    for (const b of works) b.classList.toggle("lit", !!skill && uses(skill, b.dataset.work));
    for (const w of wires) for (const p of w.paths) p.classList.toggle("lit", wired(w));
  }
  function pick(work) {
    picked = work; for (const b of works) b.setAttribute("aria-pressed", b.dataset.work === work);
    const found = skills.filter((s) => uses(s, work)), list = document.createElement("span"); list.className = "sr"; list.textContent = `: ${found.map((s) => s.textContent).join(", ")}`;
    says.replaceChildren(`Uses ${found.length} of these ${skills.length}`, list); show(work);
  }
  for (const b of works) {
    b.addEventListener("click", () => pick(b.dataset.work));
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(b.dataset.work); }); b.addEventListener("pointerleave", () => show(picked));
  }
  for (const s of skills) if (s.dataset.in) { s.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(null, s); }); s.addEventListener("pointerleave", () => show(picked)); }
  new ResizeObserver(place).observe(map); document.fonts?.ready.then(place);
  pick(picked);
})();
