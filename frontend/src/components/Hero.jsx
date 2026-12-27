import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Clock3,
  Gamepad2,
  Layers3,
  LogIn,
  LogOut,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import ScrollStory from "./ScrollStory";
import ParticleNumber from "./ParticleNumber";
import MagneticButton from "./MagneticButton";
import QuickQuestion from "./QuickQuestion";

const steps = [
  {
    icon: Layers3,
    title: "اختاروا 3 فئات",
    text: "كل فئة فيها سؤالان، والمجموع 6 تحديات.",
  },
  {
    icon: Users,
    title: "كوّنوا فريقين",
    text: "اختاروا اسمين وابدؤوا بالفئة التي تحبونها.",
  },
  {
    icon: Zap,
    title: "جاوبوا بالتناوب",
    text: "بعد كل محاولة ينتقل الدور للفريق الآخر.",
  },
  {
    icon: Trophy,
    title: "اخطفوا البونص",
    text: "المتفوق في الفئة يأخذ 10 نقاط إضافية.",
  },
];

const NUMBERS = [
  ["01", "8%", "74%", 0.06], ["02", "14%", "8%", 0.03], ["03", "42%", "82%", 0.08],
  ["04", "50%", "4%", 0.025], ["05", "76%", "76%", 0.05], ["07", "72%", "12%", 0.07],
];

