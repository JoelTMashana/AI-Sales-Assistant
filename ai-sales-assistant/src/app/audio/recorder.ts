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
  throw new Error("Not implemented");
}
