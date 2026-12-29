/* Prep & Progress — voice / typed command parser.
   Rule-based first. Optional Gemini fallback lives in parseWithAi(). */
(function (root) {
  const WORD_NUM = {
    a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, half: 0.5, quarter: 0.25,
  };
  const MEALS = {
    breakfast: "breakfast", brunch: "breakfast", lunch: "lunch", dinner: "dinner", supper: "dinner",
    snack: "snack", snacks: "snack",
  };
  const UNIT_HINTS = [
    { re: /\b(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms)\b/i, unit: "kg" },
    { re: /\b(\d+(?:\.\d+)?)\s*(lb|lbs|pound|pounds)\b/i, unit: "lb" },
    { re: /\b(\d+(?:\.\d+)?)\s*(g|gram|grams)\b/i, unit: "g" },
    { re: /\b(\d+(?:\.\d+)?)\s*(oz|ounce|ounces)\b/i, unit: "oz" },
    { re: /\b(\d+(?:\.\d+)?)\s*(cup|cups)\b/i, unit: "cup" },
    { re: /\b(\d+(?:\.\d+)?)\s*(slice|slices)\b/i, unit: "slice" },
    { re: /\b(\d+(?:\.\d+)?)\s*(tbsp|tablespoon|tablespoons)\b/i, unit: "tbsp" },
    { re: /\b(\d+(?:\.\d+)?)\s*(tsp|teaspoon|teaspoons)\b/i, unit: "tsp" },
  ];
  const FOOD_ALIASES = {
    egg: ["egg", "eggs", "large egg"],
    toast: ["toast", "bread", "slice of toast", "white bread", "wheat bread"],
    banana: ["banana", "bananas"],
    oats: ["oats", "oatmeal", "porridge"],
    chicken: ["chicken", "chicken breast"],
    rice: ["rice", "white rice", "brown rice"],
    coffee: ["coffee"],
    milk: ["milk"],
    yogurt: ["yogurt", "greek yogurt"],
    apple: ["apple"],
  };

  function num(n) {
    const v = Number(n);
    return isFinite(v) ? v : 0;
  }

  function clean(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[“”]/g, '"')
      .replace(/[^a-z0-9.\s×x\/+-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function wordToNum(tok) {
    if (tok == null || tok === "") return null;
    if (WORD_NUM[tok] != null) return WORD_NUM[tok];
    const n = Number(tok);
    return isFinite(n) ? n : null;
  }

  function parseNumberPhrase(text) {
    const t = clean(text);
    const m = t.match(/\b(\d+(?:\.\d+)?)\b/);
    if (m) return Number(m[1]);
    const parts = t.split(" ");
    for (let i = 0; i < parts.length; i++) {
      const n = wordToNum(parts[i]);
      if (n != null) return n;
    }
    return null;
  }

  function detectMeal(text) {
    const t = clean(text);
    const keys = Object.keys(MEALS);
    for (let i = 0; i < keys.length; i++) {
      if (new RegExp("\\b" + keys[i] + "\\b").test(t)) return MEALS[keys[i]];
    }
    return "";
  }

  function findExercise(query, gymApi) {
    const q0 = clean(query);
    const q = q0.replace(/s\b/g, "");
    if (!q0) return null;
    const G = gymApi || root.PPGym;
    if (!G || !G.LIBRARY) return null;
    let best = null;
    let bestScore = 0;
    G.LIBRARY.forEach((ex) => {
      const name = clean(ex.name);
      const id = clean(ex.id.replace(/-/g, " "));
      let score = 0;
      if (q0 === name || q0 === id || q === name || q === id) score = 100;
      else if (name.indexOf(q0) >= 0 || q0.indexOf(name) >= 0 || name.indexOf(q) >= 0) score = 80;
      else if (id.indexOf(q0) >= 0 || q0.indexOf(id) >= 0 || id.indexOf(q) >= 0) score = 70;
      else {
        const words = q0.split(" ").filter((w) => w.length > 2).map((w) => w.replace(/s$/, ""));
        const hit = words.filter((w) => name.indexOf(w) >= 0 || id.indexOf(w) >= 0).length;
        if (hit) score = 40 + hit * 10;
      }
      if (score > bestScore) {
        bestScore = score;
        best = ex;
      }
    });
    return bestScore >= 40 ? best : null;
  }

  function foodScore(food, query) {
    const name = clean(food && food.name);
    const q = clean(query);
    if (!name || !q) return 0;
    if (name === q) return 100;
    if (name.indexOf(q) === 0) return 90;
    if (name.indexOf(q) >= 0) return 75;
    const words = q.split(" ").filter((w) => w.length > 1);
    const hit = words.filter((w) => name.indexOf(w) >= 0).length;
    if (!hit) return 0;
    return 40 + hit * 12 - Math.min(20, Math.max(0, name.length - q.length) / 8);
  }

  function matchFood(query, foods) {
    const list = foods || [];
    const q = clean(query);
    if (!q) return null;
    let best = null;
    let bestScore = 0;
    list.forEach((food) => {
      const score = foodScore(food, q);
      if (score > bestScore) {
        bestScore = score;
        best = food;
      }
    });
    Object.keys(FOOD_ALIASES).forEach((alias) => {
      if (q.indexOf(alias) < 0 && FOOD_ALIASES[alias].every((a) => q.indexOf(a) < 0)) return;
      list.forEach((food) => {
        FOOD_ALIASES[alias].forEach((a) => {
          const score = foodScore(food, a) + 5;
          if (score > bestScore) {
            bestScore = score;
            best = food;
          }
        });
      });
    });
    return bestScore >= 40 ? best : null;
  }

  function defaultGrams(food, qty, unit) {
    const q = qty == null ? 1 : qty;
    const portions = (food && food.portions) || [];
    if (unit === "g") return q;
    if (unit === "oz") return q * 28.35;
    if (unit === "kg") return q * 1000;
    if (unit === "lb") return q * 453.6;
    const want = unit || "";
    const hit = portions.find((p) => clean(p.name).indexOf(want || "serving") >= 0) || portions[0];
    if (hit && hit.grams) return num(hit.grams) * q;
    if (food && food.serving_grams) return num(food.serving_grams) * q;
    return 100 * q;
  }

  function parseFoodChunk(chunk, foods) {
    let t = clean(chunk);
    t = t.replace(/\b(for|at)\s+(breakfast|lunch|dinner|snack|snacks|brunch|supper)\b/g, "").trim();
    t = t.replace(/^(i (had|ate|logged)|log|add)\s+/, "").trim();
    let qty = 1;
    let unit = "";
    const lead = t.match(/^(a|an|one|two|three|four|five|six|seven|eight|nine|ten|half|quarter|\d+(?:\.\d+)?)\s+/);
    if (lead) {
      qty = wordToNum(lead[1]) || 1;
      t = t.slice(lead[0].length);
    }
    for (let i = 0; i < UNIT_HINTS.length; i++) {
      const m = (qty + " " + t).match(UNIT_HINTS[i].re) || t.match(UNIT_HINTS[i].re);
      if (m) {
        unit = UNIT_HINTS[i].unit;
        t = t.replace(UNIT_HINTS[i].re, " ").replace(/\s+/g, " ").trim();
        break;
      }
    }
    t = t.replace(/^(slice|slices|cup|cups|piece|pieces|serving|servings)\s+(of\s+)?/, "").trim();
    t = t.replace(/\bof\b/g, " ").replace(/\s+/g, " ").trim();
    if (!t) return null;
    const food = matchFood(t, foods);
    const grams = food ? defaultGrams(food, qty, unit) : 100 * qty;
    return {
      query: t,
      qty: qty,
      unit: unit,
      food: food,
      foodId: food && food.id,
      name: (food && food.name) || t,
      grams: Math.round(grams * 10) / 10,
      matched: !!food,
    };
  }

  function splitFoods(text) {
    return clean(text)
      .replace(/\b(for|at)\s+(breakfast|lunch|dinner|snack|snacks)\b/g, "")
      .split(/\s+and\s+|,\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function parseSet(text, gymApi) {
    const t = clean(text);
    const patterns = [
      /(?:add (?:a )?set of\s+)?(.+?)\s+(\d+(?:\.\d+)?)\s*(?:lb|lbs|pounds|kg)?\s*(?:for|x|×|times)\s*(\d+)/,
      /(?:add (?:a )?set of\s+)?(.+?)\s+(\d+(?:\.\d+)?)\s*(?:lb|lbs|pounds|kg)\s+(\d+)/,
      /(.+?)\s+(\d+)\s*(?:reps|rep)\s+(?:at|with)\s+(\d+(?:\.\d+)?)/,
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = t.match(patterns[i]);
      if (!m) continue;
      let name = m[1].replace(/^(log|add|i did|did)\s+/, "").trim();
      let weight = Number(m[2]);
      let reps = Number(m[3]);
      if (i === 2) {
        reps = Number(m[2]);
        weight = Number(m[3]);
      }
      const ex = findExercise(name, gymApi);
      return {
        kind: "set",
        exerciseQuery: name,
        exerciseId: ex && ex.id,
        exerciseName: (ex && ex.name) || name,
        weight: weight,
        reps: reps,
        matched: !!ex,
      };
    }
    return null;
  }

  function parseRest(text) {
    const t = clean(text);
    if (!/\b(rest|timer)\b/.test(t) && !/\bstart rest\b/.test(t)) return null;
    let sec = null;
    const min = t.match(/(\d+(?:\.\d+)?)\s*(minute|minutes|min)\b/);
    const s = t.match(/(\d+(?:\.\d+)?)\s*(second|seconds|sec|s)\b/);
    if (min) sec = Math.round(Number(min[1]) * 60);
    else if (s) sec = Math.round(Number(s[1]));
    else {
      const n = parseNumberPhrase(t);
      if (n != null) sec = n > 15 ? n : n * 60;
    }
    if (sec == null) sec = 90;
    sec = Math.max(5, Math.min(600, sec));
    return { kind: "rest", seconds: sec };
  }

  function parseWeight(text, units) {
    const t = clean(text);
    if (!/\b(weigh|weigh-in|weigh in|weight|i weigh|scale)\b/.test(t) && !/^i(?:'| a)?m \d+/.test(t)) {
      if (!/\bi weigh\b/.test(t)) return null;
    }
    if (!/\b(weigh|weight|scale)\b/.test(t)) return null;
    const kg = t.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram)/);
    const lb = t.match(/(\d+(?:\.\d+)?)\s*(lb|lbs|pound|pounds)/);
    let value = null;
    let unit = units === "metric" ? "kg" : "lb";
    if (kg) {
      value = Number(kg[1]);
      unit = "kg";
    } else if (lb) {
      value = Number(lb[1]);
      unit = "lb";
    } else {
      value = parseNumberPhrase(t);
    }
    if (value == null || value < 40 || value > 500) return null;
    return { kind: "weight", weight: value, unit: unit };
  }

  function parseMat(text) {
    const t = clean(text);
    if (!/\b(bjj|jiu[- ]?jitsu|mat session|open mat|rolled|rolling|drilling)\b/.test(t)) return null;
    const kind = /\bopen mat\b/.test(t) ? "open" : /\bdrill/.test(t) ? "drilling" : "class";
    const min = t.match(/(\d+)\s*(minute|minutes|min)\b/);
    const rounds = t.match(/(\d+)\s*(round|rounds)\b/);
    return {
      kind: "mat",
      sessionKind: kind,
      durationMin: min ? Number(min[1]) : 60,
      rounds: rounds ? Number(rounds[1]) : 0,
      intensity: /\bhard\b/.test(t) ? 8 : /\beasy\b/.test(t) ? 4 : 6,
      notes: text,
    };
  }

  function parse(text, ctx) {
    const raw = String(text || "").trim();
    const c = ctx || {};
    if (!raw) return { kind: "unknown", text: raw, items: [] };
    const rest = parseRest(raw);
    if (rest) return Object.assign({ text: raw, source: "rules" }, rest);
    const weight = parseWeight(raw, c.units);
    if (weight) return Object.assign({ text: raw, source: "rules" }, weight);
    const mat = parseMat(raw);
    if (mat) return Object.assign({ text: raw, source: "rules" }, mat);
    const set = parseSet(raw, c.gym);
    if (set) return Object.assign({ text: raw, source: "rules" }, set);

    const meal = detectMeal(raw) || c.meal || "";
    const chunks = splitFoods(raw.replace(/^(i (had|ate)|log|add)\s+/, ""));
    const foods = c.foods || [];
    const items = chunks.map((ch) => parseFoodChunk(ch, foods)).filter(Boolean);
    const matched = items.filter((it) => it.matched);
    if (items.length && (matched.length || /\b(breakfast|lunch|dinner|snack|egg|toast|ate|had|food)\b/.test(clean(raw)))) {
      return { kind: "food", text: raw, meal: meal || "snack", items: items, source: "rules" };
    }
    return { kind: "unknown", text: raw, items: items, source: "rules" };
  }

  function aiPrompt(text) {
    return [
      "Parse this fitness or food log command into JSON only.",
      "Command: " + JSON.stringify(String(text || "")),
      'Return one of:',
      '{"kind":"food","meal":"breakfast|lunch|dinner|snack","items":[{"name":"","qty":1,"unit":"","grams":0}]}',
      '{"kind":"set","exerciseName":"","weight":0,"reps":0}',
      '{"kind":"weight","weight":0,"unit":"lb|kg"}',
      '{"kind":"rest","seconds":90}',
      '{"kind":"mat","sessionKind":"class|open|drilling","durationMin":60,"rounds":0,"intensity":6,"notes":""}',
      '{"kind":"unknown"}',
    ].join("\n");
  }

  function mapAiResult(data, ctx) {
    const row = data && typeof data === "object" ? data : {};
    const kind = row.kind || "unknown";
    if (kind === "food") {
      const foods = (ctx && ctx.foods) || [];
      const items = (row.items || []).map((it) => {
        const food = matchFood(it.name || it.query || "", foods);
        const grams = num(it.grams) || defaultGrams(food, num(it.qty) || 1, it.unit || "");
        return {
          query: it.name || "",
          qty: num(it.qty) || 1,
          unit: it.unit || "",
          food: food,
          foodId: food && food.id,
          name: (food && food.name) || it.name || "Food",
          grams: Math.round(grams * 10) / 10,
          matched: !!food,
        };
      });
      return { kind: "food", meal: row.meal || "snack", items: items, source: "ai", estimate: true };
    }
    if (kind === "set") {
      const ex = findExercise(row.exerciseName || row.exercise || "", ctx && ctx.gym);
      return {
        kind: "set",
        exerciseQuery: row.exerciseName || "",
        exerciseId: ex && ex.id,
        exerciseName: (ex && ex.name) || row.exerciseName || "",
        weight: num(row.weight),
        reps: num(row.reps),
        matched: !!ex,
        source: "ai",
      };
    }
    if (kind === "weight") return { kind: "weight", weight: num(row.weight), unit: row.unit || "lb", source: "ai" };
    if (kind === "rest") return { kind: "rest", seconds: Math.max(5, num(row.seconds) || 90), source: "ai" };
    if (kind === "mat") {
      return {
        kind: "mat",
        sessionKind: row.sessionKind || "class",
        durationMin: num(row.durationMin) || 60,
        rounds: num(row.rounds) || 0,
        intensity: num(row.intensity) || 6,
        notes: row.notes || "",
        source: "ai",
      };
    }
    return { kind: "unknown", source: "ai" };
  }

  async function geminiJson(apiKey, prompt, fetchImpl) {
    const S = root.PPSuggest;
    const key = String(apiKey || "").replace(/\s+/g, "");
    if (key.length < 20) throw new Error("Add a Google AI Studio API key in You to use AI parsing.");
    const doFetch = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
    if (!doFetch) throw new Error("This browser can't call Gemini.");
    const models = (S && S.PROVIDER && S.PROVIDER.models) || ["gemini-3.5-flash-lite", "gemini-flash-latest"];
    const endpoint = (S && S.endpoint) || ((m) => "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent");
    let last = null;
    for (let i = 0; i < models.length; i++) {
      const res = await doFetch(endpoint(models[i]), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1024, responseMimeType: "application/json" },
        }),
      });
      let data = {};
      try {
        data = await res.json();
      } catch (err) {
        data = {};
      }
      if (!res.ok) {
        last = data;
        if (res.status === 404 && i < models.length - 1) continue;
        throw new Error((S && S.friendlyError ? S.friendlyError(res.status, data) : null) || "Gemini request failed.");
      }
      const text = S && S.extractText ? S.extractText(data) : "";
      const raw = String(text || "").replace(/```(?:json)?/g, "").trim();
      return JSON.parse(raw);
    }
    throw new Error("Gemini did not return a parse.");
  }

  async function parseWithAi(text, ctx, apiKey, fetchImpl) {
    const local = parse(text, ctx);
    if (local.kind !== "unknown") return local;
    if (!apiKey) return local;
    try {
      const data = await geminiJson(apiKey, aiPrompt(text), fetchImpl);
      const mapped = mapAiResult(data, ctx);
      mapped.text = text;
      return mapped;
    } catch (err) {
      local.aiError = err.message;
      return local;
    }
  }

  const api = {
    clean: clean,
    parse: parse,
    parseWithAi: parseWithAi,
    matchFood: matchFood,
    findExercise: findExercise,
    mapAiResult: mapAiResult,
    defaultGrams: defaultGrams,
    detectMeal: detectMeal,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPVoice = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
