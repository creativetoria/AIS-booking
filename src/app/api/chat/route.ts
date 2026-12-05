import Anthropic from "@anthropic-ai/sdk";
import { askAssistant, isAiConfigured } from "@/lib/ai";

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

// Basic protection against someone running up the AI bill:
// at most 20 messages per visitor every 10 minutes (per server process).
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 20;
const recent = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > LIMIT;
}

type ChatMessage = { role: "user" | "assistant"; content: string };

function parseMessages(body: unknown): ChatMessage[] | null {
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return null;
  const valid = messages.every(
    (m, i) =>
      m &&
      (m.role === "user" || m.role === "assistant") &&
      m.role === (i % 2 === 0 ? "user" : "assistant") &&
      typeof m.content === "string" &&
      m.content.trim().length > 0 &&
      m.content.length <= MAX_CHARS,
  );
  if (!valid || messages[messages.length - 1].role !== "user") return null;
  return messages.map((m) => ({ role: m.role, content: m.content }));
}

export async function POST(request: Request) {
  if (!isAiConfigured()) {
    return Response.json(
      { error: "The assistant isn't switched on yet (no ANTHROPIC_API_KEY set)." },
      { status: 503 },
    );
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) {
    return Response.json({ error: "Too many messages. Please wait a few minutes." }, { status: 429 });
  }

  const messages = parseMessages(await request.json().catch(() => null));
  if (!messages) {
    return Response.json({ error: "Invalid conversation." }, { status: 400 });
  }

  try {
    const reply = await askAssistant(messages);
    return Response.json({ reply });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Claude API key rejected:", error.message);
      return Response.json({ error: "The assistant's API key isn't valid." }, { status: 503 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "The assistant is busy. Please try again shortly." }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Claude API error ${error.status}:`, error.message);
    } else {
      console.error("Assistant failed:", error);
    }
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 502 });
  }
}
