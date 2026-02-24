// Audio capture and Blob handling for mic input.
// TODO: Implement MediaRecorder/WebAudio capture.
export type RecordingResult = {
  blob: Blob;
  mimeType: string;
  durationMs: number;
};

export type Recorder = {
  start: () => Promise<void>;
  stop: () => Promise<RecordingResult>;
  cancel: () => void;
};

export function createRecorder(): Recorder {
  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  let chunks: BlobPart[] = [];
  let startTime = 0;
  let mimeType = "";
  const debug = (label: string, extra?: Record<string, unknown>) => {
    const payload = extra ? ` ${JSON.stringify(extra)}` : "";
    console.log(`[voice][recorder] ${label}${payload}`);
  };

  const getSupportedMimeType = () => {
    if (typeof MediaRecorder === "undefined") return "";
    // Prefer iOS-friendly containers first (mp4/m4a) before webm/ogg.
    const candidates = [
      "audio/mp4;codecs=mp4a.40.2",
      "audio/mp4",
      "audio/m4a",
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/ogg",
      "audio/mpeg",
    ];
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported?.(type)) return type;
    }
    return "";
  };

  const cleanup = () => {
    mediaRecorder = null;
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
  };

  return {
    start: async () => {
      debug("start()");
      if (typeof window === "undefined") {
        throw new Error("Recorder is only available in the browser.");
      }

      if (typeof MediaRecorder === "undefined") {
        throw new Error("MediaRecorder is not supported in this browser.");
      }

      if (mediaRecorder?.state === "recording") return;

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone access is not available.");
      }

      debug("getUserMedia()");
      // Request microphone stream (user gesture required on most browsers).
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      debug("got stream", {
        tracks: mediaStream.getTracks().map((t) => ({
          kind: t.kind,
          readyState: t.readyState,
          enabled: t.enabled,
        })),
      });
      mimeType = getSupportedMimeType();
      debug("mimeType", { mimeType });
      mediaRecorder = new MediaRecorder(
        mediaStream,
        mimeType ? { mimeType } : undefined
      );
      chunks = [];
      startTime = Date.now();

      mediaRecorder.addEventListener("dataavailable", (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
        debug("dataavailable", { size: event.data?.size ?? 0 });
      });
      mediaRecorder.addEventListener("start", () => debug("MediaRecorder.start"));
      mediaRecorder.addEventListener("stop", () => debug("MediaRecorder.stop"));
      mediaRecorder.addEventListener("error", () => debug("MediaRecorder.error"));

      // Use a timeslice to force periodic dataavailable events (iOS WebKit quirk).
      mediaRecorder.start(1000);
    },
    stop: async () => {
      debug("stop()");
      if (!mediaRecorder || mediaRecorder.state !== "recording") {
        throw new Error("Recorder is not running.");
      }

      const durationMs = Date.now() - startTime;
      debug("duration", { durationMs });

      const blob: Blob = await new Promise((resolve, reject) => {
        const handleStop = () => {
          const result = new Blob(chunks, { type: mimeType || "audio/webm" });
          debug("blob", { size: result.size, type: result.type });
          resolve(result);
        };

        const handleError = () => reject(new Error("Recording failed."));

        mediaRecorder?.addEventListener("stop", handleStop, { once: true });
        mediaRecorder?.addEventListener("error", handleError, { once: true });
        try {
          mediaRecorder?.requestData();
          debug("requestData()");
        } catch {
          // ignore
        }
        mediaRecorder?.stop();
      });

      // Guard against iOS returning an empty blob even after stop.
      if (!blob.size) {
        cleanup();
        throw new Error("Recorded audio was empty.");
      }

      cleanup();

      return {
        blob,
        mimeType: mimeType || blob.type || "audio/webm",
        durationMs,
      };
    },
    cancel: () => {
      debug("cancel()");
      if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
      chunks = [];
      cleanup();
    },
  };
}
