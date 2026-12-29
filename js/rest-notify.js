/* Prep & Progress — rest-timer notification scheduling logic.
   Pure helpers are Node-testable. Side effects go through PPNative. */
(function (root) {
  const NOTE_ID = 71001;
  const TITLE = "Rest done";
  const BODY = "Time for the next set.";

  function enabled(settings) {
    const s = settings || {};
    return s.restNotify !== false;
  }

  function remainingMs(rest, now) {
    if (!rest) return 0;
    const t = now == null ? Date.now() : now;
    if (rest.paused) return Math.max(0, Number(rest.remainingMs) || 0);
    if (!rest.endsAt) return 0;
    return Math.max(0, Number(rest.endsAt) - t);
  }

  function planForRest(rest, settings, now) {
    if (!enabled(settings) || !rest) return { action: "cancel", id: NOTE_ID };
    if (rest.paused) return { action: "cancel", id: NOTE_ID, reason: "pause" };
    const left = remainingMs(rest, now);
    if (left < 800) return { action: "cancel", id: NOTE_ID, reason: "ended" };
    const at = (now == null ? Date.now() : now) + left;
    return {
      action: "schedule",
      id: NOTE_ID,
      at: at,
      title: TITLE,
      body: BODY,
      seconds: Math.ceil(left / 1000),
    };
  }

  function planForAction(action, rest, settings, now) {
    const act = String(action || "");
    if (act === "skip" || act === "stop" || act === "finish" || act === "discard" || act === "pause" || act === "reset-cancel") {
      return { action: "cancel", id: NOTE_ID, reason: act };
    }
    return planForRest(rest, settings, now);
  }

  let webTimer = 0;
  let asked = false;

  function swReg() {
    if (typeof navigator === "undefined" || !navigator.serviceWorker) return Promise.resolve(null);
    return navigator.serviceWorker.getRegistration("./").catch(() => null);
  }

  async function ensurePermission(settings) {
    if (!enabled(settings)) return false;
    const native = root.PPNative;
    if (!native) return false;
    const state = await native.notifyPermissionState();
    if (state === "granted") return true;
    if (state === "denied" || state === "unsupported") return false;
    if (asked && state !== "prompt" && state !== "default") return state === "granted";
    asked = true;
    return native.requestNotifyPermission();
  }

  async function cancelWeb() {
    if (webTimer) {
      clearTimeout(webTimer);
      webTimer = 0;
    }
    try {
      const reg = await swReg();
      if (reg && reg.active) reg.active.postMessage({ type: "pp-rest-cancel", id: NOTE_ID });
      if (reg && reg.getNotifications) {
        const list = await reg.getNotifications({ tag: "pp-rest" });
        (list || []).forEach((n) => n.close());
      }
    } catch (err) {}
  }

  async function showWeb(note) {
    const title = (note && note.title) || TITLE;
    const body = (note && note.body) || BODY;
    try {
      const reg = await swReg();
      if (reg && reg.showNotification && typeof Notification !== "undefined" && Notification.permission === "granted") {
        await reg.showNotification(title, { body: body, tag: "pp-rest", renotify: true, data: { rest: true } });
        return true;
      }
    } catch (err) {}
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification(title, { body: body, tag: "pp-rest" });
        return true;
      }
    } catch (err) {}
    return false;
  }

  async function scheduleWeb(plan) {
    await cancelWeb();
    const wait = Math.max(0, plan.at - Date.now());
    try {
      const reg = await swReg();
      if (reg && reg.active) {
        reg.active.postMessage({ type: "pp-rest-schedule", id: plan.id, at: plan.at, title: plan.title, body: plan.body });
      }
    } catch (err) {}
    webTimer = setTimeout(() => {
      webTimer = 0;
      const hidden = typeof document !== "undefined" && document.hidden;
      if (hidden) showWeb(plan);
    }, wait);
  }

  async function apply(plan, settings) {
    const native = root.PPNative;
    if (!plan || plan.action === "none") return plan;
    if (plan.action === "cancel") {
      if (native) await native.cancelNotification(plan.id || NOTE_ID);
      await cancelWeb();
      return plan;
    }
    if (plan.action === "schedule") {
      const ok = await ensurePermission(settings);
      if (!ok) return Object.assign({}, plan, { skipped: "permission" });
      if (native && native.localNotifications && native.localNotifications()) {
        await native.cancelNotification(plan.id);
        await native.scheduleNotification(plan);
        return plan;
      }
      if (native) await native.scheduleNotification(plan);
      await scheduleWeb(plan);
      return plan;
    }
    return plan;
  }

  async function syncFromRest(rest, settings, action) {
    const plan = action ? planForAction(action, rest, settings) : planForRest(rest, settings);
    return apply(plan, settings);
  }

  const api = {
    NOTE_ID: NOTE_ID,
    enabled: enabled,
    remainingMs: remainingMs,
    planForRest: planForRest,
    planForAction: planForAction,
    ensurePermission: ensurePermission,
    apply: apply,
    syncFromRest: syncFromRest,
    showWeb: showWeb,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPRestNotify = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
