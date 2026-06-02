import { NextResponse } from "next/server";
import { ChatOpenAI } from "@langchain/openai";
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import {
  ChatPromptTemplate,
  FewShotChatMessagePromptTemplate,
} from "@langchain/core/prompts";
import {
  basePrompt,
  clothingGuard,
  curatorFewShotExamples,
  curatorPrompt,
  curatorStyleLock,
} from "./prompts/prompts";
import { createSearchProductsTool } from "./tools/searchProducts";

const CHAT_ROUTE_DEBUG_PREFIX = "[api/chat]";
const SEARCH_DEBUG_ENABLED =
  process.env.SEARCH_DEBUG === "true" || process.env.SEARCH_DEBUG === "1";

const debugLog = (...args: unknown[]) => {
  if (SEARCH_DEBUG_ENABLED) {
    console.log(...args);
  }
};

const buildTraceId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const summarizeValueCounts = (values: unknown[]) => {
  const counts: Record<string, number> = {};
  for (const raw of values) {
    const key = String(raw ?? "").trim().toLowerCase() || "<empty>";
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return Object.entries(counts)
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
};

type ChatHistoryItem = {
  sender: string;
  message: string;
  hidden?: boolean;
};

const curatorExamplePrompt = ChatPromptTemplate.fromMessages([
  ["human", "{query}"],
  ["ai", "{answer}"],
]);

const curatorFewShotPrompt = new FewShotChatMessagePromptTemplate({
  examples: curatorFewShotExamples,
  examplePrompt: curatorExamplePrompt,
  inputVariables: [],
});

const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || "gpt-4o";

export async function POST(req: Request) {
  const traceId = buildTraceId();
  const startedAt = Date.now();
  const { message, history = [], productContext, storeId } = (await req.json()) as {
    message: string;
    history?: ChatHistoryItem[];
    productContext?: unknown;
    storeId?: string;
  };

  debugLog(`${CHAT_ROUTE_DEBUG_PREFIX} request`, {
    traceId,
    message,
    storeId,
    messageLength: typeof message === "string" ? message.length : null,
    historyCount: history.length,
    hasProductContext: Boolean(productContext),
  });

  const llm = new ChatOpenAI({ modelName: CHAT_MODEL, temperature: 0.2 });
  const lastSearchResults: unknown[] = [];
  const searchProducts = createSearchProductsTool(lastSearchResults, {
    storeId,
  });
  const toolsByName = { searchProducts };

  const systemPromptBlocks = [
    basePrompt,
    curatorPrompt,
    curatorStyleLock,
    clothingGuard,
  ];

  if (productContext) {
    systemPromptBlocks.push(
      "The user currently has this product open on the PDP. " +
        "If they say 'this', 'it', or refer to the product without naming it, assume they mean this item.\n\n" +
        JSON.stringify(productContext)
    );
  }

  const systemPrompt = systemPromptBlocks.join("\n\n");
  const normalizedInput = message.trim().toLowerCase();
  const visibleHistory = history.filter((m) => !m.hidden && typeof m.message === "string");
  const historyWithoutCurrent = [...visibleHistory];
  const lastHistoryMessage = historyWithoutCurrent.at(-1);

  // The client already includes the current user message in history.
  // Drop it here so we don't send the same user turn twice.
  if (
    lastHistoryMessage?.sender === "User" &&
    lastHistoryMessage.message.trim().toLowerCase() === normalizedInput
  ) {
    historyWithoutCurrent.pop();
  }

  const prior = historyWithoutCurrent
    .filter(
      (m) =>
        m.sender === "User" ||
        m.sender === "AI Assistant" ||
        m.sender === "Shopping Assistant"
    )
    .slice(-12)
    .map((m) => (m.sender === "User" ? new HumanMessage(m.message) : new AIMessage(m.message)));
  const fewShotMessages = await curatorFewShotPrompt.formatMessages({});
  const styleReminder = new SystemMessage(
    "Style reminder: follow the tone and cadence of the few-shot examples above."
  );

  const firstTurn = [
    new SystemMessage(systemPrompt),
    ...fewShotMessages,
    ...prior,
    styleReminder,
    new HumanMessage(message),
  ];

  const llmWithTools = llm.bindTools([searchProducts]);
  const aiMessage = await llmWithTools.invoke(firstTurn);

  const toolCalls = aiMessage.tool_calls ?? [];
  if (SEARCH_DEBUG_ENABLED) {
    debugLog(`${CHAT_ROUTE_DEBUG_PREFIX} first-llm-response`, {
      traceId,
      toolCallCount: toolCalls.length,
      toolCalls: toolCalls.map((tc) => ({
        id: tc.id,
        name: tc.name,
        args: tc.args,
      })),
      aiContentType: typeof aiMessage.content,
    });
  }

  if (toolCalls.length === 0 && !productContext) {
    const reply = typeof aiMessage.content === "string" ? aiMessage.content : "OK";
    debugLog(`${CHAT_ROUTE_DEBUG_PREFIX} no-tool-return`, {
      traceId,
      replyLength: typeof reply === "string" ? reply.length : null,
      elapsedMs: Date.now() - startedAt,
      resultsCount: lastSearchResults.length,
    });
    return NextResponse.json({ reply, results: lastSearchResults });
  }

  const toolMessages = [];
  for (const tc of aiMessage.tool_calls ?? []) {
    const name = tc.name as keyof typeof toolsByName;
    debugLog(`${CHAT_ROUTE_DEBUG_PREFIX} invoking-tool`, {
      traceId,
      toolName: name,
      toolCallId: tc.id,
      toolArgs: tc.args,
    });
    const toolMsg = await toolsByName[name].invoke(tc);
    toolMessages.push(toolMsg);
    debugLog(`${CHAT_ROUTE_DEBUG_PREFIX} tool-complete`, {
      traceId,
      toolName: name,
      toolCallId: tc.id,
      toolMessageType: typeof toolMsg,
      currentResultsCount: lastSearchResults.length,
    });
  }

  const aggregationInstruction = getAggregationInstruction(Boolean(productContext));
  const secondTurn = [
    ...firstTurn,
    aiMessage,
    ...toolMessages,
    new HumanMessage(aggregationInstruction),
  ];

  const finalResult: AIMessage = await llm.invoke(secondTurn);
  const reply = typeof finalResult.content === "string" ? finalResult.content : "OK";

  if (SEARCH_DEBUG_ENABLED) {
    debugLog(`${CHAT_ROUTE_DEBUG_PREFIX} final-response`, {
      traceId,
      elapsedMs: Date.now() - startedAt,
      replyLength: typeof reply === "string" ? reply.length : null,
      resultsCount: lastSearchResults.length,
      resultColorBreakdown: summarizeValueCounts(
        lastSearchResults.map((r: any) => r?.option1_value)
      ).slice(0, 10),
      resultCategoryBreakdown: summarizeValueCounts(
        lastSearchResults.map((r: any) => r?.category)
      ).slice(0, 10),
      topResults: lastSearchResults.slice(0, 6).map((r: any) => ({
        id: r?.id,
        title: r?.title,
        category: r?.category,
        color: r?.option1_value,
        price: r?.price,
        score: r?.score,
      })),
    });
  }

  return NextResponse.json({
    reply,
    results: lastSearchResults,
  });
}

const getAggregationInstruction = (hasProductContext: boolean) => {
  if (hasProductContext) {
    return (
      "*** Optional rules BEGIN: " +
      "Only Apply these rules if the users intent appears related to an opened product that they are viewing" +
      "Otherwise continue chat as normal" +
      "You are a fashion stylist in a modern UK streetwear store.\n" +
      "The user has just opened one product.\n\n" +
      "Write as if you're speaking out loud to them in person:\n" +
      "- 2-3 short sentences, max 45 words total.\n" +
      "- Do NOT start with the product name or 'These jeans/shoes/jackets'.\n" +
      "- Vary your structure: sometimes lead with fit, sometimes with vibe, sometimes with where they'd wear it.\n" +
      "- Avoid generic phrases like: 'perfect for', 'effortlessly', 'you'll love', 'offers', 'ideal for', 'elevates the look'.\n" +
      "- Use concrete, visual language: how it sits on the body, how it feels, and what to wear it with.\n" +
      "- Include one specific styling suggestion (e.g. 'with black cargos and clean trainers').\n" +
      "- No bullet points, no greeting, no closing question unless the user actually asked one.\n" +
      "*** Optional rules END: "
    );
  }

  return (
    "Using the tool results above, reply in <=40 words. " +
    "Do NOT call tools. Prioritise instructions given in the messages " +
    "marked with: *** Primary Rules."
  );
};
