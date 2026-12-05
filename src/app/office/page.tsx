import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import AudienceForm from "@/components/office/AudienceForm";
import ResetDemoButton from "@/components/office/ResetDemoButton";
import StaffBar, { NeedSignIn } from "@/components/staff/StaffBar";
import { currentStaff } from "@/lib/session";
import SettingsForm from "@/components/office/SettingsForm";
import UploadForm from "@/components/office/UploadForm";
import { getOfficeOverview } from "@/lib/store";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "School office · AIS Booking (prototype)" };

export default function OfficePage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="mt-8 text-gray-500">Loading…</p>}>
        <Overview />
      </Suspense>
    </main>
  );
}

async function Overview() {
  await connection();
  const user = await currentStaff();
  if (user?.kind !== "office") return <NeedSignIn office />;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const origin = host ? `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}` : "";
  const data = await getOfficeOverview();
  const { event } = data;

  const card = "rounded-xl border border-gray-200 bg-white p-5 shadow-sm";
  const th = "px-3 py-2 font-medium";

  return (
    <div>
      <StaffBar user={user} />
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">School office</p>
      <h1 className="mt-1 text-2xl font-semibold">Parents&apos; evening set-up</h1>
      <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Demo only.</strong> Anyone can sign in as the office in this demo. Please use made-up
        names only: don&apos;t upload real pupils or parents.
      </p>
    <div className="mt-8 space-y-8">
      <section className={card}>
        <h2 className="text-lg font-semibold">{event.name}</h2>
        <p className="mt-1 text-sm text-gray-600">
          {formatDate(event.date)}, {event.start_time}–{event.end_time} · {data.slotsPerTeacher} meetings per
          teacher · {data.pupilCount} pupils · {data.parents.length} parents · {data.teachers.length} teachers ·{" "}
          {data.bookingCount} meetings booked
        </p>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <Link href="/office/meetings" className="font-medium text-teal-700 underline">
            See every meeting (master list)
          </Link>
          <a href="/office/meetings.csv" className="text-teal-700 underline">
            Download as a spreadsheet
          </a>
        </p>
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-teal-700">Change the evening</summary>
          <div className="mt-3">
            <SettingsForm event={event} />
          </div>
        </details>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Who is it for?</h2>
        <p className="mt-1 text-sm text-gray-600">
          {event.bookings_open ? (
            <>
              <span className="font-medium text-green-700">Bookings are open</span> for {data.audience}.{" "}
              {data.parents.filter((p) => p.emailed).length} of {data.parents.length} parents have been emailed their
              link.
            </>
          ) : (
            <>
              <span className="font-medium text-gray-900">Bookings are closed.</span> Tick the year groups and open
              bookings: every parent with a child in those years gets an email with their personal link.
            </>
          )}{" "}
          <Link href="/office/emails" className="text-teal-700 underline">
            See the emails
          </Link>
        </p>
        <div className="mt-4">
          <AudienceForm years={data.yearGroups} chosen={data.eventYears} open={event.bookings_open} />
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Upload the school list</h2>
        <p className="mt-1 text-sm text-gray-600">
          One spreadsheet, saved as CSV, with one row per pupil per subject: the pupil, their class, up
          to two parents&apos; emails, the subject, the teacher and the teacher&apos;s room. It can also
          give each pupil&apos;s school email, allergies and dietary needs.{" "}
          <a href="/office/template.csv" className="text-teal-700 underline">
            Download the template
          </a>
          .
        </p>
        <div className="mt-4">
          <UploadForm />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Families</h2>
        <p className="mt-1 text-sm text-gray-600">
          Each parent has their own link, sent to them when bookings open for their child&apos;s year.
        </p>
        <div className="mt-3 overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className={th}>Parent</th>
                <th className={th}>Children</th>
                <th className={th}>Emailed</th>
                <th className={th}>Booked</th>
                <th className={th}>Personal link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.parents.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2">
                    <span className="font-medium">{p.name ?? "—"}</span>
                    <span className="block text-gray-500">{p.email}</span>
                  </td>
                  <td className="px-3 py-2">{p.children.join(", ")}</td>
                  <td className="px-3 py-2">{p.emailed ? "Yes" : "—"}</td>
                  <td className="px-3 py-2">{p.booked}</td>
                  <td className="px-3 py-2">
                    <Link href={`/book/${p.token}`} className="break-all text-teal-700 underline">
                      {origin}/book/{p.token}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Teachers</h2>
        <p className="mt-1 text-sm text-gray-600">Each teacher&apos;s link shows who is coming and when.</p>
        <div className="mt-3 overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className={th}>Teacher</th>
                <th className={th}>Room</th>
                <th className={th}>Booked</th>
                <th className={th}>List link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.teachers.map((t) => (
                <tr key={t.id}>
                  <td className="px-3 py-2 font-medium">{t.name}</td>
                  <td className="px-3 py-2">{t.room ?? "—"}</td>
                  <td className="px-3 py-2">
                    {t.booked} / {data.slotsPerTeacher}
                  </td>
                  <td className="px-3 py-2">
                    <Link href={`/teacher/${t.token}`} className="break-all text-teal-700 underline">
                      {origin}/teacher/{t.token}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <ResetDemoButton />
        <p className="text-sm text-gray-500">Puts back the made-up school and its sample bookings.</p>
      </section>
    </div>
    </div>
  );
}
