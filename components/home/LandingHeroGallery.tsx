"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, PawPrint, Play } from "lucide-react";
import styles from "@/app/landing.module.css";

const photos = [
  { src: "/imgs/landing-golden-retriever.webp", label: "Golden retriever", alt: "A golden retriever sitting outdoors on a leash", credit: "Shayna Douglas", source: "https://unsplash.com/photos/HnmzEBNebQA", position: "55% 49%" },
  { src: "/imgs/landing-cat.webp", label: "Cat", alt: "A calico cat looking up from the grass", credit: "Jim", source: "https://unsplash.com/photos/un-chat-debout-dans-lherbe-regardant-la-camera-0QxhOvo78vY", position: "50% 25%" },
  { src: "/imgs/landing-rabbit.webp", label: "Rabbit", alt: "A brown rabbit holding a flower in its mouth in a grassy field", credit: "Gary Bendig", source: "https://unsplash.com/photos/selective-focus-photo-of-brown-rabbit-on-grasses-e7A-8mxRXJg", position: "55% 46%" },
] as const;

const number = (value: number) => String(value).padStart(2, "0");

const SLIDE_INTERVAL = 6000;
const motionQuery = "(prefers-reduced-motion: reduce)";
const getReducedMotion = () => typeof window.matchMedia === "function" && window.matchMedia(motionQuery).matches;
const getServerReducedMotion = () => false;

function subscribeReducedMotion(notify: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export default function LandingHeroGallery() {
  const [active, setActive] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const rotating = autoplay && !reducedMotion;

  useEffect(() => {
    if (!rotating || hovered || focused || dragging || getReducedMotion()) return;
    let timeout: number | undefined;
    const reset = () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
      if (document.visibilityState !== "hidden") {
        timeout = window.setTimeout(() => setActive((index) => (index + 1) % photos.length), SLIDE_INTERVAL);
      }
    };
    reset();
    document.addEventListener("visibilitychange", reset);
    return () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [active, dragging, focused, hovered, rotating]);

  function step(direction: number) {
    setAutoplay(false);
    setActive((index) => (index + direction + photos.length) % photos.length);
  }

  function show(index: number) {
    setAutoplay(false);
    setActive(index);
  }

  function onKey(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    }
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    cancelSwipe();
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
  }

  function cancelSwipe() {
    gesture.current = null;
    setDragging(false);
  }

  const photo = photos[active];
  return (
    <section
      className={styles.heroVisual}
      aria-label="Pet photographs"
      aria-roledescription="carousel"
      onKeyDown={onKey}
      onPointerEnter={(event) => { if (event.pointerType === "mouse" || event.pointerType === "pen") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    >
      <div className={styles.photoMat}>
        <div className={styles.heroPhoto} onPointerDown={startSwipe} onPointerUp={endSwipe} onPointerCancel={cancelSwipe} onLostPointerCapture={cancelSwipe}>
          {photos.map((slide, index) => (
            <div className={styles.slide} data-current={index === active} key={slide.src} aria-hidden={index !== active}>
              <Image src={slide.src} alt={slide.alt} fill preload={index === 0} draggable={false} style={{ objectPosition: slide.position }} sizes="(max-width: 740px) 90vw, (max-width: 1300px) 50vw, 625px" />
            </div>
          ))}
        </div>
        <span className={styles.photoCorner} aria-hidden>PAWS SAFE / {number(active + 1)} / {number(photos.length)}</span>
      </div>
      <span className={styles.seal} aria-hidden><PawPrint strokeWidth={1.6} /><span>ROOM<br />FOR LOVE</span></span>
      <div className={styles.photoCaption}>
        <div className={styles.galleryControls}>
          {!reducedMotion && (
            <button type="button" className={styles.galleryArrow} onClick={(event) => { setAutoplay((enabled) => !enabled); if (event.detail > 0) event.currentTarget.blur(); }} aria-label={autoplay ? "Pause autoplay" : "Resume autoplay"}>
              {autoplay ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
            </button>
          )}
          <button type="button" className={styles.galleryArrow} onClick={() => step(-1)} aria-label="Previous photograph"><ChevronLeft size={17} aria-hidden /></button>
          {photos.map((slide, index) => (
            <button key={slide.src} type="button" className={styles.galleryDot} onClick={() => show(index)} aria-label={`Show ${slide.label.toLowerCase()} photograph`} aria-pressed={index === active}><span /></button>
          ))}
          <button type="button" className={styles.galleryArrow} onClick={() => step(1)} aria-label="Next photograph"><ChevronRight size={17} aria-hidden /></button>
        </div>
        <a href={photo.source}>Photo: {photo.credit}</a>
      </div>
      <p className="sr-only" role="status" aria-live={rotating ? "off" : "polite"}>Photo {active + 1} of {photos.length}: {photo.label}</p>
    </section>
  );
}
