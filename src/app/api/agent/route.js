export const runtime = "nodejs";

export async function POST(request) {
  try {
    const body = await request.json();
    const { prompt, brokenCode, errorMessage, userPrompt } = body;
    const apiKey = process.env.GEMINI_API_KEY;

    // Build instruction prompt for Antigravity repair if repair parameters are present
    let finalPrompt = prompt;
    if (brokenCode || errorMessage) {
      finalPrompt = `You are Antigravity, an autonomous QA & Repair Agent.
Fix the provided HTML/JS widget code that threw an error or rendered blank.
Ensure all external API fetches use '/api/proxy?url=' + encodeURIComponent('...') if needed.

UNIVERSAL HTML WIDGET ARCHITECTURE DIRECTIVES:
1. CONTAINER RESPONSIBILITY: Root element must use 'width: 100%', 'max-width: 100%', and 'box-sizing: border-box'. Never use hardcoded pixel widths/heights (e.g., use 'width: 100%; max-width: 320px;' for compact cards).
2. CALCULATORS & GRID WIDGETS: Always use standard CSS Grid for keypads: 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;'. Buttons must use fluid padding or percentage heights so they never collapse into a single vertical column on small screens.
3. CLOCKS, GAUGES & SVGS: All SVG circles must use 'viewBox="0 0 100 100"' with centered coordinates (cx="50" cy="50" r="45"). Hands must rotate relative to transform-origin: center / (50px, 50px). SVGs must use 'width: 100%; height: auto; max-height: 280px; aspect-ratio: 1 / 1;'.
4. SCENERY & BACKGROUND IMAGES: When asked for background imagery (e.g., rising sun, scenery, gradients), use clean Unsplash source URLs via standard CSS background properties with dark/glassmorphism overlays (e.g., 'background: linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url("https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=800&q=80") center/cover;').
5. NO SCROLLBARS: Design widgets compactly to fit within 380px-450px vertical height without requiring inner scrolling.

OUTPUT ONLY THE FIXED HTML CODE inside a single \`\`\`html ... \`\`\` code block. No explanation text outside.

USER ORIGINAL PROMPT: ${userPrompt || "Live widget"}

BROKEN CODE:
${brokenCode}

ERROR LOGS / REASON FOR FAILURE:
${errorMessage}`;
    }

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/interactions?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agent: "antigravity-preview-05-2026",
        input: finalPrompt,
        environment: "remote"
      })
    });

    const data = await res.json();

    if (!res.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || "Agent execution failed" }), {
        status: res.status,
        headers: { "Content-Type": "application/json" }
      });
    }

    // --- PARSE TEXT FROM STEPS ARRAY ---
    let extractedText = "";

    if (Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (typeof step === "string") {
          extractedText += step + "\n";
        } else if (step.text) {
          extractedText += step.text + "\n";
        } else if (Array.isArray(step.content)) {
          for (const item of step.content) {
            if (typeof item === "string") extractedText += item + "\n";
            else if (item.text) extractedText += item.text + "\n";
          }
        } else if (typeof step.content === "string") {
          extractedText += step.content + "\n";
        }
      }
    }

    // Fallback if no text step was found
    if (!extractedText.trim()) {
      extractedText = data.output_text || data.result || JSON.stringify(data, null, 2);
    }

    return new Response(JSON.stringify({
      success: true,
      agent: "antigravity-preview-05-2026",
      result: extractedText.trim()
    }), { status: 200, headers: { "Content-Type": "application/json" } });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}