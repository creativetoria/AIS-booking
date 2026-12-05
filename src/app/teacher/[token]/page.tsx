import { Suspense } from "react";
import { connection } from "next/server";
import { getTeacherView } from "@/lib/store";
import { formatDate } from "@/lib/time";

export default function TeacherPage({ params }: PageProps<"/teacher/[token]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
      <Suspense fallback={<p className="text-gray-500">Loading your list…</p>}>
        <TeacherList params={params} />
      </Suspense>
      <footer className="mt-16 border-t border-gray-200 pt-4 text-xs text-gray-500 print:hidden">
        Early, parent-led prototype. Not an official Altea International School service. This link
        is personal to you: please don&apos;t share it.
      </footer>
    </main>
  );
}

async function TeacherList({ params }: { params: PageProps<"/teacher/[token]">["params"] }) {
  await connection();
  const { token } = await params;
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
  return (
    <div>
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">{event.name}</p>
      <h1 className="mt-1 text-2xl font-semibold">{teacher.name}</h1>
      <p className="mt-2 text-gray-600">
        {formatDate(event.date)} · {teacher.room ?? "Room to be confirmed"}
      </p>
      <p className="mt-1 text-sm text-gray-600">
        {booked} of {slots.length} slots booked · you teach {pupilCount} pupil{pupilCount === 1 ? "" : "s"} on
        the list
      </p>

      <table className="mt-6 w-full overflow-hidden rounded-xl border border-gray-200 bg-white text-left text-sm shadow-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="px-3 py-2 font-medium">Time</th>
            <th className="px-3 py-2 font-medium">Pupil</th>
            <th className="px-3 py-2 font-medium">Coming</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {slots.map((s) => (
            <tr key={s.start} className={s.meeting ? "" : "text-gray-400"}>
              <td className="whitespace-nowrap px-3 py-2 font-mono">
                {s.start}–{s.end}
              </td>
              {s.meeting ? (
                <>
                  <td className="px-3 py-2">
                    <span className="font-medium text-gray-900">{s.meeting.pupil}</span>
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
