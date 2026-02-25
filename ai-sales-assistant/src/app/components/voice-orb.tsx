type VoiceOrbProps = {
  mode?: "idle" | "busy" | "speaking";
};

export const VoiceOrb = ({ mode = "idle" }: VoiceOrbProps) => {
  return (
    <div className="voice-orb-wrap">
      <div
        className={`voice-orb ${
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
