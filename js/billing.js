/* Prep & Progress — native subscription gate.
   Web/PWA stays ungated. Phone apps require an active store subscription.
   Talks only to window.Capacitor.Plugins.NativePurchases (@capgo/native-purchases). */
(function (root) {
  const CACHE_KEY = "prepProgress.billing.v1";
  const COMP_CACHE_KEY = "prepProgress.comp.v1";
  const GRACE_MS = 7 * 24 * 60 * 60 * 1000;
  const MONTHLY_ID = "com.crucibleworks.prepprogress.monthly";
  const YEARLY_ID = "com.crucibleworks.prepprogress.yearly";
  const FALLBACK = {
    monthly: { priceString: "$10.00", price: 10, period: "month" },
    yearly: { priceString: "$75.00", price: 75, period: "year" },
  };
  const PLANS = {
    monthly: { productId: MONTHLY_ID, basePlan: "monthly", label: "Monthly" },
    yearly: { productId: YEARLY_ID, basePlan: "yearly", label: "Yearly" },
  };

  let state = {
    ready: false,
    checking: false,
    entitled: false,
    storeEntitled: false,
    compEntitled: false,
    source: "",
    products: { monthly: null, yearly: null },
    productsFailed: false,
    selectedPlan: "yearly",
    error: "",
    notice: "",
    diagnostic: "",
    busy: "",
    lastCheckedAt: 0,
  };
  let listeners = [];
  let purchaseTimeoutMs = 120000;
  let purchaseSeq = 0;

  function plugin() {
    const cap = root.Capacitor;
    return (cap && cap.Plugins && cap.Plugins.NativePurchases) || null;
  }

  function isNativeApp() {
    const native = root.PPNative;
    if (native && typeof native.isNative === "function") return !!native.isNative();
    const cap = root.Capacitor;
    if (cap && typeof cap.isNativePlatform === "function") {
      try {
        return !!cap.isNativePlatform();
      } catch (err) {}
    }
    return false;
  }

  function gated() {
    return isNativeApp();
  }

  function readCache() {
    try {
      const raw = root.localStorage && localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function writeCache(next) {
    try {
      if (!next) localStorage.removeItem(CACHE_KEY);
      else localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch (err) {}
  }

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn(snapshot());
      } catch (err) {}
    });
  }

  function snapshot() {
    return {
      ready: state.ready,
      checking: state.checking,
      entitled: state.entitled,
      storeEntitled: state.storeEntitled,
      compEntitled: state.compEntitled,
      source: state.source,
      products: state.products,
      productsFailed: state.productsFailed,
      selectedPlan: state.selectedPlan,
      error: state.error,
      notice: state.notice,
      diagnostic: state.diagnostic,
      busy: state.busy,
      gated: gated(),
      lastCheckedAt: state.lastCheckedAt,
    };
  }

  function productIds() {
    return [MONTHLY_ID, YEARLY_ID];
  }

  function isOurProduct(id) {
    return id === MONTHLY_ID || id === YEARLY_ID;
  }

  function purchaseActive(p, now) {
    if (!p || !isOurProduct(p.productIdentifier)) return false;
    if (p.revocationDate) return false;
    if (p.subscriptionState === "expired" || p.subscriptionState === "revoked") return false;
    if (p.isActive === false) return false;
    const t = now || Date.now();
    if (p.expirationDate) {
      const exp = Date.parse(p.expirationDate);
      if (isFinite(exp) && exp <= t) return false;
    }
    if (p.isActive === true) return true;
    if (p.subscriptionState === "subscribed" || p.subscriptionState === "inGracePeriod" || p.subscriptionState === "inBillingRetryPeriod") {
      return true;
    }
    if (p.expirationDate && Date.parse(p.expirationDate) > t) return true;
    const ps = String(p.purchaseState == null ? "" : p.purchaseState);
    if (ps === "1" || ps === "PURCHASED") return true;
    return false;
  }

  function cacheStillValid(cache, now) {
    if (!cache || !cache.entitled) return false;
    const t = now || Date.now();
    if (cache.expirationDate) {
      const exp = Date.parse(cache.expirationDate);
      if (isFinite(exp) && exp > t) return true;
    }
    const checked = Number(cache.checkedAt) || 0;
    return checked > 0 && t - checked <= GRACE_MS;
  }

  function readCompCache() {
    try {
      const raw = root.localStorage && localStorage.getItem(COMP_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function writeCompCache(next) {
    try {
      if (!next) localStorage.removeItem(COMP_CACHE_KEY);
      else localStorage.setItem(COMP_CACHE_KEY, JSON.stringify(next));
    } catch (err) {}
  }

  function compRowValid(row, now) {
    if (!row || !row.user_id) return false;
    if (!row.expires_at) return true;
    const exp = Date.parse(row.expires_at);
    return isFinite(exp) && exp > (now || Date.now());
  }

  function applyCompCache(now) {
    const cache = readCompCache();
    const cloud = root.PPCloud;
    const user = cloud && cloud.getUser && cloud.getUser();
    if (!cache || !cache.entitled || !user || cache.userId !== user.id) return false;
    if (cache.expiresAt) {
      const exp = Date.parse(cache.expiresAt);
      if (isFinite(exp) && exp <= (now || Date.now())) return false;
    }
    const checked = Number(cache.checkedAt) || 0;
    if (!(checked > 0 && (now || Date.now()) - checked <= GRACE_MS)) return false;
    state.compEntitled = true;
    return true;
  }

  function syncEntitled() {
    state.entitled = !!(state.storeEntitled || state.compEntitled);
    if (state.storeEntitled) state.source = state.source === "cache" ? "cache" : "store";
    else if (state.compEntitled) state.source = "comp";
    else state.source = "";
  }

  function applyCacheFallback(reason) {
    const cache = readCache();
    if (cacheStillValid(cache)) {
      state.storeEntitled = true;
      state.source = "cache";
      state.error = reason || "";
      syncEntitled();
      return true;
    }
    state.storeEntitled = false;
    if (applyCompCache()) {
      state.error = reason || "";
      syncEntitled();
      return true;
    }
    syncEntitled();
    return false;
  }

  function rememberEntitlement(purchases) {
    const now = Date.now();
    const active = (purchases || []).filter((p) => purchaseActive(p, now));
    if (!active.length) {
      writeCache({ entitled: false, checkedAt: now });
      state.storeEntitled = false;
      state.lastCheckedAt = now;
      syncEntitled();
      return false;
    }
    const best = active[0];
    writeCache({
      entitled: true,
      checkedAt: now,
      productIdentifier: best.productIdentifier,
      expirationDate: best.expirationDate || "",
      transactionId: best.transactionId || "",
    });
    state.storeEntitled = true;
    state.source = "store";
    state.lastCheckedAt = now;
    syncEntitled();
    return true;
  }

  async function refreshCompAccess(opts) {
    const o = opts || {};
    const cloud = root.PPCloud;
    const cfg = root.PPConfig || {};
    if (!cloud || !cloud.isSignedIn || !cloud.isSignedIn()) {
      writeCompCache(null);
      state.compEntitled = false;
      syncEntitled();
      return false;
    }
    const user = cloud.getUser && cloud.getUser();
    const sess = cloud.getSession && cloud.getSession();
    if (!user || !sess || !sess.access_token) {
      state.compEntitled = false;
      syncEntitled();
      return false;
    }
    const token = sess.access_token;
    const base = String(cfg.SUPABASE_URL || "").replace(/\/$/, "");
    try {
      const res = await fetch(
        base + "/rest/v1/comp_access?user_id=eq." + encodeURIComponent(user.id) + "&select=user_id,expires_at",
        {
          headers: {
            apikey: cfg.SUPABASE_ANON_KEY,
            Authorization: "Bearer " + token,
            Accept: "application/json",
          },
        }
      );
      if (!res.ok) throw new Error("comp");
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      if (compRowValid(row)) {
        writeCompCache({
          entitled: true,
          userId: user.id,
          expiresAt: row.expires_at || "",
          checkedAt: Date.now(),
        });
        state.compEntitled = true;
      } else {
        writeCompCache(null);
        state.compEntitled = false;
      }
    } catch (err) {
      if (!applyCompCache()) state.compEntitled = false;
      if (!o.silent && !state.compEntitled && !state.storeEntitled) {
        state.error = state.error || "";
      }
    }
    syncEntitled();
    return state.compEntitled;
  }

  function clearComplimentary() {
    writeCompCache(null);
    state.compEntitled = false;
    syncEntitled();
  }

  function looksFree(product) {
    if (!product) return false;
    if (Number(product.price) === 0) return true;
    const s = String(product.priceString || "").toLowerCase();
    return s === "free" || s === "$0.00" || s === "0" || /^[^0-9]*0([.,]0+)?$/.test(s);
  }

  function planKeyForProduct(product) {
    if (!product) return "";
    const ident = String(product.identifier || "");
    const plan = String(product.planIdentifier || "");
    if (ident === MONTHLY_ID || plan === MONTHLY_ID || ident === "monthly") return "monthly";
    if (ident === YEARLY_ID || plan === YEARLY_ID || ident === "yearly") return "yearly";
    return "";
  }

  function normalizeProducts(list) {
    const grouped = { monthly: [], yearly: [] };
    (list || []).forEach((p) => {
      const key = planKeyForProduct(p);
      if (key) grouped[key].push(p);
    });
    const out = { monthly: null, yearly: null };
    ["monthly", "yearly"].forEach((key) => {
      const rows = grouped[key];
      if (!rows.length) return;
      const paid = rows.filter((p) => !looksFree(p));
      const pick = paid[0] || rows[0];
      const intro = pick.introductoryPrice || rows.map((p) => p.introductoryPrice).find(Boolean);
      const trial = rows.some((p) => looksFree(p) || p.offerId) || !!(intro && (Number(intro.price) === 0 || /free/i.test(String(intro.priceString || ""))));
      const fallback = FALLBACK[key];
      const useFallback = !pick.priceString || looksFree(pick);
      out[key] = {
        key: key,
        title: pick.title || (key === "yearly" ? "Yearly" : "Monthly"),
        priceString: useFallback ? fallback.priceString : pick.priceString,
        price: useFallback ? fallback.price : Number(pick.price) || fallback.price,
        currencyCode: pick.currencyCode || "USD",
        fromStore: !useFallback,
        trial: trial,
        productId: PLANS[key].productId,
        basePlan: PLANS[key].basePlan,
        raw: pick,
      };
    });
    return out;
  }

  function displayPlans() {
    const monthly = state.products.monthly || {
      key: "monthly",
      title: "Monthly",
      priceString: FALLBACK.monthly.priceString,
      price: FALLBACK.monthly.price,
      fromStore: false,
      trial: false,
      productId: MONTHLY_ID,
      basePlan: "monthly",
    };
    const yearly = state.products.yearly || {
      key: "yearly",
      title: "Yearly",
      priceString: FALLBACK.yearly.priceString,
      price: FALLBACK.yearly.price,
      fromStore: false,
      trial: false,
      productId: YEARLY_ID,
      basePlan: "yearly",
    };
    const monthlyYear = (Number(monthly.price) || 10) * 12;
    const yearlyPrice = Number(yearly.price) || 75;
    const save = Math.max(0, monthlyYear - yearlyPrice);
    return { monthly: monthly, yearly: yearly, save: save };
  }

  async function loadProducts() {
    const np = plugin();
    if (!np || !np.getProducts) {
      state.productsFailed = true;
      return displayPlans();
    }
    try {
      const res = await np.getProducts({ productIdentifiers: productIds(), productType: "subs" });
      state.products = normalizeProducts((res && res.products) || []);
      state.productsFailed = !(state.products.monthly && state.products.monthly.fromStore) && !(state.products.yearly && state.products.yearly.fromStore);
      if (!state.productsFailed) state.error = "";
    } catch (err) {
      state.productsFailed = true;
      state.error = "Store prices could not be loaded.";
    }
    return displayPlans();
  }

  function selectPlan(planKey) {
    if (PLANS[planKey]) state.selectedPlan = planKey;
    notify();
    return snapshot();
  }

  function errorText(err) {
    if (!err) return "";
    if (typeof err === "string") return err;
    return String(err.message || err.errorMessage || err.code || err.error || "");
  }

  function isCancel(err) {
    const msg = errorText(err).trim();
    return /^(user cancell?ed|payment cancell?ed)$/i.test(msg);
  }

  function isPending(err) {
    return /pending/i.test(errorText(err));
  }

  function isStoreClosed(err) {
    return /^purchase is not purchased$/i.test(errorText(err).trim());
  }

  function diagnosticDetail(stage, err) {
    let msg = errorText(err) || "unknown";
    msg = msg.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted]");
    msg = msg.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]");
    msg = msg.replace(/\s+/g, " ").trim();
    if (msg.length > 140) msg = msg.slice(0, 140);
    return "stage: " + stage + " · " + msg;
  }

  function clearPaywallStatus() {
    state.error = "";
    state.notice = "";
    state.diagnostic = "";
  }

  function setPurchaseTimeoutMs(ms) {
    const n = Number(ms);
    if (isFinite(n) && n > 0) purchaseTimeoutMs = n;
    return purchaseTimeoutMs;
  }

  function withTimeout(promise, ms, stage) {
    let timer = null;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const err = new Error("The store did not respond in time.");
        err.timedOut = true;
        err.stage = stage;
        reject(err);
      }, ms);
    });
    return Promise.race([promise, timeout]).then(
      (value) => {
        clearTimeout(timer);
        return value;
      },
      (err) => {
        clearTimeout(timer);
        throw err;
      }
    );
  }

  async function confirmPurchase(tx) {
    const fromPurchase = purchaseActive(tx);
    if (fromPurchase) rememberEntitlement([tx]);
    try {
      await refreshEntitlement({ silent: true });
    } catch (err) {}
    if (!state.entitled && fromPurchase) rememberEntitlement([tx]);
    const np = plugin();
    if (!state.entitled && np && np.getPurchases) {
      try {
        const res = await np.getPurchases({ productType: "subs" });
        rememberEntitlement((res && res.purchases) || []);
      } catch (err) {}
    }
    return state.entitled;
  }

  function applyPurchaseFailure(err, stage) {
    state.busy = "";
    if (isCancel(err)) {
      state.error = "";
      state.notice = "Purchase cancelled.";
      state.diagnostic = diagnosticDetail(stage, err);
      return;
    }
    if (isPending(err)) {
      state.error = "";
      state.notice = "Purchase pending. The app unlocks when the store confirms it.";
      state.diagnostic = diagnosticDetail(stage, err);
      return;
    }
    if (isStoreClosed(err)) {
      state.error = "";
      state.notice = "The store closed without completing the purchase.";
      state.diagnostic = diagnosticDetail(stage, err);
      return;
    }
    state.notice = "";
    state.error = "The purchase could not be completed. Try again, or restore purchases.";
    state.diagnostic = diagnosticDetail(stage, err || { message: "unknown" });
  }

  async function refreshEntitlement(opts) {
    const o = opts || {};
    if (!gated()) {
      state.ready = true;
      state.entitled = true;
      state.source = "web";
      notify();
      return snapshot();
    }
    state.checking = true;
    if (!o.silent) notify();
    const np = plugin();
    if (!np || !np.getPurchases) {
      applyCacheFallback("Store billing is unavailable.");
      await refreshCompAccess({ silent: true });
      state.ready = true;
      state.checking = false;
      notify();
      return snapshot();
    }
    try {
      if (np.isBillingSupported) {
        const support = await np.isBillingSupported();
        if (support && support.isBillingSupported === false) {
          applyCacheFallback("In-app purchases are not available on this device.");
          await refreshCompAccess({ silent: true });
          state.ready = true;
          state.checking = false;
          notify();
          return snapshot();
        }
      }
      const res = await np.getPurchases({ productType: "subs" });
      rememberEntitlement((res && res.purchases) || []);
      if (state.entitled) clearPaywallStatus();
    } catch (err) {
      applyCacheFallback((err && err.message) || "Could not reach the store.");
    }
    await refreshCompAccess({ silent: true });
    state.ready = true;
    state.checking = false;
    notify();
    return snapshot();
  }

  async function purchase(planKey) {
    const plan = PLANS[planKey];
    const np = plugin();
    if (!plan) {
      applyPurchaseFailure({ message: "Unknown plan." }, "purchase_start");
      notify();
      throw new Error("Unknown plan.");
    }
    if (!np || !np.purchaseProduct) {
      applyPurchaseFailure({ message: "Store billing is not available." }, "purchase_start");
      notify();
      throw new Error("Store billing is not available.");
    }
    const seq = ++purchaseSeq;
    state.busy = planKey;
    clearPaywallStatus();
    notify();
    const nativeCall = Promise.resolve().then(() =>
      np.purchaseProduct({
        productIdentifier: plan.productId,
        planIdentifier: plan.basePlan,
        productType: "subs",
        quantity: 1,
      })
    );
    try {
      const tx = await withTimeout(nativeCall, purchaseTimeoutMs, "purchase");
      const unlocked = await confirmPurchase(tx);
      if (seq === purchaseSeq) {
        state.busy = "";
        if (!unlocked) {
          applyPurchaseFailure({ message: "The store did not confirm an active subscription." }, "purchase_confirm");
          notify();
          throw new Error("The store did not confirm an active subscription.");
        }
        clearPaywallStatus();
        notify();
      } else if (unlocked) {
        notify();
      }
      if (!unlocked) throw new Error("The store did not confirm an active subscription.");
    } catch (err) {
      if (err && err.timedOut) {
        if (seq === purchaseSeq) {
          state.busy = "";
          state.error = "";
          state.notice = "The store is taking longer than expected. If you finish the purchase, this app will unlock.";
          state.diagnostic = diagnosticDetail("purchase_timeout", err);
          notify();
        }
        nativeCall
          .then(async (tx) => {
            const unlocked = await confirmPurchase(tx);
            if (unlocked) {
              state.busy = "";
              clearPaywallStatus();
              notify();
            } else if (seq === purchaseSeq && !state.entitled) {
              applyPurchaseFailure({ message: "The store did not confirm an active subscription." }, "purchase_late");
              notify();
            }
          })
          .catch((lateErr) => {
            if (state.entitled) return;
            applyPurchaseFailure(lateErr, "purchase_late");
            notify();
          });
        throw err;
      }
      if (seq === purchaseSeq) {
        applyPurchaseFailure(err, "purchase");
        notify();
      }
      throw err;
    }
    return snapshot();
  }

  async function restore() {
    const np = plugin();
    if (!np) {
      state.error = "Store billing is not available.";
      state.diagnostic = diagnosticDetail("restore_start", { message: "Store billing is not available." });
      notify();
      throw new Error("Store billing is not available.");
    }
    state.busy = "restore";
    clearPaywallStatus();
    notify();
    const nativeCall = Promise.resolve().then(() => (np.restorePurchases ? np.restorePurchases() : null));
    try {
      await withTimeout(nativeCall, purchaseTimeoutMs, "restore");
      await refreshEntitlement({ silent: true });
      state.busy = "";
      if (!state.entitled) {
        state.error = "No active subscription was found for this store account.";
        state.diagnostic = diagnosticDetail("restore", { message: "no active subscription" });
        notify();
        throw new Error(state.error);
      }
      clearPaywallStatus();
      notify();
    } catch (err) {
      if (err && err.timedOut) {
        state.busy = "";
        state.error = "";
        state.notice = "Restore is taking longer than expected. If the store finishes, this app will unlock.";
        state.diagnostic = diagnosticDetail("restore_timeout", err);
        notify();
        nativeCall
          .then(() => refreshEntitlement({ silent: true }))
          .then(() => {
            if (state.entitled) {
              clearPaywallStatus();
              notify();
            }
          })
          .catch((lateErr) => {
            if (state.entitled) return;
            state.error = (lateErr && lateErr.message) || "Could not restore purchases.";
            state.diagnostic = diagnosticDetail("restore_late", lateErr);
            notify();
          });
        throw err;
      }
      if (!state.error) {
        state.error = (err && err.message) || "Could not restore purchases.";
        state.diagnostic = diagnosticDetail("restore", err);
      }
      state.busy = "";
      notify();
      throw err;
    }
    return snapshot();
  }

  async function manage() {
    const np = plugin();
    if (!np || !np.manageSubscriptions) throw new Error("Subscription management is not available.");
    await np.manageSubscriptions();
  }

  function shouldGate() {
    if (!gated()) return false;
    if (!state.ready) return true;
    return !state.entitled;
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.push(fn);
  }

  async function init() {
    if (!gated()) {
      state.ready = true;
      state.entitled = true;
      state.source = "web";
      notify();
      return snapshot();
    }
    const cache = readCache();
    if (cacheStillValid(cache)) {
      state.storeEntitled = true;
      state.source = "cache";
    }
    applyCompCache();
    syncEntitled();
    await loadProducts();
    return refreshEntitlement();
  }

  function isIOS() {
    const cap = root.Capacitor;
    if (cap && typeof cap.getPlatform === "function") {
      try {
        if (cap.getPlatform() === "ios") return true;
      } catch (err) {}
    }
    const ua = (root.navigator && navigator.userAgent) || "";
    return /iPad|iPhone|iPod/.test(ua);
  }

  function termsUrl() {
    return isIOS() ? "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" : "./terms.html";
  }

  const api = {
    CACHE_KEY: CACHE_KEY,
    COMP_CACHE_KEY: COMP_CACHE_KEY,
    GRACE_MS: GRACE_MS,
    MONTHLY_ID: MONTHLY_ID,
    YEARLY_ID: YEARLY_ID,
    FALLBACK: FALLBACK,
    PLANS: PLANS,
    plugin: plugin,
    gated: gated,
    shouldGate: shouldGate,
    snapshot: snapshot,
    displayPlans: displayPlans,
    purchaseActive: purchaseActive,
    cacheStillValid: cacheStillValid,
    normalizeProducts: normalizeProducts,
    loadProducts: loadProducts,
    selectPlan: selectPlan,
    isCancel: isCancel,
    isPending: isPending,
    diagnosticDetail: diagnosticDetail,
    setPurchaseTimeoutMs: setPurchaseTimeoutMs,
    refreshEntitlement: refreshEntitlement,
    refreshCompAccess: refreshCompAccess,
    clearComplimentary: clearComplimentary,
    compRowValid: compRowValid,
    purchase: purchase,
    restore: restore,
    manage: manage,
    init: init,
    onChange: onChange,
    termsUrl: termsUrl,
    isIOS: isIOS,
    readCache: readCache,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPBilling = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
