/**
 * The made-up demo school. Every name here is invented; the emails use
 * example.com, which can never receive mail.
 *
 * Demo links use fixed, readable codes (/book/demo-emma) so they keep
 * working after a redeploy. Real imports get long random codes instead.
 */

const T = {
  hart: ["Mr Daniel Hart", "Room 12"],
  perez: ["Ms Laura Pérez", "Room 4"],
  marin: ["Sra Sofía Marín", "Room 7"],
  okafor: ["Mr Tom Okafor", "Science Lab 2"],
  reid: ["Ms Hannah Reid", "Room 9"],
  serrano: ["Mr Diego Serrano", "Sports Hall"],
  dubois: ["Mme Claire Dubois", "Room 5"],
  whitfield: ["Mr Ben Whitfield", "Room 10"],
  rahman: ["Ms Nadia Rahman", "Art Studio"],
} as const;
type TeacherKey = keyof typeof T;

type Pupil = {
  first: string;
  last: string;
  className: string;
  year: string;
  parents: [string, string][]; // [name, email]
  subjects: [string, TeacherKey][];
};

const year9: [string, TeacherKey][] = [
  ["Maths", "hart"],
  ["English", "perez"],
  ["Spanish", "marin"],
  ["Science", "okafor"],
  ["History", "reid"],
  ["PE", "serrano"],
];
const year7: [string, TeacherKey][] = [
  ["Maths", "hart"],
  ["English", "perez"],
  ["Science", "okafor"],
  ["French", "dubois"],
  ["Geography", "whitfield"],
  ["Art", "rahman"],
];

const PUPILS: Pupil[] = [
  {
    // Parents in two households, each with their own link.
    first: "Lily",
    last: "Turner",
    className: "9B",
    year: "Year 9",
    parents: [
      ["Emma Collins", "emma.collins@example.com"],
      ["Mark Turner", "mark.turner@example.com"],
    ],
    subjects: year9,
  },
  {
    // Brother and sister: one link covers both.
    first: "Oliver",
    last: "Martín",
    className: "7A",
    year: "Year 7",
    parents: [
      ["Ana Martín", "ana.martin@example.com"],
      ["Javier Martín", "javier.martin@example.com"],
    ],
    subjects: year7,
  },
  {
    first: "Mia",
    last: "Martín",
    className: "10C",
    year: "Year 10",
    parents: [
      ["Ana Martín", "ana.martin@example.com"],
      ["Javier Martín", "javier.martin@example.com"],
    ],
    subjects: [
      ["Maths", "hart"],
      ["English", "perez"],
      ["Spanish", "marin"],
      ["Science", "okafor"],
      ["Geography", "whitfield"],
      ["PE", "serrano"],
    ],
  },
  {
    first: "Noah",
    last: "Jensen",
    className: "8A",
    year: "Year 8",
    parents: [["Kirsten Jensen", "kirsten.jensen@example.com"]],
    subjects: [
      ["Maths", "hart"],
      ["English", "perez"],
      ["Science", "okafor"],
      ["French", "dubois"],
      ["History", "reid"],
      ["Art", "rahman"],
    ],
  },
  {
    first: "Zara",
    last: "Ahmed",
    className: "9B",
    year: "Year 9",
    parents: [
      ["Omar Ahmed", "omar.ahmed@example.com"],
      ["Leila Ahmed", "leila.ahmed@example.com"],
    ],
    subjects: year9,
  },
  {
    first: "Jack",
    last: "Wilson",
    className: "7A",
    year: "Year 7",
    parents: [["Sophie Wilson", "sophie.wilson@example.com"]],
    subjects: year7,
  },
];

/** The demo school as spreadsheet rows, in the same shape as a real upload. */
export const DEMO_ROWS: Record<string, string>[] = PUPILS.flatMap((p) =>
  p.subjects.map(([subject, t]) => ({
    pupil_first_name: p.first,
    pupil_last_name: p.last,
    class: p.className,
    year_group: p.year,
    parent1_name: p.parents[0][0],
    parent1_email: p.parents[0][1],
    parent2_name: p.parents[1]?.[0] ?? "",
    parent2_email: p.parents[1]?.[1] ?? "",
    subject,
    teacher: T[t][0],
    room: T[t][1],
  })),
);

/** Fixed link codes for the demo, by parent email and by teacher name. */
export const DEMO_PARENT_TOKENS: Record<string, string> = {
  "emma.collins@example.com": "demo-emma",
  "mark.turner@example.com": "demo-mark",
  "ana.martin@example.com": "demo-ana",
  "javier.martin@example.com": "demo-javier",
  "kirsten.jensen@example.com": "demo-kirsten",
  "omar.ahmed@example.com": "demo-omar",
  "leila.ahmed@example.com": "demo-leila",
  "sophie.wilson@example.com": "demo-sophie",
};
export const DEMO_TEACHER_TOKENS: Record<string, string> = Object.fromEntries(
  Object.entries(T).map(([key, [name]]) => [name, `demo-${key}`]),
);

/** Bookings other families have already made, so the evening is part-full. */
export const DEMO_BOOKINGS: { parent: string; pupil: string; teacher: TeacherKey; start: string }[] = [
  { parent: "kirsten.jensen@example.com", pupil: "Noah", teacher: "hart", start: "16:00" },
  { parent: "kirsten.jensen@example.com", pupil: "Noah", teacher: "perez", start: "16:12" },
  { parent: "kirsten.jensen@example.com", pupil: "Noah", teacher: "okafor", start: "16:24" },
  { parent: "sophie.wilson@example.com", pupil: "Jack", teacher: "perez", start: "16:00" },
  { parent: "sophie.wilson@example.com", pupil: "Jack", teacher: "hart", start: "16:12" },
  { parent: "sophie.wilson@example.com", pupil: "Jack", teacher: "dubois", start: "16:24" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "hart", start: "16:24" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "okafor", start: "16:36" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "reid", start: "16:48" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "marin", start: "17:00" },
  // Lily's dad has already booked PE; her mum will see that on her page.
  { parent: "mark.turner@example.com", pupil: "Lily", teacher: "serrano", start: "18:00" },
];
export const demoTeacherName = (key: TeacherKey) => T[key][0];

/** The demo evening: the first Thursday at least a week from today. */
export function demoEvent() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 7);
  while (d.getUTCDay() !== 4) d.setUTCDate(d.getUTCDate() + 1);
  return {
    name: "Parents' Evening (demo)",
    date: d.toISOString().slice(0, 10),
    start_time: "16:00",
    end_time: "19:00",
    meeting_minutes: 10,
    changeover_minutes: 2,
    year_groups: null,
  };
}
