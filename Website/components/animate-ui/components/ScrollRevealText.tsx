"use client";

import { motion } from "framer-motion";
import React from "react";
import { cn } from "@/lib/utils";

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

const MOTION_COMPONENTS = {
  div: motion.div,
  p: motion.p,
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  span: motion.span,
} as const;

type SupportedTag = keyof typeof MOTION_COMPONENTS;

export function ScrollRevealText({
  children,
  className,
  delay = 0,
  as = "div",
  type = "words",
  ...rest
}: {
  children: string | React.ReactNode;
  className?: string;
  delay?: number;
  as?: SupportedTag;
  type?: "words" | "lines" | "block" | "crazy";
  [key: string]: unknown;
}) {
  const MotionComponent = MOTION_COMPONENTS[as] ?? motion.div;
  const offsetY = type === "crazy" || type === "block" ? 24 : 16;

  return (
    <MotionComponent
      className={cn(className)}
      initial={{ opacity: 0, y: offsetY }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.72, delay, ease: SMOOTH_EASE }}
      {...rest}
    >
      {children}
    </MotionComponent>
  );
}
