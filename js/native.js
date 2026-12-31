/* Prep & Progress — native adapter.
   Web/PWA uses browser APIs. When the Capacitor wrapper injects
   window.Capacitor.Plugins, the same calls go through those plugins.
   Keep all native detection in this file. */
(function (root) {
  function cap() {
    return root.Capacitor || null;
  }

  function isNative() {
    const c = cap();
    if (!c) return false;
    if (typeof c.isNativePlatform === "function") {
      try {
        return !!c.isNativePlatform();
      } catch (err) {}
    }
    return !!(c.Plugins && (c.Plugins.LocalNotifications || c.Plugins.SpeechRecognition || c.Plugins.Health || c.Plugins.NativePurchases));
  }

  function plugin(name) {
    const c = cap();
    return (c && c.Plugins && c.Plugins[name]) || null;
  }

  function localNotifications() {
    return plugin("LocalNotifications");
  }

  function speechPlugin() {
    return plugin("SpeechRecognition");
  }

  function healthPlugin() {
    return plugin("Health") || plugin("CapacitorHealth");
  }

  function healthAvailable() {
    return !!healthPlugin();
  }

  /* @capgo/capacitor-health 7.2.15 only accepts these identifiers.
     Sleep, restingHeartRate, and workouts make the plugin reject the whole request. */
  const HEALTH_TYPES = ["steps", "distance", "calories", "heartRate", "weight"];

  function nativePlatform() {
    const c = cap();
    if (c && typeof c.getPlatform === "function") {
      try {
        return String(c.getPlatform() || "");
      } catch (err) {}
    }
    return "";
  }

  function supportedHealthTypes(list) {
    const allow = { steps: 1, distance: 1, calories: 1, heartRate: 1, weight: 1 };
    if (isNative() && nativePlatform() === "android") {
      allow.steps = 0;
      allow.heartRate = 0;
    }
    const out = [];
    (list || []).forEach((t) => {
      if (allow[t] && out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }

  function webSpeechCtor() {
    return root.SpeechRecognition || root.webkitSpeechRecognition || null;
  }

  function speechAvailable() {
    if (speechPlugin()) return true;
    return !!webSpeechCtor();
  }

  async function requestNotifyPermission() {
    const ln = localNotifications();
    if (ln && ln.requestPermissions) {
      const res = await ln.requestPermissions();
      const display = (res && (res.display || res.receive)) || "";
      return display === "granted";
    }
    if (typeof Notification === "undefined") return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    try {
      const next = await Notification.requestPermission();
      return next === "granted";
    } catch (err) {
      return false;
    }
  }

  async function notifyPermissionState() {
    const ln = localNotifications();
    if (ln && ln.checkPermissions) {
      try {
        const res = await ln.checkPermissions();
        return (res && (res.display || res.receive)) || "prompt";
      } catch (err) {
        return "prompt";
      }
    }
    if (typeof Notification === "undefined") return "unsupported";
    return Notification.permission || "default";
  }

  async function scheduleNotification(note) {
    const n = note || {};
    const ln = localNotifications();
    if (ln && ln.schedule) {
      await ln.schedule({
        notifications: [
          {
            id: Number(n.id) || 71001,
            title: n.title || "Prep & Progress",
            body: n.body || "",
            schedule: n.at ? { at: new Date(n.at), allowWhileIdle: true } : undefined,
            extra: n.extra || {},
          },
        ],
      });
      return { via: "native" };
    }
    return { via: "web", pending: n };
  }

  async function cancelNotification(id) {
    const ln = localNotifications();
    const nid = Number(id) || 71001;
    if (ln && ln.cancel) {
      try {
        await ln.cancel({ notifications: [{ id: nid }] });
      } catch (err) {}
      return { via: "native" };
    }
    return { via: "web" };
  }

  async function requestSpeechPermission() {
    const sp = speechPlugin();
    if (sp && sp.requestPermissions) {
      const res = await sp.requestPermissions();
      const speech = (res && (res.speechRecognition || res.permission)) || "";
      return speech === "granted" || speech === true;
    }
    return speechAvailable();
  }

  function startSpeech(opts) {
    const o = opts || {};
    const sp = speechPlugin();
    if (sp && sp.start) {
      return Promise.resolve()
        .then(() => (sp.requestPermissions ? sp.requestPermissions() : null))
        .then(() =>
          sp.start({
            language: o.lang || "en-US",
            maxResults: 3,
            prompt: o.prompt || "Say a food, a lift, a weigh-in, or a rest timer.",
            partialResults: false,
            popup: false,
          })
        )
        .then((res) => {
          const matches = (res && (res.matches || res.value)) || [];
          const text = Array.isArray(matches) ? matches[0] : String(matches || "");
          return { text: String(text || "").trim(), via: "native" };
        });
    }
    const Ctor = webSpeechCtor();
    if (!Ctor) return Promise.reject(new Error("Speech recognition is not available in this browser."));
    return new Promise((resolve, reject) => {
      const rec = new Ctor();
      rec.lang = o.lang || "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      rec.continuous = false;
      let done = false;
      rec.onresult = (ev) => {
        if (done) return;
        done = true;
        const first = ev.results && ev.results[0] && ev.results[0][0];
        resolve({ text: String((first && first.transcript) || "").trim(), via: "web" });
      };
      rec.onerror = (ev) => {
        if (done) return;
        done = true;
        reject(new Error((ev && ev.error) || "Could not hear that. Try again."));
      };
      rec.onend = () => {
        if (done) return;
        done = true;
        resolve({ text: "", via: "web" });
      };
      try {
        rec.start();
      } catch (err) {
        reject(err);
      }
      if (o.timeoutMs) {
        setTimeout(() => {
          try {
            rec.stop();
          } catch (err) {}
        }, o.timeoutMs);
      }
    });
  }

  async function stopSpeech() {
    const sp = speechPlugin();
    if (sp && sp.stop) {
      try {
        await sp.stop();
      } catch (err) {}
    }
  }

  async function requestHealth(readTypes, writeTypes) {
    const hp = healthPlugin();
    if (!hp || !hp.requestAuthorization) return { ok: false, reason: "unavailable" };
    if (hp.isAvailable) {
      try {
        const avail = await hp.isAvailable();
        if (avail && avail.available === false) return { ok: false, reason: "health-connect-missing" };
      } catch (err) {}
    }
    const read = supportedHealthTypes(readTypes && readTypes.length ? readTypes : ["weight", "steps", "heartRate"]);
    const write = supportedHealthTypes(writeTypes || []);
    if (!read.length && !write.length) return { ok: false, reason: "no-supported-types" };
    await hp.requestAuthorization({ read: read, write: write });
    return { ok: true, read: read, write: write };
  }

  async function readHealthSamples(dataType, startDate, endDate) {
    const hp = healthPlugin();
    if (!hp || !hp.readSamples) return [];
    if (supportedHealthTypes([dataType]).length === 0) return [];
    const res = await hp.readSamples({ dataType: dataType, startDate: startDate, endDate: endDate, limit: 200 });
    return (res && res.samples) || [];
  }

  async function readHealthWorkouts(startDate, endDate) {
    const hp = healthPlugin();
    if (!hp || !hp.queryWorkouts) return [];
    const res = await hp.queryWorkouts({ startDate: startDate, endDate: endDate });
    return (res && (res.workouts || res.samples)) || [];
  }

  async function writeHealthSample(sample) {
    const hp = healthPlugin();
    if (!hp || !hp.saveSample) return { ok: false };
    await hp.saveSample(sample);
    return { ok: true };
  }

  async function writeHealthWorkout(workout) {
    const hp = healthPlugin();
    if (hp && hp.saveWorkout) {
      await hp.saveWorkout(workout);
      return { ok: true, via: "workout" };
    }
    return { ok: false, reason: "workout-write-unavailable" };
  }

  const api = {
    isNative: isNative,
    plugin: plugin,
    localNotifications: localNotifications,
    speechPlugin: speechPlugin,
    speechAvailable: speechAvailable,
    requestNotifyPermission: requestNotifyPermission,
    notifyPermissionState: notifyPermissionState,
    scheduleNotification: scheduleNotification,
    cancelNotification: cancelNotification,
    requestSpeechPermission: requestSpeechPermission,
    startSpeech: startSpeech,
    stopSpeech: stopSpeech,
    healthPlugin: healthPlugin,
    healthAvailable: healthAvailable,
    healthTypes: HEALTH_TYPES.slice(),
    supportedHealthTypes: supportedHealthTypes,
    requestHealth: requestHealth,
    readHealthSamples: readHealthSamples,
    readHealthWorkouts: readHealthWorkouts,
    writeHealthSample: writeHealthSample,
    writeHealthWorkout: writeHealthWorkout,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPNative = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
