import fs from 'fs';
import path from 'path';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  const envVars = {};
  try {
    const envFile = fs.readFileSync(envPath, 'utf8');
    envFile.split('\n').forEach((line) => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
      if (match) {
        envVars[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
      }
    });
  } catch {
    console.warn("⚠️  Could not find or read .env.local file.");
  }
  return { ...envVars, ...process.env };
}

const ENV = loadEnv();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PROVIDERS_CONFIG = [
  // 1. OPENROUTER
  {
    provider: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1/chat/completions",
    apiKey: ENV.OPENROUTER_API_KEY,
    models: [
      "openrouter/free",
      "google/gemini-2.5-flash",
      "deepseek/deepseek-r1",
      "meta-llama/llama-3.3-70b-instruct",
      "nvidia/nemotron-3-super-120b-a12b",
      "mistralai/mistral-large"
    ]
  },

  // 2. GOOGLE GEMINI (NATIVE REST - COMPLETE 7-MODEL ROSTER)
  {
    provider: "Google Gemini",
    nativeGoogle: true,
    apiKey: ENV.GEMINI_API_KEY,
    models: [
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-3-flash-preview",
      "gemini-flash-latest",
      "gemini-flash-lite-latest"
    ]
  },

  // 3. SAMBANOVA CLOUD
  {
    provider: "SambaNova",
    baseUrl: "https://api.sambanova.ai/v1/chat/completions",
    apiKey: ENV.SAMBANOVA_API_KEY,
    models: [
      "Meta-Llama-3.3-70B-Instruct"
    ]
  },

  // 4. MISTRAL AI
  {
    provider: "Mistral AI",
    baseUrl: "https://api.mistral.ai/v1/chat/completions",
    apiKey: ENV.MISTRAL_API_KEY,
    models: [
      "mistral-small-latest",
      "open-mistral-7b",
      "codestral-latest"
    ]
  },

  // 5. NVIDIA NIM (FIXED ACTIVE MODEL TAGS)
  {
    provider: "NVIDIA NIM",
    baseUrl: "https://integrate.api.nvidia.com/v1/chat/completions",
    apiKey: ENV.NVIDIA_API_KEY,
    models: [
      "meta/llama-3.1-70b-instruct"
    ]
  },

  // 6. CLOUDFLARE WORKERS AI
  {
    provider: "Cloudflare Workers AI",
    customFormat: "cloudflare",
    accountId: ENV.CLOUDFLARE_ACCOUNT_ID,
    apiKey: ENV.CLOUDFLARE_API_TOKEN || ENV.CLOUDFLARE_API_KEY,
    models: [
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      "@cf/meta/llama-3.1-8b-instruct-fast",
      "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
      "@cf/qwen/qwen2.5-coder-32b-instruct",
      "@cf/mistralai/mistral-small-3.1-24b-instruct"
    ]
  },


  // 8. COHERE
  {
    provider: "Cohere",
    baseUrl: "https://api.cohere.com/v2/chat",
    apiKey: ENV.COHERE_API_KEY,
    customFormat: "cohere",
    models: [
      "command-r-08-2024",
      "command-r-plus-08-2024",
      "command-r7b-12-2024"
    ]
  },

  // 11. HUGGING FACE INFERENCE
  {
    provider: "Hugging Face",
    baseUrl: "https://router.huggingface.co/v1/chat/completions",
    apiKey: ENV.HF_TOKEN,
    models: [
      "Qwen/Qwen2.5-72B-Instruct:fastest",
      "meta-llama/Llama-3.3-70B-Instruct:fastest",
      "deepseek-ai/DeepSeek-R1:fastest"
    ]
  },

  // 12. OLLAMA CLOUD (CLEANED 100% WORKING ROSTER)
  {
    provider: "Ollama Cloud",
    baseUrl: "https://ollama.com/v1/chat/completions",
    apiKey: ENV.OLLAMA_API_KEY,
    models: [
      "gpt-oss:20b-cloud",
      "gpt-oss:120b-cloud"
    ]
  }
];

async function testSingleModel(config, modelId) {
  const { provider, baseUrl, apiKey, customFormat, nativeGoogle, accountId } = config;

  if (!apiKey || (!baseUrl && !nativeGoogle && customFormat !== "cloudflare")) {
    console.log(`⚠️  [SKIPPED] ${provider} | ${modelId} ---> Missing Key/Config in .env.local`);
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);

  let requestUrl = baseUrl;
  let requestHeaders = {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "User-Agent": "Node-Test-Script/1.0"
  };
  let requestBody = {};

  if (nativeGoogle) {
    requestUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`;
    requestHeaders = { "Content-Type": "application/json" };
    requestBody = {
      contents: [{ parts: [{ text: "Reply 'OK'." }] }]
    };
  } else if (customFormat === "cloudflare") {
    requestUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${modelId}`;
    requestBody = {
      messages: [{ role: "user", content: "Reply 'OK'." }],
      max_tokens: 15
    };
  } else if (customFormat === "cohere") {
    requestBody = {
      model: modelId,
      messages: [{ role: "user", content: "Reply 'OK'." }]
    };
  } else {
    requestBody = {
      model: modelId,
      messages: [{ role: "user", content: "Reply 'OK'." }],
      max_tokens: 15
    };
  }

  try {
    const fetchOptions = {
      method: "POST",
      headers: requestHeaders,
      body: JSON.stringify(requestBody)
    };

    // Attach AbortController signal ONLY for non-native Google providers
    if (!nativeGoogle) {
      fetchOptions.signal = controller.signal;
    }

    const response = await fetch(requestUrl, fetchOptions);

    clearTimeout(timeoutId);
    const rawText = await response.text();

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      console.log(`⚠️  [HTTP ${response.status}] ${provider} | ${modelId} ---> Server non-JSON response.`);
      return;
    }

    if (response.ok) {
      let reply = "OK";
      if (nativeGoogle) {
        reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "OK";
      } else if (customFormat === "cloudflare") {
        reply = data.result?.response?.trim() || data.result?.choices?.[0]?.message?.content?.trim() || "OK";
      } else {
        reply = data.choices?.[0]?.message?.content?.trim() 
             || data.message?.content?.[0]?.text?.trim() 
             || "OK";
      }
      console.log(`✅ [SUCCESS] ${provider} | ${modelId} (Reply: "${reply}")`);
    } else if (response.status === 503 || response.status === 429) {
      console.log(`⏳ [HTTP ${response.status}] ${provider} | ${modelId} ---> High Traffic / Busy`);
    } else {
      console.log(`❌ [HTTP ${response.status}] ${provider} | ${modelId} ---> ${data.errors?.[0]?.message || data.error?.message || data.message || "Failed"}`);
    }
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      console.log(`⏱️  [TIMEOUT] ${provider} | ${modelId}`);
    } else {
      console.log(`❌ [NET ERROR] ${provider} | ${modelId} ---> ${err.message}`);
    }
  }
}

async function runMasterTestSuite() {
  console.log("=================================================================");
  console.log("🚀 STARTING COMPLETE MULTI-PROVIDER AI TEST SUITE");
  console.log("=================================================================\n");

  for (const config of PROVIDERS_CONFIG) {
    if (!config) continue;
    console.log(`\n--- 🌐 Testing Provider: ${config.provider} ---`);
    for (const modelId of config.models) {
      await testSingleModel(config, modelId);
      await sleep(600);
    }
  }

  console.log("\n=================================================================");
  console.log("✨ ALL PROVIDER TESTS COMPLETE!");
  console.log("=================================================================");
}

runMasterTestSuite();