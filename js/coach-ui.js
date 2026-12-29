/* Prep & Progress — Coach screens. Uses PPCoach for logic and the Gym host for state. */
(function (root) {
  function attach(host) {
    const Coach = root.PPCoach;
    const G = root.PPGym;
    const C = root.PPCalc;

    function gym() {
      const s = host.getState();
      s.gym = G.migrateGym(s.gym);
      s.gym.coach = Coach.migrateCoach(s.gym.coach);
      return s.gym;
    }
    function save() {
      host.saveState();
    }
    function esc(s) {
      return host.esc(s);
    }
    function profile() {
      return host.getState().profile;
    }
    function units() {
      const p = profile();
      return p && p.units === "metric" ? "metric" : "us";
    }
    function wUnit() {
      return units() === "metric" ? "kg" : "lb";
    }
    function top(title, sub) {
      return host.topbar(title, sub);
    }
    function draft() {
      const g = gym();
      if (!g.coach.draft) g.coach.draft = Object.assign({ step: 0 }, Coach.prefillSettings(host.getState()));
      return g.coach.draft;
    }

    const STEPS = ["goals", "experience", "days", "mats", "length", "equipment", "injuries", "event"];

    function chip(act, attrs, on, label) {
      return '<button type="button" class="chip' + (on ? " on" : "") + '" data-act="' + act + '" ' + attrs + ">" + label + "</button>";
    }

    function renderSetup() {
      const d = draft();
      const step = Math.max(0, Math.min(STEPS.length - 1, Number(d.step) || 0));
      const key = STEPS[step];
      let html = top("Coach setup", "A few questions, then a routine you can accept or tweak.");
      html += '<p class="tiny muted">Step ' + (step + 1) + " of " + STEPS.length + "</p>";
      html += '<div class="card coach-setup">';
      if (key === "goals") {
        html += "<h2>Main goal</h2><div class=\"chip-wrap\">";
        Coach.GOALS.forEach((g) => {
          html += chip("coach-draft", 'data-k="primaryGoal" data-v="' + g.id + '"', d.primaryGoal === g.id, esc(g.label));
        });
        html += "</div><h2>Secondary goal</h2><p class=\"hint\" style=\"margin-top:0\">Optional.</p><div class=\"chip-wrap\">";
        html += chip("coach-draft", 'data-k="secondaryGoal" data-v=""', !d.secondaryGoal, "None");
        Coach.GOALS.forEach((g) => {
          if (g.id === d.primaryGoal) return;
          html += chip("coach-draft", 'data-k="secondaryGoal" data-v="' + g.id + '"', d.secondaryGoal === g.id, esc(g.label));
        });
        html += "</div>";
      } else if (key === "experience") {
        html += "<h2>Experience</h2>";
        Coach.EXPERIENCE.forEach((e) => {
          html += '<button type="button" class="coach-choice' + (d.experience === e.id ? " on" : "") + '" data-act="coach-draft" data-k="experience" data-v="' + e.id + '"><strong>' + esc(e.label) + "</strong><span>" + esc(e.hint) + "</span></button>";
        });
      } else if (key === "days") {
        html += "<h2>Days per week</h2><div class=\"chip-wrap\">";
        [2, 3, 4, 5, 6].forEach((n) => {
          html += chip("coach-days", 'data-v="' + n + '"', Number(d.daysPerWeek) === n, String(n));
        });
        html += "</div><h2>Which days</h2><div class=\"chip-wrap\">";
        Coach.WEEKDAYS.forEach((lab, i) => {
          html += chip("coach-weekday", 'data-d="' + i + '"', (d.weekdays || []).indexOf(i) >= 0, lab);
        });
        html += '</div><p class="hint">Pick ' + d.daysPerWeek + " lifting days. Mat days can sit beside them.</p>";
      } else if (key === "mats") {
        html += "<h2>BJJ or mat days</h2><p class=\"hint\" style=\"margin-top:0\">Leave blank if you don’t roll.</p><div class=\"chip-wrap\">";
        Coach.WEEKDAYS.forEach((lab, i) => {
          html += chip("coach-mat", 'data-d="' + i + '"', (d.matDays || []).indexOf(i) >= 0, lab);
        });
        html += "</div>";
      } else if (key === "length") {
        html += "<h2>Session length</h2><div class=\"chip-wrap\">";
        Coach.SESSION_LENGTHS.forEach((s) => {
          html += chip("coach-draft", 'data-k="sessionMin" data-v="' + s.id + '"', Number(d.sessionMin) === s.id, esc(s.label));
        });
        html += "</div>";
      } else if (key === "equipment") {
        html += "<h2>Equipment</h2><div class=\"chip-wrap\">";
        G.EQUIPMENT.forEach((eq) => {
          html += chip("coach-draft", 'data-k="equipment" data-v="' + eq.id + '"', d.equipment === eq.id, esc(eq.label));
        });
        html += "</div>";
      } else if (key === "injuries") {
        html += "<h2>Injuries or areas to protect</h2><p class=\"hint\" style=\"margin-top:0\">We’ll swap in joint-friendlier moves.</p><div class=\"chip-wrap\">";
        html += chip("coach-injury", 'data-v=""', !(d.injuries || []).length, "None");
        Coach.INJURIES.forEach((inj) => {
          html += chip("coach-injury", 'data-v="' + inj.id + '"', (d.injuries || []).indexOf(inj.id) >= 0, esc(inj.label));
        });
        html += "</div>";
      } else {
        html += "<h2>Target date or event</h2><p class=\"hint\" style=\"margin-top:0\">Optional — competition, hunting season, or a weight-by date.</p>";
        html += '<label class="field">Event<input id="coach-event" type="text" value="' + esc(d.targetEvent || "") + '" placeholder="Tournament, season opener…"></label>';
        html += '<label class="field">Date<input id="coach-date" type="date" value="' + esc(d.targetDate || "") + '"></label>';
      }
      html += "</div>";
      html += '<div class="btn-row">';
      if (step > 0) html += '<button class="btn btn-ghost" data-act="coach-step" data-d="-1">Back</button>';
      if (step < STEPS.length - 1) html += '<button class="btn btn-primary" data-act="coach-step" data-d="1">Next</button>';
      else html += '<button class="btn btn-primary" data-act="coach-generate">Build my routine</button>';
      html += "</div>";
      return html;
    }

    function weekOverview(routine, weekNum) {
      const week = (routine.weeks || []).find((w) => w.week === (weekNum || routine.currentWeek)) || routine.weeks[0];
      if (!week) return "";
      let html = '<div class="coach-week">';
      for (let d = 0; d < 7; d++) {
        const lift = (week.days || []).find((x) => Number(x.weekday) === d);
        const mat = (routine.matDays || []).indexOf(d) >= 0;
        html += '<div class="coach-dow' + (lift ? " lift" : "") + (mat ? " mat" : "") + '"><div class="lbl">' + Coach.WEEKDAYS[d] + "</div>";
        html += '<div class="val">' + (lift ? esc(lift.name) : mat ? "Mat" : "Rest") + "</div></div>";
      }
      html += "</div>";
      return html;
    }

    function exerciseLine(ex) {
      const name = G.exerciseName(ex.exerciseId, gym());
      const load = ex.targetWeight ? " · " + ex.targetWeight + " " + wUnit() : "";
      return esc(name) + " · " + ex.sets + "×" + ex.repsMin + "–" + ex.repsMax + load;
    }

    function renderReview() {
      const g = gym();
      const routine = g.coach.pendingRoutine || g.coach.routine;
      if (!routine) return renderSetup();
      const pending = !!g.coach.pendingRoutine;
      let html = top(pending ? "Your new routine" : "Coach routine", "Week and block overview.");
      html += '<div class="card coach-hero"><div class="gym-hero-kicker">' + esc((routine.phases && routine.phases[0] && routine.phases[0].name) || "Block") + "</div>";
      html += "<h2>" + esc(routine.name) + "</h2>";
      html += '<p class="soft">' + esc(g.coach.geminiNote || routine.why) + "</p>";
      html += weekOverview(routine, routine.currentWeek || 1);
      html += "</div>";
      html += '<div class="card"><h2>This block</h2>';
      (routine.phases || []).forEach((p) => {
        html += '<p class="soft" style="margin:6px 0"><strong>' + esc(p.name) + "</strong> · " + p.weeks + " wk · " + esc(p.focus) + "</p>";
      });
      html += '<p class="tiny muted">Week ' + (routine.currentWeek || 1) + " of " + routine.blockWeeks + (routine.weeks && routine.weeks[(routine.currentWeek || 1) - 1] && routine.weeks[(routine.currentWeek || 1) - 1].deload ? " · deload" : "") + "</p></div>";
      const week = (routine.weeks || [])[(routine.currentWeek || 1) - 1] || routine.weeks[0];
      (week.days || []).forEach((day, di) => {
        html += '<div class="card"><div class="row"><h2 style="margin:0">' + esc(day.name) + '</h2><span class="tiny muted">' + Coach.WEEKDAY_FULL[day.weekday] + " · ~" + (day.durationMin || "") + " min</span></div>";
        html += '<label class="field">Day<select class="coach-move-day" data-day="' + di + '">';
        Coach.WEEKDAYS.forEach((lab, i) => {
          html += '<option value="' + i + '"' + (Number(day.weekday) === i ? " selected" : "") + ">" + lab + "</option>";
        });
        html += "</select></label>";
        (day.exercises || []).forEach((ex, ei) => {
          html += '<div class="gym-plan-day"><div><div class="name">' + exerciseLine(ex) + "</div></div>";
          html += '<button class="btn btn-ghost" data-act="coach-swap" data-day="' + di + '" data-ex="' + ei + '">Swap</button></div>';
        });
        html += "</div>";
      });
      html += '<button class="btn btn-primary btn-block" data-act="coach-accept">Accept routine</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="coach-generate">Regenerate</button>';
      html += '<button class="btn btn-outline btn-block" data-act="coach-edit-setup">Edit setup</button>';
      return html;
    }

    function renderCheckin() {
      const g = gym();
      const summary = g.coach.weeklySummary || Coach.weeklyCheckIn({ gym: g, profile: profile(), weights: host.getState().weights, today: C.localISODate() });
      let html = top("Weekly check-in", "What moved, and what changes next.");
      html += '<div class="card"><div class="stat-grid">';
      html += '<div class="stat"><div class="lbl">Sessions</div><div class="val">' + summary.sessions + (summary.planned ? " / " + summary.planned : "") + "</div></div>";
      html += '<div class="stat"><div class="lbl">Mat</div><div class="val">' + (summary.mats || 0) + "</div></div>";
      html += '<div class="stat"><div class="lbl">Consistency</div><div class="val">' + (summary.consistency || 0) + "%</div></div>";
      html += '<div class="stat"><div class="lbl">PRs</div><div class="val">' + ((summary.prs || []).length) + "</div></div>";
      html += "</div>";
      html += '<p class="soft">' + esc(summary.why || "") + "</p></div>";
      html += '<div class="card"><h2>Next week</h2>';
      (summary.changes || []).forEach((line) => {
        html += '<p class="soft" style="margin:6px 0">' + esc(line) + "</p>";
      });
      html += "</div>";
      if (g.coach.pendingNutrition || summary.nutrition) {
        html += nutritionCard(g.coach.pendingNutrition || summary.nutrition);
      }
      html += '<button class="btn btn-primary btn-block" data-act="coach-apply-week">Apply next week</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="gym-view" data-view="coach">Back to coach</button>';
      return html;
    }

    function nutritionCard(n) {
      if (!n) return "";
      let html = '<div class="card coach-nudge"><h2>Nutrition suggestion</h2>';
      html += '<p class="soft">' + esc(n.reason) + "</p>";
      html += "<p><strong>" + n.fromKcal + " → " + n.calorieTarget + " kcal</strong> · protein " + n.fromProtein + " → " + n.proteinG + " g</p>";
      html += '<p class="tiny muted">Safe floor ' + n.floor + " kcal. Nothing changes until you accept.</p>";
      html += '<button class="btn btn-primary btn-block" data-act="coach-accept-nudge">Accept suggestion</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="coach-dismiss-nudge">Keep current targets</button></div>';
      return html;
    }

    function todayBits(pick) {
      let html = "";
      if (!pick) return html;
      html += '<p class="soft" style="margin:8px 0">' + esc(pick.why) + "</p>";
      if (pick.day && pick.day.exercises) {
        html += '<p class="tiny muted">' + pick.day.exercises.length + " exercises";
        if (pick.day.durationMin) html += " · ~" + pick.day.durationMin + " min";
        html += "</p>";
      }
      return html;
    }

    function todayCard() {
      const g = gym();
      const iso = C.localISODate();
      if (!g.coach.setupComplete) {
        return (
          '<div class="card gym-today-card coach-today-card"><div class="row"><h2 style="margin:0">Coach</h2><span class="pill">New</span></div>' +
          '<p class="soft" style="margin:8px 0">Tell the coach your goal, days, and mat schedule. It will build the routine for you.</p>' +
          '<button class="btn btn-primary btn-block" data-act="coach-open-setup">Set up coach</button></div>'
        );
      }
      const pick = Coach.todayPick(g, iso);
      let html = '<div class="card gym-today-card coach-today-card">';
      html += '<div class="row"><h2 style="margin:0">Coach · today</h2><span class="pill' + (pick.kind === "rest" ? " muted-pill" : "") + '">' + esc(pick.title) + "</span></div>";
      html += todayBits(pick);
      if (g.activeWorkout) {
        html += '<button class="btn btn-primary btn-block" data-act="gym-resume">Resume workout</button>';
      } else if (pick.canStart) {
        html += '<button class="btn btn-primary btn-block" data-act="coach-start-today">Start today’s workout</button>';
        if (pick.quick) html += '<button class="btn btn-ghost btn-block" data-act="coach-start-quick">Quick 20-min</button>';
      } else if (pick.kind === "done") {
        html += '<button class="btn btn-ghost btn-block" data-act="goto-gym">Open Gym</button>';
      } else {
        html += '<button class="btn btn-ghost btn-block" data-act="coach-start-mobility">Optional mobility</button>';
      }
      if (g.coach.pendingNutrition) html += '<button class="btn-text" data-act="gym-view" data-view="coach-checkin">Review nutrition suggestion</button>';
      html += "</div>";
      return html;
    }

    function homeCard() {
      const g = gym();
      const iso = C.localISODate();
      let html = '<div class="card coach-home-card"><div class="row"><h2 style="margin:0">Coach</h2>';
      html += '<button class="btn-text" data-act="gym-view" data-view="' + (g.coach.setupComplete ? "coach" : "coach-setup") + '">' + (g.coach.setupComplete ? "Open" : "Set up") + "</button></div>";
      if (!g.coach.setupComplete) {
        html += '<p class="soft">A personal coach that builds your routine from your goals, mat days, and equipment.</p>';
        html += '<button class="btn btn-primary btn-block" data-act="coach-open-setup">Start coach setup</button>';
        html += "</div>";
        return html;
      }
      const pick = Coach.todayPick(g, iso);
      html += "<p class=\"soft\" style=\"margin-top:0\">Today: <strong>" + esc(pick.title) + "</strong></p>";
      html += todayBits(pick);
      if (g.activeWorkout) html += '<button class="btn btn-primary btn-block" data-act="gym-resume">Resume workout</button>';
      else if (pick.canStart) {
        html += '<button class="btn btn-primary btn-block" data-act="coach-start-today">Start today’s workout</button>';
        if (pick.quick) html += '<button class="btn btn-ghost btn-block" data-act="coach-start-quick">Quick 20-min</button>';
      }
      if (Coach.needsCheckIn(g, iso) || (g.coach.weeklySummary && g.coach.lastCheckInWeek !== Coach.weekStartISO(iso))) {
        html += '<button class="btn btn-outline btn-block" data-act="coach-open-checkin">Weekly check-in</button>';
      } else {
        html += '<button class="btn btn-outline btn-block" data-act="coach-open-checkin">Weekly check-in</button>';
      }
      html += "</div>";
      return html;
    }

    function renderHome() {
      const g = gym();
      if (!g.coach.setupComplete) return renderSetup();
      if (g.coach.pendingRoutine) return renderReview();
      const routine = g.coach.routine;
      let html = top("Coach", "Your routine, today’s pick, and weekly check-in.");
      html += homeCard();
      if (routine) {
        html += '<div class="card"><h2>This week</h2>' + weekOverview(routine, routine.currentWeek) + '<p class="soft">' + esc(g.coach.geminiNote || routine.why) + "</p>";
        html += '<button class="btn btn-ghost btn-block" data-act="gym-view" data-view="coach-review">Review or tweak routine</button></div>';
      }
      if (g.coach.pendingNutrition) html += nutritionCard(g.coach.pendingNutrition);
      html += '<button class="btn btn-outline btn-block" data-act="coach-open-checkin">Weekly check-in</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="coach-edit-setup">Edit coach setup</button>';
      return html;
    }

    function render(view) {
      if (view === "coach-setup") return renderSetup();
      if (view === "coach-review") return renderReview();
      if (view === "coach-checkin") return renderCheckin();
      return renderHome();
    }

    function readEventFields() {
      const d = draft();
      const ev = document.getElementById("coach-event");
      const dt = document.getElementById("coach-date");
      if (ev) d.targetEvent = ev.value.trim();
      if (dt) d.targetDate = dt.value;
    }

    function maybeGemini(routine) {
      const S = root.PPSuggest;
      if (!S || !S.activeKey || !S.generate) return;
      const keyInfo = S.activeKey();
      if (!keyInfo || !keyInfo.key) return;
      const prompt = Coach.geminiPrompt(routine, gym().coach.settings);
      const url = S.endpoint("gemini-3.5-flash-lite");
      fetch(url + "?key=" + encodeURIComponent(keyInfo.key), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
      })
        .then((res) => res.json())
        .then((data) => {
          const text = S.extractText ? S.extractText(data) : "";
          if (text) {
            gym().coach.geminiNote = String(text).trim().slice(0, 600);
            save();
            host.render();
          }
        })
        .catch(() => {});
    }

    function startDay(day) {
      if (!day) {
        host.toast("Nothing to start today.");
        return;
      }
      host.getState().gym = G.startWorkoutFromPlan(gym(), day, C.localISODate(), units());
      save();
      host.setTab("gym");
      host.setGymView("live");
      host.render();
    }

    function handle(act, el) {
      const g = gym();
      if (act === "coach-open-setup" || act === "coach-edit-setup") {
        if (act === "coach-edit-setup") g.coach.draft = Object.assign({ step: 0 }, g.coach.settings);
        host.setTab("gym");
        host.setGymView("coach-setup");
        host.render();
        return true;
      }
      if (act === "coach-draft") {
        const d = draft();
        const k = el.getAttribute("data-k");
        let v = el.getAttribute("data-v");
        if (k === "sessionMin") v = Number(v);
        d[k] = v;
        save();
        host.render();
        return true;
      }
      if (act === "coach-days") {
        const d = draft();
        d.daysPerWeek = Number(el.getAttribute("data-v")) || 4;
        d.weekdays = Coach.pickWeekdays(d.daysPerWeek, d.matDays, []);
        save();
        host.render();
        return true;
      }
      if (act === "coach-weekday") {
        const d = draft();
        const day = Number(el.getAttribute("data-d"));
        const list = (d.weekdays || []).slice();
        const i = list.indexOf(day);
        if (i >= 0) list.splice(i, 1);
        else if (list.length < Number(d.daysPerWeek)) list.push(day);
        d.weekdays = list.sort((a, b) => a - b);
        save();
        host.render();
        return true;
      }
      if (act === "coach-mat") {
        const d = draft();
        const day = Number(el.getAttribute("data-d"));
        const list = (d.matDays || []).slice();
        const i = list.indexOf(day);
        if (i >= 0) list.splice(i, 1);
        else list.push(day);
        d.matDays = list.sort((a, b) => a - b);
        if (d.matDays.length) d.sport = d.sport || "bjj";
        save();
        host.render();
        return true;
      }
      if (act === "coach-injury") {
        const d = draft();
        const id = el.getAttribute("data-v");
        if (!id) d.injuries = [];
        else {
          const list = (d.injuries || []).slice();
          const i = list.indexOf(id);
          if (i >= 0) list.splice(i, 1);
          else list.push(id);
          d.injuries = list;
        }
        save();
        host.render();
        return true;
      }
      if (act === "coach-step") {
        readEventFields();
        const d = draft();
        d.step = Math.max(0, Math.min(STEPS.length - 1, (Number(d.step) || 0) + Number(el.getAttribute("data-d") || 0)));
        save();
        host.render();
        return true;
      }
      if (act === "coach-generate") {
        readEventFields();
        const d = draft();
        if ((d.weekdays || []).length !== Number(d.daysPerWeek)) {
          d.weekdays = Coach.pickWeekdays(d.daysPerWeek, d.matDays, d.weekdays);
        }
        g.coach.settings = Coach.migrateCoach({ settings: d }).settings;
        g.coach.pendingRoutine = Coach.generateRoutine({
          settings: g.coach.settings,
          gym: g,
          profile: profile(),
          today: C.localISODate(),
        });
        g.coach.geminiNote = "";
        g.coach.draft = d;
        save();
        host.setGymView("coach-review");
        host.toast("Routine ready. Accept it, tweak it, or regenerate.");
        host.render();
        maybeGemini(g.coach.pendingRoutine);
        return true;
      }
      if (act === "coach-accept") {
        const routine = g.coach.pendingRoutine || g.coach.routine;
        if (!routine) return true;
        host.getState().gym = Coach.applyRoutine(g, routine, C.localISODate());
        host.getState().gym.coach.setupComplete = true;
        save();
        host.setGymView("coach");
        host.toast("Coach routine is now your active plan.");
        host.render();
        return true;
      }
      if (act === "coach-swap") {
        const routine = g.coach.pendingRoutine || g.coach.routine;
        if (!routine) return true;
        host.setGymPickMode({ kind: "coach", day: Number(el.getAttribute("data-day")), ex: Number(el.getAttribute("data-ex")) });
        host.setGymView("library");
        host.render();
        return true;
      }
      if (act === "coach-move-day") {
        const routine = g.coach.pendingRoutine || g.coach.routine;
        if (!routine) return true;
        Coach.moveRoutineDay(routine, routine.currentWeek, Number(el.getAttribute("data-day")), Number(el.value));
        if (!g.coach.pendingRoutine) g.plan = Coach.routineToPlan(routine, routine.currentWeek, C.localISODate());
        save();
        host.render();
        return true;
      }
      if (act === "coach-start-today") {
        const pick = Coach.todayPick(g, C.localISODate());
        startDay(pick.day);
        return true;
      }
      if (act === "coach-start-quick") {
        const pick = Coach.todayPick(g, C.localISODate());
        startDay(pick.quick || Coach.shortenDay(pick.day, 20));
        return true;
      }
      if (act === "coach-start-mobility") {
        const pick = Coach.todayPick(g, C.localISODate());
        startDay(pick.mobility || pick.day);
        return true;
      }
      if (act === "coach-open-checkin") {
        const summary = Coach.weeklyCheckIn({ gym: g, profile: profile(), weights: host.getState().weights, today: C.localISODate() });
        g.coach.weeklySummary = summary;
        if (summary.nutrition) g.coach.pendingNutrition = summary.nutrition;
        save();
        host.setTab("gym");
        host.setGymView("coach-checkin");
        host.render();
        return true;
      }
      if (act === "coach-apply-week") {
        const summary = g.coach.weeklySummary || Coach.weeklyCheckIn({ gym: g, profile: profile(), weights: host.getState().weights, today: C.localISODate() });
        host.getState().gym = Coach.applyWeeklyAdjustments(g, summary, C.localISODate());
        save();
        host.setGymView("coach");
        host.toast("Next week is on the plan.");
        host.render();
        return true;
      }
      if (act === "coach-accept-nudge") {
        const n = g.coach.pendingNutrition;
        if (n && host.applyNutrition) host.applyNutrition(n);
        g.coach.pendingNutrition = null;
        save();
        host.toast("Targets updated.");
        host.render();
        return true;
      }
      if (act === "coach-dismiss-nudge") {
        g.coach.pendingNutrition = null;
        save();
        host.render();
        return true;
      }
      return false;
    }

    function applyCoachSwap(exerciseId) {
      const g = gym();
      const mode = host.getGymPickMode && host.getGymPickMode();
      if (!mode || mode.kind !== "coach") return false;
      const routine = g.coach.pendingRoutine || g.coach.routine;
      Coach.swapRoutineExercise(routine, routine.currentWeek, mode.day, mode.ex, exerciseId, g);
      if (!g.coach.pendingRoutine) g.plan = Coach.routineToPlan(routine, routine.currentWeek, C.localISODate());
      host.setGymPickMode(null);
      save();
      host.setGymView("coach-review");
      host.render();
      return true;
    }

    function bind() {
      document.querySelectorAll(".coach-move-day").forEach((sel) => {
        sel.addEventListener("change", () => handle("coach-move-day", sel));
      });
    }

    function afterWorkout(workout) {
      const g = gym();
      if (!g.coach || !g.coach.setupComplete) return;
      const result = Coach.adaptFromWorkout(g, workout, { units: units() });
      host.getState().gym = result.gym;
      const summary = Coach.weeklyCheckIn({
        gym: host.getState().gym,
        profile: profile(),
        weights: host.getState().weights,
        today: C.localISODate(),
      });
      host.getState().gym.coach.weeklySummary = summary;
      if (summary.nutrition) host.getState().gym.coach.pendingNutrition = summary.nutrition;
      save();
    }

    return {
      render: render,
      handle: handle,
      bind: bind,
      todayCard: todayCard,
      homeCard: homeCard,
      applyCoachSwap: applyCoachSwap,
      afterWorkout: afterWorkout,
    };
  }

  root.PPCoachUI = { attach: attach };
})(typeof globalThis !== "undefined" ? globalThis : this);
