const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const sql = fs.readFileSync(path.join(root, "supabase/comp_access.sql"), "utf8");
const schema = fs.readFileSync(path.join(root, "supabase/schema.sql"), "utf8");
[sql, schema].forEach((text) => {
  assert.ok(/create table if not exists public\.comp_access/i.test(text));
  assert.ok(/user_id uuid primary key references auth\.users/i.test(text));
  assert.ok(/expires_at timestamptz/i.test(text));
  assert.ok(/comp_access_select_own/.test(text));
  assert.ok(/for select/i.test(text));
  assert.ok(/auth\.uid\(\) = user_id/.test(text));
  assert.ok(/revoke insert, update, delete on table public\.comp_access from authenticated/i.test(text));
  assert.ok(/protect_from_deletion boolean not null default false/i.test(text));
  assert.ok(!/for insert/i.test(text.split("comp_access")[1] || ""));
});

const store = {};
const ctx = {
  console,
  module: { exports: {} },
  exports: {},
  localStorage: {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
    removeItem: (k) => {
      delete store[k];
    },
  },
  PPNative: { isNative: () => true },
  Capacitor: { isNativePlatform: () => true, getPlatform: () => "android", Plugins: {} },
};
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/billing.js"), "utf8"), ctx);
const B = ctx.PPBilling;
assert.ok(B.compRowValid({ user_id: "u1", expires_at: null }));
assert.ok(B.compRowValid({ user_id: "u1", expires_at: new Date(Date.now() + 86400000).toISOString() }));
assert.ok(!B.compRowValid({ user_id: "u1", expires_at: "2020-01-01T00:00:00Z" }));
assert.ok(!B.compRowValid(null));

const privacy = fs.readFileSync(path.join(root, "privacy.html"), "utf8");
assert.ok(/Resend/.test(privacy));
assert.ok(/complimentary-access/.test(privacy));

const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
assert.ok(app.includes("paywall-signin"));
assert.ok(app.includes("Already have an account? Sign in"));
assert.ok(app.includes("paywall-send-otp"));
assert.ok(app.includes("signInPassword"));
assert.ok(!/reviewer@|play-review|comp-code/i.test(app));
assert.ok(/protect_from_deletion/.test(schema));
assert.ok(/protect_from_deletion/.test(sql));

console.log("test_comp_access.js ok");
