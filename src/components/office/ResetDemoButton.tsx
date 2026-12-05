"use client";

import { resetDemo } from "@/app/office/actions";

export default function ResetDemoButton() {
  return (
    <form
      action={resetDemo}
      onSubmit={(e) => {
        if (!confirm("Put back the made-up demo school? This replaces everything, bookings included.")) e.preventDefault();
      }}
    >
      <button className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50">
        Reset to the demo school
      </button>
    </form>
  );
}
