"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createVoiceFlow, VoiceFlow, VoiceFlowState } from "@/app/audio/voice-flow";

type VoiceAssistantOptions = {
  enableAssistantReply?: boolean;
  onTranscript?: (text: string) => void;
  onReply?: (text: string) => void;
  onError?: (message: string) => void;
  onDebug?: (info: { mimeType: string; blobType: string; size: number }) => void;
};

export function useVoiceAssistant(options: VoiceAssistantOptions = {}) {
  const {
    enableAssistantReply = true,
    onTranscript,
    onReply,
    onError,
    onDebug,
  } = options;
  const [state, setState] = useState<VoiceFlowState>("idle");
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<{
    mimeType: string;
    blobType: string;
    size: number;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const flowRef = useRef<VoiceFlow | null>(null);

  useEffect(() => {
    // Create the flow once per callback set to avoid tearing down recordings.
    flowRef.current = createVoiceFlow({
      enableAssistantReply,
      onStateChange: setState,
      onTranscript: (text) => {
        setTranscript(text);
        onTranscript?.(text);
      },
      onReply: (text) => {
        setReply(text);
        onReply?.(text);
      },
      onError: (err) => {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        onError?.(message);
      },
      onDebug: (info) => {
        setDebugInfo(info);
        onDebug?.(info);
      },
      onPlaybackStart: () => setIsPlaying(true),
      onPlaybackEnd: () => setIsPlaying(false),
    });

    return () => {
      // Ensure mic + playback are released when the hook unmounts.
      flowRef.current?.cancel();
      flowRef.current = null;
    };
  }, [enableAssistantReply, onError, onReply, onTranscript]);

  const start = useCallback(async () => {
    setError(null);
    await flowRef.current?.start();
  }, []);

  const stop = useCallback(async () => {
    await flowRef.current?.stop();
  }, []);

  const cancel = useCallback(() => {
    flowRef.current?.cancel();
  }, []);

  return {
    state,
    transcript,
    reply,
    error,
    debugInfo,
    isPlaying,
    start,
    stop,
    cancel,
  };
}
