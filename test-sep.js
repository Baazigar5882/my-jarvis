import fs from 'fs';
import path from 'path';

function getGitHubToken() {
  let apiKey = process.env.GITHUB_TOKEN;

  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const envFile = fs.readFileSync(envPath, 'utf8');
      const match = envFile.match(/GITHUB_TOKEN\s*=\s*(.*)/);
      if (match && match[1]) {
        apiKey = match[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  } catch (err) {
    console.warn("⚠️ Warning: Could not read .env.local file.", err.message);
  }

  return apiKey;
}

const apiKey = getGitHubToken();

console.log(`📌 Loaded Key: ${apiKey ? apiKey.substring(0, 10) + '...' : 'MISSING'}`);

if (!apiKey) {
  console.error("\n❌ ERROR: GITHUB_TOKEN is missing in .env.local!");
  process.exit(1);
}

// GitHub Models Roster extracted from logs
const GITHUB_MODELS = [
  "openai/gpt-4.1",
  "openai/gpt-4.1-mini",
  "openai/gpt-4.1-nano",
  "openai/gpt-4o",
  "openai/gpt-4o-mini",
  "cohere/cohere-command-a",
  "deepseek/deepseek-r1",
  "mistral-ai/codestral-2501",
  "mistral-ai/ministral-3b",
  "mistral-ai/mistral-medium-2505",
  "mistral-ai/mistral-small-2503",
  "meta/Llama-3.3-70B-Instruct",
  "meta/Llama-4-Maverick-17B-128E-Instruct-FP8",
  "meta/Llama-4-Scout-17B-16E-Instruct",
  "microsoft/phi-4-mini-instruct",
  "microsoft/phi-4-mini-reasoning",
  "microsoft/phi-4-multimodal-instruct",
  "microsoft/phi-4-reasoning",
  "microsoft/phi-4"
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function testGitHubModel(modelId) {
  const url = "https://models.github.ai/inference/chat/completions";
  console.log(`\n🔍 Testing GitHub Models: ${modelId}...`);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: modelId,
        messages: [{ role: "user", content: "Reply 'OK'." }],
        max_tokens: 15
      })
    });

    const rawText = await res.text();

    if (res.ok) {
      const data = JSON.parse(rawText);
      const reply = data.choices?.[0]?.message?.content?.trim() || "OK";
      console.log(`  ✅ [SUCCESS] Reply: "${reply}"`);
    } else {
      let msg = rawText;
      try {
        const parsed = JSON.parse(rawText);
        msg = parsed.message || parsed.error?.message || rawText;
      } catch {}
      console.log(`  ❌ [HTTP ${res.status}] ${msg}`);
    }
  } catch (err) {
    console.log(`  ❌ [NET ERROR] ${err.message}`);
  }
}

async function runAllTests() {
  console.log("=================================================");
  console.log("🚀 TESTING GITHUB MODELS API ROSTER");
  console.log("=================================================");

  for (const model of GITHUB_MODELS) {
    await testGitHubModel(model);
    await sleep(600);
  }

  console.log("\n=================================================");
  console.log("✨ GITHUB MODELS TESTS COMPLETE!");
  console.log("=================================================");
}

runAllTests();