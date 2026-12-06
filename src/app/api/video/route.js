export const runtime = "nodejs";

export async function POST(request) {
  try {
    return new Response(
      JSON.stringify({
        success: false,
        status: "coming_soon",
        message: "Direct AI video generation is coming soon! We are actively upgrading our models and infrastructure.",
        alternatives: [
          {
            name: "Luma Dream Machine",
            url: "https://lumalabs.ai/dream-machine",
            description: "Best for fluid camera motion and photo-to-video."
          },
          {
            name: "Hailuo AI (MiniMax)",
            url: "https://hailuoai.video/",
            description: "Great for realistic humans and natural motion."
          },
          {
            name: "Pika.art",
            url: "https://pika.art",
            description: "Ideal for video effects, lip-syncing, and quick edits."
          }
        ]
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("[VIDEO ROUTE EXCEPTION]", error);
    return new Response(
      JSON.stringify({ error: "Failed to process video route request." }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}