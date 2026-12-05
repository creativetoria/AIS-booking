/**
 * Everything that reads or changes booking data. Only server code imports
 * this file (pages, server actions, route handlers).
 */
import crypto from "node:crypto";
import type { Knex } from "knex";
import { ensureSchema, getDb } from "./db";
import { parseCsv } from "./csv";
import {
  DEMO_BOOKINGS,
  DEMO_NOTES,
  DEMO_PARENT_TOKENS,
  DEMO_ROWS,
  DEMO_TEACHER_TOKENS,
  demoEvent,
  demoTeacherName,
} from "./demo";
import { planMeetings } from "./schedule";
import { formatDate, isHHMM, slotStarts, toHHMM, toMinutes } from "./time";

// ---------------------------------------------------------------- setup

const ready = globalThis as unknown as { aisReady?: Promise<void> };

/** The database, with tables created and the demo school loaded if empty. */
export async function db(): Promise<Knex> {
  const { knex } = getDb();
  ready.aisReady ??= (async () => {
    await ensureSchema(knex);
    const row = await knex("events").count({ n: "*" }).first();
    if (Number(row?.n ?? 0) === 0) await loadDemo(knex);
  })().catch((err) => {
    ready.aisReady = undefined; // try again on the next request
    throw err;
  });
  await ready.aisReady;
  return knex;
}

export type EventRow = {
  id: number;
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  meeting_minutes: number;
  changeover_minutes: number;
  year_groups: string | null; // "Year 9,Year 10"; empty means the whole school
  bookings_open: boolean;
};

/** There is one parents' evening at a time for now. */
export async function getEvent(k: Knex): Promise<EventRow> {
  const e = await k("events").orderBy("id").first();
  if (!e) throw new Error("No event set up");
  return {
    ...e,
    meeting_minutes: Number(e.meeting_minutes),
    changeover_minutes: Number(e.changeover_minutes),
    bookings_open: Boolean(Number(e.bookings_open)),
  };
}

/** The year groups the evening is for, or null for the whole school. */
export function eventYears(event: EventRow): string[] | null {
  const list = (event.year_groups ?? "").split(",").map((y) => y.trim()).filter(Boolean);
  return list.length ? list : null;
}

export function isForYear(event: EventRow, yearGroup: string | null) {
  const years = eventYears(event);
  return !years || (yearGroup !== null && years.includes(yearGroup));
}

/** "Year 7" < "Year 10": sort year groups by their number. */
export function sortYears(years: string[]) {
  const num = (y: string) => Number(y.match(/\d+/)?.[0] ?? 999);
  return [...years].sort((a, b) => num(a) - num(b) || a.localeCompare(b));
}

