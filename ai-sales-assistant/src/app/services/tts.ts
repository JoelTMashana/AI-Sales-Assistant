// Text-to-speech service wrapper.
export async function synthesizeSpeech(text: string): Promise<Blob> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || "Failed to synthesize speech.");
  }

  return await res.blob();
}
