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



export async function POST(req: Request) {
    const { message, history = [], mode, productContext, viewedProducts = [], event } = await req.json();

    const llm = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.5 });
  
    const lastSearchResults: unknown[] = [];

    const searchProducts = createSearchProductsTool(lastSearchResults);

    const toolsByName = { searchProducts };

    const systemPrompt = basePrompt;

    // if (mode === "shop") {
    //   systemPrompt += recreateThisLookRestrictions;
    //   systemPrompt += occasionRestrictions;
    // }
    
    // if (mode === "recreate") {
    //   systemPrompt += recreateThisLookBlock;
    //   systemPrompt += occasionRestrictions;
    // }
    
    // if (mode === "occasion") {
    //   systemPrompt += occasionBlock;
    //   systemPrompt += recreateThisLookRestrictions;
    // }

    const systemMessages = [new SystemMessage(systemPrompt)];

    // Uncomment when implementing features related to click history

    // if (viewedProducts.length) {
    //   systemMessages.push(
    //     new SystemMessage(
    //       "Browsing context: the user has recently opened these products (most recent last):\n" +
    //         JSON.stringify(viewedProducts)
    //     )
    //   );
    // }

  if (productContext) {
    systemMessages.push(
      new SystemMessage(
        "The user currently has this product open on the PDP. " +
          "If they say 'this', 'it', or refer to the product without naming it, assume they mean this item.\n\n" +
          JSON.stringify(productContext)
      )
    );
  }

    const prior = history.map((m) =>
      m.sender === "User"
        ? new HumanMessage(m.message)
        : new AIMessage(m.message)
    );
    
    const firstTurn = [
      ...systemMessages,
      ...prior,
      new HumanMessage(message),
    ];

    const llmWithTools = llm.bindTools([searchProducts]);
    const aiMessage = await llmWithTools.invoke(firstTurn);
    

    const toolCalls = aiMessage.tool_calls ?? [];
    if (toolCalls.length === 0 && !productContext) {
      const reply = typeof aiMessage.content === "string" ? aiMessage.content : "OK";
      return NextResponse.json({ reply, results: lastSearchResults});
    }
    
    const toolMessages = [];
    for (const tc of aiMessage.tool_calls ?? []) {
      const name = tc.name as keyof typeof toolsByName;
      const toolMsg = await toolsByName[name].invoke(tc);
      toolMessages.push(toolMsg);
    }
  

    const aggregationInstruction = getAggregationInstruction(!!productContext);

    const secondTurn = [
      ...systemMessages,
      ...prior,
      new HumanMessage(message),
      aiMessage,
      ...toolMessages,
      new HumanMessage(aggregationInstruction),
    ];
    
    console.log('System Messages: ', ...systemMessages)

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

const getAggregationInstruction = (hasProductContext: boolean) => {
  if (hasProductContext) {
    return (
      "You are a fashion stylist in a modern UK streetwear store.\n" +
      "The user has just opened one product.\n\n" +
      "Write as if you're speaking out loud to them in person:\n" +
      "- 2–3 short sentences, max 45 words total.\n" +
      "- Do NOT start with the product name or 'These jeans/shoes/jackets'.\n" +
      "- Vary your structure: sometimes lead with fit, sometimes with vibe, sometimes with where they'd wear it.\n" +
      "- Avoid generic phrases like: 'perfect for', 'effortlessly', 'you’ll love', 'offers', 'ideal for', 'elevates the look'.\n" +
      "- Use concrete, visual language: how it sits on the body, how it feels, and what to wear it with.\n" +
      "- Include one specific styling suggestion (e.g. 'with black cargos and clean trainers').\n" +
      "- No bullet points, no greeting, no closing question unless the user actually asked one.\n"
    );
  }

  return (
    "Using the tool results above, reply in ≤40 words. " +
    "Do NOT call tools. Prioritise instructions given in the messages " +
    "marked with: *** Primary Rules."
  );
};


  