import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import StaffBar, { NeedSignIn } from "@/components/staff/StaffBar";
import { currentStaff } from "@/lib/session";
import { listOutbox } from "@/lib/store";
import { formatStamp } from "@/lib/time";

export const metadata: Metadata = { title: "Emails · AIS Booking (prototype)" };

export default function EmailsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
        <Emails />
      </Suspense>
    </main>
  );
}

async function Emails() {
  await connection();
  const user = await currentStaff();
  if (user?.kind !== "office") return <NeedSignIn office />;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const origin = host ? `${/^(localhost|127\.)/.test(host) ? "http" : "https"}://${host}` : "";
  const emails = await listOutbox();

  return (
    <div>
      <StaffBar user={user} />
      <p className="text-sm font-medium uppercase tracking-wide text-teal-700">School office</p>
      <h1 className="mt-1 text-2xl font-semibold">Emails</h1>
      <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <strong>Demo:</strong> these emails are shown here and not really sent. In the real system
        they would go out from the school&apos;s own address.
      </p>
      <ul className="mt-6 space-y-3">
        {emails.map((e) => (
          <li key={e.id} className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <details>
              <summary className="cursor-pointer list-none px-4 py-3">
                <span className="block font-medium">{e.subject}</span>
                <span className="text-sm text-gray-600">
                  To {e.to_name ? `${e.to_name} <${e.to_email}>` : e.to_email} · {formatStamp(e.created_at)}
                </span>
              </summary>
              <div className="whitespace-pre-wrap border-t border-gray-100 px-4 py-3 text-sm">
                {e.body}
                {e.link_path && (
                  <>
                    {"\n\n"}
                    <a href={e.link_path} className="break-all text-teal-700 underline">
                      {origin}
                      {e.link_path}
                    </a>
                  </>
                )}
              </div>
            </details>
          </li>
        ))}
        {emails.length === 0 && <li className="text-sm text-gray-500">No emails yet.</li>}
      </ul>
    </div>
  );
}
