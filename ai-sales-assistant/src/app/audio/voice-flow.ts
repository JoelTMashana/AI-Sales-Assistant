import { createRecorder } from "@/app/audio/recorder";
import { playAudio, PlaybackHandle } from "@/app/audio/player";
import { getAssistantReply } from "@/app/services/llm";
import { transcribeAudio } from "@/app/services/stt";
import { synthesizeSpeech } from "@/app/services/tts";

// Voice flow state machine coordinating record -> transcribe -> respond -> speak.
// TODO: Implement orchestration and state updates.
export type VoiceFlowState =
  | "idle"
  | "recording"
  | "transcribing"
  | "responding"
  | "speaking"
  | "error";

export type VoiceFlow = {
  state: VoiceFlowState;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  cancel: () => void;
};

type VoiceFlowOptions = {
  enableAssistantReply?: boolean;
  onStateChange?: (state: VoiceFlowState) => void;
  onTranscript?: (text: string) => void;
  onReply?: (text: string) => void;
  onError?: (error: unknown) => void;
  onDebug?: (info: {
    mimeType: string;
    blobType: string;
    size: number;
  }) => void;
  onPlaybackStart?: () => void;
  onPlaybackEnd?: () => void;
};

export function createVoiceFlow(options: VoiceFlowOptions = {}): VoiceFlow {
  const {
    enableAssistantReply = true,
    onStateChange,
    onTranscript,
    onReply,
    onError,
    onDebug,
    onPlaybackStart,
    onPlaybackEnd,
  } = options;

  // Single recorder instance per flow to avoid overlapping tracks.
  const recorder = createRecorder();
  let state: VoiceFlowState = "idle";
  let playback: PlaybackHandle | null = null;
  let lastTtsInfo: { type: string; size: number } | null = null;

  const setState = (next: VoiceFlowState) => {
    state = next;
    flow.state = next;
    onStateChange?.(next);
  };

  const flow: VoiceFlow = {
    state,
    start: async () => {
      // Only start from idle to avoid re-entrancy while transcribing/speaking.
      if (state !== "idle") return;
      setState("recording");
      try {
        await recorder.start();
      } catch (err) {
        setState("error");
        onError?.(err);
      }
    },
    stop: async () => {
      // Stop only when actively recording.
      if (state !== "recording") return;
      setState("transcribing");
      try {
        const recording = await recorder.stop();
        onDebug?.({
          mimeType: recording.mimeType,
          blobType: recording.blob.type,
          size: recording.blob.size,
        });
        const transcript = await transcribeAudio(
          recording.blob,
          recording.mimeType
        );
        onTranscript?.(transcript);

        const normalizedTranscript = transcript
          .trim()
          .toLowerCase()
          .replace(/[^\w\s]/g, "")
          .replace(/\s+/g, " ");
        const looksLikeFalsePositive =
          normalizedTranscript.length === 0 ||
          normalizedTranscript === "you" ||
          normalizedTranscript === "thank you" ||
          normalizedTranscript === "thankyou" ||
          normalizedTranscript === "thanks";

        if (looksLikeFalsePositive || recording.durationMs < 600) {
          // Speak a gentle prompt when nothing was captured.
          if (enableAssistantReply) {
            setState("speaking");
            const prompt = "I didn't catch that. Please try again.";
            const speechBlob = await synthesizeSpeech(prompt);
            lastTtsInfo = { type: speechBlob.type, size: speechBlob.size };
            const audioUrl = URL.createObjectURL(speechBlob);
            playback?.stop();
            playback = playAudio(audioUrl, {
              onEnded: () => {
                playback = null;
                setState("idle");
              },
            });
            return;
          }
          setState("idle");
          return;
        }

        // Allow chat to consume transcript without TTS.
        if (!enableAssistantReply) {
          setState("idle");
          return;
        }

        setState("responding");
        const reply = await getAssistantReply(transcript);
        onReply?.(reply);

        setState("speaking");
        const speechBlob = await synthesizeSpeech(reply);
        lastTtsInfo = { type: speechBlob.type, size: speechBlob.size };
        const audioUrl = URL.createObjectURL(speechBlob);
        // Stop any prior playback before starting a new response.
        playback?.stop();
        playback = playAudio(audioUrl, {
          onPlay: () => {
            console.log("[voice][flow] playback start");
            setState("speaking");
            onPlaybackStart?.();
          },
          onEnded: () => {
            console.log("[voice][flow] playback ended");
            playback = null;
            onPlaybackEnd?.();
            setState("idle");
          },
          onError: (err) => {
            console.log("[voice][flow] playback error");
            playback = null;
            onPlaybackEnd?.();
            setState("error");
            const baseMessage =
              err instanceof Error
                ? err.message
                : "Audio playback failed.";
            const ttsDetails = lastTtsInfo
              ? ` TTS blob: ${lastTtsInfo.type || "unknown"} ${lastTtsInfo.size} bytes.`
              : "";
            onError?.(
              new Error(
                `${baseMessage}${ttsDetails} Reply is available in chat.`
              )
            );
          },
        });
      } catch (err) {
        setState("error");
        onError?.(err);
      }
    },
    cancel: () => {
      try {
        recorder.cancel();
      } catch {
        // ignore
      }
      playback?.stop();
      playback = null;
      setState("idle");
    },
  };

  return flow;
}
