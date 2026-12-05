/**
 * Pupil records: each pupil's file, and the notes staff keep on it.
 *
 * Who can see what:
 * - the school office sees every pupil, and edits their details;
 * - a teacher sees only the pupils they teach;
 * - shared notes are seen by every member of staff who can see the pupil,
 *   private notes only by the person who wrote them.
 */
import { db, getEvent, sortYears } from "./store";
import { formatStamp } from "./time";

export type StaffUser =
  | { kind: "office"; key: "office"; name: string }
  | { kind: "teacher"; key: string; id: number; name: string; room: string | null };

/** "office" or "teacher:3" -> the member of staff, or null. */
export async function staffFromKey(key: string | undefined): Promise<StaffUser | null> {
  if (!key) return null;
  if (key === "office") return { kind: "office", key, name: "School office" };
  const id = Number(key.match(/^teacher:(\d+)$/)?.[1]);
  if (!id) return null;
  const t = await (await db())("teachers").where({ id }).first();
  return t ? { kind: "teacher", key, id: t.id, name: t.name, room: t.room } : null;
}

/** Everyone the demo lets you sign in as. */
export async function listStaff() {
  const teachers = await (await db())("teachers").select("id", "name", "room");
  const surname = (n: string) => n.trim().split(/\s+/).pop() ?? n;
  return teachers.sort((a, b) => surname(a.name).localeCompare(surname(b.name)));
}

const fullName = (s: { first_name: string; last_name: string }) => `${s.first_name} ${s.last_name}`;

/** Ids of the pupils this person may see, or null for "all of them". */
async function visiblePupilIds(user: StaffUser): Promise<Set<number> | null> {
  if (user.kind === "office") return null;
  const rows = await (await db())("student_teachers").where({ teacher_id: user.id }).select("student_id");
  return new Set(rows.map((r) => r.student_id as number));
}

export type PupilSummary = {
  id: number;
  name: string;
  className: string;
  yearGroup: string | null;
  allergies: string | null;
  dietary: string | null;
  subjects: string[]; // for a teacher: the subjects they teach this pupil
};

export async function listPupils(user: StaffUser): Promise<{ pupils: PupilSummary[]; years: string[] }> {
  const k = await db();
  const visible = await visiblePupilIds(user);
  const students = (await k("students").orderBy(["last_name", "first_name"])).filter(
    (s) => !visible || visible.has(s.id),
  );
  const mine =
    user.kind === "teacher" ? await k("student_teachers").where({ teacher_id: user.id }).select("student_id", "subject") : [];
  return {
    pupils: students.map((s) => ({
      id: s.id,
      name: fullName(s),
      className: s.class_name,
      yearGroup: s.year_group,
      allergies: s.allergies,
      dietary: s.dietary,
      subjects: mine.filter((m) => m.student_id === s.id).map((m) => m.subject),
    })),
    years: sortYears([...new Set(students.map((s) => s.year_group).filter(Boolean))] as string[]),
  };
}

export type Note = {
  id: number;
  author: string;
  visibility: "shared" | "private";
  body: string;
  createdAt: string;
  mine: boolean;
};

const isMine = (user: StaffUser, n: { author_kind: string; teacher_id: number | null }) =>
  user.kind === "office" ? n.author_kind === "office" : n.author_kind === "teacher" && n.teacher_id === user.id;