/** "Years 9, 10 and 11", "Year 9" or "the whole school". */
export function describeYears(years: string[] | null) {
  if (!years) return "the whole school";
  const sorted = sortYears(years);
  if (sorted.length === 1) return sorted[0];
  const nums = sorted.map((y) => y.replace(/^Year\s+/i, ""));
  const allYears = sorted.every((y) => /^Year\s+/i.test(y));
  const list = (items: string[]) => `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  return allYears ? `Years ${list(nums)}` : list(sorted);
}

const newToken = () => crypto.randomBytes(12).toString("base64url");

const fullName = (s: { first_name: string; last_name: string }) => `${s.first_name} ${s.last_name}`;

/** "Mr Daniel Hart" -> "hart", so teacher lists sort by surname, not title. */
const surnameKey = (name: string) =>
  (name.trim().split(/\s+/).pop() ?? name).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function isUniqueViolation(err: unknown) {
  const e = err as { code?: string; message?: string };
  return e?.code === "ER_DUP_ENTRY" || e?.code === "SQLITE_CONSTRAINT_UNIQUE" || /UNIQUE constraint/.test(e?.message ?? "");
}

async function insertChunked(trx: Knex, table: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += 200) await trx(table).insert(rows.slice(i, i + 200));
}

// ---------------------------------------------------------------- the spreadsheet

export const CSV_COLUMNS = [
  "pupil_first_name",
  "pupil_last_name",
  "class",
  "year_group",
  "parent1_name",
  "parent1_email",
  "parent2_name",
  "parent2_email",
  "subject",
  "teacher",
  "room",
  "pupil_email",
  "allergies",
  "dietary",
] as const;
const REQUIRED = ["pupil_first_name", "pupil_last_name", "class", "parent1_email", "subject", "teacher"] as const;

type SchoolRow = Record<(typeof CSV_COLUMNS)[number], string>;

const looksLikeEmail = (v: string) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v);

/** Checks an uploaded spreadsheet. Nothing is saved if there are any errors. */
export function readSchoolCsv(text: string): { rows: SchoolRow[]; errors: string[] } {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [], errors: ["The file is empty, or has a header row and nothing else."] };

  const header = table[0].map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  const missing = REQUIRED.filter((c) => !header.includes(c));
  if (missing.length) {
    return { rows: [], errors: [`Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Download the template to see the layout.`] };
  }

  const rows: SchoolRow[] = [];
  const errors: string[] = [];
  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const row = Object.fromEntries(
      CSV_COLUMNS.map((c) => [c, (cells[header.indexOf(c)] ?? "").trim()]),
    ) as SchoolRow;
    row.parent1_email = row.parent1_email.toLowerCase();
    row.parent2_email = row.parent2_email.toLowerCase();

    const empty = REQUIRED.filter((c) => !row[c]);
    if (empty.length) errors.push(`Row ${line}: ${empty.join(", ")} ${empty.length > 1 ? "are" : "is"} empty.`);
    if (row.parent1_email && !looksLikeEmail(row.parent1_email)) errors.push(`Row ${line}: "${row.parent1_email}" is not an email address.`);
    if (row.parent2_email && !looksLikeEmail(row.parent2_email)) errors.push(`Row ${line}: "${row.parent2_email}" is not an email address.`);
    rows.push(row);
  });

  if (errors.length > 15) errors.splice(15, errors.length, `…and ${errors.length - 15} more problems.`);
  return { rows, errors };
}

/** Replaces all pupils, parents, teachers and bookings with these rows. */
async function replaceSchoolData(
  trx: Knex.Transaction,
  rows: SchoolRow[],
  tokens: { parent?: Record<string, string>; teacher?: Record<string, string> } = {},
) {
  for (const t of ["appointments", "notes", "outbox", "student_teachers", "student_parents", "students", "parents", "teachers"]) {
    await trx(t).del();
  }

  const teacherIds = new Map<string, number>();
  const parentIds = new Map<string, number>();
  const studentIds = new Map<string, number>();
  const links = new Map<string, { student_id: number; teacher_id: number; subject: string }>();
  const families = new Map<string, { student_id: number; parent_id: number }>();

  // First pass: one entry per teacher, keeping the first room and name given.
  const teachers = new Map<string, { name: string; room: string }>();
  const parents = new Map<string, { name: string }>();
  const pupilInfo = new Map<string, { email: string; allergies: string; dietary: string }>();
  const pupilKeyOf = (r: SchoolRow) => `${r.pupil_first_name}|${r.pupil_last_name}|${r.class}`.toLowerCase();
  for (const r of rows) {
    const info = pupilInfo.get(pupilKeyOf(r)) ?? { email: "", allergies: "", dietary: "" };
    info.email ||= r.pupil_email;
    info.allergies ||= r.allergies;
    info.dietary ||= r.dietary;
    pupilInfo.set(pupilKeyOf(r), info);
    const t = teachers.get(r.teacher.toLowerCase());
    if (!t) teachers.set(r.teacher.toLowerCase(), { name: r.teacher, room: r.room });
    else if (!t.room && r.room) t.room = r.room;
    for (const [name, email] of [
      [r.parent1_name, r.parent1_email],
      [r.parent2_name, r.parent2_email],
    ]) {
      if (!email) continue;
      const p = parents.get(email);
      if (!p) parents.set(email, { name });
      else if (!p.name && name) p.name = name;
    }
  }

  for (const [key, t] of teachers) {
    const [id] = await trx("teachers").insert({
      name: t.name,
      room: t.room || null,
      token: tokens.teacher?.[t.name] ?? newToken(),
    });
    teacherIds.set(key, Number(id));
  }
  for (const [email, p] of parents) {
    const [id] = await trx("parents").insert({
      name: p.name || null,
      email,
      token: tokens.parent?.[email] ?? newToken(),
    });
    parentIds.set(email, Number(id));
  }

  for (const r of rows) {
    const pupilKey = pupilKeyOf(r);
    let studentId = studentIds.get(pupilKey);
    if (studentId === undefined) {
      const info = pupilInfo.get(pupilKey)!;
      const [id] = await trx("students").insert({
        first_name: r.pupil_first_name,
        last_name: r.pupil_last_name,
        class_name: r.class,
        year_group: r.year_group || null,
        email: info.email.toLowerCase() || null,
        allergies: info.allergies || null,
        dietary: info.dietary || null,
      });
      studentId = Number(id);
      studentIds.set(pupilKey, studentId);
    }
    const teacherId = teacherIds.get(r.teacher.toLowerCase())!;
    links.set(`${studentId}|${teacherId}|${r.subject.toLowerCase()}`, {
      student_id: studentId,
      teacher_id: teacherId,
      subject: r.subject,
    });
    for (const email of [r.parent1_email, r.parent2_email]) {
      if (!email) continue;
      const parentId = parentIds.get(email)!;
      families.set(`${studentId}|${parentId}`, { student_id: studentId, parent_id: parentId });
    }
  }

  await insertChunked(trx, "student_teachers", [...links.values()]);
  await insertChunked(trx, "student_parents", [...families.values()]);
  return { pupils: studentIds.size, parents: parentIds.size, teachers: teacherIds.size };
}

export async function importSchoolCsv(text: string) {
  const { rows, errors } = readSchoolCsv(text);
  if (errors.length) return { ok: false as const, errors };
  const k = await db();
  const counts = await k.transaction(async (trx) => {
    const result = await replaceSchoolData(trx, rows);
    // New families: the office opens bookings (and emails them) when ready.
    await trx("events").update({ bookings_open: false });
    return result;
  });
  return { ok: true as const, ...counts };
}

async function loadDemo(k: Knex) {
  await k.transaction(async (trx) => {
    await trx("appointments").del();
    await trx("events").del();
    const [eventId] = await trx("events").insert(demoEvent());
    await replaceSchoolData(trx, DEMO_ROWS as SchoolRow[], {
      parent: DEMO_PARENT_TOKENS,
      teacher: DEMO_TEACHER_TOKENS,
    });
    const meeting = demoEvent().meeting_minutes;
    for (const b of DEMO_BOOKINGS) {
      const parent = await trx("parents").where({ email: b.parent }).first();
      const teacher = await trx("teachers").where({ name: demoTeacherName(b.teacher) }).first();
      const student = await trx("students")
        .join("student_parents", "students.id", "student_parents.student_id")
        .where({ "student_parents.parent_id": parent.id, "students.first_name": b.pupil })
        .first("students.id");
      await trx("appointments").insert({
        event_id: Number(eventId),
        student_id: student.id,
        teacher_id: teacher.id,
        parent_id: parent.id,
        start_time: b.start,
        end_time: toHHMM(toMinutes(b.start) + meeting),
      });
    }
    for (const n of DEMO_NOTES) {
      const student = await trx("students").where({ first_name: n.pupil }).first();
      const teacher = n.author === "office" ? null : await trx("teachers").where({ name: demoTeacherName(n.author) }).first();
      await trx("notes").insert({
        student_id: student.id,
        author_kind: teacher ? "teacher" : "office",
        teacher_id: teacher?.id ?? null,
        visibility: n.visibility,
        body: n.body,
      });
    }
    // The demo evening is open to Years 7 to 10 and their invitations "sent",
    // so the office can try adding Year 11 and see that family's email appear.
    await trx("events").update({ bookings_open: true, year_groups: "Year 7,Year 8,Year 9,Year 10" });
    await writeInvitations(trx, await getEvent(trx));
  });
}

// ---------------------------------------------------------------- opening bookings

/**
 * Writes an invitation email to every parent with a child in the evening's
 * year groups who hasn't had one for this evening yet. Returns how many.
 */
async function writeInvitations(k: Knex, event: EventRow): Promise<number> {
  const rows = await k("parents")
    .join("student_parents", "parents.id", "student_parents.parent_id")
    .join("students", "students.id", "student_parents.student_id")
    .select("parents.id", "parents.name", "parents.email", "parents.token", "students.first_name", "students.year_group")
    .orderBy(["parents.name", "students.first_name"]);
  const already = new Set(
    (await k("outbox").where({ event_id: event.id }).select("to_email")).map((r) => r.to_email as string),
  );

  const families = new Map<number, { name: string | null; email: string; token: string; children: string[] }>();
  for (const r of rows) {
    if (!isForYear(event, r.year_group) || already.has(r.email)) continue;
    const f = families.get(r.id) ?? { name: r.name, email: r.email, token: r.token, children: [] as string[] };
    f.children.push(r.first_name);
    families.set(r.id, f);
  }

  const when = `from ${event.start_time} until ${event.end_time} on ${formatDate(event.date)}`;
  const emails = [...families.values()].map((f) => {
    const kids = f.children.length > 1 ? `${f.children.slice(0, -1).join(", ")} and ${f.children.at(-1)}` : f.children[0];
    return {
      event_id: event.id,
      to_email: f.email,
      to_name: f.name,
      subject: `Book your parents' evening meetings for ${kids}`,
      body: [
        `Dear ${f.name ?? "parent"},`,
        "",
        `Parents' evening for ${describeYears(eventYears(event))} runs ${when}.`,
        "",
        `Use your personal link below to choose which of ${kids}'s teachers you would like to see and when you can come. Every meeting is booked in one go, and you'll see which room each teacher is in.`,
        "",
        "This link is personal to you. Please don't share it.",
      ].join("\n"),
      link_path: `/book/${f.token}`,
    };
  });
  await insertChunked(k, "outbox", emails);
  return emails.length;
}