export default function Hero({ onStart, onLogin, user, onSignOut }) {
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  return (
    <section
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        event.currentTarget.style.setProperty("--px", event.clientX - window.innerWidth / 2);
        event.currentTarget.style.setProperty("--py", event.clientY - window.innerHeight / 2);
      }}
      className="relative min-h-[100svh] overflow-clip px-4 sm:px-5"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-36 -top-40 h-[520px] w-[520px] rounded-full bg-[#6e9ac5]/13 blur-[110px]" />
        <div className="absolute -bottom-40 -left-28 h-[480px] w-[480px] rounded-full bg-[#8f8ebf]/10 blur-[110px]" />
        {NUMBERS.map(([number, top, left, depth]) => (
          <span key={number} className="parallax-num" style={{ top, left, "--d": depth }}>{number}</span>
        ))}
      </div>

      <div className="relative mx-auto flex min-h-[100svh] max-w-7xl flex-col">
        <header className="flex h-[60px] shrink-0 items-center justify-between gap-3 sm:h-[72px]">
          <BrandLogo />

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span className="hidden max-w-[150px] truncate text-xs font-semibold text-[#c6d3e1] sm:inline" title={user.email}>
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#bba77f]/30 bg-[#0b1a33]/90 px-3 py-2.5 text-xs font-bold text-[#e6d5ad] shadow-sm backdrop-blur transition hover:border-[#c8b17d]/60 sm:px-4 sm:text-sm"
                >
                  <LogOut size={15} />
                  تسجيل الخروج
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onLogin}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#c0a675]/45 bg-[#c0a675]/10 px-3 py-2.5 text-xs font-black text-[#e6d5ad] shadow-sm backdrop-blur transition hover:border-[#d9c28f]/70 hover:bg-[#c0a675]/15 sm:px-4 sm:text-sm"
              >
                <LogIn size={16} />
                تسجيل الدخول
              </button>
            )}
            <button
              onClick={() => setShowHowToPlay(true)}
              className="rounded-full border border-[#bba77f]/25 bg-[#0b1a33]/80 px-4 py-2.5 text-xs font-bold text-[#c6d3e1] shadow-sm backdrop-blur transition hover:border-[#c8b17d]/50 hover:text-[#e6d5ad] sm:px-5 sm:py-3 sm:text-sm"
            >
              طريقة اللعب
            </button>
          </div>
        </header>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-2 pb-3 pt-0 text-center sm:gap-3 sm:pb-5">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.2, 0.8, 0.2, 1] }}
            className="w-full"
          >
            <h1 className="mx-auto flex flex-col items-center justify-center">
              <span className="sr-only">تحدي توب 10</span>
              <span aria-hidden="true" className="mx-auto block w-[min(58vw,300px)] sm:w-[min(66vw,390px)]">
                <ParticleNumber />
              </span>
              <span aria-hidden="true" className="kinetic-title mt-[-7px] block py-0 text-[27px] font-black leading-tight sm:text-5xl lg:text-6xl">
                تحدي توب
              </span>
            </h1>
            <p className="mx-auto mt-0 max-w-2xl text-[11px] leading-5 text-[#d0c7b8] sm:mt-1 sm:text-sm sm:leading-6">
              اكتشف أشهر 10 إجابات، تنافس مع أصدقائك، واجمع أكبر عدد من النقاط.
            </p>
          </motion.div>

          <QuickQuestion />

          <MagneticButton onClick={onStart} className="!px-7 !py-2.5 !text-sm sm:!px-10 sm:!py-3 sm:!text-base">
            ابدأ التحدي الآن
            <ArrowLeft size={20} className="text-[#cdb783] transition-transform group-hover:-translate-x-1" />
          </MagneticButton>

          <div className="hidden w-full max-w-3xl grid-cols-1 gap-3 sm:grid sm:grid-cols-3">
            <Feature icon={Users} title="فريق ضد فريق" subtitle="منافسة جماعية" tone="sage" />
            <Feature icon={Gamepad2} title="3 فئات · 6 تحديات" subtitle="أسئلة متنوعة" tone="gold" />
            <Feature icon={Clock3} title="ابدأ خلال أقل من دقيقة" subtitle="إعداد سريع" tone="rose" />
          </div>
        </div>
      </div>

      <ScrollStory onStart={onStart} />

      <AnimatePresence>
        {showHowToPlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={() => setShowHowToPlay(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              onMouseDown={(event) => event.stopPropagation()}
              className="relative max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-[34px] border border-[#bba77f]/20 bg-[#0a1931]/96 p-6 shadow-2xl sm:p-9"
            >
              <button
                onClick={() => setShowHowToPlay(false)}
                aria-label="إغلاق"
                className="absolute left-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#c4b9a8] transition hover:bg-white/10"
              >
                <X size={20} />
              </button>

              <div className="text-center">
                <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#7c9db8]/25 bg-[#7c9db8]/10 px-4 py-2 text-sm font-black text-[#a9c4d5]">
                  <Gamepad2 size={17} />
                  طريقة اللعب
                </div>

                <h2 className="mt-5 text-3xl font-black text-[#f1e8d8] sm:text-4xl">
                  كيف تلعب تحدي توب 10؟
                </h2>

                <p className="mx-auto mt-3 max-w-2xl leading-7 text-[#bcb2a4]">
                  مباراة قصيرة بين فريقين، تتكون من ثلاث فئات وستة تحديات.
                  الهدف هو جمع أكبر عدد من النقاط والفوز ببونصات الفئات.
                </p>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="rounded-[26px] border border-white/10 bg-white/[0.035] p-5">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#bba77f]/20 bg-[#bba77f]/10 text-[#cdb783] shadow-sm">
                          <Icon size={22} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-[#cdb783]">0{index + 1}</span>
                            <h3 className="font-black text-[#f1e8d8]">{step.title}</h3>
                          </div>
                          <p className="mt-2 text-sm leading-7 text-[#bcb2a4]">{step.text}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 rounded-[26px] border border-[#c0a675]/25 bg-[#c0a675]/10 p-5">
                <h3 className="font-black text-[#d9c28f]">كيف تُحسب النقاط؟</h3>
                <p className="mt-2 text-sm leading-7 text-[#cfc1a6]">
                  كل إجابة صحيحة تمنح نقاطًا حسب ترتيبها في قائمة Top 10. بعد
                  انتهاء السؤالين في الفئة، الفريق الأعلى نقاطًا في الفئة يحصل
                  على +10 نقاط بونص. في نهاية الفئات الثلاث يفوز صاحب أعلى
                  مجموع عام.
                </p>
              </div>

              <button
                onClick={() => setShowHowToPlay(false)}
                className="vintage-primary-button mt-6 h-14 w-full rounded-2xl font-black"
              >
                فهمت، أغلق الشرح
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Feature({ icon: Icon, title, subtitle, tone }) {
  const styles = {
    sage: "text-[#a9c4d5] border-[#7c9db8]/30",
    gold: "text-[#d1b77f] border-[#c0a675]/30",
    rose: "text-[#c3978f] border-[#b8897e]/30",
  };

  return (
    <div className={`flex items-center gap-3 rounded-[20px] border bg-[#0a1931]/78 px-4 py-4 text-right shadow-sm backdrop-blur ${styles[tone]}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-black/15 shadow-sm">
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <p className="font-black text-[#eee5d7]">{title}</p>
        <p className="mt-0.5 text-xs font-semibold text-[#b8ad9e]">{subtitle}</p>
      </div>
    </div>
  );
}
