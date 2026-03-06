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
        <div className="w-full h-full rounded-3xl min-[1400px]:rounded-3xl border border-neutral-200 bg-white shadow-sm overflow-hidden p-4 sm:p-5">
          <div className="h-full flex flex-col">
            {isAuthenticated ? (
              <>
                <h2 className="text-lg font-semibold text-neutral-900">Profile</h2>
                <p className="mt-1 text-xs text-neutral-600">
                  Signed in as {profile?.user.email}
                </p>

                <div className="mt-4 rounded-xl border border-neutral-200 p-3">
                  <p className="text-xs text-neutral-600">Credits this week</p>
                  <p className="mt-1 text-sm font-semibold text-neutral-900">
                    {profile?.credits.remaining} / {profile?.credits.limit} remaining
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Week: {profile?.credits.weekKey}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onLogout}
                  disabled={isSubmitting}
                  className={`mt-4 h-10 rounded-4xl text-sm font-semibold transition-colors ${
                    isSubmitting
                      ? "bg-neutral-200 text-neutral-500 cursor-not-allowed"
                      : "bg-neutral-900 text-white hover:bg-neutral-800"
                  }`}
                >
                  {isSubmitting ? "Please wait..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <p className="mt-4 text-xs text-neutral-600">
                  Sign in or create a free account to use try-on credits.
                </p>

                <div className="mt-4 grid grid-cols-2 rounded-4xl border border-neutral-200 p-1">
                  <button
                    type="button"
                    onClick={() => onAuthModeChange("login")}
                    className={`h-9 rounded-4xl text-xs font-semibold transition-colors ${
                      authMode === "login"
                        ? "bg-neutral-900 text-white"
                        : "text-neutral-700 hover:bg-neutral-100"
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => onAuthModeChange("register")}
                    className={`h-9 rounded-4xl text-xs font-semibold transition-colors ${
                      authMode === "register"
                        ? "bg-neutral-900 text-white"
                        : "text-neutral-700 hover:bg-neutral-100"
                    }`}
                  >
                    Create account
                  </button>
                </div>

                <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3">
                  <label className="text-xs font-medium text-neutral-700">
                    Email
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => onEmailChange(event.target.value)}
                      className="mt-1 h-10 w-full rounded-4xl border border-neutral-300 px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      placeholder="you@example.com"
                      required
                    />
                  </label>

                  <label className="text-xs font-medium text-neutral-700">
                    Password
                    <input
                      type="password"
                      autoComplete={authMode === "register" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => onPasswordChange(event.target.value)}
                      className="mt-1 h-10 w-full rounded-4xl border border-neutral-300 px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      placeholder="At least 8 characters"
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`h-10 rounded-4xl text-sm font-semibold transition-colors ${
                      isSubmitting
                        ? "bg-neutral-200 text-neutral-500 cursor-not-allowed"
                        : "bg-neutral-900 text-white hover:bg-neutral-800"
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

            {authError && <p className="mt-3 text-xs text-red-600">{authError}</p>}
            {authSuccess && <p className="mt-3 text-xs text-green-700">{authSuccess}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

export type { MePayload, AuthMode };

