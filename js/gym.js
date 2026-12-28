/* Prep & Progress — offline gym tracker logic.
   Exercise library, plan generation, 1RM / PRs, plate math, and unit helpers.
   Works in the browser and in Node tests. */
(function (root) {
  const C = root.PPCalc;

  const GOALS = [
    { id: "cut", label: "Fat Loss / Cut", hint: "Keep muscle, add a little conditioning." },
    { id: "bulk", label: "Muscle Gain / Lean Bulk", hint: "Hypertrophy volume with room to recover." },
    { id: "strength", label: "Strength", hint: "Heavy compounds, longer rest." },
    { id: "recomp", label: "Body Recomp", hint: "Mix of strength and muscle work." },
    { id: "athletic", label: "Athletic / Conditioning", hint: "Power, carries, and engine work." },
  ];
  const EQUIPMENT = [
    { id: "gym", label: "Full Gym" },
    { id: "dumbbells", label: "Dumbbells Only" },
    { id: "home", label: "Home / Bodyweight" },
  ];
  const MUSCLES = [
    "Chest", "Back", "Shoulders", "Biceps", "Triceps",
    "Quads", "Hamstrings", "Glutes", "Calves", "Core", "Full body", "Cardio",
  ];
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const KEY_LIFTS = [
    { id: "bench", name: "Barbell Bench Press" },
    { id: "squat", name: "Barbell Back Squat" },
    { id: "deadlift", name: "Conventional Deadlift" },
    { id: "ohp", name: "Overhead Press" },
    { id: "pullup", name: "Pull-Up" },
  ];
  const CARDIO_ACTIVITIES = [
    "Walk", "Incline walk", "Jog", "Run", "Bike", "Rower", "Elliptical",
    "Stair climber", "Jump rope", "Swim", "HIIT", "Other",
  ];
  const MEASURE_FIELDS = [
    { id: "waist", label: "Waist" },
    { id: "chest", label: "Chest" },
    { id: "arms", label: "Arms" },
    { id: "thighs", label: "Thighs" },
    { id: "hips", label: "Hips" },
  ];

  /* id, name, muscle, equipment, swap, kind */
  const RAW = [
    ["bench", "Barbell Bench Press", "Chest", "barbell", "h-press", "compound"],
    ["db-bench", "Dumbbell Bench Press", "Chest", "dumbbell", "h-press", "compound"],
    ["incline-bb", "Incline Barbell Bench", "Chest", "barbell", "incline-press", "compound"],
    ["incline-db", "Incline Dumbbell Press", "Chest", "dumbbell", "incline-press", "compound"],
    ["machine-chest", "Machine Chest Press", "Chest", "machine", "h-press", "compound"],
    ["cable-fly", "Cable Fly", "Chest", "cable", "fly", "isolation"],
    ["db-fly", "Dumbbell Fly", "Chest", "dumbbell", "fly", "isolation"],
    ["pushup", "Push-Up", "Chest", "bodyweight", "h-press", "compound"],
    ["dip", "Chest Dip", "Chest", "bodyweight", "h-press", "compound"],
    ["decline-pushup", "Decline Push-Up", "Chest", "bodyweight", "incline-press", "compound"],

    ["deadlift", "Conventional Deadlift", "Back", "barbell", "hinge", "compound"],
    ["rdl", "Romanian Deadlift", "Hamstrings", "barbell", "hinge", "compound"],
    ["db-rdl", "Dumbbell Romanian Deadlift", "Hamstrings", "dumbbell", "hinge", "compound"],
    ["bb-row", "Barbell Bent-Over Row", "Back", "barbell", "h-pull", "compound"],
    ["db-row", "One-Arm Dumbbell Row", "Back", "dumbbell", "h-pull", "compound"],
    ["cable-row", "Seated Cable Row", "Back", "cable", "h-pull", "compound"],
    ["machine-row", "Machine Row", "Back", "machine", "h-pull", "compound"],
    ["pullup", "Pull-Up", "Back", "bodyweight", "v-pull", "compound"],
    ["chinup", "Chin-Up", "Back", "bodyweight", "v-pull", "compound"],
    ["lat-pulldown", "Lat Pulldown", "Back", "cable", "v-pull", "compound"],
    ["inverted-row", "Inverted Row", "Back", "bodyweight", "h-pull", "compound"],
    ["face-pull", "Face Pull", "Back", "cable", "rear-delt", "isolation"],
    ["db-shrug", "Dumbbell Shrug", "Back", "dumbbell", "shrug", "isolation"],
    ["superman", "Superman", "Back", "bodyweight", "hinge", "isolation"],
    ["good-morning", "Good Morning", "Hamstrings", "barbell", "hinge", "compound"],

    ["ohp", "Overhead Press", "Shoulders", "barbell", "v-press", "compound"],
    ["db-ohp", "Dumbbell Shoulder Press", "Shoulders", "dumbbell", "v-press", "compound"],
    ["machine-ohp", "Machine Shoulder Press", "Shoulders", "machine", "v-press", "compound"],
    ["pike-pushup", "Pike Push-Up", "Shoulders", "bodyweight", "v-press", "compound"],
    ["lat-raise", "Dumbbell Lateral Raise", "Shoulders", "dumbbell", "lat-raise", "isolation"],
    ["prone-y", "Prone Y Raise", "Shoulders", "bodyweight", "lat-raise", "isolation"],
    ["cable-lat", "Cable Lateral Raise", "Shoulders", "cable", "lat-raise", "isolation"],
    ["rear-fly", "Rear Delt Fly", "Shoulders", "dumbbell", "rear-delt", "isolation"],
    ["arnold", "Arnold Press", "Shoulders", "dumbbell", "v-press", "compound"],

    ["bb-curl", "Barbell Curl", "Biceps", "barbell", "curl", "isolation"],
    ["db-curl", "Dumbbell Curl", "Biceps", "dumbbell", "curl", "isolation"],
    ["hammer", "Hammer Curl", "Biceps", "dumbbell", "curl", "isolation"],
    ["cable-curl", "Cable Curl", "Biceps", "cable", "curl", "isolation"],
    ["incline-curl", "Incline Dumbbell Curl", "Biceps", "dumbbell", "curl", "isolation"],

    ["close-bench", "Close-Grip Bench Press", "Triceps", "barbell", "tri-press", "compound"],
    ["skull", "Skull Crusher", "Triceps", "barbell", "tri-ext", "isolation"],
    ["tri-pushdown", "Cable Triceps Pushdown", "Triceps", "cable", "tri-ext", "isolation"],
    ["oh-tri", "Overhead Dumbbell Extension", "Triceps", "dumbbell", "tri-ext", "isolation"],
    ["bench-dip", "Bench Dip", "Triceps", "bodyweight", "tri-press", "compound"],
    ["diamond-pushup", "Diamond Push-Up", "Triceps", "bodyweight", "tri-press", "compound"],

    ["squat", "Barbell Back Squat", "Quads", "barbell", "squat", "compound"],
    ["front-squat", "Front Squat", "Quads", "barbell", "squat", "compound"],
    ["goblet", "Goblet Squat", "Quads", "dumbbell", "squat", "compound"],
    ["leg-press", "Leg Press", "Quads", "machine", "squat", "compound"],
    ["hack", "Hack Squat", "Quads", "machine", "squat", "compound"],
    ["bw-squat", "Bodyweight Squat", "Quads", "bodyweight", "squat", "compound"],
    ["split-squat", "Split Squat", "Quads", "bodyweight", "lunge", "compound"],
    ["lunge", "Walking Lunge", "Quads", "bodyweight", "lunge", "compound"],
    ["db-lunge", "Dumbbell Lunge", "Quads", "dumbbell", "lunge", "compound"],
    ["leg-ext", "Leg Extension", "Quads", "machine", "quad-iso", "isolation"],
    ["step-up", "Step-Up", "Quads", "bodyweight", "lunge", "compound"],

    ["leg-curl", "Lying Leg Curl", "Hamstrings", "machine", "ham-iso", "isolation"],
    ["nordic", "Nordic Curl", "Hamstrings", "bodyweight", "ham-iso", "isolation"],
    ["sl-rdl", "Single-Leg RDL", "Hamstrings", "dumbbell", "hinge", "compound"],

    ["hip-thrust", "Barbell Hip Thrust", "Glutes", "barbell", "glute", "compound"],
    ["glute-bridge", "Glute Bridge", "Glutes", "bodyweight", "glute", "compound"],
    ["db-hip-thrust", "Dumbbell Hip Thrust", "Glutes", "dumbbell", "glute", "compound"],
    ["cable-kick", "Cable Kickback", "Glutes", "cable", "glute", "isolation"],
    ["kb-swing", "Kettlebell Swing", "Glutes", "kettlebell", "hinge", "compound"],

    ["calf-raise", "Standing Calf Raise", "Calves", "machine", "calf", "isolation"],
    ["db-calf", "Dumbbell Calf Raise", "Calves", "dumbbell", "calf", "isolation"],
    ["bw-calf", "Bodyweight Calf Raise", "Calves", "bodyweight", "calf", "isolation"],

    ["plank", "Plank", "Core", "bodyweight", "core", "isolation"],
    ["bw-curl", "Chin-Up Hold", "Biceps", "bodyweight", "curl", "isolation"],
    ["dead-bug", "Dead Bug", "Core", "bodyweight", "core", "isolation"],
    ["hanging-knee", "Hanging Knee Raise", "Core", "bodyweight", "core", "isolation"],
    ["cable-crunch", "Cable Crunch", "Core", "cable", "core", "isolation"],
    ["ab-wheel", "Ab Wheel", "Core", "bodyweight", "core", "isolation"],
    ["side-plank", "Side Plank", "Core", "bodyweight", "core", "isolation"],
    ["pallof", "Pallof Press", "Core", "cable", "core", "isolation"],
    ["russian-twist", "Russian Twist", "Core", "bodyweight", "core", "isolation"],

    ["farmer", "Farmer Carry", "Full body", "dumbbell", "carry", "compound"],
    ["burpee", "Burpee", "Full body", "bodyweight", "conditioning", "compound"],
    ["mountain", "Mountain Climber", "Full body", "bodyweight", "conditioning", "compound"],
    ["kb-clean", "Kettlebell Clean", "Full body", "kettlebell", "power", "compound"],
    ["thruster", "Dumbbell Thruster", "Full body", "dumbbell", "power", "compound"],
    ["jump-squat", "Jump Squat", "Full body", "bodyweight", "power", "compound"],

    ["walk", "Walk", "Cardio", "bodyweight", "cardio", "cardio"],
    ["run", "Run", "Cardio", "bodyweight", "cardio", "cardio"],
    ["bike", "Bike", "Cardio", "machine", "cardio", "cardio"],
    ["row-erg", "Rower", "Cardio", "machine", "cardio", "cardio"],
    ["jump-rope", "Jump Rope", "Cardio", "bodyweight", "cardio", "cardio"],
  ];

  const LIBRARY = RAW.map((r) => ({
    id: r[0],
    name: r[1],
    muscle: r[2],
    equipment: r[3],
    swap: r[4],
    kind: r[5],
  }));

  const BY_ID = {};
  LIBRARY.forEach((ex) => {
    BY_ID[ex.id] = ex;
  });

  function round1(n) {
    if (C && C.round1) return C.round1(n);
    return Math.round((Number(n) + Number.EPSILON) * 10) / 10;
  }
  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }
  function uid(prefix) {
    return (prefix || "g") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function defaultSettings() {
    return {
      restDefault: 90,
      restSound: true,
      restVibrate: true,
      barWeight: null,
      trainingBump: { enabled: false, kcal: 200, protein: 20, carbs: 30, fat: 0 },
      lastGoal: "recomp",
      lastDays: 4,
      lastEquipment: "gym",
    };
  }

  function emptyGym() {
    return {
      settings: defaultSettings(),
      plan: null,
      workouts: [],
      activeWorkout: null,
      strengthGoals: [],
      exerciseNotes: {},
      measurements: [],
      cardio: [],
      customExercises: [],
      rest: null,
      prs: {},
    };
  }

  function migrateGym(raw) {
    const g = raw && typeof raw === "object" ? raw : emptyGym();
    if (!raw || typeof raw !== "object") return g;
    const blank = emptyGym();
    Object.keys(blank).forEach((k) => {
      if (g[k] == null) g[k] = blank[k];
    });
    g.settings = Object.assign(defaultSettings(), g.settings || {});
    g.settings.trainingBump = Object.assign(defaultSettings().trainingBump, g.settings.trainingBump || {});
    g.workouts = Array.isArray(g.workouts) ? g.workouts : [];
    g.strengthGoals = Array.isArray(g.strengthGoals) ? g.strengthGoals : [];
    g.measurements = Array.isArray(g.measurements) ? g.measurements : [];
    g.cardio = Array.isArray(g.cardio) ? g.cardio : [];
    g.customExercises = Array.isArray(g.customExercises) ? g.customExercises : [];
    g.exerciseNotes = g.exerciseNotes && typeof g.exerciseNotes === "object" ? g.exerciseNotes : {};
    g.prs = g.prs && typeof g.prs === "object" ? g.prs : {};
    return g;
  }

  function allExercises(gym) {
    const custom = ((gym && gym.customExercises) || []).map((ex) => ({
      id: ex.id,
      name: ex.name,
      muscle: ex.muscle || "Full body",
      equipment: ex.equipment || "bodyweight",
      swap: ex.swap || "custom-" + ex.id,
      kind: ex.kind || "compound",
      custom: true,
    }));
    return LIBRARY.concat(custom);
  }

  function findExercise(id, gym) {
    if (!id) return null;
    if (BY_ID[id]) return BY_ID[id];
    const list = (gym && gym.customExercises) || [];
    return list.find((ex) => ex.id === id) || null;
  }

  function exerciseName(id, gym) {
    const ex = findExercise(id, gym);
    return (ex && ex.name) || id || "Exercise";
  }

  function equipmentOk(ex, equipment) {
    if (!ex) return false;
    if (ex.kind === "cardio") return true;
    if (equipment === "gym") return true;
    if (equipment === "dumbbells") return ex.equipment === "dumbbell" || ex.equipment === "bodyweight" || ex.equipment === "kettlebell";
    return ex.equipment === "bodyweight";
  }

  function libraryFiltered(opts) {
    const o = opts || {};
    const gym = o.gym;
    const q = String(o.q || "").trim().toLowerCase();
    return allExercises(gym).filter((ex) => {
      if (o.muscle && o.muscle !== "all" && ex.muscle !== o.muscle) return false;
      if (o.equipment && o.equipment !== "all" && !equipmentOk(ex, o.equipment) && o.strictEquip) return false;
      if (o.equipment && o.equipment !== "all" && o.equipment !== "gym") {
        if (o.equipment === "dumbbells" && !(ex.equipment === "dumbbell" || ex.equipment === "bodyweight" || ex.equipment === "kettlebell" || ex.kind === "cardio")) return false;
        if (o.equipment === "home" && !(ex.equipment === "bodyweight" || ex.kind === "cardio")) return false;
      }
      if (q && ex.name.toLowerCase().indexOf(q) < 0 && ex.muscle.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function swapsFor(exerciseId, equipment, gym) {
    const ex = findExercise(exerciseId, gym);
    if (!ex) return [];
    return allExercises(gym).filter((other) => {
      if (other.id === ex.id) return false;
      if (other.kind === "cardio") return false;
      if (other.swap !== ex.swap && other.muscle !== ex.muscle) return false;
      if (other.swap !== ex.swap) return false;
      return equipmentOk(other, equipment || "gym") || other.equipment === ex.equipment;
    });
  }

  function pick(ids, equipment) {
    for (let i = 0; i < ids.length; i++) {
      const ex = BY_ID[ids[i]];
      if (ex && equipmentOk(ex, equipment)) return ex.id;
    }
    const first = BY_ID[ids[0]];
    if (first) {
      const fallback = LIBRARY.find((ex) => equipmentOk(ex, equipment) && (ex.swap === first.swap || ex.muscle === first.muscle) && ex.kind !== "cardio");
      if (fallback) return fallback.id;
    }
    return ids[0];
  }

  function schemeFor(goal, kind) {
    if (goal === "strength") {
      if (kind === "compound") return { sets: 5, repsMin: 3, repsMax: 5, restSec: 180 };
      return { sets: 3, repsMin: 6, repsMax: 8, restSec: 120 };
    }
    if (goal === "cut") {
      if (kind === "compound") return { sets: 3, repsMin: 8, repsMax: 12, restSec: 75 };
      return { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 };
    }
    if (goal === "bulk") {
      if (kind === "compound") return { sets: 4, repsMin: 6, repsMax: 10, restSec: 120 };
      return { sets: 3, repsMin: 10, repsMax: 12, restSec: 75 };
    }
    if (goal === "athletic") {
      if (kind === "compound") return { sets: 4, repsMin: 5, repsMax: 8, restSec: 120 };
      return { sets: 3, repsMin: 8, repsMax: 12, restSec: 60 };
    }
    if (kind === "compound") return { sets: 4, repsMin: 6, repsMax: 10, restSec: 120 };
    return { sets: 3, repsMin: 10, repsMax: 12, restSec: 75 };
  }

  function slot(ids, equipment, goal) {
    const id = pick(ids, equipment);
    const ex = BY_ID[id] || { kind: "compound" };
    const sch = schemeFor(goal, ex.kind);
    return { exerciseId: id, sets: sch.sets, repsMin: sch.repsMin, repsMax: sch.repsMax, restSec: sch.restSec };
  }

  function weekdaysFor(days) {
    const n = clamp(Number(days) || 3, 2, 6);
    if (n === 2) return [1, 4];
    if (n === 3) return [1, 3, 5];
    if (n === 4) return [1, 2, 4, 5];
    if (n === 5) return [1, 2, 3, 4, 5];
    return [1, 2, 3, 4, 5, 6];
  }

  function dayTemplates(days, goal, equipment) {
    const n = clamp(Number(days) || 3, 2, 6);
    const eq = equipment || "gym";
    const g = goal || "recomp";
    const S = (ids) => slot(ids, eq, g);
    const fullA = {
      name: "Full body A",
      exercises: [
        S(["squat", "goblet", "bw-squat"]),
        S(["bench", "db-bench", "pushup"]),
        S(["bb-row", "db-row", "inverted-row"]),
        S(["rdl", "db-rdl", "glute-bridge"]),
        S(["plank", "dead-bug"]),
      ],
    };
    const fullB = {
      name: "Full body B",
      exercises: [
        S(["deadlift", "db-rdl", "glute-bridge"]),
        S(["ohp", "db-ohp", "pike-pushup"]),
        S(["pullup", "lat-pulldown", "chinup", "inverted-row"]),
        S(["lunge", "db-lunge", "split-squat"]),
        S(["lat-raise", "prone-y"]),
      ],
    };
    const fullC = {
      name: "Full body C",
      exercises: [
        S(["front-squat", "goblet", "bw-squat"]),
        S(["incline-bb", "incline-db", "decline-pushup"]),
        S(["cable-row", "db-row", "inverted-row"]),
        S(["hip-thrust", "db-hip-thrust", "glute-bridge"]),
        S(["farmer", "plank"]),
      ],
    };
    const upperA = {
      name: "Upper A",
      exercises: [
        S(["bench", "db-bench", "pushup"]),
        S(["bb-row", "db-row", "inverted-row"]),
        S(["ohp", "db-ohp", "pike-pushup"]),
        S(["lat-pulldown", "pullup", "chinup"]),
        S(["db-curl", "chinup", "bw-curl"]),
        S(["tri-pushdown", "diamond-pushup", "bench-dip"]),
      ],
    };
    const lowerA = {
      name: "Lower A",
      exercises: [
        S(["squat", "goblet", "bw-squat"]),
        S(["rdl", "db-rdl", "glute-bridge"]),
        S(["leg-press", "goblet", "lunge"]),
        S(["leg-curl", "nordic", "sl-rdl"]),
        S(["calf-raise", "db-calf", "bw-calf"]),
        S(["plank"]),
      ],
    };
    const upperB = {
      name: "Upper B",
      exercises: [
        S(["incline-bb", "incline-db", "decline-pushup"]),
        S(["pullup", "lat-pulldown", "inverted-row"]),
        S(["db-ohp", "ohp", "pike-pushup"]),
        S(["cable-row", "db-row", "inverted-row"]),
        S(["lat-raise", "prone-y"]),
        S(["hammer", "db-curl", "bw-curl"]),
      ],
    };
    const lowerB = {
      name: "Lower B",
      exercises: [
        S(["deadlift", "db-rdl", "glute-bridge"]),
        S(["front-squat", "goblet", "split-squat"]),
        S(["hip-thrust", "db-hip-thrust", "glute-bridge"]),
        S(["db-lunge", "lunge"]),
        S(["bw-calf", "db-calf"]),
        S(["hanging-knee", "dead-bug"]),
      ],
    };
    const push = {
      name: "Push",
      exercises: [
        S(["bench", "db-bench", "pushup"]),
        S(["ohp", "db-ohp", "pike-pushup"]),
        S(["incline-db", "incline-bb", "decline-pushup"]),
        S(["lat-raise", "prone-y"]),
        S(["tri-pushdown", "oh-tri", "diamond-pushup"]),
      ],
    };
    const pull = {
      name: "Pull",
      exercises: [
        S(["deadlift", "db-rdl", "superman"]),
        S(["pullup", "lat-pulldown", "chinup"]),
        S(["bb-row", "db-row", "inverted-row"]),
        S(["face-pull", "rear-fly", "superman"]),
        S(["bb-curl", "db-curl", "hammer", "bw-curl"]),
      ],
    };
    const legs = {
      name: "Legs",
      exercises: [
        S(["squat", "goblet", "bw-squat"]),
        S(["rdl", "db-rdl", "sl-rdl"]),
        S(["leg-press", "lunge", "split-squat"]),
        S(["leg-curl", "nordic"]),
        S(["calf-raise", "bw-calf"]),
      ],
    };
    const cond = {
      name: "Conditioning",
      exercises: [
        S(["kb-swing", "jump-squat", "burpee"]),
        S(["farmer", "mountain"]),
        S(["thruster", "burpee"]),
        S(["plank"]),
      ],
    };

    let daysOut;
    if (n === 2) daysOut = [fullA, fullB];
    else if (n === 3) daysOut = g === "strength" ? [fullA, fullB, fullC] : [push, pull, legs];
    else if (n === 4) daysOut = [upperA, lowerA, upperB, lowerB];
    else if (n === 5) daysOut = [upperA, lowerA, push, pull, legs];
    else daysOut = [push, pull, legs, Object.assign({}, push, { name: "Push B" }), Object.assign({}, pull, { name: "Pull B" }), Object.assign({}, legs, { name: "Legs B" })];

    if (g === "cut" || g === "athletic") {
      daysOut = daysOut.map((d, i) => {
        if (i !== daysOut.length - 1) return d;
        return { name: d.name, exercises: d.exercises.concat([S(["burpee", "mountain", "jump-rope"])]) };
      });
    }
    if (g === "athletic" && n >= 3) {
      daysOut[daysOut.length - 1] = cond;
    }
    return daysOut;
  }

  function generatePlan(opts) {
    const o = opts || {};
    const goal = GOALS.some((x) => x.id === o.goal) ? o.goal : "recomp";
    const daysPerWeek = clamp(Number(o.daysPerWeek) || 4, 2, 6);
    const equipment = EQUIPMENT.some((x) => x.id === o.equipment) ? o.equipment : "gym";
    const templates = dayTemplates(daysPerWeek, goal, equipment);
    const weekdays = weekdaysFor(daysPerWeek);
    const goalMeta = GOALS.find((x) => x.id === goal);
    const days = templates.map((t, i) => ({
      id: uid("gd"),
      name: t.name,
      weekday: weekdays[i],
      exercises: t.exercises.map((ex) => Object.assign({ id: uid("ge") }, ex)),
    }));
    return {
      id: uid("gp"),
      name: (goalMeta ? goalMeta.label : "Training") + " · " + daysPerWeek + " days",
      goal: goal,
      daysPerWeek: daysPerWeek,
      equipment: equipment,
      days: days,
      active: true,
      createdOn: o.today || (C && C.localISODate ? C.localISODate() : ""),
    };
  }

  function emptyCustomPlan(opts) {
    const o = opts || {};
    const daysPerWeek = clamp(Number(o.daysPerWeek) || 3, 2, 6);
    const weekdays = weekdaysFor(daysPerWeek);
    const days = [];
    for (let i = 0; i < daysPerWeek; i++) {
      days.push({ id: uid("gd"), name: "Day " + (i + 1), weekday: weekdays[i], exercises: [] });
    }
    return {
      id: uid("gp"),
      name: o.name || "Custom plan",
      goal: o.goal || "recomp",
      daysPerWeek: daysPerWeek,
      equipment: o.equipment || "gym",
      days: days,
      active: true,
      createdOn: o.today || "",
    };
  }

  function weekdayOf(iso) {
    const d = new Date(String(iso) + "T12:00:00");
    return d.getDay();
  }

  function plannedDayFor(plan, iso) {
    if (!plan || !plan.active || !plan.days) return null;
    const wd = weekdayOf(iso);
    return plan.days.find((d) => Number(d.weekday) === wd) || null;
  }

  function workoutsOn(gym, iso) {
    return ((gym && gym.workouts) || []).filter((w) => w.date === iso);
  }

  function isTrainingDay(gym, iso) {
    if (workoutsOn(gym, iso).length) return true;
    if (gym && gym.activeWorkout && gym.activeWorkout.date === iso) return true;
    return !!plannedDayFor(gym && gym.plan, iso);
  }

  function trainingBumpFor(gym, iso) {
    const bump = gym && gym.settings && gym.settings.trainingBump;
    if (!bump || !bump.enabled) return null;
    if (!isTrainingDay(gym, iso)) return null;
    return {
      kcal: Number(bump.kcal) || 0,
      protein: Number(bump.protein) || 0,
      carbs: Number(bump.carbs) || 0,
      fat: Number(bump.fat) || 0,
    };
  }

  function epley1rm(weight, reps) {
    const w = Number(weight);
    const r = Number(reps);
    if (!isFinite(w) || w <= 0 || !isFinite(r) || r <= 0) return 0;
    if (r === 1) return round1(w);
    return round1(w * (1 + r / 30));
  }

  function setVolume(set) {
    if (!set || set.done === false) return 0;
    const w = Number(set.weight) || 0;
    const r = Number(set.reps) || 0;
    if (w < 0 || r <= 0) return 0;
    return w * r;
  }

  function exerciseVolume(block) {
    return ((block && block.sets) || []).reduce((sum, s) => sum + setVolume(s), 0);
  }

  function workoutVolume(workout) {
    return ((workout && workout.exercises) || []).reduce((sum, ex) => sum + exerciseVolume(ex), 0);
  }

  function completedSets(block) {
    return ((block && block.sets) || []).filter((s) => s.done && Number(s.reps) > 0);
  }

  function lastSession(gym, exerciseId, exceptWorkoutId) {
    const list = ((gym && gym.workouts) || []).slice().sort((a, b) => {
      const da = (a.date || "") + (a.endedAt || a.startedAt || "");
      const db = (b.date || "") + (b.endedAt || b.startedAt || "");
      return db.localeCompare(da);
    });
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      if (exceptWorkoutId && w.id === exceptWorkoutId) continue;
      const block = (w.exercises || []).find((ex) => ex.exerciseId === exerciseId);
      if (block && completedSets(block).length) return { workout: w, block: block };
    }
    return null;
  }

  function prefillSets(gym, exerciseId, count, exceptWorkoutId) {
    const last = lastSession(gym, exerciseId, exceptWorkoutId);
    const n = Math.max(1, Number(count) || 3);
    const sets = [];
    for (let i = 0; i < n; i++) {
      const src = last && last.block.sets && last.block.sets[i];
      const fallback = last && last.block.sets && last.block.sets.filter((s) => s.done).slice(-1)[0];
      const use = src && (src.weight != null || src.reps != null) ? src : fallback;
      sets.push({
        weight: use && use.weight != null ? Number(use.weight) : "",
        reps: use && use.reps != null ? Number(use.reps) : "",
        done: false,
      });
    }
    return sets;
  }

  function computePrs(gym) {
    const prs = {};
    ((gym && gym.workouts) || []).forEach((w) => {
      (w.exercises || []).forEach((block) => {
        const id = block.exerciseId;
        if (!id) return;
        if (!prs[id]) prs[id] = { bestWeight: 0, bestE1rm: 0, bestVolume: 0, bestWeightDate: "", bestE1rmDate: "", bestVolumeDate: "" };
        const rec = prs[id];
        const vol = exerciseVolume(block);
        if (vol > rec.bestVolume) {
          rec.bestVolume = round1(vol);
          rec.bestVolumeDate = w.date;
        }
        completedSets(block).forEach((s) => {
          const wt = Number(s.weight) || 0;
          const e1 = epley1rm(wt, s.reps);
          if (wt > rec.bestWeight) {
            rec.bestWeight = wt;
            rec.bestWeightDate = w.date;
          }
          if (e1 > rec.bestE1rm) {
            rec.bestE1rm = e1;
            rec.bestE1rmDate = w.date;
          }
        });
      });
    });
    return prs;
  }

  function sessionPrHits(gym, workout) {
    const before = computePrs({ workouts: ((gym && gym.workouts) || []).filter((w) => w.id !== (workout && workout.id)) });
    const hits = [];
    ((workout && workout.exercises) || []).forEach((block) => {
      const prev = before[block.exerciseId] || { bestWeight: 0, bestE1rm: 0, bestVolume: 0 };
      let bestW = 0;
      let bestE = 0;
      completedSets(block).forEach((s) => {
        bestW = Math.max(bestW, Number(s.weight) || 0);
        bestE = Math.max(bestE, epley1rm(s.weight, s.reps));
      });
      const vol = exerciseVolume(block);
      const kinds = [];
      if (bestW > (prev.bestWeight || 0) && bestW > 0) kinds.push("weight");
      if (bestE > (prev.bestE1rm || 0) && bestE > 0) kinds.push("e1rm");
      if (vol > (prev.bestVolume || 0) && vol > 0) kinds.push("volume");
      if (kinds.length) hits.push({ exerciseId: block.exerciseId, kinds: kinds, bestWeight: bestW, bestE1rm: bestE, volume: vol });
    });
    return hits;
  }

  function overloadNudge(block, planEx, units) {
    const sets = completedSets(block);
    if (!sets.length) return null;
    const target = planEx && planEx.repsMax ? Number(planEx.repsMax) : null;
    const top = target || Math.max.apply(null, sets.map((s) => Number(s.reps) || 0));
    if (!top) return null;
    const need = planEx && planEx.sets ? Number(planEx.sets) : sets.length;
    if (sets.length < need) return null;
    if (!sets.every((s) => Number(s.reps) >= top)) return null;
    const bump = units === "metric" ? 2.5 : 5;
    const lastW = Number(sets[sets.length - 1].weight) || 0;
    return {
      bump: bump,
      nextWeight: lastW ? round1(lastW + bump) : null,
      repsMax: top,
      message:
        "You hit " +
        top +
        " reps on every working set. Next session, try +" +
        bump +
        (units === "metric" ? " kg" : " lb") +
        (lastW ? " (" + round1(lastW + bump) + ")" : "") +
        ".",
    };
  }

  function platesFor(units) {
    if (units === "metric") return [25, 20, 15, 10, 5, 2.5, 1.25];
    return [45, 35, 25, 10, 5, 2.5];
  }

  function defaultBar(units) {
    return units === "metric" ? 20 : 45;
  }

  function plateCalc(target, bar, units) {
    const t = Number(target);
    const b = Number(bar);
    if (!isFinite(t) || !isFinite(b) || t <= 0 || b < 0) return { ok: false, error: "Enter a target weight and bar weight." };
    if (t < b) return { ok: false, error: "Target is lighter than the bar." };
    let remain = round1((t - b) / 2);
    const plates = [];
    platesFor(units).forEach((p) => {
      const count = Math.floor((remain + 1e-9) / p);
      if (count > 0) {
        plates.push({ plate: p, count: count });
        remain = round1(remain - count * p);
      }
    });
    return {
      ok: remain < 0.05,
      target: t,
      bar: b,
      perSide: plates,
      leftover: remain < 0.05 ? 0 : remain,
      loadable: round1(b + plates.reduce((s, x) => s + x.plate * x.count, 0) * 2),
      error: remain >= 0.05 ? "Closest load is " + round1(b + ((t - b) / 2 - remain) * 2) + " with standard plates." : "",
    };
  }

  function convertWeight(val, toMetric) {
    const n = Number(val);
    if (!isFinite(n)) return val;
    if (!C) return n;
    return round1(toMetric ? C.lbToKg(n) : C.kgToLb(n));
  }
  function convertLength(val, toMetric) {
    const n = Number(val);
    if (!isFinite(n)) return val;
    if (!C) return n;
    return round1(toMetric ? C.inToCm(n) : C.cmToIn(n));
  }

  function convertGymUnits(gym, toMetric) {
    const g = migrateGym(gym);
    const convSet = (s) => {
      if (s && s.weight !== "" && s.weight != null) s.weight = convertWeight(s.weight, toMetric);
    };
    const convWorkout = (w) => {
      (w.exercises || []).forEach((ex) => (ex.sets || []).forEach(convSet));
    };
    (g.workouts || []).forEach(convWorkout);
    if (g.activeWorkout) convWorkout(g.activeWorkout);
    (g.strengthGoals || []).forEach((goal) => {
      if (goal.targetWeight != null && goal.targetWeight !== "") goal.targetWeight = convertWeight(goal.targetWeight, toMetric);
    });
    (g.measurements || []).forEach((m) => {
      MEASURE_FIELDS.forEach((f) => {
        if (m[f.id] != null && m[f.id] !== "") m[f.id] = convertLength(m[f.id], toMetric);
      });
    });
    if (g.settings && g.settings.barWeight != null && g.settings.barWeight !== "") {
      g.settings.barWeight = convertWeight(g.settings.barWeight, toMetric);
    }
    g.prs = computePrs(g);
    return g;
  }

  function startWorkoutFromPlan(gym, planDay, iso, units) {
    const g = migrateGym(gym);
    const day = planDay || {};
    const workout = {
      id: uid("gw"),
      date: iso,
      startedAt: new Date().toISOString(),
      endedAt: null,
      name: day.name || "Workout",
      planDayId: day.id || null,
      notes: "",
      exercises: (day.exercises || []).map((pex) => {
        const note = (g.exerciseNotes && g.exerciseNotes[pex.exerciseId]) || "";
        return {
          id: uid("gx"),
          exerciseId: pex.exerciseId,
          name: exerciseName(pex.exerciseId, g),
          notes: note,
          plan: { sets: pex.sets, repsMin: pex.repsMin, repsMax: pex.repsMax, restSec: pex.restSec },
          sets: prefillSets(g, pex.exerciseId, pex.sets || 3),
        };
      }),
      cardio: [],
    };
    g.activeWorkout = workout;
    return g;
  }

  function startEmptyWorkout(iso) {
    return {
      id: uid("gw"),
      date: iso,
      startedAt: new Date().toISOString(),
      endedAt: null,
      name: "Workout",
      planDayId: null,
      notes: "",
      exercises: [],
      cardio: [],
    };
  }

  function repeatWorkout(gym, workout, iso) {
    const g = migrateGym(gym);
    const src = workout || {};
    return {
      id: uid("gw"),
      date: iso,
      startedAt: new Date().toISOString(),
      endedAt: null,
      name: src.name || "Workout",
      planDayId: src.planDayId || null,
      notes: "",
      exercises: (src.exercises || []).map((ex) => ({
        id: uid("gx"),
        exerciseId: ex.exerciseId,
        name: ex.name || exerciseName(ex.exerciseId, g),
        notes: (g.exerciseNotes && g.exerciseNotes[ex.exerciseId]) || ex.notes || "",
        plan: ex.plan || null,
        sets: (ex.sets || []).map((s) => ({ weight: s.weight, reps: s.reps, done: false })),
      })),
      cardio: [],
    };
  }

  function addExerciseToWorkout(gym, workout, exerciseId, sets) {
    const g = migrateGym(gym);
    const w = workout;
    const n = sets || 3;
    w.exercises = w.exercises || [];
    w.exercises.push({
      id: uid("gx"),
      exerciseId: exerciseId,
      name: exerciseName(exerciseId, g),
      notes: (g.exerciseNotes && g.exerciseNotes[exerciseId]) || "",
      plan: { sets: n, repsMin: 8, repsMax: 12, restSec: (g.settings && g.settings.restDefault) || 90 },
      sets: prefillSets(g, exerciseId, n, w.id),
    });
    return w;
  }

  function swapExercise(workout, blockId, newExerciseId, gym) {
    const block = ((workout && workout.exercises) || []).find((ex) => ex.id === blockId);
    if (!block) return workout;
    block.exerciseId = newExerciseId;
    block.name = exerciseName(newExerciseId, gym);
    block.notes = (gym && gym.exerciseNotes && gym.exerciseNotes[newExerciseId]) || "";
    block.sets = prefillSets(gym, newExerciseId, (block.sets || []).length || 3, workout.id);
    return workout;
  }

  function finishWorkout(gym, workout) {
    const g = migrateGym(gym);
    const done = Object.assign({}, workout, { endedAt: new Date().toISOString() });
    (done.exercises || []).forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        if (!s.done && Number(s.reps) > 0) s.done = true;
      });
      if (ex.notes) g.exerciseNotes[ex.exerciseId] = ex.notes;
    });
    g.workouts = (g.workouts || []).filter((w) => w.id !== done.id).concat([done]);
    g.activeWorkout = null;
    g.rest = null;
    g.prs = computePrs(g);
    (g.strengthGoals || []).forEach((goal) => {
      if (goal.completedOn) return;
      if (goalHit(g, goal)) goal.completedOn = done.date;
    });
    return { gym: g, workout: done, prs: sessionPrHits({ workouts: g.workouts }, done) };
  }

  function bestReps(gym, exerciseId) {
    let best = 0;
    ((gym && gym.workouts) || []).forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        if (ex.exerciseId !== exerciseId) return;
        completedSets(ex).forEach((s) => {
          best = Math.max(best, Number(s.reps) || 0);
        });
      });
    });
    return best;
  }

  function goalNeeds(goal) {
    return {
      weight: goal && goal.targetWeight != null && goal.targetWeight !== "",
      reps: goal && goal.targetReps != null && goal.targetReps !== "",
    };
  }

  function goalHit(gym, goal) {
    const need = goalNeeds(goal);
    if (!need.weight && !need.reps) return false;
    const prs = (gym && gym.prs) || computePrs(gym);
    const pr = prs[goal.exerciseId] || { bestWeight: 0 };
    if (need.weight && (Number(pr.bestWeight) || 0) < Number(goal.targetWeight)) return false;
    if (need.reps && bestReps(gym, goal.exerciseId) < Number(goal.targetReps)) return false;
    return true;
  }

  function goalProgress(gym, goal) {
    const prs = (gym && gym.prs) || computePrs(gym);
    const pr = prs[goal.exerciseId] || { bestWeight: 0 };
    const reps = bestReps(gym, goal.exerciseId);
    const need = goalNeeds(goal);
    const parts = [];
    if (need.weight) parts.push(Math.min(1, (Number(pr.bestWeight) || 0) / Number(goal.targetWeight)));
    if (need.reps) parts.push(Math.min(1, reps / Number(goal.targetReps)));
    const pct = parts.length ? Math.min.apply(null, parts) : 0;
    return {
      pct: pct,
      bestWeight: pr.bestWeight || 0,
      bestReps: reps,
      done: !!goal.completedOn || pct >= 1,
    };
  }

  function gymStreak(gym, today) {
    const dates = new Set(((gym && gym.workouts) || []).map((w) => w.date).filter(Boolean));
    const add = (iso, n) => (C && C.addDaysISO ? C.addDaysISO(iso, n) : iso);
    let best = 0;
    let run = 0;
    const sorted = Array.from(dates).sort();
    let prev = null;
    sorted.forEach((d) => {
      if (prev && add(prev, 1) === d) run += 1;
      else run = 1;
      if (run > best) best = run;
      prev = d;
    });
    let current = 0;
    let cursor = today;
    if (!dates.has(today)) {
      const y = add(today, -1);
      if (!dates.has(y)) return { current: 0, best: best, sessions: dates.size };
      cursor = y;
    }
    while (dates.has(cursor)) {
      current += 1;
      cursor = add(cursor, -1);
    }
    return { current: current, best: Math.max(best, current), sessions: ((gym && gym.workouts) || []).length };
  }

  function weekSessions(gym, weekStart) {
    const end = C && C.addDaysISO ? C.addDaysISO(weekStart, 6) : weekStart;
    return ((gym && gym.workouts) || []).filter((w) => w.date >= weekStart && w.date <= end).length;
  }

  function incrementFor(units, small) {
    if (units === "metric") return small ? 1.25 : 2.5;
    return small ? 2.5 : 5;
  }

  function formatPlates(result, unit) {
    if (!result || !result.perSide) return "";
    if (!result.perSide.length) return "Bar only";
    return result.perSide.map((p) => p.count + "×" + p.plate + " " + unit).join(" + ") + " per side";
  }

  const api = {
    GOALS: GOALS,
    EQUIPMENT: EQUIPMENT,
    MUSCLES: MUSCLES,
    WEEKDAYS: WEEKDAYS,
    KEY_LIFTS: KEY_LIFTS,
    CARDIO_ACTIVITIES: CARDIO_ACTIVITIES,
    MEASURE_FIELDS: MEASURE_FIELDS,
    LIBRARY: LIBRARY,
    defaultSettings: defaultSettings,
    emptyGym: emptyGym,
    migrateGym: migrateGym,
    allExercises: allExercises,
    findExercise: findExercise,
    exerciseName: exerciseName,
    equipmentOk: equipmentOk,
    libraryFiltered: libraryFiltered,
    swapsFor: swapsFor,
    generatePlan: generatePlan,
    emptyCustomPlan: emptyCustomPlan,
    weekdaysFor: weekdaysFor,
    weekdayOf: weekdayOf,
    plannedDayFor: plannedDayFor,
    workoutsOn: workoutsOn,
    isTrainingDay: isTrainingDay,
    trainingBumpFor: trainingBumpFor,
    epley1rm: epley1rm,
    setVolume: setVolume,
    exerciseVolume: exerciseVolume,
    workoutVolume: workoutVolume,
    lastSession: lastSession,
    prefillSets: prefillSets,
    computePrs: computePrs,
    sessionPrHits: sessionPrHits,
    overloadNudge: overloadNudge,
    platesFor: platesFor,
    defaultBar: defaultBar,
    plateCalc: plateCalc,
    convertGymUnits: convertGymUnits,
    startWorkoutFromPlan: startWorkoutFromPlan,
    startEmptyWorkout: startEmptyWorkout,
    repeatWorkout: repeatWorkout,
    addExerciseToWorkout: addExerciseToWorkout,
    swapExercise: swapExercise,
    finishWorkout: finishWorkout,
    bestReps: bestReps,
    goalHit: goalHit,
    goalProgress: goalProgress,
    gymStreak: gymStreak,
    weekSessions: weekSessions,
    incrementFor: incrementFor,
    formatPlates: formatPlates,
    uid: uid,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPGym = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
