import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, LoaderCircle, RefreshCw, Sparkles, XCircle } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://top10challenge-api.onrender.com";
const QUICK_QUESTIONS_COUNT = 5;

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

async function readResponse(response, fallback) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || fallback);
  return data;
}

async function closeQuickSession(sessionId) {
  if (!sessionId) return;
  try {
    await fetch(`${API_BASE}/api/end-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
      keepalive: true,
    });
  } catch (error) {
    console.warn("تعذر إغلاق جلسة السؤال السريع", error);
  }
}

async function createQuickChallenge() {
  const categoriesResponse = await fetch(`${API_BASE}/api/categories`);
  const categories = await readResponse(categoriesResponse, "تعذر تحميل الفئات");
  const eligibleCategories = shuffle(
    categories.filter((category) => category.isFree === true && Number(category.questionCount) >= 2)
  ).slice(0, 3);

  if (eligibleCategories.length < 3) {
    throw new Error("نحتاج إلى 3 فئات مجانية تحتوي كل واحدة منها على سؤالين على الأقل.");
  }

  const sessionResponse = await fetch(`${API_BASE}/api/start-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      teams: ["ضيف السؤال السريع", "التحدي"],
      categories: eligibleCategories.map((category) => category.id),
    }),
  });
  const session = await readResponse(sessionResponse, "تعذر تجهيز جلسة السؤال السريع");
  const sessionId = session.sessionId;

  if (!sessionId) throw new Error("لم يتمكن السيرفر من إنشاء جلسة للسؤال السريع.");

  try {
    const questionBatches = await Promise.all(
      eligibleCategories.map(async (category) => {
        const params = new URLSearchParams({ category: category.id, count: "2" });
        const response = await fetch(`${API_BASE}/api/session/${sessionId}/questions?${params}`);
        const questions = await readResponse(response, `تعذر تحميل أسئلة ${category.name}`);
        return questions.map((question) => ({ ...question, categoryName: category.name }));
      })
    );

    const questions = shuffle(questionBatches.flat()).slice(0, QUICK_QUESTIONS_COUNT);
    if (questions.length < QUICK_QUESTIONS_COUNT) {
      throw new Error("لا توجد خمسة أسئلة كافية حاليًا في بنك الأسئلة.");
    }

    return { sessionId, questions };
  } catch (error) {
    await closeQuickSession(sessionId);
    throw error;
  }
}