export async function openBookings(years: string[]): Promise<{ ok: boolean; message: string }> {
  const k = await db();
  const available = await listYearGroups();
  const chosen = years.filter((y) => available.includes(y));
  if (!chosen.length) return { ok: false, message: "Tick at least one year group." };
  const wholeSchool = available.every((y) => chosen.includes(y));

  let sent = 0;
  await k.transaction(async (trx) => {
    const event = await getEvent(trx);
    await trx("events").where({ id: event.id }).update({
      bookings_open: true,
      year_groups: wholeSchool ? null : sortYears(chosen).join(","),
    });
    sent = await writeInvitations(trx, await getEvent(trx));
  });
  const who = describeYears(wholeSchool ? null : chosen);
  return {
    ok: true,
    message: sent
      ? `Bookings are open for ${who}. ${sent} famil${sent === 1 ? "y has" : "ies have"} been emailed their link.`
      : `Bookings are open for ${who}. Every family in those years already had their email.`,
  };
}

export async function closeBookings() {
  const k = await db();
  await k("events").update({ bookings_open: false });
}

export async function listYearGroups(): Promise<string[]> {
  const k = await db();
  const rows = await k("students").distinct("year_group").whereNotNull("year_group");
  return sortYears(rows.map((r) => r.year_group as string));
}

