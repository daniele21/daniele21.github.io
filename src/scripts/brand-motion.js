import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
(() => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s));
  const root = document.body,
    menu = $(".menu-toggle"),
    panel = $("#site-menu");
  gsap.registerPlugin(ScrollTrigger);
  const desktop = matchMedia("(min-width:1000px) and (min-height:670px)"),
    reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const mast = $(".mast"),
    stage = $(".photo-stage"),
    inner = $(".layer-inner"),
    left = $(".hero-left"),
    names = $$(".layer-name"),
    role = $(".identity-role");
  let ctx, lenis;
  const cue = $(".hero-scroll-cue"),
    glows = $$(".word-glow");
  function jump(y) {
    if (lenis) lenis.scrollTo(y, { duration: 1.25 });
    else window.scrollTo(0, y);
  }
  cue.onclick = () => jump(innerHeight * 0.79);

  const links = Array.from(panel.querySelectorAll('nav a, .aux a, .foot a'))
    .filter((a) => a.getAttribute("href").startsWith("#"));
  panel.querySelectorAll("nav a").forEach((a, i) => a.style.setProperty("--n", i));

  function markSection() {
    // The secondary links and the primary list are not in document order.
    let current = "#top";
    let nearest = -Infinity;
    for (const link of links) {
      link.removeAttribute("aria-current");
      const top = $(link.hash).getBoundingClientRect().top;
      if (top <= innerHeight * 0.38 && top > nearest) {
        nearest = top;
        current = link.hash;
      }
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4)
      current = "#contatti";
    links.find((a) => a.hash === current)?.setAttribute("aria-current", "location");
  }

  menu.addEventListener("click", () => {
    markSection();
    lenis?.stop();
    panel.showModal();
    panel.scrollTop = 0;
    menu.setAttribute("aria-expanded", "true");
  });

  function navigate(node) {
    if (!node.hasAttribute("tabindex") && node.tabIndex < 0) node.tabIndex = -1;
    node.focus({ preventScroll: true });
    const inset = parseFloat(getComputedStyle(node).scrollMarginTop) || 0;
    jump(Math.max(0, node.getBoundingClientRect().top + scrollY - inset));
  }

  function closeMenu(destination) {
    if (!panel.open || panel.classList.contains("out")) return;
    panel.classList.add("out");
    function finish() {
      panel.close();
      panel.classList.remove("out");
      menu.setAttribute("aria-expanded", "false");
      lenis?.start();
      if (destination) navigate(destination);
      else menu.focus({ preventScroll: true });
    }
    const exit = panel.getAnimations().find((a) => a.animationName === "closeMenu");
    if (exit) exit.finished.then(finish, finish);
    else finish();
  }

  // Native dialog cancel handles Escape and mobile back gestures.
  panel.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeMenu();
  });
  panel.addEventListener("click", (e) => {
    if (e.target.closest(".cross") || e.clientX < panel.getBoundingClientRect().left)
      closeMenu();
    else if (e.target.closest('a:not([href^="#"])')) closeMenu();
  });

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !a.hash) return;
      const node = $(a.hash);
      if (!node) return;
      e.preventDefault();
      if (panel.contains(a)) closeMenu(node);
      else navigate(node);
    });
  });
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  const labNode = $("#laboratorio"),
    shell = labNode.firstElementChild;
  const back = $(".name-back"),
    front = $(".name-front"),
    pic = $(".hero-person img");
  front.style.setProperty("mask-image", 'url("' + pic.src + '")', "important");
  function mask() {
    const a = pic.getBoundingClientRect(),
      b = back.getBoundingClientRect(),
      k = b.width / back.offsetWidth;
    if (!k) return;
    const h = Math.min(a.height, (a.width * 1182) / 1330),
      w = (h * 1330) / 1182;
    front.style.maskSize = w / k + "px " + h / k + "px";
    front.style.maskPosition =
      (a.left + (a.width - w) / 2 - b.left) / k +
      "px " +
      (a.bottom - h - b.top) / k +
      "px";
  }
  const chapters = $$(".bio-layout,.bio-metrics,.teaching-proof").map((el) => {
    const box = document.createElement("div");
    box.className = "journey";
    el.before(box);
    box.append(el);
    return box;
  });
  function sizeLab() {
    chapters.forEach((box) =>
      box.style.setProperty(
        "--rest",
        Math.max(
          52,
          (innerHeight - box.firstElementChild.offsetHeight) * 0.49,
        ) + "px",
      ),
    );

    for (const el of $$("#segnali,#progetti,#articoli")) {
      el.classList.toggle("motion-scene", desktop.matches && !reduce.matches);
      const h = el.firstElementChild.offsetHeight;
      el.style.setProperty("--contentH", h + "px");
      el.style.setProperty(
        "--sceneTop",
        Math.min(innerHeight * 0.18, (innerHeight - h) / 2) + "px",
      );
    }

    labNode.classList.toggle("scene", desktop.matches && !reduce.matches);
    labNode.style.setProperty("--labH", shell.offsetHeight + "px");
    labNode.style.setProperty(
      "--labTop",
      Math.min(50, (innerHeight - shell.offsetHeight) / 2) + "px",
    );
  }
  ScrollTrigger.addEventListener("refreshInit", sizeLab);
  function build() {
    sizeLab();
    ctx?.revert();
    lenis?.destroy();
    lenis = null;
    root.classList.toggle("v8-active", !reduce.matches);
    if (reduce.matches) return;
    const power = 1.55;
    lenis = new Lenis({ lerp: 0.078, autoRaf: false, syncTouch: false });
    lenis.on("scroll", ScrollTrigger.update);
    ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "sine.inOut" },
        scrollTrigger: {
          trigger: mast,
          start: "top top",
          end: () =>
            "+=" +
            (desktop.matches
              ? mast.offsetHeight - $(".layer-hero").offsetHeight
              : mast.offsetHeight * 0.69),
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      const fade = (el, start, dur, x, y) =>
        tl.fromTo(
          el,
          { opacity: 0, x, y },
          { opacity: 1, x: 0, y: 0, duration: dur, ease: "sine.out" },
          start,
        );
      if (desktop.matches) {
        tl.to(
          stage,
          {
            x: () => inner.clientWidth * 0.25,
            scale: 0.81,
            y: () => -innerHeight * 0.025,
            duration: 0.73,
            ease: "sine.inOut",
          },
          0,
        );
        tl.to(role, { opacity: 0, y: -18, duration: 0.23 }, 0).to(
          cue,
          { autoAlpha: 0, y: 14, duration: 0.22 },
          0,
        );
        {
          tl.to(
            $(".hero-person"),
            { yPercent: -2, xPercent: 3, duration: 0.38 },
            0,
          ).to(
            $(".hero-person"),
            { yPercent: 0, xPercent: 0, duration: 0.42 },
            0.38,
          );
          tl.to(names, { xPercent: -9, yPercent: -6, duration: 0.32 }, 0).to(
            names,
            { xPercent: 0, yPercent: 0, duration: 0.45 },
            0.32,
          );
        }
        fade($(".hero-role"), 0.26, 0.24, -28 * power, 5);
        fade($(".hero-message h1"), 0.29, 0.29, -44 * power, 10 * power);
        fade($(".desc"), 0.41, 0.26, 0, 30 * power);
        fade($(".buttons"), 0.48, 0.22, 0, 20 * power);
        tl.fromTo(
          $(".buttons"),
          { visibility: "hidden" },
          { visibility: "visible", duration: 0.001 },
          0.48,
        );
        tl.to(
          stage,
          { yPercent: -11.8, duration: 0.2, ease: "power1.in" },
          0.8,
        );
        tl.to(
          left,
          { y: () => -innerHeight * 0.118, duration: 0.2, ease: "power1.in" },
          0.8,
        );
      } else {
        tl.to(
          stage,
          {
            xPercent: power * 3,
            yPercent: power * 5,
            scale: 1 - 0.045 * power,
            duration: 1,
          },
          0,
        );
        tl.fromTo(left, { y: 18 * power }, { y: 0, duration: 0.55 }, 0);
      }
      glows.forEach((g, i) => {
        const a = 0.33 + i * 0.092;
        tl.fromTo(
          g,
          { opacity: 0, scale: 1 },
          { opacity: 0.78, scale: 1.03, duration: 0.12 },
          a,
        ).to(g, { opacity: 0.58, scale: 1.015, duration: 0.2 }, a + 0.12);
      });
      tl.to({}, { duration: 1 }, 0);
      tl.eventCallback("onUpdate", mask);
      mask();
      const flow = (trigger, start, end) =>
        gsap.timeline({
          scrollTrigger: {
            trigger,
            start,
            end,
            scrub: true,
            invalidateOnRefresh: true,
          },
          defaults: { ease: "sine.out" },
        });
      flow(mast, "top top", "bottom top").to(".aura", {
        xPercent: power * 10,
        yPercent: power * 12,
        scale: 1 + power * 0.09,
        duration: 1,
      });
      flow(".career", "top bottom", "top 56%").fromTo(
        $$(".career>*"),
        { y: power * 23, opacity: 0.35 },
        { opacity: 1, y: 0, stagger: 0.065, duration: 0.65 },
      );
      function cards(section, selector, direction) {
        const cards = $$(selector);
        if (!cards.length) return;
        if (desktop.matches) {
          const tl = timeline($(section), "top 90%", "top 19%", 0.15);
          cards.forEach((card, i) =>
            tl.fromTo(
              card,
              { x: direction * 85, y: 16, opacity: 0.08 },
              { x: 0, y: 0, opacity: 1, duration: 0.52, ease: "sine.out" },
              i * (0.48 / Math.max(1, cards.length - 1)),
            ),
          );
        } else {
          cards.forEach((card) =>
            timeline(card, "top 96%", "top 62%", 0.12).fromTo(
              card,
              { x: direction * 22, y: 7, opacity: 0.45 },
              { x: 0, y: 0, opacity: 1, duration: 1, ease: "sine.out" },
            ),
          );
        }
      }
      function about() {
        const portrait = $(".bio-portrait"),
          copy = $(".bio-layout > div");
        if (desktop.matches) {
          const t = timeline($(".bio-layout"), "top 95%", "top 28%", 0.18);
          t.fromTo(
            portrait,
            { x: -70, scale: 0.91, opacity: 0.32 },
            { x: 0, scale: 1, opacity: 1, duration: 0.92, ease: "sine.out" },
            0,
          );
          t.fromTo(
            copy,
            { x: 52, opacity: 0.16 },
            { x: 0, opacity: 1, duration: 0.79, ease: "sine.out" },
            0.2,
          );
        } else {
          timeline(portrait, "top 95%", "top 45%", 0.12).fromTo(
            portrait,
            { scale: 0.95, opacity: 0.65 },
            { scale: 1, opacity: 1, duration: 1 },
          );
          timeline(copy, "top 95%", "top 65%", 0.12).fromTo(
            copy,
            { y: 10, opacity: 0.65 },
            { y: 0, opacity: 1, duration: 1 },
          );
        }
        const metrics = $$(".social-grid > div");
        if (desktop.matches) {
          const t = timeline($(".bio-metrics"), "top 93%", "top 30%", 0.15);
          metrics.forEach((m, i) =>
            t.fromTo(
              m,
              { y: 25, opacity: 0.33 },
              { y: 0, opacity: 1, duration: 0.58, ease: "sine.out" },
              i * 0.14,
            ),
          );
        } else
          metrics.forEach((m) =>
            timeline(m, "top 96%", "top 65%", 0.12).fromTo(
              m,
              { y: 10, opacity: 0.55 },
              { y: 0, opacity: 1, duration: 1 },
            ),
          );
        timeline($(".nova-feature"), "top 94%", "top 38%", 0.15).fromTo(
          $(".nova-feature"),
          { y: desktop.matches ? 40 : 18, opacity: 0.4 },
          { y: 0, opacity: 1, duration: 1, ease: "sine.out" },
        );
      }

      const timeline = (trigger, start, end) => flow(trigger, start, end);

      if (!desktop.matches) about();
      else {
        const [bio, stats, teaching] = chapters;
        const story = (el, end) => flow(el, "top 69%", end);
        const hero = story(bio, "bottom 79%");
        hero.fromTo(
          ".bio-portrait",
          {
            x: () =>
              ($(".bio-layout").clientWidth - $(".bio-portrait").offsetWidth) /
              2,
            scale: 1.43,
            y: 20,
          },
          { x: 0, scale: 1, y: 0, duration: 0.77, ease: "sine.inOut" },
          0.07,
        );
        hero
          .fromTo(
            ".bio-layout>div",
            { x: 95, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.46 },
            0.43,
          )
          .to({}, { duration: 1 }, 0);
        for (const [box, selector, idx] of [
          [stats, ".social-grid>div", 1],
          [teaching, ".teach-rows>div", 1],
        ]) {
          const row = $$(selector),
            main = row[idx],
            num = main.querySelector("strong"),
            others = row.filter((n) => n !== main);
          main.classList.add("digital");
          const off = () =>
            box.clientWidth / 2 -
            24 -
            (num.offsetLeft + main.offsetLeft + num.offsetWidth / 2);
          const t =
            box === stats
              ? flow(box, "top 81%", "bottom 70%")
              : flow(box, "top 91%", "top 40%");
          t.fromTo(
            num,
            {
              x: off,
              scale: () =>
                Math.min(2.65, (box.clientWidth * 0.55) / num.offsetWidth),
              y: 0,
            },
            { x: 0, scale: 1, duration: 0.57, ease: "sine.inOut" },
            0.15,
          );
          t.fromTo(
            main.querySelectorAll("span,small"),
            { x: off, y: 55, opacity: 1 },
            { x: 0, y: 0, duration: 0.57, ease: "sine.inOut" },
            0.15,
          );
          gsap.set(others, { y: 30, opacity: 0, scale: 1.1 });
          t.to(
            others,
            { y: 0, opacity: 1, scale: 1, stagger: 0.05, duration: 0.26 },
            0.64,
          );
          if (box === stats)
            t.fromTo(
              box.querySelectorAll(".metrics-note,.textlink"),
              { opacity: 0, y: 16 },
              { opacity: 1, y: 0, duration: 0.26 },
              0.74,
            );
          t.to({}, { duration: 1 }, 0);
        }
        flow(".nova-feature", "top 100%", "top 60%")
          .fromTo(
            ".nova-award img",
            { scale: 1.24, y: 25 },
            { scale: 1, y: 0, duration: 1 },
          )
          .fromTo(
            ".nova-membership",
            { x: -42, opacity: 0.35 },
            { x: 0, opacity: 1, duration: 0.74 },
            0.12,
          );
      }
      for (const [id, sel, dir] of [
        ["#segnali", ".signal-tile", -1],
        ["#progetti", ".k-projects article", 1],
        ["#articoli", ".article-card", -1],
      ]) {
        if (!desktop.matches || id === "#segnali") {
          cards(id, sel, dir);
          continue;
        }
        const scene = flow(id, "top 85%", "bottom 12%"),
          list = $$(sel);
        scene.fromTo(
          $(id + " h2"),
          { x: -dir * 105, scale: 1.16, transformOrigin: "left center" },
          { x: 0, scale: 1, duration: 0.42 },
          0,
        );
        list.forEach((card, i) => {
          scene
            .fromTo(
              card,
              { x: dir * 145, y: 70 + i * 21, opacity: 0.08, scale: 0.91 },
              {
                x: 0,
                y: 0,
                opacity: 1,
                scale: 1,
                duration: 0.34,
                ease: "sine.inOut",
              },
              0.025 + i * 0.058,
            )
            .to(
              card,
              {
                y: -34 - (i % 2) * 54,
                x: -dir * 24,
                duration: 0.35,
                ease: "sine.in",
              },
              0.65,
            );
        });
        scene.to(
          $(id + " h2"),
          { y: -68, duration: 0.38, ease: "sine.in" },
          0.62,
        );
      }
      const m = flow("#prospettiva", "top 93%", "bottom 14%");
      m.fromTo(
        ".manifest-first",
        { xPercent: -22 },
        { xPercent: 0, duration: 0.52 },
        0,
      )
        .fromTo(
          ".manifest-last",
          { xPercent: 22 },
          { xPercent: 0, duration: 0.52 },
          0,
        )
        .fromTo(
          ".manifest-symbol",
          { scale: 0.5, opacity: 0.3 },
          { scale: 1, opacity: 1, duration: 0.3 },
          0.19,
        )
        .to("#prospettiva h2", { y: -24, duration: 0.35 }, 0.65);

      const lab = flow(
        ".lab",
        "top 94%",
        desktop.matches ? "top -98%" : "top 10%",
      );
      lab
        .fromTo(
          ".bench-figure",
          {
            x: () =>
              desktop.matches
                ? ($(".bench-feature").clientWidth -
                    $(".bench-figure").offsetWidth) /
                  2
                : 0,
            y: 38,
            scale: 0.93,
          },
          { y: 0, scale: 1, duration: 0.35 },
          0,
        )
        .fromTo(
          ".chart-frontier",
          { strokeDasharray: 1, strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.37 },
          0.12,
        )
        .fromTo(
          ".fog",
          { opacity: 0.04 },
          { opacity: 0.38, duration: 0.25, stagger: 0.035 },
          0.09,
        )
        .to(".bench-figure", { x: 0, duration: 0.36, ease: "sine.inOut" }, 0.46)
        .fromTo(
          ".bench-copy",
          { opacity: 0, x: desktop.matches ? 68 : 0, y: 26 },
          { opacity: 1, x: 0, y: 0, duration: 0.25 },
          desktop.matches ? 0.69 : 0.35,
        )
        .fromTo(
          ".two",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.2 },
          desktop.matches ? 0.8 : 0.65,
        );
    });
    ScrollTrigger.refresh();
    ScrollTrigger.update();
  }
  desktop.addEventListener("change", build);
  reduce.addEventListener("change", build);
  build();
  document.fonts.ready.then(() => {
    ScrollTrigger.refresh();
    mask();
  });
  ScrollTrigger.addEventListener("refresh", mask);
})();
