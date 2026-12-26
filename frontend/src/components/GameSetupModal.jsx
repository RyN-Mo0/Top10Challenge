import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Flag, X } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function GameSetupModal({
  categories,
  onClose,
  onStart,
}) {
  const [team1, setTeam1] = useState("");
  const [team2, setTeam2] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const submit = (event) => {
    event.preventDefault();

    const first = team1.trim();
    const second = team2.trim();

    if (!first || !second) {
      setError("اكتب اسم الفريقين أولًا.");
      return;
    }

    if (first === second) {
      setError("اختر اسمين مختلفين للفريقين.");
      return;
    }

    setError("");

    onStart({
      team1: first,
      team2: second,
    });
  };

  return (
    <motion.div
      dir="rtl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.975 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.985 }}
        transition={{ duration: 0.2 }}
        onMouseDown={(event) => event.stopPropagation()}
        className="relative max-h-[calc(100dvh-32px)] w-full max-w-[680px] overflow-y-auto rounded-[32px] border border-white/10 bg-zinc-900/80 shadow-[0_30px_90px_rgba(15,23,42,0.24)]"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[32px]">
          <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-60 w-60 rounded-full bg-emerald-500/15 blur-3xl" />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute left-5 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-zinc-900/80 text-zinc-400 shadow-sm backdrop-blur transition hover:bg-white/10 hover:text-zinc-100"
          aria-label="إغلاق"
        >
          <X size={18} />
        </button>

        <div className="relative z-10 p-5 sm:p-6">
          <div className="text-center">
            <BrandLogo
              size={54}
              showText={false}
              className="justify-center"
            />

            <div className="mx-auto mt-3 flex w-fit max-w-[90%] flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-black text-zinc-400 sm:text-xs">
              {categories.map((category, index) => (
                <span key={category.id} className="flex items-center gap-1.5">
                  <span>{category.name}</span>
                  {index < categories.length - 1 && (
                    <span className="text-zinc-600">•</span>
                  )}
                </span>
              ))}
            </div>

            <h2 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-[34px]">
              جاهزين للتحدي؟
            </h2>

            <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-zinc-400">
              اختاروا أسماء الفريقين، وبعدها تبدأ المنافسة مباشرة.
            </p>
          </div>

          <form onSubmit={submit} className="mt-5">
            <div className="rounded-[22px] border border-orange-500/25 bg-orange-500/10 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-black text-orange-400">
                    الفريق الأول
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-zinc-400">
                    الفريق البرتقالي
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-400">
                  <Flag size={18} strokeWidth={2.5} />
                </div>
              </div>

              <input
                value={team1}
                onChange={(event) => {
                  setTeam1(event.target.value);
                  if (error) setError("");
                }}
                placeholder="مثال: الزعماء"
                autoFocus
                maxLength={30}
                className="mt-3 h-12 w-full rounded-2xl border-2 border-orange-500/25 bg-zinc-900/80 px-4 text-base font-bold text-zinc-50 outline-none transition placeholder:text-zinc-600 focus:border-orange-400/60 focus:ring-4 focus:ring-orange-500/25"
              />
            </div>

            <div className="relative my-3 flex items-center justify-center">
              <div className="absolute inset-x-0 h-px bg-white/10" />
              <span className="relative rounded-full border border-white/10 bg-zinc-900/80 px-3 py-1 text-[11px] font-black text-zinc-400 shadow-sm">
                VS
              </span>
            </div>

            <div className="rounded-[22px] border border-sky-500/25 bg-sky-500/10 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-black text-sky-400">
                    الفريق الثاني
                  </p>
                  <p className="mt-0.5 text-[11px] font-bold text-zinc-400">
                    الفريق السماوي
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
                  <Flag size={18} strokeWidth={2.5} />
                </div>
              </div>

              <input
                value={team2}
                onChange={(event) => {
                  setTeam2(event.target.value);
                  if (error) setError("");
                }}
                placeholder="مثال: القيصر"
                maxLength={30}
                className="mt-3 h-12 w-full rounded-2xl border-2 border-sky-500/25 bg-zinc-900/80 px-4 text-base font-bold text-zinc-50 outline-none transition placeholder:text-zinc-600 focus:border-sky-400/60 focus:ring-4 focus:ring-sky-500/25"
              />
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-center text-sm font-black text-red-400"
              >
                {error}
              </motion.div>
            )}

            <button
              type="submit"
              className="mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-amber-500 via-amber-500 to-amber-300 px-6 text-base font-black text-zinc-950 shadow-[0_12px_30px_rgba(245,158,11,0.26)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(245,158,11,0.32)] active:translate-y-0"
            >
              ابدأ التحدي
              <ArrowLeft size={18} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="mt-2.5 h-11 w-full rounded-2xl border border-white/10 bg-zinc-900/80 font-black text-zinc-400 transition hover:bg-white/5 hover:text-zinc-200"
            >
              رجوع
            </button>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