export async function listOutbox() {
  const k = await db();
  return (await k("outbox").orderBy("id", "desc")) as {
    id: number;
    to_email: string;
    to_name: string | null;
    subject: string;
    body: string;
    link_path: string | null;
    created_at: string;
  }[];
}

export async function resetToDemo() {
  const k = await db();
  await loadDemo(k);
}

// ---------------------------------------------------------------- office

export async function getOfficeOverview() {
  const k = await db();
  const event = await getEvent(k);

  const teachers = await k("teachers").select("id", "name", "room", "token").orderBy("name");
  const parents = await k("parents").select("id", "name", "email", "token").orderBy(["name", "email"]);
  const emailed = new Set(
    (await k("outbox").where({ event_id: event.id }).select("to_email")).map((r) => r.to_email as string),
  );
  const children = await k("student_parents")
    .join("students", "students.id", "student_parents.student_id")
    .select("student_parents.parent_id", "students.first_name", "students.last_name", "students.class_name")
    .orderBy("students.first_name");
  const perTeacher: { teacher_id: number; n: number | string }[] = await k("appointments")
    .where({ event_id: event.id })
    .select("teacher_id", k.raw("count(*) as n"))
    .groupBy("teacher_id");
  const perParent: { parent_id: number; n: number | string }[] = await k("appointments")
    .where({ event_id: event.id })
    .select("parent_id", k.raw("count(*) as n"))
    .groupBy("parent_id");
  const pupilCount = await k("students").count({ n: "*" }).first();

  const tCount = new Map(perTeacher.map((r) => [Number(r.teacher_id), Number(r.n)]));
  const pCount = new Map(perParent.map((r) => [Number(r.parent_id), Number(r.n)]));

  return {
    event,
    yearGroups: await listYearGroups(),
    eventYears: eventYears(event),
    audience: describeYears(eventYears(event)),
    slotsPerTeacher: slotStarts(event).length,
    pupilCount: Number(pupilCount?.n ?? 0),
    bookingCount: [...pCount.values()].reduce((a, b) => a + b, 0),
    teachers: teachers
      .map((t) => ({ ...t, booked: tCount.get(t.id) ?? 0 }))
      .sort((a, b) => surnameKey(a.name).localeCompare(surnameKey(b.name)) || a.name.localeCompare(b.name)),
    parents: parents.map((p) => ({
      ...p,
      children: children
        .filter((c) => c.parent_id === p.id)
        .map((c) => `${fullName(c)} (${c.class_name})`),
      booked: pCount.get(p.id) ?? 0,
      emailed: emailed.has(p.email),
    })),
  };
}

