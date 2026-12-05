import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import PupilList from "@/components/staff/PupilList";
import StaffBar, { NeedSignIn } from "@/components/staff/StaffBar";
import { listPupils } from "@/lib/records";
import { currentStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Pupils · AIS Booking (prototype)" };

export default function PupilsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="text-gray-500">Loading…</p>}>
        <Pupils />
      </Suspense>
    </main>
  );
}

async function Pupils() {
  await connection();
  const user = await currentStaff();
  if (!user) return <NeedSignIn />;
  const { pupils, years } = await listPupils(user);
  return (
    <div>
      <StaffBar user={user} />
      <h1 className="text-2xl font-semibold">{user.kind === "office" ? "Pupils" : "My pupils"}</h1>
      <p className="mt-1 text-gray-600">
        {user.kind === "office"
          ? "Every pupil in the school. Open a file to see or change their details."
          : "The pupils you teach. Open a file to see their details and notes, or to add a note."}
      </p>
      <div className="mt-6">
        <PupilList pupils={pupils} years={years} />
      </div>
    </div>
  );
}
