import type { Variants } from "framer-motion";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export const fadeIn: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EDITORIAL_EASE },
  },
};

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: EDITORIAL_EASE },
  },
};

export const panelReveal: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: EDITORIAL_EASE },
  },
};

export const stampPop: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 380, damping: 24 },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.06,
    },
  },
};

export const cardHover = {
  scale: 1.015,
  transition: { duration: 0.2, ease: EDITORIAL_EASE },
};

export const cardTap = {
  scale: 0.985,
  transition: { duration: 0.1, ease: "easeOut" as const },
};

export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    y: -10,
    transition: { duration: 0.18, ease: "easeIn" as const },
  },
};

export const imageZoom = {
  scale: 1.05,
  transition: { duration: 0.3, ease: "easeOut" as const },
};

// Strips positional/scale offsets and sets instant transitions when reduced motion is preferred
export function getReducedMotionVariants(variants: Variants): Variants {
  const reduced: Variants = {};
  for (const key in variants) {
    const variant = variants[key];
    if (typeof variant === "object" && variant !== null) {
      const rest = { ...variant } as Record<string, unknown>;
      delete rest.x;
      delete rest.y;
      delete rest.scale;
      reduced[key] = {
        ...rest,
        transition: { duration: 0 },
      };
    } else {
      reduced[key] = variant;
    }
  }
  return reduced;
}