export async function saveEventSettings(input: {
  name: string;
  date: string;
  start_time: string;
  end_time: string;
  meeting_minutes: number;
  changeover_minutes: number;
}): Promise<{ ok: boolean; message: string }> {
  const name = input.name.trim().slice(0, 120);
  if (!name) return { ok: false, message: "Give the evening a name." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { ok: false, message: "Choose a date." };
  if (!isHHMM(input.start_time) || !isHHMM(input.end_time)) return { ok: false, message: "Choose a start and end time." };
  if (toMinutes(input.end_time) <= toMinutes(input.start_time)) return { ok: false, message: "The end time must be after the start time." };
  if (!(input.meeting_minutes >= 3 && input.meeting_minutes <= 60)) return { ok: false, message: "Meetings must be 3 to 60 minutes long." };
  if (!(input.changeover_minutes >= 0 && input.changeover_minutes <= 30)) return { ok: false, message: "The gap between meetings must be 0 to 30 minutes." };
  if (toMinutes(input.start_time) + input.meeting_minutes > toMinutes(input.end_time)) return { ok: false, message: "There isn't room for a single meeting in those times." };

  const k = await db();
  const event = await getEvent(k);
  const timingChanged =
    event.start_time !== input.start_time ||
    event.end_time !== input.end_time ||
    event.meeting_minutes !== input.meeting_minutes ||
    event.changeover_minutes !== input.changeover_minutes;

  let cleared = 0;
  await k.transaction(async (trx) => {
    if (timingChanged) cleared = await trx("appointments").where({ event_id: event.id }).del();
    await trx("events").where({ id: event.id }).update({ ...input, name });
  });
  return {
    ok: true,
    message: cleared ? `Saved. The times changed, so ${cleared} booking${cleared === 1 ? " was" : "s were"} cleared.` : "Saved.",
  };
}

// ---------------------------------------------------------------- parents

export type TeacherChoice = {
  teacherId: number;
  name: string;
  room: string | null;
  subjects: string[];
  booking: { start: string; end: string; byMe: boolean; byName: string } | null;
};

export type ParentView = Awaited<ReturnType<typeof getParentView>>;

async function familyOf(k: Knex, parentId: number) {
  const students = await k("students")
    .join("student_parents", "students.id", "student_parents.student_id")
    .where("student_parents.parent_id", parentId)
    .select("students.*")
    .orderBy("students.first_name");
  const ids = students.map((s) => s.id);
  const links = ids.length
    ? await k("student_teachers")
        .join("teachers", "teachers.id", "student_teachers.teacher_id")
        .whereIn("student_teachers.student_id", ids)
        .select("student_teachers.student_id", "student_teachers.subject", "teachers.id as teacher_id", "teachers.name", "teachers.room")
        .orderBy("student_teachers.id")
    : [];
  return { students, links };
}

export async function getParentView(token: string) {
  const k = await db();
  const parent = await k("parents").where({ token }).first();
  if (!parent) return null;
  const event = await getEvent(k);
  const { students, links } = await familyOf(k, parent.id);

  const appts = students.length
    ? await k("appointments")
        .join("parents", "parents.id", "appointments.parent_id")
        .where("appointments.event_id", event.id)
        .whereIn("appointments.student_id", students.map((s) => s.id))
        .select("appointments.*", "parents.name as parent_name", "parents.email as parent_email")
    : [];

  const children = students.map((s) => {
    const teachers = new Map<number, TeacherChoice>();
    for (const l of links.filter((l) => l.student_id === s.id)) {
      const t = teachers.get(l.teacher_id);
      if (t) {
        t.subjects.push(l.subject);
        continue;
      }
      const a = appts.find((a) => a.student_id === s.id && a.teacher_id === l.teacher_id);
      teachers.set(l.teacher_id, {
        teacherId: l.teacher_id,
        name: l.name,
        room: l.room,
        subjects: [l.subject],
        booking: a
          ? { start: a.start_time, end: a.end_time, byMe: a.parent_id === parent.id, byName: a.parent_name || a.parent_email }
          : null,
      });
    }
    return {
      id: s.id as number,
      name: fullName(s),
      firstName: s.first_name as string,
      className: s.class_name as string,
      yearGroup: s.year_group as string | null,
      inEvening: isForYear(event, s.year_group),
      teachers: [...teachers.values()],
    };
  });

  const teacherById = new Map(links.map((l) => [l.teacher_id, l]));
  const mine = appts
    .filter((a) => a.parent_id === parent.id)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))
    .map((a) => {
      const child = children.find((c) => c.id === a.student_id)!;
      const t = teacherById.get(a.teacher_id)!;
      return {
        id: a.id as number,
        start: a.start_time as string,
        end: a.end_time as string,
        childName: child.firstName,
        teacherName: t.name as string,
        room: t.room as string | null,
        subjects: child.teachers.find((x) => x.teacherId === a.teacher_id)?.subjects ?? [],
      };
    });

  const slots = slotStarts(event);
  return {
    parent: { name: (parent.name as string | null) ?? parent.email, email: parent.email as string },
    event,
    audience: describeYears(eventYears(event)),
    arriveOptions: slots.map(toHHMM),
    leaveOptions: slots.map((s) => toHHMM(s + event.meeting_minutes)),
    children,
    mine,
  };
}

