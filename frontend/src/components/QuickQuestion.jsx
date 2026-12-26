import { useEffect, useState } from "react";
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
          // Storage may be unavailable; the server still returns a random item.
        }
        const url = new URL(`${API_BASE}/api/quick-question`);
        if (previousQuestionId) url.searchParams.set("exclude", previousQuestionId);
        const response = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await readResponse(
          response,
          "تعذر تحميل السؤال السريع من Supabase."
        );

        if (!data.id || !data.question) {
          throw new Error("السؤال السريع غير مكتمل في قاعدة البيانات.");
        }

        setQuestion(data);
        try {
          localStorage.setItem("top10:lastQuickQuestion", String(data.id));
        } catch {
          // Storage is optional; random selection still works without it.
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
      }
    } catch (error) {
      console.error("Quick question answer check failed", error);
      setFeedback({
        type: "error",
        message: error.message || "تعذر الاتصال بالخادم. حاول مرة ثانية.",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="quick-question-card w-full max-w-[620px] rounded-[28px] border p-5 text-right shadow-[0_24px_70px_rgba(0,0,0,.30)] backdrop-blur-xl sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#d7bd87]/25 bg-[#d7bd87]/10 text-[#e3c98f]">
            <Sparkles size={19} />
          </span>
          <div>
            <p className="text-sm font-black text-[#f4ead7]">سؤال سريع</p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#9eacc0]">
              سؤال عشوائي من قوائم Top 10
            </p>
          </div>
        </div>
        <span className="rounded-full border border-[#8ca8b9]/20 bg-[#8ca8b9]/[0.08] px-3 py-1.5 text-[10px] font-black tracking-wide text-[#b6c9d4]">
          خمن المركز الأول
        </span>
      </div>

      {loading && (
        <div className="flex min-h-[190px] flex-col items-center justify-center gap-3 text-[#c6d4e4]">
          <LoaderCircle className="animate-spin text-[#d9bd83]" size={27} />
          <p className="text-sm font-bold">نختار لك قائمة Top 10 عشوائية...</p>
        </div>
      )}

      {!loading && loadError && (
        <div className="mt-5 rounded-2xl border border-[#c08b82]/25 bg-[#c08b82]/[0.08] px-4 py-5 text-center">
          <p className="text-sm font-bold leading-7 text-[#e0c2b8]">{loadError}</p>
          <p className="mt-1 text-xs leading-6 text-[#9eacbf]">
            تأكد من إعداد جدول quick_questions في Supabase وإضافة أسئلة Top 10 مفعّلة يكون جواب كل سؤال فيها هو المركز الأول.
          </p>
        </div>
      )}

      {!loading && !loadError && question && (
        <>
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-5 flex min-h-[88px] items-center gap-3 rounded-2xl border border-[#91a9c5]/15 bg-[#07142a]/80 px-4 py-4 sm:px-5"
          >
            <CircleHelp className="shrink-0 text-[#d7bd87]" size={22} />
            <h3 className="text-base font-black leading-8 text-[#f0f4fa] sm:text-lg">
              {question.question}
            </h3>
          </motion.div>

          <form onSubmit={checkAnswer} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={checking || solved}
              autoComplete="off"
              placeholder="اكتب إجابة المركز الأول..."
              aria-label="إجابتك للسؤال السريع"
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-[#7088a5]/35 bg-[#050e1e]/85 px-4 text-sm font-bold text-[#f0f4fa] outline-none transition placeholder:text-[#74839a] focus:border-[#c8ac75] focus:ring-2 focus:ring-[#c8ac75]/15 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={checking || !answer.trim() || solved}
              className="quick-question-submit inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checking ? <LoaderCircle className="animate-spin" size={17} /> : "تحقق من الإجابة"}
            </button>
          </form>

          <AnimatePresence mode="wait">
            {feedback && (
              <motion.div
                key={`${question.id}-${feedback.type}-${attempts}`}
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className={`mt-3 rounded-2xl border px-4 py-3 ${
                  feedback.type === "correct"
                    ? "border-[#7fa58d]/35 bg-[#7fa58d]/[0.09]"
                    : feedback.type === "wrong"
                    ? "border-[#c08b82]/30 bg-[#c08b82]/[0.08]"
                    : "border-white/10 bg-white/[0.04]"
                }`}
                aria-live="polite"
              >
                {feedback.type === "correct" ? (
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 shrink-0 text-[#9bc3a7]" size={20} />
                    <div>
                      <p className="text-sm font-black text-[#dff0e3]">صحيح! هذا هو المركز الأول</p>
                      <p className="mt-1 text-sm font-black text-[#f4ead7]">{feedback.answer}</p>
                      {feedback.explanation && (
                        <p className="mt-1 text-xs leading-6 text-[#aec3b5]">{feedback.explanation}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5">
                    {feedback.type === "wrong" ? (
                      <XCircle className="mt-0.5 shrink-0 text-[#d49b8f]" size={19} />
                    ) : (
                      <Lightbulb className="mt-0.5 shrink-0 text-[#d9bd83]" size={19} />
                    )}
                    <div>
                      <p className="text-xs font-black text-[#e4d7c7]">
                        {feedback.type === "wrong" ? `محاولة ${attempts} — حاول مرة أخرى` : "تنبيه"}
                      </p>
                      <p className="mt-1 text-xs leading-6 text-[#b9c5d2]">{feedback.message}</p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </section>
  );
}
