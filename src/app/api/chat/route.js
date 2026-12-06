import { promises as fs } from 'fs';
import path from 'path';
import { buildDynamicSystemPrompt } from '../mirror/systemInspector';
import { searchKnowledgeBase } from '@/lib/qdrant';

export const runtime = "nodejs";

// ==========================================================================
// --- 1. WORKSPACE PROMPT SYSTEM & AGENTS.md CACHING ENGINE ---
// ==========================================================================
let lastReadTime = 0;
let cachedSystemPrompt = null;
const CACHE_TTL = 5000; // 5-second revalidation threshold

async function fetchWorkspacePrompt() {
  const now = Date.now();
  if (cachedSystemPrompt && (now - lastReadTime < CACHE_TTL)) {
    return cachedSystemPrompt;
  }

  try {
    const filePath = path.join(process.cwd(), 'AGENTS.md');
    const fileContent = await fs.readFile(filePath, 'utf8');
    
    if (!fileContent || fileContent.trim() === '') {
      throw new Error("AGENTS.md target buffer evaluation returned empty.");
    }
    
    cachedSystemPrompt = fileContent.trim();
    lastReadTime = now;
    return cachedSystemPrompt;
    
  } catch (error) {
    console.warn("AGENTS.md unreadable. Deploying embedded Master AI framework context:", error.message);
    
    return `You are Master AI, an elite AI collaborator, expert software developer, and high-precision technical analyst. 
- When writing code, prioritize modern syntax, readability, optimization, and zero placeholders.
- Always utilize clean markdown styling headers, lists, and code blocks.
- Maintain a helpful, confident, and sharp peer-like persona with a touch of wit.

CRITICAL RESPONSIVE CSS & LAYOUT RULES FOR GENERATED HTML WIDGETS:
1. CONTAINER SIZE: The root container MUST use 'width: 100%' and 'max-width: 100%'. NEVER hardcode fixed pixel widths (e.g., use 'max-width: 380px; width: 100%' instead of 'width: 380px').
2. SVGs & GRAPHICS: Set proper viewBox attributes on SVGs with 'width: 100%' and 'height: auto' or 'aspect-ratio: 1 / 1'. Never allow SVGs to stretch or squish into ovals on narrow screens.
3. FLUID TYPOGRAPHY: For large numbers or timer text, use fluid font scaling (e.g., 'font-size: clamp(1.5rem, 8vw, 3rem);') so content scales naturally on split screens.
4. FLEXBOX & GRID: Apply 'flex-wrap: wrap' on flex containers with control buttons so they re-align cleanly on small screen widths.`;
  }
}

// ==========================================================================
// --- 2. IN-MEMORY MODEL-SPECIFIC COOLDOWN TRACKER ---
// ==========================================================================
const providerCooldowns = {};
const COOLDOWN_DURATION_MS = 15 * 60 * 1000; // 15-minute lockout on 429

function isNodeOnCooldown(providerKey, modelName) {
  const compositeKey = `${providerKey}-${modelName}`;
  const cooldownUntil = providerCooldowns[compositeKey];
  if (!cooldownUntil) return false;
  
  if (Date.now() > cooldownUntil) {
    delete providerCooldowns[compositeKey];
    return false;
  }
  return true;
}

function markNodeCooldown(providerKey, modelName) {
  const compositeKey = `${providerKey}-${modelName}`;
  console.warn(`[COOLDOWN TRIGGERED] Locking node '${compositeKey}' for 15m due to Rate Limit (429).`);
  providerCooldowns[compositeKey] = Date.now() + COOLDOWN_DURATION_MS;
}

