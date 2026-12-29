/* Prep & Progress — photo log mapping and Gemini vision calls.
   Images are downscaled in the browser before upload. */
(function (root) {
  const MAX_EDGE = 1280;
  const JPEG_Q = 0.82;

  function num(n) {
    const v = Number(n);
    return isFinite(v) ? v : 0;
  }
  function round1(n) {
    return Math.round((num(n) + Number.EPSILON) * 10) / 10;
  }

  function matchFood(query, foods) {
    if (root.PPVoice && root.PPVoice.matchFood) return root.PPVoice.matchFood(query, foods);
    const q = String(query || "").toLowerCase();
    return (foods || []).find((f) => String(f.name || "").toLowerCase().indexOf(q) >= 0) || null;
  }

  function mapMealResult(data, foods) {
    const row = data && typeof data === "object" ? data : {};
    const items = [];
    (row.items || row.foods || []).forEach((it) => {
      if (!it) return;
      const name = String(it.name || it.food || "").trim();
      if (!name) return;
      const food = matchFood(name, foods);
      const grams = Math.max(1, num(it.grams) || num(it.portionGrams) || 100);
      let kcal = num(it.kcal);
      let protein = num(it.protein);
      let carbs = num(it.carbs);
      let fat = num(it.fat);
      if (food && food.kcal != null) {
        const scale = grams / 100;
        kcal = round1(num(food.kcal) * scale);
        protein = round1(num(food.protein) * scale);
        carbs = round1(num(food.carbs) * scale);
        fat = round1(num(food.fat) * scale);
      }
      items.push({
        name: (food && food.name) || name,
        query: name,
        foodId: food && food.id,
        food: food,
        grams: round1(grams),
        portion: String(it.portion || it.amount || grams + " g"),
        kcal: round1(kcal),
        protein: round1(protein),
        carbs: round1(carbs),
        fat: round1(fat),
        matched: !!food,
        estimate: true,
      });
    });
    return {
      kind: "meal",
      meal: row.meal || "",
      items: items,
      estimate: true,
      notes: String(row.notes || row.summary || "").trim(),
    };
  }

  function mapLabelResult(data) {
    const row = data && typeof data === "object" ? data : {};
    const servingGrams = num(row.servingGrams || row.serving_grams) || 0;
    const servingName = String(row.servingName || row.serving_size || row.serving || "1 serving").trim();
    return {
      kind: "label",
      name: String(row.name || row.product || "Scanned label").trim(),
      servingName: servingName,
      servingGrams: servingGrams || 100,
      kcal: round1(row.kcal || row.calories),
      protein: round1(row.protein),
      carbs: round1(row.carbs || row.carbohydrate),
      fat: round1(row.fat),
      estimate: true,
      notes: String(row.notes || "").trim(),
    };
  }

  function mapWorkoutResult(data, gymApi) {
    const G = gymApi || root.PPGym;
    const row = data && typeof data === "object" ? data : {};
    const exercises = [];
    (row.exercises || row.sets || []).forEach((ex) => {
      if (!ex) return;
      const name = String(ex.name || ex.exercise || "").trim();
      if (!name) return;
      const found = root.PPVoice && root.PPVoice.findExercise ? root.PPVoice.findExercise(name, G) : G && G.LIBRARY && G.LIBRARY.find((x) => x.name.toLowerCase() === name.toLowerCase());
      const sets = [];
      const rawSets = Array.isArray(ex.sets) ? ex.sets : [{ weight: ex.weight, reps: ex.reps }];
      rawSets.forEach((s) => {
        if (!s) return;
        sets.push({
          weight: s.weight === "" || s.weight == null ? "" : num(s.weight),
          reps: s.reps === "" || s.reps == null ? "" : num(s.reps),
          done: false,
        });
      });
      if (!sets.length) sets.push({ weight: "", reps: num(ex.reps) || "", done: false });
      exercises.push({
        name: (found && found.name) || name,
        exerciseId: found && found.id,
        matched: !!found,
        sets: sets,
        notes: String(ex.notes || "").trim(),
      });
    });
    return {
      kind: "workout",
      name: String(row.name || row.title || "Photo workout").trim(),
      exercises: exercises,
      estimate: true,
      notes: String(row.notes || "").trim(),
    };
  }

  function promptFor(kind) {
    if (kind === "label") {
      return [
        "Read this nutrition facts label. Return JSON only:",
        '{"name":"","servingName":"","servingGrams":0,"kcal":0,"protein":0,"carbs":0,"fat":0,"notes":""}',
        "Use the serving size on the label. If grams are missing, estimate servingGrams.",
        "These values are estimates if the photo is unclear.",
      ].join("\n");
    }
    if (kind === "workout") {
      return [
        "Read this workout photo (whiteboard, notebook, or screenshot). Return JSON only:",
        '{"name":"","notes":"","exercises":[{"name":"","sets":[{"weight":0,"reps":0}],"notes":""}]}',
        "Use pounds unless the board says kg. If a value is missing, use 0.",
      ].join("\n");
    }
    return [
      "Identify foods in this meal photo. Estimate portions and macros. Return JSON only:",
      '{"meal":"breakfast|lunch|dinner|snack","notes":"","items":[{"name":"","portion":"","grams":0,"kcal":0,"protein":0,"carbs":0,"fat":0}]}',
      "Prefer common grocery names. Grams are edible weight. Mark nothing as exact — this is an estimate.",
    ].join("\n");
  }

  function mapResult(kind, data, ctx) {
    const c = ctx || {};
    if (kind === "label") return mapLabelResult(data);
    if (kind === "workout") return mapWorkoutResult(data, c.gym);
    return mapMealResult(data, c.foods);
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read that photo."));
      };
      img.src = url;
    });
  }

  async function downscale(file, opts) {
    const o = opts || {};
    const max = o.maxEdge || MAX_EDGE;
    if (!file) throw new Error("Pick a photo first.");
    if (typeof document === "undefined") {
      return { mime: file.type || "image/jpeg", base64: "", width: 0, height: 0, bytes: file.size || 0 };
    }
    const img = await loadImage(file);
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    const scale = Math.min(1, max / Math.max(w, h, 1));
    w = Math.max(1, Math.round(w * scale));
    h = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    const mime = "image/jpeg";
    const dataUrl = canvas.toDataURL(mime, o.quality || JPEG_Q);
    const base64 = dataUrl.split(",")[1] || "";
    return { mime: mime, base64: base64, width: w, height: h, dataUrl: dataUrl };
  }

  async function analyze(kind, image, apiKey, fetchImpl) {
    const S = root.PPSuggest;
    const key = String(apiKey || "").replace(/\s+/g, "");
    if (key.length < 20) throw new Error("Add a Google AI Studio API key in You to log from photos.");
    const doFetch = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
    if (!doFetch) throw new Error("This browser can't call Gemini.");
    const models = (S && S.PROVIDER && S.PROVIDER.models) || ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"];
    const endpoint = (S && S.endpoint) || ((m) => "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent");
    const body = {
      contents: [
        {
          role: "user",
          parts: [
            { text: promptFor(kind) },
            { inline_data: { mime_type: (image && image.mime) || "image/jpeg", data: (image && image.base64) || "" } },
          ],
        },
      ],
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048, responseMimeType: "application/json" },
    };
    let lastStatus = 0;
    let lastData = null;
    for (let i = 0; i < models.length; i++) {
      let res;
      try {
        res = await doFetch(endpoint(models[i]), {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(body),
        });
      } catch (err) {
        throw new Error("Couldn't reach Gemini. Check your connection and try again.");
      }
      let data = {};
      try {
        data = await res.json();
      } catch (err) {
        data = {};
      }
      if (!res.ok) {
        lastStatus = res.status;
        lastData = data;
        if (res.status === 404 && i < models.length - 1) continue;
        const msg = S && S.friendlyError ? S.friendlyError(res.status, data) : "Gemini request failed.";
        throw new Error(msg);
      }
      const text = S && S.extractText ? S.extractText(data) : "";
      const raw = String(text || "").replace(/```(?:json)?/gi, "").trim();
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (err) {
        throw new Error("Gemini replied, but the photo result wasn't usable. Try another picture.");
      }
      return { model: models[i], data: parsed };
    }
    throw new Error((S && S.friendlyError && S.friendlyError(lastStatus, lastData)) || "Gemini request failed.");
  }

  const api = {
    MAX_EDGE: MAX_EDGE,
    mapMealResult: mapMealResult,
    mapLabelResult: mapLabelResult,
    mapWorkoutResult: mapWorkoutResult,
    mapResult: mapResult,
    promptFor: promptFor,
    downscale: downscale,
    analyze: analyze,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPPhoto = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
