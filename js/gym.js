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
  const SPORTS = [
    { id: "hunting", label: "Hunting / Rucking", hint: "Pack-carrying legs, single-leg stability, posterior chain, and steady incline work." },
    { id: "football", label: "Football", hint: "Explosive power, posterior chain, rotational core, and upper-body push/pull." },
    { id: "basketball", label: "Basketball", hint: "Vertical jump, lateral agility, landing mechanics, and shoulder durability." },
    { id: "baseball", label: "Baseball / Softball", hint: "Rotational power, cuff health, hip-hinge, and sprint strength." },
    { id: "golf", label: "Golf", hint: "Thoracic and hip mobility, anti-rotation, glute stability, and grip." },
    { id: "tennis", label: "Tennis / Pickleball", hint: "Lateral footwork, shoulder and elbow resilience, rotational core, and stamina." },
    { id: "running", label: "Running / Endurance", hint: "Single-leg strength, calf and Achilles durability, hip stability, and core." },
    { id: "combat", label: "Boxing / MMA", hint: "Rotational snap, neck, core and grip endurance, plus conditioning intervals." },
    { id: "bjj", label: "Jiu-Jitsu (BJJ)", hint: "Gi grip endurance, bridging and guard strength, scramble power, and neck durability." },
    { id: "swimming", label: "Swimming", hint: "Lat and pull power, shoulder stability, and streamline core strength." },
    { id: "cycling", label: "Cycling", hint: "Quad and glute endurance, posterior-chain balance, and lower-back stability." },
    { id: "climbing", label: "Climbing / Grip", hint: "Pulling strength, forearm and grip endurance, lock-off, and core tension." },
    { id: "tactical", label: "Tactical / Functional", hint: "Loaded carries, work capacity, and full-body strength endurance." },
    { id: "mobility", label: "Mobility & Longevity", hint: "Joint health, thoracic and hip control, balance, and bone-density strength." },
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
    "Walk", "Incline walk", "Ruck", "Jog", "Run", "Bike", "Rower", "Elliptical",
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

    ["w-step-up", "Weighted Step-Up", "Quads", "dumbbell", "lunge", "compound"],
    ["ruck", "Ruck Carry", "Full body", "dumbbell", "carry", "compound"],
    ["box-jump", "Box Jump", "Quads", "bodyweight", "power", "compound"],
    ["broad-jump", "Broad Jump", "Full body", "bodyweight", "power", "compound"],
    ["woodchop", "Cable Woodchop", "Core", "cable", "core", "isolation"],
    ["med-chop", "Med-Ball Rotational Throw", "Core", "ball", "core", "compound"],
    ["ext-rot", "Band External Rotation", "Shoulders", "band", "rear-delt", "isolation"],
    ["sled-push", "Sled Push", "Full body", "sled", "carry", "compound"],
    ["sled-pull", "Sled Pull", "Full body", "sled", "carry", "compound"],
    ["copenhagen", "Copenhagen Plank", "Core", "bodyweight", "core", "isolation"],
    ["dead-hang", "Dead Hang", "Back", "bodyweight", "v-pull", "isolation"],
    ["incline-walk", "Incline Walk", "Cardio", "machine", "cardio", "cardio"],
    ["lat-bound", "Lateral Bound", "Quads", "bodyweight", "power", "compound"],
    ["sl-hop", "Single-Leg Hop", "Quads", "bodyweight", "power", "compound"],
    ["sl-calf", "Single-Leg Calf Raise", "Calves", "bodyweight", "calf", "isolation"],
    ["tib-raise", "Tibialis Raise", "Calves", "bodyweight", "calf", "isolation"],
    ["suitcase", "Suitcase Carry", "Core", "dumbbell", "carry", "compound"],
    ["pull-apart", "Band Pull-Apart", "Shoulders", "band", "rear-delt", "isolation"],
    ["hip-9090", "90/90 Hip Switch", "Glutes", "bodyweight", "glute", "isolation"],
    ["open-book", "Open-Book Thoracic Rotation", "Back", "bodyweight", "hinge", "isolation"],
    ["worlds", "World's Greatest Stretch", "Full body", "bodyweight", "core", "isolation"],
    ["wrist-curl", "Wrist Curl", "Biceps", "dumbbell", "curl", "isolation"],
    ["neck-iso", "Neck Isometric", "Full body", "bodyweight", "core", "isolation"],
    ["straight-arm", "Straight-Arm Pulldown", "Back", "cable", "v-pull", "isolation"],
    ["landmine", "Landmine Rotation", "Core", "barbell", "core", "compound"],
    ["oh-carry", "Overhead Carry", "Shoulders", "dumbbell", "carry", "compound"],
    ["rev-lunge", "Reverse Lunge", "Quads", "bodyweight", "lunge", "compound"],
    ["sl-squat", "Single-Leg Squat", "Quads", "bodyweight", "squat", "compound"],
    ["scap-pull", "Scapular Pull-Up", "Back", "bodyweight", "v-pull", "isolation"],

    ["towel-pullup", "Towel Pull-Up", "Back", "bodyweight", "v-pull", "compound"],
    ["hollow", "Hollow Body Hold", "Core", "bodyweight", "core", "isolation"],
    ["bridge-hold", "Glute Bridge Hold", "Glutes", "bodyweight", "glute", "isolation"],
    ["tgu", "Turkish Get-Up", "Full body", "kettlebell", "carry", "compound"],
    ["zercher", "Zercher Squat", "Quads", "barbell", "squat", "compound"],
    ["neck-4way", "4-Way Neck Isometrics", "Full body", "bodyweight", "core", "isolation"],
    ["hip-escape", "Hip Escape", "Core", "bodyweight", "core", "isolation"],
    ["sprawl", "Sprawl", "Full body", "bodyweight", "conditioning", "compound"],
    ["partner-carry", "Partner Carry", "Full body", "dumbbell", "carry", "compound"],
    ["band-partner-pull", "Band Partner Pull", "Back", "band", "h-pull", "compound"],
    ["partner-sprawl", "Partner Sprawl Drill", "Full body", "bodyweight", "conditioning", "compound"],
    ["shrimp-circuit", "Bridge and Shrimp Circuit", "Core", "bodyweight", "core", "compound"],
    ["partner-round", "Partner Conditioning Round", "Full body", "bodyweight", "conditioning", "compound"],
    ["hip-bump", "Hip Bump", "Glutes", "bodyweight", "glute", "compound"],
    ["tech-standup", "Technical Stand-Up", "Full body", "bodyweight", "carry", "compound"],
    ["bird-dog", "Bird Dog", "Core", "bodyweight", "core", "isolation"],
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
    "w-step-up": ["Hold bells at the sides and plant the whole front foot on a knee-height box.", "Drive through the top heel and stand tall without pushing off the trailing leg.", "Don't bounce the back foot or let the front knee cave in.", ["Glutes"]],
    ruck: ["Wear a fitted pack, stand tall, and keep the straps snug.", "Walk with short, quiet steps and a slight forward lean from the ankles.", "Don't hunch under the load or overstride on downhills.", ["Quads", "Core"]],
    "box-jump": ["Stand a short step from a stable box, feet about hip width.", "Swing the arms, jump, and land softly with the whole foot on the box.", "Don't jump to a box that is too high or land stiff-legged.", ["Glutes", "Calves"]],
    "broad-jump": ["Stand tall, then sit the hips back and swing the arms.", "Jump forward and land softly with the knees tracking the toes.", "Don't let the knees cave or take extra stutter steps on landing.", ["Quads", "Glutes"]],
    woodchop: ["Stand side-on to a high cable, handle in both hands.", "Rotate through the hips and pull the handle down across the body.", "Don't yank with the arms only or let the knees collapse inward.", ["Shoulders"]],
    "med-chop": ["Stand side-on to a wall, ball at the back hip.", "Rotate and throw the ball into the wall, then catch and reset.", "Don't twist only through the arms or lock the hips.", ["Shoulders"]],
    "ext-rot": ["Elbow pinned to the side, band or cable in the hand.", "Rotate the forearm out without letting the elbow drift.", "Don't shrug or turn it into a row.", ["Back"]],
    "sled-push": ["Hands on the posts, arms long, body in a straight line.", "Drive the sled with short, powerful steps.", "Don't round the back or let the hips pike up.", ["Quads", "Glutes"]],
    "sled-pull": ["Face the sled, hinge or sit slightly, handles in hand.", "Walk backward or pull hand-over-hand while staying tall.", "Don't round the lower back to yank the sled.", ["Back", "Hamstrings"]],
    copenhagen: ["Side plank with the top knee or foot on a bench.", "Lift the hips and keep a straight line from head to knee.", "Don't sag the hips or twist the torso open.", ["Glutes"]],
    "dead-hang": ["Grip a bar just outside shoulder width and hang long.", "Pack the shoulders slightly and breathe while you hold.", "Don't shrug into the ears or swing the legs.", ["Shoulders"]],
    "incline-walk": ["Set a moderate incline and stand tall on the belt.", "Keep a steady cadence and relaxed shoulders.", "Don't hold the rails the whole time or hunch over.", []],
    "lat-bound": ["Stand on one leg, soft knee, athletic posture.", "Push sideways and land softly on the other leg.", "Don't let the landing knee cave or the torso collapse.", ["Glutes"]],
    "sl-hop": ["Stand on one leg with a slight knee bend.", "Hop a short distance and stick the landing for a beat.", "Don't land stiff or let the knee cave inward.", ["Calves", "Glutes"]],
    "sl-calf": ["Stand on one foot, hold a wall if needed.", "Rise onto the big toe, pause, then lower into a stretch.", "Don't bounce or roll onto the outer foot.", []],
    "tib-raise": ["Stand with the back against a wall, feet a step forward.", "Lift the toes toward the shins, then lower with control.", "Don't rock the whole body to fake the range.", []],
    suitcase: ["Hold one heavy bell at the side, stand tall.", "Walk short steps without leaning toward or away from the load.", "Don't shrug or let the torso side-bend.", ["Full body"]],
    "pull-apart": ["Hold a band at shoulder height, arms long.", "Pull the band apart until the hands are wide, then return slowly.", "Don't shrug or bend the elbows a lot.", ["Back"]],
    "hip-9090": ["Sit with both knees bent near 90°, tall through the chest.", "Rotate the knees side to side without collapsing the torso.", "Don't force the range or round hard through the lower back.", []],
    "open-book": ["Lie on your side, knees stacked, arms reaching forward.", "Open the top arm across the body and follow it with the eyes.", "Don't let the knees separate or the neck crank.", ["Shoulders"]],
    worlds: ["Lunge forward, drop the back knee, and plant the same-side hand.", "Rotate the other arm toward the ceiling and breathe into the hip.", "Don't let the front knee cave or the lower back sag.", ["Quads", "Glutes"]],
    "wrist-curl": ["Forearms on the thighs, wrists just past the knees, palms up.", "Curl the bells up, then lower to a full stretch.", "Don't lift the elbows or swing the bells.", []],
    "neck-iso": ["Stand or sit tall, palm against the forehead or side of the head.", "Press gently and resist without moving the neck.", "Don't jerk the head or hold the breath hard.", ["Core"]],
    "straight-arm": ["Face a high cable, arms long, slight hinge.", "Sweep the bar down to the thighs with straight arms.", "Don't bend the elbows into a pushdown or shrug.", ["Core"]],
    landmine: ["Hold the bar end at the chest, feet athletic.", "Rotate through the hips and punch the bar across the body.", "Don't twist only with the arms or let the knees cave.", ["Shoulders"]],
    "oh-carry": ["Press one or two bells overhead, ribs down.", "Walk short, quiet steps with the bells stacked over the shoulders.", "Don't lean back or let the elbows drift.", ["Core"]],
    "rev-lunge": ["Stand tall, step one foot back into a long stance.", "Drop the back knee, then drive through the front heel.", "Don't slam the back knee or lean onto the toes.", ["Glutes"]],
    "sl-squat": ["Stand on one leg, the other reaching slightly forward.", "Sit the hips back and down as far as you can control.", "Don't let the knee cave or the heel lift.", ["Glutes"]],
    "scap-pull": ["Hang from a bar with the arms straight.", "Pull the shoulder blades down without bending the elbows.", "Don't kip or shrug into the hang.", []],
    "towel-pullup": ["Drape a towel over the bar and grip both ends, or hang from a thick towel.", "Pull the chest toward the hands and lower to a long hang.", "Don't swing or let the towel slip into a half grip.", ["Biceps", "Core"]],
    hollow: ["Lie on your back, press the lower back down, arms and legs long.", "Lift the shoulders and legs a few inches and hold a tight banana shape.", "Don't let the ribs flare or the lower back arch off the floor.", []],
    "bridge-hold": ["Lie on your back, feet flat, knees bent, ribs down.", "Drive the hips up and hold a straight line from knees to shoulders.", "Don't over-arch the lower back or push through the toes.", ["Hamstrings"]],
    tgu: ["Lie on your back, bell locked out over the shoulder, same-side knee bent.", "Roll to the elbow, post the hand, sweep the leg through, then stand tall.", "Don't rush the stand or let the bell drift off the shoulder line.", ["Shoulders", "Core"]],
    zercher: ["Hold the bar in the crooks of the elbows, hands together, chest tall.", "Squat between the hips and keep the elbows up as you stand.", "Don't let the upper back round or the elbows drop.", ["Glutes", "Core"]],
    "neck-4way": ["Stand or sit tall, palm on the forehead, back of the head, then each side.", "Press gently and resist without letting the head move.", "Don't jerk the neck or crank into a painful range.", ["Core"]],
    "hip-escape": ["Lie on your back, knees bent, hands framing in front of the chest.", "Turn to one hip, shrimp the hips away, then recover the knee.", "Don't flatten out or let the knees collapse together.", ["Glutes"]],
    sprawl: ["Start standing, then kick the legs back and drop the hips toward the floor.", "Pop back to your feet with the chest up and hips under you.", "Don't sag the lower back or land with locked knees.", ["Quads", "Core"]],
    "partner-carry": ["Each partner holds their own bells or a sandbag, standing tall with ribs down.", "Walk short quiet steps, switch directions, then set the load down with a flat back.", "Don't race the heavier partner or let the bells bang the legs.", ["Core", "Back"]],
    "band-partner-pull": ["Face your partner, band around both hands or a towel, athletic stance.", "Row or pull the band to the ribs while your partner gives steady tension, then swap.", "Don't jerk the band or let the shoulders shrug toward the ears.", ["Biceps", "Core"]],
    "partner-sprawl": ["Start facing your partner at a safe distance, hands up, hips under you.", "One partner shots, the other sprawls, then both recover to stance and switch.", "Don't dive onto the knees or sprawl with a collapsed lower back.", ["Quads", "Core"]],
    "shrimp-circuit": ["Lie on your back, then bridge, shrimp the hips away, and technical stand-up.", "Move with control: hips high on the bridge, knee recovers on the shrimp, base first on the stand-up.", "Don't rush the circuit or flatten the knees on the shrimp.", ["Glutes", "Quads"]],
    "partner-round": ["Set a work clock both partners can see. Alternate carries, sprawls, and shots.", "Keep moving for the round, then rest as long as you worked. Scale load and pace separately.", "Don't sprint the first round so hard that form falls apart.", ["Core", "Quads"]],
    "hip-bump": ["Lie on your back in closed-guard posture, feet on the floor or a partner's hips.", "Bridge up and slightly to one side, then return with the hips under you.", "Don't crank the neck or slam the hips down.", ["Hamstrings", "Core"]],
    "tech-standup": ["Sit with one hand posted behind you, opposite foot planted, free hand framing.", "Lift the hips, slide the free leg back, and stand to a strong base.", "Don't stand straight up from a flat back or post on a locked elbow.", ["Quads", "Core"]],
    "bird-dog": ["Hands and knees, spine long, wrists under shoulders.", "Reach the opposite arm and leg without rotating the hips.", "Don't let the lower back sag or the hips hike.", ["Glutes", "Back"]],
  };

  /* goals, sports, why — every library lift gets a short coaching note. */
  const FOCUS = {
    bench: { goals: ["bulk", "strength", "recomp"], sports: ["football", "combat", "tactical"], why: "Builds pressing strength for muscle, a bigger bench, and contact sports." },
    "db-bench": { goals: ["bulk", "strength", "recomp"], sports: ["football", "combat"], why: "Lets each arm press independently so you can add chest size without a barbell." },
    "incline-bb": { goals: ["bulk", "strength", "recomp"], sports: ["football"], why: "Hits the upper chest and front delts that show up in pressing and blocking." },
    "incline-db": { goals: ["bulk", "recomp"], sports: ["football", "basketball"], why: "Upper-chest volume with a friendlier shoulder path than a steep barbell incline." },
    "machine-chest": { goals: ["bulk", "cut", "recomp"], sports: [], why: "Stable chest pressing when you want volume without balancing a bar." },
    "cable-fly": { goals: ["bulk", "recomp"], sports: ["swimming"], why: "Isolates the chest through a long range that also supports a strong pull-through." },
    "db-fly": { goals: ["bulk", "recomp"], sports: [], why: "Stretches and squeezes the chest for hypertrophy after the heavy presses." },
    pushup: { goals: ["cut", "recomp", "athletic"], sports: ["tactical", "combat", "football"], why: "Bodyweight pressing you can do anywhere to keep the chest and triceps working." },
    dip: { goals: ["bulk", "strength", "athletic"], sports: ["football", "combat"], why: "Heavy bodyweight pressing that builds lockout strength for contact and combat." },
    "decline-pushup": { goals: ["bulk", "athletic"], sports: ["football"], why: "Shifts more load onto the upper chest and shoulders." },
    deadlift: { goals: ["strength", "bulk", "recomp", "athletic"], sports: ["football", "hunting", "tactical", "baseball"], why: "The main hip-hinge for posterior-chain strength, carries, and explosive sports." },
    rdl: { goals: ["bulk", "strength", "recomp"], sports: ["running", "hunting", "baseball", "golf"], why: "Loads the hamstrings and glutes that drive sprinting, hinging, and a stable golf posture." },
    "db-rdl": { goals: ["bulk", "recomp", "cut"], sports: ["running", "hunting", "golf"], why: "A dumbbell hinge you can take anywhere to keep the posterior chain strong." },
    "bb-row": { goals: ["bulk", "strength", "recomp"], sports: ["football", "climbing", "swimming"], why: "Thickens the upper back so pressing stays balanced and pulls stay strong." },
    "db-row": { goals: ["bulk", "recomp"], sports: ["climbing", "swimming", "hunting"], why: "Single-arm pulling that builds the lats and upper back used in climbing and drawing a bow or pack strap." },
    "cable-row": { goals: ["bulk", "recomp", "cut"], sports: ["swimming", "climbing"], why: "Controlled horizontal pulling for back size and scapular strength." },
    "machine-row": { goals: ["bulk", "recomp"], sports: ["swimming"], why: "Lets you row hard with the chest supported so the back does the work." },
    pullup: { goals: ["strength", "athletic", "recomp"], sports: ["climbing", "swimming", "tactical", "combat"], why: "Relative pulling strength for climbing, swimming, and getting over obstacles." },
    chinup: { goals: ["strength", "bulk", "athletic"], sports: ["climbing", "tactical"], why: "A pull-up variation that also loads the biceps and grip." },
    "lat-pulldown": { goals: ["bulk", "recomp"], sports: ["swimming", "climbing"], why: "Builds lat strength when you cannot yet do many pull-ups." },
    "inverted-row": { goals: ["cut", "recomp", "athletic"], sports: ["climbing", "tactical"], why: "Horizontal bodyweight pulling that trains the upper back without a gym." },
    "face-pull": { goals: ["recomp", "athletic", "cut"], sports: ["baseball", "golf", "tennis", "swimming", "mobility", "bjj"], why: "Trains the rear delts and rotator cuff so shoulders stay healthy through posting, framing, and rotation." },
    "db-shrug": { goals: ["bulk", "strength"], sports: ["hunting", "tactical", "climbing"], why: "Upper-trap strength for carries, shrugs under a pack, and hanging on." },
    superman: { goals: ["cut", "recomp", "athletic"], sports: ["running", "cycling", "mobility"], why: "Wakes up the spinal erectors and glutes that keep the torso stacked." },
    "good-morning": { goals: ["strength", "bulk"], sports: ["football", "baseball", "golf"], why: "A loaded hinge that teaches hip strength without a heavy deadlift setup." },
    ohp: { goals: ["strength", "bulk", "athletic"], sports: ["football", "tactical"], why: "Overhead strength for a bigger press and for putting weight above the head." },
    "db-ohp": { goals: ["bulk", "strength", "recomp"], sports: ["basketball", "football"], why: "Shoulder pressing that also asks each side to stabilize." },
    "machine-ohp": { goals: ["bulk", "recomp"], sports: [], why: "Stable overhead volume when free-weight pressing is limited." },
    "pike-pushup": { goals: ["athletic", "cut", "strength"], sports: ["tactical"], why: "Bodyweight overhead strength you can train at home." },
    "lat-raise": { goals: ["bulk", "recomp"], sports: ["swimming", "tennis"], why: "Builds the side delts that keep the shoulder looking and working athletic." },
    "prone-y": { goals: ["recomp", "athletic"], sports: ["swimming", "mobility", "baseball"], why: "Low-load lower-trap work that supports healthy overhead positions." },
    "cable-lat": { goals: ["bulk", "recomp"], sports: ["swimming"], why: "Constant-tension lateral raises for delt size." },
    "rear-fly": { goals: ["bulk", "recomp", "athletic"], sports: ["golf", "baseball", "tennis"], why: "Balances all the pressing and swinging with rear-delt strength." },
    arnold: { goals: ["bulk", "recomp"], sports: ["basketball"], why: "Shoulder pressing through rotation, useful for overhead athletes." },
    "bb-curl": { goals: ["bulk", "recomp"], sports: ["climbing"], why: "Direct biceps work that also asks the grip to hang on." },
    "db-curl": { goals: ["bulk", "recomp"], sports: [], why: "Simple arm hypertrophy with a full range of motion." },
    hammer: { goals: ["bulk", "strength", "athletic"], sports: ["climbing", "combat", "golf", "tactical"], why: "Trains the brachialis and grip that help carries, clubs, and clinch work." },
    "cable-curl": { goals: ["bulk", "recomp"], sports: [], why: "Keeps tension on the biceps through the whole curl." },
    "incline-curl": { goals: ["bulk"], sports: [], why: "Stretches the biceps at the bottom for more hypertrophy stimulus." },
    "close-bench": { goals: ["strength", "bulk"], sports: ["football", "combat"], why: "Overloads the triceps and lockout used in pressing and punching." },
    skull: { goals: ["bulk", "recomp"], sports: [], why: "Isolates the triceps for arm size after the heavy presses." },
    "tri-pushdown": { goals: ["bulk", "cut", "recomp"], sports: ["combat"], why: "Easy-to-recover triceps volume for lockout and punch finish." },
    "oh-tri": { goals: ["bulk", "recomp"], sports: ["swimming", "basketball"], why: "Loads the long head of the triceps in an overhead position." },
    "bench-dip": { goals: ["cut", "athletic"], sports: ["tactical"], why: "Bodyweight triceps work when you have a bench or sturdy chair." },
    "diamond-pushup": { goals: ["cut", "athletic", "recomp"], sports: ["combat", "tactical"], why: "Close-hand push-ups that bias the triceps with no equipment." },
    squat: { goals: ["strength", "bulk", "recomp"], sports: ["football", "hunting", "tactical"], why: "The main lower-body strength lift for muscle, a bigger squat, and field sports." },
    "front-squat": { goals: ["strength", "athletic", "bulk"], sports: ["football", "basketball"], why: "Keeps the torso upright and loads the quads and core together." },
    goblet: { goals: ["cut", "recomp", "athletic"], sports: ["hunting", "mobility"], why: "A friendly squat pattern that also teaches bracing." },
    "leg-press": { goals: ["bulk", "recomp", "cut"], sports: ["cycling", "football"], why: "Quad volume with less spinal loading than a heavy squat." },
    hack: { goals: ["bulk", "strength"], sports: ["cycling"], why: "Quad-focused squatting with a supported back." },
    "bw-squat": { goals: ["cut", "recomp", "athletic"], sports: ["mobility", "hunting"], why: "Groove the squat pattern and keep the legs moving on rest or travel days." },
    "split-squat": { goals: ["recomp", "athletic", "cut"], sports: ["running", "hunting", "basketball", "tennis"], why: "Single-leg strength that carries over to hiking, cutting, and landing." },
    lunge: { goals: ["cut", "athletic", "recomp"], sports: ["hunting", "basketball", "tennis"], why: "Walking lunges build stride strength and hip stability." },
    "db-lunge": { goals: ["bulk", "athletic", "recomp"], sports: ["hunting", "football"], why: "Loaded lunges for leg size and single-leg control." },
    "leg-ext": { goals: ["bulk", "recomp"], sports: ["cycling"], why: "Isolates the quads when you want extra knee-extension volume." },
    "step-up": { goals: ["athletic", "cut", "recomp"], sports: ["hunting", "running", "basketball"], why: "Knee-height steps that mimic climbing hills, stairs, and game trails." },
    "leg-curl": { goals: ["bulk", "recomp"], sports: ["running", "football"], why: "Direct hamstring work that supports sprinting and knee health." },
    nordic: { goals: ["athletic", "strength"], sports: ["football", "running", "baseball"], why: "Eccentric hamstring strength that helps sprinting and cutting resilience." },
    "sl-rdl": { goals: ["athletic", "recomp", "cut"], sports: ["running", "golf", "hunting", "tennis"], why: "Single-leg hinging for balance, hamstrings, and a stable pelvis." },
    "hip-thrust": { goals: ["bulk", "strength", "athletic"], sports: ["football", "running", "golf", "bjj"], why: "Heavy glute drive for sprinting, jumping, bridging, and a powerful hip turn." },
    "glute-bridge": { goals: ["cut", "recomp", "athletic"], sports: ["running", "mobility", "cycling", "bjj"], why: "Low-equipment glute work that supports bridging, the lower back, and stride." },
    "db-hip-thrust": { goals: ["bulk", "recomp", "athletic"], sports: ["running", "golf"], why: "Glute loading you can do with one dumbbell at home or in a hotel gym." },
    "cable-kick": { goals: ["bulk", "recomp"], sports: ["running"], why: "Isolates the glute through hip extension." },
    "kb-swing": { goals: ["athletic", "cut", "recomp"], sports: ["golf", "baseball", "combat", "tactical", "bjj"], why: "Hip-snap power that carries over to swings, throws, sprawls, and conditioning." },
    "calf-raise": { goals: ["bulk", "athletic"], sports: ["running", "basketball", "hunting"], why: "Calf strength for push-off, jumping, and miles on uneven ground." },
    "db-calf": { goals: ["bulk", "athletic"], sports: ["running", "hunting"], why: "Loaded calf raises when you do not have a machine." },
    "bw-calf": { goals: ["cut", "athletic"], sports: ["running", "basketball"], why: "Daily calf work for Achilles and ankle durability." },
    plank: { goals: ["cut", "recomp", "athletic"], sports: ["running", "cycling", "swimming", "mobility"], why: "Anti-extension core strength that keeps the torso quiet under fatigue." },
    "bw-curl": { goals: ["strength", "athletic"], sports: ["climbing"], why: "Isometric arm and grip strength at the top of a chin-up." },
    "dead-bug": { goals: ["cut", "recomp", "athletic"], sports: ["mobility", "running", "golf"], why: "Teaches the ribs and pelvis to stay stacked while the limbs move." },
    "hanging-knee": { goals: ["athletic", "bulk", "recomp"], sports: ["climbing", "combat"], why: "Hanging core work that also asks the grip and lats to stay on." },
    "cable-crunch": { goals: ["bulk", "recomp"], sports: [], why: "Loaded spinal flexion for ab strength and size." },
    "ab-wheel": { goals: ["athletic", "strength"], sports: ["combat", "tactical"], why: "Long-lever anti-extension strength for a braced midline." },
    "side-plank": { goals: ["athletic", "cut", "recomp"], sports: ["running", "tennis", "golf", "hunting"], why: "Lateral core strength that keeps the hips from dropping on one leg." },
    pallof: { goals: ["athletic", "recomp", "cut"], sports: ["golf", "baseball", "tennis", "combat"], why: "Anti-rotation core work so the torso can resist being twisted." },
    "russian-twist": { goals: ["cut", "athletic"], sports: ["golf", "baseball", "combat"], why: "Rotational core endurance for swinging and striking." },
    farmer: { goals: ["athletic", "strength", "cut"], sports: ["hunting", "tactical", "climbing", "football", "bjj"], why: "Loaded carries that build grip, traps, and work capacity." },
    burpee: { goals: ["cut", "athletic"], sports: ["tactical", "combat", "football"], why: "Full-body conditioning that spikes the heart rate with no equipment." },
    mountain: { goals: ["cut", "athletic"], sports: ["combat", "tactical"], why: "Fast core and conditioning work in a plank." },
    "kb-clean": { goals: ["athletic", "strength"], sports: ["football", "combat", "tactical"], why: "Explosive hip and upper-back power in one movement." },
    thruster: { goals: ["athletic", "cut"], sports: ["tactical", "football"], why: "Squat-to-press conditioning that trains legs, shoulders, and lungs together." },
    "jump-squat": { goals: ["athletic", "cut"], sports: ["basketball", "football"], why: "Light plyometrics for jump height and landing practice." },
    walk: { goals: ["cut", "recomp", "athletic"], sports: ["hunting", "mobility", "running"], why: "Easy aerobic work that supports fat loss and recovery." },
    run: { goals: ["cut", "athletic"], sports: ["running", "football", "basketball"], why: "Running economy and engine work for field and endurance sports." },
    bike: { goals: ["cut", "athletic", "recomp"], sports: ["cycling"], why: "Low-impact engine work that still builds the aerobic base." },
    "row-erg": { goals: ["cut", "athletic"], sports: ["tactical", "swimming"], why: "Full-body conditioning that also trains the pull." },
    "jump-rope": { goals: ["cut", "athletic"], sports: ["combat", "basketball"], why: "Foot speed, calves, and conditioning in a small space." },
    "w-step-up": { goals: ["athletic", "bulk", "strength"], sports: ["hunting", "running", "tactical"], why: "Loaded step-ups build the single-leg strength you need under a pack." },
    ruck: { goals: ["athletic", "cut", "strength"], sports: ["hunting", "tactical"], why: "Steady loaded walking that trains the exact demand of a long ruck or hunt." },
    "box-jump": { goals: ["athletic"], sports: ["basketball", "football", "baseball"], why: "Explosive triple extension and a confident landing." },
    "broad-jump": { goals: ["athletic"], sports: ["football", "baseball", "basketball"], why: "Horizontal power for the first steps of a sprint." },
    woodchop: { goals: ["athletic", "recomp"], sports: ["golf", "baseball", "tennis", "combat"], why: "Rotational power through the hips and core." },
    "med-chop": { goals: ["athletic"], sports: ["baseball", "golf", "combat", "football"], why: "Train the snap of a throw, swing, or punch against a wall." },
    "ext-rot": { goals: ["athletic", "recomp"], sports: ["baseball", "tennis", "swimming", "golf", "mobility"], why: "Rotator-cuff strength that keeps the shoulder durable through throwing and serving." },
    "sled-push": { goals: ["athletic", "cut", "strength"], sports: ["football", "tactical", "combat"], why: "Horizontal drive and work capacity with easy recovery on the joints." },
    "sled-pull": { goals: ["athletic", "strength"], sports: ["football", "tactical"], why: "Posterior-chain pulling that builds the backside without spinal loading." },
    copenhagen: { goals: ["athletic", "recomp"], sports: ["football", "tennis", "running", "bjj"], why: "Adductor and lateral-core strength that supports cutting, groin health, and closed-guard squeezes." },
    "dead-hang": { goals: ["athletic", "strength"], sports: ["climbing", "tactical", "swimming", "bjj"], why: "Grip and shoulder hanging endurance for climbing, bar work, and gi grips." },
    "incline-walk": { goals: ["cut", "athletic"], sports: ["hunting", "running"], why: "Steady incline cardio that mimics hills without the pounding of running." },
    "lat-bound": { goals: ["athletic"], sports: ["basketball", "tennis", "football"], why: "Lateral power and landing control for cuts and court sports." },
    "sl-hop": { goals: ["athletic"], sports: ["basketball", "running", "tennis"], why: "Single-leg stiffness and landing mechanics." },
    "sl-calf": { goals: ["athletic", "recomp"], sports: ["running", "basketball", "hunting"], why: "Each calf has to earn its keep, which matters on trails and courts." },
    "tib-raise": { goals: ["athletic", "recomp"], sports: ["running", "hunting"], why: "Shin strength that balances the calves and supports the ankle on descents." },
    suitcase: { goals: ["athletic", "strength", "cut"], sports: ["hunting", "tactical", "golf"], why: "Anti-lateral-flexion carries that keep the torso stacked under an offset load." },
    "pull-apart": { goals: ["athletic", "recomp"], sports: ["baseball", "golf", "swimming", "mobility"], why: "Rear-delt and upper-back endurance for posture and healthy shoulders." },
    "hip-9090": { goals: ["athletic", "recomp"], sports: ["golf", "mobility", "tennis"], why: "Hip internal and external rotation so the pelvis can turn freely." },
    "open-book": { goals: ["athletic", "recomp"], sports: ["golf", "baseball", "mobility", "tennis"], why: "Thoracic rotation so the upper back can turn instead of the lower back." },
    worlds: { goals: ["athletic", "cut"], sports: ["mobility", "golf", "hunting"], why: "A moving warm-up that opens the hips, T-spine, and hamstrings together." },
    "wrist-curl": { goals: ["bulk", "strength"], sports: ["climbing", "golf", "combat"], why: "Forearm and grip strength for hanging, clubs, and clinch work." },
    "neck-iso": { goals: ["athletic", "strength"], sports: ["combat", "football", "bjj"], why: "Neck endurance that helps absorb contact and hold posture in a clinch." },
    "straight-arm": { goals: ["bulk", "athletic"], sports: ["swimming", "climbing"], why: "Lat strength with straight arms, similar to a swim pull or a long reach." },
    landmine: { goals: ["athletic", "strength"], sports: ["golf", "baseball", "combat", "football"], why: "Loaded rotation that trains the hips and core to turn as a unit." },
    "oh-carry": { goals: ["athletic", "strength"], sports: ["tactical", "hunting"], why: "Overhead stability and shoulder endurance under a moving load." },
    "rev-lunge": { goals: ["athletic", "recomp", "cut"], sports: ["running", "hunting", "basketball"], why: "A knee-friendlier lunge that still builds single-leg strength." },
    "sl-squat": { goals: ["athletic", "strength"], sports: ["running", "basketball", "hunting"], why: "Single-leg squat strength for stairs, trails, and landings." },
    "scap-pull": { goals: ["athletic", "recomp"], sports: ["climbing", "swimming", "mobility"], why: "Teaches the shoulder blades to depress before you pull." },
    "towel-pullup": { goals: ["athletic", "strength"], sports: ["bjj", "climbing", "combat"], why: "Builds the crushing gi and wrist grip you need to hold sleeves and collars." },
    hollow: { goals: ["athletic", "recomp"], sports: ["bjj", "swimming", "combat"], why: "Trains the hollow tension that keeps your guard frames and posture connected." },
    "bridge-hold": { goals: ["athletic", "recomp"], sports: ["bjj", "combat"], why: "Hip extension endurance for bridging, bumping, and holding top pressure." },
    tgu: { goals: ["athletic", "strength"], sports: ["bjj", "tactical", "combat"], why: "Takes you from the floor to standing under load, the same path as a scramble or technical stand-up." },
    zercher: { goals: ["strength", "athletic", "bulk"], sports: ["bjj", "tactical"], why: "Front-loaded squat strength that carries over to lifting and clinching a partner." },
    "neck-4way": { goals: ["athletic", "strength"], sports: ["bjj", "combat", "football"], why: "Four-direction neck strength so posture holds up in collar ties and stacks." },
    "hip-escape": { goals: ["athletic", "cut"], sports: ["bjj"], why: "Grooves the hip escape so you can recover guard without burning out the hips." },
    sprawl: { goals: ["athletic", "cut"], sports: ["bjj", "combat"], why: "Conditioning and hip extension for sprawling on a shot and getting back up." },
    "partner-carry": { goals: ["athletic", "strength"], sports: ["bjj", "tactical", "combat"], why: "Loaded carries with a partner so each person can train grip and posture at their own weight." },
    "band-partner-pull": { goals: ["athletic", "recomp"], sports: ["bjj", "climbing", "combat"], why: "Partner-resisted pulling that builds the grip and upper-back endurance used on sleeves and collars." },
    "partner-sprawl": { goals: ["athletic", "cut"], sports: ["bjj", "combat"], why: "Shot and sprawl timing with a partner, the scramble pattern you actually use on the mat." },
    "shrimp-circuit": { goals: ["athletic", "cut"], sports: ["bjj"], why: "Links bridging, hip escape, and standing up so guard recovery stays sharp when you are tired." },
    "partner-round": { goals: ["athletic", "cut"], sports: ["bjj", "combat"], why: "Match-length rounds with a partner so conditioning scales without one person setting the pace for both." },
    "hip-bump": { goals: ["athletic", "recomp"], sports: ["bjj", "combat"], why: "Hip bump power for sweeping and making space from the bottom." },
    "tech-standup": { goals: ["athletic", "recomp"], sports: ["bjj", "combat", "tactical"], why: "A safe path from the floor to the feet, the same pattern as a technical stand-up after a scramble." },
    "bird-dog": { goals: ["athletic", "recomp"], sports: ["bjj", "mobility", "golf"], why: "Anti-rotation core and hip control that keeps the lower back quiet under posture and pressure." },
  };

  function defaultFocus(ex) {
    const goals = ex.kind === "cardio" ? ["cut", "athletic"] : ex.kind === "isolation" ? ["bulk", "recomp"] : ["bulk", "strength", "recomp", "athletic"];
    return { goals: goals, sports: [], why: "Trains " + String(ex.muscle || "the body").toLowerCase() + " for general strength and fitness." };
  }

  const LIBRARY = RAW.map((r) => {
    const cue = CUES[r[0]] || [];
    const focus = FOCUS[r[0]] || defaultFocus({ muscle: r[2], kind: r[5] });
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
      goals: focus.goals || [],
      sports: focus.sports || [],
      why: focus.why || "",
      primary: r[2],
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
      lastSport: "",
      wakeLock: true,
      restNotify: true,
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
      matSessions: [],
      bjj: { matDays: [1, 3, 5], programId: "", weekIndex: 0, partnerName: "Partner", partnerScale: 1, selfScale: 1 },
      coach: root.PPCoach && root.PPCoach.defaultCoach ? root.PPCoach.defaultCoach() : null,
      health: root.PPHealth && root.PPHealth.defaultHealth ? root.PPHealth.defaultHealth() : null,
      habits: root.PPHabits && root.PPHabits.defaultHabits ? root.PPHabits.defaultHabits() : null,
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
    if (g.settings.wakeLock == null) g.settings.wakeLock = true;
    if (g.settings.restNotify == null) g.settings.restNotify = true;
    g.workouts = Array.isArray(g.workouts) ? g.workouts : [];
    g.strengthGoals = Array.isArray(g.strengthGoals) ? g.strengthGoals : [];
    g.measurements = Array.isArray(g.measurements) ? g.measurements : [];
    g.cardio = Array.isArray(g.cardio) ? g.cardio : [];
    g.customExercises = Array.isArray(g.customExercises) ? g.customExercises : [];
    g.exerciseNotes = g.exerciseNotes && typeof g.exerciseNotes === "object" ? g.exerciseNotes : {};
    g.prs = g.prs && typeof g.prs === "object" ? g.prs : {};
    g.matSessions = Array.isArray(g.matSessions) ? g.matSessions : [];
    g.bjj = root.PPBjj && root.PPBjj.migrateBjj ? root.PPBjj.migrateBjj(g.bjj) : Object.assign({ matDays: [1, 3, 5], programId: "", weekIndex: 0, partnerName: "Partner", partnerScale: 1, selfScale: 1 }, g.bjj || {});
    g.coach = root.PPCoach && root.PPCoach.migrateCoach ? root.PPCoach.migrateCoach(g.coach) : g.coach || null;
    g.health = root.PPHealth && root.PPHealth.migrateHealth ? root.PPHealth.migrateHealth(g.health) : g.health || null;
    g.habits = root.PPHabits && root.PPHabits.migrateHabits ? root.PPHabits.migrateHabits(g.habits) : g.habits || null;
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
      goals: ex.goals || [],
      sports: ex.sports || [],
      why: ex.why || "Custom exercise you added for your own training.",
      primary: ex.muscle || "Full body",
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
      primary: ex.primary || ex.muscle || "Full body",
      goals: ex.goals || [],
      sports: ex.sports || [],
      why: ex.why || whyFor(id, {}),
    };
  }

  function equipmentOk(ex, equipment) {
    if (!ex) return false;
    if (ex.kind === "cardio") return true;
    if (equipment === "gym") return true;
    if (equipment === "dumbbells") {
      return ex.equipment === "dumbbell" || ex.equipment === "bodyweight" || ex.equipment === "kettlebell" || ex.equipment === "band" || ex.equipment === "ball";
    }
    return ex.equipment === "bodyweight" || ex.equipment === "band";
  }

  function libraryFiltered(opts) {
    const o = opts || {};
    const gym = o.gym;
    const q = String(o.q || "").trim().toLowerCase();
    return allExercises(gym).filter((ex) => {
      if (o.muscle && o.muscle !== "all" && ex.muscle !== o.muscle) return false;
      if (o.equipment && o.equipment !== "all" && !equipmentOk(ex, o.equipment) && o.strictEquip) return false;
      if (o.equipment && o.equipment !== "all" && o.equipment !== "gym") {
        if (o.equipment === "dumbbells" && !(ex.equipment === "dumbbell" || ex.equipment === "bodyweight" || ex.equipment === "kettlebell" || ex.equipment === "band" || ex.equipment === "ball" || ex.kind === "cardio")) return false;
        if (o.equipment === "home" && !(ex.equipment === "bodyweight" || ex.equipment === "band" || ex.kind === "cardio")) return false;
      }
      if (o.goal && o.goal !== "all" && (ex.goals || []).indexOf(o.goal) < 0) return false;
      if (o.sport && o.sport !== "all" && (ex.sports || []).indexOf(o.sport) < 0) return false;
      if (q && ex.name.toLowerCase().indexOf(q) < 0 && ex.muscle.toLowerCase().indexOf(q) < 0 && String(ex.why || "").toLowerCase().indexOf(q) < 0) return false;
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

  function sportById(id) {
    return SPORTS.find((x) => x.id === id) || null;
  }

  function whyFor(id, opts) {
    const o = opts || {};
    const ex = BY_ID[id] || {};
    const sport = sportById(o.sport);
    if (sport && (ex.sports || []).indexOf(sport.id) >= 0) {
      return ex.why || sport.hint;
    }
    if (o.goal && (ex.goals || []).indexOf(o.goal) >= 0 && ex.why) return ex.why;
    return ex.why || "Supports general strength and fitness.";
  }

  function resolveSlots(slots, equipment, goal) {
    const seen = {};
    const out = [];
    (slots || []).forEach((ids) => {
      const list = Array.isArray(ids) ? ids : [ids];
      const id = pick(list, equipment);
      if (!id || seen[id]) return;
      seen[id] = true;
      out.push(slot([id], equipment, goal));
    });
    return out;
  }

  function estimateMinutes(exercises) {
    let sec = 6 * 60;
    (exercises || []).forEach((ex) => {
      const sets = Number(ex.sets) || 3;
      const rest = Number(ex.restSec) || 75;
      sec += sets * (40 + rest);
    });
    return Math.max(20, Math.round(sec / 60));
  }

  function equipmentNeeded(exercises) {
    const labels = {
      barbell: "Barbell",
      dumbbell: "Dumbbells",
      machine: "Machines",
      cable: "Cables",
      bodyweight: "Bodyweight",
      kettlebell: "Kettlebell",
      band: "Band",
      ball: "Med ball",
      sled: "Sled",
    };
    const seen = [];
    (exercises || []).forEach((ex) => {
      const lib = BY_ID[ex.exerciseId] || {};
      const lab = labels[lib.equipment] || lib.equipment;
      if (lab && seen.indexOf(lab) < 0) seen.push(lab);
    });
    return seen;
  }

  const GOAL_SESSIONS = {
    cut: [
      { name: "Cut full body", targets: "Muscle retention and a bit of conditioning", why: "Keeps the big lifts in while you diet, then finishes with easy conditioning.", slots: [["squat", "goblet", "bw-squat"], ["bench", "db-bench", "pushup"], ["bb-row", "db-row", "inverted-row"], ["rdl", "db-rdl", "glute-bridge"], ["plank"], ["walk", "incline-walk"]] },
      { name: "Cut upper + engine", targets: "Upper-body muscle and work capacity", why: "Holds onto pressing and pulling strength, then raises the heart rate.", slots: [["incline-db", "incline-bb", "pushup"], ["pullup", "lat-pulldown", "inverted-row"], ["ohp", "db-ohp", "pike-pushup"], ["face-pull", "rear-fly", "pull-apart"], ["farmer", "suitcase"], ["jump-rope", "mountain"]] },
      { name: "Cut legs + carry", targets: "Legs, glutes, and loaded carries", why: "Lower-body work protects muscle on a cut; carries add conditioning without extra joint pounding.", slots: [["goblet", "squat", "bw-squat"], ["split-squat", "rev-lunge"], ["db-rdl", "rdl", "sl-rdl"], ["hip-thrust", "glute-bridge"], ["farmer", "suitcase"], ["incline-walk", "walk"]] },
    ],
    bulk: [
      { name: "Bulk push", targets: "Chest, shoulders, and triceps", why: "Hypertrophy pressing volume with enough rest to add size.", slots: [["bench", "db-bench", "pushup"], ["incline-db", "incline-bb", "decline-pushup"], ["ohp", "db-ohp", "pike-pushup"], ["lat-raise", "prone-y"], ["tri-pushdown", "oh-tri", "diamond-pushup"]] },
      { name: "Bulk pull", targets: "Back, rear delts, and arms", why: "Rows and pulldowns add back size so the physique stays balanced.", slots: [["deadlift", "db-rdl", "superman"], ["pullup", "lat-pulldown", "chinup"], ["bb-row", "db-row", "inverted-row"], ["face-pull", "rear-fly"], ["hammer", "db-curl", "bw-curl"]] },
      { name: "Bulk legs", targets: "Quads, hamstrings, glutes, and calves", why: "Squat and hinge volume is the fastest way to add lower-body muscle.", slots: [["squat", "goblet", "bw-squat"], ["rdl", "db-rdl", "sl-rdl"], ["leg-press", "lunge", "split-squat"], ["leg-curl", "nordic"], ["calf-raise", "db-calf", "bw-calf"]] },
    ],
    strength: [
      { name: "Strength squat day", targets: "Squat pattern and braced trunk", why: "Heavy, lower-rep squats with accessories that keep the knees and hips strong.", slots: [["squat", "goblet", "bw-squat"], ["front-squat", "goblet", "split-squat"], ["rdl", "db-rdl"], ["plank"], ["farmer", "suitcase"]] },
      { name: "Strength press day", targets: "Bench, overhead press, and upper back", why: "Practice the competition-style presses, then row so the shoulders stay healthy.", slots: [["bench", "db-bench", "pushup"], ["ohp", "db-ohp", "pike-pushup"], ["bb-row", "db-row", "inverted-row"], ["close-bench", "db-bench", "diamond-pushup"], ["face-pull", "rear-fly", "pull-apart"]] },
      { name: "Strength hinge day", targets: "Deadlift, posterior chain, and grip", why: "Heavy hinging plus carries builds the strength that shows up off the platform.", slots: [["deadlift", "db-rdl", "glute-bridge"], ["hip-thrust", "db-hip-thrust", "glute-bridge"], ["bb-row", "db-row", "inverted-row"], ["farmer", "dead-hang"], ["hanging-knee", "plank"]] },
    ],
    recomp: [
      { name: "Recomp full body A", targets: "Strength plus a little muscle", why: "A balanced session that trains squat, press, row, and hinge in one visit.", slots: [["squat", "goblet", "bw-squat"], ["bench", "db-bench", "pushup"], ["bb-row", "db-row", "inverted-row"], ["rdl", "db-rdl", "glute-bridge"], ["plank"]] },
      { name: "Recomp full body B", targets: "Hinge, overhead strength, and single-leg work", why: "Hits the patterns the first day skipped so the week stays complete.", slots: [["deadlift", "db-rdl", "glute-bridge"], ["ohp", "db-ohp", "pike-pushup"], ["pullup", "lat-pulldown", "inverted-row"], ["split-squat", "lunge"], ["side-plank", "dead-bug"]] },
      { name: "Recomp full body C", targets: "Quads, upper chest, and carries", why: "Keeps weekly volume high enough to recomp without turning every day into a grind.", slots: [["front-squat", "goblet", "bw-squat"], ["incline-db", "incline-bb", "pushup"], ["cable-row", "db-row", "inverted-row"], ["hip-thrust", "glute-bridge"], ["farmer", "suitcase"]] },
    ],
    athletic: [
      { name: "Athletic power", targets: "Jumps, hinges, and upper-body snap", why: "Low-rep power work plus strength so you can produce force quickly.", slots: [["jump-squat", "box-jump"], ["kb-swing", "rdl", "glute-bridge"], ["broad-jump", "lunge"], ["pushup", "db-bench"], ["med-chop", "russian-twist", "pallof"]] },
      { name: "Athletic strength", targets: "Squat, pull, and carry strength", why: "Keeps a strength base under the jumps and sprints.", slots: [["squat", "goblet", "bw-squat"], ["deadlift", "db-rdl", "sl-rdl"], ["pullup", "inverted-row"], ["ohp", "db-ohp", "pike-pushup"], ["farmer", "suitcase"]] },
      { name: "Athletic engine", targets: "Conditioning, core, and durability", why: "Raises work capacity after the heavier days.", slots: [["thruster", "goblet", "bw-squat"], ["farmer", "mountain"], ["burpee", "jump-rope"], ["pallof", "side-plank"], ["row-erg", "run", "bike"]] },
    ],
  };

  const SPORT_SESSIONS = {
    hunting: [
      { name: "Ruck legs", targets: "Pack-carrying legs and single-leg stability", why: "Step-ups, split squats, and a loaded walk prepare you for miles under a pack.", slots: [["w-step-up", "step-up"], ["split-squat", "rev-lunge"], ["sl-rdl", "db-rdl", "glute-bridge"], ["sl-calf", "bw-calf"], ["ruck", "farmer", "walk"], ["incline-walk", "walk"]] },
      { name: "Carry and draw", targets: "Upper-back, shoulder, and carry strength", why: "Rows, hangs, and suitcase carries support drawing, packing, and staying upright with a load.", slots: [["db-row", "bb-row", "inverted-row"], ["face-pull", "pull-apart", "rear-fly"], ["farmer", "suitcase"], ["oh-carry", "farmer", "plank"], ["dead-hang", "scap-pull"], ["side-plank"]] },
      { name: "Hill engine", targets: "Posterior chain and steady incline cardio", why: "Hinges plus incline walking build the engine for climbs without beating up the joints.", slots: [["rdl", "db-rdl", "glute-bridge"], ["hip-thrust", "glute-bridge"], ["tib-raise", "bw-calf"], ["suitcase", "farmer"], ["incline-walk", "walk"], ["worlds", "dead-bug"]] },
    ],
    football: [
      { name: "Power and posterior", targets: "Explosive hips and posterior chain", why: "Jumps and hinges train the first-step power football needs.", slots: [["box-jump", "jump-squat"], ["deadlift", "db-rdl", "glute-bridge"], ["hip-thrust", "glute-bridge"], ["broad-jump", "lunge"], ["nordic", "leg-curl", "sl-rdl"]] },
      { name: "Push pull contact", targets: "Upper-body push/pull and neck", why: "Pressing, rows, and neck isometrics support blocking, tackling, and getting off the ball.", slots: [["bench", "db-bench", "pushup"], ["bb-row", "db-row", "inverted-row"], ["ohp", "db-ohp", "pike-pushup"], ["face-pull", "rear-fly", "pull-apart"], ["neck-iso", "plank"]] },
      { name: "Rotate and cut", targets: "Rotational core and lateral strength", why: "Chops, Copenhagen planks, and lateral bounds help you change direction.", slots: [["landmine", "woodchop", "med-chop", "russian-twist"], ["copenhagen", "side-plank"], ["lat-bound", "split-squat"], ["pallof", "dead-bug"], ["sled-push", "farmer", "mountain"]] },
    ],
    basketball: [
      { name: "Jump and land", targets: "Vertical jump and landing mechanics", why: "Jumps and single-leg hops teach you to produce force and absorb it.", slots: [["box-jump", "jump-squat"], ["sl-hop", "split-squat"], ["hip-thrust", "glute-bridge"], ["sl-calf", "bw-calf"], ["goblet", "squat", "bw-squat"]] },
      { name: "Lateral court", targets: "Lateral agility and hip stability", why: "Bounds, Copenhagen work, and single-leg strength support cuts and closeouts.", slots: [["lat-bound", "rev-lunge"], ["copenhagen", "side-plank"], ["sl-squat", "split-squat"], ["tib-raise", "bw-calf"], ["pallof", "dead-bug"]] },
      { name: "Shoulder durable", targets: "Core and shoulder durability", why: "Rows, cuff work, and anti-rotation keep the shoulders healthy through contact and shooting.", slots: [["db-row", "inverted-row"], ["ext-rot", "face-pull", "prone-y"], ["pull-apart", "rear-fly"], ["ohp", "db-ohp", "pike-pushup"], ["side-plank"]] },
    ],
    baseball: [
      { name: "Rotate and throw", targets: "Rotational power and hip hinge", why: "Med-ball throws and hinges train the sequence of a swing or throw.", slots: [["med-chop", "woodchop", "russian-twist"], ["landmine", "kb-swing", "rdl"], ["hip-thrust", "glute-bridge"], ["broad-jump", "lunge"], ["pallof"]] },
      { name: "Cuff and scap", targets: "Scapular and rotator-cuff health", why: "Face pulls, external rotation, and Y raises keep the throwing shoulder durable.", slots: [["ext-rot", "face-pull", "prone-y"], ["face-pull", "pull-apart", "rear-fly"], ["prone-y", "lat-raise"], ["db-row", "inverted-row"], ["open-book", "dead-bug"]] },
      { name: "Sprint strength", targets: "Sprint strength and single-leg power", why: "Split squats, Nordics, and broad jumps support the first steps out of the box.", slots: [["split-squat", "rev-lunge"], ["nordic", "sl-rdl", "leg-curl"], ["broad-jump", "jump-squat"], ["sl-calf", "bw-calf"], ["farmer", "suitcase"]] },
    ],
    golf: [
      { name: "Turn freely", targets: "Thoracic and hip mobility", why: "Open books and 90/90 switches give the swing room to turn without dumping into the lower back.", slots: [["open-book", "worlds"], ["hip-9090", "glute-bridge"], ["worlds", "dead-bug"], ["sl-rdl", "db-rdl"], ["side-plank"]] },
      { name: "Anti-rotate then rotate", targets: "Anti-rotation, rotational power, glute stability", why: "Pallof presses teach control; chops and landmine turns train the strike.", slots: [["pallof", "side-plank"], ["woodchop", "med-chop", "russian-twist"], ["landmine", "kb-swing", "russian-twist"], ["hip-thrust", "glute-bridge"], ["suitcase", "farmer"]] },
      { name: "Posture and grip", targets: "Upper-back posture and grip", why: "Rows, pull-aparts, and wrist work support a stable setup and club control.", slots: [["db-row", "inverted-row"], ["pull-apart", "face-pull", "rear-fly"], ["hammer", "db-curl"], ["wrist-curl", "hammer", "dead-hang"], ["dead-bug", "plank"]] },
    ],
    tennis: [
      { name: "Court feet", targets: "Lateral footwork and landing", why: "Bounds and single-leg work match the stop-start cuts of tennis and pickleball.", slots: [["lat-bound", "rev-lunge"], ["sl-hop", "split-squat"], ["copenhagen", "side-plank"], ["sl-calf", "bw-calf"], ["tib-raise"]] },
      { name: "Shoulder elbow", targets: "Shoulder and elbow resilience", why: "Cuff, scap, and forearm work keeps serving and gripping from beating up the arm.", slots: [["ext-rot", "face-pull", "prone-y"], ["pull-apart", "rear-fly"], ["db-row", "inverted-row"], ["wrist-curl", "hammer"], ["oh-tri", "diamond-pushup"]] },
      { name: "Rotate and last", targets: "Rotational core and stamina", why: "Chops plus carries and easy conditioning help you stay sharp late in a match.", slots: [["woodchop", "med-chop", "russian-twist"], ["pallof", "side-plank"], ["farmer", "suitcase"], ["split-squat"], ["jump-rope", "bike", "walk"]] },
    ],
    running: [
      { name: "Single-leg strength", targets: "Single-leg strength and hip stability", why: "Split squats and single-leg RDLs keep the pelvis quiet over miles.", slots: [["split-squat", "rev-lunge"], ["sl-rdl", "db-rdl", "glute-bridge"], ["sl-squat", "step-up"], ["side-plank"], ["hip-thrust", "glute-bridge"]] },
      { name: "Calves and Achilles", targets: "Calf, tibialis, and Achilles durability", why: "Slow calf raises and tibialis work help the lower leg tolerate mileage.", slots: [["sl-calf", "bw-calf"], ["tib-raise"], ["calf-raise", "db-calf", "bw-calf"], ["nordic", "sl-rdl"], ["dead-bug", "plank"]] },
      { name: "Runner core", targets: "Core and easy engine", why: "Anti-rotation core plus easy cardio supports posture when you get tired.", slots: [["pallof", "dead-bug"], ["side-plank"], ["glute-bridge"], ["farmer", "suitcase"], ["run", "incline-walk", "walk"]] },
    ],
    combat: [
      { name: "Snap and rotate", targets: "Rotational snap and explosive push/pull", why: "Med-ball throws and fast presses train the snap of a punch.", slots: [["med-chop", "woodchop", "russian-twist"], ["landmine", "kb-swing", "pushup"], ["pushup", "db-bench"], ["db-row", "inverted-row"], ["jump-rope", "mountain"]] },
      { name: "Neck core grip", targets: "Neck, core, and grip endurance", why: "Hangs, carries, and neck isometrics help you last in the clinch and on the ground.", slots: [["neck-iso", "plank"], ["dead-hang", "farmer"], ["hammer", "wrist-curl", "dead-hang"], ["hanging-knee", "plank"], ["suitcase", "farmer"]] },
      { name: "Fight engine", targets: "Conditioning intervals", why: "Short, hard efforts with carries and bodyweight work match round-based sports.", slots: [["burpee"], ["thruster", "goblet"], ["mountain"], ["kb-swing", "jump-squat"], ["jump-rope", "row-erg", "run"]] },
    ],
    swimming: [
      { name: "Pull power", targets: "Lat and pull power", why: "Pull-ups, straight-arm pulldowns, and rows build the catch and pull.", slots: [["pullup", "lat-pulldown", "inverted-row"], ["straight-arm", "lat-pulldown", "superman"], ["db-row", "cable-row", "inverted-row"], ["scap-pull", "dead-hang"], ["face-pull", "prone-y", "pull-apart"]] },
      { name: "Shoulder stable", targets: "Shoulder stability", why: "Cuff and lower-trap work keeps the shoulder happy through high training volume.", slots: [["ext-rot", "face-pull", "prone-y"], ["prone-y"], ["pull-apart", "rear-fly"], ["lat-raise", "prone-y"], ["dead-bug"]] },
      { name: "Streamline core", targets: "Core streamline strength", why: "Anti-extension and hanging core work help you hold a long, tight line in the water.", slots: [["plank"], ["dead-bug"], ["hanging-knee", "dead-bug"], ["side-plank"], ["superman"]] },
    ],
    cycling: [
      { name: "Quad endurance", targets: "Quad and glute endurance", why: "Squats, step-ups, and bridges support long efforts in the saddle.", slots: [["goblet", "squat", "bw-squat"], ["step-up", "split-squat"], ["leg-press", "lunge", "bw-squat"], ["glute-bridge", "hip-thrust"], ["bw-squat", "goblet"]] },
      { name: "Posterior balance", targets: "Posterior-chain balance", why: "Hinges and hamstring work keep the backside from falling behind the quads.", slots: [["rdl", "db-rdl", "glute-bridge"], ["sl-rdl"], ["leg-curl", "nordic", "sl-rdl"], ["hip-thrust", "glute-bridge"], ["superman"]] },
      { name: "Bike core", targets: "Lower-back and core stability", why: "Planks and dead bugs help you hold position when the ride gets long.", slots: [["plank"], ["dead-bug"], ["side-plank"], ["superman"], ["bike", "walk"]] },
    ],
    climbing: [
      { name: "Pull strength", targets: "Pulling strength and lock-off", why: "Pull-ups, scap pulls, and rows are the base of harder climbing.", slots: [["pullup", "lat-pulldown", "inverted-row"], ["scap-pull", "dead-hang"], ["chinup", "inverted-row"], ["db-row", "inverted-row"], ["bw-curl", "dead-hang"]] },
      { name: "Grip endurance", targets: "Forearm and grip endurance", why: "Hangs, carries, and wrist work keep the forearms from being the limiter.", slots: [["dead-hang"], ["farmer", "suitcase"], ["wrist-curl", "hammer"], ["hammer"], ["hanging-knee", "plank"]] },
      { name: "Tension core", targets: "Lock-off and core tension", why: "Hollow-style core and hanging knee raises help you keep the hips close to the wall.", slots: [["hanging-knee", "dead-bug"], ["plank"], ["side-plank"], ["inverted-row"], ["dead-hang", "scap-pull"]] },
    ],
    tactical: [
      { name: "Carry day", targets: "Loaded carries and grip", why: "Farmer, suitcase, and overhead carries are the work of the job.", slots: [["farmer"], ["suitcase", "farmer"], ["oh-carry", "farmer", "plank"], ["dead-hang", "scap-pull"], ["ruck", "farmer", "walk"]] },
      { name: "Work capacity", targets: "Work capacity and conditioning", why: "Sleds, thrusters, and burpees raise the engine without a long run.", slots: [["sled-push", "thruster", "burpee"], ["sled-pull", "farmer", "mountain"], ["burpee"], ["kb-swing", "jump-squat"], ["row-erg", "run", "bike"]] },
      { name: "Full body strength", targets: "Full-body strength endurance", why: "Squat, hinge, press, and pull so you can still produce force when tired.", slots: [["squat", "goblet", "bw-squat"], ["deadlift", "db-rdl", "glute-bridge"], ["pushup", "bench", "db-bench"], ["pullup", "inverted-row"], ["plank"]] },
    ],
    mobility: [
      { name: "Joints first", targets: "Joint health and thoracic/hip control", why: "Controlled mobility plus light strength keeps joints moving well.", slots: [["worlds"], ["open-book"], ["hip-9090"], ["dead-bug"], ["prone-y", "pull-apart"]] },
      { name: "Bone density strength", targets: "Bone-density strength and balance", why: "Squats, hinges, and carries load bone; single-leg work trains balance.", slots: [["goblet", "squat", "bw-squat"], ["rdl", "db-rdl", "glute-bridge"], ["step-up", "split-squat"], ["farmer", "suitcase"], ["sl-rdl", "dead-bug"]] },
      { name: "Easy longevity", targets: "Balance, posture, and easy engine", why: "Posture work and walking support long-term training more than maxing out.", slots: [["face-pull", "pull-apart", "prone-y"], ["glute-bridge"], ["side-plank"], ["tib-raise", "bw-calf"], ["walk", "incline-walk"]] },
    ],
    bjj: [
      { name: "Grip & Base Strength", targets: "Gi grip, pulling endurance, and a strong base", why: "Towel pulls, hangs, and carries keep your grips alive; squats and bridges keep you hard to move.", slots: [["towel-pullup", "pullup", "dead-hang"], ["dead-hang", "farmer"], ["farmer", "suitcase"], ["zercher", "goblet", "bw-squat"], ["hip-thrust", "bridge-hold", "glute-bridge"]] },
      { name: "Scramble Conditioning & Core", targets: "Scramble power, hollow tension, and work capacity", why: "Get-ups, sprawls, and hollow holds train the floor-to-feet path and the core you use in scrambles.", slots: [["tgu", "kb-swing", "glute-bridge"], ["sprawl", "burpee"], ["hollow", "dead-bug"], ["hip-escape", "side-plank"], ["kb-swing", "jump-squat", "mountain"]] },
      { name: "BJJ Joint Armor & Mobility", targets: "Neck, shoulders, hips, and guard durability", why: "Neck isometrics, face pulls, and hip work keep the joints that take the most mat time durable.", slots: [["neck-4way", "neck-iso"], ["face-pull", "pull-apart", "prone-y"], ["copenhagen", "side-plank"], ["hip-9090", "worlds"], ["bridge-hold", "glute-bridge"]] },
    ],
  };

  function cleanSlots(slots) {
    return (slots || []).map((ids) => (Array.isArray(ids) ? ids : [ids])).map((ids) => ids.filter((id) => BY_ID[id]));
  }

  function packSession(tpl, opts) {
    const o = opts || {};
    const goal = GOALS.some((x) => x.id === o.goal) ? o.goal : "recomp";
    const equipment = EQUIPMENT.some((x) => x.id === o.equipment) ? o.equipment : "gym";
    const exercises = resolveSlots(cleanSlots(tpl.slots), equipment, goal);
    return {
      id: tpl.id || uid("gs"),
      name: tpl.name,
      targets: tpl.targets,
      why: tpl.why,
      goal: goal,
      sport: o.sport || "",
      equipment: equipment,
      durationMin: estimateMinutes(exercises),
      equipmentNeeded: equipmentNeeded(exercises),
      exercises: exercises,
    };
  }

  function suggestedWorkouts(opts) {
    const o = opts || {};
    const goal = GOALS.some((x) => x.id === o.goal) ? o.goal : "recomp";
    const sport = sportById(o.sport) ? o.sport : "";
    const equipment = EQUIPMENT.some((x) => x.id === o.equipment) ? o.equipment : "gym";
    const templates = sport && SPORT_SESSIONS[sport] ? SPORT_SESSIONS[sport] : GOAL_SESSIONS[goal] || GOAL_SESSIONS.recomp;
    return templates.map((tpl, i) => packSession(Object.assign({ id: (sport || goal) + "-" + (i + 1) }, tpl), { goal: goal, sport: sport, equipment: equipment }));
  }

  function suggestedExercises(opts) {
    const o = opts || {};
    return libraryFiltered({
      gym: o.gym,
      goal: o.goal && o.goal !== "all" ? o.goal : "",
      sport: o.sport && o.sport !== "all" ? o.sport : "",
      equipment: o.equipment || "all",
      q: o.q || "",
    }).slice(0, o.limit || 24);
  }

  function sportAccessories(sport, equipment, goal) {
    const map = {
      hunting: [["w-step-up", "step-up"], ["ruck", "farmer", "walk"], ["suitcase", "farmer"]],
      football: [["box-jump", "jump-squat"], ["hip-thrust", "glute-bridge"], ["pallof", "side-plank"]],
      basketball: [["box-jump", "jump-squat"], ["lat-bound", "split-squat"], ["ext-rot", "face-pull", "prone-y"]],
      baseball: [["med-chop", "russian-twist"], ["ext-rot", "face-pull", "prone-y"], ["broad-jump", "lunge"]],
      golf: [["open-book", "worlds"], ["pallof", "side-plank"], ["hip-9090", "glute-bridge"]],
      tennis: [["lat-bound", "rev-lunge"], ["ext-rot", "face-pull", "prone-y"], ["woodchop", "russian-twist"]],
      running: [["sl-rdl", "split-squat"], ["sl-calf", "bw-calf"], ["tib-raise", "bw-calf"]],
      combat: [["med-chop", "russian-twist"], ["neck-iso", "plank"], ["dead-hang", "farmer"]],
      swimming: [["straight-arm", "lat-pulldown", "inverted-row"], ["ext-rot", "prone-y"], ["plank"]],
      cycling: [["rdl", "db-rdl", "glute-bridge"], ["step-up", "goblet"], ["plank"]],
      climbing: [["dead-hang", "scap-pull"], ["pullup", "inverted-row"], ["hanging-knee", "plank"]],
      tactical: [["farmer"], ["suitcase", "farmer"], ["ruck", "farmer", "walk"]],
      mobility: [["worlds"], ["open-book"], ["hip-9090", "glute-bridge"]],
      bjj: [["towel-pullup", "dead-hang", "farmer"], ["tgu", "kb-swing", "hollow"], ["neck-4way", "face-pull", "copenhagen"]],
    };
    return resolveSlots(map[sport] || [], equipment, goal);
  }

  function blendSportDays(templates, sport, equipment, goal) {
    if (!sport) return templates;
    const extras = sportAccessories(sport, equipment, goal);
    if (!extras.length) return templates;
    return templates.map((day, i) => {
      const extra = extras[i % extras.length];
      const has = (day.exercises || []).some((ex) => ex.exerciseId === extra.exerciseId);
      const next = { name: day.name, exercises: (day.exercises || []).slice() };
      if (!has) next.exercises.push(extra);
      return next;
    });
  }

  function generatePlan(opts) {
    const o = opts || {};
    const goal = GOALS.some((x) => x.id === o.goal) ? o.goal : "recomp";
    const daysPerWeek = clamp(Number(o.daysPerWeek) || 4, 2, 6);
    const equipment = EQUIPMENT.some((x) => x.id === o.equipment) ? o.equipment : "gym";
    const sport = sportById(o.sport) ? o.sport : "";
    const templates = blendSportDays(dayTemplates(daysPerWeek, goal, equipment), sport, equipment, goal);
    const weekdays = weekdaysFor(daysPerWeek);
    const goalMeta = GOALS.find((x) => x.id === goal);
    const sportMeta = sportById(sport);
    const days = templates.map((t, i) => ({
      id: uid("gd"),
      name: t.name,
      weekday: weekdays[i],
      exercises: t.exercises.map((ex) => Object.assign({ id: uid("ge") }, ex)),
    }));
    return {
      id: uid("gp"),
      name: (goalMeta ? goalMeta.label : "Training") + (sportMeta ? " · " + sportMeta.label : "") + " · " + daysPerWeek + " days",
      goal: goal,
      sport: sport,
      daysPerWeek: daysPerWeek,
      equipment: equipment,
      days: days,
      active: true,
      createdOn: o.today || (C && C.localISODate ? C.localISODate() : ""),
    };
  }

  function suggestionAsDay(session) {
    const s = session || {};
    return {
      id: s.id || uid("gd"),
      name: s.name || "Suggested workout",
      weekday: weekdayOf((C && C.localISODate && C.localISODate()) || "2026-12-29"),
      exercises: (s.exercises || []).map((ex) => Object.assign({ id: uid("ge") }, ex)),
    };
  }

  function saveSuggestionToPlan(gym, session, opts) {
    const g = migrateGym(gym);
    const o = opts || {};
    const day = suggestionAsDay(session);
    if (!g.plan) {
      g.plan = emptyCustomPlan({
        daysPerWeek: 2,
        goal: (session && session.goal) || o.goal || "recomp",
        equipment: (session && session.equipment) || o.equipment || "gym",
        today: o.today || "",
        name: (session && session.name) || "Suggested plan",
      });
      g.plan.days = [day];
      g.plan.daysPerWeek = 1;
      g.plan.sport = (session && session.sport) || o.sport || "";
      g.plan.name = (session && session.name) || "Suggested plan";
      return g;
    }
    g.plan.days = g.plan.days || [];
    g.plan.days.push(day);
    g.plan.daysPerWeek = g.plan.days.length;
    if (session && session.sport) g.plan.sport = session.sport;
    return g;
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
      sport: sportById(o.sport) ? o.sport : "",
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
    if (((gym && gym.matSessions) || []).some((s) => s.date === iso)) return true;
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

  function isWarmup(set) {
    return !!(set && (set.warmup || set.kind === "warmup"));
  }

  function isWorkingSet(set) {
    return !!(set && set.done && Number(set.reps) > 0 && !isWarmup(set));
  }

  function setVolume(set) {
    if (!set || set.done === false || isWarmup(set)) return 0;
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
    return ((block && block.sets) || []).filter(isWorkingSet);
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
    const working = last && last.block.sets ? last.block.sets.filter((s) => !isWarmup(s)) : [];
    for (let i = 0; i < n; i++) {
      const src = working[i];
      const fallback = working.filter((s) => s.done).slice(-1)[0];
      const usable = (s) => s && !isWarmup(s) && ((Number(s.weight) || 0) > 0 || (Number(s.reps) || 0) > 0);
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
    if (g.coach && root.PPCoach && root.PPCoach.convertCoachUnits) g.coach = root.PPCoach.convertCoachUnits(g.coach, toMetric);
    if (g.plan && g.plan.days) {
      g.plan.days.forEach((d) => {
        (d.exercises || []).forEach((ex) => {
          if (ex.targetWeight != null && ex.targetWeight !== "") ex.targetWeight = convertWeight(ex.targetWeight, toMetric);
        });
      });
    }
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
          plan: { sets: pex.sets, repsMin: pex.repsMin, repsMax: pex.repsMax, restSec: pex.restSec, targetWeight: pex.targetWeight },
          sets: prefillSets(g, pex.exerciseId, pex.sets || 3).map((s) => {
            if ((s.weight === "" || s.weight == null) && pex.targetWeight != null && pex.targetWeight !== "") s.weight = Number(pex.targetWeight);
            if ((s.reps === "" || s.reps == null) && pex.repsMin) s.reps = Number(pex.repsMin);
            return s;
          }),
          supersetId: pex.supersetId || "",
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
        sets: (ex.sets || []).map((s) => ({ weight: s.weight, reps: s.reps, done: false, warmup: !!s.warmup })),
        supersetId: ex.supersetId || "",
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
    ((gym && gym.matSessions) || []).forEach((s) => {
      if (s && s.date) dates.add(s.date);
    });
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
    return {
      current: current,
      best: Math.max(best, current),
      sessions: ((gym && gym.workouts) || []).length + ((gym && gym.matSessions) || []).length,
    };
  }

  function weekSessions(gym, weekStart) {
    const end = C && C.addDaysISO ? C.addDaysISO(weekStart, 6) : weekStart;
    const gymN = ((gym && gym.workouts) || []).filter((w) => w.date >= weekStart && w.date <= end).length;
    const matN = ((gym && gym.matSessions) || []).filter((s) => s.date >= weekStart && s.date <= end).length;
    return gymN + matN;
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

  const VOLUME_GROUPS = [
    { id: "chest", label: "Chest", muscles: ["Chest"] },
    { id: "back", label: "Back", muscles: ["Back"] },
    { id: "shoulders", label: "Shoulders", muscles: ["Shoulders"] },
    { id: "arms", label: "Biceps/Triceps", muscles: ["Biceps", "Triceps"] },
    { id: "quads", label: "Quads", muscles: ["Quads"] },
    { id: "hamstrings", label: "Hamstrings", muscles: ["Hamstrings"] },
    { id: "glutes", label: "Glutes", muscles: ["Glutes"] },
    { id: "core", label: "Core", muscles: ["Core", "Full body"] },
  ];

  function volumeStatus(sets) {
    const n = Number(sets) || 0;
    if (n <= 0) return { id: "fresh", label: "Fresh" };
    if (n < 8) return { id: "light", label: "Light" };
    if (n < 16) return { id: "trained", label: "Well-trained" };
    return { id: "high", label: "High volume" };
  }

  function weeklyVolume(gym, today) {
    const end = today || (C && C.localISODate ? C.localISODate() : "");
    const start = C && C.addDaysISO ? C.addDaysISO(end, -6) : end;
    const counts = {};
    VOLUME_GROUPS.forEach((g) => {
      counts[g.id] = 0;
    });
    ((gym && gym.workouts) || []).forEach((w) => {
      if (!w.date || w.date < start || w.date > end) return;
      (w.exercises || []).forEach((block) => {
        const lib = findExercise(block.exerciseId, gym) || {};
        const muscle = lib.muscle || "Full body";
        const sets = completedSets(block).length;
        VOLUME_GROUPS.forEach((g) => {
          if (g.muscles.indexOf(muscle) >= 0) counts[g.id] += sets;
        });
      });
    });
    return VOLUME_GROUPS.map((g) => {
      const sets = counts[g.id] || 0;
      const status = volumeStatus(sets);
      return { id: g.id, label: g.label, sets: sets, status: status.id, statusLabel: status.label };
    });
  }

  function roundLoad(n, units) {
    const step = units === "metric" ? 2.5 : 5;
    return Math.max(0, Math.round((Number(n) || 0) / step) * step);
  }

  function warmupRamp(workingWeight, units, barWeight) {
    const w = Number(workingWeight) || 0;
    const bar = Number(barWeight);
    const empty = isFinite(bar) && bar > 0 ? bar : units === "metric" ? 20 : 45;
    const sets = [];
    if (w <= 0) {
      sets.push({ weight: "", reps: 8, done: false, warmup: true });
      sets.push({ weight: "", reps: 5, done: false, warmup: true });
      return sets;
    }
    if (w > empty) sets.push({ weight: empty, reps: 8, done: false, warmup: true });
    const half = roundLoad(w * 0.5, units);
    const three = roundLoad(w * 0.75, units);
    if (half > 0 && half < w && half !== empty) sets.push({ weight: half, reps: 5, done: false, warmup: true });
    if (three > 0 && three < w && three !== half) sets.push({ weight: three, reps: 3, done: false, warmup: true });
    if (!sets.length) sets.push({ weight: w, reps: 5, done: false, warmup: true });
    return sets;
  }

  function addWarmupSets(block, units, barWeight) {
    if (!block) return block;
    const working = (block.sets || []).filter((s) => !isWarmup(s));
    const top = working.reduce((m, s) => Math.max(m, Number(s.weight) || 0), 0);
    const ramp = warmupRamp(top, units, barWeight);
    block.sets = ramp.concat(working.length ? working : block.sets || []);
    return block;
  }

  function pairSuperset(list, index) {
    const items = list || [];
    const a = items[index];
    const b = items[index + 1];
    if (!a || !b) return items;
    const id = a.supersetId || b.supersetId || uid("ss");
    a.supersetId = id;
    b.supersetId = id;
    return items;
  }

  function clearSuperset(list, index) {
    const items = list || [];
    const id = items[index] && items[index].supersetId;
    if (!id) return items;
    items.forEach((ex) => {
      if (ex.supersetId === id) ex.supersetId = "";
    });
    return items;
  }

  function workoutDurationMin(workout) {
    if (!workout || !workout.startedAt) return 0;
    const start = Date.parse(workout.startedAt);
    const end = Date.parse(workout.endedAt || new Date().toISOString());
    if (!isFinite(start) || !isFinite(end) || end < start) return 0;
    return Math.max(1, Math.round((end - start) / 60000));
  }

  function workingSetCount(workout) {
    return ((workout && workout.exercises) || []).reduce((sum, ex) => sum + completedSets(ex).length, 0);
  }

  function workoutSummary(gym, workout) {
    const g = migrateGym(gym);
    const w = workout || {};
    const hits = sessionPrHits({ workouts: g.workouts }, w);
    const streak = gymStreak(g, w.date || (C && C.localISODate ? C.localISODate() : ""));
    return {
      name: w.name || "Workout",
      date: w.date || "",
      durationMin: workoutDurationMin(w),
      volume: round1(workoutVolume(w)),
      workingSets: workingSetCount(w),
      prs: hits,
      streak: streak.current,
      bestStreak: streak.best,
    };
  }

  function strengthSeries(gym, exerciseId) {
    const points = [];
    ((gym && gym.workouts) || [])
      .slice()
      .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))
      .forEach((w) => {
        const block = (w.exercises || []).find((ex) => ex.exerciseId === exerciseId);
        if (!block) return;
        let top = 0;
        let e1 = 0;
        completedSets(block).forEach((s) => {
          top = Math.max(top, Number(s.weight) || 0);
          e1 = Math.max(e1, epley1rm(s.weight, s.reps));
        });
        if (top > 0 || e1 > 0) points.push({ date: w.date, topWeight: top, e1rm: e1, volume: round1(exerciseVolume(block)) });
      });
    return points;
  }

  function loggedExerciseIds(gym) {
    const seen = [];
    ((gym && gym.workouts) || []).forEach((w) => {
      (w.exercises || []).forEach((ex) => {
        if (ex.exerciseId && seen.indexOf(ex.exerciseId) < 0) seen.push(ex.exerciseId);
      });
    });
    return seen;
  }

  const api = {
    GOALS: GOALS,
    EQUIPMENT: EQUIPMENT,
    SPORTS: SPORTS,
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
    resolveSlots: resolveSlots,
    swapsFor: swapsFor,
    generatePlan: generatePlan,
    suggestedWorkouts: suggestedWorkouts,
    suggestedExercises: suggestedExercises,
    suggestionAsDay: suggestionAsDay,
    saveSuggestionToPlan: saveSuggestionToPlan,
    whyFor: whyFor,
    sportById: sportById,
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
    isWarmup: isWarmup,
    VOLUME_GROUPS: VOLUME_GROUPS,
    weeklyVolume: weeklyVolume,
    warmupRamp: warmupRamp,
    addWarmupSets: addWarmupSets,
    pairSuperset: pairSuperset,
    clearSuperset: clearSuperset,
    workoutSummary: workoutSummary,
    strengthSeries: strengthSeries,
    loggedExerciseIds: loggedExerciseIds,
    workingSetCount: workingSetCount,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPGym = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