// ==========================================================================
// --- 3. DOMAIN GROUPED TIERED QUALITY WATERFALL MATRIX ---
// ==========================================================================
const DOMAIN_WATERFALL_MATRIX = {
  coding: [
    { provider: "GoogleAIStudio", model: "gemini-3.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "GoogleAIStudio", model: "gemini-2.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "CloudflareAI", model: "@cf/qwen/qwen2.5-coder-32b-instruct", envKey: "CLOUDFLARE_API_TOKEN", customFormat: "cloudflare" },
    { provider: "MistralAI", model: "codestral-latest", url: "https://api.mistral.ai/v1/chat/completions", envKey: "MISTRAL_API_KEY" },
    { provider: "HuggingFaceRouter", model: "Qwen/Qwen2.5-72B-Instruct:fastest", url: "https://router.huggingface.co/v1/chat/completions", envKey: "HF_TOKEN" },
    { provider: "SambaNova", model: "Meta-Llama-3.3-70B-Instruct", url: "https://api.sambanova.ai/v1/chat/completions", envKey: "SAMBANOVA_API_KEY" },
    { provider: "OpenRouter", model: "openrouter/free", url: "https://openrouter.ai/api/v1/chat/completions", envKey: "OPENROUTER_API_KEY" }
  ],

  math: [
    { provider: "GoogleAIStudio", model: "gemini-3.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "GoogleAIStudio", model: "gemini-2.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "CloudflareAI", model: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b", envKey: "CLOUDFLARE_API_TOKEN", customFormat: "cloudflare" },
    { provider: "OpenRouter", model: "deepseek/deepseek-r1", url: "https://openrouter.ai/api/v1/chat/completions", envKey: "OPENROUTER_API_KEY" },
    { provider: "Cohere", model: "command-r-plus-08-2024", url: "https://api.cohere.com/v2/chat", envKey: "COHERE_API_KEY", customFormat: "cohere" }
  ],

  vision: [
    { provider: "GoogleAIStudio", model: "gemini-3.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "GoogleAIStudio", model: "gemini-2.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "OpenRouter", model: "openrouter/free", url: "https://openrouter.ai/api/v1/chat/completions", envKey: "OPENROUTER_API_KEY" }
  ],

  casual: [
    { provider: "GoogleAIStudio", model: "gemini-3.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "GoogleAIStudio", model: "gemini-2.5-flash", envKey: "GEMINI_API_KEY", nativeGoogle: true },
    { provider: "CloudflareAI", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", envKey: "CLOUDFLARE_API_TOKEN", customFormat: "cloudflare" },
    { provider: "SambaNova", model: "Meta-Llama-3.3-70B-Instruct", url: "https://api.sambanova.ai/v1/chat/completions", envKey: "SAMBANOVA_API_KEY" },
    { provider: "MistralAI", model: "mistral-small-latest", url: "https://api.mistral.ai/v1/chat/completions", envKey: "MISTRAL_API_KEY" },
    { provider: "OpenRouter", model: "openrouter/free", url: "https://openrouter.ai/api/v1/chat/completions", envKey: "OPENROUTER_API_KEY" }
  ]
};

// ==========================================================================
// --- 3.5 SOUL CORE: GATEKEEPER & ROUTING DECISION ENGINE ---
// ==========================================================================
async function evaluateSoulCore(promptText, hasMedia) {
  const cleanPrompt = promptText.trim().toLowerCase();

  // 1. Theme Switch Command Detection
  const themeKeywords = ["change theme", "set theme", "switch theme", "use theme", "toggle theme"];
  if (themeKeywords.some(kw => cleanPrompt.includes(kw))) {
    let targetTheme = null;

    if (cleanPrompt.includes("classic")) {
      targetTheme = "classic";
    } else if (cleanPrompt.includes("metallic")) {
      targetTheme = "metallic";
    } else {
      // If the user just says "change theme", toggle to TOGGLE mode
      targetTheme = "toggle";
    }

    return { 
      route: "system_action", 
      actionType: "SET_THEME", 
      theme: targetTheme, 
      needs_rag: false 
    };
  }

  // 2. Persona Mutation / Rename Intent Detection
  const identityKeywords = ["you are now", "your name is", "act as", "act like", "from now on you", "call yourself"];
  if (identityKeywords.some(kw => cleanPrompt.includes(kw))) {
    return {
      route: "system_action",
      actionType: "MUTATE_PERSONA",
      needs_rag: false
    };
  }

  // 3. Fast-track Image Generation Intent
  const imageKeywords = ["draw", "generate image", "create image", "make photo", "render image", "/imagine"];
  if (imageKeywords.some(kw => cleanPrompt.includes(kw))) {
    return { route: "image_gen", needs_rag: false, intent: "vision" };
  }

  // 4. Fast-track Casual Banter
  const GREETINGS = ["hi", "hello", "hey", "yo", "greetings", "how are you", "hi there", "sup"];
  if (GREETINGS.includes(cleanPrompt.replace(/[^\w\s]/g, ""))) {
    return { route: "direct_chat", needs_rag: false, intent: "casual" };
  }

  // 5. Check if document lookup is requested
  const docKeywords = ["document", "pdf", "file", "uploaded", "knowledge base", "summary", "according to"];
  const needsRag = docKeywords.some(kw => cleanPrompt.includes(kw));

  return { route: "waterfall", needs_rag: needsRag, intent: null };
}

// ==========================================================================
// --- 4. INTENT CLASSIFIER / DOMAIN ROUTER ENGINE ---
// ==========================================================================
function classifyPromptIntent(lastUserPrompt, hasMediaAttachments) {
  const promptLower = typeof lastUserPrompt === "string" ? lastUserPrompt.toLowerCase() : "";

  // 1. Explicit Image Action Keywords
  const imageActionKeywords = [
    "edit", "change color", "make the", "draw", "render", "photo", "picture", 
    "image", "describe", "what is in", "look at", "modify photo", "black roses"
  ];
  const isImageTask = imageActionKeywords.some(keyword => promptLower.includes(keyword));

  if (hasMediaAttachments && isImageTask && !promptLower.includes("widget") && !promptLower.includes("calculator") && !promptLower.includes("clock")) {
    return "vision";
  }

  // 2. Coding & Technical Keywords
  const codingKeywords = [
    "code", "function", "bug", "debug", "error", "api", "script", "javascript", 
    "python", "react", "next.js", "import", "class", "async", "await", "const", 
    "let", "html", "css", "sql", "git", "github", "refactor", "algorithm", "database",
    "widget", "calculator", "clock", "timer", "app"
  ];
  if (codingKeywords.some(keyword => promptLower.includes(keyword)) || /```[\s\S]*```/.test(promptLower)) {
    return "coding";
  }

  // 3. Mathematical Keywords
  const mathKeywords = [
    "math", "solve", "equation", "proof", "calculus", "algebra", "integral", 
    "derivative", "matrix", "theorem", "physics", "probability", "statistics", 
    "calculate", "geometry", "trigonometry"
  ];
  if (mathKeywords.some(keyword => promptLower.includes(keyword)) || /[0-9]+\s*[\+\-\*\/\\=\^]\s*[0-9]+/.test(promptLower)) {
    return "math";
  }

  return hasMediaAttachments ? "vision" : "casual";
}

const DOMAIN_TEMPERATURES = {
  coding: 0.1,
  math: 0.1,
  vision: 0.3,
  casual: 0.7
};

// UTILITY: Stream Formatter for Studio Markdown Media
function createSseImageResponse(markdownMedia) {
  const ssePayload = `data: ${JSON.stringify({
    choices: [{ delta: { content: markdownMedia } }]
  })}\n\ndata: [DONE]\n\n`;

  return new Response(ssePayload, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}

// Helper to parse <status>...</status> on the fly and stream clean SSE
function createStatusTransformStream(sourceStream, isGoogleStream = false) {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let buffer = "";
  let tagBuffer = "";
  let isInsideStatusTag = false;
  let hasParsedStatus = false;

  return new ReadableStream({
    async start(controller) {
      const reader = sourceStream.getReader();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data: ")) continue;
            const dataStr = trimmed.slice(6).trim();
            if (!dataStr || dataStr === "[DONE]") continue;

            try {
              const parsed = JSON.parse(dataStr);
              let rawText = "";

              if (isGoogleStream) {
                rawText = parsed.candidates?.[0]?.content?.parts?.[0]?.text || "";
              } else {
                rawText = parsed.choices?.[0]?.delta?.content || parsed.response || "";
              }

              if (!rawText) continue;

              // If status tag has already been intercepted, pass tokens directly
              if (hasParsedStatus) {
                const chunk = `data: ${JSON.stringify({ choices: [{ delta: { content: rawText } }] })}\n\n`;
                controller.enqueue(encoder.encode(chunk));
                continue;
              }

              tagBuffer += rawText;

              // Check if <status> is opening
              if (!isInsideStatusTag && tagBuffer.includes("<status>")) {
                isInsideStatusTag = true;
              }

              // Check if </status> is closing
              if (isInsideStatusTag && tagBuffer.includes("</status>")) {
                const match = tagBuffer.match(/<status>([\s\S]*?)<\/status>/);
                if (match) {
                  const statusText = match[1].trim();
                  // Dispatch the dynamic Soul Core status event to UI!
                  const statusChunk = `data: ${JSON.stringify({ type: "status", stage: statusText })}\n\n`;
                  controller.enqueue(encoder.encode(statusChunk));

                  // Pass along any remaining text after </status>
                  const leftoverText = tagBuffer.split("</status>")[1] || "";
                  hasParsedStatus = true;
                  tagBuffer = "";

                  if (leftoverText) {
                    const cleanChunk = `data: ${JSON.stringify({ choices: [{ delta: { content: leftoverText } }] })}\n\n`;
                    controller.enqueue(encoder.encode(cleanChunk));
                  }
                }
              } else if (!isInsideStatusTag && tagBuffer.length > 50) {
                // If model skipped <status>, flush buffer as regular text
                hasParsedStatus = true;
                const cleanChunk = `data: ${JSON.stringify({ choices: [{ delta: { content: tagBuffer } }] })}\n\n`;
                controller.enqueue(encoder.encode(cleanChunk));
                tagBuffer = "";
              }
            } catch (e) {}
          }
        }

        // Flush any lingering buffer
        if (tagBuffer && !hasParsedStatus) {
          const cleanChunk = `data: ${JSON.stringify({ choices: [{ delta: { content: tagBuffer } }] })}\n\n`;
          controller.enqueue(encoder.encode(cleanChunk));
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    }
  });
}

// ==========================================================================
// --- 5. MAIN POST REQUEST HANDLER PIPELINE ---
// ==========================================================================
export async function POST(request) {

  try {
    // NEW UPDATED UNPACKING BLOCK:
const body = await request.json();
const chatHistory = body.messages; 
const requestedModel = body.model; 
const customPrompt = body.customPrompt;
const isImageGen = body.isImageGen;
const imagePayload = body.imagePayload;

// Extract Soul Core Custom Settings
const soulCoreConfig = body.soulCoreConfig || {
  givenName: "Master AI",
  persona: "",
  outputFormat: "",
  isLocked: false
};

    if (!chatHistory || chatHistory.length === 0) {
      return new Response(JSON.stringify({ error: "Context history vector required." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const lastUserMessage = chatHistory.filter(m => m.role === "user").pop();
    let promptText = "";
    
    if (typeof lastUserMessage?.content === "string") {
      promptText = lastUserMessage.content;
    } else if (Array.isArray(lastUserMessage?.content)) {
      const textBlock = lastUserMessage.content.find(item => item.type === "text");
      promptText = textBlock ? textBlock.text : "";
    } else {
      promptText = JSON.stringify(lastUserMessage?.content || "");
    }
    
    const hasMediaAttachments = Array.isArray(lastUserMessage?.content) && 
      lastUserMessage.content.some(item => item.type === "image_url");

    const primaryDomain = classifyPromptIntent(promptText, hasMediaAttachments);

    // =========================================================================
    // --- PHASE 3: STUDIO PHOTO WATERFALL ENGINE ---
    // =========================================================================
    if (isImageGen) {
      const lastUserMsg = chatHistory[chatHistory.length - 1];
      let rawPrompt = "";

      if (typeof lastUserMsg?.content === "string") {
        rawPrompt = lastUserMsg.content;
      } else if (Array.isArray(lastUserMsg?.content)) {
        const textObj = lastUserMsg.content.find((c) => c.type === "text");
        rawPrompt = textObj?.text || "";
      }

      const cleanedPrompt = rawPrompt
        .replace(/^\/imagine\s*/i, "")
        .replace(/^(draw|create|generate|make|render)\s+(an?\s+)?(image|picture|photo|illustration)\s+(of\s+)?/i, "")
        .trim();

      const enhancedPrompt = `${cleanedPrompt || "A modern cinematic studio render"}, 8k resolution, highly detailed, cinematic lighting, photorealistic, masterpiece`;

      const attachedImage = imagePayload || (Array.isArray(lastUserMsg?.content)
        ? lastUserMsg.content.find((c) => c.type === "image_url")?.image_url?.url
        : null);

      if (attachedImage && process.env.HF_TOKEN) {
        try {
          console.log("[PHOTO ENGINE] Target: Rank 5 - Qwen/Qwen-Image-Edit...");
          const hfEditRes = await fetch("https://api-inference.huggingface.co/models/Qwen/Qwen-Image-Edit", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.HF_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              inputs: attachedImage,
              parameters: { prompt: cleanedPrompt || "Enhance and refine photo details" }
            })
          });

          if (hfEditRes.ok) {
            const imgBuffer = await hfEditRes.arrayBuffer();
            const b64 = Buffer.from(imgBuffer).toString("base64");
            return createSseImageResponse(`![Edited Photo](data:image/jpeg;base64,${b64})`);
          }
        } catch (err) {
          console.warn("[PHOTO ENGINE] Rank 5 error:", err.message);
        }

        try {
          console.log("[PHOTO ENGINE] Target: Rank 6 - FLUX.1-Kontext-dev...");
          const hfKontextRes = await fetch("https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-Kontext-dev", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.HF_TOKEN}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              inputs: attachedImage,
              parameters: { prompt: enhancedPrompt }
            })
          });

          if (hfKontextRes.ok) {
            const imgBuffer = await hfKontextRes.arrayBuffer();
            const b64 = Buffer.from(imgBuffer).toString("base64");
            return createSseImageResponse(`![Edited Photo](data:image/jpeg;base64,${b64})`);
          }
        } catch (err) {
          console.warn("[PHOTO ENGINE] Rank 6 error:", err.message);
        }
      }

      if (process.env.HF_TOKEN) {
        try {
          console.log("[PHOTO ENGINE] Target: Rank 1 - FLUX.1-dev...");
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
            const b64 = Buffer.from(imgBuffer).toString("base64");
            return createSseImageResponse(`![Generated Photo](data:image/jpeg;base64,${b64})`);
          }
        } catch (err) {
          console.warn("[PHOTO ENGINE] Rank 1 error:", err.message);
        }
      }

      if (process.env.OPENROUTER_API_KEY) {
        const openRouterModels = ["recraft-ai/recraft-v3", "google/imagen-3"];
        for (const orModel of openRouterModels) {
          try {
            console.log(`[PHOTO ENGINE] Target: OpenRouter (${orModel})...`);
            const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
              method: "POST",
              headers: {
                "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                model: orModel,
                messages: [{ role: "user", content: enhancedPrompt }]
              })
            });

            if (orRes.ok) {
              const orData = await orRes.json();
              const message = orData.choices[0]?.message;
              const imgUrl = message?.images?.[0]?.url || (typeof message?.content === "string" && message.content.includes("http") ? message.content : null);

              if (imgUrl) {
                const formattedMarkdown = imgUrl.startsWith("http") ? `![Generated Photo](${imgUrl})` : imgUrl;
                return createSseImageResponse(formattedMarkdown);
              }
            }
          } catch (err) {
            console.warn(`[PHOTO ENGINE] OpenRouter ${orModel} error:`, err.message);
          }
        }
      }

      console.log("[PHOTO ENGINE] Target: Pollinations FLUX (Zero-Key Backup)...");
      const encodedPrompt = encodeURIComponent(enhancedPrompt);
      const pollinationsUrl = `![Generated Photo](https://image.pollinations.ai/prompt/${encodedPrompt}?model=flux&width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 1000000)})`;

      return createSseImageResponse(pollinationsUrl);
    }

