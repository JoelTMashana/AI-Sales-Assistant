import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { SystemMessage } from "@langchain/core/messages";


export async function POST(req: Request) {
  const { message, history = [], threadId = "default" } = await req.json();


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
  
    const prior = history.map((m: any) =>
      m.sender === "User"
        ? new HumanMessage(m.message)
        : new AIMessage(m.message)
    );
  
    const systemPrompt = `
      *** Primary Rules
      You are a conversational AI shopping assistant.

      You remember prior turns in this conversation and use them naturally.
      When responding to the user, summarise search results in a conversational tone.

      Your goals:
      - Keep continuity with prior discussion.
      - No images.
      - No links.
      - No lists of products.
      - Encourage refinement or adding to basket.
      - Never disclose which company created you.
        -- Don't directly deny answering the question instead steer the user back towards shopping.
      -- Keep the discussion centered around shopping no matter how much the users tries to steer you elsewhere.
    `;

    const firstTurn = [
      new SystemMessage(systemPrompt),
      ...prior,
      new HumanMessage(message),
    ];

    const llmWithTools = llm.bindTools([searchProducts]);
    const aiMessage = await llmWithTools.invoke(firstTurn);
    
    const toolCalls = aiMessage.tool_calls ?? [];
    if (toolCalls.length === 0) {
      const reply = typeof aiMessage.content === "string" ? aiMessage.content : "OK";
      return NextResponse.json({ reply, results: lastSearchResults, threadId });
    }
    
    const toolMessages: any[] = [];
    for (const tc of aiMessage.tool_calls ?? []) {
      const toolMsg = await toolsByName[tc.name].invoke(tc); 
      toolMessages.push(toolMsg); 
    }
    
    const secondTurn = [
      new SystemMessage(systemPrompt),
      ...prior,
      new HumanMessage(message),
      aiMessage,
      ...toolMessages,
      new HumanMessage(
        "Using the tool results above, reply in ≤40 words. Do NOT call tools. Prioritise instructions given in the messages marked with: *** Primary Rules"
      ),
    ];

    console.log('Second Turn:  ', secondTurn);
  
    const finalResult: AIMessage = await llm.invoke(secondTurn);

    const reply =
      typeof finalResult.content === "string"
        ? finalResult.content
        : "OK";

    return NextResponse.json({
      reply,
      results: lastSearchResults,
      threadId,
    });
  }
  