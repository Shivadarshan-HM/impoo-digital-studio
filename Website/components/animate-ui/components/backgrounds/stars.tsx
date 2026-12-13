"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export const StarsBackground = ({
  starColor = "#000",
  className,
}: {
  starColor?: string;
  className?: string;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationFrameId: number | null = null;
    let width = 0;
    let height = 0;
    let isVisible = true;
    let lastDrawTime = 0;
    const FRAME_INTERVAL_MS = 1000 / 30;

    const resize = () => {
      if (!canvas.parentElement) return;
      width = canvas.parentElement.clientWidth;
      height = canvas.parentElement.clientHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener("resize", resize);
    resize();

    const stars = Array.from({ length: 70 }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.6 + 0.8,
      speedY: Math.random() * 0.2 + 0.08,
      speedX: (Math.random() - 0.5) * 0.12,
      opacity: Math.random(),
      opacitySpeed: (Math.random() - 0.5) * 0.025,
    }));

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = starColor;

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        star.y -= star.speedY;
        star.x += star.speedX;
        star.opacity += star.opacitySpeed;

        if (star.opacity > 1 || star.opacity < 0) {
          star.opacitySpeed = -star.opacitySpeed;
        }

        if (star.y < 0) star.y = height;
        if (star.x > width) star.x = 0;
        if (star.x < 0) star.x = width;

        ctx.globalAlpha = Math.max(0, Math.min(1, star.opacity));
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
    };

    if (prefersReducedMotion) {
      drawFrame();
      return () => {
        window.removeEventListener("resize", resize);
      };
    }

    const render = (now: number) => {
      if (!isVisible || document.hidden) {
        animationFrameId = null;
        return;
      }

      if (now - lastDrawTime >= FRAME_INTERVAL_MS) {
        lastDrawTime = now;
        drawFrame();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    const syncLoop = () => {
      if (isVisible && !document.hidden) {
        if (animationFrameId === null) {
          animationFrameId = requestAnimationFrame(render);
        }
      } else if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        syncLoop();
      },
      { rootMargin: "200px" }
    );
    io.observe(canvas);

    const onVisibilityChange = () => syncLoop();
    document.addEventListener("visibilitychange", onVisibilityChange);

    drawFrame();
    syncLoop();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", resize);
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    };
  }, [starColor]);

  return (
    <canvas
      ref={canvasRef}
      className={cn("pointer-events-none", className)}
    />
  );
};
