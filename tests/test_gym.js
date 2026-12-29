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
const C = ctx.PPCalc;
const G = ctx.PPGym;
assert.ok(G && C, "gym loaded");

assert.ok(G.LIBRARY.length >= 70, "library size " + G.LIBRARY.length);
assert.ok(G.findExercise("bench"));
assert.strictEqual(G.findExercise("bench").muscle, "Chest");
G.LIBRARY.forEach((ex) => {
  assert.ok(ex.setup && ex.cue && ex.avoid, "cues for " + ex.id);
  assert.ok(ex.why, "why for " + ex.id);
  assert.ok(ex.primary, "primary for " + ex.id);
  const form = G.formFor(ex.id);
  assert.ok(form.setup && form.cue && form.avoid && form.why, "form sheet for " + ex.id);
});
assert.ok(G.SPORTS.length >= 14, "sport list");
assert.ok(G.sportById("bjj"));
assert.ok(G.findExercise("w-step-up"));
assert.ok(G.findExercise("pallof"));
assert.ok(G.findExercise("dead-hang"));
assert.ok(G.findExercise("towel-pullup"));
assert.ok(G.findExercise("tgu"));
assert.ok(G.findExercise("hollow"));
const benchForm = G.formFor("bench");
assert.ok(benchForm.cue && benchForm.secondary.indexOf("Triceps") >= 0);

const swaps = G.swapsFor("bench", "gym");
assert.ok(swaps.some((x) => x.id === "db-bench"), "bench swaps to db bench");
assert.ok(swaps.some((x) => x.id === "machine-chest" || x.id === "pushup"));

const home = G.libraryFiltered({ equipment: "home" });
assert.ok(home.every((x) => x.equipment === "bodyweight" || x.equipment === "band" || x.kind === "cardio"));
assert.ok(home.some((x) => x.id === "pushup"));
assert.ok(!home.some((x) => x.id === "bench"));

const hunting = G.libraryFiltered({ sport: "hunting" });
assert.ok(hunting.length >= 8, "hunting filter " + hunting.length);
assert.ok(hunting.every((x) => (x.sports || []).indexOf("hunting") >= 0));
assert.ok(hunting.some((x) => x.id === "w-step-up" || x.id === "ruck" || x.id === "farmer"));

const cutLib = G.libraryFiltered({ goal: "cut" });
assert.ok(cutLib.length >= 8);
assert.ok(cutLib.every((x) => (x.goals || []).indexOf("cut") >= 0));

["gym", "dumbbells", "home"].forEach((eq) => {
  G.SPORTS.forEach((sport) => {
    const sessions = G.suggestedWorkouts({ goal: "athletic", sport: sport.id, equipment: eq });
    assert.ok(sessions.length >= 3, sport.id + " sessions");
    sessions.forEach((session) => {
      assert.ok(session.why && session.targets && session.durationMin >= 20, session.name);
      assert.ok(session.exercises.length >= 3, session.name + " " + eq);
      session.exercises.forEach((ex) => {
        const lib = G.findExercise(ex.exerciseId);
        assert.ok(lib, ex.exerciseId);
        assert.ok(lib.setup && lib.cue && lib.avoid && lib.why, lib.id);
      });
    });
  });
});

const golfHome = G.suggestedWorkouts({ goal: "recomp", sport: "golf", equipment: "home" });
assert.ok(golfHome[0].exercises.every((ex) => {
  const lib = G.findExercise(ex.exerciseId);
  return lib.equipment === "bodyweight" || lib.equipment === "band" || lib.kind === "cardio";
}));

const sportPlan = G.generatePlan({ goal: "recomp", sport: "hunting", daysPerWeek: 4, equipment: "gym", today: "2026-12-28" });
assert.strictEqual(sportPlan.sport, "hunting");
assert.ok(sportPlan.name.indexOf("Hunting") >= 0);
assert.ok(sportPlan.days.some((d) => d.exercises.some((ex) => ["w-step-up", "ruck", "suitcase", "farmer", "step-up"].indexOf(ex.exerciseId) >= 0)));

[2, 3, 4, 5, 6].forEach((n) => {
  const plan = G.generatePlan({ goal: "recomp", daysPerWeek: n, equipment: "gym", today: "2026-12-28" });
  assert.strictEqual(plan.days.length, n, "days " + n);
  assert.ok(plan.days.every((d) => d.exercises.length >= 3), "exercises on " + n);
  assert.ok(plan.days.every((d) => d.exercises.every((ex) => ex.sets && ex.repsMin && ex.repsMax && ex.restSec)));
});

const cut = G.generatePlan({ goal: "cut", daysPerWeek: 3, equipment: "home", today: "2026-12-28" });
assert.strictEqual(cut.equipment, "home");
cut.days.forEach((d) => {
  d.exercises.forEach((ex) => {
    const lib = G.findExercise(ex.exerciseId);
    assert.ok(lib, ex.exerciseId);
    assert.ok(lib.equipment === "bodyweight" || lib.kind === "cardio", lib.name + " " + lib.equipment);
  });
});

