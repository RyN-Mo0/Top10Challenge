import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import BrandLogo from "./BrandLogo";
import "./AuthModal.css";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const MIN_PASSWORD_LENGTH = 8;

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 48 48" fill="none">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z" />
      <path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4.1 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2A20 20 0 0 0 24 44Z" />
      <path fill="#4CAF50" d="M12.8 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18l6.9-5.2Z" />
      <path fill="#1976D2" d="M24 12.1c3 0 5.6 1 7.7 3.1l5.8-5.8C34 6.1 29.5 4 24 4A20 20 0 0 0 5.9 15l6.9 5.2c1.6-4.7 6-8.1 11.2-8.1Z" />
    </svg>
  );
}

function GooeyCodeField({ value, onChange, disabled }) {
  const digits = value.split("");
  const activeIndex = Math.min(digits.length, OTP_LENGTH - 1);
  const filterId = `top10-auth-goo-${useId().replace(/:/g, "")}`;

  return (
    <div className="auth-code-track" dir="ltr">
      <svg aria-hidden="true" className="auth-filter-defs">
        <filter id={filterId} x="-10%" y="-45%" width="120%" height="190%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="soft" />
          <feColorMatrix in="soft" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10" result="shape" />
          <feMorphology in="shape" operator="erode" radius="1.5" result="inside" />
          <feComposite in="shape" in2="inside" operator="out" result="edge" />
          <feFlood floodColor="rgba(219,234,254,0.52)" result="rim-color" />
          <feComposite in="rim-color" in2="edge" operator="in" result="rim" />
          <feFlood floodColor="rgba(255,255,255,0.11)" result="well-color" />
          <feComposite in="well-color" in2="inside" operator="in" result="well" />
          <feMerge><feMergeNode in="well" /><feMergeNode in="rim" /></feMerge>
        </filter>
      </svg>

      <div className="auth-goo-layer" aria-hidden="true" style={{ filter: `url(#${filterId})` }}>
        {Array.from({ length: OTP_LENGTH }, (_, index) => (
          <motion.span
            className="auth-goo-box"
            key={index}
            initial={{ scaleX: 0.72, opacity: 0.45, y: 3 }}
            animate={{ scaleX: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 28, delay: index * 0.035 }}
          />
        ))}
      </div>

      <div className="auth-dots-layer" aria-hidden="true">
        {Array.from({ length: OTP_LENGTH }, (_, index) => {
          const digit = digits[index] || "";
          const active = index === activeIndex && !disabled;
          return (
            <div key={index} className={`auth-code-cell ${active ? "is-active" : ""} ${digit ? "has-digit" : ""}`}>
              {digit ? (
                <motion.span
                  key={`${index}-${digit}`}
                  initial={{ opacity: 0, y: 12, scale: 0.65, filter: "blur(5px)" }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  transition={{ type: "spring", stiffness: 520, damping: 25 }}
                >
                  {digit}
                </motion.span>
              ) : active ? <span className="auth-caret" /> : <span className="auth-dot" />}
            </div>
          );
        })}
      </div>
      <motion.span className="auth-code-sweep" aria-hidden="true" initial={{ x: "-110%", opacity: 0 }} animate={{ x: "260%", opacity: [0, 0.8, 0] }} transition={{ duration: 1.05, ease: "easeInOut", repeat: 0 }} />
      <input
        id="auth-code"
        className="auth-code-input"
        aria-label="رمز التحقق المكوّن من ستة أرقام"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={OTP_LENGTH}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
      />
    </div>
  );
}

export default function AuthModal({ open, onClose, recoveryMode = false }) {
  // New visitors see account creation first. Existing users can switch to login.
  const [mode, setMode] = useState("signup");
  const [step, setStep] = useState("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [successText, setSuccessText] = useState("");
  const reduceMotion = useReducedMotion();
  const successTimer = useRef(null);
  const clearFeedback = () => { setError(""); setMessage(""); };

  const showSuccess = (text, reason = "success") => {
    setSuccessText(text);
    setStep("success");
    clearFeedback();
    window.clearTimeout(successTimer.current);
    successTimer.current = window.setTimeout(() => onClose?.(reason), reduceMotion ? 650 : 1250);
  };

  useEffect(() => () => window.clearTimeout(successTimer.current), []);

  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const timer = window.setTimeout(() => setResendCountdown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCountdown]);

  useEffect(() => {
    if (!open) {
      setGoogleLoading(false);
      return undefined;
    }

    setMode(recoveryMode ? "recovery" : "signup");
    setStep(recoveryMode ? "recovery-password" : "credentials");
    setPassword("");
    setCode("");
    setResendCountdown(0);
    setError("");
    setMessage("");
    setSuccessText("");

    // OAuth can return to the page after cancellation. Never leave its button loading.
    const resetGoogleLoading = () => setGoogleLoading(false);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") resetGoogleLoading();
    };
    window.addEventListener("pageshow", resetGoogleLoading);
    window.addEventListener("focus", resetGoogleLoading);
    window.addEventListener("popstate", resetGoogleLoading);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("pageshow", resetGoogleLoading);
      window.removeEventListener("focus", resetGoogleLoading);
      window.removeEventListener("popstate", resetGoogleLoading);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [open, recoveryMode]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && step !== "success") closeAsCancelled();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleGoogleSignIn = async () => {
    if (!supabase || loading || googleLoading) return;
    setGoogleLoading(true);
    clearFeedback();
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (authError) throw authError;
    } catch (authError) {
      setError(authError.message || "تعذر تسجيل الدخول باستخدام Google.");
      setGoogleLoading(false);
    }
  };

  const handleCredentialsSubmit = async (event) => {
    event.preventDefault();
    if (!supabase || loading || googleLoading) return;

    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !password) {
      setError("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }
    if (mode === "signup" && password.length < MIN_PASSWORD_LENGTH) {
      setError(`يجب أن تتكون كلمة المرور من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`);
      return;
    }

    setLoading(true);
    clearFeedback();
    try {
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: targetEmail, password });
        if (signInError) throw signInError;
        showSuccess("تم تسجيل الدخول بنجاح.", "success");
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: targetEmail,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;

        // Supabase intentionally avoids exposing whether an email exists.
        // When email confirmations are enabled, a duplicate signup can return
        // successfully with an empty identities array instead of an error.
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          throw new Error("User already registered");
        }

        if (data.session) {
          showSuccess("تم إنشاء حسابك بنجاح.", "success");
        } else {
          setEmail(targetEmail);
          setCode("");
          setResendCountdown(RESEND_SECONDS);
          setStep("signup-code");
          setMessage(`أرسلنا رمز تأكيد الحساب إلى ${targetEmail}`);
        }
      }
    } catch (authError) {
      const friendlyMessages = {
        "Invalid login credentials": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
        "Email not confirmed": "لم يتم تأكيد بريدك بعد. افتح رسالة التأكيد وأدخل الرمز المرسل إليك.",
        "User already registered": "هذا البريد مسجل بالفعل. اختر تسجيل الدخول بدل إنشاء حساب.",
        "Password should be at least 8 characters": "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.",
        "Email rate limit exceeded": "تجاوزت حد إرسال رسائل البريد. انتظر قليلًا قبل طلب رسالة جديدة.",
      };
      setError(friendlyMessages[authError.message] || authError.message || "تعذر إكمال العملية. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (event) => {
    event.preventDefault();
    if (!supabase || loading) return;
    if (code.length !== OTP_LENGTH) {
      setError(`أدخل رمز التحقق المكوّن من ${OTP_LENGTH} أرقام.`);
      return;
    }

    setLoading(true);
    clearFeedback();
    try {
      const type = step === "signup-code" ? "signup" : "recovery";
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code,
        type,
      });
      if (verifyError) throw verifyError;

      setCode("");
      setResendCountdown(0);
      if (type === "signup") {
        showSuccess("تم التحقق من بريدك وإنشاء حسابك بنجاح.", "success");
      } else {
        setStep("recovery-password");
        setMessage("تم التحقق من بريدك. اختر كلمة مرور جديدة.");
      }
    } catch (verifyError) {
      setError(verifyError.message || "رمز التحقق غير صحيح أو انتهت صلاحيته.");
      setCode("");
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    if (!supabase || loading || !email.trim() || resendCountdown > 0) return;
    setLoading(true);
    clearFeedback();
    try {
      let resendError;
      if (step === "signup-code") {
        const result = await supabase.auth.resend({ type: "signup", email: email.trim().toLowerCase() });
        resendError = result.error;
      } else {
        const result = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: window.location.origin,
        });
        resendError = result.error;
      }
      if (resendError) throw resendError;
      setCode("");
      setResendCountdown(RESEND_SECONDS);
      setMessage("أرسلنا رمز تحقق جديدًا إلى بريدك الإلكتروني.");
    } catch (resendError) {
      setError(resendError.message || "تعذرت إعادة إرسال الرمز.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const targetEmail = email.trim().toLowerCase();
    if (!supabase) return;
    if (!targetEmail) {
      setError("أدخل بريدك الإلكتروني أولًا حتى نرسل رمز استعادة كلمة المرور.");
      return;
    }
    setLoading(true);
    clearFeedback();
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: window.location.origin,
      });
      if (resetError) throw resetError;
      setMode("recovery");
      setCode("");
      setResendCountdown(RESEND_SECONDS);
      setStep("recovery-code");
      setMessage(`أرسلنا رمز استعادة كلمة المرور إلى ${targetEmail}`);
    } catch (resetError) {
      setError(resetError.message || "تعذر إرسال رمز استعادة كلمة المرور.");
    } finally {
      setLoading(false);
    }
  };

  const handleNewPassword = async (event) => {
    event.preventDefault();
    if (!supabase || loading) return;
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`يجب أن تتكون كلمة المرور من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`);
      return;
    }

    setLoading(true);
    clearFeedback();
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      showSuccess("تم تحديث كلمة المرور بنجاح.", "recovered");
    } catch (updateError) {
      setError(updateError.message || "تعذر تحديث كلمة المرور.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStep("credentials");
    setPassword("");
    setCode("");
    setResendCountdown(0);
    clearFeedback();
  };

  const backToCredentials = () => {
    setMode("login");
    setStep("credentials");
    setPassword("");
    setCode("");
    setResendCountdown(0);
    clearFeedback();
  };

  function closeAsCancelled() {
    setGoogleLoading(false);
    setLoading(false);
    window.clearTimeout(successTimer.current);
    onClose?.("cancel");
  }

  const isCodeStep = step === "signup-code" || step === "recovery-code";
  const isRecoveryPassword = step === "recovery-password";
  const title = step === "success"
    ? "اكتملت العملية"
    : step === "signup-code"
      ? "تأكيد البريد الإلكتروني"
      : step === "recovery-code"
        ? "استعادة كلمة المرور"
        : isRecoveryPassword
          ? "كلمة مرور جديدة"
          : mode === "login" ? "مرحبًا بعودتك" : "إنشاء حساب جديد";
  const description = step === "signup-code" || step === "recovery-code"
    ? `أدخل رمز التحقق المكوّن من ${OTP_LENGTH} أرقام الذي أرسلناه إلى ${email}.`
    : isRecoveryPassword
      ? "تم التحقق من بريدك. اختر كلمة مرور جديدة لحسابك."
      : mode === "login"
        ? "سجّل دخولك وتابع تحدياتك مع أصدقائك."
        : "أنشئ حسابك وابدأ المنافسة في تحدي توب 10.";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="auth-overlay"
          dir="rtl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.25 }}
          // Do not close on backdrop clicks. This prevents accidental dismissal
          // when a player clicks the dimmed area around the glass card.
          role="presentation"
        >
          <motion.div className="auth-orb auth-orb-blue" aria-hidden="true" animate={reduceMotion ? undefined : { x: [0, 18, -10, 0], y: [0, -16, 10, 0], scale: [1, 1.08, 0.96, 1] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />
          <motion.div className="auth-orb auth-orb-green" aria-hidden="true" animate={reduceMotion ? undefined : { x: [0, -16, 12, 0], y: [0, 12, -14, 0], scale: [1, 0.94, 1.06, 1] }} transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }} />

          <motion.section
            className="auth-card auth-glass"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.965, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.985, filter: "blur(5px)" }}
            transition={{ type: "spring", stiffness: 260, damping: 25 }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="auth-close" onClick={closeAsCancelled} aria-label="إغلاق" disabled={step === "success"}>
              <X size={17} />
            </button>

            <BrandLogo size={76} showText={false} className="auth-brand" />
            <p className="auth-eyebrow">TOP 10 CHALLENGE</p>
            <h2 id="auth-title" className="auth-title">{title}</h2>
            {step !== "success" && <p className="auth-description">{description}</p>}

            {!isSupabaseConfigured ? (
              <div className="auth-notice">تسجيل الدخول يحتاج إعداد رابط مشروع Supabase والمفتاح العام Publishable Key في متغيرات الواجهة.</div>
            ) : (
              <AnimatePresence mode="wait" initial={false}>
                {step === "success" ? (
                  <motion.div key="success" className="auth-success-view" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                    <motion.div className="auth-success-ring" initial={{ scale: 0.55, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 330, damping: 18 }}>
                      <svg viewBox="0 0 64 64" aria-hidden="true">
                        <motion.path d="M17 33.5 27 43l21-23" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduceMotion ? 0 : 0.48, delay: 0.12 }} />
                      </svg>
                    </motion.div>
                    <motion.p className="auth-success-title" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>{successText}</motion.p>
                    <p className="auth-success-note">أنت جاهز للمتابعة</p>
                  </motion.div>
                ) : isCodeStep ? (
                  <motion.form key={step} onSubmit={verifyCode} className="auth-form" initial={{ opacity: 0, y: 9, filter: "blur(3px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -6 }}>
                    <div className="auth-code-heading">
                      <label className="auth-label" htmlFor="auth-code">{step === "signup-code" ? "رمز تأكيد الحساب" : "رمز استعادة كلمة المرور"}</label>
                      <button type="button" className="auth-text-link" onClick={resendCode} disabled={loading || resendCountdown > 0}>
                        {resendCountdown > 0 ? `إعادة الإرسال بعد ${resendCountdown} ث` : "إعادة إرسال الرمز"}
                      </button>
                    </div>
                    <GooeyCodeField value={code} onChange={(next) => { setCode(next); clearFeedback(); }} disabled={loading} />
                    <p className="auth-hint">{step === "signup-code" ? "هذا الرمز يؤكد ملكيتك للبريد ويفعّل حسابك." : "أدخل الرمز لإثبات ملكية البريد قبل تغيير كلمة المرور."}</p>
                    <Feedback error={error} message={message} />
                    <button className="auth-submit" type="submit" disabled={loading || code.length !== OTP_LENGTH}>
                      {loading ? <Spinner /> : <>{step === "signup-code" ? "تأكيد البريد وإنشاء الحساب" : "التحقق من الرمز"} <ArrowLeft size={17} /></>}
                    </button>
                    <button type="button" className="auth-back-link" onClick={backToCredentials} disabled={loading}>العودة إلى تسجيل الدخول</button>
                  </motion.form>
                ) : isRecoveryPassword ? (
                  <motion.form key="recovery-password" onSubmit={handleNewPassword} className="auth-form" initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                    <div className="auth-verified-pill"><Check size={14} /> تم التحقق من البريد الإلكتروني</div>
                    <label className="auth-label auth-label-spaced" htmlFor="auth-password">كلمة المرور الجديدة</label>
                    <PasswordInput value={password} onChange={(value) => { setPassword(value); clearFeedback(); }} showPassword={showPassword} setShowPassword={setShowPassword} autoComplete="new-password" placeholder="8 أحرف على الأقل" />
                    <p className="auth-hint">يجب أن تتكون كلمة المرور من 8 أحرف على الأقل. لا تحتاج إلى تأكيدها مرة ثانية.</p>
                    <Feedback error={error} message={message} />
                    <button className="auth-submit" type="submit" disabled={loading || password.length < MIN_PASSWORD_LENGTH}>
                      {loading ? <Spinner /> : <>حفظ كلمة المرور الجديدة <ArrowLeft size={17} /></>}
                    </button>
                  </motion.form>
                ) : (
                  <motion.form key="credentials" onSubmit={handleCredentialsSubmit} className="auth-form" initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                    <label className="auth-label" htmlFor="auth-email">البريد الإلكتروني</label>
                    <div className="auth-input-wrap">
                      <Mail className="auth-input-icon" size={18} />
                      <input
                        id="auth-email"
                        className="auth-input"
                        type="email"
                        value={email}
                        onChange={(event) => { setEmail(event.target.value); clearFeedback(); }}
                        placeholder="you@example.com"
                        dir="ltr"
                        autoComplete="email"
                        required
                      />
                    </div>

                    <label className="auth-label auth-label-spaced" htmlFor="auth-password">كلمة المرور</label>
                    <PasswordInput
                      value={password}
                      onChange={(value) => { setPassword(value); clearFeedback(); }}
                      showPassword={showPassword}
                      setShowPassword={setShowPassword}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      placeholder={mode === "signup" ? "8 أحرف على الأقل" : "أدخل كلمة المرور"}
                      minLength={mode === "signup" ? MIN_PASSWORD_LENGTH : undefined}
                    />

                    {mode === "login" && (
                      <div className="auth-forgot-row">
                        <button type="button" className="auth-text-link" onClick={handleForgotPassword} disabled={loading || googleLoading}>
                          نسيت كلمة المرور؟
                        </button>
                      </div>
                    )}

                    {mode === "signup" && <p className="auth-hint">سنرسل رمزًا إلى بريدك لتأكيد الحساب. كلمة المرور يجب أن تكون 8 أحرف على الأقل.</p>}
                    <Feedback error={error} message={message} />
                    <button className="auth-submit" type="submit" disabled={loading || googleLoading || !email.trim() || !password || (mode === "signup" && password.length < MIN_PASSWORD_LENGTH)}>
                      {loading ? <Spinner /> : <>{mode === "login" ? "تسجيل الدخول" : "إنشاء الحساب وإرسال رمز التأكيد"} <ArrowLeft size={17} /></>}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
            )}

            {isSupabaseConfigured && step === "credentials" && (
              <>
                <div className="auth-or"><span /> أو <span /></div>
                <button type="button" onClick={handleGoogleSignIn} disabled={loading || googleLoading} className="auth-google">
                  {googleLoading ? <Spinner /> : <GoogleMark />}
                  {googleLoading ? "جارٍ فتح Google..." : "المتابعة باستخدام Google"}
                </button>
                <div className="auth-method-footer">
                  {mode === "signup" ? "لديك حساب بالفعل؟" : "ليس لديك حساب؟"}{" "}
                  <button type="button" className="auth-text-link" onClick={() => switchMode(mode === "signup" ? "login" : "signup")}>
                    {mode === "signup" ? "تسجيل الدخول" : "إنشاء حساب جديد"}
                  </button>
                </div>
              </>
            )}

            {step !== "success" && <div className="auth-security"><ShieldCheck size={14} /> بياناتك محمية عبر Supabase Authentication</div>}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PasswordInput({ value, onChange, showPassword, setShowPassword, autoComplete, placeholder, minLength }) {
  return (
    <div className="auth-input-wrap">
      <KeyRound className="auth-input-icon" size={18} />
      <input
        id="auth-password"
        className="auth-input auth-password-input"
        type={showPassword ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        dir="ltr"
        autoComplete={autoComplete}
        minLength={minLength}
        required
      />
      <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>
        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

function Feedback({ error, message }) {
  return (
    <AnimatePresence mode="wait">
      {error ? (
        <motion.p key="error" className="auth-feedback auth-feedback-error" role="alert" initial={{ opacity: 0, y: -5, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }}>
          {error}
        </motion.p>
      ) : message ? (
        <motion.p key="message" className="auth-feedback auth-feedback-message" role="status" initial={{ opacity: 0, y: -5, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }}>
          {message}
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}

function Spinner() {
  return <span className="auth-spinner" aria-label="جارٍ التحميل" />;
}
