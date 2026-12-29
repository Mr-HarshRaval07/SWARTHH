const RANK = { beginner: 0, intermediate: 1, advanced: 2 };

/** Sorts the catalog into what fits this person and what was held back, with injuries checked first. */
export function filterExercises(catalog, profile) {
  const out = { allowed: [], injury: [], equipment: [], level: [] };
  for (const x of catalog) {
    const joints = x.stresses.filter((j) => profile.injuries.includes(j));
    if (joints.length) out.injury.push({ exercise: x, joints });
    else if (profile.place === 'home' && (x.gymOnly || !x.equipment.every((e) => profile.equipment.includes(e)))) out.equipment.push(x);
    else if (RANK[x.level] > RANK[profile.experience]) out.level.push(x);
    else out.allowed.push(x);
  }
  return out;
}

const FULL = { title: 'Full body', slots: ['squat', 'push', 'hinge', 'pull', 'core'] };
const UPPER = { title: 'Upper body', slots: ['push', 'pull', 'push', 'pull', 'core'] };
const LOWER = { title: 'Lower body', slots: ['squat', 'hinge', 'squat', 'calf', 'core'] };
const PUSH = { title: 'Push', slots: ['push', 'push', 'push', 'core'] };
const PULL = { title: 'Pull', slots: ['pull', 'pull', 'arms', 'core'] };
export const split = (days) => (days <= 3 ? [FULL] : days === 4 ? [UPPER, LOWER] : [PUSH, PULL, LOWER]);

const DOSE = {
  muscle: { sets: 3, reps: '8–12', rest: 90 }, strength: { sets: 4, reps: '4–6', rest: 150 },
  fat_loss: { sets: 3, reps: '12–15', rest: 45 }, active: { sets: 2, reps: '10–12', rest: 60 },
};
export function dose(exercise, profile) {
  // Heavy low-rep work waits until technique is steady, and only makes sense when weight can be added.
  const goal = profile.goal === 'strength' && (profile.experience === 'beginner' || !exercise.loaded) ? 'muscle' : profile.goal;
  const d = DOSE[goal];
  return { ...d, reps: exercise.hold ? '20–30 sec' : exercise.perSide ? `${d.reps} each side` : d.reps };
}

/** The next session. Rotates through the split and through suitable exercises; a slot with nothing suitable is left out. */
export function nextWorkout(catalog, profile, finished) {
  const { allowed } = filterExercises(catalog, profile), days = split(profile.daysPerWeek), day = days[finished % days.length];
  const round = Math.floor(finished / days.length), used = new Set(), plan = [], missing = [];
  for (const pattern of day.slots) {
    const fits = allowed.filter((x) => x.pattern === pattern && !used.has(x.id));
    if (!fits.length) { if (!plan.some((p) => catalog.find((x) => x.id === p.exerciseId).pattern === pattern)) missing.push(pattern); continue; }
    const best = Math.max(...fits.map((x) => RANK[x.level] + (x.goals.includes(profile.goal) ? 1 : 0)));
    const top = fits.filter((x) => RANK[x.level] + (x.goals.includes(profile.goal) ? 1 : 0) >= best - 1), x = top[round % top.length];
    used.add(x.id);
    plan.push({ exerciseId: x.id, ...dose(x, profile) });
  }
  // With little equipment a split day can end up with one or two exercises. Other suitable movements fill it to four, and it is then a whole-body day.
  const LEAST = 4, short = plan.length < 3;
  if (short) for (const x of allowed.filter((x) => !used.has(x.id)).sort((a, b) => RANK[b.level] - RANK[a.level])) {
    if (plan.length >= LEAST) break;
    const same = plan.filter((p) => catalog.find((c) => c.id === p.exerciseId).pattern === x.pattern).length;
    if (same < 2) { used.add(x.id); plan.push({ exerciseId: x.id, ...dose(x, profile) }); }
  }
  return { title: short && plan.length >= 3 ? 'Full body' : day.title, plan, missing: [...new Set(missing)] };
}

/**
 * Takes exercises that load a newly reported painful area out of a workout that is already open.
 * Each is swapped for one with the same movement when the catalog has one. Sets already done stay recorded.
 */
export function recheckWorkout(workout, catalog, profile) {
  if (!workout || !profile?.injuries.length) return workout;
  const find = (id) => catalog.find((x) => x.id === id), hits = (id) => (find(id)?.stresses ?? []).filter((j) => profile.injuries.includes(j));
  if (!workout.plan.some((p) => hits(p.exerciseId).length)) return workout;
  const { allowed } = filterExercises(catalog, profile), used = new Set(workout.plan.map((p) => p.exerciseId)), swaps = [...workout.swaps];
  const plan = workout.plan.flatMap((p) => {
    const joints = hits(p.exerciseId);
    if (!joints.length) return [p];
    const next = allowed.filter((x) => x.pattern === find(p.exerciseId).pattern && !used.has(x.id)).sort((a, b) => RANK[b.level] - RANK[a.level])[0];
    if (next) used.add(next.id);
    swaps.push({ out: p.exerciseId, in: next?.id ?? null, joints });
    return next ? [{ exerciseId: next.id, ...dose(next, profile) }] : [];
  });
  return { ...workout, plan, swaps };
}
export const plannedSets = (plan) => plan.reduce((t, p) => t + p.sets, 0);
/** A workout counts once at least half the planned sets are logged. */
export const canFinish = (workout) => workout.sets.length > 0 && workout.sets.length >= Math.ceil(plannedSets(workout.plan) / 2);
