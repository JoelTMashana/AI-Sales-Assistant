"use client";

import { useCallback } from "react";
import { useVoiceAssistant } from "@/app/controllers/useVoiceAssistant";

type VoiceInputProps = {
  onTranscript?: (text: string) => void;
};

export const VoiceInput = ({ onTranscript }: VoiceInputProps) => {
  const handleTranscript = useCallback(
    (text: string) => {
      console.log("[voice] transcript:", text);
      onTranscript?.(text);
    },
    [onTranscript]
  );

  const handleError = useCallback((message: string) => {
    console.error("[voice] error:", message);
  }, []);

  const { state, start, stop, cancel, transcript } = useVoiceAssistant({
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
        aria-label="Hold to talk"
        aria-pressed={isRecording}
        onPointerDown={() => {
          console.log("[voice] down", { isRecording, state });
          if (isBusy || state === "error") {
            // Reset stuck states before starting a new recording.
            console.log("[voice] reset()");
            cancel();
          }
          start();
        }}
        onPointerUp={() => {
          console.log("[voice] up", { isRecording, state });
          if (isRecording) stop();
        }}
        onPointerCancel={() => {
          console.log("[voice] cancel", { isRecording, state });
          if (isRecording) cancel();
        }}
        onPointerLeave={() => {
          console.log("[voice] leave", { isRecording, state });
          if (isRecording) cancel();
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
    </div>
  );
};
