import { CSV_COLUMNS } from "@/lib/store";

// One row per pupil per subject. The examples are made up.
const examples = [
  ["Ana", "Example", "7A", "Year 7", "Parent One", "parent.one@example.com", "Parent Two", "parent.two@example.com", "Maths", "Mr Sample Teacher", "Room 12"],
  ["Ana", "Example", "7A", "Year 7", "Parent One", "parent.one@example.com", "Parent Two", "parent.two@example.com", "English", "Ms Another Teacher", "Room 4"],
  ["Ben", "Example", "10C", "Year 10", "Parent One", "parent.one@example.com", "", "", "Maths", "Mr Sample Teacher", "Room 12"],
];

export function GET() {
  const csv = [CSV_COLUMNS.join(","), ...examples.map((r) => r.join(","))].join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ais-booking-template.csv"',
    },
  });
}
