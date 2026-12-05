"use server";

import { refresh } from "next/cache";
import { bookForParent, cancelForParent, planForParent, type Pick, type PlanResponse } from "@/lib/store";

export async function findTimes(token: string, picks: Pick[], from: string, to: string): Promise<PlanResponse> {
  return planForParent(String(token), Array.isArray(picks) ? picks : [], String(from), String(to));
}

export async function confirmTimes(
  token: string,
  meetings: { studentId: number; teacherId: number; start: string }[],
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const result = await bookForParent(String(token), Array.isArray(meetings) ? meetings : []);
  if (result.ok) refresh();
  return result;
}

export async function cancelBooking(token: string, appointmentId: number) {
  await cancelForParent(String(token), Number(appointmentId));
  refresh();
}
