/* Prep & Progress — BJJ programs, partner drills, mat sessions, training load. */
(function (root) {
  const G = () => root.PPGym;

  const PROGRAMS = [
    {
      id: "offseason-8",
      name: "8-week Off-Season Strength",
      weeks: 8,
      liftDays: 3,
      hint: "Build pulling strength, hip power, and a bigger gas tank while mat volume is moderate.",
    },
    {
      id: "inseason",
      name: "In-Season Maintenance",
      weeks: 6,
      liftDays: 2,
      hint: "Two lifting days that sit around 3–4 mat days so you stay strong without flattening recovery.",
    },
    {
      id: "comp-prep",
      name: "Competition Prep Peak",
      weeks: 4,
      liftDays: 2,
      hint: "Lower volume, sharper power, grip that lasts, and conditioning that matches match rounds.",
    },
    {
      id: "mobility",
      name: "Mobility & Injury-Proofing",
      weeks: 4,
      liftDays: 3,
      hint: "Neck, shoulders, knees, hips, and lower back — the joints that take the most mat time.",
    },
  ];

  const PARTNER_DRILLS = [
    {
      id: "partner-carry",
      name: "Partner carries",
      exerciseId: "partner-carry",
      hint: "Each person uses their own load. Walk, switch, repeat.",
    },
    {
      id: "band-partner-pull",
      name: "Resistance-band partner pulls",
      exerciseId: "band-partner-pull",
      hint: "One partner anchors the band; the other rows or pulls. Swap roles.",
    },
    {
      id: "partner-sprawl",
      name: "Sprawl / shot drills",
      exerciseId: "partner-sprawl",
      hint: "Alternate shots and sprawls. Scale rounds to the newer partner.",
    },
    {
      id: "shrimp-circuit",
      name: "Bridge-and-shrimp circuits",
      exerciseId: "shrimp-circuit",
      hint: "Bridge, shrimp, technical stand-up. Count quality reps, not speed.",
    },
    {
      id: "partner-round",
      name: "Partner conditioning rounds",
      exerciseId: "partner-round",
      hint: "Timed rounds of carries, sprawls, and shots. Rest equals work.",
    },
  ];

  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function uid(prefix) {
    if (G() && G().uid) return G().uid(prefix);
    return (prefix || "b") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function programById(id) {
    return PROGRAMS.find((p) => p.id === id) || null;
  }

  function defaultBjj() {
    return {
      matDays: [1, 3, 5],
      programId: "",
      weekIndex: 0,
      partnerName: "Partner",
      partnerScale: 1,
      selfScale: 1,
    };
  }

  function migrateBjj(raw) {
    const b = Object.assign(defaultBjj(), raw && typeof raw === "object" ? raw : {});
    b.matDays = Array.isArray(b.matDays) ? b.matDays.map(Number).filter((d) => d >= 0 && d <= 6) : [1, 3, 5];
    if (!b.matDays.length) b.matDays = [1, 3, 5];
    b.weekIndex = Math.max(0, Number(b.weekIndex) || 0);
    b.partnerScale = Number(b.partnerScale) > 0 ? Number(b.partnerScale) : 1;
    b.selfScale = Number(b.selfScale) > 0 ? Number(b.selfScale) : 1;
    return b;
  }

  function liftWeekdays(matDays, liftCount) {
    const mats = {};
    (matDays || []).forEach((d) => {
      mats[Number(d)] = true;
    });
    const open = [];
    for (let d = 0; d < 7; d++) if (!mats[d]) open.push(d);
    const pick = [];
    const pool = open.length ? open : [1, 3, 5, 2, 4, 6, 0];
    for (let i = 0; i < liftCount; i++) pick.push(pool[i % pool.length]);
    return pick;
  }

  function slot(ids) {
    return ids;
  }

  function weekTemplates(programId, weekIndex) {
    const w = weekIndex || 0;
    if (programId === "inseason") {
      return [
        {
          name: "Maintain strength",
          slots: [
            slot(["zercher", "goblet", "bw-squat"]),
            slot(["bb-row", "db-row", "inverted-row"]),
            slot(["hip-thrust", "bridge-hold", "glute-bridge"]),
            slot(["towel-pullup", "dead-hang", "farmer"]),
            slot(["neck-4way", "neck-iso"]),
            slot(["pallof", "hollow"]),
          ],
        },
        {
          name: "Grip, hips, gas tank",
          slots: [
            slot(["deadlift", "db-rdl", "glute-bridge"]),
            slot(["pullup", "towel-pullup", "inverted-row"]),
            slot(["farmer", "suitcase"]),
            slot(["hip-bump", "bridge-hold"]),
            slot(["kb-swing", "sprawl"]),
            slot(["partner-round", "sprawl"]),
          ],
        },
      ];
    }
    if (programId === "comp-prep") {
      const peak = w >= 2;
      return [
        {
          name: peak ? "Peak power" : "Sharp strength",
          slots: [
            slot(["kb-swing", "hip-thrust", "glute-bridge"]),
            slot(["towel-pullup", "pullup", "dead-hang"]),
            slot(["zercher", "goblet"]),
            slot(["tech-standup", "tgu"]),
            slot(["neck-4way"]),
            slot(["sprawl", "partner-sprawl"]),
          ],
        },
        {
          name: peak ? "Match gas tank" : "Round conditioning",
          slots: [
            slot(["farmer", "partner-carry"]),
            slot(["band-partner-pull", "bb-row", "inverted-row"]),
            slot(["shrimp-circuit", "hip-escape"]),
            slot(["partner-round", "burpee"]),
            slot(["hollow"]),
            slot(["jump-rope", "bike", "walk"]),
          ],
        },
      ];
    }
    if (programId === "mobility") {
      return [
        {
          name: "Neck & shoulders",
          slots: [
            slot(["neck-4way"]),
            slot(["neck-iso"]),
            slot(["face-pull", "pull-apart", "prone-y"]),
            slot(["ext-rot", "prone-y"]),
            slot(["dead-hang", "scap-pull"]),
            slot(["open-book"]),
          ],
        },
        {
          name: "Hips & knees",
          slots: [
            slot(["hip-9090"]),
            slot(["worlds"]),
            slot(["copenhagen", "side-plank"]),
            slot(["glute-bridge", "bridge-hold"]),
            slot(["rev-lunge", "split-squat"]),
            slot(["hip-escape", "shrimp-circuit"]),
          ],
        },
        {
          name: "Lower back & trunk",
          slots: [
            slot(["dead-bug"]),
            slot(["bird-dog", "superman"]),
            slot(["side-plank"]),
            slot(["pallof", "hollow"]),
            slot(["sl-rdl", "glute-bridge"]),
            slot(["hip-bump", "bridge-hold"]),
          ],
        },
      ];
    }
    const heavy = w < 4;
    return [
      {
        name: heavy ? "Squat & pull" : "Strength A",
        slots: [
          slot(["squat", "goblet", "bw-squat"]),
          slot(["deadlift", "db-rdl", "glute-bridge"]),
          slot(["bb-row", "db-row", "inverted-row"]),
          slot(["towel-pullup", "dead-hang"]),
          slot(["farmer"]),
          slot(["neck-4way"]),
        ],
      },
      {
        name: heavy ? "Hips & press" : "Strength B",
        slots: [
          slot(["hip-thrust", "glute-bridge"]),
          slot(["zercher", "front-squat", "goblet"]),
          slot(["ohp", "db-ohp", "pike-pushup"]),
          slot(["pullup", "inverted-row"]),
          slot(["hip-bump", "bridge-hold"]),
          slot(["landmine", "pallof", "hollow"]),
        ],
      },
      {
        name: "Grip, neck, gas tank",
        slots: [
          slot(["dead-hang", "towel-pullup"]),
          slot(["suitcase", "farmer"]),
          slot(["tgu", "tech-standup"]),
          slot(["sprawl", "partner-sprawl"]),
          slot(["kb-swing", "jump-squat"]),
          slot(["partner-round", "burpee"]),
        ],
      },
    ];
  }

  function resolveSlot(ids, equipment, goal) {
    const gym = G();
    if (!gym) return { exerciseId: ids[0], sets: 3, repsMin: 8, repsMax: 12, restSec: 90 };
    const list = gym.resolveSlots ? gym.resolveSlots([ids], equipment || "gym", goal || "athletic") : [];
    if (list && list[0]) return list[0];
    const id = (ids || []).find((x) => gym.findExercise(x)) || ids[0];
    return { exerciseId: id, sets: 3, repsMin: 6, repsMax: 10, restSec: 90 };
  }

  function generateProgram(opts) {
    const o = opts || {};
    const program = programById(o.programId) || PROGRAMS[0];
    const weekIndex = Math.max(0, Math.min(program.weeks - 1, Number(o.weekIndex) || 0));
    const matDays = (o.matDays && o.matDays.length ? o.matDays : [1, 3, 5]).map(Number);
    const templates = weekTemplates(program.id, weekIndex);
    const daysWanted = program.id === "mobility" ? 3 : program.liftDays;
    const weekdays = liftWeekdays(matDays, daysWanted);
    const equipment = o.equipment || "gym";
    const days = templates.slice(0, daysWanted).map((tpl, i) => {
      const exercises = (tpl.slots || []).map((ids) => {
        const packed = resolveSlot(ids, equipment, "athletic");
        return Object.assign({ id: uid("ge") }, packed);
      });
      return {
        id: uid("gd"),
        name: tpl.name,
        weekday: weekdays[i],
        exercises: exercises,
      };
    });
    return {
      id: uid("gp"),
      name: program.name + " · week " + (weekIndex + 1),
      goal: "athletic",
      sport: "bjj",
      equipment: equipment,
      daysPerWeek: days.length,
      createdOn: o.today || "",
      active: true,
      bjjProgramId: program.id,
      bjjWeek: weekIndex,
      matDays: matDays,
      days: days,
    };
  }

  function partnerWorkout(opts) {
    const o = opts || {};
    const selfScale = Number(o.selfScale) > 0 ? Number(o.selfScale) : 1;
    const partnerScale = Number(o.partnerScale) > 0 ? Number(o.partnerScale) : 1;
    const exercises = PARTNER_DRILLS.map((d) => {
      const packed = resolveSlot([d.exerciseId], o.equipment || "home", "athletic");
      return Object.assign({ id: uid("ge"), partner: true, selfScale: selfScale, partnerScale: partnerScale }, packed, {
        sets: 3,
        repsMin: 6,
        repsMax: 10,
      });
    });
    return {
      id: uid("gd"),
      name: "Partner drills",
      weekday: o.weekday != null ? o.weekday : 6,
      partner: true,
      selfScale: selfScale,
      partnerScale: partnerScale,
      partnerName: o.partnerName || "Partner",
      exercises: exercises,
    };
  }

  function scaleLoad(weight, scale) {
    const w = Number(weight);
    const s = Number(scale);
    if (!isFinite(w) || w <= 0) return weight;
    if (!isFinite(s) || s <= 0) return w;
    return Math.round(w * s * 10) / 10;
  }

  function logMatSession(gym, rec) {
    const g = gym || {};
    g.matSessions = Array.isArray(g.matSessions) ? g.matSessions : [];
    const row = {
      id: rec.id || uid("mat"),
      date: rec.date,
      kind: rec.kind === "open" || rec.kind === "drilling" ? rec.kind : "class",
      durationMin: Math.max(1, Number(rec.durationMin) || 60),
      rounds: Math.max(0, Number(rec.rounds) || 0),
      intensity: Math.max(1, Math.min(10, Number(rec.intensity) || 6)),
      notes: String(rec.notes || ""),
      techniques: String(rec.techniques || ""),
      updatedAt: rec.updatedAt || new Date().toISOString(),
    };
    const i = g.matSessions.findIndex((x) => x.id === row.id);
    if (i >= 0) g.matSessions[i] = row;
    else g.matSessions.push(row);
    return row;
  }

  function matOn(gym, iso) {
    return ((gym && gym.matSessions) || []).filter((s) => s.date === iso);
  }

  function sessionLoad(session) {
    if (!session) return 0;
    const mins = Number(session.durationMin) || 0;
    const intensity = Number(session.intensity) || 6;
    const rounds = Number(session.rounds) || 0;
    return Math.round(mins * (intensity / 5) + rounds * 8);
  }

  function workoutLoad(workout) {
    const gym = G();
    const vol = gym && gym.workoutVolume ? gym.workoutVolume(workout) : 0;
    const sets = gym && gym.workingSetCount ? gym.workingSetCount(workout) : 0;
    return Math.round(vol / 200 + sets * 4);
  }

  function weeklyLoad(gym, weekStart) {
    const C = root.PPCalc;
    const end = C && C.addDaysISO ? C.addDaysISO(weekStart, 6) : weekStart;
    let gymLoad = 0;
    let matLoad = 0;
    let gymSessions = 0;
    let matSessions = 0;
    ((gym && gym.workouts) || []).forEach((w) => {
      if (w.date >= weekStart && w.date <= end) {
        gymLoad += workoutLoad(w);
        gymSessions += 1;
      }
    });
    ((gym && gym.matSessions) || []).forEach((s) => {
      if (s.date >= weekStart && s.date <= end) {
        matLoad += sessionLoad(s);
        matSessions += 1;
      }
    });
    const total = gymLoad + matLoad;
    let recovery = "Ready";
    if (total >= 420) recovery = "Take an easier day";
    else if (total >= 280) recovery = "Watch recovery";
    return {
      gymLoad: gymLoad,
      matLoad: matLoad,
      total: total,
      gymSessions: gymSessions,
      matSessions: matSessions,
      recovery: recovery,
    };
  }

  function isMatDay(gym, iso) {
    const bjj = migrateBjj(gym && gym.bjj);
    const wd = G() && G().weekdayOf ? G().weekdayOf(iso) : new Date(iso + "T12:00:00").getDay();
    if (matOn(gym, iso).length) return true;
    return bjj.matDays.indexOf(wd) >= 0;
  }

  const api = {
    PROGRAMS: PROGRAMS,
    PARTNER_DRILLS: PARTNER_DRILLS,
    WEEKDAYS: WEEKDAYS,
    programById: programById,
    defaultBjj: defaultBjj,
    migrateBjj: migrateBjj,
    liftWeekdays: liftWeekdays,
    generateProgram: generateProgram,
    partnerWorkout: partnerWorkout,
    scaleLoad: scaleLoad,
    logMatSession: logMatSession,
    matOn: matOn,
    sessionLoad: sessionLoad,
    weeklyLoad: weeklyLoad,
    isMatDay: isMatDay,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPBjj = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
