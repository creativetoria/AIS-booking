import { connection } from "next/server";
import { currentStaff } from "@/lib/session";
import { getAllMeetings } from "@/lib/store";

const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** The master list as a spreadsheet. */
export async function GET() {
  await connection();
  if ((await currentStaff())?.kind !== "office") {
    return new Response("Sign in as the school office to download this.", { status: 403 });
  }
  const { event, rows } = await getAllMeetings();
  const lines = [
    ["date", "start", "end", "teacher", "room", "pupil", "class", "subjects", "parent_name", "parent_email"],
    ...rows.map((r) => [
      event.date,
      r.start,
      r.end,
      r.teacher,
      r.room ?? "",
      r.pupil,
      r.className,
      r.subjects.join("; "),
      r.parentName ?? "",
      r.parentEmail,
    ]),
  ];
  // The byte-order mark makes Excel read accents (é, ñ) correctly.
  const csv = "﻿" + lines.map((l) => l.map(cell).join(",")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="meetings-${event.date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
