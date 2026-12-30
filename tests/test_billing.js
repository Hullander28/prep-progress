const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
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
  Capacitor: {
    isNativePlatform: () => true,
    getPlatform: () => "android",
    Plugins: {},
  },
};
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/billing.js"), "utf8"), ctx);
const B = ctx.PPBilling;

assert.strictEqual(B.MONTHLY_ID, "com.crucibleworks.prepprogress.monthly");
assert.strictEqual(B.YEARLY_ID, "com.crucibleworks.prepprogress.yearly");
assert.strictEqual(B.PLANS.monthly.basePlan, "monthly");
assert.strictEqual(B.PLANS.yearly.basePlan, "yearly");
assert.ok(B.gated());
assert.ok(B.shouldGate());

assert.ok(B.purchaseActive({ productIdentifier: B.MONTHLY_ID, isActive: true }));
assert.ok(B.purchaseActive({ productIdentifier: B.YEARLY_ID, purchaseState: "1" }));
assert.ok(!B.purchaseActive({ productIdentifier: B.MONTHLY_ID, isActive: false }));
assert.ok(!B.purchaseActive({ productIdentifier: "other", purchaseState: "1" }));
assert.ok(!B.purchaseActive({ productIdentifier: B.MONTHLY_ID, expirationDate: "2020-01-01T00:00:00Z", isActive: true }));

const normalized = B.normalizeProducts([
  { identifier: "monthly", planIdentifier: B.MONTHLY_ID, title: "Monthly", price: 0, priceString: "Free", offerId: "trial" },
  { identifier: "monthly", planIdentifier: B.MONTHLY_ID, title: "Monthly", price: 9.99, priceString: "€9.99", currencyCode: "EUR" },
  { identifier: B.YEARLY_ID, title: "Yearly", price: 75, priceString: "$75.00", currencyCode: "USD" },
]);
assert.strictEqual(normalized.monthly.priceString, "€9.99");
assert.strictEqual(normalized.monthly.fromStore, true);
assert.strictEqual(normalized.yearly.priceString, "$75.00");
assert.strictEqual(normalized.monthly.trial, true);
assert.strictEqual(normalized.yearly.trial, false);

const fallbackOnly = B.normalizeProducts([
  { identifier: "yearly", planIdentifier: B.YEARLY_ID, title: "Yearly", price: 0, priceString: "Free" },
]);
assert.strictEqual(fallbackOnly.yearly.priceString, "$75.00");
assert.strictEqual(fallbackOnly.yearly.fromStore, false);

assert.ok(B.cacheStillValid({ entitled: true, checkedAt: Date.now() - 1000 }));
assert.ok(!B.cacheStillValid({ entitled: true, checkedAt: Date.now() - B.GRACE_MS - 10 }));
assert.ok(B.cacheStillValid({ entitled: true, checkedAt: 1, expirationDate: new Date(Date.now() + 86400000).toISOString() }));

const nativeSrc = fs.readFileSync(path.join(root, "NATIVE.md"), "utf8");
assert.ok(nativeSrc.includes("@capgo/native-purchases"));
assert.ok(nativeSrc.includes("7.19.3"));
assert.ok(nativeSrc.includes("com.android.vending.BILLING"));
assert.ok(nativeSrc.includes("android.permission.health.READ_STEPS"));
assert.ok(nativeSrc.includes("android.permission.health.READ_HEART_RATE"));
assert.ok(nativeSrc.includes("android.permission.health.READ_WEIGHT"));
assert.ok(nativeSrc.includes("NSHealthShareUsageDescription"));
assert.ok(nativeSrc.includes("NSHealthUpdateUsageDescription"));
assert.ok(nativeSrc.includes("freeTrialOffer"));
assert.ok(B.isCancel({ message: "User cancelled" }));
assert.ok(B.isCancel({ message: "Purchase is not purchased" }));
assert.ok(!/READ_SLEEP|READ_RESTING_HEART_RATE|READ_EXERCISE/.test(nativeSrc));

const health = fs.readFileSync(path.join(root, "privacy-health.html"), "utf8");
assert.ok(/steps/.test(health) && /heart rate/.test(health) && /weight/.test(health));
assert.ok(!/sleep|workout/i.test(health));
assert.ok(health.includes("info@crucibleworksgames.com"));
assert.ok(!health.includes("gmail.com"));

console.log("test_billing.js ok");
