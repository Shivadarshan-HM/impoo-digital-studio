"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenisInstance } from "@/lib/scroll";

export default function SmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const scheduleRefresh = (() => {
      let timerId: number | null = null;
      return () => {
        if (timerId !== null) window.clearTimeout(timerId);
        timerId = window.setTimeout(() => {
          timerId = null;
          ScrollTrigger.refresh();
        }, 80);
      };
    })();

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      setLenisInstance(null);
      ScrollTrigger.refresh();
      return;
    }

    const lenis = new Lenis({
      lerp: 0.09,
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.3,
    });

    setLenisInstance(lenis);
    lenis.on("scroll", ScrollTrigger.update);

    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    const onLayoutReady = () => scheduleRefresh();
    window.addEventListener("impo:layout-ready", onLayoutReady);

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        scheduleRefresh();
      });
    }

    const resizeObserver = new ResizeObserver(() => {
      scheduleRefresh();
    });
    resizeObserver.observe(document.body);

    // Initial refresh after first paint
    scheduleRefresh();

    return () => {
      setLenisInstance(null);
      resizeObserver.disconnect();
      window.removeEventListener("impo:layout-ready", onLayoutReady);
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
    };
  }, []);

  return null;
}