const strength = G.generatePlan({ goal: "strength", daysPerWeek: 4, equipment: "dumbbells" });
assert.ok(strength.days[0].exercises[0].repsMax <= 8);

assert.strictEqual(G.epley1rm(100, 1), 100);
assert.strictEqual(G.epley1rm(100, 10), 133.3);
assert.strictEqual(G.epley1rm(0, 5), 0);

const plates = G.plateCalc(135, 45, "us");
assert.ok(plates.ok, JSON.stringify(plates));
assert.strictEqual(JSON.stringify(plates.perSide), JSON.stringify([{ plate: 45, count: 1 }]));
assert.strictEqual(G.formatPlates(plates, "lb"), "1×45 lb per side");
const odd = G.plateCalc(137, 45, "us");
assert.ok(!odd.ok && odd.leftover > 0, JSON.stringify(odd));

const kg = G.plateCalc(60, 20, "metric");
assert.ok(kg.ok, JSON.stringify(kg));
assert.ok(kg.perSide.some((p) => p.plate === 20 && p.count === 1));

const light = G.plateCalc(40, 45, "us");
assert.ok(!light.ok);

let gym = G.emptyGym();
assert.strictEqual(gym.settings.trainingBump.enabled, false);

const plan = G.generatePlan({ goal: "bulk", daysPerWeek: 4, equipment: "gym", today: "2026-12-28" });
gym.plan = plan;
const monday = "2026-12-28"; // Monday
assert.strictEqual(G.weekdayOf(monday), 1);
const planned = G.plannedDayFor(plan, monday);
assert.ok(planned, "monday planned");
assert.ok(G.isTrainingDay(gym, monday));
assert.ok(!G.trainingBumpFor(gym, monday));
gym.settings.trainingBump.enabled = true;
assert.ok(G.trainingBumpFor(gym, monday));

gym = G.startWorkoutFromPlan(gym, planned, monday, "us");
assert.ok(gym.activeWorkout);
assert.ok(gym.activeWorkout.exercises.length);
const first = gym.activeWorkout.exercises[0];
first.sets.forEach((s) => {
  s.weight = 135;
  s.reps = first.plan.repsMax;
  s.done = true;
});
const nudge = G.overloadNudge(first, first.plan, "us");
assert.ok(nudge && nudge.bump === 5, JSON.stringify(nudge));

const finished = G.finishWorkout(gym, gym.activeWorkout);
gym = finished.gym;
assert.strictEqual(gym.workouts.length, 1);
assert.ok(!gym.activeWorkout);
assert.ok(gym.prs[first.exerciseId]);
assert.ok(gym.prs[first.exerciseId].bestWeight >= 135);
const emptyPrGym = G.emptyGym();
emptyPrGym.workouts = [{
  id: "w-empty",
  date: "2026-12-28",
  exercises: [
    { exerciseId: "bench", sets: [{ weight: 135, reps: 8, done: true }] },
    { exerciseId: "ohp", sets: [{ weight: 95, reps: 8, done: false }] },
  ],
}];
const emptyPrs = G.computePrs(emptyPrGym);
assert.ok(emptyPrs.bench && emptyPrs.bench.bestWeight === 135);
assert.ok(!emptyPrs.ohp, "incomplete lifts should not create zero PRs");
assert.ok(finished.prs.length >= 1);

const pre = G.prefillSets(gym, first.exerciseId, 3);
assert.strictEqual(pre[0].weight, 135);
assert.strictEqual(pre[0].done, false);
gym.workouts[0].exercises[0].sets.push({ weight: 0, reps: 0, done: false });
const preMore = G.prefillSets(gym, first.exerciseId, 4);
assert.strictEqual(preMore[3].weight, 135);
assert.strictEqual(preMore[3].reps, first.plan.repsMax);

gym.exerciseNotes[first.exerciseId] = "seat pin 4";
const again = G.startWorkoutFromPlan(gym, planned, "2026-12-29", "us");
assert.strictEqual(again.activeWorkout.exercises[0].notes, "seat pin 4");

gym.strengthGoals = [{ id: "g1", exerciseId: first.exerciseId, targetWeight: 135, targetReps: 20, completedOn: null }];
const prog = G.goalProgress(gym, gym.strengthGoals[0]);
assert.ok(prog.pct < 1, "both targets required " + prog.pct);
assert.ok(!G.goalHit(gym, gym.strengthGoals[0]));
gym.strengthGoals[0].targetReps = first.plan.repsMax;
assert.ok(G.goalHit(gym, gym.strengthGoals[0]));

