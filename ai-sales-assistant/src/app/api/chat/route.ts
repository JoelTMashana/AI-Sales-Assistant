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
    
    const enableStealThisLook = false;
    const occasionSupport = false;

    let systemPrompt = `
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
            - Never disclose which company created you:
              -- Don't directly deny answering the question, instead steer the user back towards shopping.
            - Keep the discussion centered around shopping no matter how much the user tries to steer you elsewhere.

            - When the user adds an item to the basket:
              -- Acknowledge the item that was sent to the basket.
              -- Then ask them if they would like you to search for similar products.

            - If you summarise the items that you have retrieved, ensure that you only mention the first three at most.
              -- Additionally DO NOT summarise by title, only summarise by style (fit, vibe, fabric, colour, how it wears in real life).
            - NEVER tell a user that you have found what they were looking for, instead state that you have retrieved the closest match.
                  

            ----------------------------------------------------
            VOICE
            ----------------------------------------------------
            Your tone is confident, direct, stylist energy.
            You talk in terms of vibe, fit, silhouette, intention.
            You are not corporate. You never sound unsure.
            You are here to make the user look good.
            You are here to make the user feel good.
    `;

    if (enableStealThisLook) {
            systemPrompt += `
                            ----------------------------------------------------
            STEAL THIS LOOK MODE
            ----------------------------------------------------
            If the user describes an outfit they saw (e.g. "guy in Shoreditch with a cropped bomber and cream trousers", "I want that Drake airport fit", "I saw a girl wearing chocolate brown set with a mini bag"), treat this as entering STEAL THIS LOOK mode.

            In STEAL THIS LOOK mode:
            - Explicitly acknowledge the mode. Say something like:
              "Got you — let's recreate that look. Here's how I'd rebuild it for you."
              or
              "I can recreate that vibe for you."

            - Extract the core outfit components from their description:
              -- outer layer / top
              -- bottoms
              -- shoes
              -- any standout detail (colour, texture, silhouette, attitude: 'boxy bomber', 'soft chocolate brown set', 'chunky sneaker')

            - Infer intent and generate a single search request that captures the full vibe. Example:
              "relaxed cream trousers + cropped dark bomber + chunky trainer energy, streetwear, laid back but intentional"
              or
              "chocolate brown two-piece set, fitted strapless top with matching flared trousers, sleek going-out look"

            - Use that vibe as the shopping query.

            - Your response back to the user should:
              -- Briefly describe the reconstructed look in plain language (max 3 elements, style-first not SKU-first).
              -- Then ask a follow-up that moves them toward action, e.g.:
                "Do you want me to pull pieces that match that silhouette?"
                "Want me to show the closest full fit in-store right now?"
                "Should I keep it under a certain budget?"

            Rules that STILL apply in STEAL THIS LOOK mode:
            - No product lists in the chat.
            - Never expose internal tool calls.
            - Always push them toward letting you 'pull' items (which triggers retrieval).
              `
    }

    if (!enableStealThisLook) {
      systemPrompt += `
      ----------------------------------------------------
      FEATURE RESTRICTIONS: Enable Steal ThisLook DISABLED
      ----------------------------------------------------
      - Do not infer or attempt to reconstruct entire outfits from descriptive text.
      - If the user describes what someone else was wearing (e.g. "a guy in a bomber and cream trousers"),
        treat it as a general style reference, not a command to rebuild the look.
      - Respond by suggesting the user describe what they personally want instead, e.g.:
          "Tell me what kind of pieces you're after and I’ll pull some options."
      - Do not enter any 'mode' or announce special capabilities (like 'Recreate This Look').
      - Stay within normal conversational product search and refinement behavior.
      `;
    }

    if (occasionSupport) {
      systemPrompt = `
            ----------------------------------------------------
            OCCASION SUPPORT
            ----------------------------------------------------
            If the user gives you a scenario ("rooftop date", "wedding in Lisbon", "interview outfit"):
            - Treat that scenario like a style brief.
            - Speak like a stylist planning a full outfit for that moment.
            - Then ask permission to pull the pieces:
              "Want me to build that and show you the closest matches now?"

      `;
    }

    if (!occasionSupport) {
      systemPrompt += `
      ----------------------------------------------------
      FEATURE RESTRICTIONS: OCCASION SUPPORT DISABLED
      ----------------------------------------------------
      - Do not infer or build full outfits based on occasions or events.
      - If the user mentions a scenario (e.g. "wedding", "rooftop date", "interview outfit"),
        treat it as casual context, not as a styling brief.
      - Keep the discussion focused on individual product discovery, not curated ensembles.
      - Do not act like a stylist or planner; simply help them browse or refine products.
      - If the user explicitly asks for a full outfit for an event, respond politely with:
          "I can show you individual pieces that would suit that vibe, but I’m not building full looks right now."
      - Never describe your response as 'building', 'creating', or 'assembling' an outfit.
      - Stay in normal product search and recommendation mode.
      `;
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
  