import { VoiceInput } from "./voice-input";
import { VoiceOrb } from "./voice-orb";

type VoicePanelProps = {
  onTranscript?: (text: string) => void;
};

export const VoicePanel = ({ onTranscript }: VoicePanelProps) => {
  return (
    <section className="w-full h-[calc(100dvh-5.5rem)] min-[1400px]:h-screen flex flex-col justify-start min-[1400px]:justify-center px-0 min-[1400px]:px-4">
      <div className="relative w-full h-full min-[1400px]:h-[80vh] min-[1400px]:max-h-[80vh]">
        <div className="w-full h-full rounded-b-3xl rounded-t-none min-[1400px]:rounded-3xl border border-neutral-200 bg-white/90 shadow-sm overflow-hidden">
          <div className="w-full h-full relative px-6 pt-16 pb-12">
            <VoiceOrb />
            <VoiceInput onTranscript={onTranscript} />
          </div>
        </div>
      </div>
    </section>
  );
};
