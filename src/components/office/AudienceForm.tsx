"use client";

import { useActionState } from "react";
import { closeBookingsAction, openBookingsAction, type FormState } from "@/app/office/actions";
import { Result } from "./Result";

export default function AudienceForm({
  years,
  chosen,
  open,
}: {
  years: string[];
  chosen: string[] | null; // null = whole school
  open: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(openBookingsAction, null);
  return (
    <div className="space-y-3 text-sm">
      <form action={action} className="space-y-3">
        <fieldset>
          <legend className="text-gray-600">Which year groups is it for?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {years.map((y) => (
              <label
                key={y}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 has-[:checked]:border-teal-600 has-[:checked]:bg-teal-50"
              >
                <input
                  type="checkbox"
                  name="years"
                  value={y}
                  defaultChecked={!chosen || chosen.includes(y)}
                  className="accent-teal-700"
                />
                {y}
              </label>
            ))}
          </div>
        </fieldset>
        <button
          disabled={pending}
          className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {pending ? "Saving…" : open ? "Save, and email any families not yet invited" : "Open bookings and email these families"}
        </button>
        <Result state={state} />
      </form>
      {open && (
        <form
          action={closeBookingsAction}
          onSubmit={(e) => {
            if (!confirm("Close bookings? Parents won't be able to book new meetings. Existing bookings stay.")) e.preventDefault();
          }}
        >
          <button className="text-gray-600 underline hover:text-red-700">Close bookings</button>
        </form>
      )}
    </div>
  );
}
