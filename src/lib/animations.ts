import { Variants, Transition } from 'framer-motion';

/**
 * Transitions matching design.md v2.0
 * fast: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)"
 * smooth: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
 * spring: { type: "spring", stiffness: 400, damping: 25 }
 */
export const springTransition: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 25,
};

export const fastTransition: Transition = {
  duration: 0.15,
  ease: [0.4, 0, 0.2, 1],
};

export const smoothTransition: Transition = {
  duration: 0.25,
  ease: [0.16, 1, 0.3, 1],
};

/**
 * Motion Presets matching design.md v2.0
 */
export const fadeUpVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    y: 8,
    transition: { duration: 0.15 },
  },
};

export const dropdownPopVariants: Variants = {
  initial: { opacity: 0, scale: 0.96, y: -4 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -4,
    transition: { duration: 0.15, ease: [0.4, 0, 0.2, 1] },
  },
};

export const modalBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

export const modalDialogVariants: Variants = {
  initial: { opacity: 0, scale: 0.95, y: -8 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 400, damping: 25 },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -6,
    transition: { duration: 0.15, ease: [0.4, 0, 0.2, 1] },
  },
};

/**
 * Micro-interactions
 * button-tap: { tap: { scale: 0.98 } }
 * row-hover: { hover: { x: 2, transition: { duration: 0.1 } } }
 */
export const buttonTapProps = {
  whileTap: { scale: 0.98 },
  whileHover: { scale: 1.01 },
  transition: { duration: 0.1 },
};

export const iconButtonTapProps = {
  whileTap: { scale: 0.92 },
  whileHover: { scale: 1.06 },
  transition: { duration: 0.1 },
};

export const rowHoverProps = {
  whileHover: { x: 2 },
  transition: { duration: 0.1 },
};

export const dashboardWidgetHoverProps = {
  whileHover: { y: -2 },
  transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
};

