import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const root = document.querySelector<HTMLElement>("[data-studio-project]");
if (root) {
  gsap.registerPlugin(ScrollTrigger);
  const scene = root.querySelector(".kn-art, [data-project-visual]");
  gsap.matchMedia().add(
    {
      desktop: "(min-width:1000px) and (min-height:670px)",
      mobile: "(max-width:999px), (max-height:669px)",
      reduce: "(prefers-reduced-motion: reduce)",
    },
    (ctx) => {
      if (ctx.conditions?.reduce) return;
      const desk = ctx.conditions?.desktop;
      const lenis = new Lenis({
        lerp: 0.078,
        autoRaf: true,
        syncTouch: false,
        prevent: (node) => node.tagName === "DIALOG",
      });
      lenis.on("scroll", ScrollTrigger.update);
      const hero = root.querySelector("#top")!;
      const visual = hero.querySelector<HTMLElement>("[data-product-scene]");
      if (visual) {
        const panel = hero.querySelector<HTMLElement>(".wrap")!;
        hero.setAttribute("data-scroll-scene", "");
        // Short screens scroll past the copy until the illustration fits.
        const position = () => {
          const header = document.querySelector(".studio-header")!.getBoundingClientRect().bottom;
          const top = Math.min(header, window.innerHeight - panel.offsetHeight);
          hero.style.setProperty("--scene-top", top + "px");
          return "top " + top + "px";
        };
        const layer = (name:string) => visual.querySelector("[data-" + name + "]")!;
        const timeline = gsap.timeline({
          defaults: {ease: "sine.inOut"},
          scrollTrigger: {
            trigger: hero,
            start: position,
            end: () => "+=" + (hero.offsetHeight - panel.offsetHeight),
            scrub: desk ? 0.15 : 0.12,
            invalidateOnRefresh: true,
          },
        });
        // Hold both readable states between transitions, including on reverse scroll.
        timeline
          .to(layer("object"), {scale:0.82, opacity:0, duration:0.23}, 0)
          .fromTo(layer("detail"), {scale:1.04}, {scale:1, opacity:1, duration:0.21}, 0.02)
          .to(layer("labels"), {opacity:1, duration:0.14}, 0.18)
          .from(visual.querySelectorAll("[data-labels] path"), {strokeDasharray:360,strokeDashoffset:360,duration:0.19}, 0.18)
          .from(visual.querySelectorAll("[data-labels] text"), {opacity:0,y:6,duration:0.12}, 0.29)
          .to(layer("labels"), {opacity:0, duration:0.09}, 0.59)
          .to(layer("detail"), {opacity:0, scale:0.92, duration:0.18}, 0.64)
          .fromTo(layer("schema"), {y:12}, {y:0,opacity:1,duration:0.18}, 0.64)
          .to(layer("schema"), {opacity:1,duration:0.18}, 0.82);
      }
      if (!location.hash) {
        gsap.from(hero.querySelectorAll(".words>*,.split>div:first-child>*"), {
          opacity: 0,
          y: desk ? 16 : 27.9,
          x: desk ? -43.4 : 0,
          stagger: 0.092,
          duration: 0.72,
          ease: "sine.out",
          clearProps: "transform,opacity",
        });
      }
      if (scene) {
        if (scene.matches(".kn-art")) gsap.from(scene.querySelectorAll(".slab"), {
          opacity: 0,
          y: 32,
          stagger: 0.1,
          duration: 0.78,
          ease: "sine.out",
        });
        gsap.to(scene, {
          scale: desk ? 0.81 : 0.93,
          yPercent: desk ? -11.8 : 5,
          ease: "sine.inOut",
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        scene
          .querySelectorAll(".slab")
          .forEach((el, i) =>
            gsap.to(el, {
              y: (i - 1) * 51,
              ease: "sine.inOut",
              scrollTrigger: {
                trigger: hero,
                start: "top top",
                end: "bottom 35%",
                scrub: true,
              },
            }),
          );
      }
      root.querySelectorAll(".cols,.pad.split").forEach((row, j) => {
        Array.from(row.children).forEach((el) =>
          gsap.from(el, {
            x: (j % 2 ? -1 : 1) * (desk ? 85 : 22),
            y: desk ? 16 : 7,
            opacity: desk ? 0.08 : 0.45,
            ease: "sine.out",
            scrollTrigger: {
              trigger: desk ? row : el,
              start: desk ? "top 90%" : "top 96%",
              end: desk ? "top 19%" : "top 62%",
              scrub: desk ? 0.15 : 0.12,
            },
          }),
        );
      });
      const onClick = (event: MouseEvent) => {
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey ||
          event.defaultPrevented
        )
          return;
        const link = (event.target as Element).closest<HTMLAnchorElement>(
          'a[href^="#"]',
        );
        const target = link && document.getElementById(link.hash.slice(1));
        if (!target) return;
        event.preventDefault();
        history.pushState(null, "", link.hash);
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        lenis.scrollTo(target, { offset: -80, duration: 1.25 });
      };
      root.addEventListener("click", onClick);
      return () => {
        root.removeEventListener("click", onClick);
        hero.removeAttribute("data-scroll-scene");
        hero.style.removeProperty("--scene-top");
        lenis.destroy();
      };
    },
  );
}
