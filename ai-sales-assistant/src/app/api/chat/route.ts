import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatMessageHistory } from "@langchain/community/stores/message/in_memory";
import { RunnableWithMessageHistory } from "@langchain/core/runnables";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage } from "@langchain/core/messages";

export async function POST(req: Request) {
  const { message } = await req.json();

  console.log('User message as received by backend: ', message);

  const llm = new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7,
  });

  let lastSearchResults: any[] = [];

  const searchProducts = tool(
    async ({ query }) => {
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
  
  const tools = [searchProducts];
  
  const llmWithTools = llm.bindTools(tools);

  const messages = [new HumanMessage(message)];
  
  const aiMessage = await llmWithTools.invoke(messages);
  
  
  messages.push(aiMessage);


  const toolsByName = {
    searchProducts: searchProducts
  };
  
  for (const toolCall of aiMessage.tool_calls) {
    const selectedTool = toolsByName[toolCall.name];
    const toolMessage = await selectedTool.invoke(toolCall);
    messages.push(toolMessage);
  }

  const finalResult = await llmWithTools.invoke(messages);
  
  const reply = typeof finalResult.content === "string" ? finalResult.content : "OK";

  console.log('Messages: ', messages);
 
  return NextResponse.json({ reply, results: lastSearchResults });
}
