import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

export default function MagneticButton({ onClick, children, className = "", ...props }) {
  const reduceMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 230, damping: 18, mass: 0.35 });
  const y = useSpring(rawY, { stiffness: 230, damping: 18, mass: 0.35 });

  const handlePointerMove = (event) => {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const offsetX = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
    const offsetY = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
    rawX.set(offsetX * 17);
    rawY.set(offsetY * 11);
  };

  const reset = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      style={{ x, y }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      className={`neon-cta group inline-flex items-center justify-center gap-3 px-11 py-4 text-lg font-black text-[#f4ecdc] ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
