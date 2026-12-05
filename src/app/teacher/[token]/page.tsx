import { Suspense } from "react";
import { connection } from "next/server";
import TeacherEvening from "@/components/staff/TeacherEvening";
import { getTeacherView } from "@/lib/store";
import { isHHMM } from "@/lib/time";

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
  const view = await getTeacherView({ token });

  if (!view) {
    return (
      <div>
        <h1 className="text-2xl font-semibold">This link isn&apos;t working</h1>
        <p className="mt-2 text-gray-600">Please ask the school office for your current link.</p>
      </div>
    );
  }

  return <TeacherEvening view={view} previewAt={previewAt} selfPath={`/teacher/${token}`} pupilLinks />;
}
