import { connection } from "next/server";
import { checkDatabase } from "@/lib/db";

/** Quick check after a deploy: is the database reachable? */
export async function GET() {
  await connection(); // run on every request, never at build time

  const database = await checkDatabase();
  return Response.json({ ok: database.ok, database }, { status: database.ok ? 200 : 503 });
}
