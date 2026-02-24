"use client";

import { useCallback } from "react";
import { useVoiceAssistant } from "@/app/controllers/useVoiceAssistant";

export const VoiceInput = () => {
  const handleTranscript = useCallback((text: string) => {
    console.log("[voice] transcript:", text);
  }, []);

  const handleError = useCallback((message: string) => {
    console.error("[voice] error:", message);
  }, []);

  const { state, start, stop, cancel, transcript, error, debugInfo } =
    useVoiceAssistant({
    onTranscript: handleTranscript,
    onError: handleError,
  });
  const isRecording = state === "recording";
  const isBusy =
    state === "transcribing" || state === "responding" || state === "speaking";

  return (
    <div className="voice-mic-wrap">
      <button
        type="button"
        className="
          voice-mic
          inline-flex items-center justify-center
          rounded-full
          border border-neutral-200
          shadow-sm
          bg-white
          text-neutral-800
          hover:bg-neutral-50
          active:scale-[0.98]
        "
        aria-label="Toggle recording"
        aria-pressed={isRecording}
        onClick={() => {
          console.log("[voice] click", { isRecording, state });
          if (isRecording) {
            console.log("[voice] stop()");
            stop();
          } else if (isBusy || state === "error") {
            // Reset stuck states before starting a new recording.
            console.log("[voice] reset()");
            cancel();
            start();
          } else {
            console.log("[voice] start()");
            start();
          }
        }}
      >
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="currentColor">
          <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V18H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.1a5 5 0 0 0 4-4.9z" />
        </svg>
      </button>
      <p className="text-sm text-neutral-500">Hold to talk</p>
      {transcript && (
        <p className="text-xs text-neutral-400 max-w-[220px] text-center">
          Last heard: {transcript}
        </p>
      )}
      <p className="text-[11px] text-neutral-400">State: {state}</p>
      {error && (
        <p className="text-[11px] text-red-500 max-w-[220px] text-center">
          Error: {error}
        </p>
      )}
      {debugInfo && (
        <p className="text-[11px] text-neutral-400 max-w-[240px] text-center">
          Format: {debugInfo.mimeType || "unknown"} / {debugInfo.blobType || "unknown"} / {debugInfo.size} bytes
        </p>
      )}
    </div>
  );
};
