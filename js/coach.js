/* Prep & Progress — offline personal coach.
   Setup, periodized routines, today's pick, missed-day handling, and weekly adaptation.
   Rule-based so it works with no API key. Gemini is optional and never required. */
(function (root) {
  const C = root.PPCalc;
  const G = () => root.PPGym;
  const B = () => root.PPBjj;

  const GOALS = [
    { id: "cut", label: "Fat loss / cut", hint: "Keep muscle while the scale trends down." },
    { id: "bulk", label: "Muscle gain", hint: "Hypertrophy volume with room to recover." },
    { id: "strength", label: "Strength", hint: "Heavier compounds and longer rest." },
    { id: "recomp", label: "Body recomp", hint: "A mix of strength and muscle work." },
    { id: "athletic", label: "Athletic / sport", hint: "Power, carries, and a bigger gas tank." },
  ];
  const EXPERIENCE = [
    { id: "beginner", label: "Beginner", hint: "New to structured lifting, or coming back after a long break." },
    { id: "intermediate", label: "Intermediate", hint: "You know the main lifts and train most weeks." },
    { id: "advanced", label: "Advanced", hint: "Years of consistent training and you recover well." },
  ];
  const SESSION_LENGTHS = [
    { id: 30, label: "30 min" },
    { id: 45, label: "45 min" },
    { id: 60, label: "60 min" },
    { id: 75, label: "75+ min" },
  ];
  const INJURIES = [
    { id: "shoulder", label: "Shoulder" },
    { id: "knee", label: "Knee" },
    { id: "lower-back", label: "Lower back" },
    { id: "neck", label: "Neck" },
    { id: "wrist", label: "Wrist / grip" },
    { id: "hip", label: "Hip" },
    { id: "elbow", label: "Elbow" },
  ];
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const WEEKDAY_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const HEAVY_LEG = {
    squat: 1, "front-squat": 1, deadlift: 1, rdl: 1, "good-morning": 1, lunge: 1, "db-lunge": 1,
    "jump-squat": 1, "box-jump": 1, nordic: 1, zercher: 1, hack: 1, "leg-press": 1,
  };
  const HEAVY_GRIP = {
    farmer: 1, "towel-pullup": 1, "dead-hang": 1, "partner-carry": 1, ruck: 1, suitcase: 1, "oh-carry": 1,
  };
  const INJURY_SWAPS = {
    shoulder: {
      bench: ["machine-chest", "pushup", "db-bench"],
      "incline-bb": ["incline-db", "machine-chest", "pushup"],
      "incline-db": ["machine-chest", "pushup"],
      ohp: ["machine-ohp", "lat-raise", "prone-y"],
      "db-ohp": ["lat-raise", "prone-y", "machine-ohp"],
      arnold: ["lat-raise", "prone-y"],
      dip: ["pushup", "machine-chest"],
      "close-bench": ["tri-pushdown", "diamond-pushup"],
      skull: ["tri-pushdown", "diamond-pushup"],
      pullup: ["lat-pulldown", "inverted-row"],
      chinup: ["lat-pulldown", "inverted-row"],
      "towel-pullup": ["lat-pulldown", "inverted-row"],
      "pike-pushup": ["prone-y", "lat-raise"],
    },
    knee: {
      squat: ["leg-press", "goblet", "glute-bridge"],
      "front-squat": ["goblet", "leg-press", "glute-bridge"],
      goblet: ["glute-bridge", "leg-press"],
      lunge: ["glute-bridge", "hip-thrust", "step-up"],
      "db-lunge": ["glute-bridge", "hip-thrust"],
      "rev-lunge": ["glute-bridge", "step-up"],
      "split-squat": ["glute-bridge", "step-up"],
      "jump-squat": ["glute-bridge", "hip-thrust"],
      "box-jump": ["glute-bridge"],
      "leg-ext": ["glute-bridge"],
      nordic: ["leg-curl", "glute-bridge"],
      "bw-squat": ["glute-bridge"],
      zercher: ["goblet", "glute-bridge"],
      hack: ["leg-press", "glute-bridge"],
    },
    "lower-back": {
      deadlift: ["hip-thrust", "glute-bridge", "db-rdl"],
      rdl: ["db-rdl", "glute-bridge", "hip-thrust"],
      "good-morning": ["glute-bridge", "hip-thrust"],
      "bb-row": ["db-row", "machine-row", "cable-row"],
      squat: ["goblet", "leg-press", "glute-bridge"],
      "kb-swing": ["glute-bridge", "hip-thrust"],
      superman: ["bird-dog", "dead-bug"],
    },
    neck: {
      "neck-4way": ["face-pull", "prone-y", "dead-bug"],
      "neck-iso": ["face-pull", "prone-y"],
      "db-shrug": ["face-pull", "prone-y"],
    },
    wrist: {
      "towel-pullup": ["lat-pulldown", "inverted-row"],
      "dead-hang": ["scap-pull", "inverted-row"],
      farmer: ["suitcase", "goblet"],
      "wrist-curl": ["hammer"],
      pullup: ["lat-pulldown", "inverted-row"],
      "partner-carry": ["goblet"],
    },
    hip: {
      squat: ["goblet", "leg-press", "glute-bridge"],
      lunge: ["step-up", "glute-bridge"],
      "db-lunge": ["step-up", "glute-bridge"],
      "split-squat": ["step-up", "glute-bridge"],
      "hip-9090": ["glute-bridge", "dead-bug"],
    },
    elbow: {
      skull: ["tri-pushdown", "diamond-pushup"],
      "close-bench": ["db-bench", "pushup"],
      "bb-curl": ["db-curl", "hammer"],
      dip: ["pushup", "tri-pushdown"],
      "oh-tri": ["tri-pushdown"],
    },
  };
  const PRE_MAT_SWAPS = {
    squat: ["goblet", "split-squat", "glute-bridge"],
    "front-squat": ["goblet", "split-squat"],
    deadlift: ["db-rdl", "hip-thrust", "glute-bridge"],
    rdl: ["db-rdl", "glute-bridge"],
    lunge: ["split-squat", "glute-bridge"],
    "db-lunge": ["split-squat", "glute-bridge"],
    zercher: ["goblet", "hip-thrust"],
    farmer: ["suitcase", "plank"],
    "towel-pullup": ["face-pull", "inverted-row"],
    "dead-hang": ["scap-pull", "face-pull"],
    nordic: ["glute-bridge", "sl-rdl"],
    "jump-squat": ["glute-bridge"],
    "box-jump": ["glute-bridge"],
  };
  const VOLUME_ACCESSORY = {
    chest: ["pushup", "db-bench", "machine-chest"],
    back: ["inverted-row", "db-row", "face-pull"],
    shoulders: ["lat-raise", "prone-y", "face-pull"],
    arms: ["db-curl", "tri-pushdown", "hammer"],
    quads: ["goblet", "split-squat", "bw-squat"],
    hamstrings: ["db-rdl", "glute-bridge", "sl-rdl"],
    glutes: ["glute-bridge", "hip-thrust", "db-hip-thrust"],
    core: ["dead-bug", "plank", "side-plank"],
  };
  const DEFAULT_LOAD_LB = {
    beginner: { bench: 65, squat: 75, deadlift: 95, ohp: 45, rdl: 75, row: 50, curl: 15, raise: 8 },
    intermediate: { bench: 115, squat: 155, deadlift: 185, ohp: 75, rdl: 135, row: 95, curl: 25, raise: 12 },
    advanced: { bench: 165, squat: 225, deadlift: 275, ohp: 105, rdl: 185, row: 135, curl: 35, raise: 18 },
  };

  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }
  function round1(n) {
    if (C && C.round1) return C.round1(n);
    return Math.round((Number(n) + Number.EPSILON) * 10) / 10;
  }
  function uid(prefix) {
    if (G() && G().uid) return G().uid(prefix);
    return (prefix || "c") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function todayISO(iso) {
    if (iso) return iso;
    return C && C.localISODate ? C.localISODate() : "2026-12-29";
  }
  function addDays(iso, n) {
    if (C && C.addDaysISO) return C.addDaysISO(iso, n);
    const d = new Date(iso + "T12:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function weekdayOf(iso) {
    if (G() && G().weekdayOf) return G().weekdayOf(iso);
    return new Date(String(iso) + "T12:00:00").getDay();
  }
  function weekStartISO(iso) {
    const wd = weekdayOf(iso);
    const back = (wd + 6) % 7;
    return addDays(iso, -back);
  }
  function uniq(list) {
    const out = [];
    (list || []).forEach((x) => {
      if (out.indexOf(x) < 0) out.push(x);
    });
    return out;
  }
  function unitsOf(profile) {
    return profile && profile.units === "metric" ? "metric" : "us";
  }
  function lbOf(profile, val) {
    const n = Number(val);
    if (!isFinite(n)) return 0;
    if (profile && profile.units === "metric" && C && C.kgToLb) return C.kgToLb(n);
    return n;
  }

  function defaultSettings() {
    return {
      primaryGoal: "recomp",
      secondaryGoal: "",
      experience: "intermediate",
      daysPerWeek: 4,
      weekdays: [1, 2, 4, 5],
      matDays: [],
      sessionMin: 60,
      equipment: "gym",
      injuries: [],
      targetDate: "",
      targetEvent: "",
      sport: "",
    };
  }

  function defaultCoach() {
    return {
      setupComplete: false,
      settings: defaultSettings(),
      draft: null,
      routine: null,
      pendingRoutine: null,
      history: [],
      lastCheckInWeek: "",
      lastAdaptedWorkoutId: "",
      pendingNutrition: null,
      weeklySummary: null,
      geminiNote: "",
      dismissedSuggestions: [],
      updatedAt: "",
    };
  }

  function migrateCoach(raw) {
    const blank = defaultCoach();
    const c = raw && typeof raw === "object" ? raw : blank;
    if (!raw || typeof raw !== "object") return blank;
    Object.keys(blank).forEach((k) => {
      if (c[k] == null) c[k] = blank[k];
    });
    c.settings = Object.assign(defaultSettings(), c.settings || {});
    c.settings.weekdays = Array.isArray(c.settings.weekdays)
      ? uniq(c.settings.weekdays.map(Number).filter((d) => d >= 0 && d <= 6)).sort((a, b) => a - b)
      : defaultSettings().weekdays.slice();
    c.settings.matDays = Array.isArray(c.settings.matDays)
      ? uniq(c.settings.matDays.map(Number).filter((d) => d >= 0 && d <= 6)).sort((a, b) => a - b)
      : [];
    c.settings.injuries = Array.isArray(c.settings.injuries) ? c.settings.injuries.filter(Boolean) : [];
    c.settings.daysPerWeek = clamp(c.settings.weekdays.length || Number(c.settings.daysPerWeek) || 4, 1, 6);
    c.settings.sessionMin = [30, 45, 60, 75].indexOf(Number(c.settings.sessionMin)) >= 0 ? Number(c.settings.sessionMin) : 60;
    if (!GOALS.some((g) => g.id === c.settings.primaryGoal)) c.settings.primaryGoal = "recomp";
    if (c.settings.secondaryGoal && !GOALS.some((g) => g.id === c.settings.secondaryGoal)) c.settings.secondaryGoal = "";
    if (!EXPERIENCE.some((e) => e.id === c.settings.experience)) c.settings.experience = "intermediate";
    c.history = Array.isArray(c.history) ? c.history : [];
    c.dismissedSuggestions = Array.isArray(c.dismissedSuggestions) ? c.dismissedSuggestions.filter(Boolean) : [];
    c.setupComplete = !!c.setupComplete;
    return c;
  }

  function restDaysOf(settings) {
    const used = {};
    ((settings && settings.weekdays) || []).forEach((d) => {
      used[Number(d)] = true;
    });
    ((settings && settings.matDays) || []).forEach((d) => {
      used[Number(d)] = true;
    });
    const rest = [];
    for (let d = 0; d < 7; d++) if (!used[d]) rest.push(d);
    return rest;
  }

  function dayKind(settings, weekday) {
    const gymDay = ((settings && settings.weekdays) || []).indexOf(Number(weekday)) >= 0;
    const matDay = ((settings && settings.matDays) || []).indexOf(Number(weekday)) >= 0;
    if (gymDay && matDay) return "both";
    if (gymDay) return "gym";
    if (matDay) return "mat";
    return "rest";
  }

  function goalFromProfile(profile) {
    if (!profile) return "recomp";
    const w = lbOf(profile, profile.weight);
    const g = lbOf(profile, profile.goalWeight);
    if (!w || !g) return "recomp";
    const dir = C && C.directionOf ? C.directionOf(w, g) : w > g + 0.25 ? "lose" : w < g - 0.25 ? "gain" : "maintain";
    if (dir === "lose") return "cut";
    if (dir === "gain") return "bulk";
    return "recomp";
  }

  function prefillSettings(state) {
    const s = state || {};
    const gym = (G() && G().migrateGym ? G().migrateGym(s.gym) : s.gym) || {};
    const settings = gym.settings || {};
    const bjj = gym.bjj || {};
    const profile = s.profile || {};
    const sport = settings.lastSport || "";
    const hasBjj = sport === "bjj" || !!(bjj.programId) || ((gym.matSessions || []).length > 0);
    const matDays = hasBjj && Array.isArray(bjj.matDays) ? bjj.matDays.map(Number) : [];
    const days = clamp(Number(settings.lastDays) || 4, 2, 6);
    const weekdays = pickWeekdays(days, matDays, []);
    return {
      primaryGoal: settings.lastGoal && GOALS.some((g) => g.id === settings.lastGoal) ? settings.lastGoal : goalFromProfile(profile),
      secondaryGoal: "",
      experience: "intermediate",
      daysPerWeek: days,
      weekdays: weekdays,
      matDays: matDays.slice(),
      sessionMin: 60,
      equipment: settings.lastEquipment || "gym",
      injuries: [],
      targetDate: profile.goalDate || "",
      targetEvent: "",
      sport: sport,
    };
  }

  function pickWeekdays(days, matDays, preferred) {
    const n = clamp(Number(days) || 3, 1, 6);
    const mats = {};
    (matDays || []).forEach((d) => {
      mats[Number(d)] = true;
    });
    const pref = uniq((preferred || []).map(Number).filter((d) => d >= 0 && d <= 6));
    if (pref.length === n) return pref.slice().sort((a, b) => a - b);
    const open = [];
    const fallback = G() && G().weekdaysFor ? G().weekdaysFor(n) : [1, 3, 5, 2, 4, 6].slice(0, n);
    fallback.forEach((d) => {
      if (!mats[d] && open.indexOf(d) < 0) open.push(d);
    });
    for (let d = 0; d < 7 && open.length < n; d++) {
      if (!mats[d] && open.indexOf(d) < 0) open.push(d);
    }
    for (let d = 0; d < 7 && open.length < n; d++) {
      if (open.indexOf(d) < 0) open.push(d);
    }
    return open.slice(0, n).sort((a, b) => a - b);
  }

  function schemeFor(goal, kind, experience) {
    const gym = G();
    if (gym) {
      if (goal === "strength") sch = kind === "compound" ? { sets: 5, repsMin: 3, repsMax: 5, restSec: 180 } : { sets: 3, repsMin: 6, repsMax: 8, restSec: 120 };
      else if (goal === "cut") sch = kind === "compound" ? { sets: 3, repsMin: 8, repsMax: 12, restSec: 75 } : { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 };
      else if (goal === "bulk") sch = kind === "compound" ? { sets: 4, repsMin: 6, repsMax: 10, restSec: 120 } : { sets: 3, repsMin: 10, repsMax: 12, restSec: 75 };
      else if (goal === "athletic") sch = kind === "compound" ? { sets: 4, repsMin: 5, repsMax: 8, restSec: 120 } : { sets: 3, repsMin: 8, repsMax: 12, restSec: 60 };
      else sch = kind === "compound" ? { sets: 4, repsMin: 6, repsMax: 10, restSec: 120 } : { sets: 3, repsMin: 10, repsMax: 12, restSec: 75 };
    } else {
      sch = { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 };
    }
    if (experience === "beginner") {
      sch = Object.assign({}, sch, { sets: Math.max(2, sch.sets - 1), repsMin: sch.repsMin + 1, repsMax: sch.repsMax + 1 });
    } else if (experience === "advanced" && kind === "compound") {
      sch = Object.assign({}, sch, { sets: sch.sets + 1 });
    }
    return sch;
  }

  function findEx(id, gym) {
    return G() && G().findExercise ? G().findExercise(id, gym) : null;
  }
  function equipOk(ex, equipment) {
    if (!ex) return false;
    if (G() && G().equipmentOk) return G().equipmentOk(ex, equipment);
    return true;
  }

  function swapForInjury(exerciseId, injuries, equipment, gym) {
    let id = exerciseId;
    (injuries || []).forEach((inj) => {
      const map = INJURY_SWAPS[inj] || {};
      const options = map[id];
      if (!options) return;
      for (let i = 0; i < options.length; i++) {
        const ex = findEx(options[i], gym);
        if (ex && equipOk(ex, equipment)) {
          id = options[i];
          return;
        }
      }
      if (options[0] && findEx(options[0], gym)) id = options[0];
    });
    return id;
  }

  function swapPreMat(exerciseId, equipment, gym) {
    const options = PRE_MAT_SWAPS[exerciseId];
    if (!options) return exerciseId;
    for (let i = 0; i < options.length; i++) {
      const ex = findEx(options[i], gym);
      if (ex && equipOk(ex, equipment)) return options[i];
    }
    return options[0] || exerciseId;
  }

  function isHeavyLegOrGrip(id) {
    return !!(HEAVY_LEG[id] || HEAVY_GRIP[id]);
  }

  function refreshRoutineWeights(routine, gym, profile, settings) {
    if (!routine) return routine;
    const units = unitsOf(profile);
    const exp = (settings && settings.experience) || routine.experience || "intermediate";
    (routine.weeks || []).forEach((week) => {
      (week.days || []).forEach((day) => {
        (day.exercises || []).forEach((ex) => {
          ex.targetWeight = seedWeight(gym, ex.exerciseId, ex.repsMax, profile, exp, units);
        });
      });
    });
    return routine;
  }

  function rebuildFromSettings(gym, settings, profile, today) {
    const routine = generateRoutine({ settings: settings, gym: gym, profile: profile, today: today });
    refreshRoutineWeights(routine, gym, profile, settings);
    return routine;
  }

  function addAccessory(routine, exerciseId, gym, profile, settings) {
    const week = currentWeekOf(routine);
    if (!week || !week.days || !week.days.length) return routine;
    const has = week.days.some((d) => (d.exercises || []).some((ex) => ex.exerciseId === exerciseId));
    if (has) return routine;
    const day = week.days[week.days.length - 1];
    const units = unitsOf(profile);
    day.exercises.push({
      id: uid("ge"),
      exerciseId: exerciseId,
      sets: 2,
      repsMin: 8,
      repsMax: 12,
      restSec: 60,
      targetWeight: seedWeight(gym, exerciseId, 12, profile, (settings && settings.experience) || "intermediate", units),
    });
    day.durationMin = estimateMinutes(day.exercises);
    return routine;
  }

  function suggestImprovements(opts) {
    const o = opts || {};
    const gym = o.gym || {};
    const today = todayISO(o.today);
    const coach = migrateCoach(gym.coach);
    const settings = coach.settings || defaultSettings();
    const dismissed = coach.dismissedSuggestions || [];
    const sport = settings.sport || ((settings.matDays || []).length ? "bjj" : "");
    const out = [];
    function push(item) {
      if (!item || dismissed.indexOf(item.id) >= 0) return;
      if (out.some((x) => x.id === item.id)) return;
      out.push(item);
    }
    if (sport === "bjj") {
      const ids = [];
      ((coach.routine && currentWeekOf(coach.routine) && currentWeekOf(coach.routine).days) || []).forEach((d) => {
        (d.exercises || []).forEach((ex) => ids.push(ex.exerciseId));
      });
      if (ids.indexOf("towel-pullup") < 0 && ids.indexOf("dead-hang") < 0 && ids.indexOf("farmer") < 0) {
        push({
          id: "bjj-grip",
          title: "Add grip work",
          reason: "Gi grips fade late in rounds. Towel hangs or farmer carries keep the hands honest.",
          kind: "add",
          exerciseId: findEx("towel-pullup", gym) ? "towel-pullup" : "farmer",
        });
      }
      if (ids.indexOf("hip-9090") < 0 && ids.indexOf("glute-bridge") < 0 && ids.indexOf("hip-thrust") < 0) {
        push({
          id: "bjj-hips",
          title: "Add hip strength",
          reason: "Guard, bridges, and stand-ups all start at the hips. A little hip work pays off on the mat.",
          kind: "add",
          exerciseId: findEx("hip-thrust", gym) ? "hip-thrust" : "glute-bridge",
        });
      }
      if (ids.indexOf("kb-swing") < 0) {
        push({
          id: "bjj-gas",
          title: "Add a short conditioning finisher",
          reason: "Scrambles are easier when the gas tank lasts. A few swing sets after lifting help.",
          kind: "add",
          exerciseId: "kb-swing",
        });
      }
    } else if (sport) {
      push({
        id: "sport-focus",
        title: "Bias the week toward " + sport,
        reason: "Your sport focus is set, so the coach can keep sessions closer to that demand.",
        kind: "rebuild",
      });
    }
    undertrainedGroups(gym, today).slice(0, 2).forEach((group) => {
      const options = VOLUME_ACCESSORY[group.id] || [];
      const pickId = options.find((id) => findEx(id, gym));
      if (!pickId) return;
      push({
        id: "volume-" + group.id,
        title: "Bring up " + group.label.toLowerCase(),
        reason: group.label + " only got " + group.sets + " working sets this week, so that group is lagging.",
        kind: "add",
        exerciseId: pickId,
      });
    });
    stalledLifts(gym).slice(0, 2).forEach((id) => {
      const name = (G() && G().exerciseName ? G().exerciseName(id, gym) : id);
      const swaps = (G() && G().swapsFor ? G().swapsFor(id, settings.equipment, gym) : []) || [];
      const variation = (swaps[0] && (swaps[0].id || swaps[0])) || "";
      push({
        id: "stall-" + id,
        title: name + " has stalled",
        reason: "The last three sessions did not add weight or estimated strength. A variation or a lighter week can restart progress.",
        kind: variation ? "swap-stall" : "deload",
        exerciseId: id,
        variation: variation,
      });
    });
    const planned = (settings.weekdays || []).length || settings.daysPerWeek || 0;
    const start = weekStartISO(today);
    const sessions = ((gym.workouts || []).filter((w) => w.date >= start && w.date <= today)).length;
    if (planned >= 3 && sessions === 0 && weekdayOf(today) >= 4) {
      push({
        id: "consistency-short",
        title: "Use shorter sessions this week",
        reason: "No gym sessions are logged yet this week. A 30-minute version is easier to actually finish.",
        kind: "shorten",
      });
    }
    return out.slice(0, 5);
  }

  function acceptSuggestion(gym, suggestion, profile, today) {
    const g = G() && G().migrateGym ? G().migrateGym(gym) : gym;
    const coach = migrateCoach(g.coach);
    const sug = suggestion || {};
    if (!coach.routine && sug.kind !== "rebuild") return g;
    if (sug.kind === "add" && sug.exerciseId) {
      addAccessory(coach.routine, sug.exerciseId, g, profile, coach.settings);
    } else if (sug.kind === "swap-stall" && sug.exerciseId && sug.variation) {
      const week = currentWeekOf(coach.routine);
      (week && week.days ? week.days : []).forEach((day, di) => {
        (day.exercises || []).forEach((ex, ei) => {
          if (ex.exerciseId === sug.exerciseId) swapRoutineExercise(coach.routine, coach.routine.currentWeek, di, ei, sug.variation, g);
        });
      });
    } else if (sug.kind === "deload") {
      const week = currentWeekOf(coach.routine);
      if (week) {
        week.deload = true;
        (week.days || []).forEach((day) => {
          (day.exercises || []).forEach((ex) => {
            ex.sets = Math.max(2, (Number(ex.sets) || 3) - 1);
          });
        });
      }
    } else if (sug.kind === "shorten") {
      coach.settings.sessionMin = 30;
      coach.routine = rebuildFromSettings(g, coach.settings, profile, today);
    } else if (sug.kind === "rebuild") {
      coach.routine = rebuildFromSettings(g, coach.settings, profile, today);
    }
    if (coach.routine) {
      refreshRoutineWeights(coach.routine, g, profile, coach.settings);
      g.plan = routineToPlan(coach.routine, coach.routine.currentWeek, todayISO(today));
    }
    coach.dismissedSuggestions = uniq((coach.dismissedSuggestions || []).concat([sug.id]));
    coach.updatedAt = new Date().toISOString();
    g.coach = coach;
    return g;
  }

  function tomorrowIsMat(weekday, matDays) {
    const next = (Number(weekday) + 1) % 7;
    return (matDays || []).indexOf(next) >= 0;
  }

  function estimateMinutes(exercises) {
    if (G() && G().estimateMinutes) return G().estimateMinutes(exercises);
    let sec = 6 * 60;
    (exercises || []).forEach((ex) => {
      sec += (Number(ex.sets) || 3) * (40 + (Number(ex.restSec) || 75));
    });
    return Math.max(20, Math.round(sec / 60));
  }

  function fitSessionLength(exercises, sessionMin) {
    const cap = Number(sessionMin) || 60;
    const target = cap >= 75 ? 80 : cap;
    let list = (exercises || []).slice();
    const minKeep = cap <= 30 ? 3 : cap <= 45 ? 4 : 4;
    while (list.length > minKeep && estimateMinutes(list) > target + 5) list.pop();
    if (cap <= 30) {
      list = list.slice(0, Math.min(4, list.length)).map((ex) => Object.assign({}, ex, { sets: Math.min(Number(ex.sets) || 3, 3), restSec: Math.min(Number(ex.restSec) || 75, 75) }));
    } else if (cap <= 45) {
      list = list.map((ex, i) => Object.assign({}, ex, { sets: i === 0 ? Math.min(Number(ex.sets) || 3, 4) : Math.min(Number(ex.sets) || 3, 3) }));
    }
    return list;
  }

  function lastWorkingWeight(gym, exerciseId) {
    if (!G() || !G().lastSession) return 0;
    const last = G().lastSession(gym, exerciseId);
    if (!last) return 0;
    let best = 0;
    workingSets(last.block).forEach((s) => {
      best = Math.max(best, Number(s.weight) || 0);
    });
    if (!best) {
      ((last.block && last.block.sets) || []).forEach((s) => {
        if (s.warmup) return;
        best = Math.max(best, Number(s.weight) || 0);
      });
    }
    return best;
  }

  function e1rmOf(gym, exerciseId) {
    const prs = (gym && gym.prs) || (G() && G().computePrs ? G().computePrs(gym) : {});
    if (prs && prs[exerciseId] && prs[exerciseId].bestE1rm) return Number(prs[exerciseId].bestE1rm) || 0;
    return 0;
  }

  function loadKeyFor(exerciseId) {
    const id = String(exerciseId || "");
    if (/bench|press|ohp|dip|pushup|fly/.test(id) && !/leg/.test(id)) {
      if (/ohp|pike|arnold|lat-raise|raise/.test(id)) return /raise|fly|prone/.test(id) ? "raise" : "ohp";
      return "bench";
    }
    if (/squat|lunge|leg-press|hack|step|goblet|zercher/.test(id)) return "squat";
    if (/deadlift|rdl|good-morning|swing/.test(id)) return /rdl|good/.test(id) ? "rdl" : "deadlift";
    if (/row|pull|chin|hang|pulldown/.test(id)) return "row";
    if (/curl|hammer/.test(id)) return "curl";
    if (/raise|fly|face|prone/.test(id)) return "raise";
    return "";
  }

  function conservativeDefault(exerciseId, profile, experience, units) {
    const ex = findEx(exerciseId);
    if (!ex || ex.equipment === "bodyweight" || ex.kind === "cardio") return "";
    const table = DEFAULT_LOAD_LB[experience] || DEFAULT_LOAD_LB.intermediate;
    const key = loadKeyFor(exerciseId);
    if (!key || !table[key]) return units === "metric" ? 10 : 20;
    let lb = table[key];
    const sex = profile && profile.sex;
    if (sex === "female") lb *= 0.6;
    const bw = lbOf(profile, profile && profile.weight) || 180;
    lb *= clamp(bw / 180, 0.7, 1.25);
    if (units === "metric" && C && C.lbToKg) return G() && G().roundLoad ? Math.max(2.5, Math.round(C.lbToKg(lb) / 2.5) * 2.5) : round1(C.lbToKg(lb));
    return G() && G().incrementFor ? Math.max(5, Math.round(lb / 5) * 5) : Math.round(lb / 5) * 5;
  }

  function seedWeight(gym, exerciseId, repsMax, profile, experience, units) {
    const last = lastWorkingWeight(gym, exerciseId);
    if (last > 0) return last;
    const e1 = e1rmOf(gym, exerciseId);
    if (e1 > 0) {
      const raw = e1 / (1 + (Number(repsMax) || 8) / 30);
      const conservative = raw * 0.9;
      if (G() && G().incrementFor) {
        const step = G().incrementFor(units, true);
        return Math.max(step, Math.round(conservative / step) * step);
      }
      return round1(conservative);
    }
    return conservativeDefault(exerciseId, profile, experience, units);
  }

  function packExercise(slot, settings, gym, profile, units, opts) {
    const o = opts || {};
    let id = slot.exerciseId;
    id = swapForInjury(id, settings.injuries, settings.equipment, gym);
    if (o.preMat) id = swapPreMat(id, settings.equipment, gym);
    const ex = findEx(id, gym) || { kind: "compound" };
    const sch = schemeFor(settings.primaryGoal, ex.kind, settings.experience);
    const packed = {
      id: slot.id || uid("ge"),
      exerciseId: id,
      sets: slot.sets || sch.sets,
      repsMin: slot.repsMin || sch.repsMin,
      repsMax: slot.repsMax || sch.repsMax,
      restSec: slot.restSec || sch.restSec,
      targetWeight: seedWeight(gym, id, slot.repsMax || sch.repsMax, profile, settings.experience, units),
    };
    return packed;
  }

  function explainRoutine(settings, routine) {
    const goal = GOALS.find((g) => g.id === settings.primaryGoal);
    const second = GOALS.find((g) => g.id === settings.secondaryGoal);
    const bits = [];
    bits.push("This plan is built around " + (goal ? goal.label.toLowerCase() : "your goal") + (second ? " with a side of " + second.label.toLowerCase() : "") + ".");
    bits.push("You train " + settings.daysPerWeek + " day" + (settings.daysPerWeek === 1 ? "" : "s") + " a week, about " + (settings.sessionMin >= 75 ? "75+" : settings.sessionMin) + " minutes, at a " + settings.experience + " level.");
    if ((settings.matDays || []).length) {
      bits.push("Mat days stay on " + settings.matDays.map((d) => WEEKDAYS[d]).join(", ") + ". Heavy legs and grip stay off the day before class so your rounds stay sharp.");
    }
    if ((settings.injuries || []).length) {
      bits.push("Moves that bother " + settings.injuries.map((id) => (INJURIES.find((x) => x.id === id) || { label: id }).label.toLowerCase()).join(", ") + " are swapped for joint-friendlier options.");
    }
    if (settings.targetDate) {
      bits.push("The block counts down toward " + (settings.targetEvent || "your target date") + " on " + settings.targetDate + ", with a deload before you need to feel fresh.");
    } else {
      bits.push("Each block runs four weeks and ends with a lighter deload so you can keep progressing.");
    }
    if (routine && routine.splitName) bits.push("The split is " + routine.splitName + ".");
    return bits.join(" ");
  }

  function phasesFor(settings, today) {
    const phases = [];
    if (settings.targetDate && C && C.weeksBetween) {
      const weeks = Math.max(1, Math.round(C.weeksBetween(today, settings.targetDate)));
      if (weeks <= 2) {
        phases.push({ id: "taper", name: "Taper", weeks: weeks, focus: "Lower volume so you arrive fresh." });
      } else if (weeks <= 4) {
        phases.push({ id: "peak", name: "Peak", weeks: Math.max(1, weeks - 1), focus: "Keep intensity, trim fatigue." });
        phases.push({ id: "taper", name: "Taper", weeks: 1, focus: "Easy sessions into the event." });
      } else {
        const base = Math.max(2, Math.round(weeks * 0.4));
        const build = Math.max(2, Math.round(weeks * 0.35));
        const peak = Math.max(1, weeks - base - build - 1);
        phases.push({ id: "base", name: "Base", weeks: base, focus: "Groove the lifts and build work capacity." });
        phases.push({ id: "build", name: "Build", weeks: build, focus: "Add a little volume or load each week." });
        phases.push({ id: "peak", name: "Peak", weeks: peak, focus: "Heavier, lower-fatigue work." });
        phases.push({ id: "taper", name: "Taper", weeks: 1, focus: "Deload into " + (settings.targetEvent || "the target date") + "." });
      }
      return phases;
    }
    phases.push({ id: "base", name: "Base", weeks: 2, focus: "Learn the sessions and leave a couple of reps in the tank." });
    phases.push({ id: "build", name: "Build", weeks: 1, focus: "Add a set or a little load if last week felt solid." });
    phases.push({ id: "deload", name: "Deload", weeks: 1, focus: "Cut volume so joints and grip recover." });
    return phases;
  }

  function phaseForWeek(phases, weekIndex) {
    let left = weekIndex;
    for (let i = 0; i < phases.length; i++) {
      if (left < phases[i].weeks) return phases[i];
      left -= phases[i].weeks;
    }
    return phases[phases.length - 1];
  }

  function applyWeekShape(day, weekNum, deload, phase, settings) {
    const exercises = (day.exercises || []).map((ex, i) => {
      const next = Object.assign({}, ex);
      if (deload || (phase && phase.id === "taper")) {
        next.sets = Math.max(2, (Number(ex.sets) || 3) - 1);
        if (next.targetWeight) next.targetWeight = round1(Number(next.targetWeight) * 0.9);
      } else if (weekNum === 2 && i === 0) {
        next.sets = (Number(ex.sets) || 3) + (settings.experience === "beginner" ? 0 : 1);
      } else if ((weekNum === 3 || (phase && phase.id === "peak")) && next.targetWeight) {
        next.targetWeight = round1(Number(next.targetWeight) * 1.025);
      }
      return next;
    });
    return Object.assign({}, day, { exercises: exercises, durationMin: estimateMinutes(exercises) });
  }

  function mobilityDay(weekday) {
    const ids = ["worlds", "open-book", "hip-9090", "dead-bug", "face-pull"];
    const gym = G();
    return {
      id: uid("gd"),
      name: "Optional mobility",
      weekday: weekday,
      kind: "mobility",
      exercises: ids.map((id) => {
        const sch = { sets: 2, repsMin: 6, repsMax: 8, restSec: 30 };
        return { id: uid("ge"), exerciseId: gym && gym.findExercise(id) ? id : "dead-bug", sets: sch.sets, repsMin: sch.repsMin, repsMax: sch.repsMax, restSec: sch.restSec, targetWeight: "" };
      }),
    };
  }

  function generateRoutine(opts) {
    const o = opts || {};
    const gym = o.gym || (G() && G().emptyGym ? G().emptyGym() : {});
    const profile = o.profile || {};
    const units = unitsOf(profile);
    const today = todayISO(o.today);
    const settings = migrateCoach({ settings: Object.assign(defaultSettings(), o.settings || {}) }).settings;
    settings.weekdays = pickWeekdays(settings.daysPerWeek, settings.matDays, settings.weekdays);
    settings.daysPerWeek = settings.weekdays.length;
    const sport = settings.sport || ((settings.matDays || []).length ? "bjj" : "");
    const gymApi = G();
    const planDays = Math.max(2, settings.daysPerWeek);
    const base = gymApi.generatePlan({
      goal: settings.primaryGoal,
      daysPerWeek: planDays,
      equipment: settings.equipment,
      sport: sport,
      today: today,
    });
    const sourceDays = (base.days || []).slice(0, settings.daysPerWeek);
    const days = sourceDays.map((day, i) => {
      const weekday = settings.weekdays[i] != null ? settings.weekdays[i] : day.weekday;
      const preMat = tomorrowIsMat(weekday, settings.matDays);
      let exercises = (day.exercises || []).map((slot) => packExercise(slot, settings, gym, profile, units, { preMat: preMat }));
      const seen = {};
      exercises = exercises.filter((ex) => {
        if (seen[ex.exerciseId]) return false;
        seen[ex.exerciseId] = true;
        return true;
      });
      exercises = fitSessionLength(exercises, settings.sessionMin);
      return {
        id: uid("gd"),
        name: day.name,
        weekday: weekday,
        preMat: preMat,
        exercises: exercises,
        durationMin: estimateMinutes(exercises),
      };
    });
    const phases = phasesFor(settings, today);
    const blockWeeks = settings.targetDate ? phases.reduce((s, p) => s + p.weeks, 0) : 4;
    const weeks = [];
    for (let w = 1; w <= blockWeeks; w++) {
      const phase = phaseForWeek(phases, w - 1);
      const deload = w === blockWeeks || (phase && (phase.id === "deload" || phase.id === "taper"));
      weeks.push({
        week: w,
        deload: deload,
        phase: phase ? phase.id : "base",
        phaseName: phase ? phase.name : "Base",
        days: days.map((d) => applyWeekShape(d, w, deload, phase, settings)),
      });
    }
    const splitName = days.map((d) => d.name).join(" / ");
    const routine = {
      id: uid("cr"),
      name: (GOALS.find((g) => g.id === settings.primaryGoal) || { label: "Training" }).label + " coach plan",
      goal: settings.primaryGoal,
      secondaryGoal: settings.secondaryGoal,
      sport: sport,
      equipment: settings.equipment,
      daysPerWeek: settings.daysPerWeek,
      weekdays: settings.weekdays.slice(),
      matDays: (settings.matDays || []).slice(),
      sessionMin: settings.sessionMin,
      experience: settings.experience,
      injuries: (settings.injuries || []).slice(),
      startOn: today,
      currentWeek: 1,
      blockWeeks: blockWeeks,
      deloadWeek: blockWeeks,
      phases: phases,
      weeks: weeks,
      splitName: splitName,
      why: "",
      createdOn: today,
      updatedAt: new Date().toISOString(),
    };
    routine.why = explainRoutine(settings, routine);
    routine.plan = routineToPlan(routine, 1, today);
    return routine;
  }

  function currentWeekOf(routine) {
    if (!routine || !routine.weeks || !routine.weeks.length) return null;
    const idx = clamp((Number(routine.currentWeek) || 1) - 1, 0, routine.weeks.length - 1);
    return routine.weeks[idx];
  }

  function routineToPlan(routine, weekNum, today) {
    const week = (routine.weeks || []).find((w) => w.week === (weekNum || routine.currentWeek || 1)) || currentWeekOf(routine);
    const days = ((week && week.days) || []).map((d) => ({
      id: d.id,
      name: d.name,
      weekday: d.weekday,
      exercises: (d.exercises || []).map((ex) => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        sets: ex.sets,
        repsMin: ex.repsMin,
        repsMax: ex.repsMax,
        restSec: ex.restSec,
        targetWeight: ex.targetWeight,
      })),
    }));
    return {
      id: routine.id || uid("gp"),
      name: routine.name + (week ? " · week " + week.week : ""),
      goal: routine.goal,
      sport: routine.sport || "",
      daysPerWeek: days.length,
      equipment: routine.equipment,
      days: days,
      active: true,
      createdOn: today || routine.createdOn || "",
      coachRoutineId: routine.id,
      coachWeek: week ? week.week : 1,
    };
  }

  function applyRoutine(gym, routine, today) {
    const g = G() && G().migrateGym ? G().migrateGym(gym) : gym;
    const coach = migrateCoach(g.coach);
    coach.routine = routine;
    coach.pendingRoutine = null;
    coach.setupComplete = true;
    coach.updatedAt = new Date().toISOString();
    g.coach = coach;
    g.plan = routineToPlan(routine, routine.currentWeek || 1, todayISO(today));
    if (g.settings) {
      g.settings.lastGoal = routine.goal;
      g.settings.lastDays = routine.daysPerWeek;
      g.settings.lastEquipment = routine.equipment;
      g.settings.lastSport = routine.sport || g.settings.lastSport || "";
    }
    if (routine.matDays && routine.matDays.length) {
      g.bjj = Object.assign({}, g.bjj || {}, { matDays: routine.matDays.slice() });
    }
    return g;
  }

  function swapRoutineExercise(routine, weekNum, dayIndex, exIndex, newId, gym) {
    if (!routine || !routine.weeks) return routine;
    const week = routine.weeks.find((w) => w.week === (weekNum || routine.currentWeek)) || currentWeekOf(routine);
    const day = week && week.days[dayIndex];
    const ex = day && day.exercises[exIndex];
    if (!ex) return routine;
    const found = findEx(newId, gym);
    if (!found) return routine;
    ex.exerciseId = newId;
    return routine;
  }

  function moveRoutineDay(routine, weekNum, dayIndex, weekday) {
    const week = routine && ((routine.weeks || []).find((w) => w.week === (weekNum || routine.currentWeek)) || currentWeekOf(routine));
    const day = week && week.days[dayIndex];
    if (!day) return routine;
    day.weekday = Number(weekday);
    (routine.weeks || []).forEach((w) => {
      if (w.days[dayIndex]) w.days[dayIndex].weekday = Number(weekday);
    });
    routine.weekdays = (routine.weeks[0].days || []).map((d) => d.weekday).sort((a, b) => a - b);
    return routine;
  }

  function shortenDay(day, minutes) {
    if (!day) return null;
    const cap = minutes || 20;
    let exercises = (day.exercises || []).slice(0, cap <= 20 ? 3 : 4).map((ex) =>
      Object.assign({}, ex, { sets: Math.min(Number(ex.sets) || 3, 2), restSec: Math.min(Number(ex.restSec) || 75, 60) })
    );
    return {
      id: day.id,
      name: (day.name || "Workout") + " · quick " + cap,
      weekday: day.weekday,
      exercises: exercises,
      durationMin: estimateMinutes(exercises),
      quick: true,
    };
  }

  function combineDays(days) {
    const exercises = [];
    const seen = {};
    (days || []).forEach((d) => {
      (d.exercises || []).forEach((ex) => {
        if (seen[ex.exerciseId] || exercises.length >= 5) return;
        seen[ex.exerciseId] = true;
        exercises.push(Object.assign({}, ex, { sets: Math.min(Number(ex.sets) || 3, 3) }));
      });
    });
    return {
      id: uid("gd"),
      name: "Catch-up session",
      weekday: days && days[0] ? days[0].weekday : 1,
      exercises: exercises,
      durationMin: estimateMinutes(exercises),
      combined: true,
    };
  }

  function plannedOnWeekday(plan, weekday) {
    if (!plan || !plan.days) return null;
    return plan.days.find((d) => Number(d.weekday) === Number(weekday)) || null;
  }

  function missedSessions(gym, today) {
    const iso = todayISO(today);
    const plan = gym && gym.plan;
    if (!plan || !plan.active) return [];
    const started = (gym.coach && gym.coach.routine && gym.coach.routine.startOn) || plan.createdOn || "";
    const missed = [];
    for (let i = 1; i <= 6; i++) {
      const dayISO = addDays(iso, -i);
      if (started && dayISO < started) continue;
      const planned = plannedOnWeekday(plan, weekdayOf(dayISO));
      if (!planned) continue;
      const lifted = ((gym.workouts || []).some((w) => w.date === dayISO));
      if (!lifted) missed.push({ date: dayISO, day: planned });
    }
    return missed;
  }

  function isMatDay(gym, iso) {
    if (B() && B().isMatDay) return B().isMatDay(gym, iso);
    const coach = gym && gym.coach && gym.coach.settings;
    const mats = (coach && coach.matDays) || (gym && gym.bjj && gym.bjj.matDays) || [];
    return mats.indexOf(weekdayOf(iso)) >= 0;
  }

  function todayPick(gym, today) {
    const iso = todayISO(today);
    const g = gym || {};
    const coach = migrateCoach(g.coach);
    const wd = weekdayOf(iso);
    const planned = G() && G().plannedDayFor ? G().plannedDayFor(g.plan, iso) : plannedOnWeekday(g.plan, wd);
    const done = ((g.workouts || []).filter((w) => w.date === iso));
    const mat = isMatDay(g, iso);
    const missed = missedSessions(g, iso);
    const pick = {
      kind: "rest",
      title: "Rest day",
      why: "No lifting session is scheduled. Walk, stretch, or take the day easy.",
      day: null,
      quick: null,
      mobility: null,
      missed: missed,
      canStart: false,
      mat: mat,
    };
    if (g.activeWorkout) {
      pick.kind = "active";
      pick.title = g.activeWorkout.name || "Workout in progress";
      pick.why = "Pick up where you left off.";
      pick.canStart = false;
      return pick;
    }
    if (done.length) {
      pick.kind = "done";
      pick.title = done[done.length - 1].name || "Session logged";
      pick.why = "Today’s work is already in the log.";
      return pick;
    }
    if (planned) {
      const ready = root.PPHealth && root.PPHealth.readiness ? root.PPHealth.readiness({ health: g.health, habits: g.habits, gym: g, today: iso }) : null;
      pick.kind = mat ? "lift-mat" : "session";
      pick.title = planned.name;
      pick.why = mat
        ? "Lift first or after class — keep the session honest and leave gas for the mat."
        : "This is the session on your coach plan for today.";
      pick.day = planned;
      pick.quick = shortenDay(planned, 20);
      pick.canStart = true;
      if (ready && ready.easeOff) {
        pick.kind = "ease";
        pick.title = "Easier day";
        pick.why = ready.why;
        pick.day = shortenDay(planned, 20);
        pick.quick = pick.day;
      }
      return pick;
    }
    if (missed.length >= 2) {
      const combined = combineDays(missed.slice(0, 2).map((m) => m.day));
      pick.kind = "combined";
      pick.title = combined.name;
      pick.why = "You missed more than one session, so this is a shorter catch-up instead of stacking full workouts.";
      pick.day = combined;
      pick.quick = shortenDay(combined, 20);
      pick.canStart = true;
      return pick;
    }
    if (missed.length === 1) {
      pick.kind = "shift";
      pick.title = missed[0].day.name;
      pick.why = "Yesterday’s session slid forward. Do that workout today instead of skipping it.";
      pick.day = missed[0].day;
      pick.quick = shortenDay(missed[0].day, 20);
      pick.canStart = true;
      return pick;
    }
    if (mat) {
      pick.kind = "mat";
      pick.title = "Mat day";
      pick.why = "Class or rolling is the work today. Optional mobility keeps hips and shoulders happy.";
      pick.mobility = mobilityDay(wd);
      pick.day = pick.mobility;
      pick.canStart = true;
      return pick;
    }
    pick.mobility = mobilityDay(wd);
    const yesterday = addDays(iso, -1);
    const hardMat = ((g.matSessions || []).some((s) => s.date === yesterday && ((Number(s.durationMin) || 0) >= 60 || (Number(s.intensity) || 0) >= 7)));
    pick.why = hardMat
      ? "Yesterday’s rolls were hard. Keep today easy: walk, stretch, or optional mobility."
      : "Recovery day. Optional mobility is here if you want to move.";
    return pick;
  }

  function nextSessionHint(gym, today) {
    const iso = todayISO(today);
    const g = gym || {};
    for (let i = 0; i < 7; i++) {
      const day = addDays(iso, i);
      const planned = G() && G().plannedDayFor ? G().plannedDayFor(g.plan, day) : null;
      if (planned) {
        return {
          date: day,
          name: planned.name,
          today: i === 0,
          label: i === 0 ? "Today: " + planned.name : i === 1 ? "Tomorrow: " + planned.name : planned.name,
        };
      }
    }
    return null;
  }

  function workingSets(block) {
    return ((block && block.sets) || []).filter((s) => s && s.done && Number(s.reps) > 0 && !(s.warmup || s.kind === "warmup"));
  }

  function effortHigh(block, planEx) {
    const sets = workingSets(block);
    if (!sets.length) return false;
    const min = planEx && planEx.repsMin ? Number(planEx.repsMin) : 0;
    if (min && sets.some((s) => Number(s.reps) < min)) return true;
    if (planEx && planEx.sets && sets.length < Number(planEx.sets)) return true;
    return false;
  }

  function hitRepGoals(block, planEx) {
    const sets = workingSets(block);
    if (!sets.length) return false;
    const need = planEx && planEx.sets ? Number(planEx.sets) : sets.length;
    const top = planEx && planEx.repsMax ? Number(planEx.repsMax) : Math.max.apply(null, sets.map((s) => Number(s.reps) || 0));
    if (sets.length < need) return false;
    return sets.every((s) => Number(s.reps) >= top);
  }

  function adaptFromWorkout(gym, workout, opts) {
    const o = opts || {};
    const g = G() && G().migrateGym ? G().migrateGym(gym) : gym;
    const coach = migrateCoach(g.coach);
    if (!coach.routine || !workout) return { gym: g, changes: [] };
    if (coach.lastAdaptedWorkoutId && coach.lastAdaptedWorkoutId === workout.id) return { gym: g, changes: [] };
    const units = o.units || "us";
    const bump = G() && G().incrementFor ? G().incrementFor(units) : units === "metric" ? 2.5 : 5;
    const changes = [];
    const week = currentWeekOf(coach.routine);
    (workout.exercises || []).forEach((block) => {
      const planEx = findPlanEx(g.plan, block.exerciseId) || block.plan;
      let next = null;
      let action = "hold";
      const lastW = lastSetWeight(block) || lastWorkingWeight(g, block.exerciseId);
      if (hitRepGoals(block, planEx) && lastW) {
        next = round1(lastW + bump);
        action = "raise";
      } else if (effortHigh(block, planEx) && lastW) {
        next = Math.max(bump, round1(lastW - bump));
        action = next < lastW ? "reduce" : "hold";
      }
      if (action !== "hold" && next != null) {
        applyTarget(coach.routine, block.exerciseId, next);
        applyTargetToPlan(g.plan, block.exerciseId, next);
        changes.push({ exerciseId: block.exerciseId, action: action, from: lastW, to: next });
      }
    });
    coach.lastAdaptedWorkoutId = workout.id;
    coach.history = (coach.history || []).concat([{ at: new Date().toISOString(), kind: "workout", workoutId: workout.id, changes: changes }]).slice(-40);
    coach.updatedAt = new Date().toISOString();
    g.coach = coach;
    if (week && week.deload) {
      /* deload weeks keep the lighter targets already stored */
    }
    return { gym: g, changes: changes };
  }

  function lastSetWeight(block) {
    let w = 0;
    ((block && block.sets) || []).forEach((s) => {
      if (s.warmup) return;
      w = Math.max(w, Number(s.weight) || 0);
    });
    return w;
  }

  function findPlanEx(plan, exerciseId) {
    let found = null;
    ((plan && plan.days) || []).forEach((d) => {
      (d.exercises || []).forEach((ex) => {
        if (ex.exerciseId === exerciseId) found = ex;
      });
    });
    return found;
  }

  function applyTarget(routine, exerciseId, weight) {
    (routine.weeks || []).forEach((week) => {
      (week.days || []).forEach((day) => {
        (day.exercises || []).forEach((ex) => {
          if (ex.exerciseId === exerciseId) ex.targetWeight = weight;
        });
      });
    });
  }

  function applyTargetToPlan(plan, exerciseId, weight) {
    ((plan && plan.days) || []).forEach((d) => {
      (d.exercises || []).forEach((ex) => {
        if (ex.exerciseId === exerciseId) ex.targetWeight = weight;
      });
    });
  }

  function stalledLifts(gym) {
    const ids = [];
    const seriesFn = G() && G().strengthSeries;
    if (!seriesFn) return ids;
    ((gym && gym.plan && gym.plan.days) || []).forEach((d) => {
      (d.exercises || []).forEach((ex) => {
        if (ids.indexOf(ex.exerciseId) < 0) ids.push(ex.exerciseId);
      });
    });
    return ids.filter((id) => {
      const series = seriesFn(gym, id);
      if (series.length < 3) return false;
      const last = series.slice(-3);
      return last[2].topWeight <= last[0].topWeight && last[2].e1rm <= last[0].e1rm + 0.2;
    });
  }

  function undertrainedGroups(gym, today) {
    if (!G() || !G().weeklyVolume) return [];
    return G().weeklyVolume(gym, todayISO(today)).filter((row) => row.status === "fresh" || row.status === "light");
  }

  function nutritionNudge(opts) {
    const o = opts || {};
    const profile = o.profile;
    const weights = o.weights || [];
    const today = todayISO(o.today);
    if (!profile || !C || !C.computeTargets) return null;
    const targets = C.computeTargets(Object.assign({}, profile, { asOf: today }));
    if (!targets || !targets.valid) return null;
    const avgNow = C.sevenDayAverage(weights, today);
    const avgPrev = C.sevenDayAverage(weights, addDays(today, -7));
    if (avgNow == null || avgPrev == null) return null;
    const toLb = (v) => (profile.units === "metric" && C.kgToLb ? C.kgToLb(v) : Number(v));
    const actualWeekly = round1(toLb(avgNow) - toLb(avgPrev));
    const planned = Number(targets.weeklyLb) || 0;
    const floor = targets.floor || C.calorieFloor(profile.sex);
    const tdee = targets.tdee || 0;
    let kcal = targets.calorieTarget;
    let protein = targets.proteinG;
    let reason = "";
    const bw = targets.weightLb || toLb(avgNow);
    if (targets.direction === "lose") {
      if (actualWeekly > planned + 0.25) {
        kcal = kcal - 125;
        reason = "Weight is coming off slower than the plan, so a small calorie trim can get the trend moving.";
      } else if (actualWeekly < -Math.max(1, bw * 0.01) - 0.15) {
        kcal = kcal + 125;
        reason = "Weight is dropping faster than a cautious pace. A small calorie bump keeps training quality up.";
      }
    } else if (targets.direction === "gain") {
      if (actualWeekly < planned - 0.2) {
        kcal = kcal + 125;
        reason = "Weight is rising slower than the plan. A small calorie bump supports the surplus.";
      } else if (actualWeekly > Math.max(0.75, bw * 0.0075) + 0.2) {
        kcal = kcal - 100;
        reason = "Weight is climbing faster than a lean pace. A small trim keeps the gain cleaner.";
      }
    } else if (Math.abs(actualWeekly) > 0.6) {
      kcal = actualWeekly > 0 ? kcal - 100 : kcal + 100;
      reason = "Weight is drifting while the goal is to hold steady.";
    }
    const proteinFloor = round1(0.7 * bw);
    if (protein < proteinFloor) {
      protein = Math.round(Math.min(bw * 0.9, Math.max(protein, 0.8 * bw)));
      reason = reason || "Protein is a bit light for training. A bump helps you keep muscle.";
    }
    kcal = Math.round(kcal);
    if (kcal < floor) kcal = floor;
    if (tdee && kcal > tdee + 500) kcal = Math.round(tdee + 500);
    const maxStep = 200;
    if (Math.abs(kcal - targets.calorieTarget) > maxStep) {
      kcal = targets.calorieTarget + (kcal > targets.calorieTarget ? maxStep : -maxStep);
    }
    if (kcal === targets.calorieTarget && protein === targets.proteinG) return null;
    if (!reason) return null;
    const fatG = Math.round((kcal * 0.25) / 9);
    const carbsG = Math.max(0, Math.round((kcal - protein * 4 - fatG * 9) / 4));
    return {
      calorieTarget: kcal,
      proteinG: protein,
      carbsG: carbsG,
      fatG: fatG,
      fromKcal: targets.calorieTarget,
      fromProtein: targets.proteinG,
      reason: reason,
      floor: floor,
      actualWeekly: actualWeekly,
      plannedWeekly: planned,
    };
  }

  function weeklyCheckIn(opts) {
    const o = opts || {};
    const gym = o.gym || {};
    const today = todayISO(o.today);
    const start = weekStartISO(today);
    const coach = migrateCoach(gym.coach);
    const planned = (gym.plan && gym.plan.daysPerWeek) || 0;
    const sessions = ((gym.workouts || []).filter((w) => w.date >= start && w.date <= today)).length;
    const mats = ((gym.matSessions || []).filter((s) => s.date >= start && s.date <= today)).length;
    const prs = [];
    const prMap = gym.prs || (G() && G().computePrs ? G().computePrs(gym) : {});
    Object.keys(prMap || {}).forEach((id) => {
      const rec = prMap[id];
      if (rec && rec.bestWeight) prs.push({ exerciseId: id, bestWeight: rec.bestWeight, bestE1rm: rec.bestE1rm });
    });
    const under = undertrainedGroups(gym, today);
    const stalls = stalledLifts(gym);
    const load = B() && B().weeklyLoad ? B().weeklyLoad(gym, start) : { total: 0, recovery: "Ready", matLoad: 0 };
    const week = currentWeekOf(coach.routine);
    const nextWeekNum = coach.routine ? Math.min(coach.routine.blockWeeks, (coach.routine.currentWeek || 1) + 1) : 1;
    const deload = !!(stalls.length >= 2 || load.recovery === "Take an easier day" || (week && week.week === (coach.routine && coach.routine.deloadWeek)));
    const nutrition = nutritionNudge({ profile: o.profile, weights: o.weights, today: today });
    const changes = [];
    if (under.length) changes.push("Add a little work for " + under.map((u) => u.label.toLowerCase()).join(", ") + " — those groups were light this week.");
    if (deload) changes.push("Next week eases volume. Missed lifts, high mat load, or a stall means recovery is the progress.");
    else changes.push("Keep the current targets. Hits this week already nudged the loads that earned it.");
    if (nutrition) changes.push("A calorie or protein suggestion is waiting for you to accept — nothing changes until you say so.");
    const summary = {
      weekStart: start,
      sessions: sessions,
      planned: planned,
      mats: mats,
      prs: prs.slice(0, 5),
      undertrained: under,
      stalls: stalls,
      load: load,
      deload: deload,
      nextWeek: nextWeekNum,
      nutrition: nutrition,
      changes: changes,
      consistency: planned ? Math.round((sessions / planned) * 100) : 0,
      why: deload
        ? "Fatigue or stalled lifts showed up, so the coach wants a lighter week."
        : "You are on track. Next week keeps the same split with any load bumps you already earned.",
    };
    return summary;
  }

  function applyWeeklyAdjustments(gym, summary, today) {
    const g = G() && G().migrateGym ? G().migrateGym(gym) : gym;
    const coach = migrateCoach(g.coach);
    if (!coach.routine) return g;
    const iso = todayISO(today);
    if (summary && summary.deload) {
      coach.routine.weeks.forEach((week) => {
        if (week.week !== coach.routine.currentWeek && week.week !== (coach.routine.currentWeek || 1) + 1) return;
        week.deload = week.week === (coach.routine.currentWeek || 1) + 1 ? true : week.deload;
      });
    }
    if (summary && summary.undertrained && summary.undertrained.length) {
      const week = currentWeekOf(coach.routine);
      const group = summary.undertrained[0];
      const options = VOLUME_ACCESSORY[group.id] || [];
      const pickId = options.find((id) => findEx(id, g) && equipOk(findEx(id, g), coach.routine.equipment));
      if (week && pickId && week.days[0]) {
        const has = week.days.some((d) => (d.exercises || []).some((ex) => ex.exerciseId === pickId));
        if (!has) {
          week.days[0].exercises.push({
            id: uid("ge"),
            exerciseId: pickId,
            sets: 2,
            repsMin: 10,
            repsMax: 12,
            restSec: 60,
            targetWeight: "",
          });
        }
      }
    }
    if (coach.routine.currentWeek < coach.routine.blockWeeks) coach.routine.currentWeek += 1;
    g.plan = routineToPlan(coach.routine, coach.routine.currentWeek, iso);
    coach.lastCheckInWeek = weekStartISO(iso);
    coach.weeklySummary = summary || coach.weeklySummary;
    coach.pendingNutrition = summary && summary.nutrition ? summary.nutrition : coach.pendingNutrition;
    coach.history = (coach.history || []).concat([{ at: new Date().toISOString(), kind: "week", summary: { sessions: summary && summary.sessions, deload: summary && summary.deload } }]).slice(-40);
    coach.updatedAt = new Date().toISOString();
    g.coach = coach;
    return g;
  }

  function needsCheckIn(gym, today) {
    const coach = migrateCoach(gym && gym.coach);
    if (!coach.setupComplete || !coach.routine) return false;
    const start = weekStartISO(todayISO(today));
    return coach.lastCheckInWeek !== start && weekdayOf(todayISO(today)) === 1;
  }

  function convertCoachUnits(coach, toMetric) {
    const c = migrateCoach(coach);
    const conv = (w) => {
      if (w == null || w === "") return w;
      if (!C) return w;
      return round1(toMetric ? C.lbToKg(w) : C.kgToLb(w));
    };
    const walk = (routine) => {
      if (!routine) return;
      (routine.weeks || []).forEach((week) => {
        (week.days || []).forEach((day) => {
          (day.exercises || []).forEach((ex) => {
            if (ex.targetWeight) ex.targetWeight = conv(ex.targetWeight);
          });
        });
      });
    };
    walk(c.routine);
    walk(c.pendingRoutine);
    return c;
  }

  function geminiPrompt(routine, settings) {
    return [
      "Write 3 short friendly sentences explaining why this training plan fits the person.",
      "Goal: " + ((settings && settings.primaryGoal) || (routine && routine.goal) || "recomp"),
      "Days: " + ((routine && routine.daysPerWeek) || ""),
      "Session length: " + ((routine && routine.sessionMin) || ""),
      "Mat days: " + (((routine && routine.matDays) || []).join(",") || "none"),
      "Injuries: " + (((routine && routine.injuries) || []).join(",") || "none"),
      "Existing explanation: " + ((routine && routine.why) || ""),
      "No medical claims. No new exercises. Plain words.",
    ].join("\n");
  }

  const api = {
    GOALS: GOALS,
    EXPERIENCE: EXPERIENCE,
    SESSION_LENGTHS: SESSION_LENGTHS,
    INJURIES: INJURIES,
    WEEKDAYS: WEEKDAYS,
    WEEKDAY_FULL: WEEKDAY_FULL,
    defaultSettings: defaultSettings,
    defaultCoach: defaultCoach,
    migrateCoach: migrateCoach,
    prefillSettings: prefillSettings,
    pickWeekdays: pickWeekdays,
    generateRoutine: generateRoutine,
    routineToPlan: routineToPlan,
    applyRoutine: applyRoutine,
    swapRoutineExercise: swapRoutineExercise,
    moveRoutineDay: moveRoutineDay,
    todayPick: todayPick,
    nextSessionHint: nextSessionHint,
    missedSessions: missedSessions,
    shortenDay: shortenDay,
    combineDays: combineDays,
    adaptFromWorkout: adaptFromWorkout,
    weeklyCheckIn: weeklyCheckIn,
    applyWeeklyAdjustments: applyWeeklyAdjustments,
    nutritionNudge: nutritionNudge,
    needsCheckIn: needsCheckIn,
    convertCoachUnits: convertCoachUnits,
    explainRoutine: explainRoutine,
    geminiPrompt: geminiPrompt,
    swapForInjury: swapForInjury,
    fitSessionLength: fitSessionLength,
    seedWeight: seedWeight,
    weekStartISO: weekStartISO,
    isHeavyLegOrGrip: isHeavyLegOrGrip,
    tomorrowIsMat: tomorrowIsMat,
    restDaysOf: restDaysOf,
    dayKind: dayKind,
    refreshRoutineWeights: refreshRoutineWeights,
    rebuildFromSettings: rebuildFromSettings,
    suggestImprovements: suggestImprovements,
    acceptSuggestion: acceptSuggestion,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPCoach = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
