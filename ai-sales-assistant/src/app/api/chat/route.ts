import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { ChatMessageHistory } from "@langchain/community/stores/message/in_memory";
import { RunnableWithMessageHistory } from "@langchain/core/runnables";

const chatHistory = new ChatMessageHistory(); // in-memory for now

export async function POST(req: Request) {
  const { message } = await req.json();

  const model = new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7,
  });

  const prompt = ChatPromptTemplate.fromMessages([
    ["system", "You are a helpful assistant."],
    new MessagesPlaceholder("history"),
    ["human", "{input}"],
  ]);

  const chain = RunnableSequence.from([
    prompt,
    model
  ]);

  const withHistory = new RunnableWithMessageHistory({
    runnable: chain,
    getMessageHistory: async () => chatHistory,
    inputMessagesKey: "input",
    historyMessagesKey: "history",
  });

  const response = await withHistory.invoke(
    { input: message },
    { configurable: { sessionId: "test-session" } }
  );

  // Log to console (for your own test)
  console.log("User:", message);
  console.log("AI:", response.content);

  return NextResponse.json({ reply: response.content });
}
