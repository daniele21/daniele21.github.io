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
        lenis.destroy();
      };
    },
  );
}
