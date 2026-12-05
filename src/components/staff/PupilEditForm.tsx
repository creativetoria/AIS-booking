"use client";

import { useActionState } from "react";
import { updatePupilAction, type NoteState } from "@/app/pupils/[id]/actions";

type Pupil = {
  id: number;
  firstName: string;
  lastName: string;
  className: string;
  yearGroup: string | null;
  email: string | null;
  allergies: string | null;
  dietary: string | null;
};

const input = "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2";

export default function PupilEditForm({ pupil }: { pupil: Pupil }) {
  const [state, action, pending] = useActionState<NoteState, FormData>(updatePupilAction.bind(null, pupil.id), null);
  return (
    <form action={action} className="space-y-3 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-gray-600">First name</span>
          <input name="firstName" defaultValue={pupil.firstName} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Surname</span>
          <input name="lastName" defaultValue={pupil.lastName} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Class</span>
          <input name="className" defaultValue={pupil.className} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Year group</span>
          <input name="yearGroup" defaultValue={pupil.yearGroup ?? ""} placeholder="e.g. Year 9" className={input} />
        </label>
      </div>
      <label className="block">
        <span className="text-gray-600">School email</span>
        <input type="email" name="email" defaultValue={pupil.email ?? ""} className={input} />
      </label>
      <label className="block">
        <span className="text-gray-600">Allergies</span>
        <textarea name="allergies" rows={2} defaultValue={pupil.allergies ?? ""} placeholder="None" className={input} />
      </label>
      <label className="block">
        <span className="text-gray-600">Dietary needs</span>
        <input name="dietary" defaultValue={pupil.dietary ?? ""} placeholder="e.g. Vegan, Halal, Vegetarian" className={input} />
      </label>
      <div className="flex items-center gap-3">
        <button
          disabled={pending}
          className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save details"}
        </button>
        {state && <span className={state.ok ? "text-green-700" : "text-red-700"}>{state.message}</span>}
      </div>
    </form>
  );
}
