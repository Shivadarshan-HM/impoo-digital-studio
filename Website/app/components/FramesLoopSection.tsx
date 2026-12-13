"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const TOTAL_FRAMES = 240;
const FPS = 24;
const FRAME_DURATION_MS = 1000 / FPS;
const FRAME_PATH_PREFIX = "/frames-webp/frame_";
const FRAME_EXT = ".webp";
const CONCURRENCY = 6;
const EDGE_SAMPLE_INSET = 4;

function padFrameNumber(n: number): string {
  return String(n).padStart(4, "0");
}

function getFramePath(frameNum: number): string {
  return `${FRAME_PATH_PREFIX}${padFrameNumber(frameNum)}${FRAME_EXT}`;
}

async function loadAndDecodeFrame(
  src: string,
  resizeWidth: number,
  signal: AbortSignal
): Promise<ImageBitmap | null> {
  try {
    const res = await fetch(src, { signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (signal.aborted) return null;
    return await createImageBitmap(blob, {
      resizeWidth,
      resizeQuality: "medium",
    });
  } catch {
    return null;
  }
}

export default function FramesLoopSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const bitmapsRef = useRef<Array<ImageBitmap | null>>(
    new Array<ImageBitmap | null>(TOTAL_FRAMES).fill(null)
  );
  const frameStepRef = useRef<number>(1);
  const currentFrameRef = useRef<number>(0);
  const lastRenderedRef = useRef<number>(-1);
  const hasStartedLoadRef = useRef<boolean>(false);
  const isVisibleRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const reducedMotionRef = useRef<boolean>(false);
  const syncPlaybackRef = useRef<(() => void) | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [firstFrameReady, setFirstFrameReady] = useState(false);

  const drawFrameAt = useCallback((targetIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const bitmaps = bitmapsRef.current;
    let bmp = bitmaps[targetIndex];
    if (!bmp) {
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const back = (targetIndex - offset + TOTAL_FRAMES) % TOTAL_FRAMES;
        if (bitmaps[back]) {
          bmp = bitmaps[back];
          break;
        }
        const fwd = (targetIndex + offset) % TOTAL_FRAMES;
        if (bitmaps[fwd]) {
          bmp = bitmaps[fwd];
          break;
        }
      }
    }
    if (!bmp) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const bw = bmp.width;
    const bh = bmp.height;
    if (cw === 0 || ch === 0 || bw <= EDGE_SAMPLE_INSET * 2 || bh <= EDGE_SAMPLE_INSET * 2) {
      return;
    }

    const imgRatio = bw / bh;
    const canvasRatio = cw / ch;

    // Contain-fit inside the full-bleed band and extend 2px edge strips from the cyclorama
    // sweep so there is never a visible rectangular seam at any viewport aspect ratio.
    if (canvasRatio > imgRatio) {
      const drawH = ch;
      const drawW = ch * imgRatio;
      const drawX = Math.round((cw - drawW) / 2);

      if (drawX > 0) {
        ctx.drawImage(bmp, EDGE_SAMPLE_INSET, 0, 2, bh, 0, 0, drawX + 2, ch);
        const rightStart = Math.floor(drawX + drawW) - 2;
        ctx.drawImage(
          bmp,
          bw - EDGE_SAMPLE_INSET - 2,
          0,
          2,
          bh,
          rightStart,
          0,
          cw - rightStart,
          ch
        );
      }

      ctx.drawImage(bmp, drawX, 0, drawW, drawH);
    } else {
      const drawW = cw;
      const drawH = cw / imgRatio;
      const drawY = Math.round((ch - drawH) / 2);

      if (drawY > 0) {
        ctx.drawImage(bmp, 0, EDGE_SAMPLE_INSET, bw, 2, 0, 0, cw, drawY + 2);
        const bottomStart = Math.floor(drawY + drawH) - 2;
        ctx.drawImage(
          bmp,
          0,
          bh - EDGE_SAMPLE_INSET - 2,
          bw,
          2,
          0,
          bottomStart,
          cw,
          ch - bottomStart
        );
      }

      ctx.drawImage(bmp, 0, drawY, drawW, drawH);
    }

    lastRenderedRef.current = targetIndex;
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => {
      reducedMotionRef.current = mediaQuery.matches;
      setReducedMotion(mediaQuery.matches);
    };
    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);
    return () => {
      mediaQuery.removeEventListener("change", updateMotionPreference);
    };
  }, []);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Keep canvas sized cleanly to the full-bleed cyclorama band
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(rect.width * dpr);
      const nextH = Math.round(rect.height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
        drawFrameAt(currentFrameRef.current);
      }
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, [drawFrameAt]);

  // Defer frame loading until within 400px of viewport, and animate only while visible
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const controller = new AbortController();
    let rafId: number | null = null;
    let lastTimestamp = 0;

    const startPreload = async () => {
      if (hasStartedLoadRef.current) return;
      hasStartedLoadRef.current = true;

      const isMobile = window.innerWidth < 768;
      const step = isMobile ? 2 : 1;
      const resizeWidth = isMobile ? 640 : 1280;
      frameStepRef.current = step;

      // Load frame 1 immediately for instant first paint
      const firstBitmap = await loadAndDecodeFrame(
        getFramePath(1),
        resizeWidth,
        controller.signal
      );
      if (controller.signal.aborted) {
        firstBitmap?.close();
        return;
      }
      if (firstBitmap) {
        bitmapsRef.current[0] = firstBitmap;
        setFirstFrameReady(true);
        drawFrameAt(0);
      }

      if (reducedMotionRef.current) return;

      const queue: number[] = [];
      for (let i = 1; i < TOTAL_FRAMES; i += step) {
        queue.push(i);
      }

      let cursor = 0;
      const runWorker = async () => {
        while (cursor < queue.length && !controller.signal.aborted) {
          const idx = queue[cursor++];
          const bmp = await loadAndDecodeFrame(
            getFramePath(idx + 1),
            resizeWidth,
            controller.signal
          );
          if (controller.signal.aborted) {
            bmp?.close();
            return;
          }
          if (bmp) {
            bitmapsRef.current[idx] = bmp;
          }
        }
      };

      const workers = Array.from({ length: CONCURRENCY }, () => runWorker());
      await Promise.all(workers);
    };

    const tick = (timestamp: number) => {
      if (
        !isVisibleRef.current ||
        isPausedRef.current ||
        reducedMotionRef.current ||
        document.hidden
      ) {
        rafId = null;
        return;
      }

      if (lastTimestamp === 0) {
        lastTimestamp = timestamp;
      }

      const elapsed = timestamp - lastTimestamp;
      if (elapsed >= FRAME_DURATION_MS) {
        const stepsToAdvance = Math.max(
          1,
          Math.floor(elapsed / FRAME_DURATION_MS)
        );
        lastTimestamp = timestamp - (elapsed % FRAME_DURATION_MS);

        const step = frameStepRef.current;
        const nextIndex =
          (currentFrameRef.current + stepsToAdvance * step) % TOTAL_FRAMES;
        currentFrameRef.current = nextIndex;
        if (lastRenderedRef.current !== nextIndex) {
          drawFrameAt(nextIndex);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const syncPlaybackLoop = () => {
      const shouldRun =
        isVisibleRef.current &&
        !isPausedRef.current &&
        !reducedMotionRef.current &&
        !document.hidden;

      if (shouldRun && rafId === null) {
        lastTimestamp = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!shouldRun && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    syncPlaybackRef.current = syncPlaybackLoop;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void startPreload();
          loadObserver.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    loadObserver.observe(section);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = entries.some((entry) => entry.isIntersecting);
        if (isVisibleRef.current) {
          void startPreload();
        }
        syncPlaybackLoop();
      },
      { threshold: 0.05 }
    );
    visibilityObserver.observe(section);

    const handleVisibilityChange = () => {
      syncPlaybackLoop();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const currentBitmaps = bitmapsRef.current;
    return () => {
      controller.abort();
      loadObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      for (let i = 0; i < currentBitmaps.length; i++) {
        currentBitmaps[i]?.close();
        currentBitmaps[i] = null;
      }
    };
  }, [drawFrameAt]);

  // Keep rAF loop in sync when user toggles pause
  useEffect(() => {
    syncPlaybackRef.current?.();
    if (!isPaused && isVisibleRef.current && !reducedMotionRef.current) {
      drawFrameAt(currentFrameRef.current);
    }
  }, [isPaused, drawFrameAt]);

  const togglePlayback = () => {
    setIsPaused((prev) => {
      const next = !prev;
      isPausedRef.current = next;
      return next;
    });
  };

  return (
    <section
      ref={sectionRef}
      id="showreel"
      aria-label="Studio Showreel"
      className="relative w-full h-[235px] sm:h-[360px] md:h-[440px] lg:h-[500px] overflow-hidden bg-[#EDEDEB] border-t border-[#D89C56]/25"
    >
      {/* Full-bleed edge-extended canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="IMPO Digital Studio looping 24fps camera craft reel"
      />

      {/* Subtle architectural top transition from the dark Hero above */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-[#16110D]/15 to-transparent"
      />

      {/* Soft cyclorama feather down into the white About section below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 md:h-14 bg-gradient-to-b from-transparent to-white"
      />

      {/* Minimal corner label (top-left) */}
      <div className="pointer-events-none absolute top-3.5 left-4 sm:top-5 sm:left-10 md:left-14 lg:left-20 z-10 flex items-center gap-3">
        <span
          className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#5C5349]/85 font-medium"
          style={{ fontFamily: "var(--font-manrope), sans-serif" }}
        >
          STUDIO REEL · 24FPS
        </span>
      </div>

      {/* Compact dark-espresso Play/Pause control pill (bottom-right) */}
      {!reducedMotion && (
        <div className="absolute bottom-3 right-4 sm:bottom-5 sm:right-10 md:right-14 lg:right-20 z-20">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={isPaused ? "Play studio reel" : "Pause studio reel"}
            className="inline-flex items-center gap-2 rounded-full bg-[#16110D]/85 backdrop-blur-md px-4 py-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#F5EFE6] border border-[#16110D]/10 shadow-sm transition-colors hover:bg-[#16110D] hover:text-[#D89C56] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D89C56] cursor-pointer"
            style={{ fontFamily: "var(--font-manrope), sans-serif" }}
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3 fill-current" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      )}

      {!firstFrameReady && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#EDEDEB]">
          <span
            className="text-[11px] uppercase tracking-[0.26em] text-[#5C5349]"
            style={{ fontFamily: "var(--font-manrope), sans-serif" }}
          >
            Loading Reel
          </span>
        </div>
      )}
    </section>
  );
}
