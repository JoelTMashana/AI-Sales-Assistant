"use client";

import { useEffect, useState } from "react";

type BetaTryOnOverlayProps = {
  open: boolean;
  imageBlob: Blob | null;
  onClose: () => void;
};

export function BetaTryOnOverlay({
  open,
  imageBlob,
  onClose,
}: BetaTryOnOverlayProps) {
  const [url, setUrl] = useState<string | null>(null);

  const handleDownload = () => {
    if (!imageBlob) return;

    const extension =
      imageBlob.type === "image/png"
        ? "png"
        : imageBlob.type === "image/webp"
        ? "webp"
        : "jpg";

    const dateTag = new Date().toISOString().slice(0, 10);
    const fileName = `beta-try-on-${dateTag}.${extension}`;

    const downloadUrl = URL.createObjectURL(imageBlob);
    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  };

  useEffect(() => {
    if (!imageBlob) {
      setUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(imageBlob);
    setUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [imageBlob]);

  if (!open || !imageBlob || !url) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-4">
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--beta-border)] bg-[var(--beta-surface)] shadow-xl">
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--beta-border)] bg-[var(--beta-surface)] text-sm font-semibold text-[var(--beta-text-secondary)] transition-colors hover:bg-[var(--beta-surface-subtle)] hover:text-[var(--beta-text-primary)]"
            aria-label="Close try-on preview"
          >
            X
          </button>

          <div className="max-h-[78vh] overflow-auto bg-[var(--beta-surface-subtle)]">
            <img
              src={url}
              alt="Generated try-on result"
              className="h-auto w-full object-contain"
            />
          </div>
        </div>

        <div className="border-t border-[var(--beta-border)] p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="h-10 rounded-4xl bg-[var(--beta-accent-strong)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--beta-accent)]"
            >
              Save
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-4xl border border-[var(--beta-border-strong)] bg-[var(--beta-surface)] px-3 text-sm font-semibold text-[var(--beta-text-primary)] transition-colors hover:bg-[var(--beta-surface-subtle)]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
