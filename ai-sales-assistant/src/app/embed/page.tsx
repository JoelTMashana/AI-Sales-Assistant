import { LegacyAssistantHome } from "@/app/components/legacy-assistant-home";

export default function EmbedPage() {
  // Minimal wrapper so it behaves nicely in an iframe
  return (
    <div className="w-full h-screen overflow-hidden">
      <LegacyAssistantHome />
    </div>
  );
}