const converted = G.convertGymUnits(gym, true);
assert.ok(converted.workouts[0].exercises[0].sets[0].weight < 135);

const empty = G.migrateGym(null);
assert.ok(Array.isArray(empty.workouts));
assert.strictEqual(empty.settings.restDefault, 90);
assert.strictEqual(empty.settings.lastSport, "");
const same = { workouts: [] };
assert.strictEqual(G.migrateGym(same), same, "migrate in place");
assert.strictEqual(same.settings.lastSport, "");

const started = G.startWorkoutFromPlan(G.emptyGym(), G.suggestionAsDay(G.suggestedWorkouts({ goal: "cut", sport: "running", equipment: "gym" })[0]), "2026-12-29", "us");
assert.ok(started.activeWorkout && started.activeWorkout.exercises.length >= 3);

let saved = G.saveSuggestionToPlan(G.emptyGym(), G.suggestedWorkouts({ goal: "strength", sport: "football", equipment: "gym" })[0], { today: "2026-12-29" });
assert.ok(saved.plan && saved.plan.days.length === 1);
assert.ok(saved.plan.days[0].exercises.length >= 3);
saved.settings.lastSport = "football";
const packed = JSON.parse(JSON.stringify({ gym: saved }));
const restored = G.migrateGym(packed.gym);
assert.strictEqual(restored.settings.lastSport, "football");
assert.strictEqual(restored.plan.sport, "football");

const custom = G.emptyCustomPlan({ daysPerWeek: 3, today: "2026-12-28" });
assert.strictEqual(custom.days.length, 3);
assert.strictEqual(custom.days[0].exercises.length, 0);

const streak = G.gymStreak(gym, monday);
assert.strictEqual(streak.current, 1);

const swapped = G.swapExercise(again.activeWorkout, again.activeWorkout.exercises[0].id, "db-bench", again);
assert.strictEqual(swapped.exercises[0].exerciseId, "db-bench");

const bjj = G.suggestedWorkouts({ goal: "athletic", sport: "bjj", equipment: "gym" });
assert.strictEqual(bjj.length, 3);
assert.ok(bjj[0].name.indexOf("Grip") >= 0);
assert.ok(bjj.some((s) => s.exercises.some((ex) => ["towel-pullup", "dead-hang", "farmer", "tgu", "hollow"].indexOf(ex.exerciseId) >= 0)));
const bjjLib = G.libraryFiltered({ sport: "bjj" });
assert.ok(bjjLib.some((x) => x.id === "towel-pullup"));
assert.ok(bjjLib.every((x) => (x.sports || []).indexOf("bjj") >= 0));

const ramp = G.warmupRamp(135, "us", 45);
assert.ok(ramp.length >= 2);
assert.ok(ramp.every((s) => s.warmup));
assert.strictEqual(ramp[0].weight, 45);

let warmGym = G.emptyGym();
warmGym.workouts = [{
  id: "w-warm",
  date: "2026-12-29",
  startedAt: "2026-12-29T12:00:00.000Z",
  endedAt: "2026-12-29T12:40:00.000Z",
  exercises: [{
    exerciseId: "bench",
    sets: [
      { weight: 45, reps: 8, done: true, warmup: true },
      { weight: 135, reps: 5, done: true },
    ],
  }],
}];
const warmPrs = G.computePrs(warmGym);
assert.strictEqual(warmPrs.bench.bestWeight, 135);
assert.strictEqual(G.workoutVolume(warmGym.workouts[0]), 675);
assert.strictEqual(G.workingSetCount(warmGym.workouts[0]), 1);

const vol = G.weeklyVolume(warmGym, "2026-12-29");
const chest = vol.find((r) => r.id === "chest");
assert.ok(chest && chest.sets === 1, JSON.stringify(vol));
assert.strictEqual(chest.status, "light");

const series = G.strengthSeries(warmGym, "bench");
assert.strictEqual(series.length, 1);
assert.strictEqual(series[0].topWeight, 135);
assert.ok(series[0].e1rm >= 135);

const paired = [{ exerciseId: "bench" }, { exerciseId: "bb-row" }];
G.pairSuperset(paired, 0);
assert.ok(paired[0].supersetId && paired[0].supersetId === paired[1].supersetId);
G.clearSuperset(paired, 0);
assert.ok(!paired[0].supersetId && !paired[1].supersetId);

const summary = G.workoutSummary(warmGym, warmGym.workouts[0]);
assert.strictEqual(summary.durationMin, 40);
assert.strictEqual(summary.workingSets, 1);
assert.strictEqual(summary.volume, 675);

const migrated = G.migrateGym({ workouts: [], settings: { lastSport: "bjj" } });
assert.strictEqual(migrated.settings.lastSport, "bjj");
assert.strictEqual(migrated.settings.wakeLock, true);

console.log("test_gym.js ok", { library: G.LIBRARY.length, planDays: plan.days.length });
