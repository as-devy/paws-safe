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
    mutations.observe(main, { childList: true, subtree: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, []);

  return null;
}
