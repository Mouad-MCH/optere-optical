// The one entrance used by every section below The Lab (step-5 grill, Q15).
// Mark elements in the markup, then call reveal(root) inside useGSAP:
//   data-reveal="lines"  headings rise line by line from behind a mask
//   data-reveal="clip"   images uncover from the bottom up
//   data-reveal="up"     cards and text rise in, one after another
// With reduced motion everything simply fades in.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const once = (trigger: Element, start = "top 85%") => ({ trigger, start, once: true });

export function reveal(root: HTMLElement) {
  const q = gsap.utils.selector(root);
  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    for (const el of q("[data-reveal='lines']")) {
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, { yPercent: 110, duration: 1, stagger: 0.08, ease: "power4.out", scrollTrigger: once(el) }),
      });
    }
    for (const el of q("[data-reveal='clip']")) {
      gsap.fromTo(
        el,
        { clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "power3.out", scrollTrigger: once(el, "top 90%") },
      );
    }
    const up = q("[data-reveal='up']");
    if (up.length) {
      gsap.set(up, { autoAlpha: 0, y: 40 });
      ScrollTrigger.batch(up, {
        start: "top 90%",
        once: true,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.09, ease: "power3.out" }),
      });
    }
  });

  mm.add("(prefers-reduced-motion: reduce)", () => {
    for (const el of q("[data-reveal]")) {
      gsap.from(el, { autoAlpha: 0, duration: 0.5, scrollTrigger: once(el, "top 92%") });
    }
  });

  return mm;
}
