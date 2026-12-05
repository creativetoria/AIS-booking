import { Suspense } from "react";
import { connection } from "next/server";
import BookingPlanner from "@/components/BookingPlanner";
import { getParentView } from "@/lib/store";
import { formatDate } from "@/lib/time";
import { cancelBooking } from "./actions";

export default function BookPage({ params }: PageProps<"/book/[token]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10">
      <Suspense fallback={<p className="text-gray-500">Loading your booking page…</p>}>
        <ParentBooking params={params} />
      </Suspense>
      <footer className="mt-16 border-t border-gray-200 pt-4 text-xs text-gray-500">
        Early, parent-led prototype. Not an official Altea International School service. This link
        is personal to you: please don&apos;t share it.
      </footer>
    </main>
  );
}

async function ParentBooking({ params }: { params: PageProps<"/book/[token]">["params"] }) {
  await connection();
  const { token } = await params;
  const view = await getParentView(token);

  if (!view) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">This link isn&apos;t working</h1>
        <p className="mt-2 text-gray-600">
          It may have been replaced by a newer one. Please check the latest email from the school.
        </p>
      </div>
    );
  }

  const { parent, event, children, mine } = view;
  const left = children.filter((c) => !c.inEvening);
  const plannerChildren = children.filter((c) => c.inEvening).map((c) => ({
    id: c.id,
    name: c.name,
    firstName: c.firstName,
    className: c.className,
    yearGroup: c.yearGroup,
    teachers: c.teachers,
  }));

  return (
    <div>
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">{event.name}</p>
      <h1 className="mt-1 text-2xl font-semibold">Hello {parent.name}</h1>
      <p className="mt-4 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-950">
        Parents&apos; evening{view.audience === "the whole school" ? "" : ` for ${view.audience}`} runs from{" "}
        <strong>{event.start_time}</strong> until{" "}
        <strong>{event.end_time}</strong> on <strong>{formatDate(event.date)}</strong>.
        <span className="mt-1 block text-sm text-teal-900">Each meeting is {event.meeting_minutes} minutes.</span>
      </p>

      {mine.length > 0 && (
        <section className="mt-8 rounded-xl border border-teal-200 bg-teal-50 p-5">
          <h2 className="text-lg font-semibold">Your meetings</h2>
          <ol className="mt-3 divide-y divide-teal-100">
            {mine.map((m) => (
              <li key={m.id} className="flex items-center gap-4 py-2.5">
                <span className="w-24 shrink-0 font-mono text-sm font-semibold">
                  {m.start}–{m.end}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium">{m.teacherName}</span>
                  <span className="text-gray-600">
                    {" "}
                    · {m.subjects.join(", ")} · {m.childName}
                  </span>
                  <span className="block font-medium text-teal-800">{m.room ?? "Room to be confirmed"}</span>
                </span>
                <form action={cancelBooking.bind(null, token, m.id)}>
                  <button className="text-sm text-gray-500 underline hover:text-red-700">Cancel</button>
                </form>
              </li>
            ))}
          </ol>
        </section>
      )}

      {left.length > 0 && plannerChildren.length > 0 && (
        <p className="mt-6 text-sm text-gray-600">
          This evening is for {view.audience}, so {left.map((c) => `${c.firstName} (${c.yearGroup ?? "no year group"})`).join(" and ")}{" "}
          {left.length === 1 ? "isn't" : "aren't"} included.
        </p>
      )}

      {children.length === 0 ? (
        <p className="mt-8 text-gray-600">
          We couldn&apos;t find any children linked to {parent.email}. Please contact the school
          office.
        </p>
      ) : !event.bookings_open ? (
        <p className="mt-8 rounded-lg bg-gray-100 px-4 py-3 text-gray-700">
          Bookings aren&apos;t open at the moment. You&apos;ll get an email from the school when they open.
        </p>
      ) : plannerChildren.length === 0 ? (
        <p className="mt-8 rounded-lg bg-gray-100 px-4 py-3 text-gray-700">
          This evening is for {view.audience}, so there&apos;s nothing for you to book this time.
        </p>
      ) : (
        <BookingPlanner
          token={token}
          childList={plannerChildren}
          arriveOptions={view.arriveOptions}
          leaveOptions={view.leaveOptions}
          hasBookings={mine.length > 0}
        />
      )}
    </div>
  );
}
