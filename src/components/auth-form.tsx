"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/utils";

type AuthMode = "login" | "signup";
type ErrorKey = keyof ReturnType<typeof getDictionary>["auth"]["errors"];

function mapAuthError(message: string): ErrorKey {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "invalidCredentials";
  if (lower.includes("email not confirmed")) return "emailNotConfirmed";
  if (
    lower.includes("already registered") ||
    lower.includes("already been registered") ||
    lower.includes("user already exists")
  ) {
    return "emailInUse";
  }
  if (lower.includes("password")) return "passwordShort";
  if (lower.includes("rate limit") || lower.includes("too many")) return "rateLimited";
  if (lower.includes("fetch") || lower.includes("network")) return "network";
  return "generic";
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

export function AuthForm({
  mode,
  locale,
  next = "/dashboard",
  initialError,
}: {
  mode: AuthMode;
  locale: Locale;
  next?: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const t = getDictionary(locale);
  const safeNext = safeNextPath(next, "/dashboard");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [awaitingEmail, setAwaitingEmail] = useState<string | null>(null);

  const signupHref = safeNext !== "/dashboard" ? `/signup?next=${encodeURIComponent(safeNext)}` : "/signup";
  const loginHref = safeNext !== "/dashboard" ? `/login?next=${encodeURIComponent(safeNext)}` : "/login";
  const isSignup = mode === "signup";

  function validate(): ErrorKey | null {
    if (isSignup && name.trim().length < 2) return "nameShort";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "invalidEmail";
    if (password.length < 8) return "passwordShort";
    return null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);

    const validationError = validate();
    if (validationError) {
      setError(t.auth.errors[validationError]);
      return;
    }

    setPending("email");
    try {
      const supabase = createClient();
      if (isSignup) {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: { full_name: name.trim() },
          },
        });
        if (signUpError) {
          setError(t.auth.errors[mapAuthError(signUpError.message)]);
          return;
        }
        if (data.session) {
          router.replace(safeNext);
          router.refresh();
          return;
        }
        setAwaitingEmail(email.trim());
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(t.auth.errors[mapAuthError(signInError.message)]);
        return;
      }
      router.replace(safeNext);
      router.refresh();
    } catch {
      setError(t.auth.errors.network);
    } finally {
      setPending(null);
    }
  }

  async function handleGoogle() {
    if (pending) return;
    setError(null);
    setPending("google");
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, queryParams: { prompt: "select_account" } },
      });
      if (oauthError) {
        setError(t.auth.errors.oauthFailed);
        setPending(null);
      }
    } catch {
      setError(t.auth.errors.oauthFailed);
      setPending(null);
    }
  }

  if (awaitingEmail) {
    return (
      <div className="text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-leaf-100 text-leaf-700">
          <MailCheck className="size-8" aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight">{t.auth.checkEmailTitle}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink/65">
          {formatMessage(t.auth.checkEmailBody, { email: awaitingEmail ?? "" })}
        </p>
        <Link href={loginHref} className="btn btn-primary mt-6 w-full">
          {t.auth.checkEmailBack}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-relaxed text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isSignup && (
        <div>
          <label htmlFor="auth-name" className="field-label">
            {t.auth.name}
          </label>
          <input
            id="auth-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t.auth.namePlaceholder}
            className="field-input"
          />
        </div>
      )}

      <div>
        <label htmlFor="auth-email" className="field-label">
          {t.auth.email}
        </label>
        <input
          id="auth-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t.auth.emailPlaceholder}
          className="field-input"
          dir="ltr"
        />
      </div>

      <div>
        <label htmlFor="auth-password" className="field-label">
          {t.auth.password}
        </label>
        <div className="relative">
          <input
            id="auth-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="field-input pr-14"
            dir="ltr"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
            className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-ink/50 transition hover:bg-cream-100 hover:text-ink"
          >
            {showPassword ? (
              <EyeOff className="size-5" aria-hidden="true" />
            ) : (
              <Eye className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
        {isSignup && <p className="field-hint">{t.auth.passwordHint}</p>}
      </div>

      <button type="submit" disabled={pending !== null} className="btn btn-primary min-h-13 w-full">
        {pending === "email" && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
        {isSignup
          ? pending === "email"
            ? t.auth.signingUp
            : t.auth.signupButton
          : pending === "email"
            ? t.auth.loggingIn
            : t.auth.loginButton}
      </button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-ink/10" />
        <span className="text-xs font-bold uppercase tracking-wider text-ink/40">{t.auth.or}</span>
        <span className="h-px flex-1 bg-ink/10" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={pending !== null}
        className="btn btn-outline w-full"
      >
        {pending === "google" ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : (
          <GoogleIcon />
        )}
        {pending === "google" ? t.auth.googleRedirecting : t.auth.google}
      </button>

      <p className="pt-1 text-center text-sm text-ink/60">
        {isSignup ? t.auth.haveAccount : t.auth.noAccount}{" "}
        <Link
          href={isSignup ? loginHref : signupHref}
          className="font-extrabold text-clay-600 underline-offset-4 hover:underline"
        >
          {isSignup ? t.auth.loginLink : t.auth.signupLink}
        </Link>
      </p>
    </form>
  );
}