export async function getPupilFile(user: StaffUser, id: number) {
  if (!Number.isInteger(id)) return null;
  const visible = await visiblePupilIds(user);
  if (visible && !visible.has(id)) return { forbidden: true as const };

  const k = await db();
  const s = await k("students").where({ id }).first();
  if (!s) return null;
  const event = await getEvent(k);

  const teachers = await k("student_teachers")
    .join("teachers", "teachers.id", "student_teachers.teacher_id")
    .where("student_teachers.student_id", id)
    .select("student_teachers.subject", "teachers.id as teacher_id", "teachers.name", "teachers.room")
    .orderBy("student_teachers.id");
  const parents = await k("parents")
    .join("student_parents", "parents.id", "student_parents.parent_id")
    .where("student_parents.student_id", id)
    .select("parents.name", "parents.email", "parents.token")
    .orderBy("parents.id");
  const notes = await k("notes")
    .leftJoin("teachers", "teachers.id", "notes.teacher_id")
    .where("notes.student_id", id)
    .select("notes.*", "teachers.name as teacher_name")
    .orderBy("notes.id", "desc");
  const meetings = await k("appointments")
    .join("teachers", "teachers.id", "appointments.teacher_id")
    .join("parents", "parents.id", "appointments.parent_id")
    .where({ "appointments.student_id": id, "appointments.event_id": event.id })
    .select("appointments.start_time", "appointments.end_time", "teachers.name as teacher", "teachers.room", "parents.name as parent")
    .orderBy("appointments.start_time");

  return {
    forbidden: false as const,
    pupil: {
      id: s.id as number,
      firstName: s.first_name as string,
      lastName: s.last_name as string,
      name: fullName(s),
      className: s.class_name as string,
      yearGroup: s.year_group as string | null,
      email: s.email as string | null,
      allergies: s.allergies as string | null,
      dietary: s.dietary as string | null,
    },
    subjects: teachers.map((t) => ({
      subject: t.subject as string,
      teacher: t.name as string,
      room: t.room as string | null,
      isMe: user.kind === "teacher" && t.teacher_id === user.id,
    })),
    parents: parents.map((p) => ({
      name: p.name as string | null,
      email: p.email as string,
      // Booking links are for the office to resend, not for teachers.
      link: user.kind === "office" ? `/book/${p.token}` : null,
    })),
    notes: notes
      .filter((n) => n.visibility === "shared" || isMine(user, n))
      .map(
        (n): Note => ({
          id: n.id,
          author: n.author_kind === "office" ? "School office" : (n.teacher_name ?? "A former teacher"),
          visibility: n.visibility,
          body: n.body,
          createdAt: formatStamp(n.created_at),
          mine: isMine(user, n),
        }),
      ),
    meetings: meetings.map((m) => ({
      start: m.start_time as string,
      end: m.end_time as string,
      teacher: m.teacher as string,
      room: m.room as string | null,
      parent: m.parent as string | null,
    })),
    event: { name: event.name, date: event.date },
  };
}

export async function addNote(user: StaffUser, pupilId: number, visibility: string, body: string) {
  const text = body.trim();
  if (!text) return { ok: false, message: "Write something first." };
  if (text.length > 4000) return { ok: false, message: "That note is too long (4,000 characters at most)." };
  if (visibility !== "shared" && visibility !== "private") return { ok: false, message: "Choose who can see the note." };
  const visible = await visiblePupilIds(user);
  if (visible && !visible.has(pupilId)) return { ok: false, message: "You can only add notes for pupils you teach." };

  await (await db())("notes").insert({
    student_id: pupilId,
    author_kind: user.kind,
    teacher_id: user.kind === "teacher" ? user.id : null,
    visibility,
    body: text,
  });
  return { ok: true, message: visibility === "private" ? "Private note saved. Only you can see it." : "Note saved." };
}

export async function deleteNote(user: StaffUser, noteId: number) {
  const k = await db();
  const note = await k("notes").where({ id: noteId }).first();
  if (note && isMine(user, note)) await k("notes").where({ id: noteId }).del();
}

export async function updatePupil(
  user: StaffUser,
  id: number,
  input: { firstName: string; lastName: string; className: string; yearGroup: string; email: string; allergies: string; dietary: string },
) {
  if (user.kind !== "office") return { ok: false, message: "Only the school office can change a pupil's details." };
  const clean = (v: string, max = 200) => v.trim().slice(0, max);
  const firstName = clean(input.firstName);
  const lastName = clean(input.lastName);
  const className = clean(input.className, 40);
  if (!firstName || !lastName || !className) return { ok: false, message: "First name, surname and class are needed." };
  const email = clean(input.email).toLowerCase();
  if (email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return { ok: false, message: "That email address doesn't look right." };

  await (await db())("students")
    .where({ id })
    .update({
      first_name: firstName,
      last_name: lastName,
      class_name: className,
      year_group: clean(input.yearGroup, 40) || null,
      email: email || null,
      allergies: clean(input.allergies, 1000) || null,
      dietary: clean(input.dietary, 1000) || null,
    });
  return { ok: true, message: "Saved." };
}
