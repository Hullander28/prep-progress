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
assert.ok(B.isCancel({ message: "User canceled" }));
assert.ok(!B.isCancel({ message: "Purchase is not purchased" }));
assert.ok(!B.isCancel({ message: "The request was cancelled by the network" }));
assert.ok(!B.isCancel({ message: "Cannot find product for id com.crucibleworks.prepprogress.yearly" }));
assert.ok(B.isPending({ message: "Transaction pending" }));
assert.ok(nativeSrc.includes("purchase(confirmIn:"));
assert.ok(!/READ_SLEEP|READ_RESTING_HEART_RATE|READ_EXERCISE/.test(nativeSrc));

const detail = B.diagnosticDetail("purchase", { message: "Cannot find product for id yearly user@example.com" });
assert.ok(detail.includes("stage: purchase"));
assert.ok(detail.includes("Cannot find product"));
assert.ok(!detail.includes("user@example.com"));
assert.ok(!detail.includes("@"));

const health = fs.readFileSync(path.join(root, "privacy-health.html"), "utf8");
assert.ok(/steps/.test(health) && /heart rate/.test(health) && /weight/.test(health));
assert.ok(!/sleep|workout/i.test(health));
assert.ok(health.includes("info@crucibleworksgames.com"));
assert.ok(!health.includes("gmail.com"));

async function withPlugin(plugin, fn) {
  const local = {};
  const sandbox = {
    console,
    module: { exports: {} },
    exports: {},
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: (k) => (Object.prototype.hasOwnProperty.call(local, k) ? local[k] : null),
      setItem: (k, v) => {
        local[k] = String(v);
      },
      removeItem: (k) => {
        delete local[k];
      },
    },
    PPNative: { isNative: () => true },
    Capacitor: {
      isNativePlatform: () => true,
      getPlatform: () => "ios",
      Plugins: { NativePurchases: plugin },
    },
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(root, "js/billing.js"), "utf8"), sandbox);
  return fn(sandbox.PPBilling);
}

function activeTx(id) {
  return {
    productIdentifier: id,
    transactionId: "txn-" + id,
    isActive: true,
    purchaseState: "1",
    expirationDate: new Date(Date.now() + 86400000).toISOString(),
  };
}

(async () => {
  await withPlugin(
    {
      purchaseProduct: async () => {
        throw new Error("User cancelled");
      },
      getPurchases: async () => ({ purchases: [] }),
    },
    async (billing) => {
      try {
        await billing.purchase("yearly");
        throw new Error("cancel should reject");
      } catch (err) {
        assert.ok(billing.isCancel(err));
      }
      const snap = billing.snapshot();
      assert.strictEqual(snap.notice, "Purchase cancelled.");
      assert.ok(snap.diagnostic.includes("stage: purchase"));
      assert.ok(snap.diagnostic.includes("User cancelled"));
      assert.strictEqual(snap.error, "");
    }
  );

  await withPlugin(
    {
      purchaseProduct: async () => {
        throw new Error("Cannot find product for id com.crucibleworks.prepprogress.yearly");
      },
      getPurchases: async () => ({ purchases: [] }),
    },
    async (billing) => {
      try {
        await billing.purchase("yearly");
        throw new Error("missing product should reject");
      } catch (err) {
        assert.ok(!billing.isCancel(err));
      }
      const snap = billing.snapshot();
      assert.ok(snap.error.includes("could not be completed"));
      assert.ok(snap.diagnostic.includes("Cannot find product"));
      assert.strictEqual(snap.notice, "");
    }
  );

  await withPlugin(
    {
      purchaseProduct: async () => {
        throw new Error("Purchase is not purchased");
      },
      getPurchases: async () => ({ purchases: [] }),
    },
    async (billing) => {
      try {
        await billing.purchase("yearly");
        throw new Error("store close should reject");
      } catch (err) {}
      const snap = billing.snapshot();
      assert.strictEqual(snap.notice, "The store closed without completing the purchase.");
      assert.ok(snap.diagnostic.includes("Purchase is not purchased"));
      assert.ok(!billing.isCancel({ message: "Purchase is not purchased" }));
    }
  );

  await withPlugin(
    {
      purchaseProduct: () => new Promise(() => {}),
      getPurchases: async () => ({ purchases: [] }),
    },
    async (billing) => {
      billing.setPurchaseTimeoutMs(40);
      const started = Date.now();
      try {
        await billing.purchase("yearly");
        throw new Error("hang should time out");
      } catch (err) {
        assert.ok(err.timedOut);
      }
      assert.ok(Date.now() - started < 1000);
      const snap = billing.snapshot();
      assert.strictEqual(snap.busy, "");
      assert.ok(snap.notice.includes("taking longer"));
      assert.ok(snap.diagnostic.includes("purchase_timeout"));
    }
  );

  let finishLate;
  await withPlugin(
    {
      purchaseProduct: () =>
        new Promise((resolve) => {
          finishLate = resolve;
        }),
      getPurchases: async () => ({ purchases: [activeTx("com.crucibleworks.prepprogress.yearly")] }),
    },
    async (billing) => {
      billing.setPurchaseTimeoutMs(30);
      try {
        await billing.purchase("yearly");
        throw new Error("late purchase should time out first");
      } catch (err) {
        assert.ok(err.timedOut);
      }
      assert.strictEqual(billing.snapshot().entitled, false);
      finishLate(activeTx("com.crucibleworks.prepprogress.yearly"));
      await new Promise((resolve) => setTimeout(resolve, 30));
      assert.strictEqual(billing.snapshot().entitled, true);
      assert.strictEqual(billing.shouldGate(), false);
    }
  );

  console.log("test_billing.js ok");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
