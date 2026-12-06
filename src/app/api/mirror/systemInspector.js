// systemInspector.js
// Scans and extracts dynamic system metadata directly from route configuration

export function extractSystemMetadata(waterfallMatrix) {
  const categoryCounts = {};
  let totalUniqueModels = 0;
  const uniqueModelsSet = new Set();
  const providersSet = new Set();

  for (const [category, nodes] of Object.entries(waterfallMatrix)) {
    categoryCounts[category] = nodes.length;
    nodes.forEach(node => {
      uniqueModelsSet.add(node.model);
      if (node.provider) providersSet.add(node.provider);
    });
  }

  totalUniqueModels = uniqueModelsSet.size;

  return {
    totalModels: totalUniqueModels,
    providers: Array.from(providersSet),
    categories: categoryCounts,
    features: {
      textChat: "Active",
      imageGeneration: "Active (FLUX, Recraft, Pollinations)",
      videoGeneration: "Temporarily Paused"
    }
  };
}

export function buildDynamicSystemPrompt(matrix) {
  const meta = extractSystemMetadata(matrix);

  return `
SYSTEM CAPABILITY METADATA (LIVE AUTO-INSPECTED DATA):
- Total Unique Models Available: ${meta.totalModels}
- Active Providers: ${meta.providers.join(", ")}
- Model Categories Breakdown:
  * Coding Models: ${meta.categories.coding || 0}
  * Math & Reasoning Models: ${meta.categories.math || 0}
  * Vision Models: ${meta.categories.vision || 0}
  * Casual & Conversational Models: ${meta.categories.casual || 0}
- Feature Status:
  * Photo Generation & Editing: Enabled
  * Video Generation: Temporarily Paused (Notification Enabled)

CRITICAL INSTRUCTION: If the user asks about system models, capabilities, counts, or what tools are running behind this gateway, ALWAYS refer strictly to this live metadata. Never default to generic pre-training data like "I am GPT-4" or "I am powered by Codex".
  `.trim();
}