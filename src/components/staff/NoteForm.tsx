"use client";

import { useActionState } from "react";
import { addNoteAction, type NoteState } from "@/app/pupils/[id]/actions";

export default function NoteForm({ pupilId, firstName }: { pupilId: number; firstName: string }) {
  const [state, action, pending] = useActionState<NoteState, FormData>(addNoteAction.bind(null, pupilId), null);
  return (
    <form action={action} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <label className="block text-sm">
        <span className="font-medium">Add a note</span>
        <textarea
          name="body"
          rows={3}
          required
          defaultValue={state?.body ?? ""}
          placeholder={`Something to remember about ${firstName}…`}
          className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
        />
      </label>
      <fieldset className="space-y-1 text-sm">
        <legend className="sr-only">Who can see it</legend>
        <label className="flex items-start gap-2">
          <input type="radio" name="visibility" value="shared" defaultChecked className="mt-1 accent-teal-700" />
          <span>
            <strong>Shared</strong>: every member of staff who works with {firstName}
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="radio" name="visibility" value="private" className="mt-1 accent-teal-700" />
          <span>
            <strong>Private</strong>: only you, as a reminder to yourself
          </span>
        </label>
      </fieldset>
      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save note"}
        </button>
        {state && <span className={`text-sm ${state.ok ? "text-green-700" : "text-red-700"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
