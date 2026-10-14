"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLanguage } from "@/components/LanguageContext";

gsap.registerPlugin(ScrollTrigger);

type ScrollRevealProps = {
  children: ReactNode;
  y?: number;
  duration?: number;
  stagger?: number;
  start?: string;
  end?: string;
  className?: string;
};

// Reveals each [data-reveal] descendant as it scrolls into view from either
// direction, staggering items that enter together. Items rise in from below
// when scrolling down and drop in from above when scrolling up.
// With no marked descendants, reveals the wrapper.
export default function ScrollReveal({
  children,
  y = 40,
  duration = 0.8,
  stagger = 0.1,
  start = "top 80%",
  end = "bottom 20%",
  className,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { lang } = useLanguage();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      gsap.set(el, { opacity: 1 });
      return;
    }

    const items = Array.from(el.querySelectorAll<HTMLElement>("[data-reveal]"));
    const targets = items.length ? items : [el];

    const ctx = gsap.context(() => {
      gsap.set(el, { opacity: 1 });
      gsap.set(targets, { opacity: 0 });
      // Skip items a fast jump carried past, so they don't hold up the stagger for what's on screen
      const reveal = (batch: Element[], from: "start" | "end") => {
        const onScreen = batch.filter((t) => {
          const r = t.getBoundingClientRect();
          return r.bottom > 0 && r.top < window.innerHeight;
        });
        gsap.to(onScreen, { opacity: 1, y: 0, duration, stagger: { each: stagger, from }, ease: "power3.out", overwrite: true });
      };
      ScrollTrigger.batch(targets, {
        // clamp() fires items near the page end once you reach the bottom, even if they never get up to the trigger line
        start: `clamp(${start})`,
        end,
        onEnter: (batch) => reveal(batch, "start"),
        onEnterBack: (batch) => reveal(batch, "end"),
      });
      // Once an item is fully off screen, hide it on the side it left so it plays again on the way back
      ScrollTrigger.batch(targets, {
        start: "top bottom",
        end: "bottom top",
        onLeave: (batch) => {
          gsap.set(batch, { opacity: 0, y: -y, overwrite: true });
        },
        onLeaveBack: (batch) => {
          gsap.set(batch, { opacity: 0, y, overwrite: true });
        },
      });
      // Offset only after the triggers have measured, so they use where items really sit
      gsap.set(targets, { y });
    }, el);

    // Later re-measures (resize, language switch) also see items in place; ScrollTrigger undoes this set afterwards
    const measureInPlace = () => gsap.set(targets, { y: 0 });
    ScrollTrigger.addEventListener("refreshInit", measureInPlace);

    return () => {
      ScrollTrigger.removeEventListener("refreshInit", measureInPlace);
      ctx.revert();
    };
  }, [y, duration, stagger, start, end]);

  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 50);
    return () => window.clearTimeout(id);
  }, [lang]);

  return (
    <div ref={ref} className={className} style={{ opacity: 0 }}>
      {children}
    </div>
  );
}
