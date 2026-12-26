import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import MagneticButton from "./MagneticButton";

const STEPS = [
  ["اختاروا 3 فئات", "كل فئة فيها سؤالان، والمجموع 6 تحديات."],
  ["كوّنوا فريقين", "اختاروا اسمين وابدؤوا بالفئة التي تحبونها."],
  ["جاوبوا بالتناوب", "بعد كل محاولة ينتقل الدور للفريق الآخر."],
  ["اخطفوا البونص", "المتفوق في الفئة يأخذ 10 نقاط إضافية."],
];

const VINTAGE_TONES = [
  { background: "#e8ddc8", border: "#c7b696", ink: "#3c3440", number: "#9c8765" },
  { background: "#c7d0c1", border: "#a7b4a1", ink: "#344039", number: "#788b79" },
  { background: "#d8c0b8", border: "#c3a49b", ink: "#49383c", number: "#a77c75" },
  { background: "#d9cba9", border: "#c4b184", ink: "#463d30", number: "#9b855b" },
];

function Ladder() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const [lit, setLit] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (progress) => setLit(Math.min(10, Math.round(progress * 11))));

  return (
    <div ref={ref} className="mx-auto w-full max-w-xl">
      <h2 className="text-center text-3xl font-black text-[#f0e7d8] sm:text-4xl">كلما نزلت، كسبت أكثر</h2>
      <p className="mt-3 text-center text-5xl font-black text-[#cdb783]" aria-hidden="true" dir="ltr">+{lit}</p>
      <ol className="mt-6 flex flex-col gap-2">
        {Array.from({ length: 10 }, (_, index) => {
          const active = index < lit;
          const tone = VINTAGE_TONES[index % VINTAGE_TONES.length];
          return (
            <li
              key={index}
              className="relative mx-auto h-11 overflow-hidden rounded-xl border border-white/10 bg-white/[0.07]"
              style={{ width: `${55 + index * 5}%` }}
            >
              <span
                className="absolute inset-0 origin-right transition-transform duration-300"
                style={{ background: tone.background, transform: `scaleX(${active ? 1 : 0})` }}
              />
              <span className={`relative flex h-full items-center justify-between px-4 text-sm font-black ${active ? "text-[#39323a]" : "text-[#d4cabb]"}`}>
                <span>المركز {index + 1}</span>
                <span>{index + 1} {index === 0 ? "نقطة" : "نقاط"}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function ScrollStory({ onStart }) {
  return (
    <div className="relative z-10 mx-auto flex max-w-5xl flex-col gap-24 py-20 sm:gap-28">
      <ol className="grid gap-4 sm:grid-cols-2">
        {STEPS.map(([title, text], index) => {
          const tone = VINTAGE_TONES[index];
          return (
            <motion.li
              key={title}
              initial={{ opacity: 0, x: index % 2 ? -42 : 42, rotate: index % 2 ? -1.5 : 1.5 }}
              whileInView={{ opacity: 1, x: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ type: "spring", stiffness: 115, damping: 18 }}
              className="relative overflow-hidden rounded-3xl border p-6 shadow-[0_14px_34px_rgba(0,0,0,.13)]"
              style={{ background: tone.background, borderColor: tone.border, color: tone.ink }}
            >
              <span className="absolute -left-2 -top-7 select-none text-[100px] font-black leading-none opacity-[0.10]" aria-hidden="true">
                {index + 1}
              </span>
              <div className="relative">
                <span className="inline-flex rounded-full border px-3 py-1 text-[11px] font-black tracking-wide" style={{ borderColor: `${tone.number}55`, color: tone.number }}>
                  الخطوة 0{index + 1}
                </span>
                <h3 className="mt-4 text-2xl font-black">{title}</h3>
                <p className="mt-2 max-w-md text-sm font-semibold leading-7 opacity-80 sm:text-base">{text}</p>
              </div>
              <span className="pointer-events-none absolute bottom-0 right-0 h-1 w-20 rounded-l-full opacity-60" style={{ background: tone.number }} />
            </motion.li>
          );
        })}
      </ol>

      <Ladder />

      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="text-center"
      >
        <MagneticButton onClick={onStart} className="px-12 py-5 text-xl">
          جاهزين؟ ابدؤوا
        </MagneticButton>
      </motion.div>
    </div>
  );
}
