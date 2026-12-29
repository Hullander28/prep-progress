/* Prep & Progress — Gym tab screens. Uses PPGym for logic and the host app for state. */
(function (root) {
  function attach(host) {
    const G = root.PPGym;
    const C = root.PPCalc;

    function gym() {
      const s = host.getState();
      s.gym = G.migrateGym(s.gym);
      return s.gym;
    }
    let coachUI = null;
    function coach() {
      if (coachUI || !root.PPCoachUI) return coachUI;
      coachUI = root.PPCoachUI.attach(host);
      return coachUI;
    }
    function save() {
      host.saveState();
    }
    function esc(s) {
      return host.esc(s);
    }
    function units() {
      const p = host.getState().profile;
      return p && p.units === "metric" ? "metric" : "us";
    }
    function wUnit() {
      return units() === "metric" ? "kg" : "lb";
    }
    function lUnit() {
      return units() === "metric" ? "cm" : "in";
    }
    function barWeight() {
      const g = gym();
      if (g.settings.barWeight != null && g.settings.barWeight !== "") return Number(g.settings.barWeight);
      return G.defaultBar(units());
    }
    function view() {
      return host.getGymView();
    }
    function setView(v, extra) {
      host.setGymView(v, extra);
    }

    function top(title, sub, extra) {
      return host.topbar(title, sub, extra);
    }

    function weightSnapshot() {
      const state = host.getState();
      const t = host.targets();
      const sorted = (state.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
      const latest = sorted.length ? sorted[sorted.length - 1] : null;
      const avg = C.sevenDayAverage(sorted, C.localISODate());
      const unit = wUnit();
      const current = latest ? latest.weight : t ? host.displayWeight(t.weightLb) : "—";
      const goal = t ? host.displayWeight(t.goalLb) : "—";
      let remain = "—";
      if (t) {
        const curLb = latest ? host.toLb(latest.weight) : t.weightLb;
        remain = C.round1(Math.abs(host.displayWeight(curLb) - host.displayWeight(t.goalLb)));
      }
      return (
        '<div class="stat-grid gym-weight-snap">' +
        '<div class="stat"><div class="lbl">Latest</div><div class="val">' + current + ' <span class="tiny muted">' + unit + "</span></div></div>" +
        '<div class="stat"><div class="lbl">7-day avg</div><div class="val">' + (avg != null ? avg : "—") + ' <span class="tiny muted">' + unit + "</span></div></div>" +
        '<div class="stat"><div class="lbl">Goal</div><div class="val">' + goal + ' <span class="tiny muted">' + unit + "</span></div></div>" +
        '<div class="stat"><div class="lbl">To go</div><div class="val">' + remain + ' <span class="tiny muted">' + unit + "</span></div></div>" +
        "</div>" +
        '<button class="btn-text" data-act="goto-weight">Open Weight tab</button>'
      );
    }

    function todayCard() {
      const iso = C.localISODate();
      const g = gym();
      const cui = coach();
      if (cui && g.coach && g.coach.setupComplete) {
        let html = cui.todayCard();
        const bump = G.trainingBumpFor(g, iso);
        if (bump && (bump.kcal || bump.protein || bump.carbs || bump.fat)) {
          const cut = html.lastIndexOf("</div>");
          html = html.slice(0, cut) + '<p class="tiny muted" style="margin:8px 0 0">Training-day bump: +' + bump.kcal + " kcal · +" + bump.protein + "g protein</p></div>";
        }
        return html;
      }
      const planned = G.plannedDayFor(g.plan, iso);
      const done = G.workoutsOn(g, iso);
      const training = G.isTrainingDay(g, iso);
      const bump = G.trainingBumpFor(g, iso);
      const next = root.PPCoach && root.PPCoach.nextSessionHint ? root.PPCoach.nextSessionHint(g, iso) : null;
      let html = '<div class="card gym-today-card compact-card">';
      html += '<div class="row"><h2 style="margin:0">Training</h2>';
      html += '<span class="pill' + (training ? "" : " muted-pill") + '">' + (training ? "Training day" : "Rest day") + "</span></div>";
      if (g.activeWorkout) {
        html += '<p class="soft" style="margin:8px 0">In progress: <strong>' + esc(g.activeWorkout.name) + "</strong></p>";
        html += '<button class="btn btn-primary btn-block" data-act="gym-resume">Resume workout</button>';
      } else if (done.length) {
        html += '<p class="soft" style="margin:8px 0">Logged ' + esc(done[done.length - 1].name) + ".</p>";
        html += '<button class="btn btn-ghost btn-block" data-act="goto-gym">Open Gym</button>';
      } else if (planned) {
        html += '<p class="soft" style="margin:8px 0"><strong>' + esc(planned.name) + "</strong> · " + (planned.exercises || []).length + " exercises</p>";
        html += '<button class="btn btn-primary btn-block" data-act="gym-start-planned">Start</button>';
      } else if (g.plan && g.plan.active) {
        html += '<p class="soft" style="margin:8px 0">' + (next && !next.today ? esc(next.label) : "Rest day. Recover, walk, or start a quick workout.") + "</p>";
        html += '<button class="btn btn-ghost btn-block" data-act="gym-start-empty">Quick workout</button>';
      } else {
        html += '<p class="soft" style="margin:8px 0">Start a quick session, or open Coach to build the week.</p>';
        html += '<button class="btn btn-primary btn-block" data-act="goto-coach">Open Coach</button>';
      }
      if (bump && (bump.kcal || bump.protein || bump.carbs || bump.fat)) {
        html += '<p class="tiny muted" style="margin:8px 0 0">Training-day bump: +' + bump.kcal + " kcal · +" + bump.protein + "g protein</p>";
      }
      html += "</div>";
      return html;
    }

    function infoBtn(id) {
      return (
        '<button type="button" class="gym-info" data-act="gym-form" data-id="' +
        esc(id) +
        '" aria-label="Form cues">i</button>'
      );
    }

    function gymNav() {
      const items = [
        [gym().plan ? "plan" : "setup", "Plan"],
        ["suggested", "Suggested"],
        ["library", "Library"],
        ["history", "History"],
        ["bjj", "BJJ"],
      ];
      return (
        '<div class="gym-nav" role="tablist" aria-label="Gym sections">' +
        items
          .map((pair) => '<button type="button" class="chip" data-act="gym-view" data-view="' + pair[0] + '">' + pair[1] + "</button>")
          .join("") +
        "</div>"
      );
    }

    function heroCard() {
      const g = gym();
      const iso = C.localISODate();
      const streak = G.gymStreak(g, iso);
      const weekStart = C.addDaysISO(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));
      const done = G.weekSessions(g, weekStart);
      const target = (g.plan && g.plan.active && g.plan.daysPerWeek) || 0;
      const pct = target ? Math.min(100, Math.round((done / target) * 100)) : done ? 100 : 0;
      const planned = G.plannedDayFor(g.plan, iso);
      let html = '<div class="card gym-hero">';
      html += '<div class="gym-hero-kicker">' + (G.isTrainingDay(g, iso) ? "Training day" : "Rest day") + "</div>";
      html += "<h2>" + (g.plan ? esc(g.plan.name) : "Build your week") + "</h2>";
      html += '<p class="soft" style="margin:0 0 10px">' + (planned ? "Today: " + esc(planned.name) : g.plan ? "No session scheduled today." : "Pick a goal or sport and we’ll suggest sessions you can start.") + "</p>";
      html += '<div class="gym-hero-stats">';
      html += '<div><div class="lbl">This week</div><div class="val">' + done + (target ? " / " + target : "") + "</div></div>";
      html += '<div><div class="lbl">Streak</div><div class="val">' + streak.current + "</div></div>";
      html += '<div><div class="lbl">Sessions</div><div class="val">' + streak.sessions + "</div></div>";
      html += "</div>";
      html += '<div class="bar gym-hero-bar"><span style="width:' + pct + '%"></span></div>';
      html += '<div class="tiny muted" style="margin-top:6px">' + (target ? pct + "% of this week’s plan" : "Log a session to start the week") + "</div>";
      html += "</div>";
      return html;
    }

    function renderHome() {
      const g = gym();
      const iso = C.localISODate();
      const planned = G.plannedDayFor(g.plan, iso);
      const streak = G.gymStreak(g, iso);
      const prs = g.prs && Object.keys(g.prs).length ? g.prs : G.computePrs(g);
      const next = root.PPCoach && root.PPCoach.nextSessionHint ? root.PPCoach.nextSessionHint(g, iso) : null;
      let html = top("Gym", g.activeWorkout ? "Workout in progress." : planned ? "Today’s session is ready." : "Start a session.");
      html += '<div class="card gym-today-panel gym-hero">';
      html += '<div class="gym-hero-kicker">' + (G.isTrainingDay(g, iso) ? "Training day" : "Rest day") + "</div>";
      if (g.activeWorkout) {
        html += "<h2>" + esc(g.activeWorkout.name) + "</h2>";
        html += '<p class="soft">Pick up the live session.</p>';
        html += '<button class="btn btn-primary btn-block" data-act="gym-resume">Resume workout</button>';
      } else if (planned) {
        html += "<h2>" + esc(planned.name) + "</h2>";
        html += '<p class="soft">' + (planned.exercises || []).length + " exercises on today’s plan.</p>";
        html += '<button class="btn btn-primary btn-block" data-act="gym-start-planned">Start</button>';
        html += '<button class="btn btn-ghost btn-block" data-act="gym-start-empty">Quick workout</button>';
      } else {
        html += "<h2>" + (g.plan ? "No session today" : "Start training") + "</h2>";
        html += '<p class="soft">' + (next && !next.today ? "Next: " + esc(next.label) + "." : g.plan ? "Rest day. Recover, or start a quick workout." : "Build a plan, ask Coach, or jump into a quick workout.") + "</p>";
        html += '<button class="btn btn-primary btn-block" data-act="gym-start-empty">Quick workout</button>';
        html += '<button class="btn btn-ghost btn-block" data-act="gym-view" data-view="setup">' + (g.plan ? "Change plan" : "Build a plan") + "</button>";
      }
      if (g.plan && (g.activeWorkout || planned)) {
        html += '<button class="btn-text" data-act="gym-view" data-view="setup">Change plan</button>';
      }
      html += '<p class="tiny muted" style="margin:10px 0 0">This week ' + G.weekSessions(g, C.addDaysISO(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7))) + " · streak " + streak.current + "</p>";
      html += "</div>";
      if (coach()) html += coach().homeCard();
      html += gymNav();

      html += '<div class="fold-layout gym-fold"><div class="gym-main">';
      html += '<details class="more-block"><summary>Weekly plan</summary>';
      html += '<div class="row"><h2 style="margin:0">Weekly plan</h2>';
      html += '<button class="btn-text" data-act="gym-view" data-view="setup">' + (g.plan ? "Change" : "Create") + "</button></div>";
      if (g.plan) {
        html += '<p class="soft" style="margin-top:0">' + esc(g.plan.name) + (g.plan.active ? "" : " · paused") + "</p>";
        (g.plan.days || []).forEach((d) => {
          html += '<div class="gym-plan-day"><div><div class="name">' + esc(d.name) + '</div><div class="meta">' + G.WEEKDAYS[d.weekday] + " · " + (d.exercises || []).length + " exercises</div></div>";
          html += '<button class="btn btn-ghost" data-act="gym-start-day" data-id="' + esc(d.id) + '">Start</button></div>';
        });
        html += '<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="gym-view" data-view="plan">Edit plan</button>';
      } else {
        html += '<p class="soft">Pick a goal, optional sport, days per week, and equipment.</p>';
        html += '<button class="btn btn-primary btn-block" data-act="gym-view" data-view="setup">Build a plan</button>';
        html += '<button class="btn btn-ghost btn-block" data-act="gym-view" data-view="suggested">Browse suggested workouts</button>';
      }
      html += "</details>";

      html += '<details class="more-block"><summary>Progress</summary>';
      html += '<div class="card" style="box-shadow:none"><h2>Body weight</h2>' + weightSnapshot() + "</div>";
      html += volumeCard(g, iso);
      html += '<div class="card" style="box-shadow:none"><div class="row"><h2 style="margin:0">Strength goals</h2><button class="btn-text" data-act="gym-view" data-view="goals">Manage</button></div>';
      if (!(g.strengthGoals || []).length) html += '<div class="gym-empty"><strong>No strength goals yet</strong><p>Set a target for bench, squat, or any lift.</p></div>';
      (g.strengthGoals || []).slice(0, 4).forEach((goal) => {
        html += goalRow(goal, prs);
      });
      html += "</div>";
      const prIds = Object.keys(prs)
        .filter((id) => prs[id] && (prs[id].bestWeight > 0 || prs[id].bestVolume > 0 || prs[id].bestE1rm > 0))
        .sort((a, b) => (prs[b].bestE1rm || 0) - (prs[a].bestE1rm || 0))
        .slice(0, 4);
      const prMax = prIds.reduce((m, id) => Math.max(m, prs[id].bestE1rm || 0), 0);
      html += '<div class="card" style="box-shadow:none"><h2>Recent PRs</h2>';
      if (!prIds.length) html += '<div class="gym-empty"><strong>No PRs yet</strong><p>Finish a workout to start tracking best weight, estimated 1RM, and volume.</p></div>';
      prIds.forEach((id) => {
        const rec = prs[id];
        const pct = prMax ? Math.max(8, Math.round(((rec.bestE1rm || 0) / prMax) * 100)) : 0;
        html += '<div class="gym-pr-row"><div><div class="name">' + esc(G.exerciseName(id, g)) + '</div><div class="meta">Best ' + rec.bestWeight + " " + wUnit() + " · e1RM " + rec.bestE1rm + " · vol " + rec.bestVolume + "</div>";
        html += '<div class="bar gym-pr-bar"><span style="width:' + pct + '%"></span></div></div>' + infoBtn(id) + "</div>";
      });
      html += "</div></details>";
      html += "</div><div class=\"gym-side\">";

      html += '<details class="more-block"><summary>Tools and history</summary>';
      html += '<div class="gym-tool-grid">';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="plates">Plate calculator</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="suggested">Suggested workouts</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="library">Exercise library</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="history">Workout history</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="trends">Strength trends</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="measures">Measurements</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="cardio">Cardio log</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="goals">Strength goals</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="bjj">BJJ plans &amp; mat</button>';
      html += '<button class="btn btn-outline" data-act="gym-view" data-view="settings">Gym settings</button>';
      html += "</div>";
      const recent = (g.workouts || []).slice().sort((a, b) => (b.date + (b.endedAt || "")).localeCompare(a.date + (a.endedAt || ""))).slice(0, 5);
      html += '<div class="row" style="margin-top:12px"><h2 style="margin:0">History</h2><button class="btn-text" data-act="gym-view" data-view="history">See all</button></div>';
      if (!recent.length) html += '<div class="gym-empty"><strong>No workouts yet</strong><p>Start a plan session or a quick workout.</p></div>';
      recent.forEach((w) => {
        html += historyRow(w);
      });
      html += "</details>";
      html += "</div></div>";
      return html;
    }

    function renderCoach() {
      const cui = coach();
      const view = host.getCoachView ? host.getCoachView() : "home";
      if (cui) return cui.render(view);
      return top("Coach", "Coach tools are loading.");
    }

    function volumeCard(g, iso) {
      const rows = G.weeklyVolume(g, iso);
      let html = '<div class="card gym-volume-card"><div class="row"><h2 style="margin:0">This week’s volume</h2><span class="tiny muted">Last 7 days</span></div>';
      html += '<p class="hint" style="margin-top:4px">Working sets only. Warm-ups stay out of the count.</p>';
      rows.forEach((row) => {
        const pct = Math.min(100, Math.round((row.sets / 16) * 100));
        html += '<div class="gym-vol-row"><div class="gym-vol-top"><span class="name">' + esc(row.label) + '</span><span class="tiny muted">' + row.sets + " sets · " + esc(row.statusLabel) + "</span></div>";
        html += '<div class="bar gym-vol-bar ' + esc(row.status) + '"><span style="width:' + pct + '%"></span></div></div>';
      });
      html += "</div>";
      return html;
    }

    function trendChart(points, field, label) {
      const pts = (points || []).filter((p) => Number(p[field]) > 0);
      if (pts.length < 2) return '<p class="soft">Log this lift twice to draw a ' + esc(label) + " trend.</p>";
      const w = 360, h = 140, pad = 24;
      const vals = pts.map((x) => Number(x[field]));
      let min = Math.min.apply(null, vals);
      let max = Math.max.apply(null, vals);
      const span = Math.max(1, max - min);
      min -= span * 0.15;
      max += span * 0.15;
      const xAt = (i) => pad + (i * (w - pad * 2)) / (pts.length - 1);
      const yAt = (v) => 12 + (1 - (v - min) / (max - min)) * (h - 28);
      let d = "";
      pts.forEach((pt, i) => {
        d += (i ? "L" : "M") + xAt(i).toFixed(1) + " " + yAt(pt[field]).toFixed(1) + " ";
      });
      return '<svg class="chart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(label) + ' trend"><path d="' + d + '" fill="none" stroke="var(--accent)" stroke-width="2.4"/></svg>';
    }

    function renderTrends() {
      const g = gym();
      const draft = host.getGymDraft();
      const logged = G.loggedExerciseIds(g);
      const ids = [];
      G.KEY_LIFTS.forEach((k) => {
        if (ids.indexOf(k.id) < 0) ids.push(k.id);
      });
      logged.forEach((id) => {
        if (ids.indexOf(id) < 0) ids.push(id);
      });
      const current = draft.trendEx && ids.indexOf(draft.trendEx) >= 0 ? draft.trendEx : ids[0] || "bench";
      const series = G.strengthSeries(g, current);
      let html = top("Strength trends", "Estimated 1RM and top weight over time.");
      html += '<div class="card"><label class="field">Lift<select id="gym-trend-ex">';
      ids.forEach((id) => {
        html += '<option value="' + esc(id) + '"' + (id === current ? " selected" : "") + ">" + esc(G.exerciseName(id, g)) + "</option>";
      });
      html += "</select></label>";
      html += "<h2>Estimated 1RM</h2>" + trendChart(series, "e1rm", "estimated 1RM");
      html += "<h2>Top weight</h2>" + trendChart(series, "topWeight", "top weight");
      if (series.length) {
        const last = series[series.length - 1];
        html += '<p class="tiny muted">Latest: ' + last.topWeight + " " + wUnit() + " · e1RM " + last.e1rm + " · " + host.prettyDate(last.date) + "</p>";
      }
      html += "</div>";
      return html;
    }

    function renderSummary() {
      const g = gym();
      const id = host.getGymFocus();
      const w = (g.workouts || []).find((x) => x.id === id) || (g.workouts || []).slice(-1)[0];
      if (!w) return renderHistory();
      const sum = G.workoutSummary(g, w);
      let html = top("Workout summary", sum.name);
      html += '<div class="card gym-summary-card">';
      html += '<div class="stat-grid">';
      html += '<div class="stat"><div class="lbl">Duration</div><div class="val">' + sum.durationMin + ' <span class="tiny muted">min</span></div></div>';
      html += '<div class="stat"><div class="lbl">Volume</div><div class="val">' + sum.volume + ' <span class="tiny muted">' + wUnit() + "</span></div></div>";
      html += '<div class="stat"><div class="lbl">Working sets</div><div class="val">' + sum.workingSets + "</div></div>";
      html += '<div class="stat"><div class="lbl">Streak</div><div class="val">' + sum.streak + "</div></div>";
      html += "</div>";
      if ((sum.prs || []).length) {
        html += "<h2>PRs this session</h2>";
        sum.prs.forEach((hit) => {
          html += '<p class="soft" style="margin:4px 0">' + esc(G.exerciseName(hit.exerciseId, g)) + " · " + hit.kinds.join(", ") + "</p>";
        });
      } else {
        html += '<p class="soft">No new PRs this session. The work still counts.</p>';
      }
      html += '<button class="btn btn-primary btn-block" data-act="gym-view" data-view="history">See history</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="gym-view" data-view="trends">Strength trends</button>';
      html += "</div>";
      return html;
    }

    function goalRow(goal, prs) {
      const g = gym();
      const prog = G.goalProgress(g, goal);
      const name = G.exerciseName(goal.exerciseId, g);
      const target = goal.targetWeight ? goal.targetWeight + " " + wUnit() : goal.targetReps + " reps";
      return (
        '<div class="gym-goal"><div class="row"><div class="name">' +
        esc(name) +
        '</div><div class="tiny muted">' +
        (goal.completedOn ? "Hit " + host.prettyDate(goal.completedOn) : Math.round(prog.pct * 100) + "%") +
        "</div></div>" +
        '<div class="bar"><span style="width:' + Math.round(prog.pct * 100) + '%"></span></div>' +
        '<div class="tiny muted">Best ' +
        (prog.bestWeight || 0) +
        " " +
        wUnit() +
        " · " +
        prog.bestReps +
        " reps · target " +
        esc(String(target)) +
        "</div></div>"
      );
    }

    function historyRow(w) {
      return (
        '<button type="button" class="gym-hist-row" data-act="gym-open-workout" data-id="' +
        esc(w.id) +
        '"><div><div class="name">' +
        esc(w.name) +
        '</div><div class="meta">' +
        host.prettyDate(w.date) +
        " · " +
        (w.exercises || []).length +
        " exercises · vol " +
        C.round1(G.workoutVolume(w)) +
        "</div></div></button>"
      );
    }

    function sportPicker(selected) {
      let html = '<h2 style="margin-top:16px">Sport or interest</h2><p class="hint" style="margin-top:0">Optional. We’ll bias sessions toward that sport.</p><div class="chip-wrap">';
      html += '<button type="button" class="chip' + (!selected ? " on" : "") + '" data-act="gym-draft" data-k="sport" data-v="">General</button>';
      G.SPORTS.forEach((sport) => {
        html += '<button type="button" class="chip' + (selected === sport.id ? " on" : "") + '" data-act="gym-draft" data-k="sport" data-v="' + sport.id + '">' + esc(sport.label) + "</button>";
      });
      html += "</div>";
      const meta = G.sportById(selected);
      if (meta) html += '<p class="hint">' + esc(meta.hint) + "</p>";
      return html;
    }

    function persistFocus(draft) {
      const g = gym();
      g.settings.lastGoal = draft.goal || g.settings.lastGoal;
      g.settings.lastDays = Number(draft.days) || g.settings.lastDays;
      g.settings.lastEquipment = draft.equipment || g.settings.lastEquipment;
      g.settings.lastSport = draft.sport || "";
    }

    function suggestedExerciseRows(list, draft) {
      const g = gym();
      if (!list.length) return '<p class="soft">No matches for that goal or sport.</p>';
      return list
        .map((ex) => {
          const why = G.whyFor(ex.id, { goal: draft.goal, sport: draft.sport }) || ex.why;
          return (
            '<div class="gym-lib-row gym-suggest-ex"><div><div class="name">' +
            esc(ex.name) +
            '</div><div class="meta">' +
            esc(ex.muscle) +
            " · " +
            esc(ex.equipment) +
            "</div>" +
            (why ? '<div class="why">' + esc(why) + "</div>" : "") +
            "</div>" +
            infoBtn(ex.id) +
            '<button class="btn btn-ghost" data-act="gym-suggest-add" data-id="' +
            esc(ex.id) +
            '">Add</button></div>'
          );
        })
        .join("");
    }

    function renderSuggested() {
      const g = gym();
      const draft = host.getGymDraft();
      const sessions = G.suggestedWorkouts({ goal: draft.goal, sport: draft.sport, equipment: draft.equipment });
      const exercises = G.suggestedExercises({ gym: g, goal: draft.goal, sport: draft.sport, equipment: draft.libEq === "all" ? draft.equipment : draft.libEq, limit: 16 });
      let html = top("Suggested", "Sessions and lifts for your goal or sport.");
      html += gymNav();
      html += '<div class="card"><h2>Goal</h2><div class="chip-wrap">';
      G.GOALS.forEach((goal) => {
        html += '<button type="button" class="chip' + (draft.goal === goal.id ? " on" : "") + '" data-act="gym-draft" data-k="goal" data-v="' + goal.id + '">' + esc(goal.label) + "</button>";
      });
      html += "</div>";
      html += sportPicker(draft.sport);
      html += '<h2 style="margin-top:16px">Equipment</h2><div class="segmented">';
      G.EQUIPMENT.forEach((eq) => {
        html += '<button type="button" class="' + (draft.equipment === eq.id ? "on" : "") + '" data-act="gym-draft" data-k="equipment" data-v="' + eq.id + '">' + esc(eq.label) + "</button>";
      });
      html += '</div><h2 style="margin-top:16px">Days per week</h2><div class="segmented">';
      [2, 3, 4, 5, 6].forEach((n) => {
        html += '<button type="button" class="' + (Number(draft.days) === n ? "on" : "") + '" data-act="gym-draft" data-k="days" data-v="' + n + '">' + n + "</button>";
      });
      html += "</div>";
      html += '<button class="btn btn-primary btn-block" style="margin-top:16px" data-act="gym-generate">Generate weekly plan</button>';
      html += "</div>";

      sessions.forEach((session) => {
        html += '<div class="card gym-suggest-card">';
        html += '<div class="row"><h2 style="margin:0">' + esc(session.name) + '</h2><span class="pill">' + session.durationMin + " min</span></div>";
        html += '<p class="soft" style="margin:8px 0 4px"><strong>Targets:</strong> ' + esc(session.targets) + "</p>";
        html += '<p class="soft" style="margin:0 0 8px">' + esc(session.why) + "</p>";
        html += '<p class="tiny muted">Equipment: ' + esc((session.equipmentNeeded || []).join(" · ") || "Bodyweight") + "</p>";
        html += '<div class="gym-suggest-list">';
        (session.exercises || []).forEach((ex) => {
          html += '<div class="gym-suggest-line"><span>' + esc(G.exerciseName(ex.exerciseId, g)) + '</span><span class="tiny muted">' + ex.sets + " × " + ex.repsMin + "–" + ex.repsMax + "</span>" + infoBtn(ex.exerciseId) + "</div>";
        });
        html += "</div>";
        html += '<div class="btn-row" style="margin-top:12px">';
        html += '<button class="btn btn-primary" data-act="gym-start-suggest" data-id="' + esc(session.id) + '">Start workout</button>';
        html += '<button class="btn btn-ghost" data-act="gym-save-suggest" data-id="' + esc(session.id) + '">Save to Plans</button>';
        html += "</div></div>";
      });

      html += '<div class="card"><div class="row"><h2 style="margin:0">Suggested exercises</h2><button class="btn-text" data-act="gym-view" data-view="library">Library</button></div>';
      html += '<p class="hint" style="margin-top:0">Filtered to your goal and sport. Add one to the current workout or plan.</p>';
      html += suggestedExerciseRows(exercises, draft);
      html += "</div>";
      return html;
    }

    function currentSuggestion(id) {
      const draft = host.getGymDraft();
      return G.suggestedWorkouts({ goal: draft.goal, sport: draft.sport, equipment: draft.equipment }).find((s) => s.id === id);
    }

    function renderSetup() {
      const g = gym();
      const draft = host.getGymDraft();
      let html = top("Build a plan", "Pick a goal, optional sport, days, and equipment.");
      html += '<div class="card"><h2>Goal</h2><div class="chip-wrap">';
      G.GOALS.forEach((goal) => {
        html += '<button type="button" class="chip' + (draft.goal === goal.id ? " on" : "") + '" data-act="gym-draft" data-k="goal" data-v="' + goal.id + '">' + esc(goal.label) + "</button>";
      });
      html += "</div>";
      const meta = G.GOALS.find((x) => x.id === draft.goal);
      if (meta) html += '<p class="hint">' + esc(meta.hint) + "</p>";
      html += sportPicker(draft.sport);
      html += '<h2 style="margin-top:16px">Days per week</h2><div class="segmented">';
      [2, 3, 4, 5, 6].forEach((n) => {
        html += '<button type="button" class="' + (Number(draft.days) === n ? "on" : "") + '" data-act="gym-draft" data-k="days" data-v="' + n + '">' + n + "</button>";
      });
      html += '</div><h2 style="margin-top:16px">Equipment</h2><div class="segmented">';
      G.EQUIPMENT.forEach((eq) => {
        html += '<button type="button" class="' + (draft.equipment === eq.id ? "on" : "") + '" data-act="gym-draft" data-k="equipment" data-v="' + eq.id + '">' + esc(eq.label) + "</button>";
      });
      html += "</div>";
      html += '<button class="btn btn-primary btn-block" style="margin-top:16px" data-act="gym-generate">Generate plan</button>';
      html += '<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="gym-custom-plan">Start a custom plan</button>';
      if (g.plan) html += '<p class="hint">Generating replaces the current weekly plan. Workout history stays.</p>';
      html += "</div>";
      return html;
    }

    function renderPlan() {
      const g = gym();
      const plan = g.plan;
      let html = top("Edit plan", plan ? plan.name : "No plan yet");
      if (!plan) {
        html += '<div class="card"><p class="soft">Create a plan first.</p><button class="btn btn-primary btn-block" data-act="gym-view" data-view="setup">Build a plan</button></div>';
        return html;
      }
      html += '<div class="card"><label class="field">Plan name<input id="gym-plan-name" value="' + esc(plan.name) + '"></label>';
      html += '<div class="btn-row" style="margin-top:10px"><button class="btn btn-ghost" data-act="gym-toggle-plan">' + (plan.active ? "Pause plan" : "Activate plan") + "</button>";
      html += '<button class="btn btn-primary" data-act="gym-save-plan-name">Save plan</button></div></div>';
      (plan.days || []).forEach((d, di) => {
        html += '<div class="card"><div class="row"><h2 style="margin:0">' + esc(d.name) + '</h2><span class="tiny muted">' + G.WEEKDAYS[d.weekday] + "</span></div>";
        html += '<label class="field">Day name<input class="gym-day-name" data-day="' + di + '" value="' + esc(d.name) + '"></label>';
        html += '<label class="field">Weekday<select class="gym-day-wd" data-day="' + di + '">';
        G.WEEKDAYS.forEach((lab, wi) => {
          html += '<option value="' + wi + '"' + (Number(d.weekday) === wi ? " selected" : "") + ">" + lab + "</option>";
        });
        html += "</select></label>";
        (d.exercises || []).forEach((ex, ei) => {
          html += '<div class="gym-edit-ex">';
          html += '<div class="row"><div class="name">' + esc(G.exerciseName(ex.exerciseId, g)) + "</div>" + infoBtn(ex.exerciseId) + "</div>";
          html += '<div class="gym-edit-grid">';
          html += '<label>Sets<input type="number" inputmode="numeric" class="gym-pex" data-day="' + di + '" data-ex="' + ei + '" data-f="sets" value="' + esc(ex.sets) + '"></label>';
          html += '<label>Min<input type="number" inputmode="numeric" class="gym-pex" data-day="' + di + '" data-ex="' + ei + '" data-f="repsMin" value="' + esc(ex.repsMin) + '"></label>';
          html += '<label>Max<input type="number" inputmode="numeric" class="gym-pex" data-day="' + di + '" data-ex="' + ei + '" data-f="repsMax" value="' + esc(ex.repsMax) + '"></label>';
          html += '<label>Rest<input type="number" inputmode="numeric" class="gym-pex" data-day="' + di + '" data-ex="' + ei + '" data-f="restSec" value="' + esc(ex.restSec) + '"></label>';
          html += "</div>";
          if (ex.supersetId) html += '<span class="pill gym-ss-badge">Superset</span>';
          html += '<div class="btn-row"><button class="btn btn-ghost" data-act="gym-swap-plan" data-day="' + di + '" data-ex="' + ei + '">Swap</button>';
          html += '<button class="btn btn-ghost" data-act="gym-ss-plan" data-day="' + di + '" data-ex="' + ei + '">' + (ex.supersetId ? "Unlink superset" : "Superset with next") + "</button>";
          html += '<button class="btn btn-danger" data-act="gym-del-plan-ex" data-day="' + di + '" data-ex="' + ei + '">Remove</button></div></div>';
        });
        html += '<button class="btn btn-outline btn-block" data-act="gym-add-plan-ex" data-day="' + di + '">Add exercise</button></div>';
      });
      html += '<button class="btn btn-ghost btn-block" data-act="gym-add-plan-day">Add a day</button>';
      return html;
    }

    function renderLive() {
      const g = gym();
      const w = g.activeWorkout;
      if (!w) return renderHome();
      const unit = wUnit();
      const small = G.incrementFor(units(), true);
      const big = G.incrementFor(units(), false);
      let html = top(esc(w.name), "Log sets as you go.");
      html += '<div class="gym-live">';
      (w.exercises || []).forEach((ex, ei) => {
        const last = G.lastSession(g, ex.exerciseId, w.id);
        const e1 = bestE1(ex);
        const hits = G.sessionPrHits(g, w).find((h) => h.exerciseId === ex.exerciseId);
        const nudge = G.overloadNudge(ex, ex.plan, units());
        html += '<div class="card gym-ex-card' + (ex.supersetId ? " gym-superset" : "") + '">';
        html += '<div class="row"><h2 style="margin:0">' + esc(ex.name || G.exerciseName(ex.exerciseId, g)) + "</h2>";
        html += '<div class="gym-ex-actions">' + (ex.supersetId ? '<span class="pill gym-ss-badge">Superset</span>' : "") + (hits ? '<span class="pill gym-pr-badge">PR</span>' : "") + infoBtn(ex.exerciseId) + "</div>";
        html += "</div>";
        if (ex.plan) html += '<p class="tiny muted">' + ex.plan.sets + " × " + ex.plan.repsMin + "–" + ex.plan.repsMax + " · rest " + ex.plan.restSec + "s</p>";
        if (last) html += '<p class="tiny muted">Last time: ' + lastSummary(last.block, unit) + "</p>";
        if (ex.notes) html += '<p class="note sage" style="margin-top:8px">' + esc(ex.notes) + "</p>";
        html += '<div class="gym-set-head"><span>Set</span><span>' + unit + '</span><span>Reps</span><span></span></div>';
        (ex.sets || []).forEach((set, si) => {
          html += '<div class="gym-set' + (set.done ? " done" : "") + (set.warmup ? " warmup" : "") + '">';
          html += '<div class="gym-set-n">' + (set.warmup ? "W" : workingIndex(ex, si)) + "</div>";
          html += '<input class="gym-set-w" data-ex="' + ei + '" data-set="' + si + '" type="number" inputmode="decimal" value="' + esc(set.weight) + '" aria-label="Weight set ' + (si + 1) + '">';
          html += '<input class="gym-set-r" data-ex="' + ei + '" data-set="' + si + '" type="number" inputmode="numeric" value="' + esc(set.reps) + '" aria-label="Reps set ' + (si + 1) + '">';
          html += '<button type="button" class="gym-check' + (set.done ? " on" : "") + '" data-act="gym-toggle-set" data-ex="' + ei + '" data-set="' + si + '" aria-label="Complete set ' + (si + 1) + '">' + (set.done ? "✓" : "") + "</button>";
          html += "</div>";
          html += '<div class="gym-inc"><button type="button" data-act="gym-inc" data-ex="' + ei + '" data-set="' + si + '" data-d="-' + big + '">−' + big + "</button>";
          html += '<button type="button" data-act="gym-inc" data-ex="' + ei + '" data-set="' + si + '" data-d="-' + small + '">−' + small + "</button>";
          html += '<button type="button" data-act="gym-inc" data-ex="' + ei + '" data-set="' + si + '" data-d="' + small + '">+' + small + "</button>";
          html += '<button type="button" data-act="gym-inc" data-ex="' + ei + '" data-set="' + si + '" data-d="' + big + '">+' + big + "</button></div>";
        });
        if (e1) html += '<p class="tiny muted">Est. 1RM this session: ' + e1 + " " + unit + "</p>";
        if (nudge) html += '<div class="note sage">' + esc(nudge.message) + "</div>";
        html += '<div class="btn-row" style="margin-top:8px">';
        html += '<button class="btn btn-ghost" data-act="gym-add-set" data-ex="' + ei + '">Add set</button>';
        html += '<button class="btn btn-ghost" data-act="gym-warmup" data-ex="' + ei + '">Warm-up sets</button>';
        html += '<button class="btn btn-ghost" data-act="gym-swap-live" data-ex="' + ei + '">Swap</button>';
        html += "</div>";
        html += '<div class="btn-row" style="margin-top:8px">';
        html += '<button class="btn btn-ghost" data-act="gym-ss-live" data-ex="' + ei + '">' + (ex.supersetId ? "Unlink superset" : "Superset with next") + "</button>";
        html += "</div>";
        html += '<label class="field" style="margin-top:8px">Note for next time<input class="gym-ex-note" data-ex="' + ei + '" value="' + esc(ex.notes || "") + '" placeholder="Seat pin 4, left shoulder tight…"></label>';
        html += '<button class="btn-text" data-act="gym-del-live-ex" data-ex="' + ei + '">Remove exercise</button>';
        html += "</div>";
      });
      html += '<button class="btn btn-outline btn-block" data-act="gym-add-live-ex">Add exercise</button>';
      html += '<div class="card"><h2>Cardio finisher</h2>' + cardioForm("live") + "</div>";
      (w.cardio || []).forEach((c, i) => {
        html += '<div class="card"><div class="row"><div>' + esc(c.activity) + " · " + c.durationMin + " min</div>";
        html += '<button class="btn-text" data-act="gym-del-live-cardio" data-i="' + i + '">Remove</button></div></div>';
      });
      html += '<label class="field">Workout note<textarea id="gym-wo-note" rows="2">' + esc(w.notes || "") + "</textarea></label>";
      html += '<div class="btn-row" style="margin:12px 0 8px"><button class="btn btn-ghost" data-act="gym-discard">Discard</button>';
      html += '<button class="btn btn-primary" data-act="gym-finish">Finish workout</button></div>';
      html += restControls();
      html += '<label class="gym-toggle" style="margin-top:10px"><input type="checkbox" id="gym-wake-live"' + (g.settings.wakeLock !== false ? " checked" : "") + "> Keep screen awake</label>";
      html += "</div>";
      return html;
    }

    function workingIndex(ex, si) {
      let n = 0;
      for (let i = 0; i <= si; i++) {
        if (!(ex.sets[i] && ex.sets[i].warmup)) n += 1;
      }
      return n;
    }

    function bestE1(ex) {
      let best = 0;
      (ex.sets || []).forEach((s) => {
        if (!s.done || s.warmup) return;
        best = Math.max(best, G.epley1rm(s.weight, s.reps));
      });
      return best || "";
    }
    function lastSummary(block, unit) {
      return (block.sets || [])
        .filter((s) => s.done && !s.warmup)
        .map((s) => (s.weight || 0) + unit + "×" + (s.reps || 0))
        .join(", ");
    }

    function restControls() {
      const g = gym();
      const def = (g.settings && g.settings.restDefault) || 90;
      const liveRest = g.rest && g.rest.duration;
      let html = '<div class="card gym-rest-card"><h2>Rest timer</h2><div class="gym-rest-presets">';
      [60, 90, 120, 180].forEach((s) => {
        html += '<button type="button" class="chip' + ((liveRest || def) === s ? " on" : "") + '" data-act="gym-rest-start" data-s="' + s + '">' + s + "s</button>";
      });
      html += "</div>";
      html += '<div class="btn-row"><button class="btn btn-ghost" data-act="gym-rest-pause">' + (g.rest && g.rest.paused ? "Resume" : "Pause") + "</button>";
      html += '<button class="btn btn-ghost" data-act="gym-rest-reset">Reset</button></div>';
      html += '<div class="btn-row" style="margin-top:8px"><button class="btn btn-ghost" data-act="gym-rest-adj" data-d="-15">−15s</button>';
      html += '<button class="btn btn-ghost" data-act="gym-rest-adj" data-d="15">+15s</button>';
      html += '<button class="btn btn-ghost" data-act="gym-rest-stop">Skip</button></div></div>';
      return html;
    }

    function restBanner() {
      const g = gym();
      if (!g.rest || (!g.rest.endsAt && !g.rest.paused)) return "";
      const left = restLeft(g.rest);
      const total = g.rest.duration || 90;
      const pct = total ? Math.max(0, Math.min(100, (left / total) * 100)) : 0;
      return (
        '<div class="gym-rest-banner" id="gym-rest-banner" role="timer">' +
        '<div class="gym-rest-time" id="gym-rest-left">' +
        left +
        "s</div>" +
        '<div class="bar"><span id="gym-rest-bar" style="width:' +
        pct +
        '%"></span></div>' +
        '<div class="gym-rest-actions"><button type="button" data-act="gym-rest-pause">' +
        (g.rest.paused ? "Go" : "Pause") +
        "</button>" +
        '<button type="button" data-act="gym-rest-adj" data-d="-15">−15</button>' +
        '<button type="button" data-act="gym-rest-adj" data-d="15">+15</button>' +
        '<button type="button" data-act="gym-rest-stop">Skip</button></div></div>'
      );
    }

    function restLeft(rest) {
      if (!rest) return 0;
      if (rest.paused) return Math.max(0, Math.ceil((Number(rest.remainingMs) || 0) / 1000));
      return Math.max(0, Math.ceil(((rest.endsAt || 0) - Date.now()) / 1000));
    }

    function renderHistory() {
      const g = gym();
      const list = (g.workouts || []).slice().sort((a, b) => (b.date + (b.endedAt || "")).localeCompare(a.date + (a.endedAt || "")));
      let html = top("History", "Repeat, edit, or delete sessions.");
      if (!list.length) html += '<div class="card"><p class="soft">No workouts logged yet.</p></div>';
      list.forEach((w) => {
        html += '<div class="card">' + historyRow(w);
        html += '<div class="btn-row" style="margin-top:8px"><button class="btn btn-ghost" data-act="gym-repeat" data-id="' + esc(w.id) + '">Repeat</button>';
        html += '<button class="btn btn-ghost" data-act="gym-open-workout" data-id="' + esc(w.id) + '">View</button></div></div>';
      });
      return html;
    }

    function renderWorkout() {
      const g = gym();
      const id = host.getGymFocus();
      const w = (g.workouts || []).find((x) => x.id === id);
      if (!w) return renderHistory();
      const unit = wUnit();
      let html = top(esc(w.name), host.prettyDate(w.date));
      html += '<div class="card"><p class="soft" style="margin:0">Volume ' + C.round1(G.workoutVolume(w)) + " · " + (w.exercises || []).length + " exercises</p>";
      if (w.notes) html += "<p>" + esc(w.notes) + "</p>";
      html += "</div>";
      (w.exercises || []).forEach((ex, ei) => {
        html += '<div class="card"><h2>' + esc(ex.name || G.exerciseName(ex.exerciseId, g)) + "</h2>";
        (ex.sets || []).forEach((s, si) => {
          html += '<div class="gym-set done"><div class="gym-set-n">' + (si + 1) + "</div>";
          html += '<input class="gym-hist-w" data-ex="' + ei + '" data-set="' + si + '" type="number" inputmode="decimal" value="' + esc(s.weight) + '">';
          html += '<input class="gym-hist-r" data-ex="' + ei + '" data-set="' + si + '" type="number" inputmode="numeric" value="' + esc(s.reps) + '">';
          html += '<span class="tiny muted">' + unit + "</span></div>";
        });
        if (ex.notes) html += '<p class="tiny muted">' + esc(ex.notes) + "</p>";
        html += "</div>";
      });
      (w.cardio || []).forEach((c) => {
        html += '<div class="card"><h2>' + esc(c.activity) + "</h2><p class=\"soft\">" + c.durationMin + " min" + (c.distance ? " · " + c.distance : "") + (c.calories ? " · " + c.calories + " kcal" : "") + "</p></div>";
      });
      html += '<button class="btn btn-primary btn-block" data-act="gym-save-hist">Save edits</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="gym-repeat" data-id="' + esc(w.id) + '">Repeat this workout</button>';
      html += '<button class="btn btn-danger btn-block" data-act="gym-del-workout" data-id="' + esc(w.id) + '">Delete workout</button>';
      return html;
    }

    function libraryListHtml() {
      const g = gym();
      const draft = host.getGymDraft();
      const list = G.libraryFiltered({
        gym: g,
        q: draft.q,
        muscle: draft.muscle || "all",
        equipment: draft.libEq || "all",
        goal: draft.libGoal || "all",
        sport: draft.libSport || "all",
      });
      if (!list.length) return '<p class="soft">No matches.</p>';
      return list
        .map((ex) => {
          const why = (draft.libSport && draft.libSport !== "all") || (draft.libGoal && draft.libGoal !== "all") ? G.whyFor(ex.id, { goal: draft.libGoal, sport: draft.libSport }) : "";
          return (
            '<div class="gym-lib-row"><div><div class="name">' +
            esc(ex.name) +
            '</div><div class="meta">' +
            esc(ex.muscle) +
            " · " +
            esc(ex.equipment) +
            "</div>" +
            (why ? '<div class="why">' + esc(why) + "</div>" : "") +
            "</div>" +
            infoBtn(ex.id) +
            '<button class="btn btn-ghost" data-act="gym-lib-pick" data-id="' +
            esc(ex.id) +
            '">' +
            (host.getGymPickMode() ? "Choose" : "Use") +
            "</button></div>"
          );
        })
        .join("");
    }

    function renderLibrary() {
      let html = top("Exercise library", "Search by muscle, equipment, goal, or sport.");
      const draft = host.getGymDraft();
      html += '<div class="search-box">' + host.icon("search") + '<input type="search" id="gym-lib-q" placeholder="Search exercises…" value="' + esc(draft.q || "") + '"></div>';
      html += '<div class="chip-wrap" style="margin-top:10px"><button class="chip' + (!draft.muscle || draft.muscle === "all" ? " on" : "") + '" data-act="gym-lib-muscle" data-v="all">All</button>';
      G.MUSCLES.forEach((m) => {
        html += '<button class="chip' + (draft.muscle === m ? " on" : "") + '" data-act="gym-lib-muscle" data-v="' + esc(m) + '">' + esc(m) + "</button>";
      });
      html += '</div><div class="segmented" style="margin:10px 0">';
      [["all", "Any"], ["gym", "Gym"], ["dumbbells", "Dumbbells"], ["home", "Home"]].forEach((pair) => {
        html += '<button class="' + ((draft.libEq || "all") === pair[0] ? "on" : "") + '" data-act="gym-lib-eq" data-v="' + pair[0] + '">' + pair[1] + "</button>";
      });
      html += '</div><div class="chip-wrap"><button class="chip' + (!draft.libGoal || draft.libGoal === "all" ? " on" : "") + '" data-act="gym-lib-goal" data-v="all">Any goal</button>';
      G.GOALS.forEach((goal) => {
        html += '<button class="chip' + (draft.libGoal === goal.id ? " on" : "") + '" data-act="gym-lib-goal" data-v="' + goal.id + '">' + esc(goal.label) + "</button>";
      });
      html += '</div><div class="chip-wrap" style="margin-top:8px"><button class="chip' + (!draft.libSport || draft.libSport === "all" ? " on" : "") + '" data-act="gym-lib-sport" data-v="all">Any sport</button>';
      G.SPORTS.forEach((sport) => {
        html += '<button class="chip' + (draft.libSport === sport.id ? " on" : "") + '" data-act="gym-lib-sport" data-v="' + sport.id + '">' + esc(sport.label) + "</button>";
      });
      html += "</div>";
      html += '<div class="card" id="gym-lib-list" style="margin-top:10px">' + libraryListHtml() + "</div>";
      html += '<div class="card"><h2>Custom exercise</h2><label class="field">Name<input id="gym-custom-name" placeholder="e.g. Meadows row"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="gym-add-custom-ex">Save custom exercise</button></div>';
      return html;
    }

    function renderGoals() {
      const g = gym();
      let html = top("Strength goals", "Track a target weight or reps.");
      html += '<div class="card"><h2>Add a goal</h2>';
      html += '<label class="field">Lift<select id="gym-goal-ex">';
      G.KEY_LIFTS.forEach((k) => {
        html += '<option value="' + k.id + '">' + esc(k.name) + "</option>";
      });
      G.allExercises(g).forEach((ex) => {
        if (G.KEY_LIFTS.some((k) => k.id === ex.id)) return;
        html += '<option value="' + esc(ex.id) + '">' + esc(ex.name) + "</option>";
      });
      html += "</select></label>";
      html += '<div class="grid-2"><label class="field">Target ' + wUnit() + '<input id="gym-goal-w" type="number" inputmode="decimal"></label>';
      html += '<label class="field">Target reps<input id="gym-goal-r" type="number" inputmode="numeric"></label></div>';
      html += '<button class="btn btn-primary btn-block" data-act="gym-add-goal">Save goal</button></div>';
      (g.strengthGoals || []).forEach((goal) => {
        html += '<div class="card">' + goalRow(goal);
        html += '<button class="btn btn-danger btn-block" data-act="gym-del-goal" data-id="' + esc(goal.id) + '">Remove goal</button></div>';
      });
      return html;
    }

    function renderMeasures() {
      const g = gym();
      const unit = lUnit();
      const list = (g.measurements || []).slice().sort((a, b) => b.date.localeCompare(a.date));
      let html = top("Measurements", "Optional tape checks, in " + unit + ".");
      html += '<div class="card"><label class="field">Date<input id="gym-m-date" type="date" value="' + C.localISODate() + '"></label>';
      html += '<div class="grid-2">';
      G.MEASURE_FIELDS.forEach((f) => {
        html += '<label class="field">' + f.label + " (" + unit + ')<input id="gym-m-' + f.id + '" type="number" inputmode="decimal"></label>';
      });
      html += '</div><button class="btn btn-primary btn-block" data-act="gym-save-measure">Save measurements</button></div>';
      if (list.length >= 2) html += '<div class="card"><h2>Waist trend</h2>' + measureChart(list.slice().reverse(), "waist") + "</div>";
      list.forEach((m) => {
        html += '<div class="card"><div class="row"><strong>' + host.prettyDate(m.date) + '</strong><button class="btn-text" data-act="gym-del-measure" data-date="' + esc(m.date) + '">Delete</button></div>';
        html += '<p class="soft" style="margin:6px 0 0">' + G.MEASURE_FIELDS.map((f) => (m[f.id] != null && m[f.id] !== "" ? f.label + " " + m[f.id] : "")).filter(Boolean).join(" · ") + "</p></div>";
      });
      html += '<p class="hint">Scale weight stays on the Weight tab. These tape checks sit beside it.</p>';
      return html;
    }

    function measureChart(sorted, field) {
      const pts = sorted.filter((m) => m[field] != null && m[field] !== "");
      if (pts.length < 2) return '<p class="soft">Log two waist checks to draw a trend.</p>';
      const w = 360, h = 140, pad = 24;
      const vals = pts.map((x) => Number(x[field]));
      let min = Math.min.apply(null, vals);
      let max = Math.max.apply(null, vals);
      const span = Math.max(1, max - min);
      min -= span * 0.15;
      max += span * 0.15;
      const xAt = (i) => pad + (i * (w - pad * 2)) / (pts.length - 1);
      const yAt = (v) => 12 + (1 - (v - min) / (max - min)) * (h - 28);
      let d = "";
      pts.forEach((pt, i) => {
        d += (i ? "L" : "M") + xAt(i).toFixed(1) + " " + yAt(pt[field]).toFixed(1) + " ";
      });
      return '<svg class="chart" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Waist trend"><path d="' + d + '" fill="none" stroke="var(--accent)" stroke-width="2.4"/></svg>';
    }

    function renderPlates() {
      const draft = host.getGymDraft();
      const unit = wUnit();
      const bar = draft.bar != null && draft.bar !== "" ? draft.bar : barWeight();
      const target = draft.plateTarget || "";
      const result = target ? G.plateCalc(target, bar, units()) : null;
      let html = top("Plate calculator", "See the plates for each side.");
      html += '<div class="card"><div class="grid-2">';
      html += '<label class="field">Target (' + unit + ')<input id="gym-plate-target" type="number" inputmode="decimal" value="' + esc(target) + '"></label>';
      html += '<label class="field">Bar (' + unit + ')<input id="gym-plate-bar" type="number" inputmode="decimal" value="' + esc(bar) + '"></label></div>';
      html += '<button class="btn btn-primary btn-block" data-act="gym-calc-plates">Calculate</button></div>';
      if (result) {
        html += '<div class="card"><h2>' + (result.ok ? "Load " + result.loadable + " " + unit : "Check the math") + "</h2>";
        if (result.error) html += '<p class="note">' + esc(result.error) + "</p>";
        html += '<div class="gym-barbell" aria-hidden="true"><span class="gym-sleeve"></span>';
        (result.perSide || []).forEach((p) => {
          for (let i = 0; i < p.count; i++) html += '<span class="gym-plate p' + String(p.plate).replace(".", "_") + '">' + p.plate + "</span>";
        });
        html += '<span class="gym-collar"></span><span class="gym-shaft"></span></div>';
        html += "<p>" + esc(G.formatPlates(result, unit) || "Bar only") + "</p>";
        html += '<p class="tiny muted">Bar ' + result.bar + " " + unit + (result.leftover ? " · leftover " + result.leftover + " " + unit + " per side" : "") + "</p></div>";
      }
      return html;
    }

    function cardioForm(kind) {
      let html = '<label class="field">Activity<select id="gym-cardio-act">';
      G.CARDIO_ACTIVITIES.forEach((a) => {
        html += "<option>" + esc(a) + "</option>";
      });
      html += '</select></label><div class="grid-2">';
      html += '<label class="field">Minutes<input id="gym-cardio-min" type="number" inputmode="decimal" value="15"></label>';
      html += '<label class="field">Distance<input id="gym-cardio-dist" type="number" inputmode="decimal" placeholder="Optional"></label></div>';
      html += '<div class="grid-2"><label class="field">Calories<input id="gym-cardio-kcal" type="number" inputmode="numeric" placeholder="Optional"></label>';
      html += '<label class="field">Note<input id="gym-cardio-note" type="text"></label></div>';
      html += '<button class="btn btn-primary btn-block" data-act="gym-add-cardio" data-kind="' + kind + '">Log cardio</button>';
      return html;
    }

    function renderCardio() {
      const g = gym();
      let html = top("Cardio", "Standalone sessions, or add a finisher during a workout.");
      html += '<div class="card">' + cardioForm("solo") + "</div>";
      const rows = (g.cardio || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      rows.forEach((c) => {
        html += '<div class="card"><div class="row"><div><div class="name">' + esc(c.activity) + '</div><div class="meta">' + host.prettyDate(c.date) + " · " + c.durationMin + " min</div></div>";
        html += '<button class="btn-text" data-act="gym-del-cardio" data-id="' + esc(c.id) + '">Delete</button></div></div>';
      });
      return html;
    }

    function renderSettings() {
      const g = gym();
      const s = g.settings;
      const bump = s.trainingBump || {};
      let html = top("Gym settings", "Rest timer, bar weight, and training-day macros.");
      html += '<div class="card"><h2>Rest timer</h2>';
      html += '<label class="field">Default rest (seconds)<input id="gym-rest-def" type="number" inputmode="numeric" value="' + esc(s.restDefault) + '"></label>';
      html += '<label class="gym-toggle"><input type="checkbox" id="gym-rest-sound"' + (s.restSound !== false ? " checked" : "") + "> Chime when rest ends</label>";
      html += '<label class="gym-toggle"><input type="checkbox" id="gym-rest-vib"' + (s.restVibrate !== false ? " checked" : "") + "> Vibrate when rest ends</label>";
      html += '<label class="gym-toggle"><input type="checkbox" id="gym-rest-notify"' + (s.restNotify !== false ? " checked" : "") + "> Notify when rest ends (even if the screen is off)</label>";
      html += '<label class="field">Default bar (' + wUnit() + ')<input id="gym-bar" type="number" inputmode="decimal" value="' + esc(barWeight()) + '"></label>';
      html += '<label class="gym-toggle"><input type="checkbox" id="gym-wake-set"' + (s.wakeLock !== false ? " checked" : "") + "> Keep screen awake during workouts</label>";
      html += '<button class="btn btn-primary btn-block" data-act="gym-save-settings">Save settings</button></div>';
      html += '<div class="card"><h2>Training-day macros</h2>';
      html += '<p class="hint" style="margin-top:0">Off by default. When on, Today uses these extras on days you train or have a session scheduled.</p>';
      html += '<label class="gym-toggle"><input type="checkbox" id="gym-bump-on"' + (bump.enabled ? " checked" : "") + "> Add a training-day bump</label>";
      html += '<div class="grid-2"><label class="field">Calories<input id="gym-bump-kcal" type="number" value="' + esc(bump.kcal) + '"></label>';
      html += '<label class="field">Protein (g)<input id="gym-bump-p" type="number" value="' + esc(bump.protein) + '"></label>';
      html += '<label class="field">Carbs (g)<input id="gym-bump-c" type="number" value="' + esc(bump.carbs) + '"></label>';
      html += '<label class="field">Fat (g)<input id="gym-bump-f" type="number" value="' + esc(bump.fat) + '"></label></div>';
      html += '<button class="btn btn-ghost btn-block" data-act="gym-save-settings">Save bump</button></div>';
      return html;
    }

    function renderFormSheet() {
      const sheet = host.getSheet() || {};
      const form = G.formFor(sheet.exerciseId, gym());
      let html = '<div class="gym-form-sheet">';
      html += "<h2>" + esc(form.name) + "</h2>";
      html += '<div class="gym-muscle-pills"><span class="pill">' + esc(form.muscle) + "</span>";
      (form.secondary || []).forEach((m) => {
        html += '<span class="pill muted-pill">' + esc(m) + "</span>";
      });
      html += "</div>";
      html += '<p class="tiny muted">' + (form.equipment ? esc(form.equipment) : "Form cues") + "</p>";
      if (form.why) html += '<div class="gym-form-block"><div class="lbl">Why it helps</div><p>' + esc(form.why) + "</p></div>";
      html += '<div class="gym-form-block"><div class="lbl">Setup</div><p>' + esc(form.setup) + "</p></div>";
      html += '<div class="gym-form-block"><div class="lbl">Cue</div><p>' + esc(form.cue) + "</p></div>";
      html += '<div class="gym-form-block avoid"><div class="lbl">Avoid</div><p>' + esc(form.avoid) + "</p></div>";
      html += "</div>";
      return html;
    }

    function renderSwapSheet() {
      const sheet = host.getSheet();
      const g = gym();
      const eq = (g.plan && g.plan.equipment) || "gym";
      const list = G.swapsFor(sheet.exerciseId, eq, g);
      let html = "<h2>Swap exercise</h2><p class=\"hint\" style=\"margin-top:0\">Same pattern, different tool. Your plan stays intact.</p>";
      if (!list.length) html += '<p class="soft">No close swaps in the library. Pick from the full list.</p>';
      list.forEach((ex) => {
        html += '<button class="food-row" data-act="gym-confirm-swap" data-id="' + esc(ex.id) + '"><div class="name">' + esc(ex.name) + '</div><div class="meta">' + esc(ex.equipment) + "</div></button>";
      });
      html += '<button class="btn btn-ghost btn-block" data-act="gym-swap-library">Browse library</button>';
      return html;
    }

    function weekStartISO(iso) {
      return C.addDaysISO(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));
    }

    function renderBjj() {
      const B = root.PPBjj;
      const g = gym();
      const bjj = (B && B.migrateBjj(g.bjj)) || g.bjj || {};
      g.bjj = bjj;
      const iso = C.localISODate();
      const load = B ? B.weeklyLoad(g, weekStartISO(iso)) : { total: 0, recovery: "Ready", gymSessions: 0, matSessions: 0 };
      let html = top("BJJ", "Strength blocks, partner drills, and mat sessions.");
      html += gymNav();
      html += '<div class="card"><h2>This week’s load</h2>';
      html += '<div class="stat-grid"><div class="stat"><div class="lbl">Load</div><div class="val">' + load.total + '</div></div>';
      html += '<div class="stat"><div class="lbl">Gym</div><div class="val">' + load.gymSessions + '</div></div>';
      html += '<div class="stat"><div class="lbl">Mat</div><div class="val">' + load.matSessions + '</div></div>';
      html += '<div class="stat"><div class="lbl">Recovery</div><div class="val" style="font-size:0.95rem">' + esc(load.recovery) + "</div></div></div>";
      html += '<p class="tiny muted">Mat sessions count toward weekly training load and recovery, along with lifting.</p></div>';

      html += '<div class="card"><h2>Mat days</h2><p class="hint" style="margin-top:0">Mark the days you train BJJ. Lifting days are placed around them.</p><div class="chip-wrap">';
      G.WEEKDAYS.forEach((lab, i) => {
        const on = (bjj.matDays || []).indexOf(i) >= 0;
        html += '<button type="button" class="chip' + (on ? " on" : "") + '" data-act="bjj-mat-day" data-d="' + i + '">' + lab + "</button>";
      });
      html += "</div></div>";

      html += '<div class="card"><h2>Programs</h2>';
      (B ? B.PROGRAMS : []).forEach((p) => {
        html += '<div class="gym-plan-day"><div><div class="name">' + esc(p.name) + '</div><div class="meta">' + p.weeks + " weeks · " + esc(p.hint) + "</div></div>";
        html += '<button class="btn btn-ghost" data-act="bjj-start-program" data-id="' + esc(p.id) + '">Use</button></div>';
      });
      if (bjj.programId) {
        html += '<p class="tiny muted">Current block: ' + esc((B.programById(bjj.programId) || {}).name || bjj.programId) + " · week " + ((bjj.weekIndex || 0) + 1) + "</p>";
        html += '<button class="btn btn-outline btn-block" data-act="bjj-next-week">Next week of this block</button>';
      }
      html += "</div>";

      html += '<div class="card"><h2>Partner drills</h2>';
      html += '<p class="hint" style="margin-top:0">Two people, each with their own load. Scale yourself and your partner separately.</p>';
      html += '<div class="grid-2"><label class="field">Your scale<input id="bjj-self-scale" type="number" inputmode="decimal" value="' + esc(bjj.selfScale || 1) + '"></label>';
      html += '<label class="field">Partner scale<input id="bjj-partner-scale" type="number" inputmode="decimal" value="' + esc(bjj.partnerScale || 1) + '"></label></div>';
      html += '<label class="field">Partner name<input id="bjj-partner-name" type="text" value="' + esc(bjj.partnerName || "Partner") + '"></label>';
      (B ? B.PARTNER_DRILLS : []).forEach((d) => {
        html += '<div class="gym-plan-day"><div><div class="name">' + esc(d.name) + '</div><div class="meta">' + esc(d.hint) + "</div></div>" + infoBtn(d.exerciseId) + "</div>";
      });
      html += '<button class="btn btn-primary btn-block" data-act="bjj-start-partner">Start partner workout</button></div>';

      html += '<div class="card"><div class="row"><h2 style="margin:0">Mat sessions</h2><button class="btn-text" data-act="gym-view" data-view="mat">Log</button></div>';
      const mats = (g.matSessions || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
      if (!mats.length) html += '<div class="gym-empty"><strong>No mat sessions yet</strong><p>Log class, open mat, or drilling with rounds and intensity.</p></div>';
      mats.forEach((s) => {
        html += '<div class="gym-plan-day"><div><div class="name">' + esc(s.kind) + " · " + s.durationMin + " min</div>";
        html += '<div class="meta">' + host.prettyDate(s.date) + " · " + s.rounds + " rounds · intensity " + s.intensity + "</div></div>";
        html += '<button class="btn-text" data-act="bjj-del-mat" data-id="' + esc(s.id) + '">Delete</button></div>';
      });
      html += '<button class="btn btn-outline btn-block" data-act="gym-view" data-view="mat">Log a mat session</button></div>';
      return html;
    }

    function renderMatLog() {
      const iso = C.localISODate();
      let html = top("Log mat session", "Class, open mat, or drilling.");
      html += '<div class="card">';
      html += '<label class="field">Date<input id="mat-date" type="date" value="' + iso + '"></label>';
      html += '<label class="field">Type<select id="mat-kind"><option value="class">Class</option><option value="open">Open mat</option><option value="drilling">Drilling</option></select></label>';
      html += '<div class="grid-2"><label class="field">Minutes<input id="mat-min" type="number" inputmode="numeric" value="60"></label>';
      html += '<label class="field">Rounds rolled<input id="mat-rounds" type="number" inputmode="numeric" value="5"></label></div>';
      html += '<label class="field">Intensity (1–10)<input id="mat-int" type="number" inputmode="numeric" min="1" max="10" value="6"></label>';
      html += '<label class="field">Techniques worked<input id="mat-tech" type="text" placeholder="Knee cut, collar drag…"></label>';
      html += '<label class="field">Notes<textarea id="mat-notes" rows="3" placeholder="How the rounds felt"></textarea></label>';
      html += '<button class="btn btn-primary btn-block" data-act="bjj-save-mat">Save mat session</button></div>';
      return html;
    }

    function render() {
      const v = view();
      if (v === "setup") return renderSetup();
      if (v === "suggested") return renderSuggested();
      if (v === "plan") return renderPlan();
      if (v === "live") return renderLive();
      if (v === "history") return renderHistory();
      if (v === "workout") return renderWorkout();
      if (v === "summary") return renderSummary();
      if (v === "trends") return renderTrends();
      if (v === "library") return renderLibrary();
      if (v === "goals") return renderGoals();
      if (v === "measures") return renderMeasures();
      if (v === "plates") return renderPlates();
      if (v === "cardio") return renderCardio();
      if (v === "settings") return renderSettings();
      if (v === "bjj") return renderBjj();
      if (v === "mat") return renderMatLog();
      if (coach() && (v === "coach" || v === "coach-setup" || v === "coach-review" || v === "coach-checkin")) {
        host.setTab("coach");
        if (host.setCoachView) host.setCoachView(v === "coach" ? "home" : v.replace("coach-", ""));
        return coach().render(v);
      }
      return renderHome();
    }

    function planDayById(id) {
      const plan = gym().plan;
      return plan && (plan.days || []).find((d) => d.id === id);
    }

    function readLiveInputs() {
      const w = gym().activeWorkout;
      if (!w) return;
      document.querySelectorAll(".gym-set-w").forEach((el) => {
        const ex = w.exercises[Number(el.getAttribute("data-ex"))];
        const set = ex && ex.sets[Number(el.getAttribute("data-set"))];
        if (set) set.weight = el.value === "" ? "" : Number(el.value);
      });
      document.querySelectorAll(".gym-set-r").forEach((el) => {
        const ex = w.exercises[Number(el.getAttribute("data-ex"))];
        const set = ex && ex.sets[Number(el.getAttribute("data-set"))];
        if (set) set.reps = el.value === "" ? "" : Number(el.value);
      });
      document.querySelectorAll(".gym-ex-note").forEach((el) => {
        const ex = w.exercises[Number(el.getAttribute("data-ex"))];
        if (ex) ex.notes = el.value;
      });
      const note = document.getElementById("gym-wo-note");
      if (note) w.notes = note.value;
    }

    function notifyRest(action) {
      const g = gym();
      if (root.PPRestNotify) root.PPRestNotify.syncFromRest(g.rest, g.settings, action).catch(function () {});
    }

    function startRest(sec) {
      const g = gym();
      const n = Math.max(5, Number(sec) || g.settings.restDefault || 90);
      g.rest = { endsAt: Date.now() + n * 1000, duration: n, paused: false, remainingMs: n * 1000, chimed: false };
      save();
      host.startRestLoop();
      notifyRest();
    }

    function stopRestLoop() {
      if (host.stopRestLoop) host.stopRestLoop();
    }

    function beep() {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = 880;
        g.gain.value = 0.05;
        o.connect(g);
        g.connect(ctx.destination);
        o.start();
        setTimeout(() => {
          o.stop();
          ctx.close();
        }, 180);
      } catch (err) {}
    }

    function tickRest() {
      const g = gym();
      if (!g.rest) return false;
      if (g.rest.paused) return true;
      if (!g.rest.endsAt) return false;
      const left = restLeft(g.rest);
      const el = document.getElementById("gym-rest-left");
      const bar = document.getElementById("gym-rest-bar");
      if (el) el.textContent = left + "s";
      if (bar) bar.style.width = (g.rest.duration ? (left / g.rest.duration) * 100 : 0) + "%";
      if (left <= 0 && !g.rest.chimed) {
        g.rest.chimed = true;
        if (g.settings.restVibrate !== false && navigator.vibrate) {
          try { navigator.vibrate([80, 40, 80]); } catch (err) {}
        }
        if (g.settings.restSound !== false) beep();
        host.toast("Rest done.");
        g.rest = null;
        save();
        notifyRest("stop");
        stopRestLoop();
        host.render();
        return false;
      }
      return left > 0;
    }

    function handle(act, el) {
      const g = gym();
      const draft = host.getGymDraft();
      if (coach() && String(act || "").indexOf("coach-") === 0) return coach().handle(act, el);
      if (act === "goto-gym") {
        host.setTab("gym");
        setView("home");
        host.render();
        return true;
      }
      if (act === "goto-coach") {
        host.setTab("coach");
        if (host.setCoachView) host.setCoachView("home");
        host.render();
        return true;
      }
      if (act === "goto-weight") {
        host.setTab("weight");
        host.render();
        return true;
      }
      if (act === "gym-form") {
        if (view() === "live") readLiveInputs();
        host.showSheet({ type: "gym-form", exerciseId: el.getAttribute("data-id") });
        return true;
      }
      if (act === "gym-view") {
        const next = el.getAttribute("data-view") || "home";
        if (next === "coach" || next === "coach-setup" || next === "coach-review" || next === "coach-checkin") {
          host.setTab("coach");
          if (host.setCoachView) host.setCoachView(next === "coach" ? "home" : next.replace("coach-", ""));
          host.render();
          return true;
        }
        setView(next);
        host.render();
        return true;
      }
      if (act === "bjj-mat-day") {
        const B = root.PPBjj;
        g.bjj = B ? B.migrateBjj(g.bjj) : g.bjj || {};
        const d = Number(el.getAttribute("data-d"));
        const list = (g.bjj.matDays || []).slice();
        const i = list.indexOf(d);
        if (i >= 0) list.splice(i, 1);
        else list.push(d);
        g.bjj.matDays = list.sort((a, b) => a - b);
        save();
        host.render();
        return true;
      }
      if (act === "bjj-start-program") {
        const B = root.PPBjj;
        if (!B) return true;
        g.bjj = B.migrateBjj(g.bjj);
        g.bjj.programId = el.getAttribute("data-id");
        g.bjj.weekIndex = 0;
        g.plan = B.generateProgram({
          programId: g.bjj.programId,
          weekIndex: 0,
          matDays: g.bjj.matDays,
          equipment: g.settings.lastEquipment || "gym",
          today: C.localISODate(),
        });
        g.settings.lastSport = "bjj";
        save();
        setView("plan");
        host.toast("BJJ block is on your weekly plan.");
        host.render();
        return true;
      }
      if (act === "bjj-next-week") {
        const B = root.PPBjj;
        if (!B || !g.bjj || !g.bjj.programId) return true;
        const prog = B.programById(g.bjj.programId);
        g.bjj.weekIndex = Math.min((prog && prog.weeks ? prog.weeks : 8) - 1, (g.bjj.weekIndex || 0) + 1);
        g.plan = B.generateProgram({
          programId: g.bjj.programId,
          weekIndex: g.bjj.weekIndex,
          matDays: g.bjj.matDays,
          equipment: g.settings.lastEquipment || "gym",
          today: C.localISODate(),
        });
        save();
        host.toast("Week " + (g.bjj.weekIndex + 1) + " is ready.");
        host.render();
        return true;
      }
      if (act === "bjj-start-partner") {
        const B = root.PPBjj;
        if (!B) return true;
        g.bjj = B.migrateBjj(g.bjj);
        const selfEl = document.getElementById("bjj-self-scale");
        const partEl = document.getElementById("bjj-partner-scale");
        const nameEl = document.getElementById("bjj-partner-name");
        if (selfEl) g.bjj.selfScale = Number(selfEl.value) || 1;
        if (partEl) g.bjj.partnerScale = Number(partEl.value) || 1;
        if (nameEl) g.bjj.partnerName = nameEl.value || "Partner";
        const day = B.partnerWorkout({
          selfScale: g.bjj.selfScale,
          partnerScale: g.bjj.partnerScale,
          partnerName: g.bjj.partnerName,
          equipment: "home",
        });
        host.getState().gym = G.startWorkoutFromPlan(g, day, C.localISODate(), units());
        const live = gym().activeWorkout;
        if (live) {
          live.name = "Partner drills with " + g.bjj.partnerName;
          live.notes = "Your scale " + g.bjj.selfScale + " · " + g.bjj.partnerName + " scale " + g.bjj.partnerScale;
          (live.exercises || []).forEach((ex) => {
            (ex.sets || []).forEach((s) => {
              if (s.weight) s.weight = B.scaleLoad(s.weight, g.bjj.selfScale);
            });
          });
        }
        save();
        setView("live");
        host.render();
        return true;
      }
      if (act === "bjj-save-mat") {
        const B = root.PPBjj;
        if (!B) return true;
        B.logMatSession(g, {
          date: (document.getElementById("mat-date") || {}).value || C.localISODate(),
          kind: (document.getElementById("mat-kind") || {}).value,
          durationMin: (document.getElementById("mat-min") || {}).value,
          rounds: (document.getElementById("mat-rounds") || {}).value,
          intensity: (document.getElementById("mat-int") || {}).value,
          techniques: (document.getElementById("mat-tech") || {}).value,
          notes: (document.getElementById("mat-notes") || {}).value,
        });
        save();
        setView("bjj");
        host.toast("Mat session logged.");
        host.render();
        return true;
      }
      if (act === "bjj-del-mat") {
        g.matSessions = (g.matSessions || []).filter((s) => s.id !== el.getAttribute("data-id"));
        save();
        host.render();
        return true;
      }
      if (act === "gym-draft") {
        draft[el.getAttribute("data-k")] = el.getAttribute("data-v");
        if (el.getAttribute("data-k") === "days") draft.days = Number(draft.days);
        persistFocus(draft);
        save();
        host.render();
        return true;
      }
      if (act === "gym-generate") {
        g.plan = G.generatePlan({ goal: draft.goal, sport: draft.sport, daysPerWeek: draft.days, equipment: draft.equipment, today: C.localISODate() });
        persistFocus(draft);
        save();
        setView("plan");
        host.toast("Plan ready. Edit anything you like.");
        host.render();
        return true;
      }
      if (act === "gym-custom-plan") {
        g.plan = G.emptyCustomPlan({ daysPerWeek: draft.days, goal: draft.goal, sport: draft.sport, equipment: draft.equipment, today: C.localISODate() });
        persistFocus(draft);
        save();
        setView("plan");
        host.render();
        return true;
      }
      if (act === "gym-toggle-plan") {
        if (g.plan) g.plan.active = !g.plan.active;
        save();
        host.render();
        return true;
      }
      if (act === "gym-save-plan-name") {
        const inp = document.getElementById("gym-plan-name");
        if (g.plan && inp) g.plan.name = inp.value.trim() || g.plan.name;
        document.querySelectorAll(".gym-day-name").forEach((n) => {
          const d = g.plan.days[Number(n.getAttribute("data-day"))];
          if (d) d.name = n.value.trim() || d.name;
        });
        document.querySelectorAll(".gym-day-wd").forEach((n) => {
          const d = g.plan.days[Number(n.getAttribute("data-day"))];
          if (d) d.weekday = Number(n.value);
        });
        handle("gym-save-plan-fields");
        save();
        host.toast("Plan saved.");
        host.render();
        return true;
      }
      if (act === "gym-add-plan-day") {
        if (!g.plan) return true;
        g.plan.days.push({ id: G.uid("gd"), name: "Day " + (g.plan.days.length + 1), weekday: 1, exercises: [] });
        g.plan.daysPerWeek = g.plan.days.length;
        save();
        host.render();
        return true;
      }
      if (act === "gym-add-plan-ex") {
        host.setGymPickMode({ kind: "plan", day: Number(el.getAttribute("data-day")) });
        draft.q = "";
        draft.libGoal = "all";
        draft.libSport = "all";
        setView("library");
        host.render();
        return true;
      }
      if (act === "gym-del-plan-ex") {
        const d = g.plan && g.plan.days[Number(el.getAttribute("data-day"))];
        if (d) d.exercises.splice(Number(el.getAttribute("data-ex")), 1);
        save();
        host.render();
        return true;
      }
      if (act === "gym-swap-plan") {
        const d = g.plan && g.plan.days[Number(el.getAttribute("data-day"))];
        const ex = d && d.exercises[Number(el.getAttribute("data-ex"))];
        if (!ex) return true;
        host.showSheet({ type: "gym-swap", where: "plan", day: Number(el.getAttribute("data-day")), ex: Number(el.getAttribute("data-ex")), exerciseId: ex.exerciseId });
        return true;
      }
      if (act === "gym-start-planned") {
        const day = G.plannedDayFor(g.plan, C.localISODate());
        if (!day) {
          host.toast("No session scheduled today.");
          return true;
        }
        host.getState().gym = G.startWorkoutFromPlan(g, day, C.localISODate(), units());
        save();
        host.setTab("gym");
        setView("live");
        host.render();
        return true;
      }
      if (act === "gym-start-day") {
        const day = planDayById(el.getAttribute("data-id"));
        if (!day) return true;
        host.getState().gym = G.startWorkoutFromPlan(g, day, C.localISODate(), units());
        save();
        setView("live");
        host.render();
        return true;
      }
      if (act === "gym-start-empty") {
        g.activeWorkout = G.startEmptyWorkout(C.localISODate());
        save();
        host.setTab("gym");
        setView("live");
        host.render();
        return true;
      }
      if (act === "gym-resume") {
        host.setTab("gym");
        setView("live");
        host.render();
        return true;
      }
      if (act === "gym-toggle-set") {
        readLiveInputs();
        const w = g.activeWorkout;
        const ex = w && w.exercises[Number(el.getAttribute("data-ex"))];
        const set = ex && ex.sets[Number(el.getAttribute("data-set"))];
        if (!set) return true;
        set.done = !set.done;
        if (set.done) startRest((ex.plan && ex.plan.restSec) || g.settings.restDefault || 90);
        save();
        host.render();
        return true;
      }
      if (act === "gym-inc") {
        readLiveInputs();
        const w = g.activeWorkout;
        const ex = w && w.exercises[Number(el.getAttribute("data-ex"))];
        const set = ex && ex.sets[Number(el.getAttribute("data-set"))];
        if (!set) return true;
        const delta = Number(el.getAttribute("data-d")) || 0;
        set.weight = Math.max(0, C.round1((Number(set.weight) || 0) + delta));
        save();
        const inp = document.querySelector('.gym-set-w[data-ex="' + el.getAttribute("data-ex") + '"][data-set="' + el.getAttribute("data-set") + '"]');
        if (inp) inp.value = set.weight;
        return true;
      }
      if (act === "gym-add-set") {
        readLiveInputs();
        const ex = g.activeWorkout && g.activeWorkout.exercises[Number(el.getAttribute("data-ex"))];
        if (ex) {
          const working = (ex.sets || []).filter((s) => !s.warmup);
          const prev = working[working.length - 1] || ex.sets[ex.sets.length - 1] || { weight: "", reps: "" };
          ex.sets.push({ weight: prev.weight, reps: prev.reps, done: false });
        }
        save();
        host.render();
        return true;
      }
      if (act === "gym-warmup") {
        readLiveInputs();
        const ex = g.activeWorkout && g.activeWorkout.exercises[Number(el.getAttribute("data-ex"))];
        if (ex) G.addWarmupSets(ex, units(), barWeight());
        save();
        host.toast("Warm-up sets added.");
        host.render();
        return true;
      }
      if (act === "gym-ss-live") {
        readLiveInputs();
        const i = Number(el.getAttribute("data-ex"));
        const list = g.activeWorkout && g.activeWorkout.exercises;
        if (!list || !list[i]) return true;
        if (list[i].supersetId) G.clearSuperset(list, i);
        else if (!list[i + 1]) {
          host.toast("Add another exercise below to make a superset.");
          return true;
        } else G.pairSuperset(list, i);
        save();
        host.render();
        return true;
      }
      if (act === "gym-ss-plan") {
        const d = g.plan && g.plan.days[Number(el.getAttribute("data-day"))];
        const i = Number(el.getAttribute("data-ex"));
        if (!d || !d.exercises[i]) return true;
        if (d.exercises[i].supersetId) G.clearSuperset(d.exercises, i);
        else if (!d.exercises[i + 1]) {
          host.toast("Add another exercise below to make a superset.");
          return true;
        } else G.pairSuperset(d.exercises, i);
        save();
        host.render();
        return true;
      }
      if (act === "gym-add-live-ex") {
        readLiveInputs();
        host.setGymPickMode({ kind: "live" });
        draft.q = "";
        draft.libGoal = "all";
        draft.libSport = "all";
        setView("library");
        host.render();
        return true;
      }
      if (act === "gym-del-live-ex") {
        readLiveInputs();
        if (g.activeWorkout) g.activeWorkout.exercises.splice(Number(el.getAttribute("data-ex")), 1);
        save();
        host.render();
        return true;
      }
      if (act === "gym-swap-live") {
        readLiveInputs();
        const ex = g.activeWorkout && g.activeWorkout.exercises[Number(el.getAttribute("data-ex"))];
        if (!ex) return true;
        host.showSheet({ type: "gym-swap", where: "live", ex: Number(el.getAttribute("data-ex")), exerciseId: ex.exerciseId });
        return true;
      }
      if (act === "gym-confirm-swap") {
        const sheet = host.getSheet();
        const newId = el.getAttribute("data-id");
        if (sheet.where === "plan") {
          const d = g.plan.days[sheet.day];
          if (d && d.exercises[sheet.ex]) d.exercises[sheet.ex].exerciseId = newId;
        } else if (sheet.where === "live" && g.activeWorkout) {
          const block = g.activeWorkout.exercises[sheet.ex];
          if (block) G.swapExercise(g.activeWorkout, block.id, newId, g);
        }
        save();
        host.dismissSheet();
        host.render();
        return true;
      }
      if (act === "gym-swap-library") {
        const sheet = host.getSheet();
        host.setGymPickMode({ kind: "swap", sheet: sheet });
        host.dismissSheet();
        draft.q = "";
        draft.libGoal = "all";
        draft.libSport = "all";
        setView("library");
        host.render();
        return true;
      }
      if (act === "gym-lib-muscle") {
        draft.muscle = el.getAttribute("data-v");
        host.render();
        return true;
      }
      if (act === "gym-lib-eq") {
        draft.libEq = el.getAttribute("data-v");
        host.render();
        return true;
      }
      if (act === "gym-lib-goal") {
        draft.libGoal = el.getAttribute("data-v");
        host.render();
        return true;
      }
      if (act === "gym-lib-sport") {
        draft.libSport = el.getAttribute("data-v");
        if (draft.libSport && draft.libSport !== "all") {
          draft.sport = draft.libSport;
          persistFocus(draft);
          save();
        }
        host.render();
        return true;
      }
      if (act === "gym-start-suggest") {
        const session = currentSuggestion(el.getAttribute("data-id"));
        if (!session) return true;
        persistFocus(draft);
        host.getState().gym = G.startWorkoutFromPlan(g, G.suggestionAsDay(session), C.localISODate(), units());
        save();
        setView("live");
        host.render();
        return true;
      }
      if (act === "gym-save-suggest") {
        const session = currentSuggestion(el.getAttribute("data-id"));
        if (!session) return true;
        persistFocus(draft);
        host.getState().gym = G.saveSuggestionToPlan(g, session, { today: C.localISODate(), goal: draft.goal, sport: draft.sport, equipment: draft.equipment });
        save();
        setView("plan");
        host.toast("Saved to your plan.");
        host.render();
        return true;
      }
      if (act === "gym-suggest-add") {
        const id = el.getAttribute("data-id");
        if (g.activeWorkout) {
          G.addExerciseToWorkout(g, g.activeWorkout, id, 3);
          save();
          setView("live");
          host.toast("Added to current workout.");
          host.render();
          return true;
        }
        if (g.plan && g.plan.days && g.plan.days.length) {
          const day = g.plan.days[0];
          day.exercises = day.exercises || [];
          day.exercises.push({ id: G.uid("ge"), exerciseId: id, sets: 3, repsMin: 8, repsMax: 12, restSec: g.settings.restDefault || 90 });
          save();
          host.toast("Added to " + day.name + ".");
          host.render();
          return true;
        }
        g.activeWorkout = G.startEmptyWorkout(C.localISODate());
        G.addExerciseToWorkout(g, g.activeWorkout, id, 3);
        save();
        setView("live");
        host.toast("Started a workout with " + G.exerciseName(id, g) + ".");
        host.render();
        return true;
      }
      if (act === "gym-lib-pick") {
        const id = el.getAttribute("data-id");
        const pick = host.getGymPickMode();
        if (pick && pick.kind === "coach" && coach() && coach().applyCoachSwap(id)) return true;
        if (pick && pick.kind === "plan" && g.plan) {
          const d = g.plan.days[pick.day];
          if (d) d.exercises.push({ id: G.uid("ge"), exerciseId: id, sets: 3, repsMin: 8, repsMax: 12, restSec: g.settings.restDefault || 90 });
          host.setGymPickMode(null);
          save();
          setView("plan");
          host.render();
          return true;
        }
        if (pick && pick.kind === "live" && g.activeWorkout) {
          G.addExerciseToWorkout(g, g.activeWorkout, id, 3);
          host.setGymPickMode(null);
          save();
          setView("live");
          host.render();
          return true;
        }
        if (pick && pick.kind === "swap" && pick.sheet) {
          const sheet = pick.sheet;
          if (sheet.where === "plan") {
            const d = g.plan.days[sheet.day];
            if (d && d.exercises[sheet.ex]) d.exercises[sheet.ex].exerciseId = id;
            setView("plan");
          } else if (sheet.where === "live" && g.activeWorkout) {
            const block = g.activeWorkout.exercises[sheet.ex];
            if (block) G.swapExercise(g.activeWorkout, block.id, id, g);
            setView("live");
          }
          host.setGymPickMode(null);
          save();
          host.render();
          return true;
        }
        if (g.activeWorkout) {
          G.addExerciseToWorkout(g, g.activeWorkout, id, 3);
          save();
          setView("live");
          host.toast("Added to current workout.");
          host.render();
          return true;
        }
        host.toast(G.exerciseName(id, g));
        return true;
      }
      if (act === "gym-add-custom-ex") {
        const nameEl = document.getElementById("gym-custom-name");
        const name = nameEl && nameEl.value.trim();
        if (!name) {
          host.toast("Name the exercise.");
          return true;
        }
        const ex = { id: G.uid("cx"), name: name, muscle: "Full body", equipment: "bodyweight", swap: "custom", kind: "compound" };
        g.customExercises.push(ex);
        save();
        host.toast("Saved " + name);
        host.render();
        return true;
      }
      if (act === "gym-finish") {
        readLiveInputs();
        if (!g.activeWorkout) return true;
        const result = G.finishWorkout(g, g.activeWorkout);
        host.getState().gym = result.gym;
        if (coach()) coach().afterWorkout(result.workout);
        save();
        host.setGymFocus(result.workout.id);
        setView("summary");
        const prn = (result.prs || []).length;
        host.toast(prn ? "Workout saved · " + prn + " PR" + (prn === 1 ? "" : "s") : "Workout saved.");
        stopRestLoop();
        notifyRest("finish");
        releaseWakeLock();
        host.render();
        return true;
      }
      if (act === "gym-discard") {
        if (!confirm("Discard this workout?")) return true;
        g.activeWorkout = null;
        g.rest = null;
        stopRestLoop();
        notifyRest("discard");
        releaseWakeLock();
        save();
        setView("home");
        host.render();
        return true;
      }
      if (act === "gym-open-workout") {
        host.setGymFocus(el.getAttribute("data-id"));
        setView("workout");
        host.render();
        return true;
      }
      if (act === "gym-repeat") {
        const src = (g.workouts || []).find((w) => w.id === el.getAttribute("data-id"));
        if (!src) return true;
        g.activeWorkout = G.repeatWorkout(g, src, C.localISODate());
        save();
        setView("live");
        host.render();
        return true;
      }
      if (act === "gym-save-hist") {
        const w = (g.workouts || []).find((x) => x.id === host.getGymFocus());
        if (!w) return true;
        document.querySelectorAll(".gym-hist-w").forEach((inp) => {
          const ex = w.exercises[Number(inp.getAttribute("data-ex"))];
          const set = ex && ex.sets[Number(inp.getAttribute("data-set"))];
          if (set) set.weight = inp.value === "" ? "" : Number(inp.value);
        });
        document.querySelectorAll(".gym-hist-r").forEach((inp) => {
          const ex = w.exercises[Number(inp.getAttribute("data-ex"))];
          const set = ex && ex.sets[Number(inp.getAttribute("data-set"))];
          if (set) {
            set.reps = inp.value === "" ? "" : Number(inp.value);
            set.done = true;
          }
        });
        g.prs = G.computePrs(g);
        save();
        host.toast("Workout updated.");
        host.render();
        return true;
      }
      if (act === "gym-del-workout") {
        if (!confirm("Delete this workout?")) return true;
        g.workouts = (g.workouts || []).filter((w) => w.id !== el.getAttribute("data-id"));
        g.prs = G.computePrs(g);
        save();
        setView("history");
        host.render();
        return true;
      }
      if (act === "gym-add-goal") {
        const ex = document.getElementById("gym-goal-ex");
        const tw = document.getElementById("gym-goal-w");
        const tr = document.getElementById("gym-goal-r");
        const targetWeight = tw && tw.value !== "" ? Number(tw.value) : null;
        const targetReps = tr && tr.value !== "" ? Number(tr.value) : null;
        if (!targetWeight && !targetReps) {
          host.toast("Enter a target weight or reps.");
          return true;
        }
        g.strengthGoals.push({
          id: G.uid("gg"),
          exerciseId: ex ? ex.value : "bench",
          targetWeight: targetWeight,
          targetReps: targetReps,
          createdOn: C.localISODate(),
          completedOn: null,
        });
        save();
        host.render();
        return true;
      }
      if (act === "gym-del-goal") {
        g.strengthGoals = g.strengthGoals.filter((x) => x.id !== el.getAttribute("data-id"));
        save();
        host.render();
        return true;
      }
      if (act === "gym-save-measure") {
        const dateEl = document.getElementById("gym-m-date");
        const rec = { date: (dateEl && dateEl.value) || C.localISODate() };
        let any = false;
        G.MEASURE_FIELDS.forEach((f) => {
          const inp = document.getElementById("gym-m-" + f.id);
          if (inp && inp.value !== "") {
            rec[f.id] = Number(inp.value);
            any = true;
          }
        });
        if (!any) {
          host.toast("Enter at least one measurement.");
          return true;
        }
        g.measurements = (g.measurements || []).filter((m) => m.date !== rec.date).concat([rec]);
        save();
        host.toast("Measurements saved.");
        host.render();
        return true;
      }
      if (act === "gym-del-measure") {
        g.measurements = g.measurements.filter((m) => m.date !== el.getAttribute("data-date"));
        save();
        host.render();
        return true;
      }
      if (act === "gym-calc-plates") {
        const t = document.getElementById("gym-plate-target");
        const b = document.getElementById("gym-plate-bar");
        draft.plateTarget = t ? t.value : "";
        draft.bar = b ? b.value : "";
        if (b && b.value !== "") {
          g.settings.barWeight = Number(b.value);
          save();
        }
        host.render();
        return true;
      }
      if (act === "gym-add-cardio") {
        const kind = el.getAttribute("data-kind");
        const rec = {
          id: G.uid("gc"),
          date: C.localISODate(),
          activity: (document.getElementById("gym-cardio-act") || {}).value || "Walk",
          durationMin: Number((document.getElementById("gym-cardio-min") || {}).value) || 0,
          distance: (document.getElementById("gym-cardio-dist") || {}).value || "",
          calories: (document.getElementById("gym-cardio-kcal") || {}).value || "",
          notes: (document.getElementById("gym-cardio-note") || {}).value || "",
        };
        if (!rec.durationMin) {
          host.toast("Enter minutes.");
          return true;
        }
        if (kind === "live" && g.activeWorkout) {
          readLiveInputs();
          g.activeWorkout.cardio = g.activeWorkout.cardio || [];
          g.activeWorkout.cardio.push(rec);
        } else {
          g.cardio.push(rec);
        }
        save();
        host.toast("Cardio logged.");
        host.render();
        return true;
      }
      if (act === "gym-del-live-cardio") {
        readLiveInputs();
        if (g.activeWorkout) g.activeWorkout.cardio.splice(Number(el.getAttribute("data-i")), 1);
        save();
        host.render();
        return true;
      }
      if (act === "gym-del-cardio") {
        g.cardio = g.cardio.filter((c) => c.id !== el.getAttribute("data-id"));
        save();
        host.render();
        return true;
      }
      if (act === "gym-save-settings") {
        const def = document.getElementById("gym-rest-def");
        const sound = document.getElementById("gym-rest-sound");
        const vib = document.getElementById("gym-rest-vib");
        const notify = document.getElementById("gym-rest-notify");
        const bar = document.getElementById("gym-bar");
        if (def) g.settings.restDefault = Math.max(15, Number(def.value) || 90);
        if (sound) g.settings.restSound = !!sound.checked;
        if (vib) g.settings.restVibrate = !!vib.checked;
        if (notify) g.settings.restNotify = !!notify.checked;
        if (bar && bar.value !== "") g.settings.barWeight = Number(bar.value);
        const wake = document.getElementById("gym-wake-set");
        if (wake) g.settings.wakeLock = !!wake.checked;
        const on = document.getElementById("gym-bump-on");
        g.settings.trainingBump = {
          enabled: !!(on && on.checked),
          kcal: Number((document.getElementById("gym-bump-kcal") || {}).value) || 0,
          protein: Number((document.getElementById("gym-bump-p") || {}).value) || 0,
          carbs: Number((document.getElementById("gym-bump-c") || {}).value) || 0,
          fat: Number((document.getElementById("gym-bump-f") || {}).value) || 0,
        };
        save();
        host.toast("Gym settings saved.");
        host.render();
        return true;
      }
      if (act === "gym-rest-start") {
        startRest(el.getAttribute("data-s"));
        host.render();
        return true;
      }
      if (act === "gym-rest-adj") {
        if (!g.rest) return true;
        const delta = Number(el.getAttribute("data-d") || 0) * 1000;
        if (g.rest.paused) g.rest.remainingMs = Math.max(5000, (Number(g.rest.remainingMs) || 0) + delta);
        else g.rest.endsAt += delta;
        g.rest.duration = Math.max(5, (g.rest.duration || 90) + Number(el.getAttribute("data-d") || 0));
        save();
        notifyRest();
        host.render();
        return true;
      }
      if (act === "gym-rest-pause") {
        if (!g.rest) return true;
        if (g.rest.paused) {
          g.rest.endsAt = Date.now() + (Number(g.rest.remainingMs) || 0);
          g.rest.paused = false;
          host.startRestLoop();
          notifyRest();
        } else {
          g.rest.remainingMs = Math.max(0, (g.rest.endsAt || 0) - Date.now());
          g.rest.paused = true;
          notifyRest("pause");
        }
        save();
        host.render();
        return true;
      }
      if (act === "gym-rest-reset") {
        startRest((g.rest && g.rest.duration) || g.settings.restDefault || 90);
        host.render();
        return true;
      }
      if (act === "gym-rest-stop") {
        g.rest = null;
        stopRestLoop();
        notifyRest("skip");
        save();
        host.render();
        return true;
      }
      if (act === "gym-save-plan-fields") {
        document.querySelectorAll(".gym-pex").forEach((inp) => {
          const d = g.plan && g.plan.days[Number(inp.getAttribute("data-day"))];
          const ex = d && d.exercises[Number(inp.getAttribute("data-ex"))];
          if (ex) ex[inp.getAttribute("data-f")] = Number(inp.value) || 0;
        });
        save();
        return true;
      }
      return false;
    }

    let wakeLock = null;
    let wakeBound = false;

    function releaseWakeLock() {
      if (wakeLock && wakeLock.release) {
        try { wakeLock.release(); } catch (err) {}
      }
      wakeLock = null;
    }

    function syncWakeLock() {
      const g = gym();
      const want = g.settings.wakeLock !== false && !!(g.activeWorkout || g.rest);
      if (!want) {
        releaseWakeLock();
        return;
      }
      if (!navigator.wakeLock || !navigator.wakeLock.request) return;
      if (wakeLock) return;
      navigator.wakeLock.request("screen").then((lock) => {
        wakeLock = lock;
        if (lock && lock.addEventListener) {
          lock.addEventListener("release", () => {
            if (wakeLock === lock) wakeLock = null;
          });
        }
      }).catch(() => {});
    }

    function bindWakeLock() {
      if (wakeBound) return;
      wakeBound = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") syncWakeLock();
      });
    }

    function bind() {
      bindWakeLock();
      syncWakeLock();
      const wakeLive = document.getElementById("gym-wake-live");
      if (wakeLive) {
        wakeLive.addEventListener("change", () => {
          gym().settings.wakeLock = !!wakeLive.checked;
          save();
          syncWakeLock();
        });
      }
      const trend = document.getElementById("gym-trend-ex");
      if (trend) {
        trend.addEventListener("change", () => {
          host.getGymDraft().trendEx = trend.value;
          host.render();
        });
      }
      const q = document.getElementById("gym-lib-q");
      if (q) {
        q.addEventListener("input", () => {
          host.getGymDraft().q = q.value;
          const box = document.getElementById("gym-lib-list");
          if (!box) return;
          box.innerHTML = libraryListHtml();
          box.querySelectorAll("[data-act]").forEach((btn) => {
            btn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              handle(btn.getAttribute("data-act"), btn);
            });
          });
        });
      }
      let saveTimer = 0;
      document.querySelectorAll(".gym-set-w, .gym-set-r, .gym-ex-note, #gym-wo-note").forEach((inp) => {
        const persist = () => {
          readLiveInputs();
          save();
        };
        inp.addEventListener("input", () => {
          readLiveInputs();
          clearTimeout(saveTimer);
          saveTimer = setTimeout(persist, 250);
        });
        inp.addEventListener("change", persist);
      });
      document.querySelectorAll(".gym-pex").forEach((inp) => {
        inp.addEventListener("change", () => handle("gym-save-plan-fields", inp));
      });
      if (coach()) coach().bind();
    }

    return {
      render: render,
      renderCoach: renderCoach,
      handle: handle,
      bind: bind,
      todayCard: todayCard,
      restBanner: restBanner,
      tickRest: tickRest,
      startRest: startRest,
      renderSwapSheet: renderSwapSheet,
      renderFormSheet: renderFormSheet,
      readLiveInputs: readLiveInputs,
      syncWakeLock: syncWakeLock,
    };
  }

  root.PPGymUI = { attach: attach };
})(typeof globalThis !== "undefined" ? globalThis : this);
