const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const ctx = { console, module: { exports: {} }, exports: {}, Date };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/rest-notify.js"), "utf8"), ctx);
const R = ctx.PPRestNotify;

const now = 1_700_000_000_000;
const rest = { endsAt: now + 90_000, duration: 90, paused: false, remainingMs: 90_000 };
const plan = R.planForRest(rest, { restNotify: true }, now);
assert.strictEqual(plan.action, "schedule");
assert.strictEqual(plan.id, R.NOTE_ID);
assert.strictEqual(plan.at, now + 90_000);
assert.strictEqual(plan.seconds, 90);

assert.strictEqual(R.planForRest(rest, { restNotify: false }, now).action, "cancel");
assert.strictEqual(R.planForRest({ paused: true, remainingMs: 40_000 }, { restNotify: true }, now).action, "cancel");
assert.strictEqual(R.planForAction("skip", rest, { restNotify: true }, now).action, "cancel");
assert.strictEqual(R.planForAction("pause", rest, { restNotify: true }, now).action, "cancel");
assert.strictEqual(R.planForAction("finish", rest, { restNotify: true }, now).action, "cancel");
assert.strictEqual(R.planForAction("discard", rest, { restNotify: true }, now).action, "cancel");

const adj = R.planForRest({ endsAt: now + 75_000, duration: 75, paused: false }, { restNotify: true }, now);
assert.strictEqual(adj.action, "schedule");
assert.strictEqual(adj.seconds, 75);

assert.strictEqual(R.remainingMs({ paused: true, remainingMs: 12_400 }, now), 12_400);
assert.ok(R.enabled({}));
assert.ok(!R.enabled({ restNotify: false }));

console.log("rest notify tests passed");
