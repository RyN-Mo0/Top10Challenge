import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import {
  Lock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Pause,
  Play,
  RotateCcw,
  Heart,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import { burst } from "../fx/motion";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "https://top10challenge-api.onrender.com";

export default function GameScreen({ gameSetup, onExit }) {
  const [sessionId, setSessionId] = useState(null);
  const [sessionStarting, setSessionStarting] = useState(true);
  const [sessionStartError, setSessionStartError] = useState("");

  const [currentCategory, setCurrentCategory] = useState(null);
  const [categoryChallenges, setCategoryChallenges] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState("");
  const [completedCategories, setCompletedCategories] = useState([]);
  const [categoryProgress, setCategoryProgress] = useState({});
  // Keep a history of solved/skipped questions for every category during this match.
  const [categoryHistory, setCategoryHistory] = useState({});
  const [questionInCategory, setQuestionInCategory] = useState(0);
  const [totalQuestionsPlayed, setTotalQuestionsPlayed] = useState(0);

  const [activeTeam, setActiveTeam] = useState(0);

  const [input, setInput] = useState("");
  const [revealed, setRevealed] = useState([]);
  const [feedback, setFeedback] = useState(null);

  // رد فعل بصري فوري لنتيجة الإجابة
  useEffect(() => {
    const panel = document.querySelector("[data-answer-panel]");
    if (!panel || !feedback) return;
    if (feedback.type === "correct") {
      const r = panel.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, 36, 160);
    }
    if (feedback.type === "wrong" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panel.animate(
        [0, -14, 12, -8, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 420 }
      );
    }
  }, [feedback]);

  const [showSkipQuestionConfirm, setShowSkipQuestionConfirm] =
    useState(false);
  const [skipToCategories, setSkipToCategories] = useState(false);

  const [showExitConfirm, setShowExitConfirm] =
    useState(false);

  // نتيجة الفئة الحالية قبل الانتقال للفئة التالية
  const [categoryResult, setCategoryResult] = useState(null);

  // بعد انتهاء الفئات الثلاث
  const [gameFinished, setGameFinished] = useState(false);

  const [timerDuration, setTimerDuration] = useState(30);
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [hearts, setHearts] = useState([5, 5]);
  const [questionOver, setQuestionOver] = useState(false);
  const [answerBusy, setAnswerBusy] = useState(false);
  const [timerMenuOpen, setTimerMenuOpen] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(true);
  const [resumeTimerOnPickerReturn, setResumeTimerOnPickerReturn] = useState(false);
  const answerInputRef = useRef(null);
  const dockDragControls = useDragControls();

  // جهّز حقل الإجابة تلقائيًا عند انتقال الدور أو بدء سؤال جديد.
  useEffect(() => {
    if (sessionStarting || showCategoryPicker || questionOver || answerBusy) return undefined;
    const frame = window.requestAnimationFrame(() => {
      const field = answerInputRef.current;
      if (field && !field.disabled) field.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeTeam, answerBusy, currentCategory?.id, feedback, questionInCategory, questionOver, sessionStarting, showCategoryPicker]);

  const applyMiss = useCallback((reason) => {
    if (questionOver) return;
    setTimerMenuOpen(false);

    const losingTeam = activeTeam;
    const nextHearts = [...hearts];
    nextHearts[losingTeam] = Math.max(0, nextHearts[losingTeam] - 1);
    setHearts(nextHearts);
    setInput("");

    if (nextHearts.every((value) => value === 0)) {
      setQuestionOver(true);
      setTimerRunning(false);
      setTimeLeft(0);
      setFeedback({
        type: "wrong",
        text: `${reason} — انتهت قلوب الفريقين. اكشف الإجابات للمتابعة.`,
      });
      return;
    }

    const otherTeam = losingTeam === 0 ? 1 : 0;
    const nextTeam = nextHearts[otherTeam] > 0
      ? otherTeam
      : losingTeam;
    const losingName = losingTeam === 0 ? gameSetup.team1 : gameSetup.team2;

    setActiveTeam(nextTeam);
    setFeedback({
      type: "wrong",
      text: `${reason} — خسر ${losingName} قلبًا.`,
    });
    setTimeLeft(timerDuration);
    setTimerRunning(true);
  }, [activeTeam, gameSetup.team1, gameSetup.team2, hearts, questionOver, timerDuration]);

  useEffect(() => {
    if (!timerRunning || timeLeft <= 0 || questionOver) return undefined;

    const timer = window.setTimeout(() => {
      if (timeLeft <= 1) {
        applyMiss("انتهى الوقت");
      } else {
        setTimeLeft((current) => Math.max(0, current - 1));
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [applyMiss, questionOver, timeLeft, timerRunning]);

  const resetTimer = () => {
    setTimeLeft(timerDuration);
    setTimerRunning(false);
  };

  /*
    عدد البونصات لكل فريق.
    مثال:
    [2, 1]
    الفريق الأول أخذ بونصين
    الفريق الثاني أخذ بونص واحد
  */
  const [bonusWins, setBonusWins] = useState([0, 0]);

  const [scores, setScores] = useState([
    {
      total: 0,
      category: 0,
    },
    {
      total: 0,
      category: 0,
    },
  ]);

  const teams = useMemo(
    () => [
      {
        name: gameSetup.team1,
      },
      {
        name: gameSetup.team2,
      },
    ],
    [gameSetup]
  );

  useEffect(() => {
    let cancelled = false;

    const startSession = async () => {
      try {
        setSessionStarting(true);
        setSessionStartError("");

        const response = await fetch(`${API_BASE}/api/start-session`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            teams: [
              gameSetup.team1,
              gameSetup.team2,
            ],
            categories:
              gameSetup.categories.map(
                (category) =>
                  category.id
              ),
          }),
        });

        if (!response.ok) {
          throw new Error(
            "تعذر بدء جلسة المباراة"
          );
        }

        const data =
          await response.json();

        if (!cancelled) {
          setSessionId(
            data.sessionId
          );

          setScores(data.scores);
          setBonusWins(
            data.bonusWins
          );

          setCompletedCategories(
            data.completedCategories
          );
        }
      } catch (error) {
        console.error(error);

        if (!cancelled) {
          setSessionStartError(
            "تعذر بدء المباراة. تأكد أن الـ Backend يعمل."
          );
        }
      } finally {
        if (!cancelled) {
          setSessionStarting(false);
        }
      }
    };

    startSession();

    return () => {
      cancelled = true;
    };
  }, [gameSetup]);

  const endSessionAndExit = async () => {
    try {
      await fetch(`${API_BASE}/api/end-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionId }),
      });
    } catch (error) {
      console.error("تعذر حذف جلسة المباراة من السيرفر", error);
    } finally {
      onExit();
    }
  };

  if (sessionStarting) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-transparent"
      >
        <div className="rounded-[28px] border border-white/10 bg-zinc-900/80 px-10 py-8 text-center shadow-sm">
          <p className="text-lg font-black text-zinc-100">
            جاري تجهيز المباراة...
          </p>
        </div>
      </div>
    );
  }

  if (sessionStartError || !sessionId) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-transparent"
      >
        <div className="w-full max-w-md rounded-[28px] border border-red-500/25 bg-zinc-900/80 p-8 text-center shadow-sm">
          <p className="font-black text-red-400">
            {sessionStartError ||
              "تعذر بدء المباراة"}
          </p>

          <button
            onClick={onExit}
            className="mt-5 rounded-full bg-zinc-800 px-7 py-3 font-black text-white"
          >
            العودة للرئيسية
          </button>
        </div>
      </div>
    );
  }

  const availableCategories = gameSetup.categories.filter(
    (category) =>
      !completedCategories.includes(category.id)
  );

  /*
    بعد انتهاء الفئات الثلاث: النتيجة النهائية
  */
  if (gameFinished) {
    return (
      <FinalResultScreen
        teams={teams}
        scores={scores}
        bonusWins={bonusWins}
        onExit={endSessionAndExit}
      />
    );
  }

  /*
    بعد كل فئة: إعلان الفائز بالبونص قبل المتابعة
  */
  if (categoryResult) {
    return (
      <CategoryResultScreen
        result={categoryResult}
        teams={teams}
        scores={scores}
        bonusWins={bonusWins}
        onContinue={() => {
          if (categoryResult.isLastCategory) {
            setCategoryResult(null);
            setGameFinished(true);
          } else {
            setCategoryResult(null);
            setShowCategoryPicker(true);
          }
        }}
      />
    );
  }

  /*
    شاشة اختيار الفئة بين الجولات
  */
  if (showCategoryPicker) {
    return (
      <>
        <CategoryPicker
          categories={availableCategories}
          resumeMode={completedCategories.length > 0 || Object.keys(categoryProgress).length > 0}
          completedCount={completedCategories.length}
          playedQuestionsCount={totalQuestionsPlayed}
          teams={teams}
          scores={scores}
          bonusWins={bonusWins}
          loading={questionsLoading}
          error={questionsError}
          onSelect={async (category) => {
            const savedProgress = categoryProgress[category.id];
            if (savedProgress?.challenges?.length === 2) {
              setCurrentCategory(category);
              setCategoryChallenges(savedProgress.challenges);
              setQuestionInCategory(savedProgress.questionIndex ?? 1);
              setRevealed(savedProgress.revealed ?? []);
              setFeedback(null);
              setInput("");
              setTimeLeft(timerDuration);
              setTimerRunning(false);
              setHearts([5, 5]);
              setQuestionOver(false);
              setAnswerBusy(false);
              setActiveTeam(0);
              setTimerMenuOpen(false);
              setScores((current) => current.map((team, index) => ({
                ...team,
                category: savedProgress.categoryScores?.[index] ?? 0,
              })));
              setShowCategoryPicker(false);
              setResumeTimerOnPickerReturn(false);
              return;
            }

            if (currentCategory?.id === category.id && categoryChallenges.length === 2) {
              setShowCategoryPicker(false);
              setTimerRunning(resumeTimerOnPickerReturn && timeLeft > 0 && !questionOver && revealed.length < 10);
              setResumeTimerOnPickerReturn(false);
              return;
            }

            setQuestionsLoading(true);
            setQuestionsError("");
            setQuestionInCategory(0);
            setRevealed([]);
            setFeedback(null);
            setInput("");
            setTimeLeft(timerDuration);
            setTimerRunning(false);
            setHearts([5, 5]);
            setQuestionOver(false);
            setAnswerBusy(false);
            setActiveTeam(0);
            setTimerMenuOpen(false);

            setScores((current) =>
              current.map((team) => ({
                ...team,
                category: 0,
              }))
            );

            try {
              const params = new URLSearchParams({
                category: category.id,
                count: "2",
              });

              const response = await fetch(
                `${API_BASE}/api/session/${sessionId}/questions?${params.toString()}`
              );

              if (!response.ok) {
                const errorData =
                  await response
                    .json()
                    .catch(() => ({}));

                throw new Error(
                  errorData.error ||
                    "فشل تحميل أسئلة الفئة"
                );
              }

              const questions =
                await response.json();

              if (
                !Array.isArray(
                  questions
                ) ||
                questions.length < 2
              ) {
                throw new Error(
                  "هذه الفئة لا تحتوي على سؤالين حاليًا"
                );
              }

              setCategoryChallenges(
                questions.slice(0, 2)
              );

              setCurrentCategory(
                category
              );
              setShowCategoryPicker(false);
              setResumeTimerOnPickerReturn(false);
            } catch (error) {
              console.error(error);
              setCategoryChallenges([]);
              setQuestionsError(
                error.message || "تعذر الاتصال بالخادم"
              );
            } finally {
              setQuestionsLoading(false);
            }
          }}
          onExit={() => setShowExitConfirm(true)}
        />

        <ExitConfirmModal
          open={showExitConfirm}
          onClose={() => setShowExitConfirm(false)}
          onConfirm={endSessionAndExit}
        />
      </>
    );
  }

  const challenge =
    categoryChallenges[questionInCategory] ||
    categoryChallenges[0];

  if (!challenge) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-transparent"
      >
        <div className="rounded-3xl bg-zinc-900/80 p-10 text-center shadow-xl">
          <h2 className="text-2xl font-black">
            لا توجد أسئلة لهذه الفئة حاليًا
          </h2>

          <button
            onClick={() => setCurrentCategory(null)}
            className="mt-6 rounded-2xl bg-emerald-500 px-7 py-3 font-bold text-white"
          >
            الرجوع
          </button>
        </div>
      </div>
    );
  }

  const allAnswersRevealed =
    new Set(revealed.map((item) => item.rank)).size === 10;

  const checkAnswer = async () => {
    setTimerMenuOpen(false);
    const value = input.trim();
    if (!value || !challenge || answerBusy || questionOver || hearts[activeTeam] <= 0) return;

    setAnswerBusy(true);
    setTimerRunning(false);

    try {
      const response = await fetch(`${API_BASE}/api/check-answer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          questionId: challenge.id,
          answer: value,
          teamIndex: activeTeam,
        }),
      });

      if (!response.ok) {
        throw new Error("تعذر التحقق من الإجابة");
      }

      const result = await response.json();

      if (!result.correct) {
        applyMiss("إجابة غير صحيحة");
        return;
      }

      if (
        result.duplicate ||
        revealed.some((item) => item.rank === result.rank)
      ) {
        applyMiss("هذه الإجابة مكتشفة مسبقًا");
        return;
      }

      const nextRevealed = [
        ...revealed,
        {
          rank: result.rank,
          answer: result.answer,
          description: result.description || "",
        },
      ];

      setRevealed(nextRevealed);
      const earnedPoints = Number(result.points ?? result.rank ?? 0);
      setScores((current) => current.map((team, index) => ({
        ...team,
        total: team.total + (index === activeTeam ? earnedPoints : 0),
        category: team.category + (index === activeTeam ? earnedPoints : 0),
      })));
      setFeedback({
        type: "correct",
        text: `إجابة صحيحة! +${result.points} نقاط`,
      });
      setInput("");

      if (nextRevealed.length >= 10) {
        setTimerRunning(false);
      } else {
        const otherTeam = activeTeam === 0 ? 1 : 0;
        setActiveTeam(hearts[otherTeam] > 0 ? otherTeam : activeTeam);
        setTimeLeft(timerDuration);
        setTimerRunning(true);
      }
    } catch (error) {
      console.error(error);
      setFeedback({
        type: "info",
        text: "تعذر الاتصال بالخادم. تأكد أن الـ Backend يعمل.",
      });
      setTimerRunning(true);
    } finally {
      setAnswerBusy(false);
    }
  };

  /*
    تمرير الدور:
    صار Info عادي، بدون أحمر وبدون X.
  */
  const skipTurn = () => {
    if (allAnswersRevealed || questionOver || answerBusy) return;
    setTimerMenuOpen(false);

    const otherTeam = activeTeam === 0 ? 1 : 0;
    if (hearts[otherTeam] > 0) setActiveTeam(otherTeam);
    setFeedback({
      type: "info",
      text: hearts[otherTeam] > 0
        ? `تم تمرير الدور إلى ${teams[otherTeam].name}`
        : "الفريق الآخر استنفد قلوبه، يستمر دوركم.",
    });
    setInput("");
    setTimeLeft(timerDuration);
    setTimerRunning(true);
  };

  const revealRemainingAnswers = async () => {
    if (allAnswersRevealed || answerBusy) return;
    setTimerRunning(false);
    setAnswerBusy(true);

    try {
      const response = await fetch(`${API_BASE}/api/reveal-question`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, questionId: challenge.id }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(data.answers)) {
        throw new Error(data.error || "تعذر كشف بقية الإجابات");
      }

      const knownRanks = new Set(revealed.map((item) => item.rank));
      const missingAnswers = data.answers
        .filter((item) => !knownRanks.has(Number(item.rank)))
        .map((item) => ({
          rank: Number(item.rank),
          answer: item.answer,
          description: item.description || "",
        }));

      setRevealed([...revealed, ...missingAnswers]);
      setInput("");
      setFeedback({
        type: "info",
        text: "تم كشف بقية الإجابات. انتقلوا للسؤال التالي عند الاستعداد.",
      });
    } catch (error) {
      console.error(error);
      setFeedback({
        type: "info",
        text: error.message || "تعذر كشف بقية الإجابات.",
      });
    } finally {
      setAnswerBusy(false);
    }
  };

  const finishQuestion = () => {
    /*
      السؤال الأول -> الثاني
    */
    if (questionInCategory === 0) {
      setCategoryHistory((current) => ({
        ...current,
        [currentCategory.id]: [
          ...(current[currentCategory.id] ?? []),
          {
            questionId: challenge.id,
            status: "completed",
            revealed: [...revealed],
          },
        ],
      }));
      setQuestionInCategory(1);

      setTotalQuestionsPlayed(
        (current) => current + 1
      );

      setRevealed([]);
      setFeedback(null);
      setInput("");
      setTimeLeft(timerDuration);
      setTimerRunning(false);
      setHearts([5, 5]);
      setQuestionOver(false);
      setActiveTeam(0);
      setTimerMenuOpen(false);

      return;
    }

    /*
      السؤال الثاني -> نهاية الفئة
    */
    finishCategory();
  };

  const finishCategory = ({ returnToPicker = false, skippedCurrentQuestion = false } = {}) => {
    if (!currentCategory) return;

    setCategoryHistory((current) => ({
      ...current,
      [currentCategory.id]: [
        ...(current[currentCategory.id] ?? []),
        {
          questionId: challenge.id,
          status: skippedCurrentQuestion ? "skipped" : "completed",
          revealed: [...revealed],
        },
      ],
    }));

    // Track each category independently. This lets players leave after skipping
    // question one and return to that category later without mixing its score
    // with the score of another unfinished category.
    const teamCategoryScores = scores.map((team) => team.category);
    let winner = null;
    if (teamCategoryScores[0] > teamCategoryScores[1]) winner = 0;
    else if (teamCategoryScores[1] > teamCategoryScores[0]) winner = 1;

    const nextScores = scores.map((team, index) => ({
      total: team.total + (winner === index ? 10 : 0),
      category: 0,
    }));
    const nextBonusWins = [...bonusWins];
    if (winner !== null) nextBonusWins[winner] += 1;

    const nextCompletedCategories = [...completedCategories, currentCategory.id];
    const result = {
      categoryId: currentCategory.id,
      categoryName: currentCategory.name,
      teamCategoryScores,
      winner,
      isLastCategory: nextCompletedCategories.length === gameSetup.categories.length,
    };

    setScores(nextScores);
    setBonusWins(nextBonusWins);
    setCompletedCategories(nextCompletedCategories);
    setTotalQuestionsPlayed((current) => current + 1);
    setCurrentCategory(null);
    setQuestionInCategory(0);
    setCategoryChallenges([]);
    setRevealed([]);
    setFeedback(null);
    setInput("");
    setTimeLeft(timerDuration);
    setTimerRunning(false);
    setHearts([5, 5]);
    setQuestionOver(false);
    setActiveTeam(0);
    setTimerMenuOpen(false);
    setCategoryProgress((current) => {
      const next = { ...current };
      delete next[result.categoryId];
      return next;
    });

    if (returnToPicker) {
      setCategoryResult(null);
      setQuestionsError("");
      if (result.isLastCategory) {
        setShowCategoryPicker(false);
        setGameFinished(true);
      } else {
        setShowCategoryPicker(true);
      }
    } else {
      setCategoryResult(result);
    }
  };

  const skipCurrentQuestionAndReturn = async () => {
    if (answerBusy || !currentCategory) return;

    setShowSkipQuestionConfirm(false);
    setSkipToCategories(false);
    setTimerRunning(false);
    setTimerMenuOpen(false);
    setInput("");

    if (questionInCategory === 0) {
      // The first question is skipped, but the second question in this category remains available.
      // Store the challenge pair and this category's accumulated score so another category can be played first.
      setCategoryProgress((current) => ({
        ...current,
        [currentCategory.id]: {
          challenges: categoryChallenges,
          questionIndex: 1,
          revealed: [],
          skippedQuestions: [{
            questionId: categoryChallenges[0]?.id,
            revealed: [...revealed],
            skipped: true,
          }],
          questionHistory: [
            ...(categoryHistory[currentCategory.id] ?? []),
            {
              questionId: categoryChallenges[0]?.id,
              status: "skipped",
              revealed: [...revealed],
            },
          ],
          categoryScores: scores.map((team) => team.category),
        },
      }));
      setCategoryHistory((current) => ({
        ...current,
        [currentCategory.id]: [
          ...(current[currentCategory.id] ?? []),
          {
            questionId: categoryChallenges[0]?.id,
            status: "skipped",
            revealed: [...revealed],
          },
        ],
      }));
      setTotalQuestionsPlayed((current) => current + 1);
      setScores((current) => current.map((team) => ({ ...team, category: 0 })));
      setCurrentCategory(null);
      setCategoryChallenges([]);
      setQuestionInCategory(0);
      setRevealed([]);
      setFeedback(null);
      setTimeLeft(timerDuration);
      setHearts([5, 5]);
      setQuestionOver(false);
      setActiveTeam(0);
      setShowCategoryPicker(true);
      return;
    }

    // Skipping the second question completes the category and calculates its bonus.
    finishCategory({ returnToPicker: true, skippedCurrentQuestion: true });
  };

  const answerSlots = Array.from({ length: 10 }, (_, index) => {
    const rank = index + 1;
    const found = revealed.find((item) => item.rank === rank);

    return {
      rank,
      answer:
        found?.answer || "",
      description:
        found?.description || "",
    };
  });

  const rightAnswers = answerSlots.slice(0, 5);
  const leftAnswers = answerSlots.slice(5, 10);


  return (
    <section
      dir="rtl"
      className="screen-in h-[100dvh] max-h-[100dvh] overflow-hidden bg-transparent px-3 py-2 text-zinc-50 sm:px-5 sm:py-3"
    >
      <div className="mx-auto grid h-full max-w-[1500px] grid-rows-[auto_auto_auto_minmax(0,1fr)_auto] gap-2">
        {/* HEADER */}
        <header className="flex min-w-0 shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogo size={36} showText={false} />
            <span className="max-w-[42vw] truncate rounded-full border border-emerald-300/15 bg-emerald-300/[0.08] px-3 py-1.5 text-xs font-black text-emerald-200 sm:text-sm">
              {currentCategory.name}
            </span>
            <span className="hidden text-[11px] font-semibold text-[#8fa2b9] md:block">
              السؤال {totalQuestionsPlayed + 1} من 6 · {questionInCategory + 1} من 2
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={skipTurn}
              disabled={allAnswersRevealed || questionOver || answerBusy}
              className="game-action-button"
            >
              تمرير الدور
            </button>
            <motion.button
              key={`${challenge.id}-${questionInCategory}-next-button`}
              onClick={() => {
                if (allAnswersRevealed) finishQuestion();
                else {
                  setSkipToCategories(false);
                  setShowSkipQuestionConfirm(true);
                }
              }}
              animate={allAnswersRevealed ? { scale: [1, 1.025, 1] } : { scale: 1 }}
              transition={allAnswersRevealed ? { duration: 1.3, repeat: Infinity } : { duration: 0.15 }}
              disabled={answerBusy}
              className={`game-action-button ${allAnswersRevealed ? "game-action-button--ready" : ""}`}
            >
              {questionInCategory === 0 ? "السؤال التالي" : "إنهاء الفئة"}
            </motion.button>
            <button
              onClick={() => {
                setSkipToCategories(true);
                setShowSkipQuestionConfirm(true);
              }}
              disabled={answerBusy}
              className="game-action-button"
            >
              رجوع
            </button>
          </div>
        </header>

        {/* TEAM NAMES + HEARTS WITH THE TIMER IN THE MIDDLE */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_148px_minmax(0,1fr)] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)] sm:gap-3">
          <TeamCard team={teams[0]} score={scores[0]} bonusCount={bonusWins[0]} active={activeTeam === 0 && !questionOver} color="orange" hearts={hearts[0]} />

          <div className={`timer-orbit relative mx-auto flex w-full flex-col items-center ${timerMenuOpen ? "timer-orbit--open" : ""}`}>
            <button
              type="button"
              onClick={() => setTimerMenuOpen((open) => !open)}
              className="timer-dial-button"
              aria-label="تخصيص مدة المؤقت"
              aria-expanded={timerMenuOpen}
              disabled={questionOver || allAnswersRevealed}
              style={{
                "--timer-progress": `${timerDuration > 0 ? (timeLeft / timerDuration) * 100 : 100}%`,
                "--timer-accent": activeTeam === 0 ? "#e8a16d" : "#86b8d1",
              }}
            >
              <span className="timer-dial-value">{timeLeft === 0 ? "0" : timeLeft}</span>
            </button>
            <span className={`mt-1 text-[9px] font-bold text-[#8093aa] sm:text-[10px] ${timerMenuOpen ? "opacity-0" : ""}`}>{timerRunning ? "المؤقت يعمل" : "اضغط لتغيير الوقت"}</span>

            <AnimatePresence>
              {timerMenuOpen ? (
                <>
                  {[10, 30, 60].map((duration, index) => {
                    const offsets = [-52, 0, 52];
                    const lifts = [-4, 7, -4];
                    return (
                      <motion.button
                        key={duration}
                        type="button"
                        initial={{ opacity: 0, scale: 0.35, x: 0, y: -24, rotate: -18 }}
                        animate={{ opacity: 1, scale: 1, x: offsets[index], y: lifts[index], rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.35, x: 0, y: -18, rotate: 18 }}
                        transition={{ type: "spring", stiffness: 420, damping: 19, delay: index * 0.045 }}
                        onClick={() => {
                          setTimerDuration(duration);
                          setTimeLeft(duration);
                          setTimerRunning(false);
                          setTimerMenuOpen(false);
                        }}
                        className={`timer-preset ${timerDuration === duration ? "timer-preset--active" : ""}`}
                        style={{ left: "calc(50% - 19px)" }}
                      >
                        {duration}
                        <small>ث‏</small>
                      </motion.button>
                    );
                  })}
                </>
              ) : (
                <motion.div
                  key="timer-controls"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-1 flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (questionOver || allAnswersRevealed) return;
                      if (timeLeft === 0) setTimeLeft(timerDuration);
                      setTimerRunning((current) => !current);
                    }}
                    disabled={questionOver || allAnswersRevealed}
                    className="timer-mini-control timer-mini-control--main"
                    aria-label={timerRunning ? "إيقاف المؤقت" : "تشغيل المؤقت"}
                  >
                    {timerRunning ? <Pause size={12} /> : <Play size={12} />}
                    {timerRunning ? "إيقاف" : "تشغيل"}
                  </button>
                  <button type="button" onClick={resetTimer} disabled={questionOver || allAnswersRevealed} className="timer-mini-control" aria-label="إعادة ضبط الوقت">
                    <RotateCcw size={12} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <TeamCard team={teams[1]} score={scores[1]} bonusCount={bonusWins[1]} active={activeTeam === 1 && !questionOver} color="sky" hearts={hearts[1]} />
        </div>

        {/* QUESTION UNDER THE TEAMS */}
        <div className="game-question-heading flex min-h-[48px] shrink-0 items-center justify-center rounded-2xl border border-white/[0.08] px-4 py-2 text-center">
          <h1 className="text-base font-black leading-7 text-[#f3f6fa] sm:text-lg lg:text-xl">{challenge.title}</h1>
        </div>

        {/* ANSWER BOARD: ALWAYS TWO COLUMNS, FIVE ROWS EACH */}
        <div className="grid h-full max-h-[520px] min-h-0 w-full grid-cols-2 gap-2 self-center sm:gap-3">
          <div className="grid min-h-0 grid-rows-5 gap-1.5 sm:gap-2">
            {rightAnswers.map((item) => <AnswerTile key={item.rank} item={item} revealed={Boolean(item.answer)} />)}
          </div>
          <div className="grid min-h-0 grid-rows-5 gap-1.5 sm:gap-2">
            {leftAnswers.map((item) => <AnswerTile key={item.rank} item={item} revealed={Boolean(item.answer)} />)}
          </div>
        </div>

        {/* SEPARATE ANSWER DOCK — DRAGGABLE BY ITS HANDLE, NEVER OVER THE ANSWERS */}
        <motion.div
          data-answer-panel
          drag="x"
          dragListener={false}
          dragControls={dockDragControls}
          dragConstraints={{ left: -42, right: 42 }}
          dragElastic={0.08}
          dragMomentum={false}
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty("--dock-x", `${event.clientX - rect.left}px`);
            event.currentTarget.style.setProperty("--dock-y", `${event.clientY - rect.top}px`);
          }}
          className="game-answer-dock relative mx-auto w-full max-w-4xl rounded-[20px] border border-white/10 p-2.5 shadow-[0_18px_42px_rgba(0,0,0,.28)] sm:rounded-[22px] sm:p-3"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${activeTeam === 0 ? "bg-orange-300" : "bg-sky-300"}`} />
              <span className={`truncate text-xs font-black ${activeTeam === 0 ? "text-orange-200" : "text-sky-200"}`}>
                {teams[activeTeam].name} — دور الإجابة
              </span>
              
            </div>
            <button
              type="button"
              onPointerDown={(event) => dockDragControls.start(event)}
              className="dock-drag-handle"
              aria-label="اسحب لوحة الإجابة أفقيًا"
              title="يمكن تحريك لوحة الإجابة أفقيًا"
            >
              <span /><span /><span />
            </button>
          </div>

          <form onSubmit={(event) => { event.preventDefault(); checkAnswer(); }} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <input
              ref={answerInputRef}
              value={input}
              disabled={answerBusy || questionOver || allAnswersRevealed || hearts[activeTeam] <= 0}
              onChange={(event) => setInput(event.target.value)}
              autoComplete="off"
              placeholder="اكتب إجابة الفريق هنا..."
              className={`game-answer-input h-11 min-w-0 rounded-xl border px-4 text-sm font-bold text-[#f1f5fa] outline-none transition placeholder:text-[#8190a4] disabled:cursor-not-allowed disabled:opacity-45 ${activeTeam === 0 ? "game-answer-input--orange" : "game-answer-input--sky"}`}
            />
            <button
              type="submit"
              disabled={answerBusy || questionOver || allAnswersRevealed || !input.trim() || hearts[activeTeam] <= 0}
              className={`game-answer-submit rounded-xl px-5 text-xs font-black text-[#07111f] shadow-md transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:px-7 sm:text-sm ${activeTeam === 0 ? "game-answer-submit--orange" : "game-answer-submit--sky"}`}
            >
              {answerBusy ? "جارٍ التحقق..." : "تحقق"}
            </button>
          </form>

          <div className="flex min-h-[20px] items-center justify-between gap-2 pt-1.5">
            {questionOver && !allAnswersRevealed ? (
              <>
                <p className="text-[10px] font-bold text-[#e2c99d]">نفدت القلوب. انتهت محاولات هذا السؤال.</p>
                <button type="button" onClick={revealRemainingAnswers} disabled={answerBusy} className="rounded-lg bg-[#d2b77f] px-3 py-1.5 text-[10px] font-black text-[#101b2d] disabled:opacity-50">
                  {answerBusy ? "جارٍ الكشف..." : "كشف الإجابات"}
                </button>
              </>
            ) : (
              <span className="text-[9px] font-semibold text-[#7588a0]">{allAnswersRevealed ? "تم كشف جميع الإجابات" : timerRunning ? `الوقت المتبقي ${timeLeft} ثانية` : "المؤقت متوقف مؤقتًا"}</span>
            )}
            <AnimatePresence mode="wait">
              {feedback && (
                <motion.div
                  key={feedback.text}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`max-w-[70%] truncate text-[10px] font-bold ${feedback.type === "correct" ? "text-emerald-300" : feedback.type === "wrong" ? "text-red-300" : "text-[#b7c5d5]"}`}
                  aria-live="polite"
                >
                  {feedback.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* SKIP QUESTION CONFIRM */}
      <AnimatePresence>
        {showSkipQuestionConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={() =>
              setShowSkipQuestionConfirm(false)
            }
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.96,
                y: 15,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.97,
              }}
              onMouseDown={(event) =>
                event.stopPropagation()
              }
              className="w-full max-w-md rounded-[30px] bg-zinc-900/80 p-7 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-2xl">
                ⚠️
              </div>

              <h2 className="mt-5 text-2xl font-black text-white">
                {skipToCategories ? "تأكيد تخطي السؤال" : questionInCategory === 0 ? "متأكد من تخطي السؤال؟" : "متأكد من إنهاء الفئة؟"}
              </h2>

              <p className="mt-3 leading-7 text-zinc-400">
                {skipToCategories
                  ? questionInCategory === 0
                    ? "سيتم تخطي السؤال الحالي فقط والعودة إلى الفئات الثلاث. سيبقى السؤال الثاني في هذه الفئة متاحًا، وستُحفظ النقاط والإجابات."
                    : "سيتم تخطي السؤال الحالي وإنهاء هذه الفئة، مع حفظ النقاط والإجابات والعودة إلى قائمة الفئات المتبقية."
                  : questionInCategory === 0
                    ? "سيتم كشف الإجابات المتبقية ثم تقدرون تنتقلون للسؤال الثاني."
                    : "سيتم كشف الإجابات المتبقية ثم إنهاء الفئة وحساب البونص."}
              </p>

              <button
                onClick={() => {
                  if (skipToCategories) {
                    void skipCurrentQuestionAndReturn();
                  } else {
                    setShowSkipQuestionConfirm(false);
                    revealRemainingAnswers();
                  }
                }}
                disabled={answerBusy}
                className="mt-7 h-14 w-full rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 font-black text-zinc-950 disabled:opacity-50"
              >
                {skipToCategories ? "تخطي السؤال والعودة للفئات" : "كشف الإجابات والمتابعة"}
              </button>

              <button
                onClick={() => {
                  setShowSkipQuestionConfirm(false);
                  setSkipToCategories(false);
                }}
                className="mt-3 h-12 w-full rounded-2xl border border-white/10 font-bold text-zinc-400"
              >
                رجوع
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EXIT CONFIRM */}
      <ExitConfirmModal
        open={showExitConfirm}
        onClose={() =>
          setShowExitConfirm(false)
        }
        onConfirm={endSessionAndExit}
      />
    </section>
  );
}

