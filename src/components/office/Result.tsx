import type { FormState } from "@/app/office/actions";

export function Result({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <div
      role={state.ok ? "status" : "alert"}
      className={`rounded-lg px-4 py-3 text-sm ${state.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}
    >
      <p>{state.message}</p>
      {state.details && (
        <ul className="mt-1 list-disc pl-5">
          {state.details.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
