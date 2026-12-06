export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { prompt, image, aspect_ratio = "1:1" } = await request.json();

    if (!prompt) {
      return new Response(JSON.stringify({ error: "A descriptive prompt is required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const enhancedPrompt = `${prompt.trim()}, 8k resolution, highly detailed, photorealistic studio lighting, masterpiece`;

    // -------------------------------------------------------------------------
    // 1. IMAGE-TO-IMAGE / EDITING (If reference image is passed)
    // -------------------------------------------------------------------------
    if (image && process.env.HF_TOKEN) {
      try {
        console.log("[IMAGE ROUTE] Target: Qwen/Qwen-Image-Edit...");
        const hfRes = await fetch("https://api-inference.huggingface.co/models/Qwen/Qwen-Image-Edit", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.HF_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            inputs: image,
            parameters: { prompt: prompt }
          })
        });

        if (hfRes.ok) {
          const imgBuffer = await hfRes.arrayBuffer();
          const base64Img = `data:image/jpeg;base64,${Buffer.from(imgBuffer).toString("base64")}`;
          return new Response(JSON.stringify({ success: true, url: base64Img, provider: "HuggingFace-QwenEdit" }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      } catch (err) {
        console.warn("[IMAGE ROUTE] HF Edit failed:", err.message);
      }
    }

    // -------------------------------------------------------------------------
    // 2. TEXT-TO-IMAGE: FLUX.1-dev (Hugging Face)
    // -------------------------------------------------------------------------
    if (process.env.HF_TOKEN) {
      try {
        console.log("[IMAGE ROUTE] Target: FLUX.1-dev...");
        const hfRes = await fetch("https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-dev", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.HF_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            inputs: enhancedPrompt,
            parameters: { width: 1024, height: 1024 }
          })
        });

        if (hfRes.ok) {
          const imgBuffer = await hfRes.arrayBuffer();
          const base64Img = `data:image/jpeg;base64,${Buffer.from(imgBuffer).toString("base64")}`;
          return new Response(JSON.stringify({ success: true, url: base64Img, provider: "HuggingFace-FLUX.1-dev" }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      } catch (err) {
        console.warn("[IMAGE ROUTE] FLUX.1-dev failed:", err.message);
      }
    }

    // -------------------------------------------------------------------------
    // 3. TEXT-TO-IMAGE: OpenRouter Renders
    // -------------------------------------------------------------------------
    if (process.env.OPENROUTER_API_KEY) {
      const openRouterModels = ["recraft-ai/recraft-v3", "google/imagen-3"];
      for (const model of openRouterModels) {
        try {
          console.log(`[IMAGE ROUTE] Target: OpenRouter (${model})...`);
          const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: model,
              messages: [{ role: "user", content: enhancedPrompt }]
            })
          });

          if (res.ok) {
            const data = await res.json();
            const message = data.choices[0]?.message;
            const imgUrl = message?.images?.[0]?.url || (typeof message?.content === "string" && message.content.includes("http") ? message.content : null);

            if (imgUrl) {
              return new Response(JSON.stringify({ success: true, url: imgUrl, provider: `OpenRouter-${model}` }), {
                status: 200,
                headers: { "Content-Type": "application/json" }
              });
            }
          }
        } catch (err) {
          console.warn(`[IMAGE ROUTE] OpenRouter ${model} error:`, err.message);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 4. ZERO-DOWNTIME BACKUP: Pollinations FLUX Engine
    // -------------------------------------------------------------------------
    console.log("[IMAGE ROUTE] Target: Pollinations FLUX (Backup)...");
    const encodedPrompt = encodeURIComponent(enhancedPrompt);
    const fallbackUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?model=flux&width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 1000000)}`;

    return new Response(JSON.stringify({ success: true, url: fallbackUrl, provider: "PollinationsFLUX" }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    console.error("[IMAGE ROUTE EXCEPTION]", error);
    return new Response(JSON.stringify({ error: "Image processing container failed." }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}