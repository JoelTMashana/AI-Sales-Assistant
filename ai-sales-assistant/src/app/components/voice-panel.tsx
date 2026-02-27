import { useCallback, useEffect, useRef, useState } from "react";
import { useVoiceAssistant } from "@/app/controllers/useVoiceAssistant";
import { VoiceInput } from "./voice-input";
import { VoiceOrb } from "./voice-orb";
import { useAppStore } from "@/lib/store";

type VoicePanelProps = {
  onTranscript?: (text: string) => void;
  onSpeakingChange?: (isSpeaking: boolean) => void;
  hasAwakened: boolean;
  onAwakenComplete: () => void;
};

export const VoicePanel = ({
  onTranscript,
  onSpeakingChange,
  hasAwakened,
  onAwakenComplete,
}: VoicePanelProps) => {
  const transcriptRef = useRef(onTranscript);
  const setToast = useAppStore((state) => state.setToast);
  const [awakeningState, setAwakeningState] = useState<
    "dormant" | "awakening" | "done"
  >(hasAwakened ? "done" : "dormant");

  useEffect(() => {
    transcriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    if (hasAwakened) {
      setAwakeningState("done");
      return;
    }

    let awakenTimer: number | undefined;
    const delayTimer = window.setTimeout(() => {
      setAwakeningState("awakening");
      awakenTimer = window.setTimeout(() => {
        setAwakeningState("done");
        onAwakenComplete();
      }, 1800);
    }, 800);

    return () => {
      window.clearTimeout(delayTimer);
      if (awakenTimer) window.clearTimeout(awakenTimer);
    };
  }, [hasAwakened, onAwakenComplete]);

  const handleTranscript = useCallback(
    (text: string) => {
      console.log("[voice] transcript:", text);
      transcriptRef.current?.(text);
    },
    []
  );

  const handleError = useCallback(
    (message: string) => {
      console.error("[voice] error:", message);
      setToast({ type: "error", message });
    },
    [setToast]
  );

  const { state, start, stop, cancel, isPlaying, error } = useVoiceAssistant({
    onTranscript: handleTranscript,
    onError: handleError,
  });

  useEffect(() => {
    onSpeakingChange?.(state === "speaking");
  }, [onSpeakingChange, state]);

  const isRecording = state === "recording";
  const isBusy =
    state === "transcribing" || state === "responding" || state === "speaking";
  const orbMode =
    state === "speaking"
      ? "speaking"
      : state === "recording" || state === "transcribing" || state === "responding"
      ? "busy"
      : "idle";

  return (
    <section className="w-full h-[calc(100dvh-5.5rem)] min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div className="w-full h-full rounded-b-3xl rounded-t-none min-[1400px]:rounded-3xl border border-neutral-200 bg-white/90 shadow-sm overflow-hidden">
          <div className="w-full h-full relative px-6 pt-16 pb-12">
            <VoiceOrb mode={orbMode} awakeningState={awakeningState} />
            <VoiceInput
              isRecording={isRecording}
              isBusy={isBusy}
              state={state}
              start={start}
              stop={stop}
              cancel={cancel}
            />
            {error && (
              <div className="voice-error" role="status" aria-live="polite">
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
