"use client";

import { useActionState } from "react";
import { saveSettings, type FormState } from "@/app/office/actions";
import { Result } from "./Result";

type Settings = {
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  meeting_minutes: number;
  changeover_minutes: number;
};

const input = "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2";

export default function SettingsForm({ event }: { event: Settings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, null);
  return (
    <form action={action} className="space-y-3 text-sm">
      <label className="block">
        <span className="text-gray-600">Name</span>
        <input name="name" defaultValue={event.name} required className={input} />
      </label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-gray-600">Date</span>
          <input type="date" name="date" defaultValue={event.date} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Starts</span>
          <input type="time" name="start_time" defaultValue={event.start_time} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Ends</span>
          <input type="time" name="end_time" defaultValue={event.end_time} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Meeting (minutes)</span>
          <input type="number" name="meeting_minutes" min={3} max={60} defaultValue={event.meeting_minutes} required className={input} />
        </label>
        <label className="block">
          <span className="text-gray-600">Gap between (minutes)</span>
          <input type="number" name="changeover_minutes" min={0} max={30} defaultValue={event.changeover_minutes} required className={input} />
        </label>
      </div>
      <p className="text-gray-500">Changing the times or meeting length clears the bookings already made.</p>
      <button disabled={pending} className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-50">
        {pending ? "Saving…" : "Save"}
      </button>
      <Result state={state} />
    </form>
  );
}
