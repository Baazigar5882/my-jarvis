import { QdrantClient } from '@qdrant/js-client-rest';

export const COLLECTION_NAME = 'lumi_knowledge_base';

// 1. Initialize Qdrant Client
export const qdrantClient = new QdrantClient({
  url: process.env.QDRANT_URL,
  apiKey: process.env.QDRANT_API_KEY,
});

// 2. Ensure Collection Exists
export async function ensureCollectionExists() {
  try {
    const collections = await qdrantClient.getCollections();
    const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);

    if (!exists) {
      await qdrantClient.createCollection(COLLECTION_NAME, {
        vectors: {
          size: 768, // Gemini gemini-embedding-001 output dimension
          distance: 'Cosine',
        },
      });
      console.log(`[RAG] Created collection: ${COLLECTION_NAME}`);
    }
  } catch (error) {
    console.error('[RAG Collection Error]:', error);
  }
}

// 3. Helper to call Gemini Embedding API
export async function getGeminiEmbedding(text) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${process.env.GEMINI_API_KEY}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/gemini-embedding-001',
      content: {
        parts: [{ text: text }],
      },
      outputDimensionality: 768,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Gemini Embedding API Error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  return data.embedding.values;
}

// 4. Vector Search Function (Updated SDK compatibility)
export async function searchKnowledgeBase(queryText, limit = 3) {
  try {
    const queryVector = await getGeminiEmbedding(queryText);

    // Dynamic SDK detection: newer @qdrant/js-client-rest uses .query()
    if (typeof qdrantClient.query === 'function') {
      const results = await qdrantClient.query(COLLECTION_NAME, {
        query: queryVector,
        limit: limit,
      });
      return results.points || [];
    } else if (typeof qdrantClient.search === 'function') {
      const results = await qdrantClient.search(COLLECTION_NAME, {
        vector: queryVector,
        limit: limit,
      });
      return results || [];
    }

    return [];
  } catch (err) {
    console.error('[RAG Search Error]:', err);
    return [];
  }
}