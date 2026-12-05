import { connection } from "next/server";
import { CLAUDE_MODEL, isAiConfigured } from "@/lib/ai";
import { checkDatabase } from "@/lib/db";

/** Quick check after a deploy: is the database reachable and is the AI key set? */
export async function GET() {
  await connection(); // run on every request, never at build time

  const database = await checkDatabase();
  const ai = { configured: isAiConfigured(), model: CLAUDE_MODEL };

  return Response.json(
    { ok: database.ok && ai.configured, database, ai },
    { status: database.ok ? 200 : 503 },
  );
}