export type Pick = { studentId: number; teacherId: number };
export type PlannedMeeting = {
  studentId: number;
  teacherId: number;
  start: string;
  end: string;
  childName: string;
  teacherName: string;
  room: string | null;
  subjects: string[];
};
export type PlanResponse =
  | { ok: true; meetings: PlannedMeeting[]; notPlaced: { childName: string; teacherName: string }[] }
  | { ok: false; error: string };

/** Loads what's needed to plan or book for one parent, and checks their picks. */
async function prepare(k: Knex, token: string, picks: Pick[]) {
  const parent = await k("parents").where({ token }).first();
  if (!parent) return { error: "This booking link isn't valid any more." } as const;
  const event = await getEvent(k);
  if (!event.bookings_open) return { error: "Bookings for this evening are closed." } as const;
  const { students, links } = await familyOf(k, parent.id);

  const unique = new Map<string, Pick>();
  for (const p of picks) {
    if (!Number.isInteger(p?.studentId) || !Number.isInteger(p?.teacherId)) return { error: "Something went wrong with that request." } as const;
    const child = students.find((s) => s.id === p.studentId);
    if (child && !isForYear(event, child.year_group)) {
      return { error: `This evening isn't for ${child.first_name}'s year group.` } as const;
    }
    if (!links.some((l) => l.student_id === p.studentId && l.teacher_id === p.teacherId)) {
      return { error: "One of the teachers chosen doesn't teach your child." } as const;
    }
    unique.set(`${p.studentId}:${p.teacherId}`, p);
  }

  const appts = await k("appointments").where({ event_id: event.id });
  const describe = (p: Pick) => {
    const s = students.find((s) => s.id === p.studentId)!;
    const l = links.find((l) => l.student_id === p.studentId && l.teacher_id === p.teacherId)!;
    return {
      childName: s.first_name as string,
      teacherName: l.name as string,
      room: l.room as string | null,
      subjects: links.filter((x) => x.student_id === p.studentId && x.teacher_id === p.teacherId).map((x) => x.subject as string),
    };
  };
  return { parent, event, picks: [...unique.values()], appts, describe } as const;
}

