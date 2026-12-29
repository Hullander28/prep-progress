const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const ctx = { console, module: { exports: {} }, exports: {} };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/calc.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/gym-lib.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/gym.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/bjj.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/coach.js"), "utf8"), ctx);
const C = ctx.PPCalc;
const G = ctx.PPGym;
const Coach = ctx.PPCoach;
assert.ok(Coach && G && C, "coach loaded");

const profile = { sex: "male", age: 35, units: "us", weight: 200, height: 70, goalWeight: 180, activity: "moderate" };

function idsOf(routine) {
  const ids = [];
  ((routine.weeks[0] && routine.weeks[0].days) || []).forEach((d) => {
    (d.exercises || []).forEach((ex) => ids.push(ex.exerciseId));
  });
  return ids;
}

["cut", "bulk", "strength", "recomp", "athletic"].forEach((goal) => {
  ["beginner", "intermediate", "advanced"].forEach((experience) => {
    [2, 3, 4, 5].forEach((days) => {
      ["gym", "dumbbells", "home"].forEach((equipment) => {
        const routine = Coach.generateRoutine({
          settings: {
            primaryGoal: goal,
            experience: experience,
            daysPerWeek: days,
            weekdays: Coach.pickWeekdays(days, [], []),
            sessionMin: 60,
            equipment: equipment,
            injuries: [],
            matDays: [],
          },
          gym: G.emptyGym(),
          profile: profile,
          today: "2026-12-28",
        });
        assert.strictEqual(routine.daysPerWeek, days, goal + " " + days);
        assert.strictEqual(routine.weeks[0].days.length, days);
        assert.ok(routine.why && routine.why.length > 40, "why");
        assert.ok(routine.blockWeeks >= 4, "block");
        assert.ok(routine.weeks.some((w) => w.deload), "deload week");
        routine.weeks[0].days.forEach((day) => {
          assert.ok(day.exercises.length >= 3, day.name + " " + equipment);
          day.exercises.forEach((ex) => {
            const lib = G.findExercise(ex.exerciseId);
            assert.ok(lib, ex.exerciseId);
            assert.ok(ex.sets && ex.repsMin && ex.repsMax && ex.restSec);
            if (equipment === "home") {
              assert.ok(lib.equipment === "bodyweight" || lib.equipment === "band" || lib.kind === "cardio", lib.name);
            }
          });
        });
      });
    });
  });
});

const short = Coach.generateRoutine({
  settings: { primaryGoal: "recomp", experience: "beginner", daysPerWeek: 3, weekdays: [1, 3, 5], sessionMin: 30, equipment: "gym" },
  gym: G.emptyGym(),
  profile: profile,
  today: "2026-12-28",
});
short.weeks[0].days.forEach((day) => {
  assert.ok(day.exercises.length <= 4, "30 min keeps sessions short " + day.exercises.length);
  assert.ok((day.durationMin || 0) <= 45, "duration " + day.durationMin);
});

const hurt = Coach.generateRoutine({
  settings: {
    primaryGoal: "strength",
    experience: "intermediate",
    daysPerWeek: 4,
    weekdays: [1, 2, 4, 5],
    sessionMin: 60,
    equipment: "gym",
    injuries: ["shoulder", "knee", "lower-back"],
  },
  gym: G.emptyGym(),
  profile: profile,
  today: "2026-12-28",
});
const hurtIds = idsOf(hurt);
assert.ok(hurtIds.indexOf("bench") < 0, "shoulder swaps bench");
assert.ok(hurtIds.indexOf("squat") < 0, "knee/back swaps squat");
assert.ok(hurtIds.indexOf("deadlift") < 0, "back swaps deadlift");
assert.ok(hurt.why.toLowerCase().indexOf("shoulder") >= 0);

const mats = Coach.generateRoutine({
  settings: {
    primaryGoal: "athletic",
    experience: "intermediate",
    daysPerWeek: 3,
    weekdays: [2, 4, 6],
    matDays: [1, 3, 5],
    sessionMin: 60,
    equipment: "gym",
    sport: "bjj",
  },
  gym: G.emptyGym(),
  profile: profile,
  today: "2026-12-28",
});
mats.weeks[0].days.forEach((day) => {
  assert.ok(mats.matDays.indexOf(day.weekday) < 0, "lift off mat day " + day.weekday);
  if (Coach.tomorrowIsMat(day.weekday, mats.matDays) || day.preMat) {
    day.exercises.forEach((ex) => {
      assert.ok(!Coach.isHeavyLegOrGrip(ex.exerciseId), "no heavy leg/grip before mat: " + ex.exerciseId);
    });
  }
});

