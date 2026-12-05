import Link from "next/link";
import TeacherSchedule from "@/components/TeacherSchedule";
import type { getTeacherView } from "@/lib/store";
import { formatDate, schoolNow, toHHMM, toMinutes } from "@/lib/time";

type View = NonNullable<Awaited<ReturnType<typeof getTeacherView>>>;

/** A teacher's parents' evening: the times, their list, and now / next. */
export default function TeacherEvening({
  view,
  previewAt,
  selfPath,
  pupilLinks,
}: {
  view: View;
  previewAt: string | null;
  selfPath: string; // this page, for the preview link
  pupilLinks: boolean; // link each pupil to their file (signed-in staff)
}) {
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
          <Link href={selfPath} className="text-teal-700 underline">
            Back to now
          </Link>
        </p>
      ) : (
        previewTime && (
          <p className="mt-4 text-sm text-gray-500 print:hidden">
            On the evening, this page shows who is with you now and who is next.{" "}
            <Link href={`${selfPath}?at=${previewTime}`} className="text-teal-700 underline">
              Preview it
            </Link>
          </p>
        )
      )}
      <TeacherSchedule date={event.date} slots={slots} previewAt={previewAt} pupilLinks={pupilLinks} />
    </div>
  );
}
