"use server";

import { refresh } from "next/cache";
import { addNote, deleteNote, updatePupil } from "@/lib/records";
import { currentStaff } from "@/lib/session";

export type NoteState = { ok: boolean; message: string; body?: string } | null;

export async function addNoteAction(pupilId: number, _prev: NoteState, formData: FormData): Promise<NoteState> {
  const user = await currentStaff();
  const body = String(formData.get("body") ?? "");
  if (!user) return { ok: false, message: "Please sign in again.", body };
  const result = await addNote(user, Number(pupilId), String(formData.get("visibility") ?? ""), body);
  if (result.ok) refresh();
  return { ...result, body: result.ok ? "" : body };
}

export async function deleteNoteAction(noteId: number) {
  const user = await currentStaff();
  if (!user) return;
  await deleteNote(user, Number(noteId));
  refresh();
}

export async function updatePupilAction(pupilId: number, _prev: NoteState, formData: FormData): Promise<NoteState> {
  const user = await currentStaff();
  if (!user) return { ok: false, message: "Please sign in again." };
  const text = (name: string) => String(formData.get(name) ?? "");
  const result = await updatePupil(user, Number(pupilId), {
    firstName: text("firstName"),
    lastName: text("lastName"),
    className: text("className"),
    yearGroup: text("yearGroup"),
    email: text("email"),
    allergies: text("allergies"),
    dietary: text("dietary"),
  });
  if (result.ok) refresh();
  return result;
}
