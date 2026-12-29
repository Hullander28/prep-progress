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
const G = ctx.PPGym;
const B = ctx.PPBjj;

assert.ok(B.PROGRAMS.length >= 4);
["offseason-8", "inseason", "comp-prep", "mobility"].forEach((id) => {
  assert.ok(B.programById(id), id);
});

["partner-carry", "band-partner-pull", "partner-sprawl", "shrimp-circuit", "partner-round", "hip-bump", "tech-standup", "bird-dog"].forEach((id) => {
  const ex = G.findExercise(id);
  assert.ok(ex, id);
  assert.ok(ex.setup && ex.cue && ex.avoid && ex.why && ex.primary, id);
  const form = G.formFor(id);
  assert.ok(form.setup && form.cue && form.avoid && form.why, "form " + id);
});

const mats = [1, 3, 5, 6];
const lifts = B.liftWeekdays(mats, 2);
assert.strictEqual(lifts.length, 2);
lifts.forEach((d) => assert.ok(mats.indexOf(d) < 0, "lift on mat day " + d));

const off = B.generateProgram({ programId: "offseason-8", weekIndex: 0, matDays: [1, 3, 5], equipment: "gym", today: "2026-12-28" });
assert.strictEqual(off.sport, "bjj");
assert.ok(off.days.length >= 3);
off.days.forEach((d) => {
  assert.ok(d.exercises.length >= 4, d.name);
  d.exercises.forEach((ex) => assert.ok(G.findExercise(ex.exerciseId), ex.exerciseId));
});

const inn = B.generateProgram({ programId: "inseason", matDays: [1, 2, 4, 6], equipment: "gym" });
assert.strictEqual(inn.days.length, 2);

const peak = B.generateProgram({ programId: "comp-prep", weekIndex: 3, matDays: [1, 3, 5], equipment: "dumbbells" });
assert.ok(peak.days.length === 2);

const mob = B.generateProgram({ programId: "mobility", matDays: [1, 3, 5], equipment: "home" });
assert.ok(mob.days.length === 3);

const partner = B.partnerWorkout({ selfScale: 1, partnerScale: 0.7, partnerName: "Britt", equipment: "home" });
assert.ok(partner.exercises.length >= 5);
assert.strictEqual(B.scaleLoad(100, 0.7), 70);

let gym = G.emptyGym();
assert.ok(Array.isArray(gym.matSessions));
B.logMatSession(gym, { date: "2026-12-28", kind: "class", durationMin: 75, rounds: 6, intensity: 7, techniques: "knee cut", notes: "hard rolls" });
assert.strictEqual(gym.matSessions.length, 1);
assert.ok(G.isTrainingDay(gym, "2026-12-28"));
const load = B.weeklyLoad(gym, "2026-12-28");
assert.ok(load.matSessions === 1);
assert.ok(load.total > 0);
assert.ok(load.recovery);

const migrated = G.migrateGym({ workouts: [] });
assert.ok(Array.isArray(migrated.matSessions));
assert.ok(migrated.settings.restNotify !== false);

console.log("bjj tests passed");
