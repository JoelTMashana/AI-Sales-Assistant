import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { ChatMessageHistory } from "@langchain/community/stores/message/in_memory";

const histories = new Map<string, ChatMessageHistory>();

const getHistory = (threadId: string) => {
  if (!histories.has(threadId)) histories.set(threadId, new ChatMessageHistory());
  return histories.get(threadId)!;
}

export async function POST(req: Request) {
    const { message, threadId = "default" } = await req.json();

   console.log('Message');

    const history = getHistory(threadId);
  
    const llm = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.7 });
  
    let lastSearchResults: any[] = [];
  
    const searchProducts = tool(
      async ({ query }) => {
        // Better: call a shared function instead of HTTP - do that at some point
        const res = await fetch("http://localhost:3000/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query }),
        });
        const data = await res.json();
        lastSearchResults = data.results || [];
        return JSON.stringify(data);
      },
      {
        name: "searchProducts",
        description: "Search for clothing when the user expresses shopping intent.",
        schema: z.object({ query: z.string().describe("Concise search text, e.g. 'black hoodies'") }),
      }
    );
  
    const toolsByName = { searchProducts };
  
    const prior = await history.getMessages();
    await history.addUserMessage(message);
    const firstTurn = [...prior, new HumanMessage(message)];
  
    const llmWithTools = llm.bindTools([searchProducts]);
    const aiMessage = await llmWithTools.invoke(firstTurn);
    await history.addMessage(aiMessage as AIMessage);
  
    for (const tc of aiMessage.tool_calls ?? []) {
      const toolMsg = await toolsByName[tc.name].invoke(tc);
      await history.addMessage(toolMsg);        
    }
  
    const secondTurn = await history.getMessages(); 
    const finalResult = await llmWithTools.invoke(secondTurn);
  
    const reply = typeof finalResult.content === "string" ? finalResult.content : "OK";
    await history.addAIMessage(reply); 

    return NextResponse.json({ reply: reply, results: lastSearchResults, threadId: threadId });
  }
  