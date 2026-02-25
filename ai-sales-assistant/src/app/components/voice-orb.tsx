type VoiceOrbProps = {
  mode?: "idle" | "busy" | "speaking";
  awakeningState?: "dormant" | "awakening" | "done";
};

export const VoiceOrb = ({
  mode = "idle",
  awakeningState = "done",
}: VoiceOrbProps) => {
  const isDormant = awakeningState === "dormant";
  const isAwakening = awakeningState === "awakening";
  return (
    <div className="voice-orb-wrap">
      <div
        className={`voice-orb ${
          isDormant
            ? "voice-orb--dormant"
            : isAwakening
            ? "voice-orb--awakening"
            : ""
        } ${
          mode === "speaking"
            ? "voice-orb--speaking"
            : mode === "busy"
            ? "voice-orb--busy"
            : ""
        }`}
        aria-hidden="true"
      >
        <span
          className={`voice-orb__fast-pulse ${
            mode === "speaking" ? "is-active" : ""
          }`}
        />
      </div>
    </div>
  );
};
