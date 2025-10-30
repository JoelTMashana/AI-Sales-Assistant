import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { SystemMessage } from "@langchain/core/messages";
import { 
  basePrompt, 
  recreateThisLookBlock, 
  occasionBlock, 
  recreateThisLookRestrictions,
  occasionRestrictions 
} from "./prompts/prompts";

let systemPrompt = basePrompt;


export async function POST(req: Request) {
  const { message, history = [], mode } = await req.json();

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
        description: "Search for clothing items relevant to the user's intent, including direct products or complementary outfit pieces.",
        schema: z.object({ query: z.string().describe(
          "Natural-language shopping query, e.g. 'black hoodies', 'smart casual summer outfits', or 'clothes that go well with beige chinos'."
        ) }),
      }
    );
  
    const toolsByName = { searchProducts };
  
    const prior = history.map((m: any) =>
      m.sender === "User"
        ? new HumanMessage(m.message)
        : new AIMessage(m.message)
    );
    
    console.log('Mode: ', mode);

    if (mode === "shop") {
      systemPrompt += recreateThisLookRestrictions;
      systemPrompt += occasionRestrictions;
    }
    
    if (mode === "recreate") {
      systemPrompt += recreateThisLookBlock;
      systemPrompt += occasionRestrictions;
    }
    
    if (mode === "occasion") {
      systemPrompt += occasionBlock;
      systemPrompt += recreateThisLookRestrictions;
    }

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
      return NextResponse.json({ reply, results: lastSearchResults});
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
  
    const finalResult: AIMessage = await llm.invoke(secondTurn);

    const reply =
      typeof finalResult.content === "string"
        ? finalResult.content
        : "OK";

    return NextResponse.json({
      reply,
      results: lastSearchResults
    });
  }
  