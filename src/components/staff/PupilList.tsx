"use client";

import Link from "next/link";
import { useState } from "react";
import type { PupilSummary } from "@/lib/records";
import Avatar from "./Avatar";

const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function PupilList({ pupils, years }: { pupils: PupilSummary[]; years: string[] }) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");

  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = pupils.filter((p) => {
    if (year && p.yearGroup !== year) return false;
    const text = plain([p.name, p.className, p.yearGroup, p.allergies, p.dietary, p.subjects.join(" ")].join(" "));
    return words.every((w) => text.includes(w));
  });

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1 text-sm">
          <span className="block text-gray-600">Find a pupil</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, class, or e.g. vegan, nuts"
            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="block text-gray-600">Year group</span>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="mt-1 rounded-lg border border-gray-300 bg-white px-3 py-2"
          >
            <option value="">All</option>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-3 text-sm text-gray-600">
        {shown.length === pupils.length ? `${pupils.length} pupils` : `${shown.length} of ${pupils.length} pupils`}
      </p>
      <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={`/pupils/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50">
              <Avatar id={p.id} name={p.name} />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{p.name}</span>
                <span className="text-sm text-gray-600">
                  {" "}
                  · {p.className}
                  {p.yearGroup ? ` · ${p.yearGroup}` : ""}
                  {p.subjects.length ? ` · ${p.subjects.join(", ")}` : ""}
                </span>
                {(p.allergies || p.dietary) && (
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {p.allergies && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-800">Allergy</span>
                    )}
                    {p.dietary && (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-medium text-green-800">
                        {p.dietary}
                      </span>
                    )}
                  </span>
                )}
              </span>
              <span aria-hidden className="text-gray-400">
                ›
              </span>
            </Link>
          </li>
        ))}
        {shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">No pupils match.</li>}
      </ul>
    </div>
  );
}
