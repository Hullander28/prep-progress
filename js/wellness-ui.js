/* Prep & Progress — Health, meal plans, progress photos, partners, water/sleep/supplements. */
(function (root) {
  function attach(host) {
    function state() {
      return host.getState();
    }
    function gym() {
      const s = state();
      s.gym = root.PPGym.migrateGym(s.gym);
      return s.gym;
    }
    function esc(v) {
      return host.esc(v);
    }
    function save() {
      host.saveState();
    }

    function todayCards() {
      const iso = root.PPCalc.localISODate();
      const g = gym();
      const habits = root.PPHabits.migrateHabits(g.habits);
      const water = Number(habits.water[iso]) || 0;
      const goal = habits.waterGoalMl;
      let html = '<div class="card wellness-card"><div class="row"><h2 style="margin:0">Water, sleep, supplements</h2>';
      html += '<button class="btn-text" data-act="open-habits">Open</button></div>';
      html += '<p class="soft" style="margin:8px 0">Water ' + water + " / " + goal + " ml</p>";
      html += '<div class="btn-row"><button class="btn btn-primary" data-act="water-add" data-ml="250">+250 ml</button>';
      html += '<button class="btn btn-ghost" data-act="water-add" data-ml="500">+500 ml</button></div>';
      const sleep = habits.sleep[iso];
      html += '<p class="tiny muted" style="margin:8px 0 0">Sleep ' + (sleep ? Math.round(sleep.minutes / 60 * 10) / 10 + " h" : "not logged") + "</p>";
      html += "</div>";
      const ready = root.PPHealth.readiness({ health: g.health, habits: habits, gym: g, today: iso });
      if (ready.easeOff) html += '<div class="card"><h2>Readiness</h2><p class="soft">' + esc(ready.why) + "</p></div>";
      return html;
    }

    function renderHealth() {
      const g = gym();
      const health = root.PPHealth.migrateHealth(g.health);
      const avail = root.PPHealth.availability();
      let html = host.topbar("Health sync", "Weigh-ins, steps, sleep, heart rate, and workouts.");
      html += '<div class="card"><p class="soft">' + esc(avail.message || "Phone health data can fill the Weight tab and the coach’s readiness.") + "</p>";
      if (!avail.ok) html += '<p class="hint">Manual weigh-ins, sleep, and workouts stay available on this device.</p>';
      else html += '<button class="btn btn-primary btn-block" data-act="health-sync">Sync now</button>';
      html += "</div><div class=\"card\"><h2>Data types</h2>";
      root.PPHealth.TYPES.forEach((t) => {
        html += '<label class="habit"><input type="checkbox" data-act="health-toggle" data-k="' + t.id + '"' + (health.settings[t.id] ? " checked" : "") + "> " + esc(t.label) + "</label>";
      });
      html += '<label class="habit"><input type="checkbox" data-act="health-toggle" data-k="writeWorkouts"' + (health.settings.writeWorkouts ? " checked" : "") + "> Write completed workouts back</label>";
      html += "</div>";
      if (health.lastSyncAt) html += '<p class="tiny muted">Last sync ' + esc(health.lastSyncAt) + "</p>";
      return html;
    }

    function mealPool() {
      const s = state();
      const recipes = (host.builtinRecipes() || []).concat(s.recipes || []);
      return {
        recipes: recipes,
        preps: s.recipes || [],
        favorites: s.favorites || [],
        recents: host.recentFoods("", 20),
        prefs: (s.mealPlan && s.mealPlan.prefs) || root.PPMealPlan.defaultPrefs(),
      };
    }

    function renderMeals() {
      const s = state();
      const plan = s.mealPlan;
      let html = host.topbar("Meal plan", "A few days of meals that fit your targets.");
      html += '<div class="card"><label class="field">Days<select id="meal-days">';
      for (let n = 1; n <= 7; n++) html += '<option value="' + n + '"' + ((plan && plan.prefs && plan.prefs.days) === n ? " selected" : "") + ">" + n + "</option>";
      html += '</select></label>';
      html += '<label class="field">Exclude foods<input id="meal-exclude" type="text" placeholder="dairy, peanuts" value="' + esc(((plan && plan.prefs && plan.prefs.exclude) || []).join(", ")) + '"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="meal-generate">Generate plan</button></div>';
      if (!plan || !plan.days) return html;
      html += '<p class="soft">' + esc(plan.why || "") + "</p>";
      plan.days.forEach((day, di) => {
        const tot = root.PPMealPlan.dayTotals(day);
        html += '<div class="card"><div class="row"><h2 style="margin:0">' + esc(day.date || "Day " + (di + 1)) + "</h2><span class=\"tiny muted\">" + tot.kcal + " kcal · " + tot.protein + " g protein</span></div>";
        if (day.training) html += '<p class="tiny muted">Includes the training-day bump.</p>';
        root.PPMealPlan.MEALS.forEach((meal) => {
          const item = day.meals[meal];
          html += '<div class="gym-plan-day"><div><div class="name">' + esc(meal) + ": " + esc(item ? item.name : "—") + '</div><div class="meta">' + (item ? item.kcal + " kcal" : "") + "</div></div>";
          html += '<button class="btn btn-ghost" data-act="meal-swap" data-day="' + di + '" data-meal="' + meal + '">Swap</button></div>';
        });
        html += '<button class="btn btn-outline btn-block" data-act="meal-log-day" data-day="' + di + '">Log this day</button></div>';
      });
      html += '<button class="btn btn-primary btn-block" data-act="meal-shop">Send to shopping list</button>';
      if (s.mealShop && s.mealShop.length) {
        html += '<div class="card"><h2>Shopping list</h2><pre class="soft" style="white-space:pre-wrap">' + esc(root.PPMealPlan.shoppingText(s.mealShop)) + "</pre></div>";
      }
      return html;
    }

    function renderPhotos() {
      const s = state();
      const meta = root.PPProgress.migrateMeta(s.progressMeta);
      let html = host.topbar("Progress photos", "Private, dated, and stored on this device.");
      html += '<div class="card"><p class="soft">Photos stay on this phone in private storage. They are left out of cloud sync and JSON backup unless you opt in. Do not share them unless you mean to.</p>';
      html += '<label class="field">Pose<select id="photo-pose"><option value="front">Front</option><option value="side">Side</option><option value="back">Back</option></select></label>';
      html += '<label class="field">Weight tag<input id="photo-weight" type="number" inputmode="decimal" placeholder="optional"></label>';
      html += '<label class="btn btn-primary btn-block">Add photo<input id="photo-file" type="file" accept="image/*" hidden></label></div>';
      html += '<div class="card"><h2>Timeline</h2>';
      if (!meta.length) html += '<p class="soft">No progress photos yet.</p>';
      meta.slice().reverse().forEach((p) => {
        html += '<div class="gym-plan-day"><div><div class="name">' + esc(p.date) + " · " + esc(p.pose) + '</div><div class="meta">' + (p.weight ? p.weight : "no weight tag") + "</div></div>";
        html += '<button class="btn btn-ghost" data-act="photo-view" data-id="' + esc(p.id) + '">View</button></div>';
      });
      html += "</div>";
      if (meta.length >= 2) {
        html += '<div class="card"><h2>Compare</h2><label class="field">Slider<input id="photo-slider" type="range" min="0" max="100" value="50"></label>';
        html += '<div class="photo-compare" id="photo-compare"></div>';
        html += '<button class="btn btn-ghost btn-block" data-act="photo-compare">Show side by side</button></div>';
      }
      html += '<div class="card"><label class="habit"><input type="checkbox" data-act="photo-cloud"' + (s.settings && s.settings.syncProgressPhotos ? " checked" : "") + "> Upload photos to my private cloud bucket</label>";
      html += '<label class="habit"><input type="checkbox" data-act="photo-backup"' + (s.settings && s.settings.includePhotosInBackup ? " checked" : "") + "> Include photos in JSON backup</label></div>";
      return html;
    }

    function renderPartners() {
      const cloud = root.PPCloud;
      let html = host.topbar("Training partners", "Share streaks and sessions with someone you trust.");
      if (!cloud || !cloud.isEnabled || !cloud.isEnabled() || !cloud.isSignedIn()) {
        html += '<div class="card"><p class="soft">Sign in to invite a partner. Food, weight, and photos stay private unless you turn those shares on.</p>';
        html += '<button class="btn btn-primary btn-block" data-act="goto-profile">Sign in</button></div>';
        return html;
      }
      const p = root.PPPartners.migratePartners(state().partners);
      html += '<div class="card"><h2>Invite</h2><button class="btn btn-primary btn-block" data-act="partner-invite">Create invite code</button>';
      if (p.inviteCode) html += '<p class="soft">Code: <strong>' + esc(p.inviteCode) + "</strong></p>";
      html += '<label class="field">Accept code<input id="partner-code" type="text" maxlength="8"></label>';
      html += '<button class="btn btn-ghost btn-block" data-act="partner-accept">Accept invite</button></div>';
      html += '<div class="card"><h2>What they can see</h2>';
      root.PPPartners.SHARE_KEYS.forEach((k) => {
        html += '<label class="habit"><input type="checkbox" data-act="partner-share" data-k="' + k.id + '"' + (p.share[k.id] ? " checked" : "") + "> " + esc(k.label) + "</label>";
      });
      html += '<p class="tiny muted">Food logs, weight, and photos stay off unless you enable them.</p></div>';
      html += '<div class="card"><h2>Weekly challenge</h2><div class="chip-wrap">';
      ["sessions", "volume", "steps"].forEach((k) => {
        html += '<button class="chip" data-act="partner-challenge" data-k="' + k + '">' + k + "</button>";
      });
      html += "</div>";
      if (p.challenge) html += '<p class="soft">Challenge: ' + esc(p.challenge.kind) + "</p>";
      html += '<button class="btn btn-outline btn-block" data-act="partner-schedule">Schedule BJJ together</button>';
      if (p.session) html += '<p class="soft">Partner session on ' + esc(p.session.date) + ". Each of you keeps your own weights.</p>";
      html += "</div>";
      return html;
    }

    function renderHabits() {
      const g = gym();
      const h = root.PPHabits.migrateHabits(g.habits);
      const iso = root.PPCalc.localISODate();
      let html = host.topbar("Daily habits", "Water, sleep, and supplements.");
      html += '<div class="card"><h2>Water</h2><p class="soft">' + (h.water[iso] || 0) + " / " + h.waterGoalMl + " ml</p>";
      html += '<button class="btn btn-primary" data-act="water-add" data-ml="250">+250 ml</button> ';
      html += '<label class="field">Goal ml<input id="water-goal" type="number" value="' + h.waterGoalMl + '"></label>';
      html += '<button class="btn btn-ghost btn-block" data-act="water-goal">Save goal</button></div>';
      html += '<div class="card"><h2>Sleep</h2><label class="field">Hours<input id="sleep-hours" type="number" inputmode="decimal" value="' + (h.sleep[iso] ? (h.sleep[iso].minutes / 60) : "") + '"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="sleep-save">Save sleep</button></div>';
      html += '<div class="card"><h2>Supplements</h2>';
      h.supplements.forEach((s) => {
        const on = h.checks[iso] && h.checks[iso][s.id];
        html += '<label class="habit"><input type="checkbox" data-act="supp-toggle" data-id="' + esc(s.id) + '"' + (on ? " checked" : "") + "> " + esc(s.name) + "</label>";
      });
      html += '<label class="field">Custom<input id="supp-custom" type="text" placeholder="Vitamin D"></label>';
      html += '<button class="btn btn-ghost btn-block" data-act="supp-add">Add supplement</button></div>';
      html += '<div class="card"><h2>Reminders</h2>';
      html += '<label class="habit"><input type="checkbox" data-act="remind-toggle"' + (h.reminders.enabled ? " checked" : "") + "> Gentle reminders</label>";
      html += '<label class="field">Water<input id="rem-water" type="time" value="' + esc(h.reminders.water) + '"></label>';
      html += '<label class="field">Sleep<input id="rem-sleep" type="time" value="' + esc(h.reminders.sleep) + '"></label>';
      html += '<label class="field">Supplements<input id="rem-supp" type="time" value="' + esc(h.reminders.supplements) + '"></label>';
      html += '<label class="field">Quiet from<input id="rem-quiet-start" type="time" value="' + esc(h.reminders.quietStart) + '"></label>';
      html += '<label class="field">Quiet until<input id="rem-quiet-end" type="time" value="' + esc(h.reminders.quietEnd) + '"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="remind-save">Save reminder times</button></div>';
      return html;
    }

    function linksCard() {
      return (
        '<div class="card"><h2>More tools</h2><div class="gym-tool-grid">' +
        '<button class="btn btn-outline" data-act="open-health">Health sync</button>' +
        '<button class="btn btn-outline" data-act="open-meals">Meal plan</button>' +
        '<button class="btn btn-outline" data-act="open-photos">Progress photos</button>' +
        '<button class="btn btn-outline" data-act="open-partners">Training partners</button>' +
        '<button class="btn btn-outline" data-act="open-habits">Water &amp; sleep</button>' +
        "</div></div>"
      );
    }

    async function syncHealth() {
      const g = gym();
      const health = root.PPHealth.migrateHealth(g.health);
      const native = root.PPNative;
      const avail = root.PPHealth.availability();
      if (!avail.ok) {
        host.toast(avail.message);
        return;
      }
      const read = [];
      if (health.settings.weight) read.push("weight");
      if (health.settings.steps) read.push("steps");
      if (health.settings.sleep) read.push("sleep");
      if (health.settings.heart) read.push("restingHeartRate");
      if (health.settings.workouts) read.push("workouts");
      await native.requestHealth(read, health.settings.writeWorkouts ? ["weight"] : []);
      const end = new Date().toISOString();
      const start = new Date(Date.now() - 14 * 86400000).toISOString();
      if (health.settings.weight) {
        const samples = await native.readHealthSamples("weight", start, end);
        const merged = root.PPHealth.mergeWeights(state().weights, samples.map((s) => ({ date: String(s.startDate || s.date || "").slice(0, 10), kg: s.value })), state().profile && state().profile.units);
        state().weights = merged.weights;
      }
      const iso = root.PPCalc.localISODate();
      if (health.settings.steps) {
        const samples = await native.readHealthSamples("steps", start, end);
        const steps = samples.reduce((n, s) => n + (Number(s.value) || 0), 0);
        g.health = root.PPHealth.applyDay(health, iso, { steps: steps });
      }
      if (health.settings.sleep) {
        const samples = await native.readHealthSamples("sleep", start, end);
        samples.forEach((s) => {
          const day = String(s.endDate || s.startDate || "").slice(0, 10);
          g.habits = root.PPHabits.logSleep(g.habits, day, s.value, "health");
          g.health = root.PPHealth.applyDay(g.health, day, { sleepMin: Number(s.value) || 0 });
        });
      }
      g.health.lastSyncAt = new Date().toISOString();
      save();
      host.toast("Health data updated.");
      host.render();
    }

    function handle(act, el) {
      const g = gym();
      if (act === "open-health") return go("health");
      if (act === "open-meals") return go("meals");
      if (act === "open-photos") return go("photos");
      if (act === "open-partners") return go("partners");
      if (act === "open-habits") return go("habits");
      if (act === "health-sync") {
        syncHealth().catch((err) => host.toast(err.message || "Could not sync health data."));
        return true;
      }
      if (act === "health-toggle") {
        g.health = root.PPHealth.migrateHealth(g.health);
        const k = el.getAttribute("data-k");
        g.health.settings[k] = !!el.checked;
        save();
        return true;
      }
      if (act === "water-add") {
        g.habits = root.PPHabits.addWater(g.habits, root.PPCalc.localISODate(), el.getAttribute("data-ml"));
        save();
        host.render();
        return true;
      }
      if (act === "water-goal") {
        const n = Number((document.getElementById("water-goal") || {}).value);
        g.habits = root.PPHabits.migrateHabits(g.habits);
        if (n > 0) g.habits.waterGoalMl = n;
        save();
        host.render();
        return true;
      }
      if (act === "sleep-save") {
        const hrs = Number((document.getElementById("sleep-hours") || {}).value);
        g.habits = root.PPHabits.logSleep(g.habits, root.PPCalc.localISODate(), Math.round(hrs * 60), "manual");
        save();
        host.toast("Sleep saved.");
        host.render();
        return true;
      }
      if (act === "supp-toggle") {
        g.habits = root.PPHabits.toggleSupp(g.habits, root.PPCalc.localISODate(), el.getAttribute("data-id"));
        save();
        return true;
      }
      if (act === "supp-add") {
        g.habits = root.PPHabits.addSupplement(g.habits, (document.getElementById("supp-custom") || {}).value);
        save();
        host.render();
        return true;
      }
      if (act === "remind-toggle") {
        g.habits = root.PPHabits.migrateHabits(g.habits);
        g.habits.reminders.enabled = !!el.checked;
        save();
        return true;
      }
      if (act === "remind-save") {
        g.habits = root.PPHabits.migrateHabits(g.habits);
        g.habits.reminders.water = (document.getElementById("rem-water") || {}).value || g.habits.reminders.water;
        g.habits.reminders.sleep = (document.getElementById("rem-sleep") || {}).value || g.habits.reminders.sleep;
        g.habits.reminders.supplements = (document.getElementById("rem-supp") || {}).value || g.habits.reminders.supplements;
        g.habits.reminders.quietStart = (document.getElementById("rem-quiet-start") || {}).value || g.habits.reminders.quietStart;
        g.habits.reminders.quietEnd = (document.getElementById("rem-quiet-end") || {}).value || g.habits.reminders.quietEnd;
        save();
        host.toast("Reminder times saved.");
        host.render();
        scheduleReminders(g.habits);
        return true;
      }
      if (act === "meal-generate") {
        const days = Number((document.getElementById("meal-days") || {}).value) || 3;
        const exclude = String((document.getElementById("meal-exclude") || {}).value || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);
        const start = root.PPCalc.localISODate();
        const dates = [];
        for (let i = 0; i < days; i++) dates.push(root.PPCalc.addDaysISO(start, i));
        const pool = mealPool();
        pool.prefs = { days: days, exclude: exclude, prefer: [] };
        pool.days = days;
        pool.start = start;
        pool.dates = dates;
        pool.targetsFor = (iso) => host.dayTargets(iso);
        state().mealPlan = root.PPMealPlan.generatePlan(pool);
        save();
        host.render();
        return true;
      }
      if (act === "meal-swap") {
        state().mealPlan = root.PPMealPlan.swapMeal(state().mealPlan, Number(el.getAttribute("data-day")), el.getAttribute("data-meal"), mealPool());
        save();
        host.render();
        return true;
      }
      if (act === "meal-log-day") {
        const day = state().mealPlan && state().mealPlan.days[Number(el.getAttribute("data-day"))];
        if (!day) return true;
        root.PPMealPlan.MEALS.forEach((meal) => {
          const item = day.meals[meal];
          if (!item) return;
          host.addEntry(day.date || root.PPCalc.localISODate(), meal === "snack" ? "snack" : meal, {
            id: "e" + Date.now().toString(36) + meal,
            name: item.name,
            kcal: item.kcal,
            protein: item.protein,
            carbs: item.carbs,
            fat: item.fat,
            grams: 0,
            portionName: "1 planned meal",
          });
        });
        host.toast("Logged the planned meals.");
        host.render();
        return true;
      }
      if (act === "meal-shop") {
        state().mealShop = root.PPMealPlan.shoppingFromPlan(state().mealPlan);
        save();
        host.toast("Shopping list ready from the meal plan.");
        host.render();
        return true;
      }
      if (act === "photo-cloud") {
        state().settings.syncProgressPhotos = !!el.checked;
        save();
        return true;
      }
      if (act === "photo-backup") {
        state().settings.includePhotosInBackup = !!el.checked;
        save();
        return true;
      }
      if (act === "partner-invite") {
        root.PPPartners.createInvite()
          .then((code) => {
            state().partners = root.PPPartners.migratePartners(state().partners);
            state().partners.inviteCode = code;
            save();
            host.render();
          })
          .catch((err) => host.toast(err.message));
        return true;
      }
      if (act === "partner-accept") {
        const code = (document.getElementById("partner-code") || {}).value;
        root.PPPartners.acceptInvite(code)
          .then((link) => {
            state().partners = root.PPPartners.migratePartners(state().partners);
            state().partners.link = link;
            save();
            host.toast("Partner linked.");
            host.render();
          })
          .catch((err) => host.toast(err.message));
        return true;
      }
      if (act === "partner-share") {
        state().partners = root.PPPartners.migratePartners(state().partners);
        state().partners.share[el.getAttribute("data-k")] = !!el.checked;
        save();
        if (root.PPPartners.publishSnapshot) root.PPPartners.publishSnapshot(state(), state().partners.share).catch(() => {});
        return true;
      }
      if (act === "partner-challenge") {
        state().partners = root.PPPartners.migratePartners(state().partners);
        state().partners.challenge = { kind: el.getAttribute("data-k"), week: root.PPCalc.localISODate() };
        save();
        host.render();
        return true;
      }
      if (act === "partner-schedule") {
        state().partners = root.PPPartners.migratePartners(state().partners);
        state().partners.session = { date: root.PPCalc.localISODate(), kind: "bjj" };
        save();
        host.toast("Partner session saved. Each of you keeps your own weights.");
        host.render();
        return true;
      }
      return false;
    }

    function go(view) {
      host.setTab(view);
      host.render();
      return true;
    }

    function scheduleReminders(habits) {
      const native = root.PPNative;
      if (!native || !habits.reminders.enabled) return;
      native.requestNotifyPermission().then((ok) => {
        if (!ok) return;
        const now = new Date();
        [
          [72001, habits.reminders.water, "Water"],
          [72002, habits.reminders.sleep, "Sleep"],
          [72003, habits.reminders.supplements, "Supplements"],
        ].forEach((row) => {
          if (root.PPHabits.inQuietHours(row[1], habits.reminders)) return;
          const parts = String(row[1] || "08:00").split(":");
          const at = new Date(now);
          at.setHours(Number(parts[0]) || 8, Number(parts[1]) || 0, 0, 0);
          if (at.getTime() < now.getTime()) at.setDate(at.getDate() + 1);
          native.scheduleNotification({ id: row[0], title: row[2], body: "Prep & Progress reminder", at: at.getTime() });
        });
      });
    }

    function bind() {
      const file = document.getElementById("photo-file");
      if (file) {
        file.addEventListener("change", async () => {
          const f = file.files && file.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = async () => {
            const dataUrl = await root.PPProgress.downscaleDataUrl(String(reader.result || ""));
            const id = "ph" + Date.now().toString(36);
            const pose = (document.getElementById("photo-pose") || {}).value || "front";
            const weight = (document.getElementById("photo-weight") || {}).value || "";
            await root.PPProgress.putPhoto({ id: id, dataUrl: dataUrl, date: root.PPCalc.localISODate(), pose: pose, weight: weight });
            state().progressMeta = root.PPProgress.migrateMeta(state().progressMeta).concat([{ id: id, date: root.PPCalc.localISODate(), pose: pose, weight: weight }]);
            save();
            if (state().settings && state().settings.syncProgressPhotos) {
              root.PPProgress.uploadPhoto({ id: id, dataUrl: dataUrl }, { enabled: true }).catch(() => {});
            }
            host.toast("Progress photo saved on this device.");
            host.render();
          };
          reader.readAsDataURL(f);
        });
      }
    }

    return {
      todayCards: todayCards,
      linksCard: linksCard,
      renderHealth: renderHealth,
      renderMeals: renderMeals,
      renderPhotos: renderPhotos,
      renderPartners: renderPartners,
      renderHabits: renderHabits,
      handle: handle,
      bind: bind,
    };
  }

  root.PPWellnessUI = { attach: attach };
})(typeof globalThis !== "undefined" ? globalThis : this);
