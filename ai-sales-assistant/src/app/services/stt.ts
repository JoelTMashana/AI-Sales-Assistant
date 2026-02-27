// Speech-to-text service wrapper.
const extensionByMime: Record<string, string> = {
  "audio/webm": "webm",
  "audio/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/ogg": "oga",
  "audio/oga": "oga",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
};

export async function transcribeAudio(
  audio: Blob,
  mimeType?: string
): Promise<string> {
  // Normalize mime type so the filename extension matches what the API expects.
  const rawType = (mimeType || audio.type || "").trim();
  const normalizedType = rawType.split(";")[0] || "audio/webm";
  const ext =
    normalizedType === "audio/mp4"
      ? "m4a"
      : extensionByMime[normalizedType] ||
        normalizedType.split("/")[1] ||
        "webm";
  const formData = new FormData();
  formData.append("file", audio, `speech.${ext}`);

  const res = await fetch("/api/stt", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || "Failed to transcribe audio.");
  }

  const data = await res.json();
  return data.text ?? "";
}
