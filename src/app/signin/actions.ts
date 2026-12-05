"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { staffFromKey } from "@/lib/records";
import { SESSION_COOKIE } from "@/lib/session";

export async function signInAs(key: string) {
  const user = await staffFromKey(String(key));
  if (!user) redirect("/signin");
  (await cookies()).set(SESSION_COOKIE, user.key, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect(user.kind === "office" ? "/office" : "/staff");
}

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/signin");
}
