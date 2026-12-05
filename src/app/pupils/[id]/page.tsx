import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import Avatar from "@/components/staff/Avatar";
import NoteForm from "@/components/staff/NoteForm";
import PupilEditForm from "@/components/staff/PupilEditForm";
import StaffBar, { NeedSignIn } from "@/components/staff/StaffBar";
import { getPupilFile } from "@/lib/records";
import { currentStaff } from "@/lib/session";
import { formatDate } from "@/lib/time";
import { deleteNoteAction } from "./actions";

export const metadata: Metadata = { title: "Pupil file · AIS Booking (prototype)" };

export default function PupilPage({ params }: PageProps<"/pupils/[id]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
        <PupilFile params={params} />
      </Suspense>
    </main>
  );
}

const card = "rounded-xl border border-gray-200 bg-white p-4 shadow-sm";

async function PupilFile({ params }: Pick<PageProps<"/pupils/[id]">, "params">) {
  await connection();
  const user = await currentStaff();
  if (!user) return <NeedSignIn />;
  const { id } = await params;
  const file = await getPupilFile(user, Number(id));

  if (!file || file.forbidden) {
    return (
      <div>
        <StaffBar user={user} />
        <h1 className="text-2xl font-semibold">{file ? "Not one of your pupils" : "Pupil not found"}</h1>
        <p className="mt-2 text-gray-600">
          {file ? "Teachers can only open the files of pupils they teach." : "They may have been removed."}{" "}
          <Link href="/pupils" className="text-teal-700 underline">
            Back to {user.kind === "office" ? "pupils" : "my pupils"}
          </Link>
        </p>
      </div>
    );
  }

  const { pupil, subjects, parents, notes, meetings, event } = file;
  return (
    <div>
      <StaffBar user={user} />
      <p className="text-sm">
        <Link href="/pupils" className="text-teal-700 underline">
          ← {user.kind === "office" ? "Pupils" : "My pupils"}
        </Link>
      </p>

      <header className="mt-4 flex items-center gap-5">
        <div className="text-center">
          <Avatar id={pupil.id} name={pupil.name} size="lg" />
          <p className="mt-1 w-24 text-[11px] leading-tight text-gray-400">Photo goes here</p>
        </div>
        <div>
          <h1 className="text-2xl font-semibold">{pupil.name}</h1>
          <p className="text-gray-600">
            {pupil.className}
            {pupil.yearGroup ? ` · ${pupil.yearGroup}` : ""}
          </p>
          {pupil.email && <p className="text-sm text-gray-500">{pupil.email}</p>}
        </div>
      </header>

      <div className="mt-5 space-y-2">
        {pupil.allergies && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <strong>Allergies:</strong> {pupil.allergies}
          </p>
        )}
        {pupil.dietary && (
          <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
            <strong>Dietary needs:</strong> {pupil.dietary}
          </p>
        )}
        {!pupil.allergies && !pupil.dietary && (
          <p className="text-sm text-gray-500">No allergies or dietary needs recorded.</p>
        )}
      </div>

      {user.kind === "office" && (
        <details className={`mt-5 ${card}`}>
          <summary className="cursor-pointer text-sm font-medium text-teal-700">Edit details</summary>
          <div className="mt-4">
            <PupilEditForm pupil={pupil} />
          </div>
        </details>
      )}

      <div className="mt-8 grid gap-8 md:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="text-lg font-semibold">Notes</h2>
          <div className="mt-3">
            <NoteForm pupilId={pupil.id} firstName={pupil.firstName} />
          </div>
          <ul className="mt-4 space-y-3">
            {notes.map((n) => (
              <li
                key={n.id}
                className={`rounded-xl border p-4 text-sm ${n.visibility === "private" ? "border-violet-200 bg-violet-50" : "border-gray-200 bg-white"}`}
              >
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                  <span className="font-medium text-gray-700">{n.author}</span>
                  <span>{n.createdAt}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 font-medium ${n.visibility === "private" ? "bg-violet-200 text-violet-900" : "bg-gray-100 text-gray-700"}`}
                  >
                    {n.visibility === "private" ? "Private: only you" : "Shared"}
                  </span>
                  {n.mine && (
                    <form action={deleteNoteAction.bind(null, n.id)} className="ml-auto">
                      <button className="underline hover:text-red-700">Delete</button>
                    </form>
                  )}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-gray-900">{n.body}</p>
              </li>
            ))}
            {notes.length === 0 && <li className="text-sm text-gray-500">No notes yet.</li>}
          </ul>
        </section>

        <aside className="space-y-6">
          <section>
            <h2 className="text-lg font-semibold">Subjects and teachers</h2>
            <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm shadow-sm">
              {subjects.map((s) => (
                <li key={`${s.subject}-${s.teacher}`} className="px-4 py-2.5">
                  <span className="font-medium">{s.subject}</span>
                  <span className="text-gray-600">
                    {" "}
                    · {s.teacher}
                    {s.isMe ? " (you)" : ""}
                  </span>
                  {s.room && <span className="block text-xs text-gray-500">{s.room}</span>}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold">Parents</h2>
            <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm shadow-sm">
              {parents.map((p) => (
                <li key={p.email} className="px-4 py-2.5">
                  <span className="font-medium">{p.name ?? "—"}</span>
                  <span className="block text-gray-600">{p.email}</span>
                  {p.link && (
                    <Link href={p.link} className="text-xs text-teal-700 underline">
                      Their booking page
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold">Parents&apos; evening</h2>
            <p className="text-xs text-gray-500">
              {event.name} · {formatDate(event.date)}
            </p>
            <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white text-sm shadow-sm">
              {meetings.map((m) => (
                <li key={`${m.start}-${m.teacher}`} className="px-4 py-2.5">
                  <span className="font-mono font-semibold">{m.start}</span> {m.teacher}
                  <span className="block text-xs text-gray-500">
                    {m.room ?? "Room to be confirmed"} · with {m.parent ?? "a parent"}
                  </span>
                </li>
              ))}
              {meetings.length === 0 && <li className="px-4 py-2.5 text-gray-500">No meetings booked.</li>}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
