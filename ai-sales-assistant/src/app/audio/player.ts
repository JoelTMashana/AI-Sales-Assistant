// Audio playback queue and cancellation.
// TODO: Implement playback via Audio element or Web Audio.
export type PlaybackHandle = {
  stop: () => void;
};

type PlayAudioOptions = {
  onEnded?: () => void;
  onPlay?: () => void;
  onError?: (error?: unknown) => void;
};

export function playAudio(
  audioUrl: string,
  options: PlayAudioOptions = {}
): PlaybackHandle {
  const audio = new Audio(audioUrl);
  const handleEnded = () => {
    options.onEnded?.();
    URL.revokeObjectURL(audioUrl);
  };

  const handlePlay = () => {
    console.log("[voice][player] playing");
    options.onPlay?.();
  };

  const handleError = () => {
    const mediaError = audio.error;
    const code = mediaError?.code;
    const message = code
      ? `Audio playback failed (code ${code}).`
      : "Audio playback failed.";
    console.log("[voice][player] error", { code });
    options.onError?.(new Error(message));
    URL.revokeObjectURL(audioUrl);
  };

  audio.addEventListener("playing", handlePlay);
  audio.addEventListener("ended", handleEnded);
  audio.addEventListener("error", handleError);
  audio.play().catch((err) => {
    console.log("[voice][player] play() failed", err);
    options.onError?.(err);
    handleEnded();
  });

  return {
    stop: () => {
      audio.pause();
      audio.currentTime = 0;
      audio.removeEventListener("playing", handlePlay);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      URL.revokeObjectURL(audioUrl);
    },
  };
}
