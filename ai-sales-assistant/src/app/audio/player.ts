// Audio playback queue and cancellation.
// TODO: Implement playback via Audio element or Web Audio.
export type PlaybackHandle = {
  stop: () => void;
};

export function playAudio(_audioUrl: string): PlaybackHandle {
  throw new Error("Not implemented");
}