/*
  شاشة نهاية الفئة وإعلان صاحب البونص
*/
function CategoryResultScreen({
  result,
  teams,
  scores,
  bonusWins,
  onContinue,
}) {
  const isDraw = result.winner === null;

  return (
<section
  dir="rtl"
  className="screen-in relative h-[100dvh] overflow-hidden bg-transparent px-5"
>
  {/* نفس خلفية الـ Hero */}
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute -right-36 -top-40 h-[520px] w-[520px] rounded-full bg-emerald-500/10 blur-[90px]" />
    <div className="absolute -left-28 top-[28%] h-[430px] w-[430px] rounded-full bg-teal-500/10 blur-[95px]" />
    <div className="absolute left-[42%] top-[58%] h-[340px] w-[340px] rounded-full bg-emerald-500/10 blur-[90px]" />
  </div>

  <div className="relative mx-auto flex h-full max-w-[1550px] flex-col">

    <header className="flex h-24 shrink-0 items-center justify-between">
      <BrandLogo />

      <span className="rounded-full border border-white/10 bg-zinc-900/80 px-5 py-2.5 text-sm font-bold text-zinc-400 shadow-sm backdrop-blur">
        انتهت فئة {result.categoryName}
      </span>
    </header>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-emerald-500/10 text-3xl shadow-sm">
            {isDraw ? "❇️" : "🎖️"}
          </div>

          <p className="mt-3 text-sm font-black text-emerald-400">
            نتيجة الفئة
          </p>

          <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
            {isDraw
              ? "تعادل في هذه الفئة!"
              : `${teams[result.winner].name} حسموا الفئة!`}
          </h1>

          <p className="mt-2 text-base text-zinc-400">
            {isDraw
              ? "لا يوجد بونص لهذه الفئة."
              : "الفريق المتفوق في مجموع السؤالين يحصل على بونص."}
          </p>

          {!isDraw && (
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 240 }}
              className="mt-4 rounded-full bg-amber-500/10 px-6 py-2 text-xl font-black text-amber-400"
            >
              🎖️ +10
            </motion.div>
          )}

          <div className="mt-5 grid w-full max-w-3xl grid-cols-2 gap-4">
            {teams.map((team, index) => {
              const isOrange = index === 0;
              const isWinner = result.winner === index;

              return (
                <div
                  key={team.name}
                  className={`relative rounded-[26px] border bg-zinc-900/80 p-5 shadow-sm ${
                    isWinner
                      ? isOrange
                        ? "border-amber-400/60 ring-4 ring-amber-500/25"
                        : "border-emerald-400/60 ring-4 ring-emerald-500/25"
                      : "border-white/10"
                  }`}
                >
                  {isWinner && (
                    <span className="absolute left-4 top-4 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-black text-amber-400">
                      🎖️ +10
                    </span>
                  )}

                  <p
                    className={`text-lg font-black ${
                      isOrange
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {team.name}
                  </p>

                  <p className="mt-4 text-xs font-bold text-zinc-400">
                    نقاط هذه الفئة
                  </p>

                  <p
                    className={`mt-1 text-4xl font-black ${
                      isOrange
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {result.teamCategoryScores[index]}
                  </p>

                  <div className="mt-3 flex items-center justify-center gap-2">
                    <span className="text-xs font-bold text-zinc-400">
                      المجموع العام:
                    </span>
                    <span className="font-black text-zinc-100">
                      {scores[index].total}
                    </span>
                  </div>

                  {bonusWins[index] > 0 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {Array.from({
                        length: bonusWins[index],
                      }).map((_, bonusIndex) => (
                        <span
                          key={bonusIndex}
                          className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-black text-amber-400"
                        >
                          🎖️ +10
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={onContinue}
            className="mt-5 rounded-full bg-gradient-to-l from-emerald-500 to-teal-500 px-9 py-3.5 text-base font-black text-zinc-950 shadow-xl shadow-black/40 transition hover:-translate-y-0.5"
          >
            {result.isLastCategory
              ? "عرض النتيجة النهائية"
              : "اختيار الفئة التالية"}
          </button>
        </div>
      </div>
    </section>
  );
}

/*
  شاشة النتيجة النهائية بعد 3 فئات / 6 أسئلة
*/
function FinalResultScreen({
  teams,
  scores,
  bonusWins,
  onExit,
}) {
  let winner = null;

  if (scores[0].total > scores[1].total) {
    winner = 0;
  } else if (scores[1].total > scores[0].total) {
    winner = 1;
  }

  const isDraw = winner === null;

  return (
    <section
      dir="rtl"
      className="screen-in relative h-[100dvh] overflow-hidden bg-transparent px-4 py-4 md:px-6"
    >
      {/* خلفية احتفالية تظهر فقط عند وجود فائز */}
      {!isDraw && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-20 top-10 h-56 w-56 rounded-full bg-amber-500/15 blur-3xl" />
          <div className="absolute -left-16 bottom-8 h-60 w-60 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute left-1/3 top-1/4 h-44 w-44 rounded-full bg-emerald-500/15 blur-3xl" />

          {[
            "🎉","🎆","🎊","🎆","🎉","🎊","🎆","🎉","🎊","🎆","🎉","🎆"
          ].map((item, index) => (
            <motion.div
              key={index}
              initial={{ y: -40, opacity: 0.2, rotate: 0 }}
              animate={{ y: [0, 18, 0], opacity: [0.35, 0.8, 0.35], rotate: [0, 12, -12, 0] }}
              transition={{
                duration: 3 + (index % 3),
                repeat: Infinity,
                ease: "easeInOut",
                delay: index * 0.15,
              }}
              className="absolute text-2xl"
              style={{
                top: `${8 + (index % 4) * 18}%`,
                left: `${6 + index * 7}%`,
              }}
            >
              {item}
            </motion.div>
          ))}
        </div>
      )}

      <div className="relative mx-auto flex h-full max-w-5xl flex-col">
        <header className="flex shrink-0 items-center justify-between">
          <BrandLogo
            size={44}
            showSubtitle={false}
            titleClassName="text-lg"
          />

          <span className="rounded-full bg-emerald-500/10 px-4 py-2 text-sm font-black text-emerald-400">
            6 من 6 أسئلة
          </span>
        </header>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-emerald-500/10 text-3xl shadow-sm">
            {isDraw ? "❇️" : "👑"}
          </div>

          <p className="mt-3 font-black text-emerald-400">
            انتهت المباراة
          </p>

          <h1 className="mt-2 text-4xl font-black text-white sm:text-5xl">
            {isDraw
              ? "تعادل!"
              : `${teams[winner].name} أبطال التحدي!`}
          </h1>

          <p className="mt-2 text-base text-zinc-400">
            النتيجة النهائية بعد 3 فئات و6 أسئلة
          </p>

          <div className="mt-6 grid w-full max-w-3xl grid-cols-2 gap-4">
            {teams.map((team, index) => {
              const isOrange = index === 0;
              const isWinner = winner === index;

              return (
                <motion.div
                  key={team.name}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`rounded-[28px] border bg-zinc-900/80 p-6 shadow-sm backdrop-blur-sm ${
                    isWinner
                      ? isOrange
                        ? "border-amber-400/60 ring-4 ring-amber-500/25"
                        : "border-emerald-400/60 ring-4 ring-emerald-500/25"
                      : "border-white/10"
                  }`}
                >
                  <p
                    className={`text-xl font-black ${
                      isOrange
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {team.name}
                  </p>

                  <p
                    className={`mt-4 text-6xl font-black ${
                      isOrange
                        ? "text-amber-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {scores[index].total}
                  </p>

                  <p className="mt-1 text-sm font-bold text-zinc-400">
                    نقطة
                  </p>

                  <div className="mt-5 flex min-h-8 flex-wrap justify-center gap-2">
                    {bonusWins[index] > 0 ? (
                      Array.from({
                        length: bonusWins[index],
                      }).map((_, bonusIndex) => (
                        <span
                          key={bonusIndex}
                          className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-black text-amber-400"
                        >
                          🎖️ +10
                        </span>
                      ))
                    ) : (
                      <span className="text-xs font-bold text-zinc-600">
                        بدون بونص
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <button
            onClick={onExit}
            className="mt-6 rounded-full bg-zinc-800 px-10 py-4 font-black text-white transition hover:-translate-y-0.5"
          >
            العودة للرئيسية
          </button>
        </div>
      </div>
    </section>
  );
}

/*
  اختيار الفئة بين الجولات
*/
function CategoryPicker({
  categories,
  completedCount,
  playedQuestionsCount = 0,
  teams,
  scores,
  bonusWins,
  loading,
  error,
  onSelect,
  onExit,
  resumeMode = false,
}) {
  return (
    <section dir="rtl" className="screen-in h-[100dvh] max-h-[100dvh] overflow-hidden bg-transparent px-3 py-2 sm:px-6 sm:py-3">
      <div className="mx-auto flex h-full max-w-6xl flex-col gap-2">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <BrandLogo size={38} titleClassName="text-sm sm:text-base" subtitleClassName="hidden sm:block text-[9px]" />
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-white/10 bg-[#0a1931]/70 px-3 py-1.5 text-[10px] font-bold text-[#aebdd0] sm:inline-flex">الجولة {completedCount + 1} من 3</span>
            <button onClick={onExit} className="game-action-button game-action-button--exit">خروج</button>
          </div>
        </header>

        <div className="shrink-0 text-center">
          <h1 className="text-2xl font-black tracking-tight text-[#f1f5fb] sm:text-3xl lg:text-4xl">
            {resumeMode ? "تابعوا التحدي" : completedCount === 0 ? "بأي فئة تبدأون؟" : "اختاروا الفئة التالية"}
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-[11px] font-semibold leading-6 text-[#c3d0df] sm:text-sm sm:leading-7">
            كل فئة تضم سؤالين. بعد السؤال الثاني، يحصل الفريق الأعلى نقاطًا على <strong className="text-[#e4c783]">10 نقاط إضافية</strong>.
          </p>
        </div>

        <div className="mx-auto grid w-full max-w-2xl shrink-0 grid-cols-2 gap-2">
          {teams.map((team, index) => {
            const isOrange = index === 0;
            return (
              <div key={team.name} className={`category-score-card !rounded-xl !px-3 !py-2 ${isOrange ? "category-score-card--orange" : "category-score-card--sky"}`}>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[8px] font-bold text-[#9eacc0] sm:text-[9px]">{isOrange ? "الفريق البرتقالي" : "الفريق السماوي"}</p>
                    <h2 className="truncate text-xs font-black sm:text-sm">{team.name}</h2>
                  </div>
                  <span className="text-xl font-black tabular-nums sm:text-2xl">{scores[index].total}</span>
                </div>
                {bonusWins[index] > 0 && <span className="mt-1 inline-flex rounded-full bg-[#d5b77d]/10 px-2 py-0.5 text-[8px] font-black text-[#d9c28e]">+10 بونص × {bonusWins[index]}</span>}
              </div>
            );
          })}
        </div>

        <div className={`mx-auto mt-3 grid h-[clamp(128px,28vh,190px)] w-full shrink-0 items-stretch gap-2 sm:mt-4 sm:gap-4 ${categories.length === 1 ? "max-w-sm grid-cols-1" : categories.length === 2 ? "max-w-3xl grid-cols-2" : "max-w-5xl grid-cols-3"}`}>
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <motion.button
                key={category.id}
                whileHover={{ y: -4, scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelect(category)}
                disabled={loading}
                className="category-start-card group relative flex min-h-0 flex-col items-center justify-center overflow-hidden px-1.5 py-2 text-center disabled:cursor-wait disabled:opacity-60 sm:rounded-[24px] sm:px-4 sm:py-4"
              >
                <span className="absolute right-2 top-2 text-[8px] font-black tracking-wider text-[#6f849e] sm:right-4 sm:top-3 sm:text-[10px]">0{index + 1}</span>
                <span className="category-start-icon !h-9 !w-9 !rounded-xl sm:!h-12 sm:!w-12">
                  {Icon ? <Icon size={21} strokeWidth={1.9} /> : <span className="text-lg">✦</span>}
                </span>
                <h2 className="mt-2 text-[11px] font-black leading-5 text-[#f0f4fa] sm:mt-3 sm:text-lg">{category.name}</h2>
                <p className="mt-1 text-[8px] font-semibold text-[#92a4bb] sm:text-[10px]">سؤالان في هذه الفئة</p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-[#d4b982]/20 bg-[#d4b982]/[0.07] px-2 py-1 text-[8px] font-black text-[#dbc795] transition group-hover:bg-[#d4b982]/[0.13] sm:mt-4 sm:px-3 sm:py-1.5 sm:text-[10px]">
                  {loading ? "تحميل..." : resumeMode ? "استكمال" : "ابدأ"}
                  {!loading && <ArrowLeft size={11} />}
                </span>
              </motion.button>
            );
          })}
        </div>

        {error && <div className="shrink-0 rounded-xl border border-[#c08b82]/25 bg-[#c08b82]/[0.08] px-3 py-2 text-center text-[10px] font-bold text-[#e0b9ad]">{error}</div>}

        <footer className="mt-auto shrink-0 pt-1 text-center">
          <div className="mx-auto mb-1.5 flex max-w-[160px] gap-1.5" aria-label={`اكتملت ${completedCount} من ثلاث فئات`}>
            {[0, 1, 2].map((step) => <span key={step} className={`h-1 flex-1 rounded-full ${step < completedCount ? "bg-[#d6bb84]" : "bg-[#53677f]/45"}`} />)}
          </div>
          <p className="text-[9px] font-semibold text-[#8192aa]">تم لعب {playedQuestionsCount} من 6 أسئلة</p>
        </footer>
      </div>
    </section>
  );
}

/*
  بطاقة الإجابة.

  h-full يجعل كل البطاقات تتمدد لملء المساحة.
*/
function AnswerTile({ item, revealed }) {
  return (
    <motion.div
      layout
      animate={revealed ? { scale: [1, 1.012, 1] } : {}}
      className={`flex h-full min-h-0 items-center overflow-hidden rounded-[13px] border px-2 py-1 shadow-sm transition sm:rounded-[16px] sm:px-3 ${
        revealed
          ? "border-[#86b49a]/45 bg-gradient-to-l from-[#507d69]/20 to-[#365e68]/20"
          : "border-white/[0.08] bg-[#0b162b]/75"
      }`}
    >
      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black sm:h-9 sm:w-9 sm:rounded-xl sm:text-sm ${revealed ? "bg-gradient-to-br from-[#9bc5a6] to-[#7baeb0] text-[#08182a]" : "bg-white/[0.07] text-[#b4c0ce]"}`}>
        {item.rank}
      </div>
      {revealed ? (
        <>
          <div className="mr-2 min-w-0 flex-1 sm:mr-3">
            <p className="truncate text-[10px] font-black leading-4 text-zinc-50 sm:text-sm">{item.answer}</p>
            {item.description && <p className="hidden truncate text-[9px] font-semibold leading-3 text-zinc-400 md:block">{item.description}</p>}
          </div>
          <span className="mr-1 shrink-0 rounded-full bg-emerald-500/10 px-1.5 py-1 text-[8px] font-black text-emerald-300 sm:px-2 sm:text-[10px]">{item.rank} نقاط</span>
        </>
      ) : (
        <div className="mr-2 flex min-w-0 flex-1 items-center gap-2 sm:mr-3">
          <Lock size={13} className="shrink-0 text-zinc-600 sm:h-4 sm:w-4" />
          <div className="h-2 w-16 rounded-full bg-white/[0.07] sm:w-24" />
        </div>
      )}
    </motion.div>
  );
}

function TeamCard({ team, score, active, color, bonusCount, hearts = 5 }) {
  const isOrange = color === "orange";

  return (
    <motion.div
      layout
      animate={active ? { y: [0, -1, 0] } : { y: 0 }}
      transition={active ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
      className={`team-status-card min-w-0 rounded-2xl border px-2.5 py-2 sm:rounded-[20px] sm:px-4 sm:py-3 ${
        active
          ? isOrange ? "team-status-card--orange team-status-card--active" : "team-status-card--sky team-status-card--active"
          : isOrange ? "team-status-card--orange" : "team-status-card--sky"
      }`}
    >
      <div className="flex min-w-0 items-center justify-between gap-1.5">
        <h3 className={`min-w-0 truncate text-xs font-black sm:text-base ${isOrange ? "text-orange-200" : "text-sky-200"}`}>
          {team.name}
        </h3>
        <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black tabular-nums sm:text-xs ${isOrange ? "bg-orange-300/10 text-orange-200" : "bg-sky-300/10 text-sky-200"}`}>
          {score.category}<span className="hidden sm:inline"> نقطة</span>
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1" aria-label={`باقي ${hearts} من خمسة قلوب`}>
          {Array.from({ length: 5 }, (_, index) => (
            <Heart
              key={index}
              size={13}
              strokeWidth={2.2}
              className={index < hearts ? isOrange ? "fill-[#e8a16d] text-[#e8a16d]" : "fill-[#86b8d1] text-[#86b8d1]" : "text-[#52627a]"}
            />
          ))}
        </div>
        <span className="hidden shrink-0 text-[9px] font-bold text-[#8fa1b8] sm:inline sm:text-[10px]">{score.total} إجمالي</span>
      </div>

      {bonusCount > 0 && (
        <div className="mt-1 flex items-center gap-1">
          <span className="text-[9px] font-black text-amber-300">+10</span>
          <span className="text-[9px] font-semibold text-[#8797aa]">بونص × {bonusCount}</span>
        </div>
      )}
    </motion.div>
  );
}

/*
  تأكيد الخروج
*/
function ExitConfirmModal({
  open,
  onClose,
  onConfirm,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          exit={{
            opacity: 0,
          }}
          onMouseDown={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm"
        >
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.96,
              y: 15,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              scale: 0.97,
            }}
            onMouseDown={(event) =>
              event.stopPropagation()
            }
            className="w-full max-w-md rounded-[30px] bg-zinc-900/80 p-7 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-2xl">
              🚪
            </div>

            <h2 className="mt-5 text-2xl font-black text-white">
              الخروج من المباراة؟
            </h2>

            <p className="mt-3 leading-7 text-zinc-400">
              إذا خرجت الآن سيتم إنهاء المباراة الحالية وفقدان تقدمها.
            </p>

            <button
              onClick={onConfirm}
              className="mt-7 h-14 w-full rounded-2xl bg-red-500 font-black text-white transition hover:bg-red-500"
            >
              نعم، خروج
            </button>

            <button
              onClick={onClose}
              className="mt-3 h-12 w-full rounded-2xl border border-white/10 font-bold text-zinc-400 transition hover:bg-white/5"
            >
              إلغاء
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}