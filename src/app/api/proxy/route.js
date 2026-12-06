import { NextResponse } from "next/server";

// Memory cache for 2 seconds
const cache = new Map();
const CACHE_TTL_MS = 2000;

// Fallback provider mapping for common crypto tickers
const PUBLIC_FALLBACKS = {
  ethereum: "https://api.binance.com/api/v3/ticker/24hr?symbol=ETHUSDT",
  bitcoin: "https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT",
  solana: "https://api.binance.com/api/v3/ticker/24hr?symbol=SOLUSDT",
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const targetUrl = searchParams.get("url");

  if (!targetUrl) {
    return NextResponse.json({ error: "Missing 'url' parameter" }, { status: 400 });
  }

  const now = Date.now();
  if (cache.has(targetUrl)) {
    const cached = cache.get(targetUrl);
    if (now - cached.timestamp < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }
  }

  try {
    let response = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      },
    });

    // If upstream API fails (500, 429, 403), check if we have a bulletproof fallback URL
    if (!response.ok) {
      const lowerUrl = targetUrl.toLowerCase();
      let fallbackUrl = null;

      if (lowerUrl.includes("ethereum") || lowerUrl.includes("eth")) {
        fallbackUrl = PUBLIC_FALLBACKS.ethereum;
      } else if (lowerUrl.includes("bitcoin") || lowerUrl.includes("btc")) {
        fallbackUrl = PUBLIC_FALLBACKS.bitcoin;
      } else if (lowerUrl.includes("solana") || lowerUrl.includes("sol")) {
        fallbackUrl = PUBLIC_FALLBACKS.solana;
      }

      if (fallbackUrl) {
        response = await fetch(fallbackUrl);
      }
    }

    if (!response.ok) {
      if (cache.has(targetUrl)) {
        return NextResponse.json(cache.get(targetUrl).data);
      }
      return NextResponse.json(
        { error: `API failed with status ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    cache.set(targetUrl, { timestamp: now, data });

    return NextResponse.json(data);
  } catch (error) {
    if (cache.has(targetUrl)) {
      return NextResponse.json(cache.get(targetUrl).data);
    }
    return NextResponse.json(
      { error: error.message || "Failed to fetch remote resource" },
      { status: 500 }
    );
  }
}