"use client";

import { MobileNav } from "@/app/components/mobile-nav";
import { TryOnGeneratorCard } from "@/app/components/try-on-generator-card";
import { FormEvent, useCallback, useEffect, useState } from "react";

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

export default function BetaPage() {
  const [activePanel, setActivePanel] = useState<"shop" | "chat" | "login">("chat");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [profile, setProfile] = useState<MePayload | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/me");
      if (!res.ok) {
        setProfile(null);
        return null;
      }

      const payload = (await res.json()) as MePayload;
      setProfile(payload);
      return payload;
    } catch {
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!profile && activePanel === "shop") {
      setActivePanel("chat");
    }
  }, [profile, activePanel]);

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const emailTrimmed = email.trim();
    if (!emailTrimmed || !password) {
      setAuthError("Email and password are required.");
      setAuthSuccess(null);
      return;
    }

    setIsSubmitting(true);
    setAuthError(null);
    setAuthSuccess(null);

    try {
      const endpoint =
        authMode === "register" ? "/api/auth/register" : "/api/auth/login";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailTrimmed,
          password,
        }),
      });

      let payload: any = {};
      try {
        payload = await res.json();
      } catch {
        payload = {};
      }

      if (!res.ok) {
        setAuthError(
          typeof payload?.error === "string" && payload.error
            ? payload.error
            : "Authentication failed."
        );
        return;
      }

      setPassword("");
      await loadProfile();
      setAuthSuccess(
        authMode === "register"
          ? "Account created and signed in."
          : "Signed in successfully."
      );
    } catch (error) {
      console.error("Auth request failed:", error);
      setAuthError("Network error while authenticating.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setAuthError(null);
    setAuthSuccess(null);

    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        setAuthError("Unable to log out right now.");
        return;
      }

      setProfile(null);
      setAuthSuccess("Signed out successfully.");
      setActivePanel("chat");
    } catch {
      setAuthError("Network error while logging out.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAuthenticated = Boolean(profile?.user?.id);

  return (
    <main
      className="
        flex flex-col min-[1400px]:flex-row
        overflow-hidden
        bg-transparent font-sans
        max-w-[2200px] mx-auto px-3 sm:px-6
      "
    >
      <MobileNav
        activePanel={activePanel}
        setActivePanel={setActivePanel}
        highlightBrowse={false}
        chatLabel="Try-on"
        shopLabel="History"
        loginLabel={isAuthenticated ? "Profile" : "Login"}
        showShopTab={isAuthenticated}
        showClose={false}
        showOnDesktop
      />

      <div
        className={`flex-1 items-center justify-center px-0 min-[1400px]:px-4 ${
          activePanel === "shop" ? "flex" : "hidden min-[1400px]:flex"
        }`}
      >
        <div
          className="
            flex flex-col relative
            h-[95vh] max-h-[95vh] w-full
            rounded-b-3xl rounded-t-none min-[1400px]:rounded-3xl border border-neutral-200
            bg-white shadow-sm
            overflow-hidden
            items-center justify-center
          "
        >
          <h2 className="text-2xl font-semibold text-neutral-900">Coming soon</h2>
        </div>
      </div>

      <div
        className={`${
          activePanel === "chat" || activePanel === "login" ? "block" : "hidden"
        } min-[1400px]:block w-full min-[1400px]:w-[25%]`}
      >
        {activePanel === "login" ? (
          <section className="w-full chat-shell min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
            <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
              <div className="w-full h-full rounded-b-3xl rounded-t-none min-[1400px]:rounded-3xl border border-neutral-200 bg-white shadow-sm overflow-hidden p-4 sm:p-5">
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
                        onClick={handleLogout}
                        disabled={isSubmitting}
                        className={`mt-4 h-10 rounded-lg text-sm font-semibold transition-colors ${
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
                      <h2 className="text-lg font-semibold text-neutral-900">Login</h2>
                      <p className="mt-1 text-xs text-neutral-600">
                        Create an account or sign in to use try-on credits.
                      </p>

                      <div className="mt-4 grid grid-cols-2 rounded-xl border border-neutral-200 p-1">
                        <button
                          type="button"
                          onClick={() => setAuthMode("login")}
                          className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                            authMode === "login"
                              ? "bg-neutral-900 text-white"
                              : "text-neutral-700 hover:bg-neutral-100"
                          }`}
                        >
                          Login
                        </button>
                        <button
                          type="button"
                          onClick={() => setAuthMode("register")}
                          className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                            authMode === "register"
                              ? "bg-neutral-900 text-white"
                              : "text-neutral-700 hover:bg-neutral-100"
                          }`}
                        >
                          Register
                        </button>
                      </div>

                      <form onSubmit={handleAuthSubmit} className="mt-4 flex flex-col gap-3">
                        <label className="text-xs font-medium text-neutral-700">
                          Email
                          <input
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            className="mt-1 h-10 w-full rounded-lg border border-neutral-300 px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                            placeholder="you@example.com"
                            required
                          />
                        </label>

                        <label className="text-xs font-medium text-neutral-700">
                          Password
                          <input
                            type="password"
                            autoComplete={
                              authMode === "register" ? "new-password" : "current-password"
                            }
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className="mt-1 h-10 w-full rounded-lg border border-neutral-300 px-3 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                            placeholder="At least 8 characters"
                            required
                          />
                        </label>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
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

                  {authError && (
                    <p className="mt-3 text-xs text-red-600">{authError}</p>
                  )}
                  {authSuccess && (
                    <p className="mt-3 text-xs text-green-700">{authSuccess}</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        ) : (
          <TryOnGeneratorCard />
        )}
      </div>
    </main>
  );
}
