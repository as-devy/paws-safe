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
      document.querySelectorAll("[data-landing-reveal]").forEach((item) => {
        if (seen.has(item)) return;
        seen.add(item);
        observer.observe(item);
      });
    };
    try {
      observe();
    } catch {
      document.documentElement.classList.remove("reveal-armed");
      return;
    }
    const mutations = new MutationObserver(observe);
    mutations.observe(document.body, { childList: true, subtree: true });

    // Gentle scroll drift for the few decorative pieces that carry it, eased so it glides.
    const drifters = Array.from(document.querySelectorAll<HTMLElement>("[data-landing-parallax]"));
    const current = new Map<HTMLElement, number>();
    const target = new Map<HTMLElement, number>();
    let frame = 0;
    const measure = () => {
      const mid = window.innerHeight / 2;
      for (const item of drifters) {
        const box = item.getBoundingClientRect();
        const progress = (box.top + box.height / 2 - mid) / window.innerHeight;
        target.set(item, Math.max(-1, Math.min(1, progress)) * -16);
      }
    };
    const glide = () => {
      frame = 0;
      let moving = false;
      for (const item of drifters) {
        const goal = target.get(item) ?? 0;
        const now = current.get(item) ?? goal;
        const next = now + (goal - now) * 0.14;
        current.set(item, Math.abs(goal - next) < 0.05 ? goal : next);
        if (current.get(item) !== goal) moving = true;
        item.style.setProperty("--landing-drift", `${(current.get(item) ?? 0).toFixed(2)}px`);
      }
      if (moving) frame = window.requestAnimationFrame(glide);
    };
    const onScroll = () => {
      measure();
      if (!frame) frame = window.requestAnimationFrame(glide);
    };
    measure();
    current.forEach((_value, item) => current.set(item, target.get(item) ?? 0));
    glide();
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
