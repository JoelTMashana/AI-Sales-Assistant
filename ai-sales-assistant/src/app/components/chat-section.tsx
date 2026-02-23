import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import {
  MainContainer,
  ChatContainer,
  MessageList,
  Message,
  MessageInput,
  TypingIndicator,
} from "@chatscope/chat-ui-kit-react";
import ReactMarkdown from "react-markdown";
import { useRef, useEffect } from "react";
import { useAppStore } from "@/lib/store";


type ChatSectionProps = {
  isTyping: boolean;
  typingText: string;
  messages: { message: string; sender: string; hidden?: boolean }[];
  placeholderText: string;
  query: string;
  setQuery: (val: string) => void;
  sendChat: () => void;
  onClose?: () => void;
};

export const ChatSection = (props: ChatSectionProps) => {
  const { isTyping, typingText, messages, placeholderText, query, setQuery, sendChat } =
    props;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const setUserImage = useAppStore((s) => s.setUserImage);
  const scrollTrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollTrapRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      // Always keep scroll inside chat while cursor is over it
      e.preventDefault();
    };

    // Important: passive: false, otherwise preventDefault is ignored
    el.addEventListener("wheel", handleWheel as any, { passive: false });

    return () => {
      el.removeEventListener("wheel", handleWheel as any);
    };
  }, []);


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUserImage(file);
  };

  const handleCloseClick =
    props.onClose ??
    (() => {
      window.parent.postMessage({ type: "AI_ASSISTANT_CLOSE" }, "*");
    });

  return (
    <section className="w-full h-[calc(100dvh-5.5rem)] lg:h-screen flex flex-col justify-start lg:justify-center px-0 lg:px-4">
      {/* Wrapper is relative so X can sit ABOVE the card */}
      <div
        ref={scrollTrapRef}
        className="relative w-full h-full lg:h-[80vh] lg:max-h-[80vh]"
      >
          {/* Close button above top-right of card */}
          <button
            type="button"
            onClick={handleCloseClick}
            className="
              fixed top-4 right-4 z-50
              lg:absolute lg:-top-20 lg:right-4
              hidden lg:flex
              flex items-center justify-center
              w-8 h-8 rounded-full
              border border-neutral-200
              bg-white/95 text-neutral-500
              hover:bg-neutral-50 hover:text-neutral-900
              shadow-sm text-sm
              cursor-pointer
            "
          >
            ✕
          </button>
        {/* Rounded chat card */}
        <div className="w-full h-full rounded-3xl border border-neutral-200 bg-white/90 shadow-sm overflow-hidden">
          <MainContainer style={{ height: "100%", width: "100%" }}>
            <ChatContainer>
              <MessageList
                typingIndicator={
                  isTyping ? <TypingIndicator content={typingText} /> : null
                }
                autoScrollToBottom
              >
                {Array.isArray(messages) &&
                  messages
                    .filter((m) => !m.hidden)
                    .map((m, i) => {
                      const isLatest =
                        i === messages.length - 1 &&
                        (m.sender === "Shopping Assistant" ||
                          m.sender === "AI Assistant");
                      return (
                        <Message
                          key={i}
                          model={{
                            direction:
                              m.sender === "User" ? "outgoing" : "incoming",
                            position: "single",
                            message: m.message,
                            sender: m.sender,
                          }}
                        >
                          <Message.CustomContent>
                            <div
                              className={`markdown-compact text-gray-800 leading-snug ${
                                isLatest ? "fade-in-up" : ""
                              }`}
                            >
                              <ReactMarkdown>{m.message}</ReactMarkdown>
                            </div>
                          </Message.CustomContent>
                        </Message>
                      );
                    })}
              </MessageList>

              <MessageInput
                placeholder={placeholderText}
                value={query}
                onChange={(val) => setQuery(val)}
                onSend={sendChat}
                attachButton={true}
                sendButton={false}
                onAttachClick={() => fileInputRef.current?.click()}
                className="
                  !rounded-full
                  !border !border-neutral-200
                  !bg-white
                  !shadow-none
                  !mx-3 !mb-3
                "
              />
            </ChatContainer>
          </MainContainer>
        </div>

        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </section>
  );
};
