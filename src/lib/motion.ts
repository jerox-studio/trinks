import type { Transition, Variants } from 'framer-motion';

// Apple Keynote deceleration curves
export const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_EXIT: [number, number, number, number] = [0.7, 0, 0.84, 0];
export const EASE_MOVE: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const EASE_OVERSHOOT: [number, number, number, number] = [0.34, 1.4, 0.64, 1];

export const SPRING_TACTILE: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.72,
};

export const VIEWPORT_ONCE = { once: true, amount: 0.18 } as const;

export const REVEAL_UP: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.985 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.9,
      delay,
      ease: EASE_ENTER,
    },
  }),
};

export const APPLE_HEADLINE: Variants = {
  hidden: { opacity: 0, y: 28, filter: 'blur(8px)' },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.95,
      delay,
      ease: EASE_ENTER,
    },
  }),
};

export const STAGGER_CONTAINER: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
      delayChildren: 0.05,
    },
  },
};

export const PAGE_TRANSITION: Variants = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.48, ease: EASE_ENTER },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.22, ease: EASE_EXIT },
  },
};
