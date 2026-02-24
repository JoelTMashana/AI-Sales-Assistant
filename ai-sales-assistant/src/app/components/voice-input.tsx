export const VoiceInput = () => {
  return (
    <div className="voice-mic-wrap">
      <button
        type="button"
        className="
          voice-mic
          inline-flex items-center justify-center
          rounded-full
          border border-neutral-200
          shadow-sm
          bg-white
          text-neutral-800
          hover:bg-neutral-50
          active:scale-[0.98]
        "
        aria-label="Hold to talk"
      >
        <svg viewBox="0 0 24 24" className="w-8 h-8" fill="currentColor">
          <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V18H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-2.1a5 5 0 0 0 4-4.9z" />
        </svg>
      </button>
      <p className="text-sm text-neutral-500">Hold to talk</p>
    </div>
  );
};
