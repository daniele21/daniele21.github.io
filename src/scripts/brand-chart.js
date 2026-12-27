(() => {
  const items = JSON.parse(document.querySelector(".p-chart").dataset.models),
    svg = document.querySelector(".p-chart"),
    wrap = document.querySelector(".chart-wrap"),
    tip = document.getElementById("chart-tip"),
    points = [...svg.querySelectorAll(".chart-point")];
  let active = null;
  const f = (x, n = 1) =>
    x.toLocaleString("it-IT", {
      minimumFractionDigits: n,
      maximumFractionDigits: n,
    });
  const panel = document.querySelector(".bench-copy"),
    lab = document.querySelector("#laboratorio"),
    q = (s) => panel.querySelector(s),
    front = items.filter((x) => x.pareto).sort((a, b) => a.p50 - b.p50),
    best = front.at(-1),
    standard = front.at(-2) || best;
  let previous = "",
    anim;
  q("p").setAttribute("aria-live", "polite");
  function render(m) {
    const id = m?.id || "base";
    if (id === previous) return;
    previous = id;
    let a = m || standard,
      b = best;
    if (a === best) b = standard;
    else if (!a.pareto)
      b = front.find((x) => x.p50 <= a.p50 && x.score >= a.score) || best;
    const pct = Math.round((a.p50 / b.p50 - 1) * 100),
      delta = a.score - b.score;
    const label = (x) =>
      x.short +
      " " +
      (x.variant || "")
        .replace("ragionamento ", "")
        .replace(" token", "")
        .replace("thinking ", "");
    lab.classList.toggle("reading", !!m);
    points.forEach((p) => {
      p.classList.toggle("dim", !!m && ![a.id, b.id].includes(p.dataset.id));
      p.classList.toggle("ref", !!m && p.dataset.id === b.id);
    });
    q(".modelname").textContent = m
      ? label(a) + " vs " + label(b)
      : a.short + " vs " + b.short;
    q(".bigstat").textContent = (pct < 0 ? "−" : "+") + Math.abs(pct) + "%";
    q(".bench-unit").textContent = "tempo mediano di risposta";
    q("p").textContent = m
      ? a.short +
        " impiega " +
        f(a.p50 / 1000) +
        " s contro " +
        f(b.p50 / 1000) +
        " s" +
        (delta === 0
          ? ", a parità di punteggio."
          : ", con " +
            f(Math.abs(delta)) +
            " punti in " +
            (delta > 0 ? "più nel test." : "meno nel test."))
      : "Con " +
        f(Math.abs(delta)) +
        " punti in meno nel test rispetto al modello con il punteggio più alto.";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      anim?.cancel();
      anim = q(".bigstat").animate(
        [
          { opacity: 0.42, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 225, easing: "ease-out" },
      );
    }
  }
  const picker = lab.querySelector(".mobile-comparison");
  picker.hidden = false;
  picker.addEventListener("change", () => {
    const point = points.find((p) => p.dataset.id === picker.value);
    if (!point) return hide();
    show(point);
    tip.hidden = true;
  });
  render(null);
  function hide() {
    render(null);
    picker.value = "";
    active = null;
    tip.hidden = true;
    points.forEach((p) => p.classList.remove("is-near"));
  }
  function center(p) {
    const r = p.querySelector(".dot").getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function show(p) {
    if (!p) return hide();
    const m = items.find((m) => m.id === p.dataset.id);
    if (!m) return hide();
    picker.value = p.dataset.id;
    active = p;
    render(m);
    points.forEach((x) => x.classList.toggle("is-near", x === p));
    document.getElementById("tip-name").textContent = m.name;
    document.getElementById("tip-variant").textContent = m.variant;
    document.getElementById("tip-values").textContent =
      f(m.score) + " / 100 · " + f(m.p50 / 1000) + " s";
    tip.hidden = false;
    const c = center(p),
      r = wrap.getBoundingClientRect(),
      w = tip.offsetWidth,
      h = tip.offsetHeight;
    let x = c.x - r.left + 12;
    if (x + w > r.width - 2) x = c.x - r.left - w - 12;
    x = Math.max(2, Math.min(x, r.width - w - 2));
    let y = c.y - r.top - h - 12;
    if (y < 2) y = c.y - r.top + 12;
    y = Math.max(2, Math.min(y, r.height - h - 2));
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function nearest(e) {
    let p = null,
      dist = Infinity;
    for (const x of points) {
      const c = center(x),
        d = Math.hypot(e.clientX - c.x, e.clientY - c.y);
      if (d < dist) {
        dist = d;
        p = x;
      }
    }
    return dist <= (e.pointerType === "touch" ? 22 : 15) ? p : null;
  }
  svg.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") show(nearest(e));
  });
  svg.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") hide();
  });
  svg.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") {
      const p = nearest(e);
      if (p === active) hide();
      else show(p);
    }
  });
  svg.addEventListener("focusin", (e) => {
    const p = e.target.closest(".chart-point");
    if (p) show(p);
  });
  svg.addEventListener("focusout", (e) => {
    if (!svg.contains(e.relatedTarget)) hide();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!svg.contains(e.target) && !picker.contains(e.target) && !panel.contains(e.target)) hide();
  });
  window.addEventListener("resize", () => {
    if (!tip.hidden || !picker.offsetWidth) hide();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  });
})();
