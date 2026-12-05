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
  allergies?: string;
  dietary?: string;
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
    dietary: "Vegan",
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
    allergies: "Peanuts and tree nuts. Carries an EpiPen; a spare is kept in the school office.",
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
    dietary: "Vegetarian",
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
    allergies: "Lactose intolerant",
    dietary: "Halal",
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
  {
    first: "Isla",
    last: "Moreno",
    className: "11A",
    year: "Year 11",
    allergies: "Coeliac: no gluten",
    parents: [["Carmen Moreno", "carmen.moreno@example.com"]],
    subjects: [
      ["Maths", "hart"],
      ["English", "perez"],
      ["Spanish", "marin"],
      ["Science", "okafor"],
      ["Geography", "whitfield"],
      ["Art", "rahman"],
    ],
  },
  {
    first: "Leo",
    last: "Fischer",
    className: "8A",
    year: "Year 8",
    parents: [
      ["Petra Fischer", "petra.fischer@example.com"],
      ["Hugo Fischer", "hugo.fischer@example.com"],
    ],
    subjects: [
      ["Maths", "hart"],
      ["English", "perez"],
      ["Science", "okafor"],
      ["French", "dubois"],
      ["History", "reid"],
      ["Art", "rahman"],
    ],
  },
];

const plainEmail = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** The demo school as spreadsheet rows, in the same shape as a real upload. */
export const DEMO_ROWS: Record<string, string>[] = PUPILS.flatMap((p) =>
  p.subjects.map(([subject, t]) => ({
    pupil_first_name: p.first,
    pupil_last_name: p.last,
    class: p.className,
    year_group: p.year,
    pupil_email: `${plainEmail(p.first)}.${plainEmail(p.last)}@pupils.example.com`,
    allergies: p.allergies ?? "",
    dietary: p.dietary ?? "",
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
  "carmen.moreno@example.com": "demo-carmen",
  "petra.fischer@example.com": "demo-petra",
  "hugo.fischer@example.com": "demo-hugo",
};
export const DEMO_TEACHER_TOKENS: Record<string, string> = Object.fromEntries(
  Object.entries(T).map(([key, [name]]) => [name, `demo-${key}`]),
);

/** Bookings other families have already made, so the evening is part-full. */
export const DEMO_BOOKINGS: { parent: string; pupil: string; teacher: TeacherKey; start: string }[] = [
  { parent: "kirsten.jensen@example.com", pupil: "Noah", teacher: "hart", start: "15:40" },
  { parent: "kirsten.jensen@example.com", pupil: "Noah", teacher: "perez", start: "15:52" },
  { parent: "kirsten.jensen@example.com", pupil: "Noah", teacher: "okafor", start: "16:04" },
  { parent: "sophie.wilson@example.com", pupil: "Jack", teacher: "perez", start: "15:40" },
  { parent: "sophie.wilson@example.com", pupil: "Jack", teacher: "hart", start: "15:52" },
  { parent: "sophie.wilson@example.com", pupil: "Jack", teacher: "dubois", start: "16:04" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "hart", start: "16:04" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "okafor", start: "16:16" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "reid", start: "16:28" },
  { parent: "omar.ahmed@example.com", pupil: "Zara", teacher: "marin", start: "16:40" },
  // Lily's dad has already booked PE; her mum will see that on her page.
  { parent: "mark.turner@example.com", pupil: "Lily", teacher: "serrano", start: "17:40" },
];
export const demoTeacherName = (key: TeacherKey) => T[key][0];

/** Notes already on pupils' files. author: a teacher, or "office". */
export const DEMO_NOTES: { pupil: string; author: TeacherKey | "office"; visibility: "shared" | "private"; body: string }[] = [
  { pupil: "Lily", author: "hart", visibility: "shared", body: "Lily has really improved with fractions this term. Worth suggesting 10 minutes of practice at home to keep it going." },
  { pupil: "Lily", author: "reid", visibility: "private", body: "Remind Lily's parents the history project is due on Friday." },
  { pupil: "Lily", author: "office", visibility: "shared", body: "Vegan: the canteen has been told and has a weekly menu for her." },
  { pupil: "Oliver", author: "office", visibility: "shared", body: "Peanut and tree nut allergy. EpiPen in his bag; a spare is in the school office." },
  { pupil: "Oliver", author: "dubois", visibility: "shared", body: "Very confident speaking French in class. Could try the Year 8 reading group." },
  { pupil: "Zara", author: "okafor", visibility: "shared", body: "Missed two science lessons in November. Catch-up sheet sent home; check it came back." },
  { pupil: "Noah", author: "hart", visibility: "private", body: "Ask Noah's mum about the maths club on Wednesdays." },
];

/** The demo evening: the first Thursday at least a week from today. */
export function demoEvent() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 7);
  while (d.getUTCDay() !== 4) d.setUTCDate(d.getUTCDate() + 1);
  return {
    name: "Parents' Evening (demo)",
    date: d.toISOString().slice(0, 10),
    start_time: "15:40",
    end_time: "18:00",
    meeting_minutes: 10,
    changeover_minutes: 2,
    year_groups: null,
  };
}