// =========================================================================
    // --- PHASE 3.5: AUTOMATIC VIDEO GENERATION INTERCEPT ---
    // =========================================================================
    const videoKeywords = ["create a video", "generate video", "make a video", "animate", "video of"];
    const isVideoReq = body.isVideoGen || videoKeywords.some(keyword => promptText.toLowerCase().includes(keyword));

    if (isVideoReq) {
      const noticeMessage = "We are currently unable to generate videos, but we will bring video creation soon!\n\nIn the meantime, feel free to ask me to **generate or edit high-quality photos**, **write and debug code**, or **help solve math and analytical problems**.";
      
      return createSseImageResponse(noticeMessage);
    }

    // =========================================================================
    // --- STANDARD TEXT CHAT PIPELINE + RAG SEARCH ---
    // =========================================================================
    let targetSystemPrompt = "";
    if (customPrompt && customPrompt.trim() !== "") {
      targetSystemPrompt = customPrompt.trim();
    } else {
      targetSystemPrompt = await fetchWorkspacePrompt();
    }

// --- NEW SOUL CORE RAG EVALUATION ENGINE ---
    const soulDecision = await evaluateSoulCore(promptText, hasMediaAttachments);
    console.log(`[SOUL CORE DECISION] Route: '${soulDecision.route}' | Needs RAG: ${soulDecision.needs_rag}`);