const dated = Coach.generateRoutine({
  settings: {
    primaryGoal: "cut",
    daysPerWeek: 3,
    weekdays: [1, 3, 5],
    sessionMin: 45,
    equipment: "dumbbells",
    targetDate: "2027-02-15",
    targetEvent: "Tournament",
  },
  gym: G.emptyGym(),
  profile: profile,
  today: "2026-12-28",
});
assert.ok(dated.phases.some((p) => p.id === "taper" || p.id === "peak"));
assert.ok(dated.why.indexOf("Tournament") >= 0);

let gym = G.emptyGym();
gym.workouts = [{
  id: "w1",
  date: "2026-12-20",
  exercises: [{ exerciseId: "bench", sets: [{ weight: 135, reps: 8, done: true }] }],
}];
gym.prs = G.computePrs(gym);
const seeded = Coach.seedWeight(gym, "bench", 8, profile, "intermediate", "us");
assert.strictEqual(seeded, 135);
const fresh = Coach.seedWeight(G.emptyGym(), "bench", 8, profile, "beginner", "us");
assert.ok(fresh > 0 && fresh < 135, "conservative default " + fresh);

gym = G.emptyGym();
const routine = Coach.generateRoutine({
  settings: { primaryGoal: "recomp", daysPerWeek: 3, weekdays: [1, 3, 5], sessionMin: 60, equipment: "gym", experience: "intermediate" },
  gym: gym,
  profile: profile,
  today: "2026-12-28",
});
gym = Coach.applyRoutine(gym, routine, "2026-12-28");
assert.ok(gym.plan && gym.plan.days.length === 3);
assert.ok(gym.coach.setupComplete);
assert.ok(gym.plan.days[0].exercises[0].targetWeight !== undefined);

const monday = "2026-12-28";
assert.strictEqual(G.weekdayOf(monday), 1);
gym = G.startWorkoutFromPlan(gym, gym.plan.days[0], monday, "us");
assert.ok(gym.activeWorkout.exercises[0].sets[0].weight !== "" || gym.activeWorkout.exercises[0].sets[0].reps !== "");
const first = gym.activeWorkout.exercises[0];
first.sets.forEach((s) => {
  s.weight = Number(s.weight) || 95;
  s.reps = first.plan.repsMax;
  s.done = true;
});
const finished = G.finishWorkout(gym, gym.activeWorkout);
gym = finished.gym;
const adapted = Coach.adaptFromWorkout(gym, finished.workout, { units: "us" });
gym = adapted.gym;
assert.ok(adapted.changes.some((c) => c.action === "raise"), JSON.stringify(adapted.changes));

const missGym = Coach.applyRoutine(G.emptyGym(), routine, "2026-12-28");
const tuePick = Coach.todayPick(missGym, "2026-12-29");
assert.strictEqual(tuePick.kind, "shift", tuePick.kind);
assert.ok(tuePick.quick && tuePick.quick.exercises.length <= 3);
const wed = "2026-12-30";
const missed = Coach.missedSessions(missGym, wed);
assert.ok(missed.length >= 1, "missed monday");
const wedPick = Coach.todayPick(missGym, wed);
assert.ok(wedPick.kind === "session" || wedPick.kind === "combined" || wedPick.kind === "lift-mat", wedPick.kind);

const matGym = Coach.applyRoutine(G.emptyGym(), mats, "2026-12-28");
matGym.coach.settings.matDays = [1, 3, 5];
matGym.bjj = { matDays: [1, 3, 5] };
const matPick = Coach.todayPick(matGym, "2026-12-28");
assert.strictEqual(matPick.kind, "mat", matPick.kind);
if (matPick.kind === "mat") {
  assert.ok(matPick.mobility && matPick.mobility.exercises.length);
}

const quick = Coach.shortenDay(routine.weeks[0].days[0], 20);
assert.ok(quick.exercises.length <= 3);
assert.ok(quick.exercises.every((ex) => ex.sets <= 2));

