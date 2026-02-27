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

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("audio/")) {
    const message = await res.text();
    const details = message ? ` ${message}` : "";
    throw new Error(
      `TTS response was not audio (content-type: ${contentType}).${details}`
    );
  }

  const blob = await res.blob();
  if (!blob.size) {
    throw new Error("TTS returned empty audio.");
  }

  return blob;
}