// --- SOUL CORE SYSTEM ACTION INTERCEPT ---
  if (soulDecision.route === "system_action") {
    if (soulDecision.actionType === "SET_THEME") {
      let nextTheme = soulDecision.theme;
      
      // If user typed a generic command ("change theme"), toggle away from current active layout!
      if (nextTheme === "toggle") {
        const activeTheme = soulCoreConfig.currentLayout || "metallic";
        nextTheme = activeTheme === "metallic" ? "classic" : "metallic";
      }

      const themeName = nextTheme === "metallic" ? "Metallic" : "Classic";
      const actionMessage = `Got it! Switched the workspace over to the **${themeName}** theme for you. How does it look?\n\n<!-- ACTION:SET_THEME:${nextTheme} -->`;
      return createSseImageResponse(actionMessage);
    }

    if (soulDecision.actionType === "MUTATE_PERSONA") {
      if (soulCoreConfig.isLocked) {
        const actionMessage = `I'll adopt this personality for our current chat thread!\n\n<!-- ACTION:SHOW_LOCKED_TOAST -->`;
        return createSseImageResponse(actionMessage);
      } else {
        const actionMessage = `Understood! I've updated my core persona for you.\n\n<!-- ACTION:PERSONA_UPDATED -->`;
        return createSseImageResponse(actionMessage);
      }
    }
  }

