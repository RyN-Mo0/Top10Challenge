import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  CircleHelp,
  Lightbulb,
  LoaderCircle,
  Sparkles,
  XCircle,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "https://top10challenge-api.onrender.com";

async function readResponse(response, fallback) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || fallback);
  return data;
}

export default function QuickQuestion() {
  const cardRef = useRef(null);
  const answerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState("");
  const [checking, setChecking] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [solved, setSolved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const loadQuestion = async () => {
      try {
        setLoading(true);
        setLoadError("");
        let previousQuestionId = "";
        try {
          previousQuestionId = localStorage.getItem("top10:lastQuickQuestion") || "";
        } catch {
          // Local storage is optional.
        }

        const url = new URL(`${API_BASE}/api/quick-question`);
        if (previousQuestionId) url.searchParams.set("exclude", previousQuestionId);
        const response = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await readResponse(response, "تعذر تحميل السؤال السريع من Supabase.");
        if (!data.id || !data.question) throw new Error("السؤال السريع غير مكتمل في قاعدة البيانات.");

        setQuestion(data);
        try {
          localStorage.setItem("top10:lastQuickQuestion", String(data.id));
        } catch {
          // Local storage is optional.
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Quick question load failed", error);
          setLoadError(error.message || "تعذر تحميل السؤال السريع.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadQuestion();
    return () => controller.abort();
  }, []);

  const handleCardMove = (event) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    card.style.setProperty("--qc-x", `${x * 100}%`);
    card.style.setProperty("--qc-y", `${y * 100}%`);
    card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 7}deg) rotateY(${(x - 0.5) * 7}deg) translateY(-2px)`;
  };

  const resetCardTilt = () => {
    if (cardRef.current) cardRef.current.style.transform = "perspective(900px) rotateX(0) rotateY(0)";
  };

  const checkAnswer = async (event) => {
    event.preventDefault();
    const submittedAnswer = answer.trim();
    if (!submittedAnswer || !question || checking || solved) return;

    setChecking(true);
    setFeedback(null);
    try {
      const response = await fetch(`${API_BASE}/api/quick-question/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, answer: submittedAnswer }),
      });
      const result = await readResponse(response, "تعذر التحقق من الإجابة.");
      if (result.correct) {
        setSolved(true);
        setFeedback({
          type: "correct",
          answer: result.answer,
          explanation: result.explanation || "",
        });
      } else {
        setAttempts((value) => value + 1);
        setFeedback({
          type: "wrong",
          message: result.hint || "ليست الإجابة الصحيحة، حاول مرة أخرى.",
        });
        const card = cardRef.current;
        if (card) {
          card.classList.remove("qc-shake");
          void card.offsetWidth;
          card.classList.add("qc-shake");
        }
        window.setTimeout(() => answerRef.current?.focus({ preventScroll: true }), 80);
      }
    } catch (error) {
      console.error("Quick question answer check failed", error);
      setFeedback({ type: "error", message: error.message || "تعذر الاتصال بالخادم. حاول مرة ثانية." });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      ref={cardRef}
      onMouseMove={handleCardMove}
      onMouseLeave={resetCardTilt}
      className={`quick-question-card group relative isolate w-full max-w-[620px] overflow-hidden rounded-[26px] border p-4 text-right shadow-[0_24px_70px_rgba(0,0,0,.34)] backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-200 sm:rounded-[30px] sm:p-5 ${solved ? "qc-solved" : ""}`}
    >
      <div className="qc-ambient pointer-events-none absolute inset-0" />
      <div className="relative z-10">
        <div className="qc-top mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300 shadow-[0_0_22px_rgba(16,185,129,.10)]">
              <Sparkles size={19} />
            </span>
            <div>
              <p className="text-sm font-black text-[#f4f7f5]">سؤال سريع</p>
              <p className="mt-0.5 text-[10px] font-semibold text-[#9ba8a1] sm:text-[11px]">
                خمن الإجابة صاحبة المركز الأول
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-black text-emerald-300">
            TOP 10 · #1
          </span>
        </div>

        {loading && (
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 text-[#c6d4e4]">
            <LoaderCircle className="animate-spin text-emerald-300" size={27} />
            <p className="text-sm font-bold">نختار لكم سؤالًا عشوائيًا...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="mt-4 rounded-2xl border border-red-300/20 bg-red-400/[0.07] px-4 py-5 text-center">
            <p className="text-sm font-bold leading-7 text-red-100">{loadError}</p>
            <p className="mt-1 text-xs leading-6 text-[#9eacbf]">
              تأكد من إعداد جدول quick_questions في Supabase وإضافة أسئلة مفعّلة.
            </p>
          </div>
        )}

        {!loading && !loadError && question && (
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="rounded-2xl border border-white/[0.08] bg-[#0b100e]/90 px-4 py-4 shadow-inner sm:px-5">
              <div className="mb-2 flex items-center gap-2 text-emerald-300">
                <CircleHelp size={17} />
                <span className="text-[10px] font-black tracking-wide">السؤال</span>
              </div>
              <h3 className="text-base font-black leading-8 text-[#f4f7f5] sm:text-lg">
                {question.question}
              </h3>
            </div>

            <div className="qc-flip-box mt-3 h-[72px]">
              <div className={`qc-flip-inner ${solved ? "is-flipped" : ""}`}>
                <div className="qc-flip-face qc-flip-front">
                  <div className="flex items-center gap-3">
                    <span className="qc-rank-pill">#1</span>
                    <div>
                      <p className="text-xs font-bold text-[#dbe4df]">إجابة المركز الأول</p>
                      <p className="mt-0.5 text-[10px] text-[#84928a]">اكتب إجابتك لكشفها</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-[#84928a]">مغلقة</span>
                </div>
                <div className="qc-flip-face qc-flip-back">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="qc-rank-pill qc-rank-pill--gold">#1</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-white">{feedback?.answer}</p>
                      <p className="mt-0.5 text-[10px] font-bold text-amber-300">إجابة صحيحة · تم الكشف</p>
                    </div>
                  </div>
                  <span className="text-xl font-black text-amber-300">★</span>
                </div>
              </div>
            </div>

            <form onSubmit={checkAnswer} className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input
                ref={answerRef}
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                disabled={checking || solved}
                autoComplete="off"
                placeholder="اكتب إجابة المركز الأول..."
                aria-label="إجابتك للسؤال السريع"
                className="min-h-12 min-w-0 rounded-xl border border-white/10 bg-[#080d0b] px-4 text-sm font-bold text-[#f0f4fa] outline-none transition placeholder:text-[#76847c] focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={checking || !answer.trim() || solved}
                className="quick-question-submit inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-xs font-black disabled:cursor-not-allowed disabled:opacity-45 sm:px-5 sm:text-sm"
              >
                {checking ? <LoaderCircle className="animate-spin" size={17} /> : solved ? "تم الكشف" : "تحقق"}
              </button>
            </form>

            <AnimatePresence mode="wait">
              {feedback && (
                <motion.div
                  key={`${question.id}-${feedback.type}-${attempts}`}
                  initial={{ opacity: 0, y: 7, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  className={`mt-3 rounded-2xl border px-4 py-3 ${
                    feedback.type === "correct"
                      ? "border-amber-300/30 bg-amber-300/[0.07]"
                      : feedback.type === "wrong"
                      ? "border-red-300/20 bg-red-400/[0.06]"
                      : "border-white/10 bg-white/[0.04]"
                  }`}
                  aria-live="polite"
                >
                  {feedback.type === "correct" ? (
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-300" size={19} />
                      <div>
                        <p className="text-xs font-black text-emerald-200">أحسنت! كشفت المركز الأول</p>
                        {feedback.explanation && <p className="mt-1 text-[11px] leading-6 text-[#c0cec5]">{feedback.explanation}</p>}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5">
                      {feedback.type === "wrong" ? <XCircle className="mt-0.5 shrink-0 text-red-300" size={18} /> : <Lightbulb className="mt-0.5 shrink-0 text-amber-300" size={18} />}
                      <div>
                        <p className="text-xs font-black text-[#e4d7c7]">
                          {feedback.type === "wrong" ? `محاولة ${attempts} — حاول مرة ثانية` : "تنبيه"}
                        </p>
                        <p className="mt-1 text-xs leading-6 text-[#b9c5d2]">{feedback.message}</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
