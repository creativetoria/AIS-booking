"use server";

import { refresh } from "next/cache";
import { currentStaff } from "@/lib/session";
import { closeBookings, importSchoolCsv, openBookings, resetToDemo, saveEventSettings } from "@/lib/store";

export type FormState = { ok: boolean; message: string; details?: string[] } | null;

const notOffice = { ok: false, message: "Only the school office can do that. Please sign in again." };
const isOffice = async () => (await currentStaff())?.kind === "office";

export async function openBookingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await isOffice())) return notOffice;
  const result = await openBookings(formData.getAll("years").map(String));
  if (result.ok) refresh();
  return result;
}

export async function closeBookingsAction(): Promise<void> {
  if (!(await isOffice())) return;
  await closeBookings();
  refresh();
}

export async function uploadSpreadsheet(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await isOffice())) return notOffice;
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a CSV file first." };
  if (file.size > 3_000_000) return { ok: false, message: "That file is too big (over 3 MB)." };

  const result = await importSchoolCsv(await file.text());
  if (!result.ok) {
    return { ok: false, message: "Nothing was changed. Please fix these and upload again:", details: result.errors };
  }
  refresh();
  return {
    ok: true,
    message: `Imported ${result.pupils} pupils, ${result.parents} parents and ${result.teachers} teachers. Every family and teacher has a new link. Bookings are closed until you open them under \"Who is it for?\".`,
  };
}

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await isOffice())) return notOffice;
  const text = (name: string) => String(formData.get(name) ?? "");
  const result = await saveEventSettings({
    name: text("name"),
    date: text("date"),
    start_time: text("start_time"),
    end_time: text("end_time"),
    meeting_minutes: Number(text("meeting_minutes")),
    changeover_minutes: Number(text("changeover_minutes")),
  });
  if (result.ok) refresh();
  return result;
}

export async function resetDemo(): Promise<void> {
  if (!(await isOffice())) return;
  await resetToDemo();
  refresh();
}
