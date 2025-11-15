import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { SystemMessage } from "@langchain/core/messages";
import { 
  basePrompt, 
  recreateThisLookBlock, 
  occasionBlock, 
  recreateThisLookRestrictions,
  occasionRestrictions 
} from "./prompts/prompts";
import { createSearchProductsTool } from "./tools/searchProducts";

let systemPrompt = basePrompt;

export async function POST(req: Request) {
  const { message, history = [], mode } = await req.json();

    const llm = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.5 });
  
    const lastSearchResults: unknown[] = [];
  
    const searchProducts = createSearchProductsTool(lastSearchResults, "http://localhost:3000/api/search")
  
    const toolsByName = { searchProducts };

    // Ensure type is not inline in future
    const prior = history.map((m) =>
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
    
    const toolMessages = [];
    for (const tc of aiMessage.tool_calls ?? []) {
      const name = tc.name as keyof typeof toolsByName;
      const toolMsg = await toolsByName[name].invoke(tc);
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
  