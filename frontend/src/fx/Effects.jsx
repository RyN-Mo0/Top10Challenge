import { useEffect } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { burst, origin, ripple } from "./motion";

// خلفية حية + شريط تقدم التمرير + تفاعل فوري مع كل ضغطة
export default function Effects() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  useEffect(() => {
    const down = (e) => {
      origin.x = `${e.clientX}px`;
      origin.y = `${e.clientY}px`;
      const button = e.target.closest("button");
      if (!button || button.disabled) return;
      ripple(e.clientX, e.clientY);
      if (button.matches("[class*='bg-gradient'], .neon-cta")) burst(e.clientX, e.clientY);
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
      <div aria-hidden="true" className="aurora">
        <i /><i /><i />
      </div>
      <motion.div aria-hidden="true" className="progress-bar" style={{ scaleX }} />
    </>
  );
}
