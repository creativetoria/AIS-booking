"use client";

import { useState, useTransition } from "react";
import type { PlanResponse, TeacherChoice } from "@/lib/store";
import { confirmTimes, findTimes } from "@/app/book/[token]/actions";

type Child = {
  id: number;
  name: string;
  firstName: string;
  className: string;
  yearGroup: string | null;
  teachers: TeacherChoice[];
};

const keyOf = (studentId: number, teacherId: number) => `${studentId}:${teacherId}`;

export default function BookingPlanner({
  token,
  childList,
  arriveOptions,
  leaveOptions,
  hasBookings,
}: {
  token: string;
  childList: Child[];
  arriveOptions: string[];
  leaveOptions: string[];
  hasBookings: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [from, setFrom] = useState(arriveOptions[0]);
  const [to, setTo] = useState(leaveOptions[leaveOptions.length - 1]);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const open = (c: Child) => c.teachers.filter((t) => !t.booking);
  const anythingLeft = childList.some((c) => open(c).length > 0);

  function changed() {
    setPlan(null);
    setError(null);
    setDone(null);
  }

  function toggle(key: string) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelected(next);
    changed();
  }

  function toggleAll(c: Child) {
    const keys = open(c).map((t) => keyOf(c.id, t.teacherId));
    const allOn = keys.every((k) => selected.has(k));
    const next = new Set(selected);
    keys.forEach((k) => (allOn ? next.delete(k) : next.add(k)));
    setSelected(next);
    changed();
  }

  function find() {
    changed();
    const picks = [...selected].map((k) => {
      const [studentId, teacherId] = k.split(":").map(Number);
      return { studentId, teacherId };
    });
    startTransition(async () => {
      try {
        const result = await findTimes(token, picks, from, to);
        if (result.ok) setPlan(result);
        else setError(result.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  function confirm() {
    if (!plan?.ok) return;
    const meetings = plan.meetings.map((m) => ({ studentId: m.studentId, teacherId: m.teacherId, start: m.start }));
    startTransition(async () => {
      try {
        const result = await confirmTimes(token, meetings);
        if (result.ok) {
          setSelected(new Set());
          setPlan(null);
          setDone(`Done: ${result.count} meeting${result.count === 1 ? " is" : "s are"} booked. They're listed at the top of this page.`);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setPlan(null);
          setError(result.error);
        }
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <div className="mt-8 space-y-8">
      {done && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
          {done}
        </p>
      )}

      <section>
        <h2 className="text-lg font-semibold">
          {hasBookings ? "Book more teachers" : "1. Which teachers would you like to see?"}
        </h2>
        <div className="mt-3 space-y-4">
          {childList.map((c) => (
            <fieldset key={c.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-baseline justify-between gap-3">
                <legend className="font-semibold">
                  {c.name}{" "}
                  <span className="font-normal text-gray-500">
                    · {c.className}
                    {c.yearGroup ? ` · ${c.yearGroup}` : ""}
                  </span>
                </legend>
                {open(c).length > 1 && (
                  <button type="button" onClick={() => toggleAll(c)} className="shrink-0 text-sm text-teal-700 underline">
                    {open(c).every((t) => selected.has(keyOf(c.id, t.teacherId))) ? "Untick all" : "Tick all"}
                  </button>
                )}
              </div>
              <ul className="mt-3 divide-y divide-gray-100">
                {c.teachers.map((t) => {
                  const key = keyOf(c.id, t.teacherId);
                  return (
                    <li key={key}>
                      <label className={`flex items-start gap-3 py-2.5 ${t.booking ? "opacity-70" : "cursor-pointer"}`}>
                        <input
                          type="checkbox"
                          className="mt-1 size-4 accent-teal-700"
                          disabled={!!t.booking || pending}
                          checked={!!t.booking || selected.has(key)}
                          onChange={() => toggle(key)}
                        />
                        <span className="text-sm">
                          <span className="font-medium">{t.name}</span>
                          <span className="text-gray-600"> · {t.subjects.join(", ")}</span>
                          {t.booking && (
                            <span className="block text-teal-800">
                              {t.booking.byMe
                                ? `You're booked at ${t.booking.start}`
                                : `${c.firstName}'s other parent, ${t.booking.byName}, has already booked this meeting for ${t.booking.start}`}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ))}
        </div>
      </section>

      {anythingLeft && (
        <section>
          <h2 className="text-lg font-semibold">{hasBookings ? "When can you be there?" : "2. When can you be at school?"}</h2>
          <div className="mt-3 flex flex-wrap gap-4">
            <label className="text-sm">
              <span className="block text-gray-600">I can arrive from</span>
              <select
                value={from}
                disabled={pending}
                onChange={(e) => {
                  setFrom(e.target.value);
                  changed();
                }}
                className="mt-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
              >
                {arriveOptions.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="block text-gray-600">I need to leave by</span>
              <select
                value={to}
                disabled={pending}
                onChange={(e) => {
                  setTo(e.target.value);
                  changed();
                }}
                className="mt-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
              >
                {leaveOptions.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={find}
            disabled={pending || selected.size === 0}
            className="mt-5 rounded-lg bg-teal-700 px-5 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {pending && !plan ? "Finding times…" : "Find my times"}
          </button>
          {selected.size === 0 && <p className="mt-2 text-sm text-gray-500">Tick at least one teacher first.</p>}
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {plan?.ok && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">
            {plan.meetings.length ? "3. Your evening" : "No times found"}
          </h2>
          {plan.meetings.length > 0 && (
            <>
              <p className="mt-1 text-sm text-gray-600">
                From {plan.meetings[0].start} to {plan.meetings[plan.meetings.length - 1].end}. Nothing is booked
                until you press the button below.
              </p>
              <ol className="mt-3 divide-y divide-gray-100">
                {plan.meetings.map((m) => (
                  <li key={keyOf(m.studentId, m.teacherId)} className="flex gap-4 py-2.5 text-sm">
                    <span className="w-24 shrink-0 font-mono font-semibold">
                      {m.start}–{m.end}
                    </span>
                    <span>
                      <span className="font-medium">{m.teacherName}</span>
                      <span className="text-gray-600">
                        {" "}
                        · {m.subjects.join(", ")} · {m.childName}
                      </span>
                      <span className="block font-medium text-teal-800">{m.room ?? "Room to be confirmed"}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
          {plan.notPlaced.length > 0 && (
            <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-medium">
                {plan.meetings.length ? "These didn't fit in your time:" : "None of these teachers is free in your time:"}
              </p>
              <ul className="mt-1 list-disc pl-5">
                {plan.notPlaced.map((n) => (
                  <li key={`${n.childName}-${n.teacherName}`}>
                    {n.teacherName} ({n.childName})
                  </li>
                ))}
              </ul>
              <p className="mt-1">Try arriving earlier or leaving later, then find times again.</p>
            </div>
          )}
          {plan.meetings.length > 0 && (
            <button
              type="button"
              onClick={confirm}
              disabled={pending}
              className="mt-5 rounded-lg bg-teal-700 px-5 py-2.5 font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {pending ? "Booking…" : `Book ${plan.meetings.length === 1 ? "this meeting" : `these ${plan.meetings.length} meetings`}`}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