const stallGym = G.emptyGym();
stallGym.plan = gym.plan;
stallGym.workouts = [1, 2, 3].map((n) => ({
  id: "s" + n,
  date: "2026-12-2" + n,
  exercises: [{ exerciseId: gym.plan.days[0].exercises[0].exerciseId, sets: [{ weight: 100, reps: 5, done: true }] }],
}));
const check = Coach.weeklyCheckIn({ gym: stallGym, profile: profile, weights: [], today: "2026-12-28" });
assert.ok(check.changes && check.changes.length);
assert.ok(typeof check.consistency === "number");

const weights = [];
for (let i = 13; i >= 0; i--) {
  weights.push({ date: C.addDaysISO("2026-12-28", -i), weight: 200 - (13 - i) * 0.02 });
}
const nudge = Coach.nutritionNudge({ profile: profile, weights: weights, today: "2026-12-28" });
if (nudge) {
  assert.ok(nudge.calorieTarget >= nudge.floor, "floor");
  assert.ok(Math.abs(nudge.calorieTarget - nudge.fromKcal) <= 200, "step bound");
}

const fastLoss = [];
for (let i = 13; i >= 0; i--) {
  fastLoss.push({ date: C.addDaysISO("2026-12-28", -i), weight: 200 - (13 - i) * 0.4 });
}
const bump = Coach.nutritionNudge({ profile: Object.assign({}, profile, { goalWeight: 180 }), weights: fastLoss, today: "2026-12-28" });
if (bump) {
  assert.ok(bump.calorieTarget >= C.calorieFloor("male"));
  assert.ok(bump.calorieTarget <= (C.computeTargets(profile).tdee || 4000) + 500);
}

const migrated = Coach.migrateCoach(null);
assert.strictEqual(migrated.setupComplete, false);
const gymMigrated = G.migrateGym({ workouts: [] });
assert.ok(gymMigrated.coach);
assert.strictEqual(gymMigrated.coach.setupComplete, false);

const pre = Coach.prefillSettings({
  profile: profile,
  gym: Object.assign(G.emptyGym(), { settings: Object.assign(G.defaultSettings(), { lastGoal: "strength", lastDays: 4, lastSport: "bjj" }), bjj: { matDays: [1, 3, 5] } }),
});
assert.strictEqual(pre.primaryGoal, "strength");
assert.strictEqual(pre.matDays.join(","), "1,3,5");

const kept = Coach.migrateCoach({
  setupComplete: true,
  settings: { weekdays: [1, 3, 5], matDays: [2, 4], sport: "bjj", primaryGoal: "strength" },
  routine: routine,
});
assert.strictEqual(kept.setupComplete, true);
assert.strictEqual(kept.settings.weekdays.join(","), "1,3,5");
assert.strictEqual(kept.routine.id, routine.id);
assert.strictEqual(Coach.restDaysOf(kept.settings).join(","), "0,6");
assert.strictEqual(Coach.dayKind(kept.settings, 1), "gym");
assert.strictEqual(Coach.dayKind(kept.settings, 2), "mat");

const seededGym = G.emptyGym();
seededGym.workouts = [{
  id: "w-hist",
  date: "2026-12-20",
  exercises: [{ exerciseId: "bench", sets: [{ weight: 155, reps: 5, done: true }] }],
}];
const fromHist = Coach.seedWeight(seededGym, "bench", 8, profile, "intermediate", "us");
assert.strictEqual(fromHist, 155);

const bjjGym = Coach.applyRoutine(G.emptyGym(), Coach.generateRoutine({
  settings: { primaryGoal: "athletic", sport: "bjj", daysPerWeek: 3, weekdays: [1, 3, 5], matDays: [2, 4], sessionMin: 45, equipment: "gym", experience: "intermediate" },
  gym: G.emptyGym(),
  profile: profile,
  today: "2026-12-28",
}), "2026-12-28");
bjjGym.coach.settings.sport = "bjj";
const suggestions = Coach.suggestImprovements({ gym: bjjGym, profile: profile, today: "2026-12-29" });
assert.ok(suggestions.length >= 1, "expected local suggestions");
assert.ok(suggestions[0].reason && suggestions[0].title);
const accepted = Coach.acceptSuggestion(bjjGym, suggestions[0], profile, "2026-12-29");
assert.ok(accepted.plan && accepted.plan.days.length);
assert.ok(accepted.coach.dismissedSuggestions.indexOf(suggestions[0].id) >= 0);

console.log("test_coach.js ok", { goals: Coach.GOALS.length, block: routine.blockWeeks });
