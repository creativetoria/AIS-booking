/**
 * Demo sign-in. Staff pick who they are from a list, and a cookie remembers
 * it. In the real system this is replaced by "Sign in with Google" using the
 * school's Google Workspace accounts.
 */
import { cookies } from "next/headers";
import { staffFromKey, type StaffUser } from "./records";

export const SESSION_COOKIE = "ais_demo_staff";

export async function currentStaff(): Promise<StaffUser | null> {
  return staffFromKey((await cookies()).get(SESSION_COOKIE)?.value);
}
