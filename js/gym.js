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

  /* setup, cue, avoid, secondary muscles */
  const CUES = {
    bench: ["Lie with eyes under the bar, feet planted, shoulder blades squeezed.", "Lower to mid-chest, then press up and slightly back.", "Don't bounce the bar or flare the elbows straight out.", ["Triceps", "Shoulders"]],
    "db-bench": ["Lie back with dumbbells over the chest, wrists stacked.", "Press up and in without clanking the bells.", "Don't drop the elbows far below the bench.", ["Triceps", "Shoulders"]],
    "incline-bb": ["Set the bench to about 30°, grip just outside shoulder width.", "Lower to the upper chest and press over the shoulders.", "Don't turn it into a flat press by sitting too upright.", ["Shoulders", "Triceps"]],
    "incline-db": ["Use a moderate incline and start with bells at the upper chest.", "Press up and slightly together, ribs down.", "Don't over-arch to turn it into a flat press.", ["Shoulders", "Triceps"]],
    "machine-chest": ["Set the seat so handles sit at mid-chest.", "Press without locking out hard, then control the return.", "Don't let the shoulders roll forward at the end.", ["Triceps", "Shoulders"]],
    "cable-fly": ["Stand centered, slight forward lean, soft elbows.", "Sweep the handles together in a wide arc.", "Don't turn it into a press by bending the elbows more.", ["Shoulders"]],
    "db-fly": ["Lie flat, bells above the chest, slight elbow bend.", "Open wide, then hug the arms back together.", "Don't go so deep that the shoulders shrug forward.", ["Shoulders"]],
    pushup: ["Hands under shoulders, body in one line from head to heels.", "Lower the chest as a unit, then push the floor away.", "Don't let the hips sag or the head poke forward.", ["Triceps", "Core"]],
    dip: ["Support on parallel bars, slight forward lean.", "Lower until the shoulders are about level with the elbows.", "Don't shrug or drop into a painful depth.", ["Triceps", "Shoulders"]],
    "decline-pushup": ["Feet elevated, hands under shoulders, body straight.", "Lower the chest, then press back to a strong plank.", "Don't pike the hips or collapse the lower back.", ["Shoulders", "Triceps"]],
    deadlift: ["Bar over mid-foot, hips higher than knees, lats tight.", "Push the floor away and stand tall without leaning back.", "Don't round the lower back or yank the bar off the floor.", ["Hamstrings", "Glutes", "Core"]],
    rdl: ["Soft knees, bar close to the thighs, proud chest.", "Hinge the hips back until you feel the hamstrings.", "Don't squat the weight down or round to chase depth.", ["Glutes", "Back"]],
    "db-rdl": ["Hold bells in front of the thighs, knees soft.", "Push the hips back and keep the bells close.", "Don't let the bells drift forward or the back round.", ["Glutes", "Back"]],
    "bb-row": ["Hinge to about 45°, bar hanging under the shoulders.", "Pull to the lower ribs and squeeze the shoulder blades.", "Don't jerk with the lower back or stand up as you row.", ["Biceps", "Core"]],
    "db-row": ["One hand and knee on a bench, back flat.", "Pull the elbow toward the hip, then lower fully.", "Don't rotate the torso to heave the weight.", ["Biceps"]],
    "cable-row": ["Sit tall, feet braced, slight knee bend.", "Pull the handle to the belly and pause.", "Don't rock backward to finish the rep.", ["Biceps"]],
    "machine-row": ["Chest on the pad, handles in a full stretch.", "Drive the elbows back without shrugging.", "Don't yank with momentum.", ["Biceps"]],
    pullup: ["Hang with a shoulder-width overhand grip.", "Pull the chest toward the bar, then lower to a full hang.", "Don't kip unless you mean to, or stop halfway down.", ["Biceps", "Core"]],
    chinup: ["Underhand grip, hang long through the shoulders.", "Pull until the chin clears the bar, then control down.", "Don't swing or shrug at the top.", ["Biceps"]],
    "lat-pulldown": ["Thighs locked, slight lean, grip just outside shoulders.", "Pull the bar to the upper chest and lead with the elbows.", "Don't yank behind the neck or lean way back.", ["Biceps"]],
    "inverted-row": ["Body straight under a bar or rings, heels down.", "Pull the chest to the bar and keep the hips up.", "Don't sag the hips or crane the neck.", ["Biceps", "Core"]],
    "face-pull": ["Rope at face height, step back to tension the cable.", "Pull toward the forehead and rotate the hands apart.", "Don't shrug or turn it into a heavy row.", ["Shoulders"]],
    "db-shrug": ["Stand tall, bells at the sides, arms long.", "Elevate the shoulders straight up, then lower slowly.", "Don't roll the shoulders or bend the elbows.", []],
    superman: ["Lie face down, arms long, legs straight.", "Lift the chest and thighs a few inches and breathe.", "Don't crank the neck up to look forward.", ["Glutes"]],
    "good-morning": ["Bar on the upper back, soft knees, brace.", "Hinge until the torso is near parallel, then stand.", "Don't round the back or turn it into a squat.", ["Glutes", "Back"]],
    ohp: ["Bar on the front delts, grip just outside shoulders.", "Press overhead and move the head through at lockout.", "Don't lean back hard or press the bar forward.", ["Triceps", "Core"]],
    "db-ohp": ["Bells at shoulder height, wrists stacked, ribs down.", "Press up and slightly in without banging the bells.", "Don't over-arch or let the elbows flare wildly.", ["Triceps"]],
    "machine-ohp": ["Seat so handles start at shoulder height.", "Press up, then lower with control.", "Don't shrug into the top of the rep.", ["Triceps"]],
    "pike-pushup": ["Hips high, head between the hands, body like an inverted V.", "Lower the crown toward the floor, then press up.", "Don't collapse into a regular push-up.", ["Triceps", "Core"]],
    "lat-raise": ["Stand tall, bells at the sides, slight elbow bend.", "Raise to about shoulder height, pinkies slightly up.", "Don't swing or shrug the traps to finish.", []],
    "prone-y": ["Lie face down, arms in a Y, thumbs up.", "Lift the arms without shrugging toward the ears.", "Don't yank the head up.", ["Back"]],
    "cable-lat": ["Stand side-on, cable in the far hand.", "Raise out to the side to shoulder height.", "Don't lean away and turn it into a swing.", []],
    "rear-fly": ["Hinge forward, bells hanging, soft elbows.", "Open the arms out and squeeze the rear delts.", "Don't stand up as you lift.", ["Back"]],
    arnold: ["Start with palms facing you at shoulder height.", "Rotate as you press so palms face forward at the top.", "Don't rush the rotation or over-arch.", ["Triceps"]],
    "bb-curl": ["Stand tall, shoulder-width grip, elbows by the ribs.", "Curl without swinging, then lower fully.", "Don't lean back or let the elbows drift forward.", []],
    "db-curl": ["Arms long, palms forward or rotating as you lift.", "Curl one or both bells and squeeze at the top.", "Don't swing the hips.", []],
    hammer: ["Neutral grip, elbows pinned lightly.", "Curl and keep the wrists straight.", "Don't rock the torso.", []],
    "cable-curl": ["Face the stack, elbows still.", "Curl the handle up and lower to a full stretch.", "Don't step back and lean into the cable.", []],
    "incline-curl": ["Sit back on an incline, arms hanging long.", "Curl without letting the elbows drift forward.", "Don't swing the bells up.", []],
    "close-bench": ["Grip about shoulder width, elbows tucked.", "Lower to the lower chest and press up.", "Don't flare the elbows or bounce the bar.", ["Chest", "Shoulders"]],
    skull: ["Lie flat, bar or EZ bar over the forehead line.", "Bend only at the elbows, then extend.", "Don't flare the elbows or drop the bar toward the face.", []],
    "tri-pushdown": ["Elbows pinned, slight forward lean.", "Push the handle down until the arms are straight.", "Don't let the elbows drift forward.", []],
    "oh-tri": ["Hold one bell overhead, elbows close.", "Lower behind the head, then extend fully.", "Don't flare the elbows wide.", []],
    "bench-dip": ["Hands on a bench behind you, legs out or bent.", "Lower until the upper arms are about parallel.", "Don't shrug or drop into a deep painful range.", ["Chest", "Shoulders"]],
    "diamond-pushup": ["Hands close under the chest, body straight.", "Lower with elbows tracking back, then press up.", "Don't let the hips sag.", ["Chest", "Core"]],
    squat: ["Bar on the upper back, feet about shoulder width.", "Sit down between the hips and keep the knees tracking toes.", "Don't let the knees cave or the chest collapse.", ["Glutes", "Core"]],
    "front-squat": ["Bar on the front delts, elbows high.", "Sit down tall and keep the torso upright.", "Don't let the elbows drop or the heels lift.", ["Glutes", "Core"]],
    goblet: ["Hold one bell at the chest, elbows in.", "Squat between the knees and keep the chest tall.", "Don't let the bell pull you forward.", ["Glutes", "Core"]],
    "leg-press": ["Feet mid-platform, back flat on the pad.", "Lower until the knees are near 90°, then press.", "Don't lock out hard or let the hips roll up.", ["Glutes"]],
    hack: ["Back on the pad, feet slightly forward.", "Squat down under control and drive through mid-foot.", "Don't bounce out of the bottom.", ["Glutes"]],
    "bw-squat": ["Feet about shoulder width, arms forward for balance.", "Sit down and keep the heels planted.", "Don't let the knees cave inward.", ["Glutes"]],
    "split-squat": ["Long stance, torso tall, front foot planted.", "Drop the back knee toward the floor, then drive up.", "Don't let the front knee cave in.", ["Glutes"]],
    lunge: ["Step forward into a stable stance.", "Lower both knees, then push through the front heel.", "Don't slam the back knee or lean onto the toes.", ["Glutes"]],
    "db-lunge": ["Hold bells at the sides, step with control.", "Lower straight down and keep the front shin quiet.", "Don't let the bells pull you forward.", ["Glutes"]],
    "leg-ext": ["Seat so the pad sits above the ankles.", "Extend the knees and pause, then lower slowly.", "Don't swing the weight or lock out violently.", []],
    "step-up": ["Use a knee-height box, whole front foot on top.", "Drive through the top heel and stand tall.", "Don't push off hard with the trailing foot.", ["Glutes"]],
    "leg-curl": ["Pad just above the heels, hips down.", "Curl the heels toward the glutes, then lower slowly.", "Don't lift the hips to cheat the weight.", []],
    nordic: ["Kneel with ankles anchored, body tall.", "Lower slowly toward the floor, then pull back if you can.", "Don't drop uncontrolled onto the hands.", ["Glutes"]],
    "sl-rdl": ["Stand on one leg, soft knee, bell in the opposite hand.", "Hinge until the torso and free leg form a line.", "Don't rotate the hips open or round the back.", ["Glutes", "Back"]],
    "hip-thrust": ["Upper back on a bench, bar over the hips.", "Drive through the heels until the hips are level.", "Don't over-arch the lower back at the top.", ["Hamstrings"]],
    "glute-bridge": ["Lie on your back, feet flat, knees bent.", "Squeeze the glutes and lift the hips.", "Don't push through the toes or over-arch.", ["Hamstrings"]],
    "db-hip-thrust": ["Back on a bench, bell on the hips.", "Drive up and pause with ribs down.", "Don't let the chin jut or the back over-arch.", ["Hamstrings"]],
    "cable-kick": ["Ankle cuff on, slight forward lean.", "Kick back without rotating the hips.", "Don't swing the leg with momentum.", []],
    "kb-swing": ["Hike the bell back, then snap the hips forward.", "The bell floats to about chest height from hip power.", "Don't squat the swing or lift with the arms.", ["Hamstrings", "Core"]],
    "calf-raise": ["Balls of the feet on the platform, knees soft.", "Rise onto the toes, pause, then lower into a stretch.", "Don't bounce out of the bottom.", []],
    "db-calf": ["Hold bells, stand tall, optional step edge.", "Press through the big toe and lower slowly.", "Don't rock the ankles out.", []],
    "bw-calf": ["Stand tall, hold a wall if needed.", "Rise as high as you can, then lower fully.", "Don't bounce or roll onto the outer foot.", []],
    plank: ["Elbows under shoulders, body in one line.", "Brace and breathe without letting the hips drop.", "Don't pike up or sag the lower back.", ["Shoulders"]],
    "bw-curl": ["Hang or hold the top of a chin-up.", "Keep the elbows bent and shoulders packed.", "Don't swing or shrug into the hold.", ["Back"]],
    "dead-bug": ["Lie on your back, arms up, knees over hips.", "Extend the opposite arm and leg while the back stays down.", "Don't let the ribs flare or the low back arch.", []],
    "hanging-knee": ["Hang from a bar, shoulders packed.", "Curl the knees toward the chest without swinging.", "Don't kip or shrug into the hang.", []],
    "cable-crunch": ["Kneel facing the stack, rope by the head.", "Crunch the ribs toward the pelvis.", "Don't pull with the arms or sit the hips back.", []],
    "ab-wheel": ["Kneel, wheel under the shoulders, brace.", "Roll out only as far as the back stays flat.", "Don't let the hips sag as you reach.", ["Shoulders"]],
    "side-plank": ["Elbow under the shoulder, hips stacked.", "Lift the hips and hold a straight line.", "Don't let the top hip roll back.", []],
    pallof: ["Stand side-on to the cable, handle at the chest.", "Press straight out and resist the rotation.", "Don't let the torso twist toward the stack.", []],
    "russian-twist": ["Sit tall, lean back slightly, feet light or down.", "Rotate the ribs side to side with control.", "Don't yank with the arms only.", []],
    farmer: ["Pick up heavy bells, stand tall, ribs down.", "Walk short, quiet steps without leaning.", "Don't shrug or let the bells bang the legs.", ["Core", "Back"]],
    burpee: ["Drop to a plank, chest to the floor if you can.", "Jump the feet in and stand or hop.", "Don't sag the hips on the push-up.", ["Chest", "Core"]],
    mountain: ["Start in a strong plank.", "Drive the knees in one at a time without bouncing the hips.", "Don't pike the hips high.", ["Core"]],
    "kb-clean": ["Bell between the feet, hinge, then zip it up.", "Catch in the rack with the elbow close.", "Don't swing the bell out and bang the wrist.", ["Back", "Shoulders"]],
    thruster: ["Bells at the shoulders, squat down tall.", "Drive up and press overhead in one motion.", "Don't press before the hips finish standing.", ["Quads", "Shoulders"]],
    "jump-squat": ["Feet shoulder width, brace.", "Squat, then jump and land softly.", "Don't land stiff-legged or cave the knees.", ["Quads"]],
    walk: ["Stand tall and start at an easy pace.", "Keep a comfortable stride and relaxed shoulders.", "Don't hunch over a phone the whole time.", []],
    run: ["Easy posture, short quiet steps.", "Land under the hips and breathe steadily.", "Don't overstride or tense the shoulders.", []],
    bike: ["Seat height so the knee stays slightly bent at the bottom.", "Pedal smoothly and keep the hips quiet.", "Don't rock side to side.", []],
    "row-erg": ["Strap in, shins vertical, arms long.", "Drive with the legs, then swing, then pull.", "Don't yank with the arms first.", ["Back", "Quads"]],
    "jump-rope": ["Elbows close, wrists turning the rope.", "Small hops on the balls of the feet.", "Don't jump high or slap the feet.", ["Calves"]],
  };

  const LIBRARY = RAW.map((r) => {
    const cue = CUES[r[0]] || [];
    return {
      id: r[0],
      name: r[1],
      muscle: r[2],
      equipment: r[3],
      swap: r[4],
      kind: r[5],
      setup: cue[0] || "",
      cue: cue[1] || "",
      avoid: cue[2] || "",
      secondary: cue[3] || [],
    };
  });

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
      setup: ex.setup || "Set up so the target muscle can move through a full, controlled range.",
      cue: ex.cue || "Brace, move with control, and stop the set if form breaks.",
      avoid: ex.avoid || "Don't chase reps by shortening the range or using momentum.",
      secondary: ex.secondary || [],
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

  function formFor(id, gym) {
    const ex = findExercise(id, gym) || {};
    const cue = CUES[id];
    return {
      id: id,
      name: ex.name || id || "Exercise",
      muscle: ex.muscle || "Full body",
      secondary: ex.secondary || (cue && cue[3]) || [],
      equipment: ex.equipment || "",
      setup: ex.setup || (cue && cue[0]) || "Set up so the target muscle can move through a full, controlled range.",
      cue: ex.cue || (cue && cue[1]) || "Brace, move with control, and stop the set if form breaks.",
      avoid: ex.avoid || (cue && cue[2]) || "Don't chase reps by shortening the range or using momentum.",
    };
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
      const usable = (s) => s && ((Number(s.weight) || 0) > 0 || (Number(s.reps) || 0) > 0);
      const use = usable(src) ? src : usable(fallback) ? fallback : null;
      sets.push({
        weight: use && use.weight != null && use.weight !== "" ? Number(use.weight) : "",
        reps: use && use.reps != null && use.reps !== "" ? Number(use.reps) : "",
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
        if (!completedSets(block).length) return;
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
    formFor: formFor,
    CUES: CUES,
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
