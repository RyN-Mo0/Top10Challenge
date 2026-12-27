import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Flag, X } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function GameSetupModal({ categories, onClose, onStart, initialTeam1 = "", initialTeam2 = "" }) {
  const [team1, setTeam1] = useState(initialTeam1);
  const [team2, setTeam2] = useState(initialTeam2);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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
    onStart({ team1: first, team2: second });
  };

  return (
    <motion.div
      dir="rtl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/75 px-3 py-3 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.985 }}
        transition={{ duration: 0.2 }}
        onMouseDown={(event) => event.stopPropagation()}
        className="relative max-h-[calc(100dvh-24px)] w-full max-w-[590px] overflow-hidden rounded-[26px] border border-white/10 bg-[#0b1930]/95 shadow-[0_30px_90px_rgba(0,0,0,.55)]"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]">
          <div className="absolute -right-20 -top-24 h-52 w-52 rounded-full bg-orange-400/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-52 w-52 rounded-full bg-sky-400/10 blur-3xl" />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute left-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-zinc-400 transition hover:bg-white/10 hover:text-white"
          aria-label="إغلاق"
        >
          <X size={16} />
        </button>

        <div className="relative z-10 p-4 sm:p-5">
          <div className="text-center">
            <BrandLogo size={42} showText={false} className="justify-center" />
            <h2 className="mt-2 text-xl font-black tracking-tight text-white sm:text-2xl">جهّزوا فرقكم</h2>
            <p className="mt-1 text-[11px] font-semibold text-zinc-400">اختاروا اسمين وابدؤوا المنافسة.</p>
            <div className="mx-auto mt-2 flex w-fit max-w-full flex-wrap items-center justify-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[9px] font-bold text-zinc-400">
              {categories.map((category, index) => (
                <span key={category.id} className="flex items-center gap-1">
                  <span>{category.name}</span>
                  {index < categories.length - 1 && <span className="text-zinc-600">·</span>}
                </span>
              ))}
            </div>
          </div>

          <form onSubmit={submit} className="mt-4">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="min-w-0 rounded-[18px] border border-orange-400/25 bg-orange-400/[0.07] p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-orange-300 sm:text-sm">الفريق الأول</p>
                    <p className="mt-0.5 text-[9px] font-bold text-zinc-500">البرتقالي</p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-400/10 text-orange-300"><Flag size={15} /></span>
                </div>
                <input
                  value={team1}
                  onChange={(event) => { setTeam1(event.target.value); if (error) setError(""); }}
                  placeholder="اسم الفريق"
                  maxLength={24}
                  className="mt-3 h-10 w-full min-w-0 rounded-xl border border-orange-300/20 bg-[#071326]/90 px-3 text-xs font-bold text-white outline-none transition placeholder:text-zinc-600 focus:border-orange-300/65 focus:ring-2 focus:ring-orange-300/10 sm:text-sm"
                />
              </div>

              <div className="min-w-0 rounded-[18px] border border-sky-400/25 bg-sky-400/[0.07] p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-sky-300 sm:text-sm">الفريق الثاني</p>
                    <p className="mt-0.5 text-[9px] font-bold text-zinc-500">السماوي</p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300"><Flag size={15} /></span>
                </div>
                <input
                  value={team2}
                  onChange={(event) => { setTeam2(event.target.value); if (error) setError(""); }}
                  placeholder="اسم الفريق"
                  maxLength={24}
                  className="mt-3 h-10 w-full min-w-0 rounded-xl border border-sky-300/20 bg-[#071326]/90 px-3 text-xs font-bold text-white outline-none transition placeholder:text-zinc-600 focus:border-sky-300/65 focus:ring-2 focus:ring-sky-300/10 sm:text-sm"
                />
              </div>
            </div>

            {error && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 rounded-xl border border-red-400/20 bg-red-400/[0.07] px-3 py-2 text-center text-[11px] font-black text-red-300">{error}</motion.div>}

            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <button type="submit" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-300 to-amber-500 px-4 text-xs font-black text-[#102039] shadow-[0_10px_25px_rgba(245,158,11,.18)] transition hover:-translate-y-0.5 active:translate-y-0 sm:text-sm">
                ابدأ التحدي <ArrowLeft size={16} />
              </button>
              <button type="button" onClick={onClose} className="h-11 rounded-xl border border-white/10 bg-white/[0.04] px-5 text-xs font-bold text-zinc-400 transition hover:bg-white/[0.08] sm:text-sm">رجوع</button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
}
