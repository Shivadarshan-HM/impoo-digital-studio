"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import styles from "./Preloader.module.css";

gsap.registerPlugin(CustomEase);

export default function Preloader() {
  const [show, setShow] = useState(true);
  const [counter, setCounter] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const logoWrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const heroRevealSelector = "[data-hero-reveal]";
    const heroImageSelector = "[data-hero-image]";
    const heroNavSelector = "[data-hero-nav]";
    const heroContentSelector = "[data-hero-content]";
    const heroHeadlineSelector = "[data-hero-headline]";
    const heroDescSelector = "[data-hero-description]";
    const heroActionsSelector = "[data-hero-actions]";

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      document.body.style.overflow = "";
      gsap.set(heroRevealSelector, { clearProps: "clipPath" });
      gsap.set(
        [
          heroImageSelector,
          heroNavSelector,
          heroContentSelector,
          heroHeadlineSelector,
          heroDescSelector,
          heroActionsSelector,
        ],
        { opacity: 1, clearProps: "transform" }
      );
      setShow(false);
      return;
    }

    document.body.style.overflow = "hidden";

    const progressEase = CustomEase.create("impoProgress", "0.65, 0, 0.35, 1");
    const apertureEase = CustomEase.create("impoAperture", "0.76, 0, 0.24, 1");
    const headlineEase = CustomEase.create("impoHeadline", "0.22, 1, 0.36, 1");

    const isMobile = window.innerWidth < 768;
    const apertureOrigin = isMobile ? "50% 26%" : "72% 45%";
    const progressObj = { value: 0 };

    const ctx = gsap.context(() => {
      // Prime hero layers invisibly while the espresso preloader covers screen
      gsap.set(heroRevealSelector, {
        clipPath: `circle(0% at ${apertureOrigin})`,
      });
      gsap.set(heroImageSelector, { opacity: 0, scale: 1.06 });
      gsap.set(heroNavSelector, { opacity: 0, y: -12 });
      gsap.set([heroContentSelector, heroHeadlineSelector], {
        opacity: 0,
        y: 24,
      });
      gsap.set(heroDescSelector, { opacity: 0, y: 18 });
      gsap.set(heroActionsSelector, { opacity: 0, y: 12 });

      const tl = gsap.timeline({
        onComplete: () => {
          document.body.style.overflow = "";
          gsap.set(heroRevealSelector, { clearProps: "clipPath" });
          gsap.set(
            [
              heroImageSelector,
              heroNavSelector,
              heroContentSelector,
              heroHeadlineSelector,
              heroDescSelector,
              heroActionsSelector,
            ],
            { clearProps: "transform" }
          );
          setShow(false);
          window.dispatchEvent(new Event("impo:layout-ready"));
        },
      });

      // 0.00–0.15s: IMPO logo appears
      tl.fromTo(
        logoWrapperRef.current,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.15, ease: "power2.out" },
        0
      );

      // 0.04–0.14s: Progress track & counter fade in ahead of fill
      tl.fromTo(
        [trackRef.current, counterRef.current],
        { opacity: 0 },
        { opacity: 1, duration: 0.1, ease: "power2.out" },
        0.04
      );

      // 0.10–0.80s: Gold progress bar fills via GPU-safe scaleX (0 -> 1)
      tl.fromTo(
        barRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.7, ease: progressEase },
        0.1
      ).to(
        progressObj,
        {
          value: 100,
          duration: 0.7,
          ease: progressEase,
          onUpdate: () => {
            setCounter(Math.round(progressObj.value));
          },
        },
        0.1
      );

      // 0.80–0.88s: 100% completion hold, then loader branding exits cleanly
      tl.to(
        [logoWrapperRef.current, trackRef.current, counterRef.current],
        { opacity: 0, duration: 0.08, ease: "power2.in" },
        0.82
      );

      // 0.88s: Release preloader container seamlessly onto matching #16110D ground
      // so the circular hero aperture and topbar reveal are directly visible
      tl.set(containerRef.current, { pointerEvents: "none" }, 0.88);
      tl.to(
        containerRef.current,
        { opacity: 0, duration: 0.08, ease: "power2.out" },
        0.88
      );

      // 0.88–1.12s: Circular aperture reveals hero
      tl.fromTo(
        heroRevealSelector,
        { clipPath: `circle(0% at ${apertureOrigin})` },
        {
          clipPath: `circle(150% at ${apertureOrigin})`,
          duration: 0.24,
          ease: apertureEase,
        },
        0.88
      );

      // 0.94–1.35s: Portrait fades and settles
      tl.fromTo(
        heroImageSelector,
        { opacity: 0, scale: 1.06 },
        { opacity: 1, scale: 1, duration: 0.41, ease: "power3.out" },
        0.94
      );

      // 1.00–1.20s: Navigation enters
      tl.fromTo(
        heroNavSelector,
        { opacity: 0, y: -12 },
        { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" },
        1.0
      );

      // 1.03–1.25s: Eyebrow and headline enter
      tl.fromTo(
        [heroContentSelector, heroHeadlineSelector],
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.22,
          stagger: 0.04,
          ease: headlineEase,
        },
        1.03
      );

      // 1.15–1.35s: Description appears
      tl.fromTo(
        heroDescSelector,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.2, ease: headlineEase },
        1.15
      );

      // 1.22–1.40s: CTA buttons appear
      tl.fromTo(
        heroActionsSelector,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.18, ease: "power2.out" },
        1.22
      );
    });

    return () => {
      ctx.revert();
      document.body.style.overflow = "";
    };
  }, []);

  if (!show) return null;

  return (
    <div
      ref={containerRef}
      className={styles.preloader}
      aria-label="IMPO Digital Studio Loading Sequence"
    >
      <div className={styles.content}>
        {/* Studio Logo */}
        <div ref={logoWrapperRef} className={styles.logoWrapper}>
          <div className={styles.logoTitle} role="presentation">
            IMPO
          </div>
          <span className={styles.logoSubtitle}>DIGITAL STUDIO</span>
        </div>

        {/* Thin Gold Loading Line */}
        <div ref={trackRef} className={styles.progressTrack} aria-hidden="true">
          <div ref={barRef} className={styles.progressBar} />
        </div>

        {/* Percentage Counter */}
        <div ref={counterRef} className={styles.counterText}>
          {String(counter).padStart(2, "0")}%
        </div>
      </div>
    </div>
  );
}
