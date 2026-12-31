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

    function goCoach(view) {
      host.setTab("coach");
      if (host.setCoachView) host.setCoachView(view || "home");
    }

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
        html += "</div><h2>Gym, mat, and rest days</h2>";
        html += weekPicker(d);
        html += '<p class="hint">Tap Gym or Mat on each weekday. Days with neither stay rest days. A day can be both.</p>';
      } else if (key === "mats") {
        html += "<h2>Sport or interest</h2><p class=\"hint\" style=\"margin-top:0\">Optional. Brazilian jiu-jitsu is a common pick.</p><div class=\"chip-wrap\">";
        html += chip("coach-sport", 'data-v=""', !d.sport, "General");
        (G.SPORTS || []).forEach((sport) => {
          html += chip("coach-sport", 'data-v="' + sport.id + '"', d.sport === sport.id, esc(sport.label));
        });
        html += "</div><h2>BJJ or mat days</h2><p class=\"hint\" style=\"margin-top:0\">Leave blank if you don’t roll.</p><div class=\"chip-wrap\">";
        Coach.WEEKDAYS.forEach((lab, i) => {
          html += chip("coach-mat", 'data-d="' + i + '"', (d.matDays || []).indexOf(i) >= 0, lab);
        });
        html += "</div>";
        html += weekPicker(d);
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

    function weekPicker(settings) {
      const d = settings || {};
      let html = '<div class="coach-week-pick">';
      Coach.WEEKDAYS.forEach((lab, i) => {
        const kind = Coach.dayKind(d, i);
        html += '<div class="coach-day-pick"><div class="lbl">' + lab + '</div><div class="coach-day-kinds">';
        html += '<button type="button" class="chip' + (kind === "gym" || kind === "both" ? " on" : "") + '" data-act="coach-day-kind" data-d="' + i + '" data-k="gym">Gym</button>';
        html += '<button type="button" class="chip' + (kind === "mat" || kind === "both" ? " on" : "") + '" data-act="coach-day-kind" data-d="' + i + '" data-k="mat">Mat</button>';
        html += '<button type="button" class="chip' + (kind === "rest" ? " on" : "") + '" data-act="coach-day-kind" data-d="' + i + '" data-k="rest">Rest</button>';
        html += "</div></div>";
      });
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
      html += '<button class="btn btn-ghost btn-block" data-act="coach-home">Back to coach</button>';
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
          '<div class="card gym-today-card coach-today-card compact-card"><div class="row"><h2 style="margin:0">Training</h2><span class="pill">Coach</span></div>' +
          '<p class="soft" style="margin:8px 0">Set a goal and mat days, then start today’s session from Coach.</p>' +
          '<button class="btn btn-primary btn-block" data-act="goto-coach">Open Coach</button></div>'
        );
      }
      const pick = Coach.todayPick(g, iso);
      let html = '<div class="card gym-today-card coach-today-card compact-card">';
      html += '<div class="row"><h2 style="margin:0">Training</h2><span class="pill' + (pick.kind === "rest" ? " muted-pill" : "") + '">' + esc(pick.title) + "</span></div>";
      html += '<p class="soft" style="margin:8px 0">' + esc(pick.why) + "</p>";
      if (g.activeWorkout) {
        html += '<button class="btn btn-primary btn-block" data-act="gym-resume">Resume workout</button>';
      } else if (pick.canStart) {
        html += '<button class="btn btn-primary btn-block" data-act="coach-start-today">Start</button>';
      } else {
        html += '<button class="btn btn-ghost btn-block" data-act="goto-coach">Open Coach</button>';
      }
      html += "</div>";
      return html;
    }

    function homeCard() {
      const g = gym();
      const iso = C.localISODate();
      let html = '<div class="card coach-home-card compact-card"><div class="row"><h2 style="margin:0">Coach</h2>';
      html += '<button class="btn-text" data-act="goto-coach">' + (g.coach.setupComplete ? "Open" : "Set up") + "</button></div>";
      if (!g.coach.setupComplete) {
        html += '<p class="soft" style="margin:6px 0 0">Today’s session, weekly routine, and check-in live under Train → Coach.</p>';
        html += "</div>";
        return html;
      }
      const pick = Coach.todayPick(g, iso);
      html += "<p class=\"soft\" style=\"margin:6px 0 0\">Today: <strong>" + esc(pick.title) + "</strong></p>";
      html += "</div>";
      return html;
    }

    function setupSummary(g) {
      const s = g.coach.settings || {};
      const goal = (Coach.GOALS.find((x) => x.id === s.primaryGoal) || {}).label || "Training";
      const sport = (G.sportById && G.sportById(s.sport) && G.sportById(s.sport).label) || (s.sport === "bjj" ? "Jiu-Jitsu (BJJ)" : s.sport || "General");
      const mats = (s.matDays || []).map((d) => Coach.WEEKDAYS[d]).join(", ") || "none";
      return goal + " · " + sport + " · mat days " + mats;
    }

    function renderHome() {
      const g = gym();
      if (!g.coach.setupComplete) return renderSetup();
      if (g.coach.pendingRoutine) return renderReview();
      const routine = g.coach.routine;
      const iso = C.localISODate();
      const pick = Coach.todayPick(g, iso);
      let html = top("Coach", "Today’s session, then the week.");
      html += '<div class="card coach-hero coach-today-card">';
      html += '<div class="gym-hero-kicker">' + (pick.kind === "rest" || pick.kind === "mat" ? esc(pick.title) : "Today") + "</div>";
      html += "<h2>" + esc(pick.title) + "</h2>";
      html += '<p class="soft">' + esc(pick.why) + "</p>";
      if (pick.day && pick.day.exercises) {
        html += '<p class="tiny muted">' + pick.day.exercises.length + " exercises";
        if (pick.day.durationMin) html += " · ~" + pick.day.durationMin + " min";
        html += "</p>";
        pick.day.exercises.forEach((ex) => {
          html += '<p class="soft coach-ex-line">' + exerciseLine(ex) + "</p>";
        });
      }
      if (g.activeWorkout) {
        html += '<button class="btn btn-primary btn-block" data-act="gym-resume">Resume workout</button>';
      } else if (pick.canStart) {
        html += '<button class="btn btn-primary btn-block" data-act="coach-start-today">Start</button>';
        if (pick.quick && pick.kind !== "ease") html += '<button class="btn-text" data-act="coach-start-quick">Short on time? Quick 20-min</button>';
      } else if (pick.kind === "rest" || pick.kind === "mat") {
        html += '<button class="btn btn-ghost btn-block" data-act="coach-start-mobility">Optional mobility</button>';
      } else {
        html += '<button class="btn btn-ghost btn-block" data-act="goto-gym">Open Gym</button>';
      }
      html += "</div>";
      if (routine) {
        html += '<div class="card"><h2>This week</h2>' + weekOverview(routine, routine.currentWeek);
        html += weekPicker(g.coach.settings);
        html += '<p class="soft">' + esc(g.coach.geminiNote || routine.why) + "</p>";
        const week = (routine.weeks || [])[(routine.currentWeek || 1) - 1] || routine.weeks[0];
        (week.days || []).forEach((day, di) => {
          html += '<details class="more-block"><summary>' + esc(Coach.WEEKDAY_FULL[day.weekday] + " · " + day.name) + "</summary>";
          (day.exercises || []).forEach((ex, ei) => {
            html += '<div class="gym-plan-day"><div><div class="name">' + exerciseLine(ex) + "</div></div>";
            html += '<button class="btn btn-ghost" data-act="coach-swap" data-day="' + di + '" data-ex="' + ei + '">Swap</button></div>';
          });
          html += '<button class="btn btn-ghost btn-block" data-act="coach-regen-day" data-day="' + di + '">Regenerate this day</button>';
          html += "</details>";
        });
        html += '<button class="btn btn-ghost btn-block" data-act="coach-generate">Regenerate week</button>';
        html += '<button class="btn btn-ghost btn-block" data-act="coach-review">Review or tweak routine</button></div>';
      }
      const suggestions = Coach.suggestImprovements({ gym: g, profile: profile(), today: iso });
      if (suggestions.length) {
        html += '<div class="card"><h2>Suggestions</h2>';
        suggestions.forEach((sug) => {
          html += '<div class="coach-suggest"><strong>' + esc(sug.title) + "</strong>";
          html += '<p class="soft">' + esc(sug.reason) + "</p>";
          html += '<button class="btn btn-primary btn-block" data-act="coach-accept-suggest" data-id="' + esc(sug.id) + '">Accept</button></div>';
        });
        html += "</div>";
      }
      if (g.coach.pendingNutrition) html += nutritionCard(g.coach.pendingNutrition);
      if (Coach.needsCheckIn(g, iso) || (g.coach.weeklySummary && g.coach.lastCheckInWeek !== Coach.weekStartISO(iso))) {
        html += '<button class="btn btn-outline btn-block" data-act="coach-open-checkin">Weekly check-in</button>';
      }
      html += '<details class="more-block"><summary>Setup and check-in</summary>';
      html += '<p class="soft">' + esc(setupSummary(g)) + "</p>";
      html += '<button class="btn btn-outline btn-block" data-act="coach-open-checkin">Weekly check-in</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="coach-edit-setup">Edit goal, sport, and days</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="goto-gym">Open Gym</button>';
      html += "</details>";
      return html;
    }

    function render(view) {
      if (view === "coach-setup" || view === "setup") return renderSetup();
      if (view === "coach-review" || view === "review") return renderReview();
      if (view === "coach-checkin" || view === "checkin") return renderCheckin();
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
      if (act === "coach-home") {
        goCoach("home");
        host.render();
        return true;
      }
      if (act === "coach-review") {
        goCoach("review");
        host.render();
        return true;
      }
      if (act === "coach-open-setup" || act === "coach-edit-setup") {
        if (act === "coach-edit-setup") g.coach.draft = Object.assign({ step: 0 }, g.coach.settings);
        goCoach("setup");
        host.render();
        return true;
      }
      if (act === "coach-sport") {
        const d = draft();
        d.sport = el.getAttribute("data-v") || "";
        if (d.sport === "bjj" && !(d.matDays || []).length) d.matDays = [];
        save();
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
        else list.push(day);
        d.weekdays = list.sort((a, b) => a - b);
        d.daysPerWeek = Math.max(1, d.weekdays.length);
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
      if (act === "coach-day-kind") {
        const day = Number(el.getAttribute("data-d"));
        const kind = el.getAttribute("data-k");
        const onHome = !host.getCoachView || host.getCoachView() === "home";
        const target = g.coach.setupComplete && onHome ? g.coach.settings : draft();
        const gymDays = (target.weekdays || []).slice();
        const mats = (target.matDays || []).slice();
        const gi = gymDays.indexOf(day);
        const mi = mats.indexOf(day);
        if (kind === "rest") {
          if (gi >= 0) gymDays.splice(gi, 1);
          if (mi >= 0) mats.splice(mi, 1);
        } else if (kind === "gym") {
          if (gi >= 0) gymDays.splice(gi, 1);
          else gymDays.push(day);
        } else if (kind === "mat") {
          if (mi >= 0) mats.splice(mi, 1);
          else mats.push(day);
          if (mats.length) target.sport = target.sport || "bjj";
        }
        target.weekdays = gymDays.sort((a, b) => a - b);
        target.matDays = mats.sort((a, b) => a - b);
        target.daysPerWeek = Math.max(1, target.weekdays.length || 1);
        if (g.coach.setupComplete && target === g.coach.settings && target.weekdays.length) {
          g.coach.settings = Coach.migrateCoach({ settings: target }).settings;
          const routine = Coach.rebuildFromSettings(g, g.coach.settings, profile(), C.localISODate());
          host.getState().gym = Coach.applyRoutine(g, routine, C.localISODate());
          host.toast("Gym days updated. Today’s workout is ready.");
        }
        save();
        host.render();
        return true;
      }
      if (act === "coach-accept-suggest") {
        const suggestions = Coach.suggestImprovements({ gym: g, profile: profile(), today: C.localISODate() });
        const sug = suggestions.find((s) => s.id === el.getAttribute("data-id"));
        if (sug) {
          host.getState().gym = Coach.acceptSuggestion(g, sug, profile(), C.localISODate());
          host.toast("Added to your plan.");
        }
        save();
        host.render();
        return true;
      }
      if (act === "coach-regen-day") {
        const routine = g.coach.pendingRoutine || g.coach.routine;
        if (!routine) return true;
        const fresh = Coach.rebuildFromSettings(g, g.coach.settings, profile(), C.localISODate());
        const week = (routine.weeks || [])[(routine.currentWeek || 1) - 1];
        const freshWeek = (fresh.weeks || [])[(routine.currentWeek || 1) - 1] || fresh.weeks[0];
        const di = Number(el.getAttribute("data-day"));
        if (week && week.days[di] && freshWeek && freshWeek.days[di]) {
          week.days[di].exercises = freshWeek.days[di].exercises;
          week.days[di].name = freshWeek.days[di].name;
          week.days[di].durationMin = freshWeek.days[di].durationMin;
        }
        if (!g.coach.pendingRoutine) g.plan = Coach.routineToPlan(routine, routine.currentWeek, C.localISODate());
        save();
        host.toast("That day was rebuilt from your goal, sport, and history.");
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
        if (!(d.weekdays || []).length) {
          d.weekdays = Coach.pickWeekdays(d.daysPerWeek, d.matDays, d.weekdays);
        }
        d.daysPerWeek = d.weekdays.length;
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
        goCoach("review");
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
        goCoach("home");
        host.toast("Coach routine is now your active plan.");
        host.render();
        return true;
      }
      if (act === "coach-swap") {
        const routine = g.coach.pendingRoutine || g.coach.routine;
        if (!routine) return true;
        host.setGymPickMode({ kind: "coach", day: Number(el.getAttribute("data-day")), ex: Number(el.getAttribute("data-ex")) });
        host.setTab("gym");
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
        goCoach("checkin");
        host.render();
        return true;
      }
      if (act === "coach-apply-week") {
        const summary = g.coach.weeklySummary || Coach.weeklyCheckIn({ gym: g, profile: profile(), weights: host.getState().weights, today: C.localISODate() });
        host.getState().gym = Coach.applyWeeklyAdjustments(g, summary, C.localISODate());
        save();
        goCoach("home");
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
      goCoach("review");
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
