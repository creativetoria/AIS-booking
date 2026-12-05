"use client";

import { useActionState } from "react";
import { uploadSpreadsheet, type FormState } from "@/app/office/actions";
import { Result } from "./Result";

export default function UploadForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(uploadSpreadsheet, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("This replaces every pupil, parent, teacher, booking and note. Carry on?")) e.preventDefault();
      }}
      className="space-y-3"
    >
      <input
        type="file"
        name="file"
        accept=".csv,text/csv"
        required
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-4 file:py-2 file:font-medium"
      />
      <button disabled={pending} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50">
        {pending ? "Importing…" : "Upload and replace"}
      </button>
      <Result state={state} />
    </form>
  );
}
