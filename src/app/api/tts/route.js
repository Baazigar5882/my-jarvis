export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const { text, prompt, voice = "Kore" } = body;

    const inputTranscript = text || prompt;

    if (!inputTranscript) {
      return new Response(
        JSON.stringify({ error: "Text or prompt input is required for TTS generation." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "GEMINI_API_KEY is not configured in .env.local" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${apiKey}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gemini-3.1-flash-tts-preview",
        input: inputTranscript,
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            { voice: voice }
          ]
        }
      })
    });

    const data = await res.json();

    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: data.error?.message || "Quota exceeded or API error.", isQuotaError: res.status === 429 }),
        { status: res.status, headers: { "Content-Type": "application/json" } }
      );
    }

    const audioStep = data.steps?.find(step => step.type === "model_output")
      ?.content?.find(item => item.type === "audio");

    const base64Audio = audioStep?.data || data.output_audio?.data;
    const mimeType = audioStep?.mime_type || data.output_audio?.mime_type || "audio/wav";

    if (!base64Audio) {
      return new Response(
        JSON.stringify({ error: "No audio stream returned from Gemini TTS." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        model: "gemini-3.1-flash-tts-preview",
        voice: voice,
        mimeType: mimeType,
        audioBase64: base64Audio,
        audioUrl: `data:${mimeType};base64,${base64Audio}`
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Internal audio processing error." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}