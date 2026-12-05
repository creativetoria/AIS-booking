"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { schoolNow, toMinutes } from "@/lib/time";

type Slot = {
  start: string;
  end: string;
  meeting: { pupilId: number; pupil: string; className: string; subjects: string[]; parent: string } | null;
};

// The school clock, re-read every 15 seconds. Null while rendering on the server.
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
};
const useSchoolClock = () => useSyncExternalStore(subscribe, () => schoolNow(), () => null);

const inMinutes = (n: number) => (n <= 0 ? "now" : n === 1 ? "in 1 minute" : `in ${n} minutes`);

export default function TeacherSchedule({
  date,
  slots,
  previewAt,
  pupilLinks = false,
}: {
  date: string;
  slots: Slot[];
  previewAt: string | null;
  pupilLinks?: boolean;
}) {
  const router = useRouter();
  const clock = useSchoolClock();
  const nowText = previewAt ? `${date} ${previewAt}` : clock;
  const live = nowText?.slice(0, 10) === date;
  const now = live ? toMinutes(nowText!.slice(11)) : -1;

  // On the evening itself, pick up any late bookings once a minute.
  useEffect(() => {
    if (!live || previewAt) return;
    const id = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(id);
  }, [live, previewAt, router]);

  const current = live ? slots.find((s) => toMinutes(s.start) <= now && now < toMinutes(s.end)) : undefined;
  const next = live ? slots.find((s) => s.meeting && toMinutes(s.start) > now) : undefined;
  const booked = slots.filter((s) => s.meeting);
  const finished = live && slots.length > 0 && now >= toMinutes(slots[slots.length - 1].end);
  const notStarted = live && slots.length > 0 && now < toMinutes(slots[0].start);

  const who = (s: Slot) => (
    <>
      <strong>{s.meeting!.pupil}</strong> · {s.meeting!.className} · {s.meeting!.subjects.join(", ")}, with{" "}
      {s.meeting!.parent}
    </>
  );

  return (
    <div>
      {live && (
        <div className="sticky top-0 z-10 mt-6 space-y-1 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm shadow-sm print:hidden">
          {finished ? (
            <p>That&apos;s everyone. The evening has finished.</p>
          ) : booked.length === 0 ? (
            <p>No meetings are booked with you.</p>
          ) : (
            <>
              {current?.meeting && (
                <p>
                  <span className="mr-2 rounded bg-teal-700 px-1.5 py-0.5 text-xs font-semibold text-white">NOW</span>
                  {who(current)} · until {current.end}
                </p>
              )}
              {current && !current.meeting && <p className="text-gray-600">No one booked right now.</p>}
              {notStarted && !current && <p className="text-gray-600">The evening starts at {slots[0].start}.</p>}
              {next ? (
                <p>
                  <span className="mr-2 rounded bg-amber-500 px-1.5 py-0.5 text-xs font-semibold text-white">NEXT</span>
                  {who(next)} · {next.start}, {inMinutes(toMinutes(next.start) - now)}
                  {current?.meeting && toMinutes(next.start) - now <= 3 && (
                    <span className="block font-medium text-amber-800">
                      Time to wrap up: the next family is due {inMinutes(toMinutes(next.start) - now)}.
                    </span>
                  )}
                </p>
              ) : (
                <p className="text-gray-600">
                  {current?.meeting ? "No more meetings after this one." : "No more meetings booked."}
                </p>
              )}
            </>
          )}
        </div>
      )}

      <table className="mt-6 w-full overflow-hidden rounded-xl border border-gray-200 bg-white text-left text-sm shadow-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="px-3 py-2 font-medium">Time</th>
            <th className="px-3 py-2 font-medium">Pupil</th>
            <th className="px-3 py-2 font-medium">Coming</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {slots.map((s) => {
            const isNow = s === current;
            const isNext = s === next;
            const past = live && toMinutes(s.end) <= now;
            return (
              <tr
                key={s.start}
                className={[
                  s.meeting ? "" : "text-gray-400",
                  isNow ? "bg-teal-50" : isNext ? "bg-amber-50" : "",
                  past ? "opacity-50" : "",
                ].join(" ")}
              >
                <td className="whitespace-nowrap px-3 py-2 font-mono">
                  {s.start}–{s.end}
                  {isNow && <span className="ml-2 rounded bg-teal-700 px-1.5 py-0.5 font-sans text-xs font-semibold text-white">NOW</span>}
                  {isNext && <span className="ml-2 rounded bg-amber-500 px-1.5 py-0.5 font-sans text-xs font-semibold text-white">NEXT</span>}
                </td>
                {s.meeting ? (
                  <>
                    <td className="px-3 py-2">
                      {pupilLinks ? (
                        <Link href={`/pupils/${s.meeting.pupilId}`} className="font-medium text-teal-800 underline">
                          {s.meeting.pupil}
                        </Link>
                      ) : (
                        <span className="font-medium text-gray-900">{s.meeting.pupil}</span>
                      )}
                      <span className="text-gray-600">
                        {" "}
                        · {s.meeting.className} · {s.meeting.subjects.join(", ")}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-900">{s.meeting.parent}</td>
                  </>
                ) : (
                  <td className="px-3 py-2" colSpan={2}>
                    Free
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
