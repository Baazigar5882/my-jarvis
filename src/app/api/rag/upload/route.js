import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { qdrantClient, COLLECTION_NAME, ensureCollectionExists, getGeminiEmbedding } from '@/lib/qdrant';

// Helper delay to avoid hitting Google AI Studio rate limits (429)
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper to chunk text into paragraphs
function chunkText(text, chunkSize = 400, overlap = 50) {
  const words = text.split(/\s+/);
  const chunks = [];
  let i = 0;

  while (i < words.length) {
    const chunk = words.slice(i, i + chunkSize).join(' ');
    if (chunk.trim().length > 0) {
      chunks.push(chunk);
    }
    i += chunkSize - overlap;
  }
  return chunks;
}

export async function POST(req) {
  try {
    const { text, fileName } = await req.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: 'Text content is required' }, { status: 400 });
    }

    // Ensure database collection exists
    await ensureCollectionExists();

    // 1. Break document into chunks
    const chunks = chunkText(text);
    const points = [];

    // 2. Vectorize chunks sequentially with a rate-limit delay
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const vector = await getGeminiEmbedding(chunk);

      points.push({
        id: crypto.randomUUID(),
        vector: vector,
        payload: {
          text: chunk,
          fileName: fileName || 'Uploaded Document',
          chunkIndex: i,
          createdAt: new Date().toISOString(),
        },
      });

      // Pause for 300ms between requests to stay under Gemini RPM limits
      if (i < chunks.length - 1) {
        await delay(300);
      }
    }

    // 3. Upsert into Qdrant
    await qdrantClient.upsert(COLLECTION_NAME, {
      wait: true,
      points: points,
    });

    return NextResponse.json({
      success: true,
      message: `Successfully processed '${fileName}'`,
      chunksIndexed: chunks.length,
    });
  } catch (error) {
    console.error('[RAG Upload Error]:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}