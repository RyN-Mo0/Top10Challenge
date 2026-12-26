import { useEffect } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { burst, origin, ripple } from "./motion";

// خلفية ليلية ثابتة بنجوم هادئة، مع شريط تقدم وتفاعلات الضغط.
export default function Effects() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  useEffect(() => {
    const down = (event) => {
      origin.x = `${event.clientX}px`;
      origin.y = `${event.clientY}px`;
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      ripple(event.clientX, event.clientY);
      if (button.matches("[class*='bg-gradient'], .neon-cta")) {
        burst(event.clientX, event.clientY);
      }
    };
    const key = () => {
      origin.x = "50%";
      origin.y = "50%";
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="space-backdrop">
        <div className="space-stars space-stars--far" />
        <div className="space-stars space-stars--near" />
        <div className="space-nebula" />
      </div>
      <motion.div aria-hidden="true" className="progress-bar" style={{ scaleX }} />
    </>
  );
}
