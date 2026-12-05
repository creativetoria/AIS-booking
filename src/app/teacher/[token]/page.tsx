import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import TeacherSchedule from "@/components/TeacherSchedule";
import { getTeacherView } from "@/lib/store";
import { formatDate, isHHMM, schoolNow, toHHMM, toMinutes } from "@/lib/time";

type Props = PageProps<"/teacher/[token]">;

export default function TeacherPage({ params, searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
      <Suspense fallback={<p className="text-gray-500">Loading your list…</p>}>
        <TeacherList params={params} searchParams={searchParams} />
      </Suspense>
      <footer className="mt-16 border-t border-gray-200 pt-4 text-xs text-gray-500 print:hidden">
        Early, parent-led prototype. Not an official Altea International School service. This link
        is personal to you: please don&apos;t share it.
      </footer>
    </main>
  );
}

async function TeacherList({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection();
  const { token } = await params;
  // ?at=16:15 previews the page as it will look at that time on the evening.
  const at = (await searchParams).at;
  const previewAt = typeof at === "string" && isHHMM(at) ? at : null;
  const view = await getTeacherView(token);

  if (!view) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">This link isn&apos;t working</h1>
        <p className="mt-2 text-gray-600">Please ask the school office for your current link.</p>
      </div>
    );
  }

  const { teacher, event, slots, pupilCount, booked } = view;
  // Near the end of the first booked meeting, for the preview link. Not
  // needed on the evening itself, when the page shows the real time.
  const first = slots.find((s) => s.meeting);
  const isTheDay = schoolNow().slice(0, 10) === event.date;
  const previewTime =
    first && !isTheDay ? toHHMM(toMinutes(first.start) + Math.max(1, event.meeting_minutes - 1)) : null;
  return (
    <div>
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">{event.name}</p>
      <h1 className="mt-1 text-2xl font-semibold">{teacher.name}</h1>
      <p className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-950">
        Parents&apos; evening runs from <strong>{event.start_time}</strong> until{" "}
        <strong>{event.end_time}</strong> on <strong>{formatDate(event.date)}</strong>.
        <span className="mt-1 block text-sm text-teal-900">
          You are in {teacher.room ?? "a room to be confirmed"}. Each meeting is {event.meeting_minutes} minutes.
        </span>
      </p>
      <p className="mt-1 text-sm text-gray-600">
        {booked} of {slots.length} slots booked · you teach {pupilCount} pupil{pupilCount === 1 ? "" : "s"} on
        the list
      </p>

      {previewAt ? (
        <p className="mt-4 rounded-lg bg-gray-100 px-4 py-2 text-sm text-gray-700 print:hidden">
          Preview: this is how the page will look at {previewAt} on the evening.{" "}
          <Link href={`/teacher/${token}`} className="text-teal-700 underline">
            Back to now
          </Link>
        </p>
      ) : (
        previewTime && (
          <p className="mt-4 text-sm text-gray-500 print:hidden">
            On the evening, this page shows who is with you now and who is next.{" "}
            <Link href={`/teacher/${token}?at=${previewTime}`} className="text-teal-700 underline">
              Preview it
            </Link>
          </p>
        )
      )}
      <TeacherSchedule date={event.date} slots={slots} previewAt={previewAt} />
    </div>
  );
}