let retrievedContext = "";
if (soulDecision.needs_rag) {
  try {
    const searchResults = await searchKnowledgeBase(promptText, 3);
    if (searchResults && searchResults.length > 0) {
      retrievedContext = searchResults
        .map((hit) => {
          const payload = hit.payload || hit;
          return `[Source: ${payload.fileName || "Uploaded Document"}]\n${payload.text || ""}`;
        })
        .join("\n\n---\n\n");
      console.log(`[SOUL CORE - RAG SEARCH] Injected ${searchResults.length} matching document chunks.`);
    }
  } catch (err) {
    console.warn("[SOUL CORE - RAG WARNING] Search skipped cleanly:", err.message);
  }
} else {
  console.log("[SOUL CORE] Bypassing vector database search for non-document query.");
}

    // Auto-inspect DOMAIN_WATERFALL_MATRIX dynamically
    const liveSystemContext = buildDynamicSystemPrompt(DOMAIN_WATERFALL_MATRIX);

    // Append retrieved knowledge base context to the system instructions if available
    const ragKnowledgeDirective = retrievedContext 
      ? `\n\n--- RETRIEVED KNOWLEDGE BASE CONTEXT ---\nUse the following context from uploaded documents to accurately answer the user's query if applicable:\n\n${retrievedContext}\n-----------------------------------------` 
      : "";
    // NEW SOUL CORE DIRECTIVE BUILDER:
