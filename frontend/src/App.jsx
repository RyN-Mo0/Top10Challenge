import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, X } from "lucide-react";

import Hero from "./components/Hero";
import Categories, { restoreCategoryIcons } from "./components/Categories";
import GameSetupModal from "./components/GameSetupModal";
import GameScreen from "./components/GameScreen";
import AuthModal from "./components/AuthModal";
import { supabase } from "./lib/supabase";
import Effects from "./fx/Effects";
import PageTransition from "./fx/PageTransition";

const PENDING_GAME_KEY = "top10challenge:pending-game-setup";

function App() {
  const [view, setView] = useState("home");
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showSetup, setShowSetup] = useState(false);
  const [gameSetup, setGameSetup] = useState(null);
  const [setupDefaults, setSetupDefaults] = useState({ team1: "", team2: "" });
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authRecoveryMode, setAuthRecoveryMode] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);

  const launchGame = useCallback((setup) => {
    try { window.sessionStorage.removeItem(PENDING_GAME_KEY); } catch { /* storage may be unavailable */ }
    setGameSetup(setup);
    setShowSetup(false);
    setShowAuth(false);
    setIsGameStarted(true);
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Could not restore auth session:", error);
      setAuthUser(data?.session?.user ?? null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setAuthRecoveryMode(true);
        setShowAuth(true);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // If OAuth leaves the site and returns with a valid session, resume the exact setup
  // that the player had already completed before pressing "Start challenge".
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(PENDING_GAME_KEY);
      if (!raw) return;
      const storedSetup = JSON.parse(raw);
      if (storedSetup?.team1 && storedSetup?.team2 && Array.isArray(storedSetup.categories) && storedSetup.categories.length === 3) {
        const pendingSetup = {
          ...storedSetup,
          categories: restoreCategoryIcons(storedSetup.categories),
        };
        // OAuth performs a full-page redirect. Rebuild the setup behind the
        // auth card so cancelling sign-in returns players to the same choices.
        setSelectedCategories(pendingSetup.categories);
        setSetupDefaults({ team1: pendingSetup.team1, team2: pendingSetup.team2 });
        setShowSetup(true);
        setView("categories");
        if (!authUser) {
          setShowAuth(true);
          return;
        }
        launchGame(pendingSetup);
      } else {
        window.sessionStorage.removeItem(PENDING_GAME_KEY);
      }
    } catch (error) {
      console.error("Could not restore pending game setup:", error);
      try { window.sessionStorage.removeItem(PENDING_GAME_KEY); } catch { /* ignore */ }
    }
  }, [authUser, launchGame]);

  const handleSignOut = async () => {
    if (!supabase || signOutLoading) return;
    setSignOutLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setAuthUser(null);
      setShowSignOutConfirm(false);
    } catch (error) {
      window.alert(error.message || "تعذر تسجيل الخروج.");
    } finally {
      setSignOutLoading(false);
    }
  };

  const handleCategoriesReady = (categories) => {
    setSelectedCategories(categories);
    setShowSetup(true);
  };

  const handleStartGame = ({ team1, team2 }) => {
    const setup = { team1, team2, categories: selectedCategories };
    setSetupDefaults({ team1, team2 });
    if (!authUser) {
      try {
        window.sessionStorage.setItem(PENDING_GAME_KEY, JSON.stringify(setup));
      } catch (error) {
        console.error("Could not save pending game setup:", error);
      }
      // Keep the team setup visible behind the auth card in case the player cancels.
      setShowAuth(true);
      return;
    }
    launchGame(setup);
  };

  const handleAuthClose = useCallback((reason) => {
    setShowAuth(false);
    if (reason === "cancel" || reason === "success" || reason === "recovered") {
      setAuthRecoveryMode(false);
    }
    if (reason === "cancel") {
      try { window.sessionStorage.removeItem(PENDING_GAME_KEY); } catch { /* ignore */ }
    }
  }, []);

  if (isGameStarted && gameSetup) {
    return (
      <>
        <Effects />
        <PageTransition key="game">
          <GameScreen
            gameSetup={gameSetup}
            onExit={() => {
              setIsGameStarted(false);
              setGameSetup(null);
              setSelectedCategories([]);
              setShowSetup(false);
              setView("home");
            }}
          />
        </PageTransition>
      </>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen overflow-x-clip bg-transparent text-zinc-50">
      <Effects />
      {view === "home" && (
        <PageTransition key="home">
          <Hero
            onStart={() => { window.scrollTo(0, 0); setView("categories"); }}
            onLogin={() => setShowAuth(true)}
            user={authUser}
            onSignOut={() => setShowSignOutConfirm(true)}
          />
        </PageTransition>
      )}

      {view === "categories" && (
        <PageTransition key="categories">
          <Categories
            onContinue={handleCategoriesReady}
            onBack={() => setView("home")}
          />
        </PageTransition>
      )}

      <AuthModal open={showAuth} recoveryMode={authRecoveryMode} onClose={handleAuthClose} />

      <AnimatePresence>
        {showSignOutConfirm && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 px-4 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => event.target === event.currentTarget && !signOutLoading && setShowSignOutConfirm(false)}
            role="presentation"
          >
            <motion.section
              dir="rtl"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="signout-title"
              className="relative w-full max-w-sm overflow-hidden rounded-[28px] border border-white/20 bg-[linear-gradient(145deg,rgba(255,255,255,.13),rgba(9,20,36,.88))] p-7 text-center text-white shadow-[0_28px_90px_rgba(0,0,0,.55)] backdrop-blur-2xl"
              initial={{ opacity: 0, y: 18, scale: .96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: .98 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                aria-label="إلغاء"
                disabled={signOutLoading}
                onClick={() => setShowSignOutConfirm(false)}
                className="absolute left-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
              >
                <X size={17} />
              </button>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-rose-300/25 bg-rose-400/10 text-rose-200 shadow-[0_0_30px_rgba(251,113,133,.12)]">
                <LogOut size={27} />
              </div>
              <h2 id="signout-title" className="mt-5 text-xl font-black text-[#f4ead6]">تأكيد تسجيل الخروج</h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={signOutLoading}
                  onClick={() => setShowSignOutConfirm(false)}
                  className="min-h-12 rounded-xl border border-white/15 bg-white/[.06] text-sm font-bold text-slate-200 transition hover:bg-white/[.11] disabled:opacity-45"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={signOutLoading}
                  onClick={handleSignOut}
                  className="min-h-12 rounded-xl border border-rose-200/25 bg-gradient-to-br from-rose-300 to-rose-500 text-sm font-black text-[#2a1018] shadow-lg shadow-rose-950/20 transition hover:brightness-105 disabled:opacity-55"
                >
                  {signOutLoading ? "جارٍ الخروج..." : "نعم، تسجيل الخروج"}
                </button>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSetup && (
          <GameSetupModal
            categories={selectedCategories}
            initialTeam1={setupDefaults.team1}
            initialTeam2={setupDefaults.team2}
            onClose={() => setShowSetup(false)}
            onStart={handleStartGame}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export default App;
