"use client";

import { useState } from "react";
import type { MasterRow } from "@/lib/store";

// Lower case without accents, so "perez" finds "Pérez".
const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
// "Mr Daniel Hart" sorts under H, not under "Mr".
const surname = (name: string) => plain(name.trim().split(/\s+/).pop() ?? name);
const byTeacher = (a: MasterRow, b: MasterRow) =>
  surname(a.teacher).localeCompare(surname(b.teacher)) || a.teacher.localeCompare(b.teacher);

export default function MasterList({ rows }: { rows: MasterRow[] }) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<"time" | "teacher">("teacher");

  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = rows
    .filter((r) => {
      const text = plain([r.teacher, r.room, r.pupil, r.className, r.subjects.join(" "), r.parentName, r.parentEmail, r.start].join(" "));
      return words.every((w) => text.includes(w));
    })
    .sort((a, b) =>
      order === "time"
        ? a.start.localeCompare(b.start) || byTeacher(a, b)
        : byTeacher(a, b) || a.start.localeCompare(b.start),
    );

  const th = "px-3 py-2 font-medium";
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="min-w-56 flex-1 text-sm">
          <span className="block text-gray-600">Find a teacher, pupil, parent or room</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Hart, or Lily, or 9B"
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="block text-gray-600">Order by</span>
          <select
            value={order}
            onChange={(e) => setOrder(e.target.value as "time" | "teacher")}
            className="mt-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
          >
            <option value="teacher">Teacher, then time</option>
            <option value="time">Time, then teacher</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50"
        >
          Print
        </button>
      </div>

      <p className="mt-3 text-sm text-gray-600">
        {shown.length === rows.length ? `${rows.length} meetings` : `${shown.length} of ${rows.length} meetings`}
      </p>

      <div className="mt-2 overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className={th}>Time</th>
              <th className={th}>Teacher</th>
              <th className={th}>Room</th>
              <th className={th}>Pupil</th>
              <th className={th}>Parent coming</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {shown.map((r, i) => {
              const firstOfGroup = i === 0 || (order === "teacher" ? shown[i - 1].teacher !== r.teacher : shown[i - 1].start !== r.start);
              return (
                <tr key={r.id} className={firstOfGroup && i > 0 ? "border-t-2 border-gray-200" : ""}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono">
                    {r.start}–{r.end}
                  </td>
                  <td className="px-3 py-2 font-medium">{r.teacher}</td>
                  <td className="px-3 py-2">{r.room ?? "—"}</td>
                  <td className="px-3 py-2">
                    {r.pupil}
                    <span className="text-gray-600">
                      {" "}
                      · {r.className} · {r.subjects.join(", ")}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {r.parentName ?? "—"}
                    <span className="block text-gray-500">{r.parentEmail}</span>
                  </td>
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                  {rows.length ? "Nothing matches that search." : "No meetings booked yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
