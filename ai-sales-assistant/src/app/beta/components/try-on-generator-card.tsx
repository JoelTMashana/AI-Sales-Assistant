"use client";

import { useEffect, useRef, useState } from "react";
import { BetaTryOnOverlay } from "@/app/beta/components/beta-try-on-overlay";
import { validateSelfieFile } from "@/lib/vision/selfie-validator";

type TryOnGeneratorCardProps = {
  onAuthRequired?: () => void;
  onCreditsChanged?: () => Promise<unknown> | void;
};

export const TryOnGeneratorCard = ({
  onAuthRequired,
  onCreditsChanged,
}: TryOnGeneratorCardProps) => {
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [garmentImage, setGarmentImage] = useState<File | null>(null);
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState<string | null>(null);
  const [garmentPreviewUrl, setGarmentPreviewUrl] = useState<string | null>(null);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSelfieValidating, setIsSelfieValidating] = useState(false);
  const [selfieValidationError, setSelfieValidationError] = useState<string | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusKind, setStatusKind] = useState<"error" | "success" | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);
  const garmentInputRef = useRef<HTMLInputElement | null>(null);
  const statusHideTimeoutRef = useRef<number | null>(null);

  const canGenerate =
    Boolean(selfieImage && garmentImage) && !isGenerating && !isSelfieValidating;
  const canViewTryOn = Boolean(tryOnBlob);
  const uploadCount = Number(Boolean(selfieImage)) + Number(Boolean(garmentImage));

  const clearSelfieImage = () => {
    setSelfieImage(null);
    setSelfieValidationError(null);
    if (selfieInputRef.current) {
      selfieInputRef.current.value = "";
    }
  };

  const clearGarmentImage = () => {
    setGarmentImage(null);
    if (garmentInputRef.current) {
      garmentInputRef.current.value = "";
    }
  };

  useEffect(() => {
    if (!selfieImage) {
      setSelfiePreviewUrl(null);
      return;
    }

    const nextUrl = URL.createObjectURL(selfieImage);
    setSelfiePreviewUrl(nextUrl);

    return () => URL.revokeObjectURL(nextUrl);
  }, [selfieImage]);

  useEffect(() => {
    if (!garmentImage) {
      setGarmentPreviewUrl(null);
      return;
    }

    const nextUrl = URL.createObjectURL(garmentImage);
    setGarmentPreviewUrl(nextUrl);

    return () => URL.revokeObjectURL(nextUrl);
  }, [garmentImage]);

  useEffect(() => {
    if (statusHideTimeoutRef.current) {
      window.clearTimeout(statusHideTimeoutRef.current);
      statusHideTimeoutRef.current = null;
    }

    if (statusKind !== "success" || !statusMessage) {
      return;
    }

    statusHideTimeoutRef.current = window.setTimeout(() => {
      setStatusMessage(null);
      setStatusKind(null);
      statusHideTimeoutRef.current = null;
    }, 10000);

    return () => {
      if (statusHideTimeoutRef.current) {
        window.clearTimeout(statusHideTimeoutRef.current);
        statusHideTimeoutRef.current = null;
      }
    };
  }, [statusKind, statusMessage]);

  const handleSelfieFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const nextFile = e.target.files?.[0] ?? null;

    if (!nextFile) {
      setSelfieValidationError(null);
      return;
    }

    setIsSelfieValidating(true);
    setSelfieValidationError(null);

    try {
      const result = await validateSelfieFile(nextFile);

      if (!result.valid) {
        setSelfieValidationError(result.message);
        e.target.value = "";
        return;
      }

      setSelfieImage(nextFile);
      setSelfieValidationError(null);
    } catch (error) {
      console.error("Selfie validation failed:", error);
      setSelfieValidationError(
        "We couldn't verify that selfie right now. Please try again."
      );
      e.target.value = "";
    } finally {
      setIsSelfieValidating(false);
    }
  };

  const handleGenerate = async () => {
    if (!selfieImage || !garmentImage || isGenerating) {
      return;
    }

    setIsGenerating(true);
    setStatusKind(null);
    setStatusMessage(null);
    setIsOverlayOpen(false);

    try {
      const formData = new FormData();
      formData.append("userImage", selfieImage);
      formData.append("garmentImage", garmentImage);
      formData.append("garmentPrompt", "Uploaded garment reference image");

      const res = await fetch("/api/try-on", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        let errorMessage = "Try-on failed. Please try again.";
        let requiresAuth = false;
        try {
          const data = await res.json();
          if (typeof data?.error === "string" && data.error.length > 0) {
            errorMessage = data.error;
          }
          requiresAuth = Boolean(data?.requiresAuth);
        } catch {
          // Ignore parse errors and use fallback error message
        }

        if (requiresAuth) {
          setIsAuthPromptOpen(true);
          setStatusKind(null);
          setStatusMessage(null);
          return;
        }

        setStatusKind("error");
        setStatusMessage(errorMessage);
        return;
      }

      const blob = await res.blob();
      setTryOnBlob(blob);
      setStatusKind("success");
      setStatusMessage("Your look is ready");
    } catch (error) {
      console.error("Try-on request failed:", error);
      setStatusKind("error");
      setStatusMessage("Network error while generating try-on");
    } finally {
      setIsGenerating(false);
      if (onCreditsChanged) {
        await onCreditsChanged();
      }
    }
  };

  return (
    <section className="beta-app-shell w-full min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div className="beta-panel w-full h-full rounded-3xl min-[1400px]:rounded-3xl border overflow-hidden p-4 sm:p-5">
          <div className="h-full min-h-0 flex flex-col">
            <div className="pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-text-secondary)]">
                Virtual Fitting Room
              </p>
              <div className="mt-2 flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--beta-text-primary)]">
                    Build your look
                  </h2>
                  <p className="mt-1 max-w-xs text-sm leading-6 text-[var(--beta-text-secondary)]">
                    Add your selfie and the look you want to try
                  </p>
                </div>
                <div className="shrink-0 rounded-full border border-[rgba(203,213,225,0.72)] bg-[rgba(255,255,255,0.74)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--beta-text-secondary)]">
                  {uploadCount}/2 ready
                </div>
              </div>
            </div>

            <div className="flex-1 min-h-0 space-y-3 overflow-y-auto pr-1">
              <article className="rounded-[28px] border border-[rgba(203,213,225,0.7)] bg-[rgba(241,245,249,0.84)] p-3 shadow-[0_10px_24px_rgba(15,23,42,0.04)] sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-accent-strong)]">
                      Step 1
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[var(--beta-text-primary)]">
                      Your selfie
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-[var(--beta-text-secondary)]">
                      Front-facing, good light, face visible
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                      isSelfieValidating
                        ? "bg-white/80 text-[var(--beta-text-secondary)]"
                        : selfiePreviewUrl
                        ? "bg-[var(--beta-accent-soft)] text-[var(--beta-accent-strong)]"
                        : "bg-white/70 text-[var(--beta-text-muted)]"
                    }`}
                  >
                    {isSelfieValidating
                      ? "Checking"
                      : selfiePreviewUrl
                      ? "Loaded"
                      : "Needed"}
                  </span>
                </div>

                <label
                  className={`relative mt-3 flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-[24px] border border-dashed border-[var(--beta-border-strong)] bg-[rgba(255,255,255,0.76)] px-3 text-center text-sm font-medium text-[var(--beta-text-secondary)] transition-colors ${
                    isSelfieValidating
                      ? "cursor-wait opacity-80"
                      : "hover:bg-[rgba(255,255,255,0.88)]"
                  }`}
                >
                  <input
                    ref={selfieInputRef}
                    type="file"
                    accept="image/*"
                    disabled={isSelfieValidating}
                    className="hidden rounded-4xl"
                    onChange={handleSelfieFileChange}
                  />
                  {selfiePreviewUrl ? (
                    <>
                      <div
                        className="absolute inset-0 bg-center bg-cover pointer-events-none"
                        style={{ backgroundImage: `url('${selfiePreviewUrl}')` }}
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(0,0,0,0.18)_100%)]" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          clearSelfieImage();
                        }}
                        className="absolute top-2 right-2 z-20 inline-flex h-7 items-center justify-center rounded-full border border-[rgba(203,213,225,0.72)] bg-[rgba(255,255,255,0.95)] px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--beta-text-primary)] shadow-[0_8px_18px_rgba(1,15,26,0.12)] transition-colors hover:bg-[rgba(241,245,249,0.96)]"
                        aria-label="Delete selfie image"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <span className="flex flex-col items-center gap-1">
                      <span>
                        {isSelfieValidating ? "Checking selfie..." : "Tap to upload selfie"}
                      </span>
                      <span className="text-[11px] font-normal text-[var(--beta-text-muted)]">
                        JPG, PNG
                      </span>
                    </span>
                  )}
                </label>
                {selfieValidationError && (
                  <p className="mt-2 text-xs leading-5 text-[var(--beta-error)]">
                    {selfieValidationError}
                  </p>
                )}
              </article>

              <article className="rounded-[28px] border border-[rgba(203,213,225,0.7)] bg-[rgba(241,245,249,0.84)] p-3 shadow-[0_10px_24px_rgba(15,23,42,0.04)] sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-accent-strong)]">
                      Step 2
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[var(--beta-text-primary)]">
                      Outfit
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-[var(--beta-text-secondary)]">
                      Screenshot the exact item or look you want
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${
                      garmentPreviewUrl
                        ? "bg-[var(--beta-accent-soft)] text-[var(--beta-accent-strong)]"
                        : "bg-white/70 text-[var(--beta-text-muted)]"
                    }`}
                  >
                    {garmentPreviewUrl ? "Loaded" : "Needed"}
                  </span>
                </div>

                <label className="relative mt-3 flex aspect-[5/4] w-full items-center justify-center overflow-hidden rounded-[24px] border border-dashed border-[var(--beta-border-strong)] bg-[rgba(255,255,255,0.76)] px-3 text-center text-sm font-medium text-[var(--beta-text-secondary)] transition-colors hover:bg-[rgba(255,255,255,0.88)]">
                  <input
                    ref={garmentInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden rounded-4xl"
                    onChange={(e) => setGarmentImage(e.target.files?.[0] ?? null)}
                  />
                  {garmentPreviewUrl ? (
                    <>
                      <div
                        className="absolute inset-0 bg-center bg-cover pointer-events-none"
                        style={{ backgroundImage: `url('${garmentPreviewUrl}')` }}
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(0,0,0,0.18)_100%)]" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          clearGarmentImage();
                        }}
                        className="absolute top-2 right-2 z-20 inline-flex h-7 items-center justify-center rounded-full border border-[rgba(203,213,225,0.72)] bg-[rgba(255,255,255,0.95)] px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--beta-text-primary)] shadow-[0_8px_18px_rgba(1,15,26,0.12)] transition-colors hover:bg-[rgba(241,245,249,0.96)]"
                        aria-label="Delete garment image"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <span className="flex flex-col items-center gap-1">
                      <span>Tap to upload outfit screenshot</span>
                      <span className="text-[11px] font-normal text-[var(--beta-text-muted)]">
                        Product page, IG or saved image
                      </span>
                    </span>
                  )}
                </label>
              </article>
            </div>

            <div className="mt-4 w-full border-t border-[rgba(203,213,225,0.58)] pt-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--beta-text-secondary)]">
                    Generate Preview
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[var(--beta-text-muted)]">
                    {isSelfieValidating
                      ? "Checking your selfie before unlock"
                      : canGenerate
                      ? "Everything’s set, generate your try-on"
                      : "Upload both images to unlock the generator"}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!canGenerate}
                  aria-busy={isGenerating}
                  className={`w-full h-11 rounded-4xl text-sm font-semibold transition-colors ${
                    isGenerating
                      ? "beta-generate-button-loading"
                      : canGenerate
                      ? "bg-[var(--beta-accent-strong)] text-white hover:bg-[var(--beta-accent)]"
                      : "bg-[var(--beta-border)] text-[var(--beta-text-muted)] cursor-not-allowed"
                  }`}
                >
                  {isGenerating ? "Generating..." : "Generate"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOverlayOpen(true)}
                  disabled={!canViewTryOn}
                  className={`w-full h-11 rounded-4xl text-sm font-semibold transition-colors ${
                    canViewTryOn
                      ? "border border-[rgba(203,213,225,0.76)] bg-[rgba(255,255,255,0.92)] text-[var(--beta-text-primary)] hover:bg-[rgba(241,245,249,0.96)]"
                      : "border border-[rgba(203,213,225,0.66)] bg-[rgba(241,245,249,0.82)] text-[var(--beta-text-muted)] cursor-not-allowed"
                  }`}
                >
                  Open result
                </button>
              </div>
              <div className="mt-2 flex min-h-10 items-start justify-center">
                {statusMessage && (
                  <p
                    className={`text-center text-xs leading-5 ${
                      statusKind === "error"
                        ? "text-[var(--beta-error)]"
                        : "text-[var(--beta-success)]"
                    }`}
                  >
                    {statusMessage}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {isAuthPromptOpen && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
            <div className="beta-panel w-full max-w-sm rounded-2xl border p-5 shadow-xl">
              <h3 className="text-base font-semibold text-[var(--beta-text-primary)]">
                You are out of credits
              </h3>
              <p className="mt-2 text-sm text-[var(--beta-text-secondary)]">
                Register for 10 free credits a week
              </p>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAuthPromptOpen(false);
                    onAuthRequired?.();
                  }}
                  className="h-10 rounded-4xl bg-[var(--beta-accent-strong)] text-white text-sm font-semibold hover:bg-[var(--beta-accent)]"
                >
                  Register / Login
                </button>
                <button
                  type="button"
                  onClick={() => setIsAuthPromptOpen(false)}
                  className="h-10 rounded-4xl border border-[var(--beta-border-strong)] bg-[var(--beta-surface)] text-[var(--beta-text-primary)] text-sm font-semibold hover:bg-[var(--beta-surface-subtle)]"
                >
                  Not now
                </button>
              </div>
            </div>
          </div>
        )}

        <BetaTryOnOverlay
          open={isOverlayOpen}
          imageBlob={tryOnBlob}
          onClose={() => setIsOverlayOpen(false)}
        />
      </div>
    </section>
  );
};
