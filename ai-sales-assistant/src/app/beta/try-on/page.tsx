"use client";

import { TryOnGeneratorCard } from "@/app/beta/components/try-on-generator-card";
import { BetaAppAtmosphere } from "@/app/beta/components/beta-app-atmosphere";
import { BetaDesktopComingSoon } from "@/app/beta/components/beta-desktop-coming-soon";
import { BetaMobileNav } from "@/app/beta/components/beta-mobile-nav";
import {
  BetaAccountPanel,
  type AuthMode,
  type MePayload,
} from "@/app/beta/components/beta-account-panel";
import { BetaHistoryComingSoonPanel } from "@/app/beta/components/beta-history-coming-soon-panel";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

export default function BetaTryOnPage() {
  const [activePanel, setActivePanel] = useState<"shop" | "chat" | "login">("chat");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [profile, setProfile] = useState<MePayload | null>(null);
  const previousActivePanelRef = useRef<"shop" | "chat" | "login">("chat");

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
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
  const tryOnViewerKey = profile?.user?.id ?? "guest";

  useEffect(() => {
    const switchedToLogin =
      previousActivePanelRef.current !== "login" && activePanel === "login";
    previousActivePanelRef.current = activePanel;

    if (switchedToLogin && isAuthenticated) {
      void loadProfile();
    }
  }, [activePanel, isAuthenticated, loadProfile]);

  return (
    <>
      <BetaDesktopComingSoon className="hidden min-[1367px]:block" />

      <main className="beta-theme beta-brand-gradient relative isolate min-[1367px]:hidden min-h-[100svh] overflow-hidden">
        <BetaAppAtmosphere />

        <div
          className="
            relative z-10
            mx-auto flex min-h-[100svh] w-full max-w-[2200px] flex-col min-[1400px]:flex-row
            px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6
            font-sans
          "
        >
          <BetaMobileNav
            activePanel={activePanel}
            setActivePanel={setActivePanel}
            showHistory={isAuthenticated}
            accountLabel={isAuthenticated ? "Profile" : "Account"}
          />

          <div
            className={`w-full px-0 min-[1400px]:flex-1 min-[1400px]:px-4 ${
              activePanel === "shop" ? "block min-[1400px]:flex" : "hidden min-[1400px]:flex"
            }`}
          >
            <BetaHistoryComingSoonPanel />
          </div>

          <div
            className={`${
              activePanel === "chat" || activePanel === "login" ? "block" : "hidden"
            } min-[1400px]:block w-full min-[1400px]:w-[25%]`}
          >
            <div className={activePanel === "login" ? "block" : "hidden"}>
              <BetaAccountPanel
                isAuthenticated={isAuthenticated}
                profile={profile}
                authMode={authMode}
                onAuthModeChange={setAuthMode}
                email={email}
                onEmailChange={setEmail}
                password={password}
                onPasswordChange={setPassword}
                isSubmitting={isSubmitting}
                authError={authError}
                authSuccess={authSuccess}
                onSubmit={handleAuthSubmit}
                onLogout={handleLogout}
              />
            </div>
            <div className={activePanel === "chat" ? "block" : "hidden"}>
              <TryOnGeneratorCard
                key={tryOnViewerKey}
                onAuthRequired={() => setActivePanel("login")}
                onCreditsChanged={isAuthenticated ? loadProfile : undefined}
              />
            </div>
          </div>

          <footer className="mt-3 text-center text-[11px] text-white/46 sm:text-xs">
            &copy; 2026 Orbit
          </footer>
        </div>
      </main>
    </>
  );
}
