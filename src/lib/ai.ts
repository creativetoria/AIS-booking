import Anthropic from "@anthropic-ai/sdk";

/**
 * The AI assistant. For now it only chats; once Zoe's design is agreed it
 * gets tools (e.g. "find free slots", "prepare a booking") so it can act on
 * the real data.
 */

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORT = (process.env.CLAUDE_EFFORT as Effort | undefined) || "low";

const SYSTEM_PROMPT = `You are the assistant inside AIS Booking, an early prototype of a simpler way for families at Altea International School (La Nucía, Spain) to book appointments with teachers. It is a parent-led project, not an official school service.

The booking features are not built yet, so you cannot see timetables, teachers or bookings, and you cannot make, change or cancel a booking. If someone asks for one, say so plainly and suggest they use the school's current system or contact the school office for now.

Rules:
- Reply in the language the person writes in.
- Keep replies short and friendly: a few sentences.
- Never invent school dates, policies, staff names or availability.
- Do not ask for children's personal details.`;

let client: Anthropic | undefined;

export function isAiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export async function askAssistant(messages: Anthropic.Beta.BetaMessageParam[]): Promise<string> {
  client ??= new Anthropic();

  const response = await client.beta.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    output_config: { effort: EFFORT },
    // If the model declines a request, the API retries it on a fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM_PROMPT,
    messages,
  });

  if (response.stop_reason === "refusal") {
    return "Sorry, I can't help with that. Please contact the school office.";
  }

  const text = response.content
    .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  return text || "Sorry, I didn't catch that. Could you rephrase?";
}