export default function QuickQuestion() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [firstPlaceHits, setFirstPlaceHits] = useState(0);
  const [finished, setFinished] = useState(false);
  const sessionRef = useRef(null);
  const mountedRef = useRef(false);
  const runRef = useRef(0);

  const loadChallenge = useCallback(async () => {
    const runId = ++runRef.current;
    const previousSession = sessionRef.current;
    sessionRef.current = null;
    if (previousSession) await closeQuickSession(previousSession);

    setLoading(true);
    setLoadError("");
    setQuestions([]);
    setQuestionIndex(0);
    setAnswer("");
    setAttempts(0);
    setChecking(false);
    setFeedback(null);
    setFirstPlaceHits(0);
    setFinished(false);

    try {
      const challenge = await createQuickChallenge();
      if (!mountedRef.current || runId !== runRef.current) {
        await closeQuickSession(challenge.sessionId);
        return;
      }
      sessionRef.current = challenge.sessionId;
      setQuestions(challenge.questions);
    } catch (error) {
      if (mountedRef.current && runId === runRef.current) {
        console.error("Quick question setup failed", error);
        setLoadError(error.message || "تعذر تحميل الأسئلة من السيرفر.");
      }
    } finally {
      if (mountedRef.current && runId === runRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadChallenge();
    return () => {
      mountedRef.current = false;
      runRef.current += 1;
      const sessionId = sessionRef.current;
      sessionRef.current = null;
      if (sessionId) closeQuickSession(sessionId);
    };
  }, [loadChallenge]);

  const currentQuestion = questions[questionIndex];

  const checkAnswer = async (event) => {
    event.preventDefault();
    const submittedAnswer = answer.trim();
    if (!submittedAnswer || !currentQuestion || !sessionRef.current || checking || feedback?.type === "first" || feedback?.type === "other") return;

    setChecking(true);
    setFeedback(null);
    try {
      const response = await fetch(`${API_BASE}/api/check-answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionRef.current,
          questionId: currentQuestion.id,
          answer: submittedAnswer,
          teamIndex: 0,
        }),
      });
      const result = await readResponse(response, "تعذر التحقق من الإجابة.");

      if (!result.correct) {
        const nextAttempt = attempts + 1;
        setAttempts(nextAttempt);
        setFeedback({
          type: "wrong",
          message: nextAttempt >= 3 ? "ما ضبطت هذه المرة. تقدر تحاول مرة أخرى أو تنتقل للسؤال التالي." : "مو هي الإجابة الأولى. جرّب إجابة ثانية!",
        });
        return;
      }

      if (result.duplicate) {
        setFeedback({ type: "duplicate", message: "سبق كشف هذه الإجابة في السؤال. جرّب إجابة مختلفة." });
        return;
      }

      if (Number(result.rank) === 1) {
        setFirstPlaceHits((value) => value + 1);
        setFeedback({ type: "first", answer: result.answer, rank: result.rank, points: result.points });
      } else {
        setFeedback({ type: "other", answer: result.answer, rank: result.rank, points: result.points });
      }
    } catch (error) {
      console.error("Quick question answer check failed", error);
      setFeedback({ type: "error", message: error.message || "تعذر الاتصال بالسيرفر. حاول مرة ثانية." });
    } finally {
      setChecking(false);
    }
  };

  const nextQuestion = async () => {
    setAnswer("");
    setAttempts(0);
    setFeedback(null);
    if (questionIndex + 1 >= QUICK_QUESTIONS_COUNT) {
      setFinished(true);
      const sessionId = sessionRef.current;
      sessionRef.current = null;
      await closeQuickSession(sessionId);
      return;
    }
    setQuestionIndex((index) => index + 1);
  };

  const skipQuestion = () => nextQuestion();

  const progress = finished ? QUICK_QUESTIONS_COUNT : questionIndex;

  return (
    <section className="quick-question-card w-full max-w-[620px] rounded-[30px] border p-5 text-right shadow-[0_24px_70px_rgba(0,0,0,.28)] backdrop-blur-xl sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-black tracking-wide text-[#d4bd8c]">
            <Sparkles size={15} /> سؤال سريع
          </p>
          <p className="mt-1 text-xs font-semibold text-[#bcb09e]">خمّن المركز الأول · 5 أسئلة متغيّرة</p>
        </div>
        {!loading && !loadError && !finished && (
          <span className="rounded-full border border-[#c0a675]/30 bg-[#c0a675]/10 px-3 py-1.5 text-xs font-black text-[#e0c995]">
            {questionIndex + 1} / {QUICK_QUESTIONS_COUNT}
          </span>
        )}
      </div>

      <div className="mt-4 flex gap-1.5" aria-label={`تم إنجاز ${progress} من خمسة أسئلة`}>
        {Array.from({ length: QUICK_QUESTIONS_COUNT }, (_, index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full transition-colors ${index < progress ? "bg-[#b9a16f]" : "bg-white/10"}`}
          />
        ))}
      </div>

      {loading && (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-[#d9c9a9]">
          <LoaderCircle className="animate-spin" size={28} />
          <p className="text-sm font-bold">نجهّز لك خمسة أسئلة من بنك اللعبة...</p>
          <p className="text-xs text-[#a99f91]">قد يستغرق الاتصال لحظات عند خمول السيرفر.</p>
        </div>
      )}

      {!loading && loadError && (
        <div className="py-7 text-center">
          <p className="text-sm font-bold leading-7 text-[#d7b5a9]">{loadError}</p>
          <button onClick={loadChallenge} className="vintage-secondary-button mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-black">
            <RefreshCw size={15} /> حاول مرة أخرى
          </button>
        </div>
      )}

      {!loading && !loadError && finished && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-7 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#b9a16f]/30 bg-[#b9a16f]/10 text-[#d8c18f]">
            <CheckCircle2 size={28} />
          </div>
          <h3 className="mt-4 text-2xl font-black text-[#f0e7d8]">خلصت الأسئلة الخمسة!</h3>
          <p className="mt-2 text-sm font-semibold text-[#bcb09e]">أصبت المركز الأول في {firstPlaceHits} من أصل 5 أسئلة.</p>
          <button onClick={loadChallenge} className="vintage-primary-button mt-5 inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-black">
            <RefreshCw size={17} /> جرّب خمسة أسئلة جديدة
          </button>
        </motion.div>
      )}

      {!loading && !loadError && !finished && currentQuestion && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-bold text-[#bcb09e]">{currentQuestion.categoryName}</span>
            <span className="text-[11px] font-semibold text-[#a99f91]">المركز الأول = إجابة التحدي</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, y: 12, rotateX: 8 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="mt-3 min-h-[76px] rounded-2xl border border-[#c0a675]/20 bg-[#17151d]/75 px-4 py-4"
            >
              <h3 className="text-lg font-black leading-8 text-[#f4ecdc] sm:text-xl">{currentQuestion.title}</h3>
            </motion.div>
          </AnimatePresence>

          <form onSubmit={checkAnswer} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={checking || feedback?.type === "first" || feedback?.type === "other"}
              autoComplete="off"
              placeholder="اكتب تخمينك هنا..."
              aria-label="إجابتك للسؤال السريع"
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-[#a99572]/45 bg-[#111016]/85 px-4 text-sm font-bold text-[#f4ecdc] outline-none transition placeholder:text-[#81796e] focus:border-[#c8ad76] focus:ring-2 focus:ring-[#c8ad76]/15 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={checking || !answer.trim() || feedback?.type === "first" || feedback?.type === "other"}
              className="vintage-primary-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checking ? <LoaderCircle size={17} className="animate-spin" /> : "جرّب إجابتك"}
              {!checking && <ArrowLeft size={16} />}
            </button>
          </form>

          <AnimatePresence mode="wait">
            {feedback && (
              <motion.div
                key={`${currentQuestion.id}-${feedback.type}-${attempts}`}
                initial={{ opacity: 0, y: 7, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, x: feedback.type === "wrong" ? [0, -5, 5, -3, 0] : 0, scale: 1 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: feedback.type === "wrong" ? 0.28 : 0.2 }}
                className={`mt-3 rounded-2xl border px-4 py-3 ${
                  feedback.type === "first" ? "border-[#8da894]/40 bg-[#8da894]/10" :
                  feedback.type === "other" ? "border-[#c0a675]/40 bg-[#c0a675]/10" :
                  feedback.type === "wrong" ? "border-[#bd837a]/35 bg-[#bd837a]/10" :
                  "border-white/10 bg-white/[0.04]"
                }`}
                aria-live="polite"
              >
                {(feedback.type === "first" || feedback.type === "other") ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <CheckCircle2 className={feedback.type === "first" ? "shrink-0 text-[#a9c0a9]" : "shrink-0 text-[#d4bd8c]"} size={19} />
                      <div className="min-w-0">
                        <p className="text-sm font-black text-[#efe7d9]">{feedback.type === "first" ? "أحسنت! جبت المركز الأول" : `إجابة صحيحة، لكنها بالمركز ${feedback.rank}`}</p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#bcb09e]">{feedback.answer} · {feedback.points} نقطة</p>
                      </div>
                    </div>
                    <button onClick={nextQuestion} className="vintage-primary-button shrink-0 rounded-xl px-4 py-2 text-xs font-black">
                      السؤال التالي
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {feedback.type === "wrong" ? <XCircle size={18} className="shrink-0 text-[#c18e83]" /> : <span className="text-[#c0a675]">!</span>}
                    <p className="flex-1 text-xs font-bold leading-6 text-[#d4c8b5]">{feedback.message}</p>
                    {feedback.type === "wrong" && attempts >= 3 && (
                      <button onClick={skipQuestion} className="vintage-secondary-button shrink-0 rounded-lg px-3 py-2 text-[11px] font-black">تخطَّ</button>
                    )}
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