export async function planForParent(token: string, picks: Pick[], from: string, to: string): Promise<PlanResponse> {
  if (!picks.length) return { ok: false, error: "Tick at least one teacher." };
  if (picks.length > 40) return { ok: false, error: "That's too many teachers in one go." };
  if (!isHHMM(from) || !isHHMM(to) || toMinutes(to) <= toMinutes(from)) {
    return { ok: false, error: "Choose a time to arrive that's before the time you need to leave." };
  }
  const k = await db();
  const ctx = await prepare(k, token, picks);
  if ("error" in ctx) return { ok: false, error: ctx.error! };
  const { parent, event, appts, describe } = ctx;

  const already = ctx.picks.filter((p) => appts.some((a) => a.student_id === p.studentId && a.teacher_id === p.teacherId));
  if (already.length) {
    return { ok: false, error: `${describe(already[0]).childName} already has a meeting with ${describe(already[0]).teacherName}.` };
  }

  const teacherBusy = new Map<number, Set<number>>();
  for (const a of appts) {
    if (!teacherBusy.has(a.teacher_id)) teacherBusy.set(a.teacher_id, new Set());
    teacherBusy.get(a.teacher_id)!.add(toMinutes(a.start_time));
  }
  const parentBusy = new Set(appts.filter((a) => a.parent_id === parent.id).map((a) => toMinutes(a.start_time)));

  const result = planMeetings({
    slots: slotStarts(event),
    meetingMinutes: event.meeting_minutes,
    from: toMinutes(from),
    to: toMinutes(to),
    requests: ctx.picks.map((p) => ({ key: `${p.studentId}:${p.teacherId}`, teacherId: p.teacherId })),
    teacherBusy,
    parentBusy,
  });

  const byKey = new Map(ctx.picks.map((p) => [`${p.studentId}:${p.teacherId}`, p]));
  return {
    ok: true,
    meetings: result.placed.map(({ key, start }) => {
      const p = byKey.get(key)!;
      return { ...p, ...describe(p), start: toHHMM(start), end: toHHMM(start + event.meeting_minutes) };
    }),
    notPlaced: result.unplaced.map((key) => {
      const d = describe(byKey.get(key)!);
      return { childName: d.childName, teacherName: d.teacherName };
    }),
  };
}

export async function bookForParent(
  token: string,
  meetings: { studentId: number; teacherId: number; start: string }[],
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  if (!meetings.length) return { ok: false, error: "There's nothing to book." };
  if (meetings.length > 40) return { ok: false, error: "That's too many meetings in one go." };
  const k = await db();
  const ctx = await prepare(k, token, meetings);
  if ("error" in ctx) return { ok: false, error: ctx.error! };
  const { parent, event } = ctx;

  const slots = new Set(slotStarts(event));
  const starts = new Set<string>();
  for (const m of meetings) {
    if (!isHHMM(m.start) || !slots.has(toMinutes(m.start)) || starts.has(m.start)) {
      return { ok: false, error: "Those times don't fit the evening any more. Please find times again." };
    }
    starts.add(m.start);
  }

  const taken = "Sorry, one of those times was taken by someone else a moment ago. Please find times again.";
  try {
    await k.transaction(async (trx) => {
      for (const m of meetings) {
        await trx("appointments").insert({
          event_id: event.id,
          student_id: m.studentId,
          teacher_id: m.teacherId,
          parent_id: parent.id,
          start_time: m.start,
          end_time: toHHMM(toMinutes(m.start) + event.meeting_minutes),
        });
      }
    });
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, error: taken };
    throw err;
  }
  return { ok: true, count: meetings.length };
}

