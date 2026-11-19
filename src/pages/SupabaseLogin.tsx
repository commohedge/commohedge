import React, { useState, useEffect, useId } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "../hooks/use-toast";
import { useSupabaseAuth } from "../hooks/useSupabaseAuth";
import { BRAND } from "@/constants/branding";
import { BrandLogo } from "@/components/BrandLogo";
import "@/styles/landing-terminal.css";
import { Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";

const fieldClass =
  "w-full rounded-sm border border-[#424a35]/40 bg-[#070e1d] px-3 py-2.5 text-sm text-white placeholder:text-[#8c947b]/70 transition-colors focus:border-[#aef833]/45 focus:outline-none focus:ring-2 focus:ring-[#aef833]/20";

const SupabaseLogin: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { isAuthenticated, user, isLoading, signIn, signUp, signInWithGoogle, resetPassword } = useSupabaseAuth();
  const headingId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const role = "Risk Manager";

  useEffect(() => {
    const mode = searchParams.get("mode");
    if (mode === "signup") setIsSignUp(true);
    else if (mode === "login") setIsSignUp(false);
  }, [searchParams]);

  useEffect(() => {
    if (isAuthenticated && user) navigate("/dashboard");
  }, [isAuthenticated, user, navigate]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (isSignUp && !name.trim()) {
      setError("Please enter your full name");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setSubmitting(true);
    try {
      let result;
      if (isSignUp) {
        result = await signUp(email, password, { name, role });
        if (result.success) {
          toast({
            title: "Sign up successful",
            description: result.message || "Check your email to confirm your account",
          });
          if (result.user?.email_confirmed_at) {
            setTimeout(() => navigate("/dashboard"), 2000);
          }
        }
      } else {
        result = await signIn(email, password);
        if (result.success) navigate("/dashboard");
      }

      if (!result.success) setError(result.error || "Something went wrong");
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError("");
    try {
      const result = await signInWithGoogle();
      if (!result.success) setError(result.error || "Google sign-in error");
    } catch {
      setError("Google sign-in error");
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError("Please enter your email first");
      return;
    }
    try {
      const result = await resetPassword(email);
      if (result.success) {
        toast({
          title: "Email sent",
          description: "Check your inbox to reset your password",
        });
      } else {
        setError(result.error || "Failed to send email");
      }
    } catch {
      setError("Password reset error");
    }
  };

  if (isLoading) {
    return (
      <div className="landing-terminal-root dark flex min-h-screen items-center justify-center bg-[#0c1322] text-[#dce2f7]">
        <div className="flex items-center gap-2 font-headline text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#aef833]" aria-hidden />
          <span>Checking session…</span>
        </div>
      </div>
    );
  }

  const busy = isLoading || submitting;

  return (
    <div className="landing-terminal-root dark relative min-h-screen overflow-hidden bg-[#0c1322] text-[#dce2f7]">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="landing-grid absolute inset-0 opacity-40" />
        <div className="landing-spotlight absolute inset-0 opacity-50" />
      </div>

      <div className="relative mx-auto flex w-full max-w-[420px] flex-col px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mb-8 inline-flex w-fit items-center gap-2 font-headline text-[11px] font-bold uppercase tracking-[0.18em] text-[#8c947b] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to home
        </button>

        <header className="mb-8">
          <div className="mb-5 flex items-center gap-3">
            <BrandLogo
              decorative
              className="h-11 w-11 rounded-full"
            />
            <div className="min-w-0">
              <p className="truncate font-headline text-sm font-bold uppercase tracking-widest text-white">
                {BRAND.name}
              </p>
              <p className="truncate text-[11px] text-[#8c947b]">{BRAND.tagline}</p>
            </div>
          </div>
          <h1 id={headingId} className="font-headline text-2xl font-bold uppercase tracking-tight text-white sm:text-3xl">
            {isSignUp ? "Create account" : "Client login"}
          </h1>
          <p className="mt-2 text-sm text-[#c1caaf]">
            {isSignUp
              ? "Request terminal credentials for your desk."
              : "Sign in to the hedging terminal."}
          </p>
        </header>

        <div className="landing-hairline rounded-sm border border-[#424a35]/25 bg-[#0c1322]/80 p-5 sm:p-6">
          {error ? (
            <div
              role="alert"
              className="mb-5 border border-red-500/30 bg-red-950/30 px-3 py-2.5 text-sm text-red-100"
            >
              {error}
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-sm border border-[#424a35]/40 bg-[#141b2b] px-4 py-2.5 font-headline text-xs font-bold uppercase tracking-widest text-white transition-colors hover:border-[#424a35]/60 hover:bg-[#1b2333] disabled:opacity-60"
          >
            <GoogleMark />
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3" aria-hidden>
            <div className="h-px flex-1 bg-[#424a35]/35" />
            <span className="font-headline text-[10px] uppercase tracking-[0.2em] text-[#8c947b]">or</span>
            <div className="h-px flex-1 bg-[#424a35]/35" />
          </div>

          <form
            onSubmit={handleEmailAuth}
            className="space-y-4"
            aria-labelledby={headingId}
            autoComplete="on"
          >
            {isSignUp ? (
              <div className="space-y-1.5">
                <label htmlFor="full-name" className="font-headline text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c947b]">
                  Full name
                </label>
                <input
                  id="full-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldClass}
                  placeholder="Jane Doe"
                  required={isSignUp}
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="email" className="font-headline text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c947b]">
                Work email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={fieldClass}
                placeholder="name@company.com"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="password" className="font-headline text-[10px] font-bold uppercase tracking-[0.18em] text-[#8c947b]">
                  Password
                </label>
                {!isSignUp ? (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="font-headline text-[10px] font-bold uppercase tracking-widest text-[#aef833] hover:text-white"
                  >
                    Forgot password?
                  </button>
                ) : null}
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${fieldClass} pr-11`}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-0 top-0 inline-flex h-full items-center px-3 text-[#8c947b] hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="landing-btn-industrial landing-industrial-gradient mt-2 flex w-full items-center justify-center px-4 py-3 font-headline text-xs font-bold uppercase tracking-[0.18em] text-[#213600] transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              {isSignUp ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#8c947b]">
            {isSignUp ? "Already have an account?" : "Need access?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setError("");
                navigate(isSignUp ? "/login" : "/login?mode=signup", { replace: true });
              }}
              className="font-headline text-[11px] font-bold uppercase tracking-widest text-[#aef833] hover:text-white"
            >
              {isSignUp ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-[#8c947b]">
          By continuing you agree to our{" "}
          <Link to="/terms" className="text-[#c1caaf] underline-offset-2 hover:text-[#aef833] hover:underline">
            Terms
          </Link>
          ,{" "}
          <Link to="/privacy" className="text-[#c1caaf] underline-offset-2 hover:text-[#aef833] hover:underline">
            Privacy
          </Link>
          {" "}and{" "}
          <Link to="/disclosure" className="text-[#c1caaf] underline-offset-2 hover:text-[#aef833] hover:underline">
            Disclosure
          </Link>
          .
        </p>

        <p className="mt-8 text-center font-headline text-[10px] uppercase tracking-widest text-[#424a35]">
          {BRAND.copyrightLine}
        </p>
      </div>
    </div>
  );
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path
        fill="currentColor"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        opacity=".9"
      />
      <path
        fill="currentColor"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        opacity=".7"
      />
      <path
        fill="currentColor"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        opacity=".55"
      />
      <path
        fill="currentColor"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        opacity=".4"
      />
    </svg>
  );
}

export default SupabaseLogin;
