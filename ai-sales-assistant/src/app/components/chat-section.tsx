import "@chatscope/chat-ui-kit-styles/dist/default/styles.min.css";
import {
  MainContainer,
  ChatContainer,
  MessageList,
  Message,
  MessageInput,
  TypingIndicator 
} from "@chatscope/chat-ui-kit-react";
import ReactMarkdown from "react-markdown";


type ChatSectionProps = {
  mode: "shop" | "recreate" | "occasion";
  setMode: (mode: "shop" | "recreate" | "occasion") => void;
  isTyping: boolean;
  typingText: string;
  messages: { message: string; sender: string; hidden?: boolean }[];
  placeholderText: string;
  query: string;
  setQuery: (val: string) => void;
  sendChat: () => void;
};

export const ChatSection = ({
  mode,
  setMode,
  isTyping,
  typingText,
  messages,
  placeholderText,
  query,
  setQuery,
  sendChat,
}: ChatSectionProps) => {

    console.log('Messages type of ', typeof messages);
    return (
        <section className="w-[25%] flex flex-col h-screen">

        <div className="z-10 ml-6 mt-17">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "shop" | "recreate" | "occasion")}
            className="text-xs rounded-md border px-2 py-1 bg-white"
          >
            <option value="shop">Shop</option>
            <option value="recreate">Recreate</option>
            <option value="occasion">Occasion</option>
          </select>
        </div>

        <div style={{ position: "relative", height: "100%", width: "100%" }}>
          <MainContainer>
            <ChatContainer>         
            <MessageList
              typingIndicator={
                isTyping ? <TypingIndicator content={typingText} /> : null
              }
              autoScrollToBottom
            >
              { Array.isArray(messages) &&
                messages
                .filter((m) => !m.hidden)
                .map((m, i) => {
                const isLatest =
                i === messages.length - 1 &&
                (m.sender === "Shopping Assistant" || m.sender === "AI Assistant");
                return (
                  <Message key={i} 
                    model={{
                      direction: m.sender === "User" ? "outgoing" : "incoming",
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
                attachButton={false}
                sendButton={false}
              />
            </ChatContainer>
          </MainContainer>
        </div>
      </section>
    );
}