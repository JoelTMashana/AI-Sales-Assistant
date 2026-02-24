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

export function createVoiceFlow(): VoiceFlow {
  throw new Error("Not implemented");
}
