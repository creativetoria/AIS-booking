import Link from "next/link";
import { signOut } from "@/app/signin/actions";
import type { StaffUser } from "@/lib/records";

/** The bar along the top of every staff page. */
export default function StaffBar({ user }: { user: StaffUser }) {
  const links =
    user.kind === "office"
      ? [
          ["/office", "Parents' evening"],
          ["/pupils", "Pupils"],
          ["/office/meetings", "Every meeting"],
          ["/office/emails", "Emails"],
        ]
      : [
          ["/staff", "My evening"],
          ["/pupils", "My pupils"],
        ];
  return (
    <nav className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-gray-200 pb-4 text-sm print:hidden">
      {links.map(([href, label]) => (
        <Link key={href} href={href} className="font-medium text-teal-700 hover:underline">
          {label}
        </Link>
      ))}
      <span className="ml-auto flex items-center gap-3 text-gray-600">
        <span>
          {user.name} <span className="text-gray-400">(demo)</span>
        </span>
        <Link href="/signin" className="underline">
          Switch
        </Link>
        <form action={signOut}>
          <button className="underline">Sign out</button>
        </form>
      </span>
    </nav>
  );
}

/** Shown when a page needs someone signed in, or the school office. */
export function NeedSignIn({ office = false }: { office?: boolean }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">{office ? "This page is for the school office" : "Please sign in"}</h1>
      <p className="mt-2 text-gray-600">
        {office
          ? "Sign in as the school office to see it."
          : "Pupil records are only for staff. In this demo you can pick who to be."}
      </p>
      <Link
        href="/signin"
        className="mt-4 inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
      >
        Sign in
      </Link>
    </div>
  );
}
