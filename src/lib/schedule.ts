/**
 * The timetable planner: given the teachers a parent wants to see and the
 * time they can be at school, find a meeting time with each teacher.
 *
 * Rules:
 * - each meeting goes in a slot that teacher still has free;
 * - the parent is never in two meetings at once (including ones they
 *   booked earlier);
 * - every meeting fits inside the parent's arrive-from / leave-by window.
 *
 * It finds as many meetings as can possibly fit, and of those plans it picks
 * the one that keeps the visit shortest, then earliest.
 */

export type Request = { key: string; teacherId: number };

export type PlanInput = {
  slots: number[]; // slot start times in minutes, ascending
  meetingMinutes: number;
  from: number; // parent's arrival, minutes
  to: number; // parent's leaving time, minutes
  requests: Request[];
  teacherBusy: Map<number, Set<number>>; // teacherId -> taken slot starts
  parentBusy: Set<number>; // slot starts the parent is already booked in
};

export type PlanResult = {
  placed: { key: string; start: number }[]; // sorted by time
  unplaced: string[]; // keys that could not fit
};

export function planMeetings(input: PlanInput): PlanResult {
  const usable = input.slots.filter(
    (s) => s >= input.from && s + input.meetingMinutes <= input.to && !input.parentBusy.has(s),
  );
  const free = (r: Request, s: number) => !input.teacherBusy.get(r.teacherId)?.has(s);

  // Most meetings that fit anywhere in the parent's window.
  const best = match(input.requests, usable, free);
  const target = best.size;
  if (target === 0) return { placed: [], unplaced: input.requests.map((r) => r.key) };

  // Shortest stretch of the evening that still fits that many, earliest first.
  const windows: [number, number][] = [];
  for (let i = 0; i < usable.length; i++) {
    for (let j = i + target - 1; j < usable.length; j++) windows.push([i, j]);
  }
  windows.sort(
    (a, b) => usable[a[1]] - usable[a[0]] - (usable[b[1]] - usable[b[0]]) || usable[a[0]] - usable[b[0]],
  );
  let chosen = best;
  for (const [i, j] of windows) {
    const m = match(input.requests, usable.slice(i, j + 1), free);
    if (m.size === target) {
      chosen = m;
      break;
    }
  }

  const placed = [...chosen.entries()]
    .map(([idx, start]) => ({ key: input.requests[idx].key, start }))
    .sort((a, b) => a.start - b.start);
  const placedKeys = new Set(placed.map((p) => p.key));
  return { placed, unplaced: input.requests.filter((r) => !placedKeys.has(r.key)).map((r) => r.key) };
}

/**
 * Maximum bipartite matching of requests to slots (Kuhn's algorithm).
 * Returns request index -> slot start. Slots are tried earliest first.
 */
function match(
  requests: Request[],
  slots: number[],
  free: (r: Request, s: number) => boolean,
): Map<number, number> {
  const slotOwner = new Map<number, number>(); // slot start -> request index

  const tryAssign = (ri: number, seen: Set<number>): boolean => {
    for (const s of slots) {
      if (seen.has(s) || !free(requests[ri], s)) continue;
      seen.add(s);
      const owner = slotOwner.get(s);
      if (owner === undefined || tryAssign(owner, seen)) {
        slotOwner.set(s, ri);
        return true;
      }
    }
    return false;
  };

  requests.forEach((_, ri) => tryAssign(ri, new Set()));

  const result = new Map<number, number>();
  for (const [s, ri] of slotOwner) result.set(ri, s);
  return result;
}
