import { useState } from "react";
import { motion } from "framer-motion";
import { origin } from "./motion";

// كشف دائري ينطلق من مكان الضغط
export default function PageTransition({ children }) {
  const [at] = useState(() => `${origin.x} ${origin.y}`);
  return (
    <motion.div
      initial={{ clipPath: `circle(0% at ${at})` }}
      animate={{ clipPath: `circle(150% at ${at})`, transitionEnd: { clipPath: "none" } }}
      transition={{ duration: 0.65, ease: [0.65, 0, 0.35, 1] }}
    >
      {children}
    </motion.div>
  );
}