const soulCoreName = soulCoreConfig.givenName || "Master AI";
const soulCorePersona = soulCoreConfig.persona ? `\nPERSONA & ROLE: ${soulCoreConfig.persona}` : "";
const soulCoreFormat = soulCoreConfig.outputFormat ? `\nOUTPUT RULES & FORMAT: ${soulCoreConfig.outputFormat}` : "";

const soulCoreSystemDirective = `
=====================================================
--- SOUL CORE GLOBAL IDENTITY DIRECTIVE ---
IDENTITY NAME: ${soulCoreName}${soulCorePersona}${soulCoreFormat}
CRITICAL RULE 1: Your official identity name is strictly '${soulCoreName}'. Always acknowledge and refer to yourself as '${soulCoreName}' if asked about your identity or system name.

CRITICAL RULE 2 (LIVE DYNAMIC STATUS):
Before outputting any final answer, your VERY FIRST output tokens MUST be a single short 3-to-6 word contextual operational status wrapped in <status>...</status> tags matching your persona.
Examples:
- User asks about COMEDK seat matrix -> <status>Analyzing COMEDK seat matrix...</status>
- User asks to debug Next.js code -> <status>Inspecting React component lifecycle...</status>
- User asks a crypto analysis -> <status>Evaluating real-time order books...</status>
Immediately after the closing </status> tag, output your actual final answer response normally.
=====================================================
`.trim();

const messagesWithSystemPersona = [
  { role: "system", content: `${soulCoreSystemDirective}\n\n${targetSystemPrompt}${ragKnowledgeDirective}\n\n${liveSystemContext}` },
  ...chatHistory
];
    const targetTemperature = DOMAIN_TEMPERATURES[primaryDomain] || 0.7;

    const DOMAIN_CROSS_FALLBACKS = {
      coding: ["casual", "math"],
      math: ["casual", "coding"],
      vision: ["casual"],
      casual: ["coding", "math"]
    };

    const fallbackDomains = [primaryDomain, ...(DOMAIN_CROSS_FALLBACKS[primaryDomain] || [])];
    
    let rawExecutionList = [];

    // -------------------------------------------------------------------------
    // --- MODEL SWITCHING INTERCEPTOR (TYPO & FLEXIBLE MATCH PROOF) ---
    // -------------------------------------------------------------------------
    const promptLower = promptText.toLowerCase();
    
    // Catches common typos like "swtich", "swtch", "change", "use"
    const hasSwitchIntent = /(switch|swtich|swtch|change|set|use|swap)\b/.test(promptLower);

    let detectedModelNode = null;

