import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { listStaff } from "@/lib/records";
import { signInAs } from "./actions";

export const metadata: Metadata = { title: "Staff sign-in · AIS Booking (prototype)" };

export default function SignInPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-10">
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">Staff</p>
      <h1 className="mt-1 text-2xl font-semibold">Sign in</h1>
      <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Demo sign-in.</strong> Pick who you want to be. In the real system, staff sign in
        with their school Google account and only ever see their own pupils.
      </p>
      <Suspense fallback={<p className="mt-6 text-gray-500">Loading…</p>}>
        <StaffChoices />
      </Suspense>
    </main>
  );
}

async function StaffChoices() {
  await connection();
  const teachers = await listStaff();
  const button =
    "w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left shadow-sm hover:border-teal-400 hover:bg-teal-50";
  return (
    <div className="mt-6 space-y-6">
      <section>
        <h2 className="text-sm font-semibold text-gray-600">School office</h2>
        <form action={signInAs.bind(null, "office")} className="mt-2">
          <button className={button}>
            <span className="font-medium">School office</span>
            <span className="block text-sm text-gray-600">Every pupil, the parents&apos; evening set-up and the emails</span>
          </button>
        </form>
      </section>
      <section>
        <h2 className="text-sm font-semibold text-gray-600">Teachers</h2>
        <ul className="mt-2 space-y-2">
          {teachers.map((t) => (
            <li key={t.id}>
              <form action={signInAs.bind(null, `teacher:${t.id}`)}>
                <button className={button}>
                  <span className="font-medium">{t.name}</span>
                  <span className="block text-sm text-gray-600">{t.room ?? "No room set"}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
