// Audio playback queue and cancellation.
// TODO: Implement playback via Audio element or Web Audio.
export type PlaybackHandle = {
  stop: () => void;
};

type PlayAudioOptions = {
  onEnded?: () => void;
};

export function playAudio(audioUrl: string, options: PlayAudioOptions = {}): PlaybackHandle {
  const audio = new Audio(audioUrl);
  const handleEnded = () => {
    options.onEnded?.();
    URL.revokeObjectURL(audioUrl);
  };

  audio.addEventListener("ended", handleEnded);
  audio.play().catch(() => {
    handleEnded();
  });

  return {
    stop: () => {
      audio.pause();
      audio.currentTime = 0;
      audio.removeEventListener("ended", handleEnded);
      URL.revokeObjectURL(audioUrl);
    },
  };
}
