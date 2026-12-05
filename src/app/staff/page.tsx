import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import StaffBar, { NeedSignIn } from "@/components/staff/StaffBar";
import TeacherEvening from "@/components/staff/TeacherEvening";
import { currentStaff } from "@/lib/session";
import { getTeacherView } from "@/lib/store";
import { isHHMM } from "@/lib/time";

export const metadata: Metadata = { title: "Staff · AIS Booking (prototype)" };

export default function StaffHome({ searchParams }: PageProps<"/staff">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
        <Home searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Home({ searchParams }: Pick<PageProps<"/staff">, "searchParams">) {
  await connection();
  const user = await currentStaff();
  if (!user) return <NeedSignIn />;

  if (user.kind === "office") {
    return (
      <div>
        <StaffBar user={user} />
        <h1 className="text-2xl font-semibold">School office</h1>
        <p className="mt-2 text-gray-600">
          Go to <Link href="/office" className="text-teal-700 underline">parents&apos; evening</Link> or{" "}
          <Link href="/pupils" className="text-teal-700 underline">pupils</Link>.
        </p>
      </div>
    );
  }

  const at = (await searchParams).at;
  const previewAt = typeof at === "string" && isHHMM(at) ? at : null;
  const view = await getTeacherView({ id: user.id });
  if (!view) return <NeedSignIn />;
  return (
    <div>
      <StaffBar user={user} />
      <TeacherEvening view={view} previewAt={previewAt} selfPath="/staff" pupilLinks />
      <p className="mt-6 text-sm text-gray-600">
        Tap a pupil&apos;s name to open their file, or see{" "}
        <Link href="/pupils" className="text-teal-700 underline">
          all your pupils
        </Link>
        .
      </p>
    </div>
  );
}
