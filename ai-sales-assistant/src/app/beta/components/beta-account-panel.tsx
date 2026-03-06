"use client";

import type { FormEventHandler } from "react";

type AuthMode = "login" | "register";

type MePayload = {
  user: {
    id: string;
    email: string;
    status: string;
  };
  credits: {
    weekKey: string;
    limit: number;
    used: number;
    remaining: number;
  };
};

type BetaAccountPanelProps = {
  isAuthenticated: boolean;
  profile: MePayload | null;
  authMode: AuthMode;
  onAuthModeChange: (mode: AuthMode) => void;
  email: string;
  onEmailChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  isSubmitting: boolean;
  authError: string | null;
  authSuccess: string | null;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onLogout: () => void;
};

export function BetaAccountPanel({
  isAuthenticated,
  profile,
  authMode,
  onAuthModeChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  isSubmitting,
  authError,
  authSuccess,
  onSubmit,
  onLogout,
}: BetaAccountPanelProps) {
  return (
    <section className="w-full chat-shell min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div className="w-full h-full rounded-3xl min-[1400px]:rounded-3xl border border-[var(--beta-border)] bg-[var(--beta-surface)] shadow-sm overflow-hidden p-4 sm:p-5">
          <div className="h-full flex flex-col">
            {isAuthenticated ? (
              <>
                <h2 className="text-lg font-semibold text-[var(--beta-text-primary)]">Profile</h2>
                <p className="mt-1 text-xs text-[var(--beta-text-secondary)]">
                  Signed in as {profile?.user.email}
                </p>

                <div className="mt-4 rounded-xl border border-[var(--beta-border)] bg-[var(--beta-surface-subtle)] p-3">
                  <p className="text-xs text-[var(--beta-text-secondary)]">Credits this week</p>
                  <p className="mt-1 text-sm font-semibold text-[var(--beta-text-primary)]">
                    {profile?.credits.remaining} / {profile?.credits.limit} remaining
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--beta-text-muted)]">
                    Week: {profile?.credits.weekKey}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  disabled={isSubmitting}
                  className={`mt-4 h-10 rounded-4xl text-sm font-semibold transition-colors ${
                    isSubmitting
                      ? "bg-[var(--beta-border)] text-[var(--beta-text-muted)] cursor-not-allowed"
                      : "bg-[var(--beta-accent-strong)] text-white hover:bg-[var(--beta-accent)]"
                  }`}
                >
                  {isSubmitting ? "Please wait..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <p className="mt-4 text-xs text-[var(--beta-text-secondary)]">
                  Sign in or create a free account to use try-on credits.
                </p>

                <div className="mt-4 grid grid-cols-2 rounded-4xl border border-[var(--beta-border)] p-1">
                  <button
                    type="button"
                    onClick={() => onAuthModeChange("login")}
                    className={`h-9 rounded-4xl text-xs font-semibold transition-colors ${
                      authMode === "login"
                        ? "bg-[var(--beta-accent-strong)] text-white"
                        : "text-[var(--beta-text-secondary)] hover:bg-[var(--beta-surface-subtle)]"
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuthModeChange("register")}
                    className={`h-9 rounded-4xl text-xs font-semibold transition-colors ${
                      authMode === "register"
                        ? "bg-[var(--beta-accent-strong)] text-white"
                        : "text-[var(--beta-text-secondary)] hover:bg-[var(--beta-surface-subtle)]"
                    }`}
                  >
                    Create account
                  </button>
                </div>

                <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
                  <label className="text-xs font-medium text-[var(--beta-text-secondary)]">
                    Email
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => onEmailChange(event.target.value)}
                      className="mt-1 h-10 w-full rounded-4xl border border-[var(--beta-border-strong)] bg-[var(--beta-surface)] px-3 text-sm text-[var(--beta-text-primary)] focus:border-[var(--beta-accent-strong)] focus:outline-none"
                      placeholder="you@example.com"
                      required
                    />
                  </label>

                  <label className="text-xs font-medium text-[var(--beta-text-secondary)]">
                    Password
                    <input
                      type="password"
                      autoComplete={authMode === "register" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => onPasswordChange(event.target.value)}
                      className="mt-1 h-10 w-full rounded-4xl border border-[var(--beta-border-strong)] bg-[var(--beta-surface)] px-3 text-sm text-[var(--beta-text-primary)] focus:border-[var(--beta-accent-strong)] focus:outline-none"
                      placeholder="At least 8 characters"
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`h-10 rounded-4xl text-sm font-semibold transition-colors ${
                      isSubmitting
                        ? "bg-[var(--beta-border)] text-[var(--beta-text-muted)] cursor-not-allowed"
                        : "bg-[var(--beta-accent-strong)] text-white hover:bg-[var(--beta-accent)]"
                    }`}
                  >
                    {isSubmitting
                      ? "Please wait..."
                      : authMode === "register"
                      ? "Create account"
                      : "Sign in"}
                  </button>
                </form>
              </>
            )}

            {authError && <p className="mt-3 text-xs text-[var(--beta-error)]">{authError}</p>}
            {authSuccess && <p className="mt-3 text-xs text-[var(--beta-success)]">{authSuccess}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

export type { MePayload, AuthMode };

