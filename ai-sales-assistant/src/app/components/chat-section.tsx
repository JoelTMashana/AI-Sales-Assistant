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
import { useRef } from "react";
import { useAppStore } from "@/lib/store"; // adjust path

type ChatSectionProps = {
  isTyping: boolean;
  typingText: string;
  messages: { message: string; sender: string; hidden?: boolean }[];
  placeholderText: string;
  query: string;
  setQuery: (val: string) => void;
  sendChat: () => void;
};

export const ChatSection = (props: ChatSectionProps) => {
  const {isTyping, typingText, messages, placeholderText, query, setQuery, sendChat } = props;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const setUserImage = useAppStore((s) => s.setUserImage);


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUserImage(file); // store globally
      console.log("Selected image:", file);
    }
  };

  return (
    <section className="w-[25%] h-screen flex flex-col justify-center px-4">
      {/* Rounded chat card */}
      <div className="relative w-full h-[80vh] max-h-[80vh] rounded-3xl border border-neutral-200 bg-white/90 shadow-sm overflow-hidden">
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

            {/* Pill-shaped input */}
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

        {/* Hidden file input triggered by the attach button */}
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
