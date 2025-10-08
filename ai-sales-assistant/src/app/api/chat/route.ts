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
//   const { message } = await req.json();

  const llm = new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7,
  });

  const addTool = tool(
    async ({ a, b }) => {
      return a + b;
    },
    {
      name: "add",
      schema: z.object({
        a: z.number(),
        b: z.number(),
      }),
      description: "Adds a and b.",
    }
  );
  
  const multiplyTool = tool(
    async ({ a, b }) => {
      return a * b;
    },
    {
      name: "multiply",
      schema: z.object({
        a: z.number(),
        b: z.number(),
      }),
      description: "Multiplies a and b.",
    }
  );

  const searchProducts = tool(
    async ({ query }) => {
      const res = await fetch("http://localhost:3000/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      return JSON.stringify(data); 
    },
    {
      name: "searchProducts",
      description: "Search for clothing when the user expresses shopping intent.",
      schema: z.object({ query: z.string().describe("Concise search text, e.g. 'black hoodies'") }),
    }
  );
  
  const tools = [addTool, multiplyTool, searchProducts];
  
  const llmWithTools = llm.bindTools(tools);

  const messages = [new HumanMessage("Do you have any summery clothes in store?")];
  
  const aiMessage = await llmWithTools.invoke(messages);
  
  console.log(aiMessage);
  
  messages.push(aiMessage);


  const toolsByName = {
    add: addTool,
    multiply: multiplyTool,
    searchProducts: searchProducts
  };
  
  for (const toolCall of aiMessage.tool_calls) {
    const selectedTool = toolsByName[toolCall.name];
    const toolMessage = await selectedTool.invoke(toolCall);
    messages.push(toolMessage);
  }

  const finalResult = await llmWithTools.invoke(messages);

  console.log(finalResult);

  return new Response(JSON.stringify({ reply: finalResult }), {
    headers: { "Content-Type": "application/json" },
  });
}
