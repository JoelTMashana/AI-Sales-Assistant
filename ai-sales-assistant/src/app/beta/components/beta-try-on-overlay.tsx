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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-4">
      <div className="beta-panel flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-xl">
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(203,213,225,0.72)] bg-[rgba(255,255,255,0.94)] text-sm font-semibold text-[var(--beta-text-secondary)] shadow-[0_8px_18px_rgba(1,15,26,0.12)] transition-colors hover:bg-[rgba(241,245,249,0.96)] hover:text-[var(--beta-text-primary)]"
            aria-label="Close try-on preview"
          >
            X
          </button>

          <div className="beta-panel-subtle max-h-[78vh] overflow-auto">
            <img
              src={url}
              alt="Generated try-on result"
              className="h-auto w-full object-contain"
            />
          </div>
        </div>

        <div className="border-t border-[rgba(203,213,225,0.68)] p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="h-10 rounded-4xl bg-[var(--beta-accent-strong)] px-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--beta-accent)]"
            >
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-4xl border border-[rgba(203,213,225,0.74)] bg-[rgba(255,255,255,0.94)] px-3 text-sm font-semibold text-[var(--beta-text-primary)] transition-colors hover:bg-[rgba(241,245,249,0.96)]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
