import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import MasterList from "@/components/office/MasterList";
import { getAllMeetings } from "@/lib/store";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Every meeting · AIS Booking (prototype)" };

export default function MeetingsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">
      <p className="text-sm print:hidden">
        <Link href="/office" className="text-teal-700 underline">
          ← School office
        </Link>
      </p>
      <p className="mt-4 text-sm font-medium uppercase tracking-wide text-teal-700">School office</p>
      <h1 className="mt-1 text-2xl font-semibold">Every meeting</h1>
      <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
        <strong>Demo only.</strong> This page has no password yet. Made-up names only.
      </p>
      <Suspense fallback={<p className="mt-8 text-gray-500">Loading…</p>}>
        <Meetings />
      </Suspense>
    </main>
  );
}

async function Meetings() {
  await connection();
  const { event, rows } = await getAllMeetings();
  return (
    <div className="mt-6">
      <p className="text-gray-600">
        {event.name} · {formatDate(event.date)}, {event.start_time}–{event.end_time}
        <span className="print:hidden">
          {" "}
          ·{" "}
          <a href="/office/meetings.csv" className="text-teal-700 underline">
            Download as a spreadsheet
          </a>
        </span>
      </p>
      <div className="mt-5">
        <MasterList rows={rows} />
      </div>
    </div>
  );
}
