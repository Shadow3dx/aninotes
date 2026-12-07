"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { fadeIn, getReducedMotionVariants } from "@/lib/motion";

interface MotionWrapperProps {
  children: React.ReactNode;
  variants?: Variants;
  className?: string;
  delay?: number;
}

export function MotionWrapper({
  children,
  variants = fadeIn,
  className,
  delay,
}: MotionWrapperProps) {
  const shouldReduceMotion = useReducedMotion();
  const baseVariants = shouldReduceMotion
    ? getReducedMotionVariants(variants)
    : variants;

  const activeVariants: Variants =
    delay && !shouldReduceMotion && typeof baseVariants.visible === "object"
      ? {
          ...baseVariants,
          visible: {
            ...baseVariants.visible,
            transition: {
              ...((baseVariants.visible as { transition?: object }).transition ?? {}),
              delay,
            },
          },
        }
      : baseVariants;

  return (
    <motion.div
      variants={activeVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}
