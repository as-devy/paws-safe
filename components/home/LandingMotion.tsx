"use client";

import { useEffect } from "react";

// Server HTML stays visible without JS. Only animate elements as they enter view.
export default function LandingMotion() {
  useEffect(() => {
    const main = document.getElementById("paws-landing");
    if (!main || !window.IntersectionObserver || !window.MutationObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const seen = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("landing-entered");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });

    const observe = () => {
      main.querySelectorAll("[data-landing-reveal]").forEach((item) => {
        if (seen.has(item)) return;
        seen.add(item);
        observer.observe(item);
      });
    };
    observe();
    const mutations = new MutationObserver(observe);
    mutations.observe(document.body, { childList: true, subtree: true });

    // Gentle scroll drift for the few decorative pieces that carry it.
    let frame = 0;
    const drift = () => {
      frame = 0;
      const mid = window.innerHeight / 2;
      document.querySelectorAll<HTMLElement>("[data-landing-parallax]").forEach((item) => {
        const box = item.getBoundingClientRect();
        const progress = (box.top + box.height / 2 - mid) / window.innerHeight;
        const shift = Math.max(-1, Math.min(1, progress)) * -16;
        item.style.setProperty("--landing-drift", `${shift.toFixed(2)}px`);
      });
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(drift); };
    drift();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
