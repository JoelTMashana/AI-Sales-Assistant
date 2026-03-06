"use client";

import { useEffect, useRef, useState } from "react";
import { BetaTryOnOverlay } from "@/app/beta/components/beta-try-on-overlay";

type TryOnGeneratorCardProps = {
  onAuthRequired?: () => void;
};

export const TryOnGeneratorCard = ({ onAuthRequired }: TryOnGeneratorCardProps) => {
  const [selfieImage, setSelfieImage] = useState<File | null>(null);
  const [garmentImage, setGarmentImage] = useState<File | null>(null);
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState<string | null>(null);
  const [garmentPreviewUrl, setGarmentPreviewUrl] = useState<string | null>(null);
  const [tryOnBlob, setTryOnBlob] = useState<Blob | null>(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusKind, setStatusKind] = useState<"error" | "success" | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);
  const garmentInputRef = useRef<HTMLInputElement | null>(null);

  const canGenerate = Boolean(selfieImage && garmentImage) && !isGenerating;
  const canViewTryOn = Boolean(tryOnBlob);

  const clearSelfieImage = () => {
    setSelfieImage(null);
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
      setStatusMessage("Try-on generated successfully.");
    } catch (error) {
      console.error("Try-on request failed:", error);
      setStatusKind("error");
      setStatusMessage("Network error while generating try-on.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="w-full chat-shell min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div className="w-full h-full rounded-3xl min-[1400px]:rounded-3xl border border-[var(--beta-border)] bg-[var(--beta-surface)] shadow-sm overflow-hidden p-4 sm:p-5">
          <div className="h-full min-h-0 flex flex-col">
            <div className="flex flex-col items-center gap-3">
              <label className="relative w-[62%] max-w-[420px] aspect-square rounded-2xl border border-dashed border-[var(--beta-border-strong)] bg-[var(--beta-surface-subtle)] text-[var(--beta-text-secondary)] flex items-center justify-center text-center text-sm font-medium px-3 cursor-pointer hover:bg-[var(--beta-accent-soft)] transition-colors overflow-hidden">
                <input
                  ref={selfieInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden rounded-4xl"
                  onChange={(e) => setSelfieImage(e.target.files?.[0] ?? null)}
                />
                {selfiePreviewUrl ? (
                  <>
                    <div
                      className="absolute inset-0 bg-center bg-cover pointer-events-none"
                      style={{ backgroundImage: `url('${selfiePreviewUrl}')` }}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        clearSelfieImage();
                      }}
                      className="absolute top-2 right-2 z-20 inline-flex h-7 items-center justify-center rounded-full border border-[var(--beta-border)] bg-[var(--beta-surface)]/95 px-2.5 text-[10px] font-semibold  tracking-[0.08em] text-[var(--beta-text-primary)] shadow-sm transition-colors hover:bg-[var(--beta-surface-subtle)]"
                      aria-label="Delete selfie image"
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  <span className="flex flex-col items-center gap-1">
                    <span>Upload selfie</span>
                    <span className="text-[11px] font-normal text-[var(--beta-text-muted)]">
                      Front-facing, good light. Full body works best
                    </span>
                  </span>
                )}
              </label>

              <label className="relative w-[62%] max-w-[420px] aspect-square rounded-2xl border border-dashed border-[var(--beta-border-strong)] bg-[var(--beta-surface-subtle)] text-[var(--beta-text-secondary)] flex items-center justify-center text-center text-sm font-medium px-3 cursor-pointer hover:bg-[var(--beta-accent-soft)] transition-colors overflow-hidden">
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
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        clearGarmentImage();
                      }}
                      className="absolute top-2 right-2 z-20 inline-flex h-7 items-center justify-center rounded-full border border-[var(--beta-border)] bg-[var(--beta-surface)]/95 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[var(--beta-text-primary)] shadow-sm transition-colors hover:bg-[var(--beta-surface-subtle)]"
                      aria-label="Delete garment image"
                    >
                      Delete
                    </button>
                  </>
                ) : (
                  <span className="flex flex-col items-center gap-1">
                    <span>Upload outfit screenshot</span>
                    <span className="text-[11px] font-normal text-[var(--beta-text-muted)]">
                      Screenshot from any store/IG is fine
                    </span>
                  </span>
                )}
              </label>
            </div>

            <div className="mt-auto w-full">
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={!canGenerate}
                  className={`w-full h-11 rounded-4xl text-sm font-semibold transition-colors ${
                    canGenerate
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
                      ? "border border-[var(--beta-border-strong)] bg-[var(--beta-surface)] text-[var(--beta-text-primary)] hover:bg-[var(--beta-surface-subtle)]"
                      : "border border-[var(--beta-border)] bg-[var(--beta-surface-subtle)] text-[var(--beta-text-muted)] cursor-not-allowed"
                  }`}
                >
                  See result
                </button>
              </div>
              {statusMessage && (
                <p
                  className={`mt-2 text-xs text-center ${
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

        {isAuthPromptOpen && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/45 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[var(--beta-surface)] p-5 shadow-xl border border-[var(--beta-border)]">
              <h3 className="text-base font-semibold text-[var(--beta-text-primary)]">
                You are out of credits
              </h3>
              <p className="mt-2 text-sm text-[var(--beta-text-secondary)]">
                Register for 10 free credits a week.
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
