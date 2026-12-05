import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import MasterList from "@/components/office/MasterList";
import StaffBar, { NeedSignIn } from "@/components/staff/StaffBar";
import { currentStaff } from "@/lib/session";
import { getAllMeetings } from "@/lib/store";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Every meeting · AIS Booking (prototype)" };

export default function MeetingsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="mt-8 text-gray-500">Loading…</p>}>
        <Meetings />
      </Suspense>
    </main>
  );
}

async function Meetings() {
  await connection();
  const user = await currentStaff();
  if (user?.kind !== "office") return <NeedSignIn office />;
  const { event, rows } = await getAllMeetings();
  return (
    <div>
      <StaffBar user={user} />
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">School office</p>
      <h1 className="mt-1 text-2xl font-semibold">Every meeting</h1>
      <div className="mt-4">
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
    </div>
  );
}