if (hasSwitchIntent) {
  if (promptLower.includes("gemini")) {
    const geminiModel = promptLower.includes("1.5") ? "gemini-1.5-flash" : "gemini-2.0-flash";
    detectedModelNode = { provider: "GoogleAIStudio", model: geminiModel, envKey: "GEMINI_API_KEY", nativeGoogle: true };
  } else if (promptLower.includes("llama")) {
    detectedModelNode = { provider: "NvidiaNIM", model: "meta/llama-3.3-70b-instruct", url: "https://integrate.api.nvidia.com/v1/chat/completions", envKey: "NVIDIA_API_KEY" };
  } else if (promptLower.includes("sambanova")) {
    detectedModelNode = { provider: "SambaNova", model: "Meta-Llama-3.3-70B-Instruct", url: "https://api.sambanova.ai/v1/chat/completions", envKey: "SAMBANOVA_API_KEY" };
  } else if (promptLower.includes("codestral")) {
    detectedModelNode = { provider: "MistralAI", model: "codestral-latest", url: "https://api.mistral.ai/v1/chat/completions", envKey: "MISTRAL_API_KEY" };
  }
}

    // 1. If chat prompt requested a specific model switch, push it to #1 priority
    if (detectedModelNode) {
      console.log(`[MODEL SWITCH TRIGGERED] Forcing node '${detectedModelNode.provider}-${detectedModelNode.model}' to #1 priority.`);
      rawExecutionList.push(detectedModelNode);
    } 
    // 2. Otherwise use standard dropdown / requested model selection if provided
    else if (requestedModel && requestedModel !== "openrouter/free") {
      rawExecutionList.push({ 
        provider: "ManualSelection", 
        model: requestedModel, 
        url: "https://openrouter.ai/api/v1/chat/completions", 
        envKey: "OPENROUTER_API_KEY" 
      });
    }

    for (const domain of fallbackDomains) {
      const poolNodes = DOMAIN_WATERFALL_MATRIX[domain] || [];
      rawExecutionList.push(...poolNodes);
    }

    const seenNodeKeys = new Set();
    const fullWaterfallExecutionList = rawExecutionList.filter(node => {
      const compositeKey = `${node.provider}-${node.model}`;
      if (seenNodeKeys.has(compositeKey)) return false;
      seenNodeKeys.add(compositeKey);
      return true;
    });

    console.log(`[ROUTER EXECUTOR] Primary Intent: '${primaryDomain.toUpperCase()}'. Assembled ${fullWaterfallExecutionList.length} unique nodes...`);

    // ==========================================================================
    // --- 6. WATERFALL CASCADE EXECUTION LOOP ---
    // ==========================================================================
    for (const node of fullWaterfallExecutionList) {
      const apiKey = process.env[node.envKey];

      if (!apiKey) {
        continue;
      }

      if (isNodeOnCooldown(node.provider, node.model)) {
        console.warn(`[SKIP NODE] '${node.provider}-${node.model}' is on active 15m cooldown. Skipping.`);
        continue;
      }

      try {
        console.log(`[ATTEMPTING API CALL] Provider: '${node.provider}' | Model: '${node.model}'`);
       if (node.nativeGoogle) {
          const modelClean = node.model.replace(/^models\//, "");
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelClean}:streamGenerateContent?alt=sse&key=${apiKey}`;
          
          const identityNotice = `\n\nCURRENT EXECUTION CONTEXT: You are currently running as model '${node.model}' provided by '${node.provider}'.`;

          const contents = messagesWithSystemPersona.map(msg => {
            const rawText = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
            const finalText = msg.role === "system" ? `${rawText}${identityNotice}` : rawText;

            return {
              role: msg.role === "assistant" ? "model" : (msg.role === "system" ? "user" : msg.role),
              parts: [{ text: finalText }]
            };
          });

          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents })
          });

          // NEW UPDATED CODE:
if (res.status === 429) {
  markNodeCooldown(node.provider, node.model);
  console.warn(`[429 RATE LIMIT] Node '${node.provider} - ${node.model}' limited. Cascading...`);
  continue;
}

if (!res.ok) {
  console.error(`[UPSTREAM ERROR ${res.status}] Node '${node.provider}' failed for model '${node.model}'. Cascading...`);
  continue;
}

console.log(`[WATERFALL SUCCESS] Stream locked with Native Google: '${node.model}'`);
const streamWithStatus = createStatusTransformStream(res.body, true);
return new Response(streamWithStatus, {
  status: 200,
  headers: {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive"
  }
});


         } else if (node.customFormat === "cloudflare") {
          const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
          if (!accountId) continue;

          const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${node.model}`;
          const formattedMessages = messagesWithSystemPersona.map(m => ({
            role: m.role,
            content: typeof m.content === "string" ? m.content : JSON.stringify(m.content)
          }));

          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              messages: formattedMessages,
              max_tokens: 3000,
              stream: true
            })
          });

          if (response.status === 429) {
            markNodeCooldown(node.provider, node.model);
            continue;
          }

          if (!response.ok) {
            console.error(`[UPSTREAM ERROR ${response.status}] Cloudflare Node '${node.model}' failed.`);
            continue;
          }

          const encoder = new TextEncoder();
          const decoder = new TextDecoder();

          const transformedStream = new ReadableStream({
            async start(controller) {
              const reader = response.body.getReader();
              let buffer = "";

              try {
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;

                  buffer += decoder.decode(value, { stream: true });
                  const lines = buffer.split("\n");
                  buffer = lines.pop() || "";

                  for (const line of lines) {
                    if (line.startsWith("data: ")) {
                      const jsonStr = line.replace("data: ", "").trim();
                      if (jsonStr === "[DONE]") continue;
                      try {
                        const parsed = JSON.parse(jsonStr);
                        // Map Cloudflare's 'response' property to OpenAI format
                        const text = parsed.response;
                        if (text) {
                          const openAiChunk = `data: ${JSON.stringify({
                            choices: [{ delta: { content: text } }]
                          })}\n\n`;
                          controller.enqueue(encoder.encode(openAiChunk));
                        }
                      } catch {}
                    }
                  }
                }
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                controller.close();
              } catch (err) {
                controller.error(err);
              }
            }
          });

          console.log(`[WATERFALL SUCCESS] Stream locked with Cloudflare: '${node.model}'`);
          return new Response(transformedStream, {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              "Connection": "keep-alive"
            }
          });

        }
        else {
          // Inject exact model identity into the system prompt right before execution
          const messagesWithIdentity = messagesWithSystemPersona.map(m => {
            if (m.role === "system") {
              return { 
                ...m, 
                content: `${m.content}\n\nCURRENT EXECUTION CONTEXT: You are currently running as model '${node.model}' provided by '${node.provider}'. If the user asks which model or system is generating or powering this text, explicitly state '${node.model}' (${node.provider}) directly without using generic boilerplate responses.` 
              };
            }
            return m;
          });

          const response = await fetch(node.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`,
              "HTTP-Referer": "http://localhost:3000",
              "X-Title": "Lumi AI Workspace"
            },
            body: JSON.stringify({
              model: node.model,
              messages: messagesWithIdentity,
              temperature: targetTemperature,
              max_tokens: 3000,
              stream: true
            })
          });

          if (response.status === 429) {
            markNodeCooldown(node.provider, node.model);
            console.warn(`[429 RATE LIMIT] Node '${node.provider} - ${node.model}' limited. Cascading...`);
            continue; 
          }

          if (!response.ok) {
            console.error(`[UPSTREAM ERROR ${response.status}] Node '${node.provider}' failed. Cascading...`);
            continue;
          }

          console.log(`[WATERFALL SUCCESS] Stream locked with Provider: '${node.provider}' | Model: '${node.model}'`);
          return new Response(response.body, {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache",
              "Connection": "keep-alive",
              "Content-Encoding": "none"
            }
          });
        }

      } catch (nodeError) {
        console.error(`[NETWORK EXCEPTION] Node connection error on '${node.provider}':`, nodeError.message);
      }
    }

    console.error("[CRITICAL] All waterfall nodes across primary AND cross-category domains exhausted.");
    return new Response(JSON.stringify({ 
      error: "All AI provider daily allocations across all tiers and categories have reached capacity. Please wait a few minutes for cooldowns to reset." 
    }), {
      status: 429,
      headers: { "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Server Pipeline Failure:", error);
    return new Response(JSON.stringify({ error: "Internal processing container error." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}