export async function cancelForParent(token: string, appointmentId: number) {
  const k = await db();
  const parent = await k("parents").where({ token }).first();
  if (!parent || !Number.isInteger(appointmentId)) return false;
  return (await k("appointments").where({ id: appointmentId, parent_id: parent.id }).del()) > 0;
}

// ---------------------------------------------------------------- teachers

export async function getTeacherView(who: { token: string } | { id: number }) {
  const k = await db();
  const teacher = await k("teachers").where(who).first();
  if (!teacher) return null;
  const event = await getEvent(k);

  const appts = await k("appointments")
    .join("students", "students.id", "appointments.student_id")
    .join("parents", "parents.id", "appointments.parent_id")
    .where({ "appointments.event_id": event.id, "appointments.teacher_id": teacher.id })
    .select("appointments.start_time", "appointments.end_time", "appointments.student_id", "students.first_name", "students.last_name", "students.class_name", "parents.name as parent_name", "parents.email as parent_email");
  const subjects = await k("student_teachers").where({ teacher_id: teacher.id }).select("student_id", "subject");
  const pupilCount = new Set(subjects.map((s) => s.student_id)).size;

  const slots = slotStarts(event).map((s) => {
    const start = toHHMM(s);
    const a = appts.find((a) => a.start_time === start);
    return {
      start,
      end: toHHMM(s + event.meeting_minutes),
      meeting: a
        ? {
            pupilId: a.student_id as number,
            pupil: fullName(a),
            className: a.class_name as string,
            subjects: subjects.filter((x) => x.student_id === a.student_id).map((x) => x.subject as string),
            parent: (a.parent_name as string | null) || (a.parent_email as string),
          }
        : null,
    };
  });

  return {
    teacher: { name: teacher.name as string, room: teacher.room as string | null },
    event,
    slots,
    pupilCount,
    booked: appts.length,
  };
}

// ---------------------------------------------------------------- master list

export type MasterRow = {
  id: number;
  start: string;
  end: string;
  teacher: string;
  room: string | null;
  pupil: string;
  className: string;
  subjects: string[];
  parentName: string | null;
  parentEmail: string;
};

/** Every meeting of the evening, for the school office to cross-reference. */
export async function getAllMeetings(): Promise<{ event: EventRow; rows: MasterRow[] }> {
  const k = await db();
  const event = await getEvent(k);
  const appts = await k("appointments")
    .join("students", "students.id", "appointments.student_id")
    .join("parents", "parents.id", "appointments.parent_id")
    .join("teachers", "teachers.id", "appointments.teacher_id")
    .where("appointments.event_id", event.id)
    .select(
      "appointments.id",
      "appointments.start_time",
      "appointments.end_time",
      "appointments.student_id",
      "appointments.teacher_id",
      "students.first_name",
      "students.last_name",
      "students.class_name",
      "parents.name as parent_name",
      "parents.email as parent_email",
      "teachers.name as teacher_name",
      "teachers.room",
    )
    .orderBy([{ column: "appointments.start_time" }, { column: "teachers.name" }]);
  const links = await k("student_teachers").select("student_id", "teacher_id", "subject");

  return {
    event,
    rows: appts.map((a) => ({
      id: a.id,
      start: a.start_time,
      end: a.end_time,
      teacher: a.teacher_name,
      room: a.room,
      pupil: fullName(a),
      className: a.class_name,
      subjects: links
        .filter((l) => l.student_id === a.student_id && l.teacher_id === a.teacher_id)
        .map((l) => l.subject),
      parentName: a.parent_name,
      parentEmail: a.parent_email,
    })),
  };
}
