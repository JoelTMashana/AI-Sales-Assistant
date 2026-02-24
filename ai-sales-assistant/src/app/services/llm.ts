// LLM request wrapper.
export async function getAssistantReply(text: string): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: text,
      history: [],
      mode: "search",
      productContext: null,
      viewedProducts: [],
      event: "voice_message",
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || "Failed to get assistant reply.");
  }

  const data = await res.json();
  return data.reply ?? "";
}
