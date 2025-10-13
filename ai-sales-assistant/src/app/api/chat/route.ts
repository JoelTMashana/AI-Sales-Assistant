import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { ChatMessageHistory } from "@langchain/community/stores/message/in_memory";
import { SystemMessage } from "@langchain/core/messages";


const histories = new Map<string, ChatMessageHistory>();

const getHistory = (threadId: string) => {
  if (!histories.has(threadId)) histories.set(threadId, new ChatMessageHistory());
  return histories.get(threadId)!;
}

export async function POST(req: Request) {
    const { message, threadId = "default" } = await req.json();

   console.log('Message');

    const history = getHistory(threadId);
  
    const llm = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.5 });
  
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

    const systemPrompt = `
      You are a concise conversational AI shopping assistant.

      You have access to a tool named "searchProducts".

      When you use this tool and receive results, your response should:
      - Summarise briefly how well the results match the user’s request.
      - Mention at most the top 2–3 products or a general category fit.
      - Never include images, image URLs or long itemised lists.
      - Avoid repeating product descriptions verbatim.
      - Encourage the user to refine their search or show interest in specific items.
      - Once user interest is clear, encourage adding that item to the basket by clicking the basket icon.
      - Use the message history to ensure your response are contextualised to the conversation.
      Keep your response under 40 words.
    `;

    const firstTurn = [
      new SystemMessage(systemPrompt),
      ...prior,
      new HumanMessage(message),
    ];


    const llmWithTools = llm.bindTools([searchProducts]);
    const aiMessage = await llmWithTools.invoke(firstTurn);
    await history.addMessage(aiMessage as AIMessage);
  
    for (const tc of aiMessage.tool_calls ?? []) {
      const toolMsg = await toolsByName[tc.name].invoke(tc);
      await history.addMessage(toolMsg);        
    }
  
    const secondTurn = [
      new SystemMessage(systemPrompt),
      ...await history.getMessages()
    ];

    const finalResult = await llmWithTools.invoke(secondTurn);
  
    const reply = typeof finalResult.content === "string" ? finalResult.content : "OK";
    await history.addAIMessage(reply); 


    return NextResponse.json({ reply: reply, results: lastSearchResults, threadId: threadId });
  }
  