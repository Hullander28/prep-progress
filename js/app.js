/* Prep & Progress — offline meal-prep, macros, and small-step goals. */
(function () {
  const C = window.PPCalc;
  const STORE_KEY = "prepProgress.v1";
  const MEALS = [
    { id: "breakfast", label: "Breakfast" },
    { id: "lunch", label: "Lunch" },
    { id: "dinner", label: "Dinner" },
    { id: "snack", label: "Snacks" },
  ];
  const HABITS = [
    { id: "log_meals", label: "Log every meal", detail: "Breakfast, lunch, and dinner — 7 days this week.", auto: "fullDays", target: 7 },
    { id: "hit_protein", label: "Hit your protein target", detail: "At least 5 days this week.", auto: "proteinDays", target: 5 },
    { id: "prep_meals", label: "Prep two meals", detail: "Batch on Sunday (or whenever works). Check them off here.", manual: true, target: 2 },
    { id: "weigh_in", label: "Weigh in twice", detail: "Same time of day, if you can.", auto: "weighIns", target: 2 },
  ];

  const ICONS = {
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
    prep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14c1 5 5 7 7 7s6-2 7-7"/><path d="M6 13h12"/><path d="M9 9c0-2 .8-4 .8-5.5"/><path d="M13 10c0-2.4 1.1-4.2 1.1-6"/></svg>',
    foods: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>',
    weight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1.5 11.5a2 2 0 0 1-2 2.2H6.5a2 2 0 0 1-2-2.2L6 8z"/><path d="M9 8a3 3 0 0 1 6 0"/><path d="M12 13v3"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v16l-5-3-5 3V4z"/><path d="M10 9h4"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 19c1.4-3.2 3.8-5 7-5s5.6 1.8 7 5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M14 5l-7 7 7 7"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M10 5l7 7-7 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>',
    journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h11.5A1.5 1.5 0 0 1 19 5v15.5H7.5A2.5 2.5 0 0 1 5 18V5.5A2 2 0 0 1 7 3.5z"/><path d="M5 18c0-1 .8-2 2.5-2H19"/><path d="M9 8h6M9 12h6"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h8v3a4 4 0 0 1-8 0V5z"/><path d="M8 6H6.5A2.5 2.5 0 0 0 6.5 11C7.5 11 8 10 8.5 9"/><path d="M16 6h1.5A2.5 2.5 0 0 1 17.5 11C16.5 11 16 10 15.5 9"/><path d="M12 12v3"/><path d="M9 19h6"/><path d="M10 16h4v3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    relog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 14-4.5"/><path d="M18 4v4h-4"/><path d="M20 12a8 8 0 0 1-14 4.5"/><path d="M6 20v-4h4"/></svg>',
    barcode: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6v12M7 6v12M9 6v12M13 6v12M15 6v12M19 6v12M3 4h2M19 4h2M3 20h2M19 20h2"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6 6.9 19.3l1-5.7-4.1-4 5.7-.8L12 3.6z"/></svg>',
    starOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6 6.9 19.3l1-5.7-4.1-4 5.7-.8L12 3.6z"/></svg>',
    gym: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9v6M18 9v6M4 10.5v3M20 10.5v3M6 12h12"/></svg>',
    coach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4.2h6V7H9z"/><path d="M9 11h6M9 14.5h4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0"/><path d="M12 17v4"/><path d="M9 21h6"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"><circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20z"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.2 6 10.2A6 6 0 0 1 6 13.2C6 9.2 12 3 12 3z"/></svg>',
  };

  const TABS = [
    { id: "today", label: "Today", icon: "today" },
    { id: "journal", label: "Journal", icon: "journal" },
    { id: "train", label: "Train", icon: "gym" },
    { id: "progress", label: "Progress", icon: "weight" },
    { id: "more", label: "More", icon: "more" },
  ];
  const HASH_TABS = { today: 1, journal: 1, prep: 1, foods: 1, gym: 1, coach: 1, weight: 1, plan: 1, train: 1, progress: 1, more: 1 };
  const TRAIN_TABS = { gym: 1, coach: 1, train: 1 };
  const PROGRESS_TABS = { weight: 1, plan: 1, progress: 1 };
  const HUNGER = [
    { id: "low", label: "Not hungry" },
    { id: "ok", label: "Satisfied" },
    { id: "peckish", label: "Peckish" },
    { id: "hungry", label: "Hungry" },
    { id: "very", label: "Very hungry" },
  ];
  const MOOD = [
    { id: "low", label: "Low" },
    { id: "ok", label: "Okay" },
    { id: "good", label: "Good" },
    { id: "great", label: "Great" },
  ];
  const FELT = [
    { id: "tired", label: "Tired" },
    { id: "ok", label: "Steady" },
    { id: "sore", label: "Sore" },
    { id: "strong", label: "Strong" },
    { id: "energized", label: "Energized" },
  ];

  let state = defaultState();
  let foods = []; // USDA + will merge custom at search time
  let foodsReady = false;
  let foodsError = "";
  let tab = "today";
  let paywallAuth = { open: false, email: "", password: "", error: "", busy: false, noAccess: false };
  let otpCooldownUntil = 0;
  let otpCooldownTimer = 0;
  let dayISO = C.localISODate();
  let sheet = null; // { type, ... }
  let sheetStack = [];
  let sheetHist = 0;
  let ignorePop = 0;
  let toastTimer = 0;
  let toastMsg = "";
  let toastUndo = null;
  let pendingUnlocks = [];
  let confettiOn = false;
  let onb = { step: 0, draft: emptyDraft() };
  let foodsQuery = "";
  let foodsFilter = "all";
  let foodsOnlineStatus = "";
  let foodsOnlineError = "";
  let onlineTimer = 0;
  let scanTimer = 0;
  let scanStream = null;
  let lastTab = "today";
  let journalCursor = C.localISODate();
  let deferredInstall = null;
  let builtinRecipes = [];
  let recipesReady = false;
  let suggestMeal = "";
  let suggestProtein = false;
  let suggestSource = "builtin";
  let aiBusy = false;
  let aiError = "";
  let aiRecipes = [];
  let aiForMeal = "";
  let aiModelUsed = "";
  let aiRequest = 0;
  let aiKeyDraft = "";
  let surpriseMeal = "any";
  let surpriseMode = "fit";
  let surpriseServings = 1;
  let surpriseSize = "regular";
  let surpriseAi = false;
  let surpriseId = "";
  let surpriseRecent = [];
  let surpriseAiRecipes = [];
  let surpriseAiBusy = false;
  let surpriseAiError = "";
  let surpriseAiRequest = 0;
  let favoritesDay = "";
  let scalerMode = "containers";
  let scalerPick = "";
  let scalerSplit = "count";
  let scalerContainers = 4;
  let scalerContainerGrams = 400;
  let scalerBatch = 1;
  let scalerPortion = "fit";
  let scalerServings = 1;
  let scalerPortionGrams = 350;
  let scalerSize = "regular";
  let scalerDays = 5;
  let scalerMeals = 1;
  let scalerPeople = 1;
  let scalerSavedId = "";
  let scalerShareText = "";
  let gymView = "home";
  let coachView = "home";
  let gymFocus = "";
  let gymPickMode = null;
  let gymDraft = { goal: "recomp", sport: "", days: 4, equipment: "gym", q: "", muscle: "all", libEq: "all", libGoal: "all", libSport: "all", plateTarget: "", bar: "", trendEx: "bench" };
  let gymUI = null;
  let restLoop = 0;

  function defaultState() {
    return {
      profile: null,
      logs: {},
      weights: [],
      recipes: [],
      customFoods: [],
      plan: null,
      settings: { theme: "dark", palette: "midnight" },
      achievements: { unlocked: {}, seen: {} },
      recentsHidden: {},
      favorites: [],
      gym: window.PPGym ? window.PPGym.emptyGym() : null,
      mealPlan: null,
      mealShop: [],
      partners: window.PPPartners ? window.PPPartners.defaultPartners() : null,
      progressMeta: [],
      tombstones: {},
      // Day journal notes live on each logs[date] record (note, hunger, mood, felt).
    };
  }
  function emptyDraft() {
    return {
      age: "",
      sex: "",
      units: "us",
      weight: "",
      height: "",
      activity: "moderate",
      goalWeight: "",
      weeklyLb: "",
      goalWeeks: "",
      goalDate: "",
      intensity: "",
      paceMode: "timeframe",
      calorieTarget: "",
      proteinG: "",
      carbsG: "",
      fatG: "",
      manualCalories: false,
      manualMacros: false,
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        logs: parsed.logs || {},
        weights: parsed.weights || [],
        recipes: parsed.recipes || [],
        customFoods: parsed.customFoods || [],
        recentsHidden: parsed.recentsHidden || {},
        favorites: parsed.favorites || [],
        settings: Object.assign({ theme: "dark", palette: "midnight" }, parsed.settings || {}),
        achievements: Object.assign({ unlocked: {}, seen: {} }, parsed.achievements || {}),
        gym: window.PPGym ? window.PPGym.migrateGym(parsed.gym) : parsed.gym || null,
        mealPlan: parsed.mealPlan || null,
        mealShop: parsed.mealShop || [],
        partners: window.PPPartners ? window.PPPartners.migratePartners(parsed.partners) : parsed.partners || null,
        progressMeta: window.PPProgress ? window.PPProgress.migrateMeta(parsed.progressMeta) : parsed.progressMeta || [],
        tombstones: parsed.tombstones || {},
      });
    } catch (err) {
      console.warn("Could not read saved data", err);
      return defaultState();
    }
  }
  let saveTimer = 0;
  let saveSkipSync = false;
  function writeStateNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = 0;
    }
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
    const skip = saveSkipSync;
    saveSkipSync = false;
    if (!skip && rootCloud()) rootCloud().notifyLocalChange();
  }
  function saveState(opts) {
    if (opts && opts.skipSync) saveSkipSync = true;
    if (opts && (opts.immediate || opts.skipSync)) {
      writeStateNow();
      return;
    }
    if (saveTimer) return;
    saveTimer = setTimeout(writeStateNow, 180);
  }
  function rootCloud() {
    return window.PPCloud && window.PPCloud.isEnabled() ? window.PPCloud : null;
  }

  let syncNudge = false;
  let authBusy = false;
  let signedInViaLinkNote = false;

  function isStandaloneApp() {
    try {
      if (window.navigator && window.navigator.standalone) return true;
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
    } catch (err) {}
    return false;
  }

  function iphoneSignInNote() {
    return (
      '<p class="hint">On iPhone, a Home Screen app doesn’t share sign-in with Safari. The email link will open in Safari — stay there for cloud backup. This Home Screen copy keeps working on the phone only. On Android, the installed app usually opens the link itself.</p>'
    );
  }

  function subscriptionCard() {
    const billing = window.PPBilling;
    if (!billing || !billing.gated()) return "";
    const snap = billing.snapshot();
    let html = '<div class="card" id="subscription-settings"><h2>Subscription</h2>';
    if (snap.entitled) {
      html += '<p class="soft" style="margin-top:0">This phone app has an active subscription' + (snap.source === "cache" ? " (checked recently; offline grace is on)" : "") + ".</p>";
    } else {
      html += '<p class="soft" style="margin-top:0">The phone app needs an active subscription after the free trial.</p>';
    }
    html += '<button class="btn btn-outline btn-block" data-act="billing-manage">Manage subscription</button>';
    html += '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="billing-restore">Restore purchases</button></div>';
    return html;
  }

  function legalCard() {
    const billing = window.PPBilling;
    const terms = billing && billing.termsUrl ? billing.termsUrl() : "./terms.html";
    return (
      '<div class="card" id="legal-links"><h2>Privacy &amp; terms</h2>' +
      '<p class="soft tiny" style="margin-top:0"><a href="./privacy.html">Privacy policy</a> · <a href="' +
      terms +
      '" target="_blank" rel="noopener">Terms of use</a> · <a href="./delete-account.html">Delete an account</a> · <a href="./privacy-health.html">Health data</a></p>' +
      '<p class="tiny muted">Crucible Works LLC · <a href="mailto:info@crucibleworksgames.com">info@crucibleworksgames.com</a> · <a href="https://crucibleworksgames.com" target="_blank" rel="noopener">crucibleworksgames.com</a></p></div>'
    );
  }

  function capturePaywallAuth() {
    const email = document.getElementById("paywall-email") || document.getElementById("auth-email");
    const password = document.getElementById("paywall-password") || document.getElementById("auth-password");
    if (email) paywallAuth.email = email.value;
    if (password) paywallAuth.password = password.value;
  }
  function otpCooldownLeft() {
    return Math.max(0, Math.ceil((otpCooldownUntil - Date.now()) / 1000));
  }
  function startOtpCooldown() {
    otpCooldownUntil = Date.now() + 30000;
    clearTimeout(otpCooldownTimer);
    const tick = () => {
      if (otpCooldownLeft() <= 0) {
        otpCooldownTimer = 0;
        if (sheet && (sheet.type === "paywall-signin" || sheet.type === "sign-in")) render();
        return;
      }
      if (sheet && sheet.type === "paywall-signin") render();
      otpCooldownTimer = setTimeout(tick, 1000);
    };
    otpCooldownTimer = setTimeout(tick, 1000);
  }
  function finishPaywallSignIn(snap) {
    authBusy = false;
    paywallAuth.busy = false;
    if (snap && snap.entitled) {
      paywallAuth.open = false;
      paywallAuth.noAccess = false;
      dismissSheet();
      toast("Signed in.");
    } else {
      paywallAuth.open = false;
      paywallAuth.noAccess = true;
      dismissSheet();
    }
    render();
  }

  function renderPaywall() {
    capturePaywallAuth();
    const billing = window.PPBilling;
    const snap = billing ? billing.snapshot() : { ready: false, checking: true, error: "", busy: "" };
    const plans = billing ? billing.displayPlans() : null;
    const yearly = plans && plans.yearly;
    const monthly = plans && plans.monthly;
    const terms = billing && billing.termsUrl ? billing.termsUrl() : "./terms.html";
    const cloud = rootCloud();
    const selected = (snap && snap.selectedPlan) || "yearly";
    const chosen = selected === "monthly" ? monthly : yearly;
    const trial = !!(chosen && chosen.trial);
    const ios = billing && billing.isIOS && billing.isIOS();
    let html = '<div class="paywall" id="paywall"><div class="paywall-inner">';
    html += '<div class="paywall-hero">';
    html += '<div class="boot-mark" aria-hidden="true">' + ICONS.prep + "</div>";
    html += "<h1>Prep &amp; Progress</h1>";
    html += '<p class="lede">Meal prep, training, and weight — on your phone.</p>';
    html += '<p class="paywall-points-line">Macros, journal, meal prep, gym, and weight — in one place.</p>';
    html += "</div>";
    if (!snap.ready || snap.checking) html += '<p class="hint">Checking your subscription…</p>';
    if (yearly) {
      html += '<button type="button" class="plan-card plan-year' + (selected === "yearly" ? " on" : "") + '" data-act="billing-select" data-plan="yearly" aria-pressed="' + (selected === "yearly") + '">';
      html += '<span class="plan-card-top"><strong>Yearly</strong><span class="pill pill-compact">Best value</span></span>';
      html += '<span class="plan-price">' + esc(yearly.priceString) + " / year</span>";
      if (plans.save > 0) {
        const saveLabel = yearly.fromStore && yearly.currencyCode && yearly.currencyCode !== "USD"
          ? Math.round(plans.save) + " " + yearly.currencyCode
          : "$" + (Math.round(plans.save * 100) / 100).toFixed(2);
        html += '<span class="tiny">Save about ' + esc(saveLabel) + " vs paying monthly</span>";
      }
      if (yearly.trial) html += '<span class="tiny">7-day free trial, then ' + esc(yearly.priceString) + " per year</span>";
      html += "</button>";
    }
    if (monthly) {
      html += '<button type="button" class="plan-card' + (selected === "monthly" ? " on" : "") + '" data-act="billing-select" data-plan="monthly" aria-pressed="' + (selected === "monthly") + '">';
      html += "<strong>Monthly</strong>";
      html += '<span class="plan-price">' + esc(monthly.priceString) + " / month</span>";
      if (monthly.trial) html += '<span class="tiny">7-day free trial, then ' + esc(monthly.priceString) + " per month</span>";
      html += "</button>";
    }
    if (snap.productsFailed) {
      html += '<div class="note">Store prices could not be loaded.</div>';
      html += '<button class="btn btn-primary btn-block" data-act="billing-retry">Retry</button>';
    } else {
      let buyLabel = trial ? "Start 7-day free trial" : "Subscribe";
      if (snap.busy && snap.busy !== "restore") buyLabel = ios ? "Contacting the App Store…" : "Contacting Google Play…";
      html += '<button class="btn btn-primary btn-block pay-cta" data-act="billing-buy"' + (snap.busy ? " disabled" : "") + ">" + buyLabel + "</button>";
    }
    const account = ios ? "Apple ID" : "Google Play account";
    const store = ios ? "App Store" : "Google Play";
    let disclose = "Payment is charged to your " + account + " when you confirm";
    if (trial) disclose += ", or when the free trial ends";
    disclose += ". The subscription renews automatically at " + esc(chosen ? chosen.priceString : "") + (selected === "yearly" ? " per year" : " per month") + " unless you cancel at least 24 hours before the end of the current period. Manage or cancel in your " + store + " subscription settings.";
    if (snap.busy) {
      html += '<p class="pay-status" id="paywall-status" role="status">' + (snap.busy === "restore" ? "Restoring purchases…" : "Waiting for the store…") + "</p>";
    } else if (snap.notice) {
      html += '<p class="pay-status" id="paywall-status" role="status">' + esc(snap.notice) + "</p>";
    }
    if (snap.error && !snap.productsFailed) html += '<div class="note" id="paywall-error">' + esc(snap.error) + "</div>";
    if (snap.diagnostic) html += '<p class="tiny muted pay-diag" id="paywall-diagnostic">' + esc(snap.diagnostic) + "</p>";
    html += '<button class="btn btn-ghost btn-block" data-act="billing-restore"' + (snap.busy ? " disabled" : "") + ">" + (snap.busy === "restore" ? "Restoring…" : "Restore purchases") + "</button>";
    if (cloud && cloud.isEnabled && cloud.isEnabled()) {
      html += '<button type="button" class="btn btn-outline btn-block paywall-signin-btn" id="paywall-signin" data-act="paywall-signin-open">Already have an account? Sign in</button>';
      if (paywallAuth.noAccess) html += '<div class="note" id="paywall-no-access">This account does not have complimentary access.</div>';
    }
    html += '<p class="disclaimer pay-disclose">' + disclose + "</p>";
    html += '<div class="paywall-links">';
    html += '<button class="btn-text" data-act="export-backup">Export my data</button>';
    if (cloud && cloud.isSignedIn && cloud.isSignedIn()) {
      html += '<button class="btn-text" data-act="sign-out">Sign out</button>';
      html += '<button class="btn-text" data-act="delete-account">Delete cloud account</button>';
    } else {
      html += '<a class="btn-text" href="./delete-account.html">How to delete an account</a>';
    }
    html += "</div>";
    html += '<p class="tiny muted"><a href="./privacy.html">Privacy policy</a> · <a href="' + terms + '" target="_blank" rel="noopener">Terms of use</a></p>';
    html += "</div></div>";
    return html;
  }

  function accountCard() {
    const cloud = window.PPCloud;
    if (!cloud || !cloud.isEnabled()) return "";
    if (!cloud.isSignedIn()) {
      return (
        '<div class="card account-card" id="save-progress">' +
        "<h2>Save your progress</h2>" +
        '<p class="soft" style="margin-top:0">Sign in with email to back up your journal, plan, and awards to the cloud. This app still works fully on this phone without an account.</p>' +
        '<button class="btn btn-primary btn-block" data-act="open-signin">Sign in with email</button></div>'
      );
    }
    const st = cloud.getStatus();
    const cls = !st.online || st.status === "offline" ? "offline" : st.status === "syncing" ? "syncing" : st.status === "error" ? "error" : "saved";
    return (
      '<div class="card account-card">' +
      "<h2>Your account</h2>" +
      '<p class="soft" style="margin-top:0">' +
      esc(cloud.signedInEmail()) +
      "</p>" +
      '<div class="sync-status ' +
      cls +
      '">' +
      esc(cloud.labelForStatus() || "Saved") +
      "</div>" +
      '<div class="btn-row" style="margin-top:12px"><button class="btn btn-ghost" data-act="sign-out">Sign out</button>' +
      '<button class="btn btn-danger" data-act="delete-account">Delete cloud account…</button></div>' +
      '<p class="tiny muted" style="margin:10px 0 0">Signing out keeps the data on this phone. Deleting the cloud account removes the backup and sign-in on the server. You can still export a JSON backup below.</p></div>'
    );
  }

  function syncNudgeCard() {
    const cloud = window.PPCloud;
    if (!syncNudge || !cloud || !cloud.isEnabled() || cloud.isSignedIn()) return "";
    if (state.settings && state.settings.dismissedSyncNudge) return "";
    return (
      '<div class="card nudge-card">' +
      "<h2>Save your progress?</h2>" +
      '<p class="soft" style="margin-top:0">You can keep everything on this phone, or get a one-time email code so a new device can pick up your journal and plan.</p>' +
      '<div class="btn-row"><button class="btn btn-primary" data-act="open-signin">Sign in with email</button>' +
      '<button class="btn btn-ghost" data-act="dismiss-nudge">Not now</button></div></div>'
    );
  }
  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  const PALETTES = [
    { id: "terracotta", label: "Terracotta", hint: "Warm clay", swatch: "#BE5324", themeLight: "#BE5324", themeDark: "#171311" },
    { id: "ocean", label: "Ocean", hint: "Deep teal", swatch: "#0C6E86", themeLight: "#0C6E86", themeDark: "#0B171D" },
    { id: "fresh", label: "Fresh", hint: "Mint green", swatch: "#1B7A4A", themeLight: "#1B7A4A", themeDark: "#0F1A14" },
    { id: "midnight", label: "Midnight", hint: "Violet night", swatch: "#5B45C6", themeLight: "#5B45C6", themeDark: "#0D0B14" },
    { id: "citrus", label: "Citrus", hint: "Bright orange", swatch: "#C45000", themeLight: "#C45000", themeDark: "#1A140A" },
  ];

  function lastItem(arr) {
    return arr && arr.length ? arr[arr.length - 1] : undefined;
  }

  function currentPalette() {
    const id = (state.settings && state.settings.palette) || "midnight";
    return PALETTES.find((p) => p.id === id) || PALETTES[0];
  }

  function applyTheme() {
    const settings = state.settings || {};
    const t = settings.theme || "system";
    const palette = settings.palette || "midnight";
    const html = document.documentElement;
    html.setAttribute("data-palette", palette);
    if (t === "system") html.removeAttribute("data-theme");
    else html.setAttribute("data-theme", t);
    const dark =
      t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const pal = currentPalette();
    const color = dark ? pal.themeDark : pal.themeLight;
    const meta = document.getElementById("theme-color") || document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", color);
  }

  function syncKeyboardChrome() {
    const vv = window.visualViewport;
    if (!vv) return;
    const occluded = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    const open = occluded > 80;
    document.documentElement.style.setProperty("--kb", open ? occluded + "px" : "0px");
    document.documentElement.classList.toggle("kb-open", open);
  }

  function unitLabel(kind) {
    const metric = state.profile && state.profile.units === "metric";
    if (kind === "w") return metric ? "kg" : "lb";
    if (kind === "h") return metric ? "cm" : "in";
    return "";
  }
  function displayWeight(lb) {
    if (!state.profile || state.profile.units === "metric") return C.round1(C.lbToKg(lb));
    return C.round1(lb);
  }
  function toLb(val) {
    if (!state.profile || state.profile.units !== "metric") return Number(val);
    return C.kgToLb(val);
  }

  function targets() {
    if (!state.profile) return null;
    return C.computeTargets(state.profile);
  }
  function dayTargets(iso) {
    const t = targets();
    if (!t) return t;
    const G = window.PPGym;
    const bump = G && state.gym ? G.trainingBumpFor(G.migrateGym(state.gym), iso) : null;
    if (!bump) return t;
    return Object.assign({}, t, {
      calorieTarget: t.calorieTarget + (bump.kcal || 0),
      proteinG: t.proteinG + (bump.protein || 0),
      carbsG: t.carbsG + (bump.carbs || 0),
      fatG: t.fatG + (bump.fat || 0),
      trainingBump: bump,
    });
  }
  function ensureGym() {
    if (!window.PPGym) return null;
    state.gym = window.PPGym.migrateGym(state.gym);
    return state.gym;
  }
  let wellnessUI = null;
  function ensureWellness() {
    if (wellnessUI || !window.PPWellnessUI) return wellnessUI;
    wellnessUI = window.PPWellnessUI.attach({
      getState: () => state,
      saveState: () => saveState(),
      render: () => render(),
      toast: (msg) => toast(msg),
      esc: esc,
      topbar: (title, sub) => topbar(title, sub),
      setTab: (t) => {
        if (tab !== t) lastTab = tab;
        tab = t;
      },
      dayTargets: dayTargets,
      addEntry: addEntry,
      builtinRecipes: () => builtinRecipes,
      recentFoods: recentFoods,
    });
    return wellnessUI;
  }
  function ensureGymUI() {
    if (gymUI || !window.PPGymUI) return gymUI;
    gymUI = window.PPGymUI.attach({
      getState: () => state,
      saveState: () => saveState(),
      render: () => render(),
      toast: (msg) => toast(msg),
      esc: esc,
      topbar: (title, sub, extra) => topbar(title, sub, extra),
      targets: targets,
      displayWeight: displayWeight,
      toLb: toLb,
      prettyDate: prettyDate,
      icon: (name) => ICONS[name] || "",
      setTab: (t) => {
        tab = t;
        lastTab = t;
        writeTabHash(t);
      },
      getGymView: () => gymView,
      setGymView: (v) => {
        gymView = v || "home";
      },
      getCoachView: () => coachView,
      setCoachView: (v) => {
        coachView = v || "home";
      },
      getGymFocus: () => gymFocus,
      setGymFocus: (id) => {
        gymFocus = id || "";
      },
      getGymDraft: () => gymDraft,
      getGymPickMode: () => gymPickMode,
      setGymPickMode: (m) => {
        gymPickMode = m;
      },
      getSheet: () => sheet,
      showSheet: (next) => showSheet(next),
      quickEntryBar: () => quickEntryBar(),
      dismissSheet: () => dismissSheet(),
      startRestLoop: () => startRestLoop(),
      stopRestLoop: () => stopRestLoop(),
      applyNutrition: (n) => {
        if (!state.profile || !n) return;
        const p = state.profile;
        p.calorieTarget = n.calorieTarget;
        p.proteinG = n.proteinG;
        p.carbsG = n.carbsG;
        p.fatG = n.fatG;
        p.manualCalories = true;
        p.manualMacros = true;
      },
    });
    return gymUI;
  }
  function stopRestLoop() {
    if (!restLoop) return;
    clearInterval(restLoop);
    restLoop = 0;
  }
  function startRestLoop() {
    if (restLoop) return;
    restLoop = setInterval(() => {
      const ui = ensureGymUI();
      if (!ui || !ui.tickRest()) stopRestLoop();
    }, 1000);
  }

  function emptyDay() {
    return { breakfast: [], lunch: [], dinner: [], snack: [], note: "", hunger: "", mood: "", felt: "" };
  }
  function migrateDay(d) {
    if (!d) return emptyDay();
    MEALS.forEach((m) => { if (!Array.isArray(d[m.id])) d[m.id] = []; });
    if (d.note == null) d.note = "";
    if (d.hunger == null) d.hunger = "";
    if (d.mood == null) d.mood = "";
    if (d.felt == null) d.felt = "";
    return d;
  }
  function getDay(iso) {
    return state.logs[iso] ? migrateDay(state.logs[iso]) : emptyDay();
  }
  function dayLog(iso) {
    if (!state.logs[iso]) state.logs[iso] = emptyDay();
    return migrateDay(state.logs[iso]);
  }
  function dayEntries(iso) {
    const d = getDay(iso);
    return MEALS.flatMap((m) => (d[m.id] || []).map((e) => Object.assign({ meal: e.meal || m.id }, e)));
  }
  function dayHasJournal(iso) {
    const d = state.logs[iso];
    if (!d) return false;
    if (dayEntries(iso).length) return true;
    return !!(d.note || d.hunger || d.mood || d.felt);
  }
  function dayTotals(iso) {
    return C.sumMacros(dayEntries(iso));
  }

  function allFoods() {
    return foods.concat(state.customFoods || []);
  }
  function findFood(id) {
    return allFoods().find((f) => f.id === id) || null;
  }
  function searchFoods(q, limit, kind) {
    if (!kind && foodsFilter === "recent") kind = "all";
    const cat = window.PPCatalog;
    if (cat && cat.search) {
      return cat.search(allFoods(), q, { limit: limit || 40, kind: kind || foodsFilter || "all" });
    }
    limit = limit || 40;
    const all = allFoods();
    const query = (q || "").trim().toLowerCase();
    if (!query) return all.slice(0, Math.min(20, all.length));
    return all.filter((f) => (f.name || "").toLowerCase().includes(query)).slice(0, limit);
  }

  function unpackFoods(payload, fallback) {
    const cat = window.PPCatalog;
    const incoming = cat && cat.unpack ? cat.unpack(payload, fallback || { source: "usda-sr" }) : ((payload && payload.foods) || []).map((row) => ({
      id: row[0],
      name: row[1],
      kcal: row[2],
      protein: row[3],
      carbs: row[4],
      fat: row[5],
      portions: (row[6] || []).map((p) => ({ name: p[0], grams: p[1] })),
      kind: "basic",
      source: "usda",
    }));
    if (!fallback) {
      foods = incoming;
    } else {
      foods = cat && cat.mergeFoods ? cat.mergeFoods(foods, incoming) : foods.concat(incoming);
    }
    foodsReady = true;
    foodsError = "";
    return incoming.length;
  }

  function mergeCachedFoods() {
    const cat = window.PPCatalog;
    if (!cat || !cat.loadCache) return;
    const cached = cat.loadCache();
    if (cached.length) foods = cat.mergeFoods(foods, cached);
  }

  async function fetchJsonAsset(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url + " " + res.status);
    return res.json();
  }

  async function loadFoods() {
    try {
      const data = await fetchJsonAsset("./data/foods.json");
      unpackFoods(data, null);
      mergeCachedFoods();
      foodsReady = true;
      foodsError = "";
    } catch (err) {
      if (foods && foods.length) {
        foodsReady = true;
        foodsError = "";
      } else {
        foodsReady = false;
        foodsError = err.message || "Could not load the food database.";
        console.error(err);
        return;
      }
    }
    scheduleFoodExtras();
  }

  let extrasPromise = null;
  function scheduleFoodExtras() {
    const later = window.PPUtil && window.PPUtil.idle ? window.PPUtil.idle : (fn) => setTimeout(fn, 1);
    later(() => {
      loadFoodExtras();
    }, 1500);
  }
  function loadFoodExtras() {
    if (extrasPromise) return extrasPromise;
    const extras = [
      { url: "./data/restaurants.json", kind: "restaurant", source: "usda-fndds" },
      { url: "./data/grocery.json", kind: "grocery", source: "usda-branded" },
    ];
    extrasPromise = Promise.all(
      extras.map((item) =>
        fetchJsonAsset(item.url)
          .then((data) => unpackFoods(data, { kind: item.kind, source: item.source }))
          .catch((err) => {
            console.warn("Optional food pack failed", item.url, err);
            return 0;
          })
      )
    ).then(() => {
      mergeCachedFoods();
      if (tab === "foods" || tab === "meals" || sheet) render();
    });
    return extrasPromise;
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }
  function displayName(name) {
    return String(name || "")
      .replace(/\s*\(Includes foods for USDA'?s Food Distribution Program\)/gi, "")
      .trim();
  }
  function prettyDate(iso) {

    const d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  }
  function fmtKcal(n) {
    const v = C.round0(n);
    return isFinite(v) ? v.toLocaleString() : "—";
  }
  function fmtG(n) {
    const v = C.round1(n);
    if (!isFinite(v)) return "—";
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }

  function habitsFor(intensity) {
    const list = HABITS.map((h) => Object.assign({}, h));
    if (intensity === "aggressive" || intensity === "too_fast") {
      const protein = list.find((h) => h.id === "hit_protein");
      if (protein) {
        protein.target = 6;
        protein.detail = "At least 6 days this week — protein is doing more work on a faster plan.";
      }
      const prep = list.find((h) => h.id === "prep_meals");
      if (prep) {
        prep.target = 3;
        prep.label = "Prep three meals";
        prep.detail = "A little more batch cooking helps an aggressive week.";
      }
      list.push({
        id: "steps",
        label: "Hit 7,000 steps",
        detail: "Five days this week — movement supports a faster plan.",
        manual: true,
        target: 5,
      });
    }
    return list;
  }

  function filledNum(n) {
    if (n === "" || n == null || (typeof n === "string" && n.trim() === "")) return NaN;
    const v = Number(n);
    return isFinite(v) ? v : NaN;
  }

  function paceInput(obj) {
    return {
      sex: obj.sex,
      age: filledNum(obj.age),
      units: obj.units === "metric" ? "metric" : "us",
      weight: filledNum(obj.weight),
      height: filledNum(obj.height),
      goalWeight: filledNum(obj.goalWeight),
      activity: obj.activity || "moderate",
      goalWeeks: obj.goalWeeks || undefined,
      goalDate: obj.goalDate || undefined,
      paceMode: obj.paceMode,
      intensity: obj.intensity,
      weeklyLb: obj.paceMode === "weekly" ? obj.weeklyLb : obj.weeklyLb,
    };
  }

  function withPaceDefaults(obj) {
    const o = Object.assign({}, obj);
    const w = filledNum(o.weight);
    const g = filledNum(o.goalWeight);
    if (!isFinite(w) || !isFinite(g) || w <= 0 || g <= 0) return o;
    if (o.goalWeeks || o.paceMode === "weekly" || o.goalDate) return o;
    const tInit = C.computeTargets(
      Object.assign(paceInput(o), { paceMode: "", goalWeeks: null, goalDate: null, weeklyLb: o.weeklyLb || undefined })
    );
    if (tInit && tInit.goalWeeks) {
      o.goalWeeks = tInit.goalWeeks;
      o.goalDate = tInit.goalDate;
      o.paceMode = "timeframe";
    }
    return o;
  }

  function applyPaceTo(obj, kind, value) {
    const src = withPaceDefaults(obj);
    const t0 = C.computeTargets(paceInput(src));
    if (!t0 || !t0.valid) return obj;
    if (kind === "weeks") {
      obj.goalWeeks = Number(value);
      obj.paceMode = "timeframe";
      obj.goalDate = C.dateFromWeeks(C.localISODate(), obj.goalWeeks);
      obj.intensity = "";
      obj.weeklyLb = C.weeklyFromWeeks(t0.weightLb, t0.goalLb, obj.goalWeeks);
    } else if (kind === "date") {
      const iso = C.isISODate(value) ? value : "";
      if (!iso) return obj;
      const wks = C.weeksBetween(C.localISODate(), iso);
      if (wks <= 0 || wks > 520) return obj;
      obj.goalDate = iso;
      obj.paceMode = "timeframe";
      obj.goalWeeks = Math.max(1, Math.round(wks * 10) / 10);
      obj.intensity = "";
      obj.weeklyLb = C.weeklyFromWeeks(t0.weightLb, t0.goalLb, obj.goalWeeks);
    } else if (kind === "intensity") {
      obj.intensity = value;
      obj.paceMode = "intensity";
      obj.weeklyLb = C.weeklyFromIntensity(t0.weightLb, t0.goalLb, value);
      obj.goalWeeks = C.weeksFromWeekly(t0.weightLb, t0.goalLb, obj.weeklyLb);
      obj.goalDate = obj.goalWeeks ? C.dateFromWeeks(C.localISODate(), obj.goalWeeks) : "";
    } else if (kind === "recommended") {
      const t = C.computeTargets(paceInput(src));
      if (t.safeWeeks) {
        obj.goalWeeks = t.safeWeeks;
        obj.goalDate = t.safeDate;
        obj.paceMode = "timeframe";
        obj.weeklyLb = t.safeWeeklyLb;
        obj.intensity = "";
      }
    }
    return obj;
  }

  function fmtWeekly(t, weeklyLb) {
    const w = weeklyLb != null ? weeklyLb : t.weeklyLb;
    const sign = w > 0 ? "+" : "";
    if (t.units === "metric") return sign + C.round1(C.lbToKg(w)) + " kg / week";
    return sign + C.round1(w) + " lb / week";
  }

  function intensityBadge(t) {
    if (!t) return "";
    return '<span class="intensity-badge ' + t.intensity + '">' + esc(t.intensityLabel) + "</span>";
  }

  function pacePreviewCard(t, useOnb) {
    if (!t || !t.valid) return "";
    const recAttr = useOnb ? 'data-onb="recommended"' : 'data-act="pace-recommended"';
    let html = '<div class="card pace-card">';
    html += '<div class="row"><div>' + intensityBadge(t);
    html += '<p class="soft" style="margin:8px 0 0">' + esc(t.intensityHint) + "</p></div></div>";
    if (t.direction !== "maintain") {
      html +=
        '<p class="hint">About <strong>' +
        fmtWeekly(t) +
        "</strong> (" +
        t.pctPerWeek +
        "% of body weight) · " +
        (t.calorieDelta >= 0 ? "+" : "") +
        fmtKcal(t.calorieDelta) +
        " kcal per day.</p>";
      if (t.goalDate) {
        html +=
          '<p class="soft tiny">Target date ' +
          prettyDate(t.goalDate) +
          (t.goalWeeks ? " · " + t.goalWeeks + " weeks" : "") +
          ".</p>";
      }
    } else {
      html += '<p class="hint">Current and goal weight match, so this is a maintain plan.</p>';
    }
    if (t.intensity === "too_fast" && t.safeDate) {
      html +=
        '<div class="note">The earliest recommended date is <strong>' +
        prettyDate(t.safeDate) +
        "</strong> (~" +
        t.safeWeeks +
        ' weeks). <button class="btn-text" type="button" ' +
        recAttr +
        ">Use recommended pace</button></div>";
    }
    if (t.floored) {
      html +=
        '<div class="note">Calories were raised to a sensible floor (' +
        t.floor +
        " kcal), so the weekly pace may be a little slower than the date implies.</div>";
    }
    html += "</div>";
    return html;
  }

  function renderPaceEditor(prefix, obj, useOnb) {
    const attr = useOnb ? "data-onb" : "data-act";
    const src = withPaceDefaults(obj);
    const can = isFinite(filledNum(src.weight)) && isFinite(filledNum(src.goalWeight)) && isFinite(filledNum(src.age)) && filledNum(src.weight) > 0 && filledNum(src.goalWeight) > 0;
    const t = can ? C.computeTargets(paceInput(src)) : null;
    const weeksVal = src.goalWeeks || (t && t.goalWeeks) || "";
    const dateVal = src.goalDate || (t && t.goalDate) || "";
    let html = '<div class="pace-editor">';
    html += '<div class="field-label" style="margin-top:14px">Goal time frame</div>';
    html += '<p class="tiny muted" style="margin:4px 0 8px">Pick a target date or a number of weeks — we’ll suggest how intense the plan would be.</p>';
    html += '<div class="chips week-chips">';
    (C.WEEK_CHIPS || [8, 12, 16, 24, 36, 52]).forEach((w) => {
      const on = Math.round(Number(weeksVal)) === w ? " on" : "";
      html +=
        '<button type="button" class="chip' +
        on +
        '" ' +
        attr +
        '="pace-weeks" data-weeks="' +
        w +
        '">' +
        w +
        " weeks</button>";
    });
    html += "</div>";
    html +=
      '<label class="field">Target date<input id="' +
      prefix +
      '-goal-date" type="date" value="' +
      esc(dateVal) +
      '" min="' +
      C.localISODate() +
      '"></label>';
    html += '<div class="field-label">Or pick a pace</div>';
    html += '<div class="chips intensity-chips">';
    ["gentle", "moderate", "aggressive"].forEach((id) => {
      const meta = C.INTENSITY_META[id];
      const on = src.paceMode === "intensity" && src.intensity === id ? " on" : "";
      html +=
        '<button type="button" class="chip' +
        on +
        '" ' +
        attr +
        '="pace-intensity" data-id="' +
        id +
        '">' +
        meta.label +
        "</button>";
    });
    html += "</div>";
    if (t && t.valid) html += pacePreviewCard(t, useOnb);
    html += "</div>";
    return html;
  }

  function convertDraftUnits(d, next) {
    if (!d || d.units === next) {
      if (d) d.units = next;
      return d;
    }
    const w = Number(d.weight);
    const h = Number(d.height);
    const g = Number(d.goalWeight);
    if (next === "metric") {
      if (isFinite(w) && w !== 0) d.weight = C.round1(C.lbToKg(w));
      if (isFinite(h) && h !== 0) d.height = C.round1(C.inToCm(h));
      if (isFinite(g) && g !== 0) d.goalWeight = C.round1(C.lbToKg(g));
    } else {
      if (isFinite(w) && w !== 0) d.weight = C.round1(C.kgToLb(w));
      if (isFinite(h) && h !== 0) d.height = C.round1(C.cmToIn(h));
      if (isFinite(g) && g !== 0) d.goalWeight = C.round1(C.kgToLb(g));
    }
    d.units = next;
    return d;
  }

  function toast(msg, undo) {
    toastMsg = msg;
    toastUndo = undo || null;
    render();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastMsg = "";
      toastUndo = null;
      render();
    }, undo ? 6000 : 2400);
  }

  /* ---------- Plan ---------- */
  function buildPlan(fromISO, fromWeightLb) {
    const t = targets();
    if (!t) return null;
    const weekly = t.floored ? t.impliedWeeklyLb : t.weeklyLb;
    const goal = t.goalLb;
    let w = fromWeightLb != null ? fromWeightLb : t.weightLb;
    let iso = fromISO || C.localISODate();
    const weeks = [];
    for (let i = 0; i < 104; i++) {
      let targetW;
      if (!weekly) {
        targetW = goal;
      } else {
        const next = C.round1(w + weekly);
        if (weekly < 0) targetW = Math.max(goal, next);
        else targetW = Math.min(goal, next);
      }
      weeks.push({
        start: iso,
        startWeight: C.round1(w),
        targetWeight: C.round1(targetW),
        checks: {},
      });
      if (!weekly || (weekly < 0 && targetW <= goal) || (weekly > 0 && targetW >= goal)) break;
      w = targetW;
      iso = C.addDaysISO(iso, 7);
    }
    return {
      generatedAt: new Date().toISOString(),
      startDate: weeks[0] && weeks[0].start,
      weeklyLb: weekly,
      weeks,
    };
  }
  function currentWeekIndex() {
    if (!state.plan || !state.plan.weeks || !state.plan.weeks.length) return -1;
    const today = C.localISODate();
    let idx = 0;
    for (let i = 0; i < state.plan.weeks.length; i++) {
      if (state.plan.weeks[i].start <= today) idx = i;
    }
    return idx;
  }
  function weekRange(week) {
    return { start: week.start, end: C.addDaysISO(week.start, 6) };
  }
  function habitProgress(week) {
    const { start, end } = weekRange(week);
    const t = targets();
    let fullDays = 0,
      proteinDays = 0;
    let d = start;
    while (d <= end) {
      const log = state.logs[d];
      if (log) {
        const mealsFilled = ["breakfast", "lunch", "dinner"].filter((m) => (log[m] || []).length).length;
        if (mealsFilled >= 3) fullDays++;
        const tot = C.sumMacros(MEALS.flatMap((m) => log[m.id] || []));
        if (t && tot.protein >= t.proteinG * 0.95) proteinDays++;
      }
      d = C.addDaysISO(d, 1);
    }
    const weighIns = (state.weights || []).filter((w) => w.date >= start && w.date <= end).length;
    return { fullDays, proteinDays, weighIns };
  }
  function planDrift() {
    if (!state.plan || !state.weights.length) return null;
    const idx = currentWeekIndex();
    if (idx < 0) return null;
    const week = state.plan.weeks[idx];
    const latest = lastItem(state.weights.slice().sort((a, b) => a.date.localeCompare(b.date)));
    if (!latest) return null;
    const latestLb = toLb(latest.weight);
    const expected = week.startWeight;
    const diff = C.round1(latestLb - expected);
    // For loss, positive diff means behind (heavier than expected)
    const weekly = state.plan.weeklyLb || 0;
    if (Math.abs(diff) < 1.5) return { kind: "on", diff, latestLb, expected };
    if (!weekly) return { kind: "on", diff, latestLb, expected };
    if ((weekly < 0 && diff > 0) || (weekly > 0 && diff < 0)) return { kind: "behind", diff, latestLb, expected };
    return { kind: "ahead", diff, latestLb, expected };
  }

  /* ---------- Rings ---------- */
  function ringSVG(pct, color, size, stroke) {
    size = size || 160;
    stroke = stroke || 12;
    const r = size / 2 - stroke;
    const c = 2 * Math.PI * r;
    const p = Math.max(0, Math.min(1.05, pct));
    const over = p > 1;
    const dash = (Math.min(p, 1) * c).toFixed(2) + " " + c.toFixed(2);
    const gid = "rg" + String(size) + String(stroke) + String(color).replace(/[^a-z0-9]/gi, "");
    const strokePaint = over ? "var(--gold)" : "url(#" + gid + ")";
    return (
      '<svg viewBox="0 0 ' +
      size +
      " " +
      size +
      '" aria-hidden="true">' +
      '<defs><linearGradient id="' +
      gid +
      '" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="' +
      color +
      '"/><stop offset="100%" stop-color="var(--accent-2)"/></linearGradient></defs>' +
      '<circle cx="' +
      size / 2 +
      '" cy="' +
      size / 2 +
      '" r="' +
      r +
      '" fill="none" stroke="currentColor" opacity="0.12" stroke-width="' +
      stroke +
      '"/>' +
      '<circle cx="' +
      size / 2 +
      '" cy="' +
      size / 2 +
      '" r="' +
      r +
      '" fill="none" stroke="' +
      strokePaint +
      '" stroke-width="' +
      stroke +
      '" stroke-linecap="round" stroke-dasharray="' +
      dash +
      '" transform="rotate(-90 ' +
      size / 2 +
      " " +
      size / 2 +
      ')"/>' +
      "</svg>"
    );
  }

  /* ---------- Render ---------- */
  function burstConfetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    confettiOn = true;
    setTimeout(() => {
      confettiOn = false;
      const el = document.querySelector(".confetti");
      if (el) el.remove();
    }, 2000);
  }

  function syncAchievements() {
    if (!state.profile || !window.PPAchievements) return;
    const res = window.PPAchievements.sync(state, { today: C.localISODate(), targets: targets() });
    const prev = JSON.stringify(state.achievements || {});
    state.achievements = res.achievements;
    if (res.justUnlocked && res.justUnlocked.length) {
      pendingUnlocks = pendingUnlocks.concat(res.justUnlocked);
    }
    if (JSON.stringify(state.achievements) !== prev) {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
      } catch (err) {}
    }
  }

  function render() {
    applyTheme();
    document.documentElement.classList.toggle("gym-resting", !!(state.gym && state.gym.rest));
    const root = document.getElementById("app");
    if (window.PPBilling && window.PPBilling.shouldGate()) {
      root.innerHTML = renderPaywall() + (sheet ? renderSheet() : "");
      bindMain();
      return;
    }
    if (!state.profile) {
      root.innerHTML = renderOnboarding();
      bindOnboarding();
      return;
    }
    syncAchievements();
    if (pendingUnlocks.length && !toastMsg) {
      const u = pendingUnlocks.slice();
      pendingUnlocks = [];
      toastMsg =
        u.length === 1 ? "Award unlocked: " + u[0].name : u.length + " awards unlocked";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toastMsg = "";
        render();
      }, 3200);
      burstConfetti();
    }
    const showFab = tab === "today" || tab === "journal" || tab === "prep" || tab === "foods";
    const confettiHtml = confettiOn
      ? '<div class="confetti" aria-hidden="true">' +
        Array.from({ length: 24 })
          .map((_, i) => '<span class="c c' + (i % 6) + '" style="--i:' + i + '"></span>')
          .join("") +
        "</div>"
      : "";
    root.innerHTML =
      '<div class="shell" data-tab="' +
      tab +
      '">' +
      renderTab() +
      "</div>" +
      renderTabbar() +
      (showFab
        ? '<button class="fab" data-act="fab" aria-label="Quick log a food">' + ICONS.plus + "</button>"
        : "") +
      (sheet ? renderSheet() : "") +
      (toastMsg
        ? '<div class="toast' + (toastUndo ? " has-undo" : "") + '" role="status"><span>' + esc(toastMsg) + "</span>" +
          (toastUndo ? '<button type="button" class="toast-undo" data-act="toast-undo">Undo</button>' : "") +
          "</div>"
        : "") +
      ((ensureGymUI() && state.gym && state.gym.rest) ? ensureGymUI().restBanner() : "") +
      confettiHtml;
    bindMain();
  }

  function primaryTab(id) {
    if (TRAIN_TABS[id]) return "train";
    if (PROGRESS_TABS[id]) return "progress";
    if (id === "today" || id === "journal") return id;
    return "more";
  }
  function resolveTab(id) {
    if (id === "train") return "gym";
    if (id === "progress") return "weight";
    return id;
  }
  function sectionSwitch(kind) {
    if (kind === "train") {
      return (
        '<div class="segmented section-switch" role="tablist" aria-label="Training">' +
        '<button type="button" class="' +
        (tab === "gym" ? "on" : "") +
        '" data-act="goto-gym">Gym</button>' +
        '<button type="button" class="' +
        (tab === "coach" ? "on" : "") +
        '" data-act="goto-coach">Coach</button></div>'
      );
    }
    return (
      '<div class="segmented section-switch" role="tablist" aria-label="Progress">' +
      '<button type="button" class="' +
      (tab === "weight" ? "on" : "") +
      '" data-act="goto-weight">Weight</button>' +
      '<button type="button" class="' +
      (tab === "plan" ? "on" : "") +
      '" data-act="goto-plan">Plan</button></div>'
    );
  }
  function renderMore() {
    const items = [
      ["prep", "Meal prep", "Batch recipes, containers, and shopping", "prep"],
      ["foods", "Foods", "Search, scan, and add foods", "foods"],
      ["habits", "Water & sleep", "Daily habits and reminders", "drop"],
      ["health", "Health sync", "Phone health data when it is available", "heart"],
      ["meals", "Meal plan", "A few days of meals that fit your targets", "prep"],
      ["photos", "Progress photos", "Private photos stored on this device", "camera"],
      ["partners", "Training partners", "Share streaks with someone you trust", "coach"],
      ["awards", "Awards", "Streaks and badges", "trophy"],
      ["profile", "You", "Targets, look, account, and backups", "profile"],
    ];
    let html = topbar("More", "Prep, foods, habits, and settings.");
    html += '<div class="more-grid">';
    items.forEach((item) => {
      html +=
        '<button type="button" class="more-tile" data-act="goto-more" data-tab="' +
        item[0] +
        '"><span class="more-tile-icon">' +
        (ICONS[item[3]] || ICONS.more) +
        "</span><span><strong>" +
        item[1] +
        '</strong><span class="tiny muted">' +
        item[2] +
        "</span></span></button>";
    });
    html += "</div>";
    return html;
  }

  function renderTabbar() {
    const on = primaryTab(tab);
    return (
      '<nav class="tabbar" role="tablist" aria-label="Main">' +
      TABS.map((t) => {
        return (
          '<button role="tab" aria-selected="' +
          (on === t.id) +
          '" class="' +
          (on === t.id ? "on" : "") +
          '" data-tab="' +
          t.id +
          '">' +
          ICONS[t.icon] +
          "<span>" +
          t.label +
          "</span></button>"
        );
      }).join("") +
      "</nav>"
    );
  }

  function renderTab() {
    if (tab === "today") return renderToday();
    if (tab === "journal") return renderJournal();
    if (tab === "prep") return renderPrep();
    if (tab === "foods") return renderFoods();
    if (tab === "gym") {
      ensureGym();
      const ui = ensureGymUI();
      return (gymView === "home" ? sectionSwitch("train") : "") + (ui ? ui.render() : topbar("Gym", "Gym tools are unavailable."));
    }
    if (tab === "coach") {
      ensureGym();
      const ui = ensureGymUI();
      return (coachView === "home" ? sectionSwitch("train") : "") + (ui && ui.renderCoach ? ui.renderCoach() : topbar("Coach", "Coach is loading."));
    }
    if (tab === "weight") return sectionSwitch("progress") + renderWeight();
    if (tab === "plan") return sectionSwitch("progress") + renderPlan();
    if (tab === "more") return renderMore();
    const well = ensureWellness();
    if (well && tab === "health") return well.renderHealth();
    if (well && tab === "meals") return well.renderMeals();
    if (well && tab === "photos") return well.renderPhotos();
    if (well && tab === "partners") return well.renderPartners();
    if (well && tab === "habits") return well.renderHabits();
    if (tab === "awards") return renderAwards();
    if (tab === "suggest") return renderSuggest();
    if (tab === "surprise") return renderSurprise();
    if (tab === "favorites") return renderFavorites();
    if (tab === "scaler") return renderScaler();
    return renderProfile();
  }

  function mealLabel(id) {
    const m = MEALS.find((x) => x.id === id);
    return m ? m.label : id || "Meal";
  }
  function nowTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  function prettyTime(t) {
    if (!t) return "";
    const parts = String(t).split(":");
    const h = Number(parts[0]);
    const m = Number(parts[1] || 0);
    if (!isFinite(h)) return t;
    const ap = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return hr + ":" + String(m).padStart(2, "0") + " " + ap;
  }
  function chipLabel(list, id) {
    const x = list.find((i) => i.id === id);
    return x ? x.label : "";
  }
  function goProfile() {
    if (tab !== "profile") lastTab = tab;
    tab = "profile";
    dismissSheet();
    render();
  }
  function topbar(title, sub, extra) {
    const gymSub = tab === "gym" && gymView && gymView !== "home";
    const coachSub = tab === "coach" && coachView && coachView !== "home";
    const wellSub = tab === "health" || tab === "meals" || tab === "photos" || tab === "partners" || tab === "habits";
    const back = tab === "profile" || tab === "awards" || tab === "suggest" || tab === "surprise" || tab === "favorites" || tab === "scaler" || tab === "prep" || tab === "foods" || gymSub || coachSub || wellSub;
    const awardsBtn =
      tab === "awards" || tab === "profile" || tab === "suggest" || tab === "surprise" || tab === "favorites" || tab === "scaler" || wellSub
        ? ""
        : '<button class="icon-btn" data-act="goto-awards" aria-label="Awards and streaks">' + ICONS.trophy + "</button>";
    return (
      '<div class="topbar"><div><h1>' +
      title +
      "</h1>" +
      (sub ? '<div class="sub">' + sub + "</div>" : "") +
      '</div><div class="topbar-actions">' +
      awardsBtn +
      (back
        ? '<button class="icon-btn" data-act="back-tab" aria-label="Back">' + ICONS.back + "</button>"
        : '<button class="icon-btn" data-act="goto-profile" aria-label="Profile and settings">' +
          ICONS.profile +
          "</button>") +
      "</div></div>" +
      (extra ? '<div class="topbar-extra">' + extra + "</div>" : "")
    );
  }
  function gymBack() {
    if (gymView === "live") {
      gymView = "home";
      return;
    }
    if (gymView === "workout" || gymView === "summary") {
      gymView = "history";
      return;
    }
    if (gymView === "mat") {
      gymView = "bjj";
      return;
    }
    gymView = "home";
    gymPickMode = null;
  }
  function coachBack() {
    coachView = "home";
  }
  function tabFromHash() {
    const raw = String((typeof location !== "undefined" && location.hash) || "").replace(/^#/, "");
    const id = raw.split(/[/?]/)[0];
    return HASH_TABS[id] ? id : "";
  }
  function writeTabHash(id) {
    if (!HASH_TABS[id] || typeof history === "undefined" || !history.replaceState) return;
    const next = "#" + id;
    if (location.hash === next) return;
    try {
      history.replaceState(history.state, "", next);
    } catch (err) {}
  }
  function applyHashTab() {
    const hashed = tabFromHash();
    if (!hashed || !state.profile) return;
    tab = resolveTab(hashed);
    lastTab = hashed;
    if (hashed === "journal") journalCursor = dayISO;
    if (hashed === "gym") gymView = state.gym && state.gym.activeWorkout ? "live" : gymView === "live" && !(state.gym && state.gym.activeWorkout) ? "home" : gymView;
    if (hashed === "coach" && coachView !== "setup" && coachView !== "review" && coachView !== "checkin") coachView = coachView || "home";
  }

  function quickEntryBar() {
    return (
      '<div class="quick-entry">' +
      '<button type="button" class="btn btn-outline" data-act="open-voice">' +
      ICONS.mic +
      "<span>Voice</span></button>" +
      '<button type="button" class="btn btn-outline" data-act="open-photo">' +
      ICONS.camera +
      "<span>Photo</span></button></div>"
    );
  }

  function datedTitle() {
    const today = C.localISODate();
    if (dayISO === today) return "Today";
    if (dayISO === C.addDaysISO(today, -1)) return "Yesterday";
    if (dayISO === C.addDaysISO(today, 1)) return "Tomorrow";
    return prettyDate(dayISO);
  }

  /* ---------- Meal ideas ---------- */
  function activeSuggestMeal() {
    if (suggestMeal && MEALS.some((m) => m.id === suggestMeal)) return suggestMeal;
    if (dayISO === C.localISODate()) {
      const h = new Date().getHours();
      if (h < 11) return "breakfast";
      if (h < 15) return "lunch";
      if (h < 21) return "dinner";
      return "snack";
    }
    const d = getDay(dayISO);
    const empty = MEALS.find((m) => !(d[m.id] || []).length);
    return empty ? empty.id : "dinner";
  }
  function suggestionPool() {
    const S = window.PPSuggest;
    const yours = S ? (state.recipes || []).map((r) => S.fromPrep(r)).filter(Boolean) : [];
    return (builtinRecipes || []).concat(yours);
  }
  function rankFor(meal, recipes, proteinOnly) {
    const S = window.PPSuggest;
    const slot = meal || activeSuggestMeal();
    const empty = {
      items: [],
      remaining: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      budget: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      reason: "none",
      meal: slot,
    };
    if (!S || !state.profile) return empty;
    const t = targets();
    if (!t) return empty;
    return S.rank({
      meal: slot,
      targets: { calorieTarget: t.calorieTarget, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG },
      logged: dayTotals(dayISO),
      recipes: recipes || [],
      avoidNames: dayEntries(dayISO).map((e) => e.name),
      highProteinOnly: !!proteinOnly,
      limit: 6,
    });
  }
  function currentRank(meal) {
    const slot = meal || activeSuggestMeal();
    const recipes = suggestSource === "ai" ? aiRecipes : suggestionPool();
    return rankFor(slot, recipes, suggestProtein);
  }
  function findSuggestion(id, meal) {
    const slot = meal || activeSuggestMeal();
    const tries = [
      rankFor(slot, suggestionPool(), suggestProtein),
      rankFor(slot, suggestionPool(), false),
      rankFor(slot, aiRecipes, suggestProtein),
      rankFor(slot, aiRecipes, false),
    ];
    for (let i = 0; i < tries.length; i++) {
      const hit = tries[i].items.find((item) => item.id === id);
      if (hit) return hit;
    }
    return null;
  }
  function logSuggestion(item, meal) {
    const fields = window.PPSuggest.journalFields(item);
    const entry = Object.assign({ id: uid("e"), time: nowTime() }, fields);
    addEntry(dayISO, meal, entry);
    return entry;
  }
  function openSuggest() {
    if (tab !== "suggest") lastTab = tab;
    tab = "suggest";
    dismissSheet();
    render();
  }
  function suggestBadges(item) {
    const r = item.recipe || {};
    const badges = [];
    if (r.source === "yours") badges.push('<span class="pill">Your prep</span>');
    else if (r.source === "ai") badges.push('<span class="pill">AI</span>');
    if (item.highProtein) badges.push('<span class="pill">High protein</span>');
    return badges.join(" ");
  }
  function suggestItemHtml(item, meal) {
    const r = item.recipe;
    const mins = r.minutes ? '<span class="tiny muted">' + r.minutes + " min</span>" : "";
    return (
      '<article class="card suggest-item">' +
      '<div class="suggest-head"><div class="suggest-badges">' +
      suggestBadges(item) +
      "</div>" +
      mins +
      "</div>" +
      "<h3>" +
      esc(r.name) +
      "</h3>" +
      (r.summary ? '<p class="summary">' + esc(r.summary) + "</p>" : "") +
      '<p class="meta">' +
      esc(item.portion) +
      " · " +
      esc(item.fit) +
      "</p>" +
      '<div class="macro-pills"><span>' +
      fmtKcal(item.macros.kcal) +
      " kcal</span><span>" +
      fmtG(item.macros.protein) +
      "g P</span><span>" +
      fmtG(item.macros.carbs) +
      "g C</span><span>" +
      fmtG(item.macros.fat) +
      "g F</span></div>" +
      '<div class="btn-row">' +
      '<button type="button" class="btn btn-primary" data-act="log-suggest" data-id="' +
      esc(item.id) +
      '" data-meal="' +
      esc(meal) +
      '">Log it</button>' +
      '<button type="button" class="btn btn-ghost" data-act="suggest-detail" data-id="' +
      esc(item.id) +
      '">Recipe</button>' +
      "</div></article>"
    );
  }
  function renderTodaySuggest() {
    const meal = activeSuggestMeal();
    const ranked = recipesReady && window.PPSuggest ? rankFor(meal, suggestionPool(), false) : null;
    const t = targets();
    const tot = dayTotals(dayISO);
    let html = '<div class="card suggest-card"><div class="meal-head"><h2>Fits what&rsquo;s left</h2></div>';
    if (t) {
      const leftK = Math.max(0, t.calorieTarget - tot.kcal);
      const leftP = Math.max(0, t.proteinG - tot.protein);
      html +=
        '<p class="soft" style="margin-top:0">' +
        fmtKcal(leftK) +
        " kcal and " +
        fmtG(leftP) +
        "g protein still open" +
        (dayISO === C.localISODate() ? " today" : " that day") +
        ".</p>";
    }
    if (ranked && ranked.items.length) {
      const item = ranked.items[0];
      html += '<p style="margin:0 0 4px"><strong>' + esc(item.recipe.name) + "</strong></p>";
      html +=
        '<p class="tiny muted" style="margin:0 0 10px">' +
        esc(item.portion) +
        " · " +
        mealLabel(meal).toLowerCase() +
        " · " +
        fmtKcal(item.macros.kcal) +
        " kcal · " +
        fmtG(item.macros.protein) +
        "P " +
        fmtG(item.macros.carbs) +
        "C " +
        fmtG(item.macros.fat) +
        "F</p>";
      html += '<div class="btn-row">';
      html +=
        '<button type="button" class="btn btn-primary" data-act="log-suggest" data-id="' +
        esc(item.id) +
        '" data-meal="' +
        meal +
        '">Log it</button>';
      html += '<button type="button" class="btn btn-ghost" data-act="open-suggest">More ideas</button></div>';
    } else {
      const label = ranked && ranked.reason === "at-target" ? "See meal ideas" : "Suggest meals";
      html += '<button type="button" class="btn btn-primary btn-block" data-act="open-suggest">' + label + "</button>";
    }
    html += '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" data-act="open-surprise">Surprise me</button>';
    html += '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" data-act="open-favorites">Favorites &amp; repeats</button>';
    html += "</div>";
    return html;
  }
  function renderAiPanel(hasKey, meal, ranked) {
    let html = '<div class="card"><h2>New ideas from Gemini</h2>';
    html +=
      '<p class="hint" style="margin-top:0">Gemini writes three recipes. The app checks the ingredient macros, then scales a portion the same way as the built-in list.</p>';
    if (!hasKey) {
      html +=
        '<p class="note">Add your own Google AI Studio key in You. It stays in this browser only. Built-in recipes keep working offline.</p>';
      html += '<button type="button" class="btn btn-primary btn-block" data-act="goto-ai-settings">Add a key</button></div>';
      return html;
    }
    const stale = aiRecipes.length && aiForMeal && aiForMeal !== meal;
    const blocked = ranked.reason === "at-target";
    html +=
      '<button type="button" class="btn btn-primary btn-block" data-act="generate-ideas"' +
      (aiBusy || blocked ? " disabled" : "") +
      ">" +
      (aiBusy ? "Writing recipes…" : aiRecipes.length ? "Generate again" : "Generate ideas") +
      "</button>";
    if (blocked) html += '<p class="hint">You are at the calorie target for this day, so a new recipe would not fit.</p>';
    if (aiModelUsed && !aiBusy) html += '<p class="tiny muted">Last reply used ' + esc(aiModelUsed) + ".</p>";
    if (aiError) html += '<p class="note">' + esc(aiError) + "</p>";
    if (stale) {
      html +=
        '<p class="hint">These were written for ' +
        mealLabel(aiForMeal).toLowerCase() +
        ". Portions below are rescaled for " +
        mealLabel(meal).toLowerCase() +
        ".</p>";
    }
    html += "</div>";
    if (aiBusy) return html;
    if (ranked.reason === "at-target") {
      html += '<div class="card"><p class="soft" style="margin:0">You are at today&rsquo;s calories, so a new recipe would not fit.</p></div>';
      return html;
    }
    if (aiRecipes.length && !ranked.items.length) {
      html += '<div class="card"><p class="soft" style="margin:0">Those ideas do not fit what is left without going over. Try another meal, or generate again.</p></div>';
      return html;
    }
    ranked.items.forEach((item) => {
      html += suggestItemHtml(item, meal);
    });
    return html;
  }
  function renderSuggest() {
    const meal = activeSuggestMeal();
    const ranked = currentRank(meal);
    const hasKey = !!geminiAccess().key;
    let html = topbar("Meal ideas", "Portions that fit what is left");
    html += '<div class="card">';
    html += '<div class="row" style="margin-bottom:8px"><strong>' + esc(datedTitle()) + "</strong>" + dateNavBtns() + "</div>";
    html +=
      '<p class="remain-line">' +
      fmtKcal(ranked.remaining.kcal) +
      " kcal · " +
      fmtG(ranked.remaining.protein) +
      "g protein · " +
      fmtG(ranked.remaining.carbs) +
      "g carbs · " +
      fmtG(ranked.remaining.fat) +
      "g fat left</p>";
    html +=
      '<p class="hint" style="margin-top:4px">Aiming for about ' +
      fmtKcal(ranked.budget.kcal) +
      " kcal at " +
      mealLabel(meal).toLowerCase() +
      ", inside what is still open.</p>";
    html += '<div class="chips suggest-chips">';
    MEALS.forEach((m) => {
      html +=
        '<button type="button" class="chip' +
        (meal === m.id ? " on" : "") +
        '" data-act="suggest-meal" data-meal="' +
        m.id +
        '" aria-pressed="' +
        (meal === m.id) +
        '">' +
        m.label +
        "</button>";
    });
    html +=
      '<button type="button" class="chip' +
      (suggestProtein ? " on" : "") +
      '" data-act="suggest-protein" aria-pressed="' +
      suggestProtein +
      '">High protein</button>';
    html += '</div><div class="segmented">';
    html +=
      '<button type="button" class="' +
      (suggestSource !== "ai" ? "on" : "") +
      '" data-act="suggest-source" data-source="builtin">Recipes</button>';
    html +=
      '<button type="button" class="' +
      (suggestSource === "ai" ? "on" : "") +
      (hasKey ? "" : " needs-key") +
      '" data-act="suggest-source" data-source="ai">AI ideas</button>';
    html += "</div>";
    if (!hasKey) {
      html += '<p class="hint">AI ideas need a Google AI Studio key saved in You. Built-in recipes work offline.</p>';
    }
    html += '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" data-act="open-surprise">Surprise me</button>';
    html += "</div>";
    if (suggestSource === "ai") {
      html += renderAiPanel(hasKey, meal, ranked);
      return html;
    }
    if (!recipesReady) {
      html += '<div class="card"><p class="soft">Loading the recipe collection…</p></div>';
      return html;
    }
    if (recipesReady && !builtinRecipes.length && !(state.recipes || []).length) {
      html += '<div class="card"><p class="note">The recipe collection did not load. Open the app online once so it can be saved for offline use.</p></div>';
      return html;
    }
    if (ranked.reason === "at-target") {
      html += '<div class="card"><h2>You are at your calories</h2><p class="soft">Logging another meal would go past the target for this day.</p></div>';
      return html;
    }
    if (!ranked.items.length) {
      html +=
        '<div class="card"><h2>Nothing fits cleanly</h2><p class="soft">' +
        (ranked.reason === "none-protein"
          ? "No high-protein recipe fits this meal without going over. Turn off High protein to see more."
          : "Nothing in the collection fits this meal without going over the macros you have left.") +
        "</p></div>";
      return html;
    }
    ranked.items.forEach((item) => {
      html += suggestItemHtml(item, meal);
    });
    html +=
      '<p class="tiny muted" style="margin:12px 4px 0">Built-in macros come from USDA FoodData Central. Portions are scaled to this meal and what you still have left. Estimates, not medical advice.</p>';
    return html;
  }
  function sheetSuggestDetail() {
    const meal = activeSuggestMeal();
    const item = findSuggestion(sheet.id, meal);
    if (!item) return "<h2>That idea changed</h2><p class=\"soft\">Go back and pick another. The list updates as you log food.</p>";
    const r = item.recipe;
    const lines = window.PPSuggest.scaleIngredients(r, item.scale);
    let html = "<h2>" + esc(r.name) + "</h2>";
    html += '<p class="soft" style="margin-top:0">' + esc(item.portion) + " · " + esc(item.fit) + "</p>";
    html +=
      '<div class="macro-pills"><span>' +
      fmtKcal(item.macros.kcal) +
      " kcal</span><span>" +
      fmtG(item.macros.protein) +
      "g protein</span><span>" +
      fmtG(item.macros.carbs) +
      "g carbs</span><span>" +
      fmtG(item.macros.fat) +
      "g fat</span></div>";
    if (r.source === "ai") {
      html += '<p class="tiny muted">Estimated by Gemini from the ingredient list, then scaled to fit. Glance at the portion before you log it.</p>';
    } else if (r.source === "yours") {
      html += '<p class="tiny muted">Scaled from a prep you saved. Macros follow the ingredients on that recipe.</p>';
    } else {
      html += '<p class="tiny muted">Macros from USDA FoodData Central for these amounts, scaled to this portion.</p>';
    }
    html += '<h3 class="tiny muted" style="margin:14px 0 4px">Ingredients</h3>';
    lines.forEach((line) => {
      const house = line.amount ? " · " + line.amount + (item.scale === 1 ? "" : " × " + item.scale) : "";
      html += '<div class="ing"><div class="name">' + esc(line.name) + '</div><div class="amt">' + esc(line.grams + " g" + house) + "</div></div>";
    });
    if (r.steps && r.steps.length) {
      html += '<h3 class="tiny muted" style="margin:14px 0 4px">Steps</h3><ol class="steps">';
      r.steps.forEach((step) => {
        html += "<li>" + esc(step) + "</li>";
      });
      html += "</ol>";
    } else if (r.source === "yours") {
      html += '<p class="hint">This prep does not have cooking steps saved.</p>';
    }
    html +=
      '<button type="button" class="btn btn-primary btn-block" style="margin-top:14px" data-act="log-suggest" data-id="' +
      esc(item.id) +
      '" data-meal="' +
      esc(meal) +
      '">Log this portion</button>';
    return html;
  }
  function aiSettingsCard() {
    const S = window.PPSuggest;
    const saved = S && S.loadKey();
    const access = geminiAccess();
    const draft = aiKeyDraft;
    aiKeyDraft = "";
    let html = '<div class="card" id="ai-settings"><h2>Meal ideas</h2>';
    html +=
      '<p class="hint" style="margin-top:0">Built-in recipes work offline. To generate new ones, paste a <a href="' +
      (S ? esc(S.PROVIDER.keyUrl) : "https://aistudio.google.com/apikey") +
      '" target="_blank" rel="noopener">Google AI Studio</a> API key. The app calls Google Gemini (<code>' +
      (S ? esc(S.PROVIDER.model) : "gemini-3.5-flash-lite") +
      "</code>) from this phone. The key stays in this browser only. It is not part of your backup or cloud account, and nothing is sent until you tap Generate.</p>";
    if (saved) html += '<div class="note sage">A key is saved on this phone.</div>';
    html +=
      '<label class="field">Google AI Studio API key<input id="ai-key" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="AIza…" value="' +
      esc(draft) +
      '"></label>';
    html +=
      '<div class="btn-row" style="margin-top:10px"><button type="button" class="btn btn-ghost" data-act="ai-key-toggle">Show</button><button type="button" class="btn btn-primary" data-act="save-ai-key">Save on this phone</button></div>';
    if (saved) html += '<button type="button" class="btn btn-danger btn-block" data-act="clear-ai-key" style="margin-top:8px">Remove key</button>';
    html += "</div>";
    return html;
  }
  function generateIdeas() {
    const S = window.PPSuggest;
    if (!S) return;
    const key = geminiAccess().key;
    suggestSource = "ai";
    if (!key) {
      render();
      return;
    }
    const meal = activeSuggestMeal();
    const preview = rankFor(meal, [], false);
    const req = ++aiRequest;
    aiBusy = true;
    aiError = "";
    render();
    S.generate(key, { meal: meal, remaining: preview.remaining, budget: preview.budget })
      .then((result) => {
        if (req !== aiRequest) return;
        aiRecipes = (result && result.recipes) || [];
        aiForMeal = meal;
        aiModelUsed = (result && result.model) || "";
        aiBusy = false;
        render();
      })
      .catch((err) => {
        if (req !== aiRequest) return;
        aiBusy = false;
        aiError = (err && err.message) || "Could not generate recipes.";
        render();
      });
  }
  async function loadRecipes() {
    try {
      const data = await fetchJsonAsset("./data/recipes.json");
      builtinRecipes = (data && data.recipes) || [];
    } catch (err) {
      console.warn("Recipe collection failed", err);
      builtinRecipes = [];
    }
    recipesReady = true;
  }

  function geminiAccess() {
    const S = window.PPSuggest;
    if (!S || !S.activeKey) return { key: "", source: "" };
    return S.activeKey();
  }
  function openSurprise() {
    if (tab !== "surprise") lastTab = tab;
    tab = "surprise";
    dismissSheet();
    if (!surpriseRecipe()) rollSurprise();
    render();
  }
  function surprisePool() {
    const S = window.PPSuggest;
    const local = S ? S.filterByMeal(suggestionPool(), surpriseMeal) : [];
    if (!surpriseAi || !S) return local;
    return local.concat(S.filterByMeal(surpriseAiRecipes, surpriseMeal));
  }
  function surpriseRecipe() {
    if (!surpriseId) return null;
    return surprisePool().find((recipe) => (recipe.id || recipe.name) === surpriseId) || null;
  }
  function rollSurprise() {
    const S = window.PPSuggest;
    if (!S) return null;
    const recipe = S.pickRandom(surprisePool(), Math.random, [surpriseId].concat(surpriseRecent));
    if (!recipe) {
      surpriseId = "";
      return null;
    }
    surpriseId = recipe.id || recipe.name;
    surpriseRecent = [surpriseId].concat(surpriseRecent.filter((id) => id !== surpriseId)).slice(0, 8);
    return recipe;
  }
  function currentSurprise() {
    const S = window.PPSuggest;
    const recipe = surpriseRecipe();
    if (!S || !recipe || !state.profile) return null;
    const t = targets();
    return S.portionFor(recipe, {
      mode: surpriseMode,
      servings: surpriseServings,
      size: surpriseSize,
      meal: surpriseMeal,
      fallbackMeal: activeSuggestMeal(),
      targets: t ? { calorieTarget: t.calorieTarget, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG } : {},
      logged: dayTotals(dayISO),
    });
  }
  function surpriseFactsHtml(item) {
    const r = item.recipe || {};
    const lines = window.PPSuggest.scaleIngredients(r, item.scale);
    let html = '<div class="suggest-head"><div class="suggest-badges">' + suggestBadges(item) + "</div>";
    html += r.minutes ? '<span class="tiny muted">' + r.minutes + " min</span>" : "";
    html += "</div><h3>" + esc(r.name) + "</h3>";
    if (r.summary) html += '<p class="summary">' + esc(r.summary) + "</p>";
    html += '<p class="meta">' + esc(item.fit) + " · logs to " + mealLabel(item.meal).toLowerCase() + "</p>";
    html +=
      '<div class="macro-pills"><span>' +
      fmtKcal(item.macros.kcal) +
      " kcal</span><span>" +
      fmtG(item.macros.protein) +
      "g protein</span><span>" +
      fmtG(item.macros.carbs) +
      "g carbs</span><span>" +
      fmtG(item.macros.fat) +
      "g fat</span></div>";
    if (item.over) html += '<p class="note">This portion is over what you have left. You can still log it, switch to Fit, or re-roll.</p>';
    html += '<div class="btn-row surprise-actions">';
    html += '<button type="button" class="btn btn-ghost" data-act="surprise-roll">Re-roll</button>';
    html +=
      '<button type="button" class="btn btn-primary" data-act="log-surprise" data-meal="' +
      esc(item.meal) +
      '">Log it</button></div>';
    if (r.source === "ai") html += '<p class="tiny muted">Estimated by Gemini, then scaled to this portion.</p>';
    else if (r.source === "yours") html += '<p class="tiny muted">From a prep you saved.</p>';
    else html += '<p class="tiny muted">Macros from USDA FoodData Central, scaled to this portion.</p>';
    html += '<h3 class="tiny muted" style="margin:14px 0 4px">Ingredients</h3>';
    lines.forEach((line) => {
      const house = line.amount ? " · " + line.amount + (item.scale === 1 ? "" : " × " + item.scale) : "";
      html += '<div class="ing"><div class="name">' + esc(line.name) + '</div><div class="amt">' + esc(line.grams + " g" + house) + "</div></div>";
    });
    if (r.steps && r.steps.length) {
      html += '<h3 class="tiny muted" style="margin:14px 0 4px">Steps</h3><ol class="steps">';
      r.steps.forEach((step) => {
        html += "<li>" + esc(step) + "</li>";
      });
      html += "</ol>";
    } else if (r.source === "yours") {
      html += '<p class="hint">This prep does not have cooking steps saved.</p>';
    }
    return html;
  }
  function renderSurprise() {
    const access = geminiAccess();
    const hasKey = !!access.key;
    if (surpriseAi && !hasKey) surpriseAi = false;
    if (recipesReady && !surpriseRecipe() && surprisePool().length) rollSurprise();
    const item = currentSurprise();
    let html = topbar("Surprise me", "A meal when you are stuck");
    html += '<div class="card">';
    html += '<div class="field-label">Meal</div><div class="chips suggest-chips">';
    [{ id: "any", label: "Any" }].concat(MEALS).forEach((m) => {
      html +=
        '<button type="button" class="chip' +
        (surpriseMeal === m.id ? " on" : "") +
        '" data-act="surprise-meal" data-meal="' +
        m.id +
        '" aria-pressed="' +
        (surpriseMeal === m.id) +
        '">' +
        esc(m.label) +
        "</button>";
    });
    html += '</div><div class="field-label">Portion</div><div class="segmented">';
    [
      { id: "fit", label: "Fit left" },
      { id: "servings", label: "Servings" },
      { id: "size", label: "Size" },
    ].forEach((opt) => {
      html +=
        '<button type="button" class="' +
        (surpriseMode === opt.id ? "on" : "") +
        '" data-act="surprise-mode" data-mode="' +
        opt.id +
        '">' +
        opt.label +
        "</button>";
    });
    html += "</div>";
    if (surpriseMode === "servings") {
      html += '<div class="stepper">';
      html += '<button type="button" data-act="surprise-servings" data-dir="-1" aria-label="Fewer servings">−</button>';
      html += "<strong>" + esc(window.PPSuggest ? window.PPSuggest.portionLabel(surpriseServings) : surpriseServings) + "</strong>";
      html += '<button type="button" data-act="surprise-servings" data-dir="1" aria-label="More servings">+</button>';
      html += "</div>";
    } else if (surpriseMode === "size") {
      html += '<div class="chips suggest-chips">';
      [
        { id: "small", label: "Small" },
        { id: "regular", label: "Regular" },
        { id: "large", label: "Large" },
      ].forEach((opt) => {
        html +=
          '<button type="button" class="chip' +
          (surpriseSize === opt.id ? " on" : "") +
          '" data-act="surprise-size" data-size="' +
          opt.id +
          '">' +
          opt.label +
          "</button>";
      });
      html += "</div>";
      html += '<p class="hint">Small is 3/4 of the recipe, regular is 1 serving, large is 1 1/2.</p>';
    } else {
      html += '<p class="hint">Scales the recipe to this meal and the macros you still have left.</p>';
    }
    html +=
      '<button type="button" class="chip' +
      (surpriseAi ? " on" : "") +
      (hasKey ? "" : " needs-key") +
      '" data-act="surprise-ai"' +
      (hasKey ? "" : " disabled") +
      ' aria-pressed="' +
      surpriseAi +
      '">Include AI</button>';
    if (!hasKey) html += '<p class="hint">Add a Google AI Studio key in You to mix in an AI idea. Re-roll still works offline.</p>';
    else if (surpriseAi) html += '<p class="hint">Re-roll stays instant. New AI idea asks Gemini for one more recipe.</p>';
    html += "</div>";
    if (!recipesReady) {
      html += '<div class="card"><p class="soft">Loading the recipe collection…</p></div>';
      return html;
    }
    if (!item) {
      html += '<div class="card"><h2>Nothing to draw</h2><p class="soft">No built-in recipe or prep matches that meal. Try Any.</p>';
      html += '<button type="button" class="btn btn-primary btn-block" data-act="surprise-roll">Try again</button></div>';
      return html;
    }
    html += '<article class="card suggest-item" id="surprise-card">' + surpriseFactsHtml(item) + "</article>";
    if (hasKey && surpriseAi) {
      html +=
        '<button type="button" class="btn btn-outline btn-block" style="margin-top:10px" data-act="surprise-ai-new"' +
        (surpriseAiBusy ? " disabled" : "") +
        ">" +
        (surpriseAiBusy ? "Asking Gemini…" : "New AI idea") +
        "</button>";
      if (surpriseAiError) html += '<p class="note">' + esc(surpriseAiError) + "</p>";
    }
    return html;
  }
  function requestSurpriseAi() {
    const S = window.PPSuggest;
    const key = geminiAccess().key;
    if (!S || !key) return;
    const meal = surpriseMeal !== "any" ? surpriseMeal : activeSuggestMeal();
    const preview = rankFor(meal, [], false);
    const req = ++surpriseAiRequest;
    surpriseAi = true;
    surpriseAiBusy = true;
    surpriseAiError = "";
    render();
    S.generate(key, { meal: meal, remaining: preview.remaining, budget: preview.budget, count: 1 })
      .then((result) => {
        if (req !== surpriseAiRequest) return;
        const recipes = (result && result.recipes) || [];
        surpriseAiRecipes = recipes.concat(surpriseAiRecipes).slice(0, 6);
        surpriseAiBusy = false;
        if (recipes[0]) {
          surpriseId = recipes[0].id || recipes[0].name;
          surpriseRecent = [surpriseId].concat(surpriseRecent.filter((id) => id !== surpriseId)).slice(0, 8);
        }
        render();
      })
      .catch((err) => {
        if (req !== surpriseAiRequest) return;
        surpriseAiBusy = false;
        surpriseAiError = (err && err.message) || "Could not get an AI idea.";
        render();
      });
  }

  /* ---------- Today ---------- */
  function nextOpenMeal() {
    const d = getDay(dayISO);
    const empty = MEALS.find((m) => !(d[m.id] || []).length);
    return empty ? empty.id : activeSuggestMeal();
  }

  function renderTodayNext(t, tot) {
    const meal = nextOpenMeal();
    const leftP = t ? Math.max(0, C.round1(t.proteinG - tot.protein)) : 0;
    const leftK = t ? Math.max(0, Math.round(t.calorieTarget - tot.kcal)) : 0;
    const ranked = recipesReady && window.PPSuggest ? rankFor(meal, suggestionPool(), leftP >= 25) : null;
    const idea = ranked && ranked.items && ranked.items[0];
    let html = '<div class="card next-card">';
    if (t && leftK <= 0 && leftP <= 0) {
      html += "<h2>You’re at today’s targets</h2>";
      html += '<p class="soft">Nice work. Log only if you still eat, or check Coach for training.</p>';
    } else if (t) {
      html += "<h2>Next: log " + mealLabel(meal).toLowerCase() + "</h2>";
      html += '<p class="soft">' + (leftP >= 25 ? fmtG(leftP) + " g protein still open. A protein-forward plate helps." : "You’re close on protein. Log what you eat.") + "</p>";
    } else {
      html += "<h2>Log the next meal</h2>";
    }
    html += '<button class="btn btn-primary btn-block" data-act="log-food" data-meal="' + meal + '">Log ' + mealLabel(meal).toLowerCase() + "</button>";
    html += '<div class="btn-row next-actions">';
    html += '<button class="btn btn-ghost" data-act="open-favorites">Favorites</button>';
    html += '<button class="btn btn-ghost" data-act="open-suggest">Meal ideas</button>';
    html += "</div>";
    if (idea) {
      html += '<button class="idea-chip" data-act="log-suggest" data-id="' + esc(idea.id) + '" data-meal="' + meal + '"><span>Fits what’s left</span><strong>' + esc(idea.recipe.name) + "</strong><span>" + fmtG(idea.macros.protein) + " g protein · tap to log</span></button>";
    }
    html += "</div>";
    return html;
  }

  function renderToday() {
    const t = dayTargets(dayISO);
    const tot = dayTotals(dayISO);
    const leftK = t && t.calorieTarget ? Math.max(0, t.calorieTarget - tot.kcal) : tot.kcal;
    const kcalPct = t && t.calorieTarget ? tot.kcal / t.calorieTarget : 0;
    const sub =
      dayISO === C.localISODate()
        ? greeting()
        : prettyDate(dayISO);
    let html = topbar(datedTitle(), esc(sub), dateNavBtns());
    html += syncNudgeCard();
    if (signedInViaLinkNote && rootCloud() && rootCloud().isSignedIn()) {
      html +=
        '<div class="card nudge-card" id="safari-signin-note"><h2>You’re signed in here</h2>' +
        '<p class="soft" style="margin-top:0">Cloud backup is on in this browser. On iPhone, the Home Screen icon is a separate copy and won’t see this sign-in — use this Safari (or Chrome) page for the synced journal. On Android, an installed app usually receives the link itself.</p>' +
        '<button class="btn btn-ghost btn-block" data-act="dismiss-link-note">Got it</button></div>';
    }
    html += '<div class="fold-layout"><div class="fold-meals"><div class="card rings-card">';
    html += '<div class="rings">';
    html += '<div class="ring-wrap">' + ringSVG(kcalPct, "var(--accent)", 160, 13);
    html += '<div class="ring-center"><div class="num">' + fmtKcal(leftK) + "</div>";
    html += '<div class="lbl">' + (t ? "kcal left" : "kcal logged") + "</div></div></div>";
    html += '<div class="macro-col">';
    html += macroRowLeft("Protein", tot.protein, t && t.proteinG, "var(--sage)");
    html += macroRowLeft("Carbs", tot.carbs, t && t.carbsG, "var(--gold)");
    html += macroRowLeft("Fat", tot.fat, t && t.fatG, "var(--rose)");
    html += "</div></div>";
    html += "</div>";
    html += renderTodayNext(t, tot);
    if (t && t.trainingBump) {
      html += '<p class="tiny muted" style="margin:8px 2px 0">Training-day targets include +' + t.trainingBump.kcal + " kcal.</p>";
    }
    const gymUiToday = ensureGymUI();
    if (gymUiToday) html += gymUiToday.todayCard();
    const wellToday = ensureWellness();
    if (wellToday) html += wellToday.todayCards();

    const d = getDay(dayISO);
    MEALS.forEach((m) => {
      const items = d[m.id] || [];
      const mtot = C.sumMacros(items);
      html += '<div class="card meal-card"><div class="meal-head"><h2>' + m.label + "</h2>";
      html += '<button class="add-chip" data-act="log-food" data-meal="' + m.id + '" aria-label="Add to ' + m.label + '">' + ICONS.plus + "</button></div>";
      if (!items.length) {
        html += '<p class="muted tiny empty-meal">Nothing logged yet. Tap + to add a food.</p>';
      } else {
        items.forEach((e) => {
          html += entryRow(e, m.id, dayISO, false);
        });
        html += '<div class="totals"><span>' + items.length + (items.length === 1 ? " item" : " items") + "</span><span>" + fmtKcal(mtot.kcal) + " kcal</span></div>";
      }
      html += "</div>";
    });

    html += '<details class="more-block"><summary>More for today</summary>';
    html += quickEntryBar();
    if (d.note || d.hunger || d.mood || d.felt) {
      html += '<div class="card"><h2>How the day felt</h2>' + dayFeelSummary(d);
      html += '<button class="btn btn-ghost btn-block" data-act="goto-journal">Edit in journal</button></div>';
    } else {
      html += '<button class="btn btn-ghost btn-block" data-act="goto-journal">Add a journal note</button>';
    }
    html += "</details>";
    html += '</div><div class="fold-side">' + renderTodaySuggest() + "</div></div>";
    return html;
  }

  function dateNavBtns() {
    return (
      '<div class="date-nav" role="group" aria-label="Change day">' +
      '<button class="icon-btn" data-act="day-prev" aria-label="Previous day">' + ICONS.chevL + "</button>" +
      '<button class="date-nav-today" data-act="day-today" aria-label="Jump to today">Today</button>' +
      '<button class="icon-btn" data-act="day-next" aria-label="Next day">' + ICONS.chevR + "</button>" +
      "</div>"
    );
  }
  function macroRow(name, val, tgt, color) {
    const pct = tgt ? val / tgt : 0;
    return (
      '<div class="macro-item">' +
      ringSVG(pct, color, 44, 5) +
      "<div><div class=\"name\">" +
      name +
      '</div><div class="val">' +
      fmtG(val) +
      (tgt != null ? "<span class=\"muted\"> / " + tgt + " g</span>" : " g") +
      "</div></div></div>"
    );
  }
  function macroRowLeft(name, val, tgt, color) {
    const left = tgt != null ? Math.max(0, tgt - val) : val;
    const pct = tgt ? val / tgt : 0;
    return (
      '<div class="macro-item">' +
      ringSVG(pct, color, 44, 5) +
      "<div><div class=\"name\">" +
      name +
      '</div><div class="val">' +
      fmtG(left) +
      (tgt != null ? "<span class=\"muted\"> g left</span>" : " g") +
      "</div></div></div>"
    );
  }
  function entryRow(e, mealId, iso, compact) {
    const time = e.time ? '<span class="time">' + esc(prettyTime(e.time)) + "</span>" : "";
    const portion = e.portionName ? esc(e.portionName) : e.grams ? fmtG(e.grams) + " g" : "";
    const note = e.note ? '<div class="meta">“' + esc(e.note) + "”</div>" : "";
    const fav = window.PPFavorites;
    const favKey = fav ? fav.keyFor(e) : "";
    const starred = favKey && fav.has(state.favorites, favKey);
    const star =
      favKey
        ? '<button type="button" class="star-btn' +
          (starred ? " on" : "") +
          '" data-act="toggle-fav" data-id="' +
          esc(e.id) +
          '" data-meal="' +
          esc(mealId) +
          '" data-day="' +
          esc(iso) +
          '" aria-label="' +
          (starred ? "Remove " : "Favorite ") +
          esc(displayName(e.name)) +
          '" aria-pressed="' +
          starred +
          '">' +
          (starred ? ICONS.starOn : ICONS.star) +
          "</button>"
        : "";
    return (
      '<div class="entry" data-act="edit-entry" data-id="' +
      esc(e.id) +
      '" data-meal="' +
      esc(mealId) +
      '" data-day="' +
      esc(iso) +
      '"><div><div class="name">' +
      esc(displayName(e.name)) +
      " " +
      time +
      '</div><div class="meta">' +
      portion +
      (e.kind === "recipe" ? " · recipe" : e.kind === "suggestion" ? " · suggested" : "") +
      "</div>" +
      note +
      '</div><div class="kcal">' +
      fmtKcal(e.kcal) +
      (compact ? "" : '<div class="meta">' + fmtG(e.protein) + "P · " + fmtG(e.carbs) + "C · " + fmtG(e.fat) + "F</div>") +
      "</div>" +
      star +
      "</div>"
    );
  }
  function dayFeelSummary(d) {
    const bits = [];
    if (d.hunger) bits.push("Hunger: " + chipLabel(HUNGER, d.hunger));
    if (d.mood) bits.push("Mood: " + chipLabel(MOOD, d.mood));
    if (d.felt) bits.push("Felt: " + chipLabel(FELT, d.felt));
    let html = "";
    if (bits.length) html += '<p class="soft" style="margin:0 0 8px">' + esc(bits.join(" · ")) + "</p>";
    if (d.note) html += '<p style="margin:0">' + esc(d.note) + "</p>";
    return html || "";
  }

  /* ---------- Journal ---------- */
  function renderJournal() {
    const iso = journalCursor;
    const t = dayTargets(iso);
    const tot = dayTotals(iso);
    const d = getDay(iso);
    const today = C.localISODate();
    const title = iso === today ? "Journal" : prettyDate(iso);
    let html = topbar(title, t ? fmtKcal(Math.max(0, t.calorieTarget - tot.kcal)) + " kcal left" : "Meals and notes for this day", dateNavBtns().replace(/day-prev/g, "j-prev").replace(/day-next/g, "j-next").replace(/day-today/g, "j-today"));
    html += '<div class="fold-layout journal-fold">';
    html += renderCalendar(iso);
    html += '<div class="fold-main">';
    html += '<button type="button" class="btn btn-primary btn-block" style="margin-bottom:12px" data-act="log-food" data-meal="breakfast">Log a food</button>';
    html += '<p class="tiny muted" style="margin:0 0 12px">' + fmtKcal(tot.kcal) + (t ? " / " + fmtKcal(t.calorieTarget) : "") + " kcal · " + fmtG(tot.protein) + (t ? " / " + t.proteinG : "") + " g protein</p>";

    const entries = dayEntries(iso).slice().sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
    if (!entries.length) {
      html += '<div class="card"><div class="empty">' + ICONS.journal + "<h3>A fresh page</h3><p>Nothing logged on this day yet. Log a food, or copy yesterday from Favorites.</p></div>";
      html += '<button class="btn btn-ghost btn-block" data-act="open-favorites">Favorites, recents, copy yesterday</button></div>';
    } else {
      let lastMeal = "";
      html += '<div class="card journal-list">';
      entries.forEach((e) => {
        const meal = e.meal;
        if (meal !== lastMeal) {
          lastMeal = meal;
          const mealItems = entries.filter((x) => x.meal === meal);
          html += '<div class="meal-head journal-meal"><h2>' + mealLabel(meal) + "</h2>";
          html += '<button class="btn-text" data-act="relog-meal" data-meal="' + meal + '" data-day="' + iso + '">Re-log meal</button></div>';
        }
        html += entryRow(e, meal, iso, false);
      });
      html += "</div>";
    }

    html += '<details class="more-block"><summary>Notes, voice, and export</summary>';
    html += quickEntryBar();
    html += '<button type="button" class="btn btn-ghost btn-block" style="margin-bottom:12px" data-act="open-favorites">Favorites, recents, copy yesterday</button>';
    html += '<div class="card"><h2>How did you feel?</h2>';
    html += '<div class="field-label">Hunger</div>' + chipRow("hunger", HUNGER, d.hunger);
    html += '<div class="field-label">Mood</div>' + chipRow("mood", MOOD, d.mood);
    html += '<div class="field-label">How you felt</div>' + chipRow("felt", FELT, d.felt);
    html += '<label class="field" style="margin-top:12px">Day note<textarea id="day-note" rows="3" placeholder="Energy, sleep, cravings, a win…">' + esc(d.note || "") + "</textarea></label>";
    html += '<button class="btn btn-ghost btn-block" data-act="save-day-note" style="margin-top:10px">Save note</button></div>';
    html += '<div class="btn-row" style="margin-top:14px">';
    html += '<button class="btn btn-outline" data-act="export-journal-csv">Export journal CSV</button>';
    html += '<button class="btn btn-outline" data-act="export-backup">Backup JSON</button></div>';
    html += "</details>";
    html += "</div></div>";
    return html;
  }
  function statBox(lbl, val, n, tgt, color) {
    const pct = tgt ? Math.max(0, Math.min(1, n / tgt)) : 0;
    return (
      '<div class="stat"><div class="lbl">' +
      esc(lbl) +
      '</div><div class="val" style="font-size:1.05rem">' +
      val +
      '</div><div class="bar"><span style="width:' +
      (pct * 100).toFixed(0) +
      "%;background:" +
      color +
      '"></span></div></div>'
    );
  }
  function chipRow(kind, list, current) {
    return (
      '<div class="chips" data-chip="' +
      kind +
      '">' +
      list
        .map((c) => {
          return (
            '<button type="button" class="chip' +
            (current === c.id ? " on" : "") +
            '" data-act="day-chip" data-kind="' +
            kind +
            '" data-id="' +
            c.id +
            '">' +
            esc(c.label) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function renderCalendar(selected) {
    const cur = new Date(selected + "T12:00:00");
    const year = cur.getFullYear();
    const month = cur.getMonth();
    const first = new Date(year, month, 1);
    const startDow = first.getDay(); // 0 Sun
    const daysIn = new Date(year, month + 1, 0).getDate();
    const monthName = cur.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    const today = C.localISODate();
    let html = '<div class="card cal-card"><div class="cal-head">';
    html += '<button class="icon-btn sm" data-act="cal-prev" aria-label="Previous month">' + ICONS.chevL + "</button>";
    html += "<strong>" + esc(monthName) + "</strong>";
    html += '<button class="icon-btn sm" data-act="cal-next" aria-label="Next month">' + ICONS.chevR + "</button>";
    html += '<label class="sr-only" for="journal-date">Pick a date</label>';
    html += '<input type="date" id="journal-date" value="' + selected + '" aria-label="Jump to date">';
    html += '</div><div class="cal-weekdays">';
    ["S", "M", "T", "W", "T", "F", "S"].forEach((w) => {
      html += "<span>" + w + "</span>";
    });
    html += '</div><div class="cal-grid">';
    for (let i = 0; i < startDow; i++) html += "<span></span>";
    for (let day = 1; day <= daysIn; day++) {
      const iso = C.toISODate(new Date(year, month, day));
      const cls = [
        "cal-day",
        iso === selected ? "on" : "",
        iso === today ? "today" : "",
        dayHasJournal(iso) ? "has" : "",
      ]
        .filter(Boolean)
        .join(" ");
      html +=
        '<button class="' + cls + '" data-act="cal-day" data-day="' + iso + '">' + day + "<i></i></button>";
    }
    html += "</div></div>";
    return html;
  }

  /* ---------- Prep ---------- */
  function renderPrep() {
    let html = topbar("Meal prep", state.recipes.length ? "Log a serving from a batch you already made." : "Build a batch once, then log servings all week.");
    if (!state.recipes.length) {
      html += '<div class="card"><div class="empty">' + ICONS.prep + "<h3>No preps yet</h3><p>Create a recipe from foods you already log. We’ll do the per-serving math.</p></div>";
      html += '<button class="btn btn-primary btn-block" data-act="new-recipe">New recipe</button></div>';
      html += '<details class="more-block"><summary>Containers and shopping</summary>';
      html += '<div class="btn-row">';
      html += '<button type="button" class="btn btn-ghost" data-act="open-scaler" data-mode="containers">Containers</button>';
      html += '<button type="button" class="btn btn-ghost" data-act="open-scaler" data-mode="shop">Shopping</button></div></details>';
    } else {
      html += '<button class="btn btn-ghost btn-block" data-act="new-recipe" style="margin-bottom:14px">New recipe</button>';
      html += '<div class="prep-grid">';
      state.recipes.forEach((r) => {
        const per = C.recipePerServing(r.items || [], r.servings || 1);
        const favKey = "recipe:" + r.id;
        const starred = window.PPFavorites && window.PPFavorites.has(state.favorites, favKey);
        html += '<div class="card"><div class="row"><div><h2 style="margin:0">' + esc(r.name) + "</h2>";
        html += '<div class="muted tiny">' + (r.servings || 1) + " servings · " + fmtKcal(per.kcal) + " kcal each</div></div>";
        html +=
          '<button type="button" class="star-btn' +
          (starred ? " on" : "") +
          '" data-act="toggle-fav-recipe" data-id="' +
          esc(r.id) +
          '" aria-label="' +
          (starred ? "Remove " : "Favorite ") +
          esc(r.name) +
          '" aria-pressed="' +
          starred +
          '">' +
          (starred ? ICONS.starOn : ICONS.star) +
          "</button></div>";
        html += '<div class="meta soft tiny" style="margin:8px 0">' + fmtG(per.protein) + "P · " + fmtG(per.carbs) + "C · " + fmtG(per.fat) + "F per serving</div>";
        html += '<div class="btn-row"><button class="btn btn-primary" data-act="log-recipe" data-id="' + r.id + '">Log servings</button>';
        html += '<button class="btn btn-ghost" data-act="open-scaler" data-mode="containers" data-id="prep:' + esc(r.id) + '">Scale</button>';
        html += '<button class="btn btn-ghost" data-act="edit-recipe" data-id="' + r.id + '">Edit</button></div></div>';
      });
      html += "</div>";
      html += '<details class="more-block"><summary>Containers and shopping</summary>';
      html += '<div class="btn-row">';
      html += '<button type="button" class="btn btn-ghost" data-act="open-scaler" data-mode="containers">Containers</button>';
      html += '<button type="button" class="btn btn-ghost" data-act="open-scaler" data-mode="shop">Shopping</button></div></details>';
    }
    return html;
  }

  function scalerUnits() {
    return state.profile && state.profile.units === "metric" ? "metric" : "us";
  }
  function scalerCatalog() {
    const S = window.PPScaler;
    if (!S) return [];
    const preps = (state.recipes || []).map((r) => S.fromPrep(r)).filter(Boolean);
    const ideas = (builtinRecipes || []).map((r) => S.fromBuiltin(r)).filter(Boolean);
    return preps.concat(ideas);
  }
  function currentScalerRecipe() {
    const all = scalerCatalog();
    if (!all.length) return null;
    return all.find((r) => r.id === scalerPick) || all[0];
  }
  function scalerFitScale(recipe) {
    const S = window.PPSuggest;
    if (!S || !recipe) return 1;
    const one = {
      id: recipe.id,
      name: recipe.name,
      meals: ["breakfast", "lunch", "dinner", "snack"],
      ingredients: recipe.ingredients.map((item) => ({
        name: item.name,
        amount: item.amount,
        grams: item.grams * recipe.servingScale,
        kcal: item.kcal * recipe.servingScale,
        protein: item.protein * recipe.servingScale,
        carbs: item.carbs * recipe.servingScale,
        fat: item.fat * recipe.servingScale,
      })),
    };
    const t = targets();
    const fitted = S.portionFor(one, {
      mode: "fit",
      meal: activeSuggestMeal(),
      fallbackMeal: activeSuggestMeal(),
      targets: t ? { calorieTarget: t.calorieTarget, proteinG: t.proteinG, carbsG: t.carbsG, fatG: t.fatG } : {},
      logged: dayTotals(dayISO),
    });
    return fitted && fitted.scale ? fitted.scale : 1;
  }
  function scalerStepper(act, field, label, value) {
    return (
      '<div class="stepper"><button type="button" data-act="' +
      act +
      '" data-field="' +
      field +
      '" data-dir="-1" aria-label="Less ' +
      esc(label) +
      '">−</button><strong>' +
      esc(String(value)) +
      '</strong><button type="button" data-act="' +
      act +
      '" data-field="' +
      field +
      '" data-dir="1" aria-label="More ' +
      esc(label) +
      '">+</button></div>'
    );
  }
  function openScaler(mode, id) {
    if (tab !== "scaler") lastTab = tab;
    if (mode === "containers" || mode === "shop") scalerMode = mode;
    if (id) scalerPick = id;
    tab = "scaler";
    dismissSheet();
    render();
  }
  function saveScalerPrep(recipe, result) {
    const items = result.batchItems.map((item) => ({
      name: item.name,
      grams: C.round1(item.grams),
      kcal: C.round1(item.kcal),
      protein: C.round1(item.protein),
      carbs: C.round1(item.carbs),
      fat: C.round1(item.fat),
    }));
    const servings = result.containers;
    if (recipe.prepId && result.times === 1) {
      const i = state.recipes.findIndex((r) => r.id === recipe.prepId);
      if (i >= 0) {
        state.recipes[i].items = items;
        state.recipes[i].servings = servings;
        saveState();
        scalerSavedId = recipe.prepId;
        return state.recipes[i];
      }
    }
    const prep = {
      id: uid("r"),
      name: recipe.name,
      servings: servings,
      items: items,
      createdOn: C.localISODate(),
    };
    state.recipes.push(prep);
    saveState();
    scalerSavedId = prep.id;
    scalerPick = "prep:" + prep.id;
    return prep;
  }
  function logScalerContainer(recipe, result) {
    const prep = saveScalerPrep(recipe, result);
    const per = C.recipePerServing(prep.items, prep.servings);
    const meal = activeSuggestMeal();
    const entry = {
      id: uid("e"),
      kind: "recipe",
      recipeId: prep.id,
      name: prep.name,
      grams: result.containerGrams,
      portionName: "1 container",
      servings: 1,
      kcal: per.kcal,
      protein: per.protein,
      carbs: per.carbs,
      fat: per.fat,
      time: nowTime(),
      note: "",
    };
    addEntry(dayISO, meal, entry);
    toast("Logged 1 container of " + prep.name + ".", { day: dayISO, meal: meal, id: entry.id });
  }
  function renderScaler() {
    const S = window.PPScaler;
    const recipe = currentScalerRecipe();
    const units = scalerUnits();
    let html = topbar(scalerMode === "shop" ? "Shopping amounts" : "Containers", "Meal prep scaler");
    html += '<div class="segmented" style="margin-bottom:14px">';
    html += '<button type="button" class="' + (scalerMode === "containers" ? "on" : "") + '" data-act="scaler-mode" data-mode="containers">Containers</button>';
    html += '<button type="button" class="' + (scalerMode === "shop" ? "on" : "") + '" data-act="scaler-mode" data-mode="shop">Shopping</button></div>';
    if (!S || !recipe) {
      html += '<div class="card"><p class="soft">Add a meal prep, or wait for the built-in recipes to load.</p>';
      html += '<button type="button" class="btn btn-primary btn-block" data-act="new-recipe">New recipe</button></div>';
      return html;
    }
    const all = scalerCatalog();
    html += '<div class="card"><label class="field">Recipe<select id="scaler-recipe">';
    const preps = all.filter((r) => r.kind === "prep");
    const ideas = all.filter((r) => r.kind === "builtin");
    if (preps.length) {
      html += '<optgroup label="Your preps">';
      preps.forEach((r) => {
        html += '<option value="' + esc(r.id) + '"' + (r.id === recipe.id ? " selected" : "") + ">" + esc(r.name) + "</option>";
      });
      html += "</optgroup>";
    }
    if (ideas.length) {
      html += '<optgroup label="Built-in recipes">';
      ideas.forEach((r) => {
        html += '<option value="' + esc(r.id) + '"' + (r.id === recipe.id ? " selected" : "") + ">" + esc(r.name) + "</option>";
      });
      html += "</optgroup>";
    }
    html += "</select></label>";
    html += '<div class="field-label">Cook this many times</div>';
    html += scalerStepper("scaler-step", "batch", "batches", scalerBatch);
    html += '<p class="hint">1 keeps the recipe as written. 2 doubles every ingredient before you split or shop.</p></div>';

    if (scalerMode === "containers") {
      const result = S.splitBatch(recipe, {
        mode: scalerSplit,
        containers: scalerContainers,
        containerGrams: scalerContainerGrams,
        times: scalerBatch,
        units: units,
      });
      html += '<div class="card"><div class="field-label">Split by</div><div class="segmented">';
      html += '<button type="button" class="' + (scalerSplit === "count" ? "on" : "") + '" data-act="scaler-split" data-mode="count">How many</button>';
      html += '<button type="button" class="' + (scalerSplit === "size" ? "on" : "") + '" data-act="scaler-split" data-mode="size">Container size</button></div>';
      if (scalerSplit === "size") {
        html += '<label class="field">Grams per container<input id="scaler-cgrams" type="number" inputmode="decimal" min="20" value="' + esc(scalerContainerGrams) + '"></label>';
      } else {
        html += '<div class="field-label">Containers</div>' + scalerStepper("scaler-step", "containers", "containers", scalerContainers);
      }
      if (result.error) {
        html += '<p class="note">' + esc(result.error) + "</p></div>";
        return html;
      }
      html += '<p class="remain-line" style="margin-top:12px">' + esc(String(result.containers)) + " containers · " + result.containerGrams + " g each</p>";
      html += '<div class="macro-pills"><span>' + fmtKcal(result.macros.kcal) + " kcal</span><span>" + fmtG(result.macros.protein) + "g P</span><span>" + fmtG(result.macros.carbs) + "g C</span><span>" + fmtG(result.macros.fat) + "g F</span></div>";
      html += '<p class="tiny muted">Per container. Batch is ' + result.batchGrams + " g.</p>";
      html += '<h3 class="tiny muted" style="margin:12px 0 4px">Each container</h3>';
      result.each.forEach((line) => {
        html += '<div class="ing"><div class="name">' + esc(line.name) + '</div><div class="amt">' + esc(line.label) + "</div></div>";
      });
      html += '<div class="btn-row" style="margin-top:14px">';
      html += '<button type="button" class="btn btn-ghost" data-act="scaler-save">Save prep</button>';
      html += '<button type="button" class="btn btn-primary" data-act="scaler-log">Log 1 container</button></div></div>';
      return html;
    }

    const plan = S.shopPlan(recipe, {
      mode: scalerPortion,
      servings: scalerServings,
      size: scalerSize,
      grams: scalerPortionGrams,
      fitScale: scalerPortion === "fit" ? scalerFitScale(recipe) : 1,
      days: scalerDays,
      mealsPerDay: scalerMeals,
      people: scalerPeople,
      units: units,
    });
    html += '<div class="card"><div class="field-label">Portion</div><div class="chips suggest-chips">';
    [
      ["fit", "Fit left"],
      ["servings", "Servings"],
      ["grams", "Grams"],
      ["size", "Size"],
    ].forEach((opt) => {
      html += '<button type="button" class="chip' + (scalerPortion === opt[0] ? " on" : "") + '" data-act="scaler-portion" data-mode="' + opt[0] + '">' + opt[1] + "</button>";
    });
    html += "</div>";
    if (scalerPortion === "servings") html += scalerStepper("scaler-step", "servings", "servings", scalerServings);
    else if (scalerPortion === "grams") html += '<label class="field">Grams of one portion<input id="scaler-pgrams" type="number" inputmode="decimal" min="20" value="' + esc(scalerPortionGrams) + '"></label>';
    else if (scalerPortion === "size") {
      html += '<div class="chips suggest-chips">';
      ["small", "regular", "large"].forEach((id) => {
        html += '<button type="button" class="chip' + (scalerSize === id ? " on" : "") + '" data-act="scaler-size" data-size="' + id + '">' + id.charAt(0).toUpperCase() + id.slice(1) + "</button>";
      });
      html += "</div>";
    } else html += '<p class="hint">Uses what’s left today for ' + mealLabel(activeSuggestMeal()).toLowerCase() + ".</p>";
    html += '<div class="field-label">Days</div>' + scalerStepper("scaler-step", "days", "days", scalerDays);
    html += '<div class="field-label">Meals per day</div>' + scalerStepper("scaler-step", "meals", "meals", scalerMeals);
    html += '<div class="field-label">People</div>' + scalerStepper("scaler-step", "people", "people", scalerPeople);
    if (plan.error) {
      html += '<p class="note">' + esc(plan.error) + "</p></div>";
      return html;
    }
    const p = plan.perPortion;
    html += '<p class="remain-line" style="margin-top:12px">' + fmtKcal(p.kcal) + " kcal per portion</p>";
    html += '<div class="macro-pills"><span>' + fmtG(p.protein) + "g P</span><span>" + fmtG(p.carbs) + "g C</span><span>" + fmtG(p.fat) + "g F</span><span>" + p.grams + " g</span></div>";
    html += '<p class="tiny muted">' + plan.days + " days · " + plan.mealsPerDay + " meal" + (plan.mealsPerDay === 1 ? "" : "s") + " a day · " + plan.people + " " + (plan.people === 1 ? "person" : "people") + " · buy for " + plan.repeats + " portions.</p>";
    html += '<h3 class="tiny muted" style="margin:12px 0 4px">Buy in total</h3>';
    plan.items.forEach((line) => {
      html += '<div class="ing"><div class="name">' + esc(line.name) + '</div><div class="amt">' + esc(line.label) + "</div></div>";
    });
    scalerShareText = S.shopText(recipe, plan);
    html += '<button type="button" class="btn btn-primary btn-block" style="margin-top:14px" data-act="scaler-share">Copy shopping list</button></div>';
    return html;
  }

  /* ---------- Recent foods ---------- */
  function recentFoods(q, limit) {
    const R = window.PPRecents;
    if (!R) return [];
    const list = R.compute(state, { limit: limit || 20 }).map((r) => {
      const f = r.foodId ? findFood(r.foodId) : null;
      return Object.assign(r, { food: f, brand: (f && f.brand) || "" });
    });
    return R.filter(list, q);
  }
  function recentBadgeHtml(r) {
    if (r.kind === "recipe") return '<span class="pill kind-custom">Recipe</span>';
    if (r.food) return kindBadgeHtml(r.food);
    return "";
  }
  function recentRowHtml(r) {
    const portion = r.portionName || (r.grams ? fmtG(r.grams) + " g" : r.kind === "recipe" ? "1 serving" : "");
    const meta = (r.brand ? esc(r.brand) + " · " : "") + esc(portion) + (portion ? " · " : "") + fmtKcal(r.kcal) + " kcal";
    const canEdit = r.kind === "recipe" ? !!(state.recipes || []).find((x) => x.id === r.recipeId) : !!(r.food || r.grams);
    const name = displayName(r.name);
    return (
      '<div class="recent-row" data-key="' + esc(r.key) + '">' +
      '<button type="button" class="recent-main" data-act="recent-log" data-key="' + esc(r.key) + '" aria-label="Log ' + esc(name) + " again, " + esc(portion) + '">' +
      '<span class="recent-plus" aria-hidden="true">' + ICONS.plus + "</span>" +
      '<span class="recent-text"><span class="name">' + esc(name) + " " + recentBadgeHtml(r) + '</span><span class="meta">' + meta + "</span></span></button>" +
      (canEdit ? '<button type="button" class="recent-btn" data-act="recent-edit" data-key="' + esc(r.key) + '" aria-label="Change portion for ' + esc(name) + '">' + ICONS.edit + "</button>" : "") +
      '<button type="button" class="recent-btn star-btn' + ((window.PPFavorites && window.PPFavorites.has(state.favorites, r.key)) ? " on" : "") + '" data-act="toggle-fav-recent" data-key="' + esc(r.key) + '" aria-label="Favorite ' + esc(name) + '">' + ((window.PPFavorites && window.PPFavorites.has(state.favorites, r.key)) ? ICONS.starOn : ICONS.star) + "</button>" +
      '<button type="button" class="recent-btn" data-act="recent-hide" data-key="' + esc(r.key) + '" aria-label="Remove ' + esc(name) + ' from recents">' + ICONS.x + "</button>" +
      "</div>"
    );
  }
  function recentSectionHtml(q, opts) {
    const o = opts || {};
    const rows = recentFoods(q, o.limit || 20);
    if (!rows.length) {
      if (o.showEmpty) return '<div class="recent-list"><p class="muted" style="padding:12px">' + (q ? "No recent foods match." : "Foods you log show up here for one-tap logging.") + "</p></div>";
      return "";
    }
    let html = '<div class="recent-list" id="recent-list">';
    html += '<div class="recent-head"><h3>Recent</h3><span class="tiny muted">Tap to log again · ' + ICONS.edit + " to change portion</span></div>";
    html += rows.map(recentRowHtml).join("");
    html += "</div>";
    return html;
  }
  function findRecent(key) {
    return recentFoods("", 200).find((r) => r.key === key) || null;
  }
  function currentLogDay() {
    return tab === "journal" ? journalCursor : dayISO;
  }
  function quickRelogRecent(key) {
    const r = findRecent(key);
    if (!r) return toast("That food isn’t in your recents anymore.");
    const mealEl = document.getElementById("s-meal");
    const inSheet = sheet && sheet.type === "log-food";
    const meal = inSheet && mealEl ? mealEl.value : r.meal || "snack";
    if (inSheet) sheet.meal = meal;
    const day = currentLogDay();
    const entry = window.PPRecents.cloneForRelog(r.entry, () => uid("e"), nowTime(), new Date().toISOString());
    addEntry(day, meal, entry);
    toast("Added " + displayName(r.name) + " to " + mealLabel(meal).toLowerCase() + ".", { day: day, meal: meal, id: entry.id });
  }
  function editRecent(key) {
    const r = findRecent(key);
    if (!r) return;
    const mealEl = document.getElementById("s-meal");
    const meal = sheet && sheet.type === "log-food" && mealEl ? mealEl.value : r.meal || "snack";
    if (r.kind === "recipe") {
      showSheet({ type: "log-recipe", recipeId: r.recipeId, meal: meal, qty: r.servings || 1 });
    } else if (r.food) {
      showSheet({ type: "log-amount", foodId: r.food.id, meal: meal, time: nowTime(), prefillGrams: r.grams });
    } else if (r.grams) {
      const g = Number(r.grams);
      showSheet({
        type: "log-amount",
        foodId: null,
        meal: meal,
        time: nowTime(),
        prefillGrams: g,
        food: { id: r.foodId || "recent-" + r.key, name: r.name, kcal: (r.kcal / g) * 100, protein: (r.protein / g) * 100, carbs: (r.carbs / g) * 100, fat: (r.fat / g) * 100, portions: [] },
      });
    } else {
      render();
    }
  }
  function undoToastEntry() {
    const u = toastUndo;
    if (!u) return;
    const list = u.entries || [{ day: u.day, meal: u.meal, id: u.id }];
    list.forEach((item) => {
      const d = state.logs[item.day];
      if (d && Array.isArray(d[item.meal])) d[item.meal] = d[item.meal].filter((e) => e.id !== item.id);
    });
    saveState();
    clearTimeout(toastTimer);
    toastUndo = null;
    toastMsg = "";
    toast(list.length > 1 ? "Removed " + list.length + " items." : "Removed.");
  }
  function favoriteSnapFromEntry(e) {
    const F = window.PPFavorites;
    if (!F || !e) return null;
    return F.snapshot(e);
  }
  function setFavorites(next, on) {
    state.favorites = next;
    saveState();
    toast(on ? "Saved to favorites." : "Removed from favorites.");
  }
  function openFavorites() {
    if (tab !== "favorites") lastTab = tab;
    favoritesDay = tab === "journal" ? journalCursor : dayISO;
    tab = "favorites";
    dismissSheet();
    render();
  }
  function copyFromDay(fromISO, toISO, mealId) {
    const meals = mealId ? [mealId] : MEALS.map((m) => m.id);
    const created = [];
    meals.forEach((meal) => {
      (getDay(fromISO)[meal] || []).forEach((e) => {
        const copy = cloneEntry(e);
        const d = dayLog(toISO);
        copy.meal = meal;
        if (!copy.time) copy.time = nowTime();
        if (!copy.loggedAt) copy.loggedAt = new Date().toISOString();
        d[meal].push(copy);
        created.push({ day: toISO, meal: meal, id: copy.id });
      });
    });
    if (!created.length) return toast("Nothing logged on " + prettyDate(fromISO) + (mealId ? " for " + mealLabel(mealId).toLowerCase() : "") + ".");
    saveState();
    toast("Copied " + created.length + (created.length === 1 ? " item" : " items") + " to " + (toISO === C.localISODate() ? "today" : prettyDate(toISO)) + ".", { entries: created });
  }
  function logFavorite(fav, meal) {
    if (!fav) return;
    const entry = {
      id: uid("e"),
      kind: fav.kind === "recipe" ? "recipe" : "food",
      foodId: fav.foodId || null,
      recipeId: fav.recipeId || null,
      name: fav.name,
      grams: fav.grams,
      portionName: fav.portionName || "",
      servings: fav.servings,
      kcal: fav.kcal,
      protein: fav.protein,
      carbs: fav.carbs,
      fat: fav.fat,
      time: nowTime(),
      note: "",
    };
    const day = favoritesDay || currentLogDay();
    const slot = meal || fav.meal || activeSuggestMeal();
    addEntry(day, slot, entry);
    toast("Logged " + displayName(fav.name) + ".", { day: day, meal: slot, id: entry.id });
  }
  function renderFavorites() {
    const day = favoritesDay || dayISO;
    const from = C.addDaysISO(day, -1);
    const favs = state.favorites || [];
    let html = topbar("Favorites", "One tap to log again");
    html += '<div class="card"><h2>Copy ' + esc(prettyDate(from)) + "</h2>";
    html += '<p class="hint" style="margin-top:0">Onto ' + esc(day === C.localISODate() ? "today" : prettyDate(day)) + ". You can undo from the toast.</p>";
    html += '<button type="button" class="btn btn-primary btn-block" data-act="copy-day" data-from="' + from + '" data-to="' + day + '">Copy the whole day</button>';
    html += '<div class="btn-row" style="margin-top:8px">';
    MEALS.slice(0, 2).forEach((m) => {
      html += '<button type="button" class="btn btn-ghost" data-act="copy-day" data-meal="' + m.id + '" data-from="' + from + '" data-to="' + day + '">' + esc(m.label) + "</button>";
    });
    html += '</div><div class="btn-row" style="margin-top:8px">';
    MEALS.slice(2).forEach((m) => {
      html += '<button type="button" class="btn btn-ghost" data-act="copy-day" data-meal="' + m.id + '" data-from="' + from + '" data-to="' + day + '">' + esc(m.label) + "</button>";
    });
    html += "</div></div>";
    html += '<div class="card"><h2>Favorites</h2>';
    if (!favs.length) {
      html += '<p class="soft" style="margin-top:0">Star a logged food, a recent item, or a meal prep. It stays here for one-tap logging.</p>';
    } else {
      favs.forEach((fav) => {
        const portion = fav.portionName || (fav.grams ? fmtG(fav.grams) + " g" : fav.kind === "recipe" ? "1 serving" : "");
        html += '<div class="recent-row">';
        html += '<button type="button" class="recent-main" data-act="fav-log" data-key="' + esc(fav.key) + '" aria-label="Log ' + esc(displayName(fav.name)) + '">';
        html += '<span class="recent-plus" aria-hidden="true">' + ICONS.plus + "</span>";
        html += '<span class="recent-text"><span class="name">' + esc(displayName(fav.name)) + '</span><span class="meta">' + esc(portion) + (portion ? " · " : "") + fmtKcal(fav.kcal) + " kcal</span></span></button>";
        html += '<button type="button" class="recent-btn star-btn on" data-act="fav-remove" data-key="' + esc(fav.key) + '" aria-label="Remove ' + esc(displayName(fav.name)) + ' from favorites">' + ICONS.starOn + "</button>";
        html += "</div>";
      });
    }
    html += "</div>";
    html += '<div class="card"><h2>Recent</h2>';
    html += '<p class="hint" style="margin-top:0">Foods you logged lately. Tap to log the same portion, or star one to keep it.</p>';
    html += recentSectionHtml("", { showEmpty: true, limit: 12 });
    html += "</div>";
    return html;
  }
  function sheetFoodResultsHtml(q) {
    let html = "";
    if (foodsFilter === "recent") {
      return recentSectionHtml(q, { showEmpty: true });
    }
    if (!(q || "").trim()) html += recentSectionHtml("", { limit: 20 });
    const rows = searchFoods(q, 25);
    if (html && rows.length) html += '<h3 class="tiny muted results-head">All foods</h3>';
    html += rows.map((f) => foodRowHtml(f, "pick-food")).join("") || '<p class="muted">No local matches.</p>';
    if ((q || "").trim().length >= 2) {
      html += '<button type="button" class="btn btn-ghost btn-block" data-act="search-online" style="margin-top:8px">Search grocery stores online</button>';
      if (foodsOnlineStatus) html += '<p class="muted">' + esc(foodsOnlineStatus) + "</p>";
      if (foodsOnlineError) html += '<p class="note">' + esc(foodsOnlineError) + "</p>";
    }
    return html;
  }

  /* ---------- Foods ---------- */
  function kindBadgeHtml(f) {
    const cat = window.PPCatalog;
    const b = cat && cat.badge ? cat.badge(f) : { kind: f.custom ? "custom" : "basic", label: f.custom ? "Yours" : "Basic" };
    return '<span class="pill kind-' + esc(b.kind) + '">' + esc(b.label) + "</span>";
  }
  function foodMetaLine(f) {
    const cat = window.PPCatalog;
    const serve = cat && cat.servingMacros ? cat.servingMacros(f) : null;
    const brand = f.brand ? esc(f.brand) + " · " : "";
    if (serve && serve.grams !== 100) {
      return brand + fmtKcal(serve.kcal) + " kcal · " + fmtG(serve.protein) + "P " + fmtG(serve.carbs) + "C " + fmtG(serve.fat) + "F <span class=\"muted\">/ " + esc(serve.label) + "</span>";
    }
    return brand + fmtKcal(f.kcal) + " kcal · " + fmtG(f.protein) + "P " + fmtG(f.carbs) + "C " + fmtG(f.fat) + "F <span class=\"muted\">/ 100 g</span>";
  }
  function foodRowHtml(f, act) {
    return (
      '<button class="food-row" data-act="' +
      esc(act) +
      '" data-id="' +
      esc(f.id) +
      '"><div><div class="name">' +
      esc(displayName(f.name)) +
      " " +
      kindBadgeHtml(f) +
      '</div><div class="meta">' +
      foodMetaLine(f) +
      "</div></div></button>"
    );
  }
  function filterChipsHtml() {
    const counts = { all: 0, restaurant: 0, grocery: 0, basic: 0 };
    allFoods().forEach((f) => {
      counts.all++;
      const k = f.custom ? "basic" : f.kind || "basic";
      if (counts[k] != null && k !== "all") counts[k]++;
    });
    // Custom foods sit with "Yours" but the Basic chip is for USDA basics; count customs in all only.
    const opts = [
      ["recent", "Recent"],
      ["all", "All"],
      ["restaurant", "Restaurants"],
      ["grocery", "Grocery"],
      ["basic", "Basic"],
    ];
    return (
      '<div class="chips food-filters chip-scroll" role="tablist" aria-label="Food type">' +
      opts
        .map(([id, label]) => {
          return (
            '<button type="button" class="chip' +
            (foodsFilter === id ? " on" : "") +
            '" data-act="foods-filter" data-filter="' +
            id +
            '"' +
            (foodsFilter === id ? ' aria-current="true"' : "") +
            ">" +
            esc(label) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function foodsCountsLine() {
    if (!foodsReady) return "Loading database…";
    let r = 0,
      g = 0,
      b = 0;
    foods.forEach((f) => {
      if (f.kind === "restaurant") r++;
      else if (f.kind === "grocery") g++;
      else b++;
    });
    return b.toLocaleString() + " basic · " + r.toLocaleString() + " restaurant · " + g.toLocaleString() + " grocery";
  }
  function renderFoods() {
    let html = topbar("Foods", foodsCountsLine());
    html += '<div class="search-box">' + ICONS.search + '<input type="search" id="foods-q" placeholder="Search foods" value="' + esc(foodsQuery) + '" autocomplete="off">';
    html += '<button type="button" class="icon-btn sm" data-act="open-barcode" aria-label="Scan or enter a barcode">' + ICONS.barcode + "</button></div>";
    html += filterChipsHtml();
    if (foodsError) html += '<div class="note">Could not load the built-in database. You can still add custom foods or search online. ' + esc(foodsError) + "</div>";
    html += '<div id="search-results" class="card" style="padding-top:4px;padding-bottom:8px">';
    html += renderFoodResults(foodsQuery);
    html += "</div>";
    html += '<details class="more-block"><summary>Add or import foods</summary>';
    html += '<div class="btn-row"><button class="btn btn-ghost" data-act="add-custom">Add custom</button>';
    html += '<button class="btn btn-ghost" data-act="import-foods">Import CSV / JSON</button></div></details>';
    return html;
  }
  function renderFoodResults(q) {
    if (!foodsReady && !(state.customFoods || []).length) {
      return recentSectionHtml(q, {}) + '<p class="muted" style="padding:12px">Still loading foods…</p>';
    }
    if (foodsFilter === "recent") return recentSectionHtml(q, { showEmpty: true });
    let html = "";
    const qEmpty = !(q || "").trim();
    if (qEmpty) html += recentSectionHtml("", { limit: 20 });
    const rows = searchFoods(q, 40);
    if (html && rows.length) html += '<h3 class="tiny muted results-head">All foods</h3>';
    if (!rows.length) {
      html += '<p class="muted" style="padding:12px">No local matches. Try a shorter word, a brand name, or search online.</p>';
    } else {
      html += rows.map((f) => foodRowHtml(f, "food-detail")).join("");
    }
    const qtrim = (q || "").trim();
    if (qtrim.length >= 2) {
      html += '<div class="online-search">';
      if (foodsOnlineStatus) html += '<p class="muted" style="padding:8px 12px 0">' + esc(foodsOnlineStatus) + "</p>";
      if (foodsOnlineError) html += '<p class="note" style="margin:8px 12px">' + esc(foodsOnlineError) + "</p>";
      html += '<button type="button" class="btn btn-ghost btn-block" data-act="search-online">Search grocery stores online</button>';
      html += '<p class="tiny muted" style="padding:4px 12px 8px">Uses Open Food Facts when you have a connection. Results are saved on this phone.</p>';
      html += "</div>";
    }
    return html;
  }

  /* ---------- Weight ---------- */
  function renderWeight() {
    const t = targets();
    const unit = unitLabel("w");
    const sorted = (state.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const latest = lastItem(sorted);
    const avg = C.sevenDayAverage(sorted, C.localISODate());
    const currentDisp = latest ? latest.weight : t ? displayWeight(t.weightLb) : "—";
    const goalDisp = t ? displayWeight(t.goalLb) : "—";
    let remain = "—";
    if (t) {
      const curLb = latest ? toLb(latest.weight) : t.weightLb;
      remain = C.round1(Math.abs(displayWeight(curLb) - displayWeight(t.goalLb)));
    }
    const weighedToday = latest && latest.date === C.localISODate();
    let html = topbar("Weight", weighedToday ? "Today’s weigh-in is in." : "Log today’s weigh-in.");
    html += '<div class="stat-grid">';
    html += '<div class="stat"><div class="lbl">Latest</div><div class="val">' + currentDisp + ' <span class="tiny muted">' + unit + "</span></div></div>";
    html += '<div class="stat"><div class="lbl">7-day average</div><div class="val">' + (avg != null ? avg : "—") + ' <span class="tiny muted">' + unit + "</span></div></div>";
    html += '<div class="stat"><div class="lbl">Goal</div><div class="val">' + goalDisp + ' <span class="tiny muted">' + unit + "</span></div></div>";
    html += '<div class="stat"><div class="lbl">To go</div><div class="val">' + remain + ' <span class="tiny muted">' + unit + "</span></div></div>";
    html += "</div>";
    html += '<button class="btn btn-primary btn-block" style="margin:14px 0" data-act="weigh-in">' + (weighedToday ? "Update weigh-in" : "Log weigh-in") + "</button>";
    html += '<div class="card"><h2>Trend</h2>' + weightChart(sorted) + "</div>";
    html += '<details class="more-block"><summary>History, tape, and voice</summary>';
    html += quickEntryBar();
    if (sorted.length) {
      html += '<div class="card">';
      sorted
        .slice()
        .reverse()
        .slice(0, 20)
        .forEach((w) => {
          html +=
            '<div class="entry"><div><div class="name">' +
            prettyDate(w.date) +
            '</div></div><div class="kcal">' +
            w.weight +
            " " +
            unit +
            ' <button class="del" data-act="del-weight" data-date="' +
            w.date +
            '" aria-label="Delete">×</button></div></div>';
        });
      html += "</div>";
    } else {
      html += '<p class="soft">No weigh-ins yet. Log the first one above.</p>';
    }
    html += renderWeightMeasures();
    html += "</details>";
    return html;
  }
  function renderWeightMeasures() {
    const G = window.PPGym;
    if (!G) return "";
    const g = ensureGym();
    const unit = unitLabel("h");
    const list = ((g && g.measurements) || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    let html = '<div class="card" style="margin-top:14px"><div class="row"><h2 style="margin:0">Tape measurements</h2>';
    html += '<button class="btn-text" data-act="goto-gym-measures">Log</button></div>';
    html += '<p class="hint" style="margin-top:0">Optional waist, chest, arms, thighs, and hips in ' + unit + ". Scale weight stays above.</p>";
    if (!list.length) html += '<p class="soft">No tape checks yet.</p>';
    list.slice(0, 6).forEach((m) => {
      html += '<div class="entry"><div><div class="name">' + prettyDate(m.date) + '</div><div class="meta">' +
        G.MEASURE_FIELDS.map((f) => (m[f.id] != null && m[f.id] !== "" ? f.label + " " + m[f.id] : "")).filter(Boolean).join(" · ") +
        "</div></div></div>";
    });
    html += "</div>";
    return html;
  }
  function weightChart(sorted) {
    if (sorted.length < 2) {
      return '<div class="empty"><h3>A quiet start</h3><p>Log at least two weigh-ins to draw your chart. You’ve got this.</p></div>';
    }
    const w = 360, h = 180, padL = 36, padR = 10, padT = 16, padB = 28;
    const vals = sorted.map((x) => Number(x.weight));
    const t = targets();
    const goal = t ? displayWeight(t.goalLb) : null;
    let min = Math.min.apply(null, vals);
    let max = Math.max.apply(null, vals);
    if (goal != null) {
      min = Math.min(min, goal);
      max = Math.max(max, goal);
    }
    const span = Math.max(1, max - min);
    min -= span * 0.12;
    max += span * 0.12;
    const xAt = (i) => padL + (i * (w - padL - padR)) / (sorted.length - 1);
    const yAt = (v) => padT + (1 - (v - min) / (max - min)) * (h - padT - padB);
    let d = "";
    sorted.forEach((pt, i) => {
      d += (i ? "L" : "M") + xAt(i).toFixed(1) + " " + yAt(pt.weight).toFixed(1) + " ";
    });
    let goalLine = "";
    if (goal != null) {
      const gy = yAt(goal);
      goalLine =
        '<line x1="' + padL + '" y1="' + gy + '" x2="' + (w - padR) + '" y2="' + gy + '" stroke="var(--sage)" stroke-dasharray="4 4" stroke-width="1.5"/>' +
        '<text x="' + (w - padR) + '" y="' + (gy - 4) + '" text-anchor="end" font-size="10" fill="var(--sage)">goal</text>';
    }
    const first = prettyDate(sorted[0].date);
    const last = prettyDate(sorted[sorted.length - 1].date);
    const dots = sorted
      .map((pt, i) => '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(pt.weight).toFixed(1) + '" r="3.2" fill="var(--accent)"/>')
      .join("");
    return (
      '<svg class="chart" viewBox="0 0 ' +
      w +
      " " +
      h +
      '" role="img" aria-label="Weight trend">' +
      goalLine +
      '<path d="' +
      d +
      '" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      dots +
      '<text x="' + padL + '" y="' + (h - 8) + '" font-size="10" fill="var(--muted)">' +
      esc(first) +
      '</text><text x="' + (w - padR) + '" y="' + (h - 8) + '" font-size="10" text-anchor="end" fill="var(--muted)">' +
      esc(last) +
      "</text></svg>"
    );
  }

  /* ---------- Plan ---------- */
  function awardsTeaser() {
    if (!window.PPAchievements) return "";
    const snap = window.PPAchievements.compute(state, { today: C.localISODate(), targets: targets() });
    const unlocked = snap.badges.filter((b) => b.unlocked).length;
    const log = snap.streaks.logging;
    let html = '<div class="card awards-teaser">';
    html += '<div class="row"><div><h2 style="margin:0">Awards</h2>';
    html += '<p class="soft tiny" style="margin:4px 0 0">Level ' + snap.level + " · " + unlocked + " of " + snap.badges.length + " badges · logging streak " + log.current + "</p></div>";
    html += '<button class="btn btn-ghost" data-act="goto-awards">See all</button></div></div>';
    return html;
  }

  function renderAwards() {
    const A = window.PPAchievements;
    if (!A) return topbar("Awards", "Streaks and badges.") + '<p class="muted">Awards are unavailable right now.</p>';
    const snap = A.compute(state, { today: C.localISODate(), targets: targets() });
    const dates = (state.achievements && state.achievements.unlocked) || {};
    let html = topbar("Awards", "Consistency earns the badges — never crash diets.");
    html += '<div class="card level-card">';
    html += '<div class="row"><div><div class="muted tiny">Level</div><div class="val" style="font-size:2rem;font-weight:750">' + snap.level + "</div></div>";
    html += '<div class="soft tiny">' + snap.xp.toLocaleString() + " XP from logging, protein, weigh-ins, prep, and notes — not from losing weight quickly.</div></div>";
    const pct = snap.levelNeed ? Math.min(100, (snap.levelInto / snap.levelNeed) * 100) : 0;
    html += '<div class="bar" style="margin-top:10px"><span style="width:' + pct + '%;background:var(--accent)"></span></div>';
    html += '<div class="tiny muted">' + snap.levelInto + " / " + snap.levelNeed + " XP to level " + (snap.level + 1) + "</div></div>";

    html += '<div class="card"><h2>Streaks</h2><div class="streak-grid">';
    const rows = [
      ["Logging", snap.streaks.logging, "Days with at least one food logged."],
      ["Protein", snap.streaks.protein, "Days you hit your protein target."],
      ["Weigh-in", snap.streaks.weighIn, "Weeks with at least one weigh-in."],
      ["Prep", snap.streaks.prep, "Weeks you prepped or logged a recipe."],
      ["Gym", snap.streaks.gym || { current: 0, best: 0 }, "Days with a logged workout."],
    ];
    rows.forEach((row) => {
      html += '<div class="streak"><div class="name">' + row[0] + '</div>';
      html += '<div class="val">' + row[1].current + '</div>';
      html += '<div class="meta">Best ' + row[1].best + "</div>";
      html += '<div class="tiny muted">' + row[2] + "</div></div>";
    });
    html += "</div></div>";

    html += '<div class="card"><h2>Badge case</h2><div class="badge-grid">';
    snap.badges.forEach((b) => {
      const on = b.unlocked ? " unlocked" : " locked";
      const when = b.unlocked && dates[b.id] ? prettyDate(dates[b.id]) : "";
      const frac = b.total ? Math.min(100, (b.progress / b.total) * 100) : 0;
      html += '<div class="badge' + on + '">';
      html += '<div class="badge-icon">' + A.badgeSvg(b.icon, b.unlocked) + "</div>";
      html += '<div class="name">' + esc(b.name) + "</div>";
      html += '<div class="meta">' + esc(b.detail) + "</div>";
      if (!b.unlocked) {
        html += '<div class="bar"><span style="width:' + frac + '%"></span></div>';
        if (b.total > 1) html += '<div class="tiny muted">' + Math.min(b.total, Math.floor(b.progress)) + " / " + b.total + "</div>";
      } else if (when) {
        html += '<div class="tiny muted">Unlocked ' + when + "</div>";
      }
      html += "</div>";
    });
    html += "</div>";
    html += '<p class="disclaimer" style="margin-top:12px">Awards celebrate consistency and healthy habits. Extreme deficits or too-fast weight change do not unlock goal badges. This is encouragement, not a medical assessment.</p></div>';
    return html;
  }

  function gymPlanTeaser() {
    const G = window.PPGym;
    if (!G) return "";
    const g = ensureGym();
    const iso = C.localISODate();
    const planned = G.plannedDayFor(g.plan, iso);
    const streak = G.gymStreak(g, iso);
    const weekStart = window.PPAchievements ? window.PPAchievements.weekStartMonday(iso) : iso;
    const sessions = G.weekSessions(g, weekStart);
    let html = '<div class="card"><div class="row"><h2 style="margin:0">Gym this week</h2>';
    html += '<button class="btn-text" data-act="goto-gym">Open Gym</button></div>';
    html += '<p class="soft" style="margin-top:0">' + sessions + " session" + (sessions === 1 ? "" : "s") + " logged · streak " + streak.current + "</p>";
    if (g.activeWorkout) html += '<p class="tiny muted">Workout in progress: ' + esc(g.activeWorkout.name) + "</p>";
    else if (planned) html += '<p class="tiny muted">Today: ' + esc(planned.name) + "</p>";
    else html += '<p class="tiny muted">' + (G.isTrainingDay(g, iso) ? "Training day" : "Rest day") + "</p>";
    html += "</div>";
    return html;
  }

  function renderPlan() {
    if (!state.plan || !state.plan.weeks || !state.plan.weeks.length) {
      state.plan = buildPlan(C.localISODate(), targets() && targets().weightLb);
      saveState();
    }
    const t = targets();
    const unit = unitLabel("w");
    const idx = currentWeekIndex();
    const drift = planDrift();
    const habits = habitsFor(t && t.intensity);
    let html = topbar("This week", "Check off the small steps that move the plan.");
    if (drift && drift.kind !== "on") {
      html +=
        '<div class="note ' +
        (drift.kind === "ahead" ? "sage" : "") +
        '">' +
        (drift.kind === "ahead"
          ? "You’re a little ahead of this week’s target. Nice work — we can ease the upcoming weeks if you like."
          : "You’re a little behind this week. No stress — we can gently rebase the plan from where you are now.") +
        ' <button class="btn-text" data-act="recalc-plan">Recalculate plan</button></div>';
    }

    const weeks = state.plan.weeks;
    const currentWeek = weeks[idx] || weeks[0];
    if (currentWeek) {
      const w = currentWeek;
      const i = idx;
      const prog = habitProgress(w);
      html += '<div class="card week current">';
      if (t) html += intensityBadge(t);
      html += '<div class="row"><div><div class="pill">This week</div>';
      html += '<div class="soft" style="margin-top:6px">' + prettyDate(w.start) + " – " + prettyDate(C.addDaysISO(w.start, 6)) + "</div></div>";
      html += '<div class="kcal">→ ' + displayWeight(w.targetWeight) + " " + unit + "</div></div>";
      habits.forEach((h) => {
        let done = 0;
        let target = h.target;
        if (h.auto === "fullDays") done = prog.fullDays;
        else if (h.auto === "proteinDays") done = prog.proteinDays;
        else if (h.auto === "weighIns") done = prog.weighIns;
        else done = Number(w.checks[h.id] || 0);
        const checked = done >= target;
        html += '<div class="habit">';
        if (h.manual) {
          html +=
            '<input type="checkbox" ' +
            (checked ? "checked" : "") +
            ' data-act="habit-toggle" data-week="' +
            i +
            '" data-habit="' +
            h.id +
            '" data-target="' +
            target +
            '">';
        } else {
          html += '<input type="checkbox" disabled ' + (checked ? "checked" : "") + ">";
        }
        html += "<div><div class=\"name\">" + h.label + "</div><div class=\"meta\">" + h.detail + "</div>";
        html += '<div class="bar"><span style="width:' + Math.min(100, (done / target) * 100) + '%"></span></div>';
        html += '<div class="tiny muted">' + done + " / " + target + "</div></div></div>";
      });
      html += "</div>";
    }

    html += '<details class="more-block"><summary>Pace, awards, gym, and later weeks</summary>';
    if (t) {
      html += '<div class="card pace-card">' + intensityBadge(t);
      const paceLb = Math.abs(t.floored || t.capped ? t.impliedWeeklyLb : t.weeklyLb);
      const paceDisp = t.units === "metric" ? C.round1(C.lbToKg(paceLb)) : C.round1(paceLb);
      const paceUnit = t.units === "metric" ? "kg" : "lb";
      html +=
        '<p style="margin:8px 0 0" class="soft">About <strong>' +
        paceDisp +
        " " +
        paceUnit +
        "</strong> a week" +
        (t.goalWeeks ? " · " + t.goalWeeks + " weeks" : t.weeksToGoal ? " · roughly " + Math.ceil(t.weeksToGoal / 7) + " weeks" : "") +
        (t.goalDate ? " · " + prettyDate(t.goalDate) : "") +
        ".</p>";
      html += '<p class="tiny muted" style="margin:6px 0 0">' + esc(t.intensityHint) + "</p>";
      if (t.intensity === "too_fast" && t.safeDate) {
        html +=
          '<div class="note" style="margin-top:10px">This date is faster than recommended. Earliest safer date: ' +
          prettyDate(t.safeDate) +
          '. <button class="btn-text" type="button" data-act="pace-recommended">Use recommended pace</button></div>';
      }
      html += '<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="goto-profile">Adjust time frame</button></div>';
    }
    html += awardsTeaser();
    html += gymPlanTeaser();
    weeks.forEach((w, i) => {
      if (i === idx) return;
      const prog = habitProgress(w);
      html += '<div class="card week">';
      html += '<div class="row"><div><div class="pill">Week ' + (i + 1) + "</div>";
      html += '<div class="soft" style="margin-top:6px">' + prettyDate(w.start) + " – " + prettyDate(C.addDaysISO(w.start, 6)) + "</div></div>";
      html += '<div class="kcal">→ ' + displayWeight(w.targetWeight) + " " + unit + "</div></div>";
      habits.forEach((h) => {
        let done = 0;
        let target = h.target;
        if (h.auto === "fullDays") done = prog.fullDays;
        else if (h.auto === "proteinDays") done = prog.proteinDays;
        else if (h.auto === "weighIns") done = prog.weighIns;
        else done = Number(w.checks[h.id] || 0);
        html += '<div class="tiny muted">' + h.label + " · " + done + " / " + target + "</div>";
      });
      html += "</div>";
    });
    html += '<button class="btn btn-ghost btn-block" style="margin-top:12px" data-act="recalc-plan">Recalculate from latest weight</button>';
    html += '<p class="disclaimer" style="margin-top:14px">Weekly targets are an estimate, not medical advice.</p>';
    html += "</details>";
    return html;
  }

  /* ---------- Profile ---------- */
  function renderProfile() {
    const p = state.profile;
    const t = targets();
    const unitW = unitLabel("w");
    const unitH = unitLabel("h");
    let html = topbar("You", "Profile, look, and backups.");
    html += '<p class="section-kicker">Your body</p>';
    html += '<div class="card"><h2>About you</h2><div class="grid-2">';
    html += field("Age", "p-age", p.age, "number");
    html += '<label class="field">Sex<select id="p-sex"><option value="female"' + (p.sex === "female" ? " selected" : "") + '>Female</option><option value="male"' + (p.sex === "male" ? " selected" : "") + '>Male</option><option value="other"' + (p.sex === "other" ? " selected" : "") + ">Other / prefer not to say</option></select></label>";
    html += field("Weight (" + unitW + ")", "p-weight", p.weight, "number");
    html += field("Height (" + unitH + ")", "p-height", p.height, "number");
    html += field("Goal weight (" + unitW + ")", "p-goal", p.goalWeight, "number");
    html += '<label class="field">Activity<select id="p-activity">' + activityOptions(p.activity) + "</select></label>";
    html += "</div>";
    html += '<div class="field" style="margin-top:12px">Units<div class="segmented" style="margin-top:6px">';
    html += '<button type="button" class="' + (p.units !== "metric" ? "on" : "") + '" data-act="units" data-u="us">lb / in</button>';
    html += '<button type="button" class="' + (p.units === "metric" ? "on" : "") + '" data-act="units" data-u="metric">kg / cm</button></div></div>';
    html += renderPaceEditor("p", p, false);
    html += '<button class="btn btn-primary btn-block" style="margin-top:14px" data-act="save-profile">Update &amp; refresh targets</button></div>';

    if (t) {
      html += '<details class="more-block"><summary>Daily targets</summary>';
      html += '<div class="card" style="box-shadow:none"><h2>Daily targets</h2>';
      html += '<p class="hint" style="margin-top:0">BMR ' + fmtKcal(t.bmr) + " · estimated burn " + fmtKcal(t.tdee) + " kcal. You can edit these.</p>";
      html += '<div class="grid-2">';
      html += field("Calories", "p-cal", p.manualCalories ? p.calorieTarget : t.calorieTarget, "number");
      html += field("Weekly change (" + (p.units === "metric" ? "kg" : "lb") + ")", "p-weekly", p.units === "metric" ? C.round1(C.lbToKg(p.weeklyLb != null ? p.weeklyLb : t.weeklyLb)) : (p.weeklyLb != null ? p.weeklyLb : t.weeklyLb), "number");
      html += field("Protein (g)", "p-pro", p.manualMacros ? p.proteinG : t.proteinG, "number");
      html += field("Carbs (g)", "p-carb", p.manualMacros ? p.carbsG : t.carbsG, "number");
      html += field("Fat (g)", "p-fat", p.manualMacros ? p.fatG : t.fatG, "number");
      html += "</div>";
      if (t.floored) html += '<div class="note">Calories were raised to a sensible floor (' + t.floor + " kcal) so the weekly pace may be a little slower than requested.</div>";
      html += '<p class="disclaimer" style="margin-top:12px">These numbers are an estimate based on the Mifflin-St Jeor equation, not medical advice. If you have a health condition, are pregnant, or have a history of disordered eating, please talk with a clinician before changing how you eat. Sources: <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener">Mifflin et al., Am J Clin Nutr. 1990</a>; food values from <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">USDA FoodData Central</a>.</p>';
      html += '<button class="btn btn-ghost btn-block" data-act="save-targets">Save target edits</button></div></details>';
    }

    html += '<p class="section-kicker">Look and tools</p>';
    html += aiSettingsCard();
    const wellLinks = ensureWellness();
    if (wellLinks) html += wellLinks.linksCard();

    const pal = currentPalette();
    html += '<div class="card"><h2>Appearance</h2>';
    html += '<div class="field-label">Color scheme</div><div class="palette-grid">';
    PALETTES.forEach((item) => {
      const on = pal.id === item.id ? " on" : "";
      html +=
        '<button type="button" class="palette-swatch' +
        on +
        '" data-act="palette" data-p="' +
        item.id +
        '"><span class="dots" style="background:' +
        item.swatch +
        '"></span><span>' +
        item.label +
        '<span class="hint">' +
        item.hint +
        "</span></span></button>";
    });
    html += '</div><div class="field-label" style="margin-top:14px">Light &amp; dark</div><div class="segmented">';
    ["system", "light", "dark"].forEach((th) => {
      const on = (state.settings.theme || "system") === th ? "on" : "";
      const label = th === "system" ? "System" : th[0].toUpperCase() + th.slice(1);
      html += '<button class="' + on + '" data-act="theme" data-th="' + th + '">' + label + "</button>";
    });
    html += "</div></div>";

    if (deferredInstall) {
      html += '<div class="card"><h2>Add to Home screen</h2><p class="soft">Install Prep &amp; Progress like a real app.</p><button class="btn btn-primary btn-block" data-act="install">Install</button></div>';
    } else {
      html += '<div class="card"><h2>Add to Home screen</h2><p class="soft tiny">On iPhone: open this app in <strong>Safari</strong>, tap the <strong>Share</strong> button, then <strong>Add to Home Screen</strong>. On Android (Chrome or Samsung Internet): menu → <strong>Add to Home screen</strong> or <strong>Install app</strong>. Needs https or localhost — not a raw file. After the first visit, it works offline.</p></div>';
    }

    html += '<p class="section-kicker">Account and backup</p>';
    html += accountCard();
    html += subscriptionCard();
    html += legalCard();

    html += '<div class="card"><h2>Backup</h2><p class="hint" style="margin-top:0">Your journal, meals, weight, gym log, recipes, and profile travel together. A signed-in account is optional — JSON export still works offline.</p><div class="btn-row">';
    html += '<button class="btn btn-outline" data-act="export-backup">Export JSON</button>';
    html += '<button class="btn btn-outline" data-act="export-journal-csv">Journal CSV</button></div>';
    html += '<label class="btn btn-ghost btn-block" style="margin-top:10px">Import backup JSON<input type="file" id="import-backup" accept="application/json,.json" hidden></label></div>';
    html += '<div class="card" id="food-credits"><h2>Food data &amp; credits</h2><p class="soft tiny" style="margin-top:0">Built-in foods come from USDA FoodData Central (public domain / CC0): SR Legacy, Foundation Foods, Survey Foods (FNDDS) for many restaurant and fast-food items, and a curated set of US Branded Foods for grocery products. Values are stored per 100 g; restaurant and grocery items also include a published serving size when USDA provided one.</p>';
    html += '<p class="soft tiny">Online search and barcode lookup use <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, a collaborative database under the Open Database License (ODbL). Those results are cached only on this phone. Nutrition is an estimate, not medical advice, and restaurant menus change.</p>';
    html += '<p class="soft tiny">Calorie targets use the Mifflin-St Jeor equation (<a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener">Mifflin MD, St Jeor ST, et al. Am J Clin Nutr. 1990;51:241-247</a>) and published activity multipliers. Built-in food macros come from USDA FoodData Central. These figures are estimates for general wellness, not diagnosis or treatment.</p></div>';
    html += '<button class="btn btn-danger btn-block" data-act="reset-data">Erase all my data…</button>';
    return html;
  }
  function field(label, id, val, type) {
    return (
      '<label class="field">' +
      esc(label) +
      '<input id="' +
      id +
      '" type="' +
      (type || "text") +
      '" value="' +
      esc(val == null ? "" : val) +
      '" inputmode="' +
      (type === "number" ? "decimal" : "text") +
      '"></label>'
    );
  }
  function activityOptions(sel) {
    return Object.keys(C.ACTIVITY)
      .map((k) => {
        const a = C.ACTIVITY[k];
        return '<option value="' + k + '"' + (sel === k ? " selected" : "") + ">" + a.label + "</option>";
      })
      .join("");
  }

  /* ---------- Onboarding ---------- */
  function renderOnboarding() {
    const s = onb.step;
    const d = onb.draft;
    let body = '<div class="steps-dot">' + [0, 1, 2, 3].map((i) => "<span class=\"" + (i === s ? "on" : "") + "\"></span>").join("") + "</div>";
    if (s === 0) {
      body +=
        '<div class="onboard-hero"><div class="boot-mark" style="margin-bottom:18px">' +
        ICONS.prep +
        "</div><h1>Prep &amp; Progress</h1><p class=\"lede\">Log meals, train, and watch the week add up — calm, offline, and easy on your phone.</p>" +
        '<ul class="onboard-points"><li>See calories and protein left for today</li><li>Log food in a tap, by voice, or with a barcode</li><li>Train with Gym, Coach, and BJJ when you want them</li></ul></div>';
      body += '<button class="btn btn-primary btn-block" data-onb="next">Let’s get started</button>';
    } else if (s === 1) {
      body += "<h1>About you</h1><p class=\"lede\">We’ll use this to estimate energy needs. You can change it anytime.</p>";
      body += '<div class="grid-2" style="margin-top:16px">';
      body += field("Age", "o-age", d.age, "number");
      body += '<label class="field">Sex<select id="o-sex"><option value="" disabled' + (!d.sex ? " selected" : "") + ">Choose…</option><option value=\"female\"" + (d.sex === "female" ? " selected" : "") + ">Female</option><option value=\"male\"" + (d.sex === "male" ? " selected" : "") + ">Male</option><option value=\"other\"" + (d.sex === "other" ? " selected" : "") + ">Other / prefer not to say</option></select></label>";
      body += "</div>";
      body += '<div class="field" style="margin:14px 0 8px">Units<div class="segmented" style="margin-top:6px">';
      body += '<button type="button" class="' + (d.units !== "metric" ? "on" : "") + '" data-onb="units" data-u="us">lb / in</button>';
      body += '<button type="button" class="' + (d.units === "metric" ? "on" : "") + '" data-onb="units" data-u="metric">kg / cm</button></div></div>';
      body += '<div class="grid-2">';
      body += field("Current weight (" + (d.units === "metric" ? "kg" : "lb") + ")", "o-weight", d.weight, "number");
      body += field("Height (" + (d.units === "metric" ? "cm" : "in") + ")", "o-height", d.height, "number");
      body += "</div>";
      body += '<div class="btn-row" style="margin-top:20px"><button class="btn btn-ghost" data-onb="back">Back</button><button class="btn btn-primary" data-onb="next">Continue</button></div>';
    } else if (s === 2) {
      body += "<h1>Where you’re headed</h1><p class=\"lede\">Set a goal weight and a time frame. We’ll show how intense that plan would feel — you can always pick a gentler pace.</p>";
      body += '<label class="field" style="margin-top:16px">Activity level<select id="o-activity">' + activityOptions(d.activity) + "</select></label>";
      body += field("Goal weight (" + (d.units === "metric" ? "kg" : "lb") + ")", "o-goal", d.goalWeight, "number");
      body += renderPaceEditor("o", d, true);
      body += '<div class="btn-row" style="margin-top:20px"><button class="btn btn-ghost" data-onb="back">Back</button><button class="btn btn-primary" data-onb="next">See my plan</button></div>';
    } else {
      const preview = previewTargets();
      body += "<h1>Your starting plan</h1>";
      if (preview.error) {
        body += '<div class="note">' + esc(preview.error) + "</div>";
      } else {
        const t = preview;
        body += '<div class="card" style="margin:12px 0"><div class="row"><div><div class="muted tiny">Daily calories</div><div class="val" style="font-size:2rem;font-weight:750;letter-spacing:-0.03em">' + fmtKcal(t.calorieTarget) + "</div></div><div class=\"soft tiny\">P " + t.proteinG + " · C " + t.carbsG + " · F " + t.fatG + "</div></div>";
        body += '<div style="margin-top:10px">' + intensityBadge(t) + "</div>";
        body += '<p class="hint">Estimated burn ' + fmtKcal(t.tdee) + " kcal · " + fmtWeekly(t, t.weeklyDisplayLb != null ? t.weeklyDisplayLb : t.weeklyLb) + (t.calorieDelta ? " · " + (t.calorieDelta >= 0 ? "+" : "") + fmtKcal(t.calorieDelta) + " kcal/day" : "") + ".</p>";
        if (t.goalDate) body += '<p class="soft tiny">Target date ' + prettyDate(t.goalDate) + (t.goalWeeks ? " · " + t.goalWeeks + " weeks" : "") + ".</p>";
        body += '<p class="soft tiny">' + esc(t.intensityHint) + "</p>";
        if (t.intensity === "too_fast" && t.safeDate) {
          body += '<div class="note">The earliest recommended date is ' + prettyDate(t.safeDate) + '. <button class="btn-text" type="button" data-onb="recommended">Use recommended pace</button></div>';
        }
        if (t.floored) body += '<div class="note">We kept calories at a sensible floor (' + t.floor + " kcal). The weekly pace may be slower, and that’s okay.</div>";
        body += "</div>";
        body += renderPaceEditor("o", d, true);
        body += '<p class="disclaimer">This is an estimate, not medical advice. It uses the Mifflin-St Jeor equation and a cautious pace. Talk with a clinician if you have a health condition, are pregnant, or have a history of disordered eating. Source: <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener">Mifflin et al., Am J Clin Nutr. 1990</a>.</p>';
      }
      body += '<div class="btn-row" style="margin-top:20px"><button class="btn btn-ghost" data-onb="back">Back</button><button class="btn btn-primary" data-onb="finish">Let’s go</button></div>';
    }
    return '<div class="onboard">' + body + "</div>";
  }
  function readOnb() {
    const g = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : "";
    };
    const d = onb.draft;
    if (document.getElementById("o-age")) d.age = g("o-age");
    if (document.getElementById("o-sex")) d.sex = g("o-sex");
    if (document.getElementById("o-weight")) d.weight = g("o-weight");
    if (document.getElementById("o-height")) d.height = g("o-height");
    if (document.getElementById("o-activity")) d.activity = g("o-activity");
    if (document.getElementById("o-goal")) d.goalWeight = g("o-goal");
  }
  function previewTargets() {
    const d = onb.draft;
    const err = C.validateStats({
      age: d.age,
      weight: d.weight,
      height: d.height,
      goalWeight: d.goalWeight,
      units: d.units,
    });
    if (!d.sex) return { error: "Please choose a sex so we can estimate energy needs." };
    if (err) return { error: err };
    if (!d.age || !d.weight || !d.height || !d.goalWeight) return { error: "Please fill in age, sex, height, weight, and a goal." };
    const src = withPaceDefaults(d);
    try {
      const t = C.computeTargets(paceInput(src));
      t.weeklyDisplay = t.units === "metric" ? C.round1(C.lbToKg(t.weeklyLb)) : t.weeklyLb;
      t.weeklyDisplayLb = t.weeklyLb;
      d.weeklyLb = t.weeklyLb;
      d.goalWeeks = t.goalWeeks;
      d.goalDate = t.goalDate;
      if (!d.paceMode) d.paceMode = "timeframe";
      return t;
    } catch (e) {
      return { error: "Could not compute targets. Check the numbers." };
    }
  }
  function bindOnboarding() {
    document.querySelectorAll("[data-onb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-onb");
        if (act === "units") {
          readOnb();
          convertDraftUnits(onb.draft, btn.getAttribute("data-u"));
          render();
          return;
        }
        if (act === "pace-weeks") {
          readOnb();
          applyPaceTo(onb.draft, "weeks", btn.getAttribute("data-weeks"));
          render();
          return;
        }
        if (act === "pace-intensity") {
          readOnb();
          applyPaceTo(onb.draft, "intensity", btn.getAttribute("data-id"));
          render();
          return;
        }
        if (act === "recommended") {
          readOnb();
          applyPaceTo(onb.draft, "recommended");
          render();
          return;
        }
        if (act === "back") {
          readOnb();
          onb.step = Math.max(0, onb.step - 1);
          render();
          return;
        }
        if (act === "next") {
          readOnb();
          if (onb.step === 1) {
            if (!onb.draft.sex) {
              toast("Age, sex, height, and weight help us estimate energy.");
              return;
            }
            const err1 = C.validateStats({
              age: onb.draft.age,
              weight: onb.draft.weight,
              height: onb.draft.height,
              units: onb.draft.units,
            });
            if (err1) {
              toast(err1);
              return;
            }
          }
          if (onb.step === 2) {
            if (!onb.draft.goalWeight) {
              toast("Add a goal weight — even a small one.");
              return;
            }
            const err2 = C.validateStats({
              age: onb.draft.age,
              weight: onb.draft.weight,
              height: onb.draft.height,
              goalWeight: onb.draft.goalWeight,
              units: onb.draft.units,
            });
            if (err2) {
              toast(err2);
              return;
            }
          }
          onb.step++;
          render();
          return;
        }
        if (act === "finish") {
          readOnb();
          const t = previewTargets();
          if (t.error) {
            toast(t.error);
            return;
          }
          const d = onb.draft;
          state.profile = {
            age: Number(d.age),
            sex: d.sex,
            units: d.units,
            weight: Number(d.weight),
            height: Number(d.height),
            goalWeight: Number(d.goalWeight),
            activity: d.activity,
            weeklyLb: t.weeklyLb,
            goalWeeks: t.goalWeeks || d.goalWeeks || "",
            goalDate: t.goalDate || d.goalDate || "",
            intensity: t.intensity || d.intensity || "",
            paceMode: d.paceMode || "timeframe",
            manualCalories: false,
            manualMacros: false,
            startedOn: C.localISODate(),
          };
          const first = {
            date: C.localISODate(),
            weight: Number(d.weight),
          };
          state.weights = [first];
          state.plan = buildPlan(C.localISODate(), t.weightLb);
          saveState();
          tab = "today";
          if (rootCloud() && !rootCloud().isSignedIn() && !(state.settings && state.settings.dismissedSyncNudge)) {
            syncNudge = true;
          }
          toast("Welcome. Your journal starts today.");
        }
      });
    });
    const dateEl = document.getElementById("o-goal-date");
    if (dateEl) {
      dateEl.addEventListener("change", () => {
        readOnb();
        if (dateEl.value === onb.draft.goalDate) return;
        applyPaceTo(onb.draft, "date", dateEl.value);
        render();
      });
    }
    const goalEl = document.getElementById("o-goal");
    if (goalEl) {
      goalEl.addEventListener("change", () => {
        readOnb();
        render();
      });
    }
    const actEl = document.getElementById("o-activity");
    if (actEl) {
      actEl.addEventListener("change", () => {
        readOnb();
        render();
      });
    }
  }

  /* ---------- Sheets ---------- */
  function captureSheet() {
    if (!sheet) return null;
    const copy = Object.assign({}, sheet);
    const mealEl = document.getElementById("s-meal");
    if (mealEl) copy.meal = mealEl.value;
    const qEl = document.getElementById("sheet-q");
    if (qEl) copy.q = qEl.value;
    const codeEl = document.getElementById("barcode-manual");
    if (codeEl) copy.code = codeEl.value;
    return copy;
  }
  function pushSheetHistory() {
    try {
      sheetHist += 1;
      history.pushState({ ppSheet: sheetHist, ppType: sheet && sheet.type }, "", location.href);
    } catch (err) {
      sheetHist = Math.max(0, sheetHist - 1);
    }
  }
  function dropSheetHistory() {
    const n = sheetHist;
    sheetHist = 0;
    if (n > 0) {
      ignorePop += 1;
      try {
        history.go(-n);
      } catch (err) {
        ignorePop = Math.max(0, ignorePop - 1);
      }
    }
  }
  function dismissSheet() {
    stopBarcodeScan();
    sheet = null;
    sheetStack = [];
    dropSheetHistory();
  }
  function openSheet(next) {
    stopBarcodeScan();
    sheetStack = [];
    sheet = next;
    if (sheetHist === 0) pushSheetHistory();
    render();
  }
  function advanceSheet(next) {
    stopBarcodeScan();
    const prev = captureSheet();
    if (prev) sheetStack.push(prev);
    sheet = next;
    pushSheetHistory();
    render();
  }
  function showSheet(next) {
    if (!next) {
      dismissSheet();
      render();
      return;
    }
    if (sheet) advanceSheet(next);
    else openSheet(next);
  }
  function goSheetBack() {
    stopBarcodeScan();
    if (sheetStack.length) sheet = sheetStack.pop();
    else sheet = null;
    render();
  }
  function requestSheetBack() {
    if (sheetHist > 0) {
      try {
        history.back();
        return;
      } catch (err) {}
    }
    if (sheetHist > 0) sheetHist -= 1;
    goSheetBack();
  }
  function onSheetPopState() {
    if (ignorePop > 0) {
      ignorePop -= 1;
      return;
    }
    if (sheetHist > 0) sheetHist -= 1;
    if (sheet) goSheetBack();
  }
  window.addEventListener("popstate", onSheetPopState);

  function sheetBackBtn() {
    return (
      '<button type="button" class="sheet-back" data-act="sheet-back" aria-label="Back">' +
      ICONS.back +
      "<span>Back</span></button>"
    );
  }
  function renderSheet() {
    const s = sheet;
    let inner = '<div class="sheet-handle"></div>' + sheetBackBtn();
    if (s.type === "log-food") inner += sheetLogFood();
    else if (s.type === "barcode") inner += sheetBarcode();
    else if (s.type === "log-amount") inner += sheetLogAmount();
    else if (s.type === "edit-entry") inner += sheetEditEntry();
    else if (s.type === "food-detail") inner += sheetFoodDetail();
    else if (s.type === "add-custom") inner += sheetAddCustom();
    else if (s.type === "import-foods") inner += sheetImportFoods();
    else if (s.type === "recipe-edit") inner += sheetRecipeEdit();
    else if (s.type === "log-recipe") inner += sheetLogRecipe();
    else if (s.type === "suggest-detail") inner += sheetSuggestDetail();
    else if (s.type === "weigh-in") inner += sheetWeighIn();
    else if (s.type === "gym-swap") inner += (ensureGymUI() ? ensureGymUI().renderSwapSheet() : "<h2>Swap</h2>");
    else if (s.type === "gym-form") inner += (ensureGymUI() && ensureGymUI().renderFormSheet ? ensureGymUI().renderFormSheet() : "<h2>Form</h2>");
    else if (s.type === "sign-in") inner += sheetSignIn();
    else if (s.type === "paywall-signin") inner += sheetPaywallSignIn();
    else if (s.type === "sync-conflict") inner += sheetSyncConflict();
    else if (s.type === "voice") inner += sheetVoice();
    else if (s.type === "photo") inner += sheetPhoto();
    else inner += "<h2>Hmm</h2><p>Something went missing.</p>";
    return '<div class="backdrop" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true">' + inner + "</div>";
  }
  function mealSelect(current) {
    return (
      '<label class="field">Meal<select id="s-meal">' +
      MEALS.map((m) => '<option value="' + m.id + '"' + (current === m.id ? " selected" : "") + ">" + m.label + "</option>").join("") +
      "</select></label>"
    );
  }
  function sheetLogFood() {
    const q = sQuery();
    let html = "<h2>Log a food</h2>" + mealSelect(sheet.meal || "breakfast");
    html += '<div class="search-box" style="margin-top:10px">' + ICONS.search + '<input type="search" id="sheet-q" placeholder="Search foods" value="' + esc(q) + '" autocomplete="off">';
    html += '<button type="button" class="icon-btn sm" data-act="open-barcode" aria-label="Scan or enter a barcode">' + ICONS.barcode + "</button></div>";
    html += filterChipsHtml();
    html += '<div id="sheet-results">';
    html += sheetFoodResultsHtml(q);
    html += "</div>";
    html += '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="add-custom">Add a custom food</button>';
    return html;
  }
  function sQuery() {
    return sheet.q != null ? sheet.q : foodsQuery;
  }
  function sheetBarcode() {
    const scan = window.PPScan || {};
    const canCam = scan.canUseCamera ? scan.canUseCamera() : !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    let html = "<h2>Barcode</h2>";
    html += '<p class="hint" style="margin-top:0">Scan a grocery barcode, take a photo of it, or type the number. We’ll look it up in the built-in list, or on Open Food Facts if you have a connection.</p>';
    if (canCam) {
      html += '<div class="scan-wrap" id="scan-wrap"><video id="barcode-video" playsinline webkit-playsinline autoplay muted></video>';
      html += '<p class="tiny muted" id="scan-status">' + esc((sheet && sheet.scanStatus) || "Point the camera at the barcode.") + "</p></div>";
      html += '<button type="button" class="btn btn-ghost btn-block" data-act="start-camera" id="start-camera-btn">Start camera</button>';
    } else {
      html += '<p class="note">This browser can’t open a live camera. Take a photo of the barcode, or type the number under it.</p>';
    }
    html += '<label class="btn btn-primary btn-block" style="margin-top:8px">Take a photo of the barcode<input type="file" id="barcode-photo" accept="image/*" capture="environment" hidden></label>';
    html += '<label class="btn btn-ghost btn-block">Choose a photo<input type="file" id="barcode-photo-pick" accept="image/*" hidden></label>';
    html += '<label class="field">Barcode number<input id="barcode-manual" inputmode="numeric" pattern="[0-9]*" placeholder="e.g. 012000161519" value="' + esc((sheet && sheet.code) || "") + '"></label>';
    html += '<button class="btn btn-primary btn-block" data-act="lookup-barcode">Look up barcode</button>';
    if (sheet && sheet.barcodeError) {
      html += '<p class="note" style="margin-top:10px">' + esc(sheet.barcodeError) + "</p>";
      if (sheet.code) {
        html += '<button type="button" class="btn btn-primary btn-block" data-act="barcode-manual-food">Enter this food yourself</button>';
        html += '<p class="hint">We’ll save barcode ' + esc(sheet.code) + " with it, so the next scan finds your entry.</p>";
      }
    }
    return html;
  }
  function sheetLogAmount() {
    const f = findFood(sheet.foodId) || sheet.food;
    if (!f) return "<h2>Food missing</h2>";
    const portions = f.portions || [];
    let html = "<h2>" + esc(displayName(f.name)) + "</h2>";
    if (f.brand) html += '<p class="soft" style="margin:0 0 6px">' + esc(f.brand) + " " + kindBadgeHtml(f) + "</p>";
    else html += '<p class="soft" style="margin:0 0 6px">' + kindBadgeHtml(f) + "</p>";
    html += '<p class="hint" style="margin-top:0">Per 100 g: ' + fmtKcal(f.kcal) + " kcal · " + fmtG(f.protein) + "P · " + fmtG(f.carbs) + "C · " + fmtG(f.fat) + "F</p>";
    const serveLine = window.PPCatalog && window.PPCatalog.servingMacros ? window.PPCatalog.servingMacros(f) : null;
    if (serveLine && serveLine.grams && Math.abs(serveLine.grams - 100) > 0.5) {
      html += '<p class="hint" style="margin-top:4px">Per serving (' + esc(serveLine.label) + ", " + fmtG(serveLine.grams) + " g): " + fmtKcal(serveLine.kcal) + " kcal · " + fmtG(serveLine.protein) + "P · " + fmtG(serveLine.carbs) + "C · " + fmtG(serveLine.fat) + "F</p>";
    }
    html += '<p class="tiny muted">Change the serving below before you log. Macros follow the grams.</p>';
    const srcAmt = foodSourceLabel(f);
    if (srcAmt) html += '<p class="tiny muted">' + srcAmt + "</p>";
    html += mealSelect(sheet.meal || "breakfast");
    html += '<label class="field">Portion<select id="s-portion">';
    const pre = Number(sheet.prefillGrams) > 0 ? Number(sheet.prefillGrams) : 0;
    let selIdx = portions.length ? 0 : -1;
    let selCustom = false;
    let sel100 = !portions.length;
    if (pre) {
      const hit = portions.findIndex((p) => Math.abs(Number(p.grams) - pre) < 0.05);
      if (hit >= 0) selIdx = hit;
      else if (Math.abs(pre - 100) < 0.05) {
        selIdx = -1;
        sel100 = true;
      } else {
        selIdx = -1;
        sel100 = false;
        selCustom = true;
      }
    }
    html += '<option value="100" data-grams="100"' + (sel100 && !selCustom ? " selected" : "") + ">100 g</option>";
    portions.forEach((p, i) => {
      html += '<option value="p' + i + '" data-grams="' + p.grams + '"' + (i === selIdx ? " selected" : "") + ">" + esc(p.name) + " (" + fmtG(p.grams) + " g)</option>";
    });
    html += '<option value="custom"' + (selCustom ? " selected" : "") + ">Custom grams…</option></select></label>";
    const gramsVal = pre || (portions[0] ? portions[0].grams : 100);
    html += '<div class="grid-2"><label class="field">Quantity<input id="s-qty" type="number" inputmode="decimal" value="1"></label>';
    html += '<label class="field">Grams<input id="s-grams" type="number" inputmode="decimal" value="' + gramsVal + '"></label></div>';
    html += '<label class="field">Time<input id="s-time" type="time" value="' + (sheet.time || nowTime()) + '"></label>';
    html += '<label class="field">Note <span class="muted">(optional)</span><input id="s-note" type="text" placeholder="Tasted great, leftovers…"></label>';
    html += '<div class="card" id="s-preview" style="margin:12px 0"></div>';
    html += '<button class="btn btn-primary btn-block" data-act="confirm-log">Add to journal</button>';
    return html;
  }
  function sheetEditEntry() {
    const found = findEntry(sheet.day, sheet.meal, sheet.id);
    if (!found) return "<h2>That entry is gone</h2>";
    const e = found.entry;
    let html = "<h2>Edit entry</h2><p class=\"soft\" style=\"margin-top:0\">" + esc(displayName(e.name)) + "</p>";
    html += mealSelect(sheet.meal || e.meal);
    html += '<div class="grid-2"><label class="field">Grams<input id="s-grams" type="number" inputmode="decimal" value="' + esc(e.grams || "") + '"></label>';
    html += '<label class="field">Time<input id="s-time" type="time" value="' + esc(e.time || "") + '"></label></div>';
    html += '<label class="field">Portion name<input id="s-portion-name" type="text" value="' + esc(e.portionName || "") + '"></label>';
    html += '<label class="field">Note<input id="s-note" type="text" value="' + esc(e.note || "") + '" placeholder="How this meal felt"></label>';
    if (e.kind !== "recipe" && e.foodId && findFood(e.foodId)) {
      html += '<p class="hint">Macros update from the food database when you change grams.</p>';
    } else {
      html += '<div class="grid-2">';
      html += field("kcal", "s-kcal", C.round0(e.kcal), "number");
      html += field("Protein", "s-pro", C.round1(e.protein), "number");
      html += field("Carbs", "s-carb", C.round1(e.carbs), "number");
      html += field("Fat", "s-fat", C.round1(e.fat), "number");
      html += "</div>";
    }
    html += '<button class="btn btn-primary btn-block" data-act="save-entry">Save changes</button>';
    html += '<div class="btn-row" style="margin-top:10px"><button class="btn btn-ghost" data-act="relog-entry">Re-log to today</button>';
    html += '<button class="btn btn-danger" data-act="delete-entry">Delete</button></div>';
    return html;
  }
  function foodSourceLabel(f) {
    const src = (f && f.source) || "";
    if (src === "openfoodfacts") return "Source: Open Food Facts (ODbL). Values are per 100 g as published.";
    if (src === "usda-branded") return "Source: USDA FoodData Central Branded Foods (public domain).";
    if (src === "usda-fndds") return "Source: USDA FNDDS 2021-2023 survey foods (public domain).";
    if (src === "usda-sr" || src === "usda" || (!src && !f.custom && f.id && (String(f.id).charAt(0) === "s" || String(f.id).charAt(0) === "f"))) {
      return "Source: USDA FoodData Central (public domain).";
    }
    if (f && f.custom) return "This is one of your custom foods.";
    return "";
  }
  function sheetFoodDetail() {
    const f = findFood(sheet.foodId);
    if (!f) return "<h2>Not found</h2>";
    let html = "<h2>" + esc(displayName(f.name)) + "</h2>";
    if (f.brand) html += '<p class="soft" style="margin-top:0">' + esc(f.brand) + " " + kindBadgeHtml(f) + "</p>";
    else html += '<p class="soft" style="margin-top:0">' + kindBadgeHtml(f) + "</p>";
    html += '<p class="soft">' + fmtKcal(f.kcal) + " kcal · " + fmtG(f.protein) + "P · " + fmtG(f.carbs) + "C · " + fmtG(f.fat) + "F per 100 g</p>";
    const src = foodSourceLabel(f);
    if (src) html += '<p class="tiny muted">' + src + "</p>";
    if (f.portions && f.portions.length) {
      html += "<h3 class=\"tiny muted\" style=\"margin:12px 0 4px\">Household portions</h3>";
      f.portions.forEach((p) => {
        const m = C.macrosForGrams(f, p.grams);
        html += '<div class="entry"><div><div class="name">' + esc(p.name) + '</div><div class="meta">' + fmtG(p.grams) + " g</div></div><div class=\"kcal\">" + fmtKcal(m.kcal) + "</div></div>";
      });
    }
    html += '<button class="btn btn-primary btn-block" data-act="pick-food" data-id="' + esc(f.id) + '">Log this food</button>';
    if (f.custom) {
      html += '<button class="btn btn-ghost btn-block" data-act="edit-custom" data-id="' + esc(f.id) + '">Edit food</button>';
      html += '<button class="btn btn-danger btn-block" data-act="delete-custom" data-id="' + esc(f.id) + '">Remove custom food</button>';
    }
    return html;
  }
  function sheetAddCustom() {
    const existing = sheet.foodId ? (state.customFoods || []).find((f) => f.id === sheet.foodId) : null;
    const partial = (!existing && sheet.partial) || {};
    const serving = existing && existing.portions && existing.portions[0]
      ? existing.portions[0]
      : { name: partial.servingName || "1 serving", grams: partial.servingGrams || 100 };
    const per = existing ? Number(serving.grams) / 100 : (partial.kcal != null ? Number(serving.grams) / 100 : 1);
    const fromPart = (n) => (n == null || !isFinite(Number(n)) ? "" : C.round1(Number(n) * per));
    const kcal = existing ? C.round0(existing.kcal * (Number(serving.grams) / 100)) : fromPart(partial.kcal);
    const pro = existing ? C.round1(existing.protein * (Number(serving.grams) / 100)) : fromPart(partial.protein);
    const carb = existing ? C.round1(existing.carbs * (Number(serving.grams) / 100)) : fromPart(partial.carbs);
    const fat = existing ? C.round1(existing.fat * (Number(serving.grams) / 100)) : fromPart(partial.fat);
    const barcode = (sheet && sheet.barcode) || (existing && existing.barcode) || (partial.barcode || "");
    let intro = "Enter values for one serving. We’ll store them per 100 g so portions stay consistent.";
    if (!existing && barcode) intro = "Barcode " + barcode + " wasn’t ready to log from Open Food Facts. Enter the name and the numbers on the package. We’ll keep the barcode so the next scan finds it.";
    return (
      "<h2>" + (existing ? "Edit custom food" : "Custom food") + "</h2><p class=\"hint\" style=\"margin-top:0\">" + esc(intro) + "</p>" +
      (barcode ? '<p class="tiny muted">Barcode ' + esc(barcode) + "</p>" : "") +
      '<label class="field">Name<input id="c-name" placeholder="Sunday chili" value="' + esc(existing ? existing.name : partial.name || "") + '"></label>' +
      '<div class="grid-2"><label class="field">Serving name<input id="c-sname" placeholder="1 bowl" value="' + esc(serving.name || "1 serving") + '"></label>' +
      '<label class="field">Serving grams<input id="c-grams" type="number" inputmode="decimal" value="' + esc(serving.grams || 100) + '"></label></div>' +
      '<div class="grid-2">' +
      field("kcal", "c-kcal", kcal, "number") +
      field("Protein (g)", "c-pro", pro, "number") +
      field("Carbs (g)", "c-carb", carb, "number") +
      field("Fat (g)", "c-fat", fat, "number") +
      "</div>" +
      '<button class="btn btn-primary btn-block" data-act="save-custom">' + (existing ? "Save changes" : "Save food") + "</button>"
    );
  }
  function sheetImportFoods() {
    return (
      "<h2>Import foods</h2><p class=\"hint\" style=\"margin-top:0\">CSV or JSON with columns <code>name,serving_name,serving_grams,kcal,protein,carbs,fat</code>. Values are for that serving, not per 100 g.</p>" +
      '<a class="btn btn-ghost btn-block" href="./data/import-template.csv" download="prep-progress-foods-template.csv">Download CSV template</a>' +
      '<label class="btn btn-primary btn-block" style="margin-top:10px">Choose a file<input type="file" id="import-foods-file" accept=".csv,.json,text/csv,application/json" hidden></label>'
    );
  }
  function sheetRecipeEdit() {
    const r = sheet.recipe || { name: "", servings: 4, items: [] };
    let html = "<h2>" + (r.id ? "Edit recipe" : "New recipe") + "</h2>";
    html += '<label class="field">Name<input id="r-name" value="' + esc(r.name) + '" placeholder="Chicken burrito bowls"></label>';
    html += '<label class="field">Number of servings<input id="r-servings" type="number" inputmode="decimal" value="' + esc(r.servings || 4) + '"></label>';
    html += "<h3 class=\"tiny\" style=\"margin:12px 0 6px\">Ingredients</h3>";
    (r.items || []).forEach((it, i) => {
      html +=
        '<div class="entry"><div><div class="name">' +
        esc(it.name) +
        '</div><div class="meta">' +
        fmtG(it.grams) +
        " g · " +
        fmtKcal(it.kcal) +
        ' kcal</div></div><button class="del" data-act="r-del" data-i="' +
        i +
        '">×</button></div>';
    });
    html += '<div class="search-box">' + ICONS.search + '<input type="search" id="sheet-q" placeholder="Add a food…" value="' + esc(sheet.q || "") + '" autocomplete="off"></div>';
    html += '<div id="sheet-results">';
    if (sheet.q) {
      html += searchFoods(sheet.q, 12)
        .map((f) => '<button class="food-row" data-act="r-add" data-id="' + esc(f.id) + '"><div class="name">' + esc(displayName(f.name)) + "</div></button>")
        .join("");
    }
    html += "</div>";
    if (sheet.adding) {
      const f = findFood(sheet.adding);
      if (f) {
        html += '<div class="note">Add ' + esc(displayName(f.name)) + ' · grams <input id="r-grams" type="number" value="' + (f.portions && f.portions[0] ? f.portions[0].grams : 100) + '" style="width:90px;min-height:40px;display:inline-block"> <button class="btn btn-primary" data-act="r-add-confirm" data-id="' + f.id + '">Add</button></div>';
      }
    }
    const per = C.recipePerServing(r.items || [], Number(r.servings));
    if (per.invalid) html += '<div class="note">Enter a serving count greater than zero.</div>';
    html += '<p class="soft">Per serving: ' + fmtKcal(per.kcal) + " kcal · " + fmtG(per.protein) + "P · " + fmtG(per.carbs) + "C · " + fmtG(per.fat) + "F</p>";
    html += '<button class="btn btn-primary btn-block" data-act="save-recipe">Save recipe</button>';
    if (r.id) html += '<button class="btn btn-danger btn-block" data-act="delete-recipe">Delete recipe</button>';
    return html;
  }
  function sheetLogRecipe() {
    const r = (state.recipes || []).find((x) => x.id === sheet.recipeId);
    if (!r) return "<h2>Recipe missing</h2>";
    const per = C.recipePerServing(r.items || [], r.servings || 1);
    let html = "<h2>Log " + esc(r.name) + "</h2>";
    html += '<p class="hint">' + fmtKcal(per.kcal) + " kcal per serving</p>";
    html += mealSelect(sheet.meal || "lunch");
    html += '<label class="field">Servings<input id="s-qty" type="number" inputmode="decimal" value="' + esc(sheet.qty || 1) + '"></label>';
    html += '<label class="field">Time<input id="s-time" type="time" value="' + nowTime() + '"></label>';
    html += '<label class="field">Note <span class="muted">(optional)</span><input id="s-note" type="text"></label>';
    html += '<button class="btn btn-primary btn-block" data-act="confirm-log-recipe">Add to journal</button>';
    return html;
  }
  function sheetWeighIn() {
    const unit = unitLabel("w");
    const last = lastItem((state.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date)));
    return (
      "<h2>Weigh-in</h2>" +
      '<label class="field">Date<input id="w-date" type="date" value="' +
      C.localISODate() +
      '"></label>' +
      '<label class="field">Weight (' +
      unit +
      ')<input id="w-weight" type="number" inputmode="decimal" value="' +
      esc(last ? last.weight : state.profile.weight) +
      '"></label>' +
      '<button class="btn btn-primary btn-block" data-act="save-weight">Save</button>'
    );
  }

  function findEntry(day, meal, id) {
    const d = getDay(day);
    const list = d[meal] || [];
    const i = list.findIndex((e) => e.id === id);
    if (i < 0) return null;
    return { day: d, list, index: i, entry: list[i] };
  }
  function entryFromFood(food, grams, extra) {
    const m = C.macrosForGrams(food, grams);
    return Object.assign(
      {
        id: uid("e"),
        foodId: food.id,
        name: food.name,
        grams: C.round1(grams),
        kcal: m.kcal,
        protein: m.protein,
        carbs: m.carbs,
        fat: m.fat,
        kind: "food",
        time: nowTime(),
        note: "",
      },
      extra || {}
    );
  }
  function addEntry(iso, meal, entry) {
    const d = dayLog(iso);
    entry.meal = meal;
    if (!entry.time) entry.time = nowTime();
    if (!entry.loggedAt) entry.loggedAt = new Date().toISOString();
    d[meal].push(entry);
    saveState();
  }
  function cloneEntry(e) {
    const copy = Object.assign({}, e, { id: uid("e"), time: nowTime(), loggedAt: new Date().toISOString() });
    return copy;
  }
  function relogEntry(e, meal, toDay) {
    addEntry(toDay || C.localISODate(), meal || e.meal, cloneEntry(e));
    toast("Re-logged to " + ((toDay || C.localISODate()) === C.localISODate() ? "today" : prettyDate(toDay)));
  }
  function relogMeal(fromDay, meal, toDay) {
    const items = (getDay(fromDay)[meal] || []).map(cloneEntry);
    if (!items.length) {
      toast("Nothing in that meal to re-log.");
      return;
    }
    items.forEach((e) => addEntry(toDay || C.localISODate(), meal, e));
    toast("Re-logged " + mealLabel(meal).toLowerCase() + " (" + items.length + ")");
  }

  /* ---------- Export ---------- */
  function csvEscape(v) {
    const s = v == null ? "" : String(v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function toCSV(rows) {
    return rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
  }
  function journalCSV() {
    const header = ["date", "time", "meal", "food", "portion", "grams", "kcal", "protein", "carbs", "fat", "entry_note", "day_note", "hunger", "mood", "felt"];
    const rows = [header];
    Object.keys(state.logs)
      .sort()
      .forEach((date) => {
        const d = migrateDay(state.logs[date]);
        const entries = MEALS.flatMap((m) => (d[m.id] || []).map((e) => Object.assign({ meal: e.meal || m.id }, e)));
        entries.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
        if (!entries.length && (d.note || d.hunger || d.mood || d.felt)) {
          rows.push([date, "", "", "", "", "", "", "", "", "", "", d.note || "", d.hunger || "", d.mood || "", d.felt || ""]);
        }
        entries.forEach((e) => {
          rows.push([
            date,
            e.time || "",
            e.meal || "",
            e.name || "",
            e.portionName || "",
            e.grams || "",
            C.round1(e.kcal),
            C.round1(e.protein),
            C.round1(e.carbs),
            C.round1(e.fat),
            e.note || "",
            d.note || "",
            d.hunger || "",
            d.mood || "",
            d.felt || "",
          ]);
        });
      });
    return toCSV(rows);
  }
  function sheetSignIn() {
    const s = sheet;
    const step = s.step || "email";
    let html = "<h2>Sign in with email</h2>";
    if (s.error) html += '<div class="note">' + esc(s.error) + "</div>";
    if (step === "email") {
      html += '<p class="hint" style="margin-top:0">We’ll email a sign-in link. Open it on this phone to connect your backup.</p>';
      html += iphoneSignInNote();
      html += '<label class="field">Email<input id="auth-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc(s.email || "") + '"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="send-otp"' + (authBusy ? " disabled" : "") + ">" + (authBusy ? "Sending…" : "Email me a sign-in link") + "</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="signin-code">Have a code?</button>';
    } else if (step === "check") {
      html += '<p class="soft">Check your email and tap the link on this phone. We sent it to <strong>' + esc(s.email) + "</strong>.</p>";
      html += iphoneSignInNote();
      html += '<button class="btn btn-ghost btn-block" data-act="send-otp"' + (authBusy ? " disabled" : "") + ">" + (authBusy ? "Sending…" : "Resend link") + "</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="signin-code">Have a code?</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="signin-email">Use a different email</button>';
    } else if (step === "password") {
      html += '<p class="hint" style="margin-top:0">Create an account or sign in with email and password. Magic link still works if you prefer.</p>';
      html += '<label class="field">Email<input id="auth-email" type="email" inputmode="email" autocomplete="email" value="' + esc(s.email || "") + '"></label>';
      html += '<label class="field">Password<input id="auth-password" type="password" autocomplete="current-password"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="password-signin"' + (authBusy ? " disabled" : "") + ">" + (authBusy ? "Signing in…" : "Sign in") + "</button>";
      html += '<button class="btn btn-outline btn-block" data-act="password-signup"' + (authBusy ? " disabled" : "") + ">Create account</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="signin-email">Use a magic link instead</button>';
    } else {
      html += '<p class="hint" style="margin-top:0">If your email includes a 6-digit code, enter it here. Default emails only have a link — that’s okay, use the link instead.</p>';
      html += '<label class="field">Code<input id="auth-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" pattern="[0-9]*" placeholder="123456"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="verify-otp"' + (authBusy ? " disabled" : "") + ">" + (authBusy ? "Checking…" : "Verify code") + "</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="signin-check">Back to the email link</button>';
      html += '<button class="btn btn-ghost btn-block" data-act="signin-email">Use a different email</button>';
    }
    if (step !== "password") html += '<button class="btn btn-outline btn-block" data-act="signin-password">Use email and password</button>';
    html += '<p class="disclaimer" style="margin-top:14px">Optional. Your journal already lives on this phone, even if you skip this.</p>';
    return html;
  }

  function sheetPaywallSignIn() {
    const s = sheet || {};
    const step = s.step || "otp";
    const wait = otpCooldownLeft();
    let html = "<h2>Sign in</h2>";
    html += '<p class="hint" style="margin-top:0">Use the email for an account that already has access. We’ll send a 6-digit code.</p>';
    if (s.error) html += '<div class="note" id="paywall-signin-error">' + esc(s.error) + "</div>";
    if (step === "password") {
      html += '<label class="field">Email<input id="paywall-email" type="email" inputmode="email" autocomplete="email" value="' + esc(s.email || paywallAuth.email || "") + '"></label>';
      html += '<label class="field">Password<input id="paywall-password" type="password" autocomplete="current-password" value="' + esc(paywallAuth.password || "") + '"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="paywall-signin"' + (authBusy || paywallAuth.busy ? " disabled" : "") + ">" + (authBusy || paywallAuth.busy ? "Signing in…" : "Sign in") + "</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="paywall-otp">Use a 6-digit email code</button>';
    } else if (step === "otp-code") {
      html += '<p class="soft">Enter the 6-digit code sent to <strong>' + esc(s.email || "") + "</strong>.</p>";
      html += '<label class="field">Code<input id="auth-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" pattern="[0-9]*" placeholder="123456"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="paywall-verify-otp"' + (authBusy ? " disabled" : "") + ">" + (authBusy ? "Checking…" : "Verify code") + "</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="paywall-send-otp"' + (authBusy || wait ? " disabled" : "") + ">" + (authBusy ? "Sending…" : wait ? "Resend in " + wait + "s" : "Resend code") + "</button>";
      html += '<button class="btn btn-ghost btn-block" data-act="paywall-otp">Use a different email</button>';
      html += '<button class="btn btn-outline btn-block" data-act="paywall-password">Use password instead</button>';
    } else {
      html += '<label class="field">Email<input id="auth-email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" value="' + esc(s.email || paywallAuth.email || "") + '"></label>';
      html += '<button class="btn btn-primary btn-block" data-act="paywall-send-otp"' + (authBusy || wait ? " disabled" : "") + ">" + (authBusy ? "Sending…" : wait ? "Resend in " + wait + "s" : "Email me a 6-digit code") + "</button>";
      html += '<button class="btn btn-outline btn-block" data-act="paywall-password">Use password instead</button>';
    }
    html += '<button class="btn btn-ghost btn-block" data-act="paywall-signin-cancel">Cancel</button>';
    return html;
  }

  function sheetVoice() {
    const s = sheet || {};
    const parsed = s.parsed;
    let html = "<h2>Log by voice</h2>";
    html += '<p class="hint" style="margin-top:0">Say a meal, a set, a weigh-in, or a rest timer. You’ll confirm before anything is saved.</p>';
    if (s.error) html += '<div class="note">' + esc(s.error) + "</div>";
    html += '<label class="field">What you said<textarea id="voice-text" rows="3" placeholder="two eggs and a slice of toast for breakfast">' + esc(s.text || "") + "</textarea></label>";
    html += '<div class="btn-row"><button class="btn btn-primary" data-act="voice-listen"' + (s.busy ? " disabled" : "") + ">" + (s.busy ? "Listening…" : "Mic") + "</button>";
    html += '<button class="btn btn-outline" data-act="voice-parse">Preview</button></div>';
    if (!(window.PPNative && window.PPNative.speechAvailable())) {
      html += '<p class="note">This browser can’t hear speech. Type the same phrase and tap Preview.</p>';
    }
    if (parsed) html += voicePreviewHtml(parsed);
    return html;
  }

  function voicePreviewHtml(parsed) {
    let html = '<div class="card" style="margin-top:12px"><h2>Confirm</h2>';
    if (parsed.source === "ai") html += '<p class="tiny muted">AI estimate — edit anything that looks off.</p>';
    if (parsed.kind === "food") {
      html += mealSelect(parsed.meal || "snack");
      (parsed.items || []).forEach((it, i) => {
        html += '<div class="voice-item"><label class="field">Food<input class="voice-food" data-i="' + i + '" value="' + esc(it.name) + '"></label>';
        html += '<label class="field">Grams<input class="voice-grams" data-i="' + i + '" type="number" inputmode="decimal" value="' + esc(it.grams) + '"></label>';
        html += '<p class="tiny muted">' + (it.matched ? "Matched the offline food list." : "No exact match — edit the name or grams.") + "</p></div>";
      });
    } else if (parsed.kind === "set") {
      html += '<label class="field">Exercise<input id="voice-ex" value="' + esc(parsed.exerciseName || "") + '"></label>';
      html += '<div class="grid-2"><label class="field">Weight<input id="voice-w" type="number" inputmode="decimal" value="' + esc(parsed.weight) + '"></label>';
      html += '<label class="field">Reps<input id="voice-r" type="number" inputmode="numeric" value="' + esc(parsed.reps) + '"></label></div>';
    } else if (parsed.kind === "weight") {
      html += '<label class="field">Weight<input id="voice-weight" type="number" inputmode="decimal" value="' + esc(parsed.weight) + '"></label>';
    } else if (parsed.kind === "rest") {
      html += '<label class="field">Seconds<input id="voice-rest" type="number" inputmode="numeric" value="' + esc(parsed.seconds) + '"></label>';
    } else if (parsed.kind === "mat") {
      html += '<p class="soft">Mat session · ' + esc(parsed.sessionKind) + " · " + parsed.durationMin + " min · " + parsed.rounds + " rounds</p>";
    } else {
      html += '<p class="soft">Couldn’t tell what to log. Edit the text and preview again.</p>';
    }
    if (parsed.kind !== "unknown") html += '<button class="btn btn-primary btn-block" data-act="voice-save">Save</button>';
    html += "</div>";
    return html;
  }

  function sheetPhoto() {
    const s = sheet || {};
    const access = geminiAccess();
    let html = "<h2>Log by photo</h2>";
    html += '<p class="hint" style="margin-top:0">Meal photos estimate foods and macros. Label photos read serving size. Workout photos turn a board into sets. Barcode scanning stays on Log a food.</p>';
    html += '<div class="chip-wrap">';
    [["meal", "Meal"], ["label", "Nutrition label"], ["workout", "Workout"]].forEach((pair) => {
      html += '<button type="button" class="chip' + ((s.kind || "meal") === pair[0] ? " on" : "") + '" data-act="photo-kind" data-k="' + pair[0] + '">' + pair[1] + "</button>";
    });
    html += "</div>";
    if (!access.key) {
      html += '<div class="note">Photo estimates need a Google AI Studio key. Add one in You → Meal ideas. Built-in logging still works offline.</div>';
    }
    if (s.error) html += '<div class="note">' + esc(s.error) + "</div>";
    html += '<label class="btn btn-primary btn-block" style="margin-top:10px">Take a photo<input type="file" id="photo-capture" accept="image/*" capture="environment" hidden></label>';
    html += '<label class="btn btn-ghost btn-block">Choose a photo<input type="file" id="photo-pick" accept="image/*" hidden></label>';
    if (s.preview) html += '<img class="photo-preview" alt="Selected photo" src="' + s.preview + '">';
    if (s.busy) html += '<p class="soft">Reading the photo…</p>';
    if (s.result) html += photoPreviewHtml(s.result);
    return html;
  }

  function photoPreviewHtml(result) {
    let html = '<div class="card" style="margin-top:12px"><h2>Confirm estimate</h2>';
    html += '<p class="tiny muted">AI estimate — check portions and macros before saving.</p>';
    if (result.kind === "meal") {
      html += mealSelect(result.meal || "snack");
      (result.items || []).forEach((it, i) => {
        html += '<div class="voice-item"><label class="field">Food<input class="photo-food" data-i="' + i + '" value="' + esc(it.name) + '"></label>';
        html += '<div class="grid-2"><label class="field">Grams<input class="photo-grams" data-i="' + i + '" type="number" value="' + esc(it.grams) + '"></label>';
        html += '<label class="field">kcal<input class="photo-kcal" data-i="' + i + '" type="number" value="' + esc(it.kcal) + '"></label></div></div>';
      });
    } else if (result.kind === "label") {
      html += '<label class="field">Name<input id="photo-label-name" value="' + esc(result.name) + '"></label>';
      html += '<label class="field">Serving<input id="photo-label-serv" value="' + esc(result.servingName) + '"></label>';
      html += '<div class="grid-2"><label class="field">Grams<input id="photo-label-g" type="number" value="' + esc(result.servingGrams) + '"></label>';
      html += '<label class="field">kcal<input id="photo-label-k" type="number" value="' + esc(result.kcal) + '"></label></div>';
      html += '<div class="grid-2"><label class="field">Protein<input id="photo-label-p" type="number" value="' + esc(result.protein) + '"></label>';
      html += '<label class="field">Carbs<input id="photo-label-c" type="number" value="' + esc(result.carbs) + '"></label></div>';
      html += '<label class="field">Fat<input id="photo-label-f" type="number" value="' + esc(result.fat) + '"></label>';
    } else if (result.kind === "workout") {
      html += '<label class="field">Workout name<input id="photo-wo-name" value="' + esc(result.name) + '"></label>';
      (result.exercises || []).forEach((ex, i) => {
        const set = (ex.sets && ex.sets[0]) || {};
        html += '<div class="voice-item"><label class="field">Exercise<input class="photo-ex" data-i="' + i + '" value="' + esc(ex.name) + '"></label>';
        html += '<div class="grid-2"><label class="field">Weight<input class="photo-ex-w" data-i="' + i + '" type="number" value="' + esc(set.weight) + '"></label>';
        html += '<label class="field">Reps<input class="photo-ex-r" data-i="' + i + '" type="number" value="' + esc(set.reps) + '"></label></div></div>';
      });
    }
    html += '<button class="btn btn-primary btn-block" data-act="photo-save">Save</button></div>';
    return html;
  }

  function sheetSyncConflict() {
    const s = sheet;
    const fmt = (iso) => {
      if (!iso) return "unknown time";
      try {
        return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
      } catch (err) {
        return String(iso);
      }
    };
    const summarize = (data) => {
      if (!data) return "No copy";
      const logs = data.logs ? Object.keys(data.logs).length : 0;
      const weights = (data.weights && data.weights.length) || 0;
      const recipes = (data.recipes && data.recipes.length) || 0;
      return logs + " journal days · " + weights + " weigh-ins · " + recipes + " recipes";
    };
    let html = "<h2>Two copies of your data</h2>";
    html += '<p class="soft" style="margin-top:0">This phone and your cloud backup both have a journal. Pick which one to keep. After this, the newest save wins automatically.</p>';
    html += '<div class="card" style="margin:10px 0"><div class="muted tiny">This phone</div><p class="soft" style="margin:4px 0 0">' + esc(summarize(s.local)) + '</p><p class="tiny muted">Edited ' + esc(fmt(s.localAt)) + "</p></div>";
    html += '<div class="card"><div class="muted tiny">Cloud</div><p class="soft" style="margin:4px 0 0">' + esc(summarize(s.cloud)) + '</p><p class="tiny muted">Saved ' + esc(fmt(s.cloudAt)) + "</p></div>";
    html += '<button class="btn btn-primary btn-block" data-act="resolve-conflict" data-choice="local">Keep this phone’s data</button>';
    html += '<button class="btn btn-outline btn-block" data-act="resolve-conflict" data-choice="cloud">Use the cloud copy</button>';
    html += '<button class="btn btn-ghost btn-block" data-act="resolve-conflict" data-choice="newest">Use whichever is newer</button>';
    return html;
  }

  function backupJSON() {
    return JSON.stringify(
      {
        app: "Prep & Progress",
        version: 2,
        exportedAt: new Date().toISOString(),
        profile: state.profile,
        logs: state.logs,
        weights: state.weights,
        recipes: state.recipes,
        customFoods: state.customFoods,
        favorites: state.favorites,
        recentsHidden: state.recentsHidden,
        plan: state.plan,
        settings: state.settings,
        achievements: state.achievements,
        gym: state.gym || (window.PPGym ? window.PPGym.emptyGym() : null),
        mealPlan: state.mealPlan || null,
        mealShop: state.mealShop || [],
        partners: state.partners || null,
        progressMeta: state.settings && state.settings.includePhotosInBackup ? state.progressMeta || [] : [],
        tombstones: state.tombstones || {},
      },
      null,
      2
    );
  }
  function isIOS() {
    const ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function downloadFile(name, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain" });
    const go = async () => {
      try {
        const file = new File([blob], name, { type: blob.type || "application/octet-stream" });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: name });
          return "shared";
        }
      } catch (err) {
        if (err && err.name === "AbortError") return "aborted";
      }
      const url = URL.createObjectURL(blob);
      if (isIOS()) {
        const opened = window.open(url, "_blank");
        if (!opened) {
          const a = document.createElement("a");
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener";
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        return "opened";
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return "downloaded";
    };
    return go();
  }
  function importBackup(obj) {
    if (!obj || (obj.app && obj.app !== "Prep & Progress" && !obj.profile && !obj.logs)) {
      throw new Error("This file does not look like a Prep & Progress backup.");
    }
    const next = defaultState();
    next.profile = obj.profile || null;
    next.logs = obj.logs || {};
    next.weights = obj.weights || [];
    next.recipes = obj.recipes || [];
    next.customFoods = obj.customFoods || [];
    next.favorites = obj.favorites || [];
    next.recentsHidden = obj.recentsHidden || {};
    next.plan = obj.plan || null;
    next.settings = Object.assign({ theme: "dark", palette: "midnight" }, obj.settings || {});
    next.achievements = Object.assign({ unlocked: {}, seen: {} }, obj.achievements || {});
    next.gym = window.PPGym ? window.PPGym.migrateGym(obj.gym) : obj.gym || null;
    next.mealPlan = obj.mealPlan || null;
    next.mealShop = obj.mealShop || [];
    next.partners = window.PPPartners ? window.PPPartners.migratePartners(obj.partners) : obj.partners || null;
    next.progressMeta = window.PPProgress ? window.PPProgress.migrateMeta(obj.progressMeta) : obj.progressMeta || [];
    next.tombstones = obj.tombstones || {};
    if (next.gym && window.PPGym) next.gym.prs = window.PPGym.computePrs(next.gym);
    state = next;
    saveState({ immediate: true });
  }
  function importUserFoods(text, filename) {
    let rows = [];
    const trimmed = text.trim();
    if (filename.endsWith(".json") || trimmed.startsWith("{") || trimmed.startsWith("[")) {
      const data = JSON.parse(trimmed);
      const list = Array.isArray(data) ? data : data.foods || [];
      rows = list.map((x) => ({
        name: x.name,
        serving_name: x.serving_name || x.servingName || "1 serving",
        serving_grams: Number(x.serving_grams || x.servingGrams || 100),
        kcal: Number(x.kcal),
        protein: Number(x.protein),
        carbs: Number(x.carbs),
        fat: Number(x.fat),
      }));
    } else {
      const parsed = C.parseCSV(text);
      if (!parsed.length) throw new Error("No rows found.");
      const head = parsed[0].map((h) => h.trim().toLowerCase());
      const idx = (n) => head.indexOf(n);
      const need = ["name", "serving_name", "serving_grams", "kcal", "protein", "carbs", "fat"];
      need.forEach((n) => {
        if (idx(n) < 0) throw new Error("Missing column: " + n);
      });
      rows = parsed.slice(1).map((r) => ({
        name: r[idx("name")],
        serving_name: r[idx("serving_name")],
        serving_grams: Number(r[idx("serving_grams")]),
        kcal: Number(r[idx("kcal")]),
        protein: Number(r[idx("protein")]),
        carbs: Number(r[idx("carbs")]),
        fat: Number(r[idx("fat")]),
      }));
    }
    let added = 0;
    rows.forEach((r) => {
      const name = (r.name || "").trim();
      const grams = Number(r.serving_grams);
      const kcal = Number(r.kcal);
      const protein = Number(r.protein);
      const carbs = Number(r.carbs);
      const fat = Number(r.fat);
      if (!name || !isFinite(grams) || grams <= 0) return;
      if (![kcal, protein, carbs, fat].every((n) => isFinite(n) && n >= 0)) return;
      const per = 100 / grams;
      state.customFoods.push({
        id: uid("c"),
        name: name,
        kcal: C.round1(kcal * per),
        protein: C.round1(protein * per),
        carbs: C.round1(carbs * per),
        fat: C.round1(fat * per),
        portions: [{ name: r.serving_name || "1 serving", grams: C.round1(grams) }],
        custom: true,
      });
      added++;
    });
    saveState();
    return added;
  }

  /* ---------- Events ---------- */
  function bindMain() {
    document.querySelectorAll(".tabbar [data-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        tab = resolveTab(b.getAttribute("data-tab"));
        lastTab = tab;
        writeTabHash(tab === "gym" || tab === "weight" ? primaryTab(tab) : tab);
        try { window.scrollTo(0, 0); } catch (err) {}
        if (tab === "journal") journalCursor = dayISO;
        if (tab === "gym") {
          if (state.gym && state.gym.activeWorkout && gymView === "home") gymView = "live";
          if (!(state.gym && state.gym.activeWorkout) && gymView === "live") gymView = "home";
        }
        if (tab === "coach") coachView = "home";
        if (tab === "foods") loadFoodExtras();
        dismissSheet();
        const boot = window.PPBoot;
        if (boot && boot.ensureForTab) boot.ensureForTab(tab).then(() => render()).catch(() => render());
        render();
      });
    });
    document.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        handleAct(el.getAttribute("data-act"), el, ev);
      });
    });
    const foodsQ = document.getElementById("foods-q");
    if (foodsQ) {
      foodsQ.addEventListener("input", () => {
        foodsQuery = foodsQ.value;
        foodsOnlineStatus = "";
        foodsOnlineError = "";
        const box = document.getElementById("search-results");
        if (box) box.innerHTML = renderFoodResults(foodsQuery);
        bindResults(box);
        foodsQ.focus();
        scheduleOnlineSearch(foodsQuery);
      });
    }
    const sheetMeal = document.getElementById("s-meal");
    if (sheetMeal) {
      sheetMeal.addEventListener("change", () => {
        if (sheet) sheet.meal = sheetMeal.value;
      });
    }
    const sheetQ = document.getElementById("sheet-q");
    if (sheetQ) {
      sheetQ.addEventListener("input", () => {
        if (sheet) sheet.q = sheetQ.value;
        const box = document.getElementById("sheet-results");
        if (box && sheet && sheet.type === "log-food") {
          const qv = sheetQ.value;
          box.innerHTML = sheetFoodResultsHtml(qv);
          bindResults(box);
          scheduleOnlineSearch(qv);
        } else if (box && sheet && sheet.type === "recipe-edit") {
          box.innerHTML = searchFoods(sheetQ.value, 12)
            .map((f) => '<button class="food-row" data-act="r-add" data-id="' + esc(f.id) + '"><div class="name">' + esc(displayName(f.name)) + "</div></button>")
            .join("");
          bindResults(box);
        }
        sheetQ.focus();
      });
    }
    const pDate = document.getElementById("p-goal-date");
    if (pDate) {
      pDate.addEventListener("change", () => {
        const p = state.profile;
        ["p-age", "p-weight", "p-height", "p-goal"].forEach((id) => {
          const eln = document.getElementById(id);
          if (!eln) return;
          const key = { "p-age": "age", "p-weight": "weight", "p-height": "height", "p-goal": "goalWeight" }[id];
          p[key] = Number(eln.value);
        });
        if (document.getElementById("p-sex")) p.sex = document.getElementById("p-sex").value;
        if (document.getElementById("p-activity")) p.activity = document.getElementById("p-activity").value;
        if (pDate.value === p.goalDate) return;
        applyPaceTo(p, "date", pDate.value);
        render();
      });
    }
    const pGoal = document.getElementById("p-goal");
    if (pGoal && tab === "profile") {
      pGoal.addEventListener("change", () => {
        state.profile.goalWeight = Number(pGoal.value);
        render();
      });
    }
    const authEmail = document.getElementById("auth-email");
    if (authEmail) {
      authEmail.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          handleAct("send-otp", authEmail);
        }
      });
      setTimeout(() => authEmail.focus(), 50);
    }
    const authCode = document.getElementById("auth-code");
    if (authCode) {
      authCode.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          handleAct("verify-otp", authCode);
        }
      });
      setTimeout(() => authCode.focus(), 50);
    }
    const jdate = document.getElementById("journal-date");
    if (jdate) {
      jdate.addEventListener("change", () => {
        if (jdate.value) {
          journalCursor = jdate.value;
          dayISO = jdate.value;
          render();
        }
      });
    }
    const dayNote = document.getElementById("day-note");
    if (dayNote) {
      dayNote.addEventListener("change", saveDayNoteFromForm);
    }
    const importBackupEl = document.getElementById("import-backup");
    if (importBackupEl) {
      importBackupEl.addEventListener("change", async () => {
        const file = importBackupEl.files && importBackupEl.files[0];
        if (!file) return;
        try {
          const obj = JSON.parse(await file.text());
          if (!confirm("Replace your current profile, journal, and other data with this backup?")) return;
          importBackup(obj);
          applyTheme();
          toast("Backup restored.");
          tab = "today";
          render();
        } catch (err) {
          toast(err.message || "Could not import that file.");
        }
      });
    }
    const importFoodsEl = document.getElementById("import-foods-file");
    if (importFoodsEl) {
      importFoodsEl.addEventListener("change", async () => {
        const file = importFoodsEl.files && importFoodsEl.files[0];
        if (!file) return;
        try {
          const n = importUserFoods(await file.text(), file.name.toLowerCase());
          dismissSheet();
          toast("Imported " + n + " custom food" + (n === 1 ? "" : "s") + ".");
          tab = "foods";
          render();
        } catch (err) {
          toast(err.message || "Could not import foods.");
        }
      });
    }
    const portion = document.getElementById("s-portion");
    const grams = document.getElementById("s-grams");
    const qty = document.getElementById("s-qty");
    if (portion && grams) {
      const sync = () => {
        const opt = portion.selectedOptions[0];
        if (portion.value !== "custom" && opt) {
          const g = Number(opt.getAttribute("data-grams") || 100);
          const q = Number(qty && qty.value ? qty.value : 1) || 1;
          grams.value = C.round1(g * q);
        }
        updateLogPreview();
      };
      portion.addEventListener("change", sync);
      if (qty) qty.addEventListener("input", sync);
      grams.addEventListener("input", () => {
        if (portion) portion.value = "custom";
        updateLogPreview();
      });
      sync();
    }
    const scalerRecipe = document.getElementById("scaler-recipe");
    if (scalerRecipe) {
      scalerRecipe.addEventListener("change", () => {
        scalerPick = scalerRecipe.value;
        const picked = currentScalerRecipe();
        if (picked && picked.kind === "prep") scalerContainers = Math.max(1, Math.round(picked.servings || scalerContainers));
        scalerSavedId = "";
        render();
      });
    }
    const scalerCgrams = document.getElementById("scaler-cgrams");
    if (scalerCgrams) {
      scalerCgrams.addEventListener("change", () => {
        const n = Number(scalerCgrams.value);
        if (n >= 20) scalerContainerGrams = n;
        scalerSavedId = "";
        render();
      });
    }
    const scalerPgrams = document.getElementById("scaler-pgrams");
    if (scalerPgrams) {
      scalerPgrams.addEventListener("change", () => {
        const n = Number(scalerPgrams.value);
        if (n >= 20) scalerPortionGrams = n;
        render();
      });
    }
    const barcodeInput = document.getElementById("barcode-manual");
    if (barcodeInput) {
      barcodeInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          lookupBarcodeCode(barcodeInput.value);
        }
      });
    }
    ["photo-capture", "photo-pick"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("change", () => {
        const file = el.files && el.files[0];
        if (file) handlePhotoFile(file);
        el.value = "";
      });
    });
    ["barcode-photo", "barcode-photo-pick"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("change", () => {
        const file = el.files && el.files[0];
        if (file) decodeBarcodePhoto(file);
        el.value = "";
      });
    });
    /* Camera starts only when the user taps Start camera (needed on iOS). */
    const ui = ensureGymUI();
    if (ui) ui.bind();
    const wellBind = ensureWellness();
    if (wellBind) wellBind.bind();
    if (state.gym && state.gym.rest) startRestLoop();
  }
  function bindResults(box) {
    if (!box) return;
    box.querySelectorAll("[data-act]").forEach((el) => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        handleAct(el.getAttribute("data-act"), el, ev);
      });
    });
  }
  function updateLogPreview() {
    const box = document.getElementById("s-preview");
    if (!box || !sheet || (!sheet.foodId && !sheet.food)) return;
    const f = findFood(sheet.foodId) || sheet.food;
    if (!f) return;
    const g = Number((document.getElementById("s-grams") || {}).value || 0);
    const m = C.macrosForGrams(f, g);
    box.innerHTML = "<strong>" + fmtKcal(m.kcal) + " kcal</strong> · " + fmtG(m.protein) + "P · " + fmtG(m.carbs) + "C · " + fmtG(m.fat) + "F";
  }
  function saveDayNoteFromForm() {
    const el = document.getElementById("day-note");
    const d = dayLog(journalCursor);
    d.note = el ? el.value : d.note;
    saveState();
  }

  function setScanStatus(msg) {
    if (sheet && sheet.type === "barcode") sheet.scanStatus = msg || "";
    const status = document.getElementById("scan-status");
    if (status) status.textContent = msg || "";
  }
  function setScanWrapLive(on) {
    const wrap = document.getElementById("scan-wrap");
    if (wrap) wrap.classList.toggle("is-live", !!on);
  }
  function stopBarcodeScan() {
    setScanWrapLive(false);
    if (window.PPScan && window.PPScan.stopVideo) window.PPScan.stopVideo();
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = 0;
    }
    if (scanStream) {
      try {
        scanStream.getTracks().forEach((tr) => tr.stop());
      } catch (err) {}
      scanStream = null;
    }
  }
  function startBarcodeScan() {
    stopBarcodeScan();
    if (!window.PPScan && window.PPBoot && window.PPBoot.ensure) {
      window.PPBoot.ensure("capture").then(() => startBarcodeScan()).catch(() => {});
      return;
    }
    const video = document.getElementById("barcode-video");
    const scan = window.PPScan;
    if (!video || !scan || !scan.startVideo) return;
    setScanWrapLive(true);
    if (scan.prepareVideo) scan.prepareVideo(video);
    scan.startVideo(video, {
      onStatus: function (msg) {
        setScanStatus(msg);
      },
      onCode: function (hit) {
        if (!hit || !hit.text) return;
        const input = document.getElementById("barcode-manual");
        if (input) input.value = hit.text;
        setScanStatus("Got it. Looking up " + hit.text + "…");
        lookupBarcodeCode(hit.text);
      },
      onError: function (err) {
        const msg = scan.permissionMessage ? scan.permissionMessage(err) : (err && err.message) || "Camera couldn’t start.";
        setScanStatus(msg);
        setScanWrapLive(false);
        if (sheet && sheet.type === "barcode") sheet.barcodeError = "";
        console.warn(err);
      },
    });
  }
  function decodeBarcodePhoto(file) {
    const scan = window.PPScan;
    if (!file) return;
    setScanStatus("Reading photo…");
    if (!scan || !scan.decodeBlob) {
      if (sheet) sheet.barcodeError = "Photo scanning isn’t available right now. Type the number instead.";
      render();
      return;
    }
    scan
      .decodeBlob(file)
      .then(function (hit) {
        if (hit && hit.text) {
          const input = document.getElementById("barcode-manual");
          if (input) input.value = hit.text;
          setScanStatus("Got it from your photo. Looking up " + hit.text + "…");
          lookupBarcodeCode(hit.text);
          return;
        }
        if (sheet && sheet.type === "barcode") {
          sheet.barcodeError = "No barcode found in that photo. Try a closer, well-lit shot of the bars, or type the number.";
        }
        setScanStatus("No barcode found in that photo.");
        render();
      })
      .catch(function (err) {
        if (sheet && sheet.type === "barcode") {
          sheet.barcodeError = (err && err.message) || "Couldn’t read that photo. Try another, or type the number.";
        }
        render();
      });
  }
  function rememberFood(food) {
    if (!food) return;
    const cat = window.PPCatalog;
    if (cat && cat.mergeFoods) foods = cat.mergeFoods(foods, [food]);
    else foods.push(food);
    if (cat && cat.remember) cat.remember(food);
  }
  function lookupBarcodeCode(code) {
    const cat = window.PPCatalog;
    const raw = String(code || "").replace(/\s+/g, "");
    if (!sheet || sheet.type !== "barcode") sheet = { type: "barcode", code: raw, barcodeError: "" };
    else {
      sheet.code = raw;
      sheet.barcodeError = "";
    }
    const local = cat && cat.lookupBarcodeLocal ? cat.lookupBarcodeLocal(allFoods(), raw) : null;
    if (local) {
      stopBarcodeScan();
      toast("Found " + displayName(local.name));
      showSheet({ type: "log-amount", foodId: local.id, meal: (sheet && sheet.meal) || "breakfast", time: nowTime() });
      return;
    }
    if (!cat || !cat.lookupBarcode) {
      sheet.barcodeError = "Online lookup isn\'t available right now.";
      render();
      return;
    }
    sheet.barcodeError = "";
    const status = document.getElementById("scan-status");
    if (status) status.textContent = "Looking up…";
    cat
      .lookupBarcode(raw)
      .then((food) => {
        rememberFood(food);
        stopBarcodeScan();
        toast("Found " + displayName(food.name));
        showSheet({ type: "log-amount", foodId: food.id, meal: (sheet && sheet.meal) || "breakfast", time: nowTime() });
      })
      .catch((err) => {
        const offline = err && /failed|network|fetch|abort/i.test(String(err.message || err));
        const message = err && err.code === "not_found"
          ? "No product found for that barcode in Open Food Facts."
          : err && err.code === "incomplete"
            ? (err.message || "That product is missing calories or macros.")
            : offline
              ? "Couldn’t reach Open Food Facts. You can type the label yourself."
              : (err && err.message) || "Lookup failed.";
        sheet = Object.assign({}, sheet, {
          type: "barcode",
          code: raw,
          barcodeError: message,
          partial: (err && err.partial) || null,
          barcode: raw,
        });
        render();
      });
  }
  function scheduleOnlineSearch(q) {
    if (onlineTimer) clearTimeout(onlineTimer);
    const query = String(q || "").trim();
    if (query.length < 3) return;
    const local = searchFoods(query, 12);
    if (local.length >= 8) return;
    onlineTimer = setTimeout(() => runOnlineSearch(query, false), 450);
  }
  function runOnlineSearch(q, force) {
    const cat = window.PPCatalog;
    const query = String(q || "").trim();
    if (!cat || !cat.searchOpenFoodFacts) return;
    if (query.length < 2) return;
    if (!force) {
      const local = searchFoods(query, 12);
      if (local.length >= 8) return;
    }
    foodsOnlineStatus = "Searching Open Food Facts…";
    foodsOnlineError = "";
    const box = document.getElementById("search-results") || document.getElementById("sheet-results");
    if (box && !document.getElementById("sheet-q")) {
      box.innerHTML = renderFoodResults(query);
      bindResults(box);
    }
    cat
      .searchOpenFoodFacts(query)
      .then((rows) => {
        if (rows && rows.length) {
          rememberFood(rows[0]);
          rows.forEach(rememberFood);
          foodsOnlineStatus = "Added " + rows.length + " result" + (rows.length === 1 ? "" : "s") + " from Open Food Facts.";
        } else {
          foodsOnlineStatus = "No online matches with complete calories and macros.";
        }
        foodsOnlineError = "";
        if (sheet && (sheet.type === "log-food" || sheet.type === "recipe-edit")) render();
        else if (tab === "foods") {
          const results = document.getElementById("search-results");
          if (results) {
            results.innerHTML = renderFoodResults(foodsQuery);
            bindResults(results);
          }
        }
      })
      .catch((err) => {
        foodsOnlineStatus = "";
        foodsOnlineError = "Online search is unavailable right now. You can still use the built-in list, or try again later.";
        console.warn(err);
        if (sheet && sheet.type === "log-food") render();
        else if (tab === "foods") {
          const results = document.getElementById("search-results");
          if (results) {
            results.innerHTML = renderFoodResults(foodsQuery);
            bindResults(results);
          }
        }
      });
  }
  function foodListForParse() {
    return allFoods();
  }

  async function listenVoice() {
    if (!sheet || sheet.type !== "voice") return;
    sheet.busy = true;
    sheet.error = "";
    render();
    try {
      if (!window.PPNative || !window.PPNative.speechAvailable()) throw new Error("Speech isn’t available here. Type the phrase instead.");
      const heard = await window.PPNative.startSpeech({ timeoutMs: 8000 });
      sheet.busy = false;
      sheet.text = heard.text || "";
      if (!sheet.text) sheet.error = "Didn’t catch that. Try again or type it.";
      else await parseVoiceText();
    } catch (err) {
      sheet.busy = false;
      sheet.error = err.message || "Could not hear that.";
      render();
    }
  }

  async function parseVoiceText() {
    if (!sheet || sheet.type !== "voice") return;
    const box = document.getElementById("voice-text");
    sheet.text = (box && box.value) || sheet.text || "";
    const ctx = {
      foods: foodListForParse(),
      meal: "snack",
      units: state.profile && state.profile.units,
      gym: window.PPGym,
    };
    let parsed = window.PPVoice ? window.PPVoice.parse(sheet.text, ctx) : { kind: "unknown" };
    if (parsed.kind === "unknown") {
      const key = geminiAccess().key;
      if (key && window.PPVoice) parsed = await window.PPVoice.parseWithAi(sheet.text, ctx, key);
    }
    sheet.parsed = parsed;
    sheet.error = parsed.kind === "unknown" ? "Couldn’t match that to a food, lift, weigh-in, or timer." : "";
    render();
  }

  function saveVoiceParsed() {
    if (!sheet || !sheet.parsed) return;
    const p = sheet.parsed;
    if (p.kind === "food") {
      const mealEl = document.getElementById("s-meal");
      const meal = (mealEl && mealEl.value) || p.meal || "snack";
      document.querySelectorAll(".voice-food").forEach((inp) => {
        const i = Number(inp.getAttribute("data-i"));
        if (p.items[i]) p.items[i].name = inp.value;
      });
      document.querySelectorAll(".voice-grams").forEach((inp) => {
        const i = Number(inp.getAttribute("data-i"));
        if (p.items[i]) p.items[i].grams = Number(inp.value) || p.items[i].grams;
      });
      (p.items || []).forEach((it) => {
        const food = it.food || (window.PPVoice && window.PPVoice.matchFood(it.name, foodListForParse()));
        if (food) addEntry(dayISO, meal, entryFromFood(food, it.grams, { note: p.source === "ai" ? "Voice · estimate" : "Voice" }));
        else {
          addEntry(dayISO, meal, {
            id: uid("e"),
            name: it.name,
            grams: it.grams,
            kcal: 0,
            protein: 0,
            carbs: 0,
            fat: 0,
            kind: "food",
            note: "Voice · unmatched, edit macros",
            estimate: true,
          });
        }
      });
      dismissSheet();
      toast("Logged from voice.");
      render();
      return;
    }
    if (p.kind === "weight") {
      const w = Number((document.getElementById("voice-weight") || {}).value || p.weight);
      const date = C.localISODate();
      state.weights = (state.weights || []).filter((x) => x.date !== date);
      state.weights.push({ date: date, weight: w, updatedAt: new Date().toISOString() });
      saveState();
      dismissSheet();
      toast("Weigh-in saved.");
      render();
      return;
    }
    if (p.kind === "rest") {
      const sec = Number((document.getElementById("voice-rest") || {}).value || p.seconds);
      ensureGym();
      const ui = ensureGymUI();
      if (ui && ui.startRest) ui.startRest(sec);
      dismissSheet();
      toast("Rest timer started.");
      render();
      return;
    }
    if (p.kind === "set") {
      ensureGym();
      const g = state.gym;
      const name = ((document.getElementById("voice-ex") || {}).value || p.exerciseName || "").trim();
      const weight = Number((document.getElementById("voice-w") || {}).value || p.weight);
      const reps = Number((document.getElementById("voice-r") || {}).value || p.reps);
      const ex = (window.PPVoice && window.PPVoice.findExercise(name, window.PPGym)) || window.PPGym.findExercise(p.exerciseId);
      if (!g.activeWorkout) g.activeWorkout = window.PPGym.startEmptyWorkout(C.localISODate());
      const id = (ex && ex.id) || "custom-voice";
      if (!ex) {
        g.customExercises = g.customExercises || [];
        if (!g.customExercises.some((c) => c.id === id)) {
          g.customExercises.push({ id: id, name: name || "Voice lift", muscle: "Full body", equipment: "bodyweight", setup: "Set up with a stable base.", cue: "Move with control.", avoid: "Don't rush the reps.", why: "Logged from voice." });
        }
      }
      window.PPGym.addExerciseToWorkout(g, g.activeWorkout, ex ? ex.id : id, 1);
      const block = g.activeWorkout.exercises[g.activeWorkout.exercises.length - 1];
      if (block && block.sets && block.sets[0]) {
        block.sets[0].weight = weight;
        block.sets[0].reps = reps;
        block.sets[0].done = true;
      }
      saveState();
      dismissSheet();
      tab = "gym";
      gymView = "live";
      toast("Set logged.");
      render();
      return;
    }
    if (p.kind === "mat" && window.PPBjj) {
      ensureGym();
      window.PPBjj.logMatSession(state.gym, {
        date: C.localISODate(),
        kind: p.sessionKind,
        durationMin: p.durationMin,
        rounds: p.rounds,
        intensity: p.intensity,
        notes: p.notes || p.text,
      });
      saveState();
      dismissSheet();
      toast("Mat session logged.");
      render();
    }
  }

  async function handlePhotoFile(file) {
    if (!sheet || sheet.type !== "photo") return;
    const access = geminiAccess();
    if (!access.key) {
      sheet.error = "Add a Google AI Studio key in You before reading photos.";
      render();
      return;
    }
    sheet.busy = true;
    sheet.error = "";
    render();
    try {
      const image = await window.PPPhoto.downscale(file);
      sheet.preview = image.dataUrl || "";
      const analyzed = await window.PPPhoto.analyze(sheet.kind || "meal", image, access.key);
      sheet.result = window.PPPhoto.mapResult(sheet.kind || "meal", analyzed.data, { foods: foodListForParse(), gym: window.PPGym });
      sheet.busy = false;
      render();
    } catch (err) {
      sheet.busy = false;
      sheet.error = err.message || "Could not read that photo.";
      render();
    }
  }

  function savePhotoResult() {
    if (!sheet || !sheet.result) return;
    const r = sheet.result;
    if (r.kind === "meal") {
      const mealEl = document.getElementById("s-meal");
      const meal = (mealEl && mealEl.value) || r.meal || "snack";
      document.querySelectorAll(".photo-food").forEach((inp) => {
        const i = Number(inp.getAttribute("data-i"));
        if (r.items[i]) r.items[i].name = inp.value;
      });
      document.querySelectorAll(".photo-grams").forEach((inp) => {
        const i = Number(inp.getAttribute("data-i"));
        if (r.items[i]) r.items[i].grams = Number(inp.value) || r.items[i].grams;
      });
      document.querySelectorAll(".photo-kcal").forEach((inp) => {
        const i = Number(inp.getAttribute("data-i"));
        if (r.items[i]) r.items[i].kcal = Number(inp.value) || r.items[i].kcal;
      });
      (r.items || []).forEach((it) => {
        const food = it.food || (window.PPVoice && window.PPVoice.matchFood(it.name, foodListForParse()));
        if (food) addEntry(dayISO, meal, entryFromFood(food, it.grams, { note: "Photo estimate", estimate: true }));
        else {
          addEntry(dayISO, meal, {
            id: uid("e"),
            name: it.name,
            grams: it.grams,
            kcal: it.kcal,
            protein: it.protein,
            carbs: it.carbs,
            fat: it.fat,
            kind: "food",
            note: "Photo estimate",
            estimate: true,
          });
        }
      });
      dismissSheet();
      toast("Logged photo estimate.");
      render();
      return;
    }
    if (r.kind === "label") {
      const name = ((document.getElementById("photo-label-name") || {}).value || r.name).trim();
      const grams = Number((document.getElementById("photo-label-g") || {}).value || r.servingGrams) || 100;
      const food = {
        id: uid("cf"),
        name: name,
        serving_name: ((document.getElementById("photo-label-serv") || {}).value || r.servingName),
        serving_grams: grams,
        kcal: (Number((document.getElementById("photo-label-k") || {}).value || r.kcal) / grams) * 100,
        protein: (Number((document.getElementById("photo-label-p") || {}).value || r.protein) / grams) * 100,
        carbs: (Number((document.getElementById("photo-label-c") || {}).value || r.carbs) / grams) * 100,
        fat: (Number((document.getElementById("photo-label-f") || {}).value || r.fat) / grams) * 100,
        kind: "custom",
        source: "label-photo",
      };
      state.customFoods = state.customFoods || [];
      state.customFoods.push(food);
      addEntry(dayISO, "snack", entryFromFood(food, grams, { note: "Label photo estimate", estimate: true, portionName: food.serving_name }));
      dismissSheet();
      toast("Label saved as a custom food.");
      render();
      return;
    }
    if (r.kind === "workout") {
      ensureGym();
      const g = state.gym;
      const workout = window.PPGym.startEmptyWorkout(C.localISODate());
      workout.name = ((document.getElementById("photo-wo-name") || {}).value || r.name);
      workout.notes = "Photo estimate";
      document.querySelectorAll(".photo-ex").forEach((inp) => {
        const i = Number(inp.getAttribute("data-i"));
        if (r.exercises[i]) r.exercises[i].name = inp.value;
      });
      (r.exercises || []).forEach((ex, i) => {
        const found = window.PPVoice && window.PPVoice.findExercise(ex.name, window.PPGym);
        const id = (found && found.id) || ex.exerciseId;
        if (!id) {
          const cid = uid("cx");
          g.customExercises.push({ id: cid, name: ex.name, muscle: "Full body", equipment: "bodyweight", setup: "Set up with a stable base.", cue: "Move with control.", avoid: "Don't rush.", why: "Logged from a workout photo." });
          window.PPGym.addExerciseToWorkout(g, workout, cid, Math.max(1, (ex.sets || []).length));
        } else {
          window.PPGym.addExerciseToWorkout(g, workout, id, Math.max(1, (ex.sets || []).length));
        }
        const block = workout.exercises[workout.exercises.length - 1];
        const wEl = document.querySelector('.photo-ex-w[data-i="' + i + '"]');
        const rEl = document.querySelector('.photo-ex-r[data-i="' + i + '"]');
        if (block && block.sets && block.sets[0]) {
          if (wEl) block.sets[0].weight = wEl.value === "" ? "" : Number(wEl.value);
          if (rEl) block.sets[0].reps = rEl.value === "" ? "" : Number(rEl.value);
        }
      });
      g.activeWorkout = workout;
      saveState();
      dismissSheet();
      tab = "gym";
      gymView = "live";
      toast("Workout loaded from photo. Confirm sets, then finish.");
      render();
    }
  }

  function passwordAuth(create) {
    const cloud = rootCloud();
    if (!cloud) return;
    const email = ((document.getElementById("auth-email") || {}).value || (sheet && sheet.email) || "").trim();
    const password = ((document.getElementById("auth-password") || {}).value || "");
    authBusy = true;
    sheet = Object.assign({}, sheet || { type: "sign-in" }, { step: "password", email: email, error: "" });
    render();
    const run = create ? cloud.signUpPassword(email, password) : cloud.signInPassword(email, password);
    run
      .then((sess) => {
        if (sess && sess.pending) {
          authBusy = false;
          showSheet({ type: "sign-in", step: "check", email: email, error: "" });
          toast("Check your email to confirm the account.");
          return null;
        }
        return cloud.afterLogin();
      })
      .then((result) => {
        if (!result) return;
        authBusy = false;
        syncNudge = false;
        if (state.settings) state.settings.dismissedSyncNudge = true;
        saveState({ skipSync: true });
        if (result.action === "conflict") return;
        dismissSheet();
        toast("Signed in. Progress will be saved to the cloud.");
      })
      .catch((err) => {
        authBusy = false;
        sheet = Object.assign({}, sheet || { type: "sign-in" }, { step: "password", email: email, error: err.message || "Could not sign in." });
        render();
      });
  }

  function handleAct(act, el) {
    const today = C.localISODate();
    const ui = ensureGymUI();
    if (ui && ui.handle(act, el)) return;
    const well = ensureWellness();
    if (well && well.handle(act, el)) return;
    if (act === "goto-profile") return goProfile();
    if (act === "back-tab") {
      if (tab === "gym" && gymView && gymView !== "home") {
        gymBack();
        render();
        return;
      }
      if (tab === "coach" && coachView && coachView !== "home") {
        coachBack();
        render();
        return;
      }
      tab = lastTab || "today";
      render();
      return;
    }
    if (act === "goto-more") {
      const next = el.getAttribute("data-tab") || "more";
      lastTab = "more";
      tab = next;
      if (next === "foods") loadFoodExtras();
      dismissSheet();
      const bootMore = window.PPBoot;
      if (bootMore && bootMore.ensureForTab) bootMore.ensureForTab(next).then(() => render()).catch(() => render());
      render();
      return;
    }
    if (act === "goto-weight") {
      tab = "weight";
      lastTab = "weight";
      writeTabHash("progress");
      dismissSheet();
      render();
      return;
    }
    if (act === "goto-plan") {
      tab = "plan";
      lastTab = "plan";
      writeTabHash("plan");
      dismissSheet();
      render();
      return;
    }
    if (act === "goto-gym") {
      tab = "gym";
      lastTab = "gym";
      gymView = "home";
      writeTabHash("train");
      dismissSheet();
      render();
      return;
    }
    if (act === "goto-coach") {
      tab = "coach";
      lastTab = "coach";
      coachView = "home";
      writeTabHash("coach");
      dismissSheet();
      const boot = window.PPBoot;
      if (boot && boot.ensureForTab) boot.ensureForTab("coach").then(() => render()).catch(() => render());
      render();
      return;
    }
    if (act === "goto-gym-measures") {
      tab = "gym";
      lastTab = "gym";
      gymView = "measures";
      dismissSheet();
      render();
      return;
    }
    if (act === "goto-journal") {
      journalCursor = dayISO;
      tab = "journal";
      lastTab = "journal";
      render();
      return;
    }
    if (act === "goto-awards") {
      lastTab = tab === "awards" ? lastTab : tab;
      tab = "awards";
      render();
      return;
    }
    if (act === "fab") {
      const mealGuess = (function () {
        const h = new Date().getHours();
        if (h < 11) return "breakfast";
        if (h < 15) return "lunch";
        if (h < 21) return "dinner";
        return "snack";
      })();
      showSheet({ type: "log-food", meal: mealGuess, q: "" });
      setTimeout(() => {
        const i = document.getElementById("sheet-q");
        if (i) i.focus();
      }, 50);
      return;
    }
    if (act === "close-sheet") {
      if (sheet && sheet.type === "paywall-signin") paywallAuth.open = false;
      dismissSheet();
      render();
      return;
    }
    if (act === "sheet-back") {
      requestSheetBack();
      return;
    }
    if (act === "open-suggest") {
      openSuggest();
      return;
    }
    if (act === "open-surprise") {
      openSurprise();
      return;
    }
    if (act === "open-favorites") {
      openFavorites();
      return;
    }
    if (act === "open-scaler") {
      openScaler(el.getAttribute("data-mode"), el.getAttribute("data-id") || "");
      return;
    }
    if (act === "scaler-mode") {
      scalerMode = el.getAttribute("data-mode") === "shop" ? "shop" : "containers";
      render();
      return;
    }
    if (act === "scaler-split") {
      scalerSplit = el.getAttribute("data-mode") === "size" ? "size" : "count";
      scalerSavedId = "";
      render();
      return;
    }
    if (act === "scaler-portion") {
      scalerPortion = el.getAttribute("data-mode") || "fit";
      render();
      return;
    }
    if (act === "scaler-size") {
      scalerSize = el.getAttribute("data-size") || "regular";
      scalerPortion = "size";
      render();
      return;
    }
    if (act === "scaler-step") {
      const field = el.getAttribute("data-field");
      const dir = Number(el.getAttribute("data-dir")) || 0;
      if (field === "batch") scalerBatch = Math.min(12, Math.max(1, scalerBatch + dir));
      else if (field === "containers") scalerContainers = Math.min(20, Math.max(1, scalerContainers + dir));
      else if (field === "days") scalerDays = Math.min(14, Math.max(1, scalerDays + dir));
      else if (field === "meals") scalerMeals = Math.min(4, Math.max(1, scalerMeals + dir));
      else if (field === "people") scalerPeople = Math.min(8, Math.max(1, scalerPeople + dir));
      else if (field === "servings") scalerServings = Math.min(8, Math.max(0.25, Math.round((scalerServings + dir * 0.25) * 4) / 4));
      scalerSavedId = "";
      render();
      return;
    }
    if (act === "scaler-save" || act === "scaler-log") {
      const S = window.PPScaler;
      const recipe = currentScalerRecipe();
      if (!S || !recipe) return;
      const result = S.splitBatch(recipe, {
        mode: scalerSplit,
        containers: scalerContainers,
        containerGrams: scalerContainerGrams,
        times: scalerBatch,
        units: scalerUnits(),
      });
      if (result.error) return toast(result.error);
      if (act === "scaler-save") {
        saveScalerPrep(recipe, result);
        toast("Saved to meal preps.");
        return;
      }
      logScalerContainer(recipe, result);
      return;
    }
    if (act === "scaler-share") {
      const text = scalerShareText;
      if (!text) return toast("Nothing to copy yet.");
      const done = () => toast("Shopping list copied.");
      if (navigator.share) {
        navigator.share({ title: "Shopping amounts", text: text }).then(done).catch((err) => {
          if (err && err.name === "AbortError") return;
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => toast("Couldn’t share the list."));
          else toast("Couldn’t share the list.");
        });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => toast("Couldn’t copy the list."));
        return;
      }
      toast("Couldn’t copy the list.");
      return;
    }
    if (act === "copy-day") {
      copyFromDay(el.getAttribute("data-from"), el.getAttribute("data-to"), el.getAttribute("data-meal") || "");
      return;
    }
    if (act === "toggle-fav") {
      const found = findEntry(el.getAttribute("data-day"), el.getAttribute("data-meal"), el.getAttribute("data-id"));
      const F = window.PPFavorites;
      if (!found || !F) return;
      const snap = F.snapshot(found.entry);
      if (!snap) return toast("That item can’t be starred.");
      const res = F.toggle(state.favorites, snap);
      setFavorites(res.list, res.on);
      return;
    }
    if (act === "toggle-fav-recipe") {
      const r = (state.recipes || []).find((x) => x.id === el.getAttribute("data-id"));
      const F = window.PPFavorites;
      if (!r || !F) return;
      const per = C.recipePerServing(r.items || [], r.servings || 1);
      const snap = F.snapshot({
        name: r.name,
        kind: "recipe",
        recipeId: r.id,
        grams: null,
        portionName: "1 serving",
        servings: 1,
        kcal: per.kcal,
        protein: per.protein,
        carbs: per.carbs,
        fat: per.fat,
      });
      if (!snap) return;
      const res = F.toggle(state.favorites, snap);
      setFavorites(res.list, res.on);
      return;
    }
    if (act === "toggle-fav-recent") {
      const r = findRecent(el.getAttribute("data-key"));
      const F = window.PPFavorites;
      if (!r || !F) return;
      const snap = F.snapshot(Object.assign({}, r.entry, { name: r.name, foodId: r.foodId, recipeId: r.recipeId, kind: r.kind }));
      if (!snap) return;
      const res = F.toggle(state.favorites, snap);
      setFavorites(res.list, res.on);
      return;
    }
    if (act === "fav-log") {
      const fav = (state.favorites || []).find((f) => f.key === el.getAttribute("data-key"));
      logFavorite(fav);
      return;
    }
    if (act === "fav-remove") {
      const F = window.PPFavorites;
      const key = el.getAttribute("data-key");
      if (!F) return;
      const current = (state.favorites || []).find((f) => f.key === key);
      if (!current) return;
      const res = F.toggle(state.favorites, current);
      setFavorites(res.list, res.on);
      return;
    }
    if (act === "barcode-manual-food") {
      const code = String((sheet && (sheet.barcode || sheet.code)) || "").replace(/\s+/g, "");
      showSheet({
        type: "add-custom",
        barcode: code,
        partial: (sheet && sheet.partial) || null,
        meal: (sheet && sheet.meal) || "breakfast",
      });
      return;
    }
    if (act === "surprise-meal") {
      surpriseMeal = el.getAttribute("data-meal") || "any";
      if (!surpriseRecipe()) rollSurprise();
      render();
      return;
    }
    if (act === "surprise-mode") {
      surpriseMode = el.getAttribute("data-mode") || "fit";
      render();
      return;
    }
    if (act === "surprise-size") {
      surpriseSize = el.getAttribute("data-size") || "regular";
      surpriseMode = "size";
      render();
      return;
    }
    if (act === "surprise-servings") {
      const dir = Number(el.getAttribute("data-dir")) || 0;
      const next = Math.round((surpriseServings + dir * 0.25) * 4) / 4;
      surpriseServings = Math.min(4, Math.max(0.25, next));
      surpriseMode = "servings";
      render();
      return;
    }
    if (act === "surprise-ai") {
      if (!geminiAccess().key) return;
      surpriseAi = !surpriseAi;
      if (surpriseAi && !surpriseAiRecipes.length) {
        requestSurpriseAi();
        return;
      }
      if (!surpriseAi && surpriseRecipe() && surpriseRecipe().source === "ai") rollSurprise();
      render();
      return;
    }
    if (act === "surprise-ai-new") {
      requestSurpriseAi();
      return;
    }
    if (act === "surprise-roll") {
      rollSurprise();
      render();
      return;
    }
    if (act === "log-surprise") {
      const item = currentSurprise();
      if (!item) return toast("Roll a meal first.");
      const meal = el.getAttribute("data-meal") || item.meal || "dinner";
      const entry = logSuggestion(item, meal);
      toast("Logged " + item.recipe.name + " (" + item.portion + ").", { day: dayISO, meal: meal, id: entry.id });
      return;
    }
    if (act === "suggest-meal") {
      suggestMeal = el.getAttribute("data-meal") || "dinner";
      render();
      return;
    }
    if (act === "suggest-protein") {
      suggestProtein = !suggestProtein;
      render();
      return;
    }
    if (act === "suggest-source") {
      suggestSource = el.getAttribute("data-source") === "ai" ? "ai" : "builtin";
      render();
      return;
    }
    if (act === "suggest-detail") {
      showSheet({ type: "suggest-detail", id: el.getAttribute("data-id") });
      return;
    }
    if (act === "log-suggest") {
      const meal = el.getAttribute("data-meal") || activeSuggestMeal();
      const item = findSuggestion(el.getAttribute("data-id"), meal);
      if (!item) return toast("That idea no longer fits. Open meal ideas again.");
      const entry = logSuggestion(item, meal);
      dismissSheet();
      toast("Logged " + item.recipe.name + " (" + item.portion + ").", { day: dayISO, meal: meal, id: entry.id });
      return;
    }
    if (act === "generate-ideas") {
      generateIdeas();
      return;
    }
    if (act === "goto-ai-settings") {
      goProfile();
      const box = document.getElementById("ai-settings");
      if (box) box.scrollIntoView({ block: "start" });
      return;
    }
    if (act === "ai-key-toggle") {
      const input = document.getElementById("ai-key");
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      el.textContent = show ? "Hide" : "Show";
      return;
    }
    if (act === "save-ai-key") {
      const input = document.getElementById("ai-key");
      const value = input ? input.value : "";
      try {
        window.PPSuggest.saveKey(value);
        aiKeyDraft = "";
        toast("Key saved on this phone.");
      } catch (err) {
        aiKeyDraft = value;
        toast((err && err.message) || "Could not save the key.");
      }
      return;
    }
    if (act === "clear-ai-key") {
      if (window.PPSuggest) window.PPSuggest.clearKey();
      aiRecipes = [];
      aiError = "";
      aiModelUsed = "";
      toast("AI key removed from this phone.");
      return;
    }
    if (act === "foods-filter") {
      foodsFilter = el.getAttribute("data-filter") || "all";
      foodsOnlineStatus = "";
      foodsOnlineError = "";
      render();
      scheduleOnlineSearch(foodsQuery);
      return;
    }
    if (act === "search-online") {
      runOnlineSearch(sheet && (sheet.type === "log-food" || sheet.type === "recipe-edit") ? sQuery() : foodsQuery, true);
      return;
    }
    if (act === "open-barcode") {
      if (window.PPBoot && window.PPBoot.ensure) {
        window.PPBoot.ensure("capture").then(() => {}).catch(() => {});
      }
      loadFoodExtras();
      stopBarcodeScan();
      showSheet({ type: "barcode", code: "", barcodeError: "", returnTo: sheet && sheet.type === "log-food" ? "log-food" : "foods", meal: (sheet && sheet.meal) || "breakfast" });
      return;
    }
    if (act === "start-camera") {
      startBarcodeScan();
      return;
    }
    if (act === "lookup-barcode") {
      const input = document.getElementById("barcode-manual");
      const code = input ? input.value : (sheet && sheet.code) || "";
      lookupBarcodeCode(code);
      return;
    }
    if (act === "day-prev") {
      dayISO = C.addDaysISO(dayISO, -1);
      render();
      return;
    }
    if (act === "day-next") {
      dayISO = C.addDaysISO(dayISO, 1);
      render();
      return;
    }
    if (act === "day-today") {
      dayISO = today;
      render();
      return;
    }
    if (act === "j-prev") {
      journalCursor = C.addDaysISO(journalCursor, -1);
      dayISO = journalCursor;
      render();
      return;
    }
    if (act === "j-next") {
      journalCursor = C.addDaysISO(journalCursor, 1);
      dayISO = journalCursor;
      render();
      return;
    }
    if (act === "j-today") {
      journalCursor = today;
      dayISO = today;
      render();
      return;
    }
    if (act === "cal-prev" || act === "cal-next") {
      journalCursor = C.addMonthsISO(journalCursor, act === "cal-next" ? 1 : -1);
      dayISO = journalCursor;
      render();
      return;
    }
    if (act === "cal-day") {
      journalCursor = el.getAttribute("data-day");
      dayISO = journalCursor;
      render();
      return;
    }
    if (act === "open-voice") {
      if (window.PPBoot && window.PPBoot.ensure) window.PPBoot.ensure("capture").catch(() => {});
      showSheet({ type: "voice", text: "", parsed: null, error: "", busy: false });
      return;
    }
    if (act === "open-photo") {
      if (window.PPBoot && window.PPBoot.ensure) window.PPBoot.ensure("capture").catch(() => {});
      showSheet({ type: "photo", kind: "meal", error: "", busy: false, result: null, preview: "" });
      return;
    }
    if (act === "photo-kind") {
      if (sheet) sheet.kind = el.getAttribute("data-k") || "meal";
      render();
      return;
    }
    if (act === "voice-listen") {
      listenVoice();
      return;
    }
    if (act === "voice-parse") {
      parseVoiceText();
      return;
    }
    if (act === "voice-save") {
      saveVoiceParsed();
      return;
    }
    if (act === "photo-save") {
      savePhotoResult();
      return;
    }
    if (act === "signin-password") {
      showSheet({ type: "sign-in", step: "password", email: (sheet && sheet.email) || "", error: "" });
      return;
    }
    if (act === "password-signin" || act === "password-signup") {
      passwordAuth(act === "password-signup");
      return;
    }
    if (act === "log-food") {
      showSheet({ type: "log-food", meal: el.getAttribute("data-meal") || "breakfast", q: "" });
      return;
    }
    if (act === "recent-log") {
      quickRelogRecent(el.getAttribute("data-key"));
      return;
    }
    if (act === "recent-edit") {
      editRecent(el.getAttribute("data-key"));
      return;
    }
    if (act === "recent-hide") {
      const key = el.getAttribute("data-key");
      if (sheet && sheet.type === "log-food") {
        const mealEl = document.getElementById("s-meal");
        if (mealEl) sheet.meal = mealEl.value;
      }
      window.PPRecents.hide(state, key, new Date().toISOString());
      saveState();
      toast("Removed from recents.");
      return;
    }
    if (act === "toast-undo") {
      undoToastEntry();
      return;
    }
    if (act === "pick-food") {
      const mealEl = document.getElementById("s-meal");
      const meal = mealEl ? mealEl.value : (sheet && sheet.meal) || "breakfast";
      showSheet({ type: "log-amount", foodId: el.getAttribute("data-id"), meal: meal, time: nowTime() });
      return;
    }
    if (act === "confirm-log") {
      const f = findFood(sheet.foodId) || sheet.food;
      const grams = Number(document.getElementById("s-grams").value || 0);
      if (!f || !grams) return toast("Add a portion amount first.");
      const meal = document.getElementById("s-meal").value;
      const portionSel = document.getElementById("s-portion");
      let portionName = "";
      if (portionSel && portionSel.value !== "custom" && portionSel.selectedOptions[0]) {
        const q = document.getElementById("s-qty");
        const qv = q ? q.value : "1";
        portionName = (qv && Number(qv) !== 1 ? qv + " × " : "") + portionSel.selectedOptions[0].textContent;
      } else {
        portionName = fmtG(grams) + " g";
      }
      const targetDay = tab === "journal" ? journalCursor : dayISO;
      addEntry(targetDay, meal, entryFromFood(f, grams, {
        portionName: portionName,
        time: document.getElementById("s-time").value,
        note: document.getElementById("s-note").value,
      }));
      dismissSheet();
      toast("Added to " + mealLabel(meal).toLowerCase() + ".");
      return;
    }
    if (act === "edit-entry") {
      showSheet({ type: "edit-entry", id: el.getAttribute("data-id"), meal: el.getAttribute("data-meal"), day: el.getAttribute("data-day") });
      return;
    }
    if (act === "save-entry") {
      const found = findEntry(sheet.day, sheet.meal, sheet.id);
      if (!found) return;
      const e = found.entry;
      const newMeal = document.getElementById("s-meal").value;
      const grams = Number(document.getElementById("s-grams").value || 0);
      e.grams = grams;
      e.time = document.getElementById("s-time").value;
      e.note = document.getElementById("s-note").value;
      e.portionName = document.getElementById("s-portion-name").value;
      const food = e.foodId && e.kind !== "recipe" ? findFood(e.foodId) : null;
      if (food && grams) {
        const m = C.macrosForGrams(food, grams);
        e.kcal = m.kcal;
        e.protein = m.protein;
        e.carbs = m.carbs;
        e.fat = m.fat;
      } else {
        if (document.getElementById("s-kcal")) {
          e.kcal = Number(document.getElementById("s-kcal").value || 0);
          e.protein = Number(document.getElementById("s-pro").value || 0);
          e.carbs = Number(document.getElementById("s-carb").value || 0);
          e.fat = Number(document.getElementById("s-fat").value || 0);
        }
      }
      if (newMeal !== sheet.meal) {
        found.list.splice(found.index, 1);
        dayLog(sheet.day)[newMeal].push(e);
        e.meal = newMeal;
      }
      saveState();
      dismissSheet();
      toast("Entry updated.");
      return;
    }
    if (act === "delete-entry") {
      const found = findEntry(sheet.day, sheet.meal, sheet.id);
      if (found) {
        found.list.splice(found.index, 1);
        saveState();
      }
      dismissSheet();
      toast("Removed from the journal.");
      return;
    }
    if (act === "relog-entry") {
      const found = findEntry(sheet.day, sheet.meal, sheet.id);
      const mealVal = document.getElementById("s-meal") ? document.getElementById("s-meal").value : (found && found.entry.meal);
      dayISO = today;
      dismissSheet();
      if (found) relogEntry(found.entry, mealVal, today);
      else render();
      return;
    }
    if (act === "relog-meal") {
      relogMeal(el.getAttribute("data-day"), el.getAttribute("data-meal"), today);
      return;
    }
    if (act === "day-chip") {
      const kind = el.getAttribute("data-kind");
      const id = el.getAttribute("data-id");
      const d = dayLog(journalCursor);
      d[kind] = d[kind] === id ? "" : id;
      if (document.getElementById("day-note")) d.note = document.getElementById("day-note").value;
      saveState();
      render();
      return;
    }
    if (act === "save-day-note") {
      saveDayNoteFromForm();
      toast("Day note saved.");
      return;
    }
    if (act === "food-detail") {
      showSheet({ type: "food-detail", foodId: el.getAttribute("data-id") });
      return;
    }
    if (act === "add-custom") {
      showSheet({ type: "add-custom" });
      return;
    }
    if (act === "edit-custom") {
      showSheet({ type: "add-custom", foodId: el.getAttribute("data-id") });
      return;
    }
    if (act === "save-custom") {
      const name = (document.getElementById("c-name").value || "").trim();
      const grams = Number(document.getElementById("c-grams").value || 0);
      if (!name || !isFinite(grams) || grams <= 0) return toast("Name and serving grams are needed.");
      const kcal = Number(document.getElementById("c-kcal").value);
      const protein = Number(document.getElementById("c-pro").value);
      const carbs = Number(document.getElementById("c-carb").value);
      const fat = Number(document.getElementById("c-fat").value);
      if (![kcal, protein, carbs, fat].every((n) => isFinite(n) && n >= 0)) {
        return toast("Enter calorie and macro values of zero or more.");
      }
      const per = 100 / grams;
      const payload = {
        name: name,
        kcal: C.round1(kcal * per),
        protein: C.round1(protein * per),
        carbs: C.round1(carbs * per),
        fat: C.round1(fat * per),
        portions: [{ name: document.getElementById("c-sname").value || "1 serving", grams: C.round1(grams) }],
        custom: true,
      };
      const barcode = String((sheet && sheet.barcode) || "").replace(/\D/g, "");
      if (barcode) payload.barcode = barcode;
      else if (sheet.foodId) {
        const prev = state.customFoods.find((f) => f.id === sheet.foodId);
        if (prev && prev.barcode) payload.barcode = prev.barcode;
      }
      if (sheet.foodId) {
        const i = state.customFoods.findIndex((f) => f.id === sheet.foodId);
        if (i >= 0) state.customFoods[i] = Object.assign({}, state.customFoods[i], payload);
        saveState();
        showSheet({ type: "food-detail", foodId: sheet.foodId });
        toast("Custom food updated.");
        return;
      }
      const food = Object.assign({ id: uid("c") }, payload);
      state.customFoods.push(food);
      saveState();
      showSheet({ type: "log-amount", foodId: food.id, meal: (sheet && sheet.meal) || "breakfast", time: nowTime() });
      toast("Saved to your foods.");
      return;
    }
    if (act === "delete-custom") {
      const id = el.getAttribute("data-id");
      state.customFoods = state.customFoods.filter((f) => f.id !== id);
      saveState();
      dismissSheet();
      toast("Custom food removed.");
      return;
    }
    if (act === "import-foods") {
      showSheet({ type: "import-foods" });
      return;
    }
    if (act === "new-recipe") {
      showSheet({ type: "recipe-edit", recipe: { name: "", servings: 4, items: [] }, q: "" });
      return;
    }
    if (act === "edit-recipe") {
      const r = state.recipes.find((x) => x.id === el.getAttribute("data-id"));
      if (!r) return toast("That recipe is no longer in your list.");
      showSheet({ type: "recipe-edit", recipe: JSON.parse(JSON.stringify(r)), q: "" });
      return;
    }
    if (act === "r-add") {
      if (sheet && sheet.recipe) {
        const nameEl = document.getElementById("r-name");
        const servEl = document.getElementById("r-servings");
        if (nameEl) sheet.recipe.name = nameEl.value;
        if (servEl) sheet.recipe.servings = Number(servEl.value || 1);
      }
      sheet.adding = el.getAttribute("data-id");
      render();
      return;
    }
    if (act === "r-add-confirm") {
      const f = findFood(el.getAttribute("data-id"));
      const grams = Number((document.getElementById("r-grams") || {}).value || 0);
      if (f && grams && sheet.recipe) {
        const m = C.macrosForGrams(f, grams);
        const nameEl = document.getElementById("r-name");
        const servEl = document.getElementById("r-servings");
        if (nameEl) sheet.recipe.name = nameEl.value;
        if (servEl) sheet.recipe.servings = Number(servEl.value || 1);
        sheet.recipe.items.push({
          foodId: f.id,
          name: f.name,
          grams: C.round1(grams),
          kcal: m.kcal,
          protein: m.protein,
          carbs: m.carbs,
          fat: m.fat,
        });
        sheet.adding = null;
        sheet.q = "";
        render();
      }
      return;
    }
    if (act === "r-del") {
      const nameEl = document.getElementById("r-name");
      const servEl = document.getElementById("r-servings");
      if (nameEl) sheet.recipe.name = nameEl.value;
      if (servEl) sheet.recipe.servings = Number(servEl.value || 1);
      sheet.recipe.items.splice(Number(el.getAttribute("data-i")), 1);
      render();
      return;
    }
    if (act === "save-recipe") {
      const r = sheet.recipe;
      r.name = (document.getElementById("r-name").value || "").trim() || "Untitled prep";
      r.servings = Number(document.getElementById("r-servings").value);
      if (!isFinite(r.servings) || r.servings <= 0) return toast("Enter a serving count greater than zero.");
      if (!r.items || !r.items.length) return toast("Add at least one ingredient.");
      if (!r.createdOn) r.createdOn = C.localISODate();
      if (r.id) {
        const i = state.recipes.findIndex((x) => x.id === r.id);
        if (i >= 0) state.recipes[i] = r;
      } else {
        r.id = uid("r");
        state.recipes.push(r);
      }
      saveState();
      dismissSheet();
      toast("Recipe saved.");
      return;
    }
    if (act === "delete-recipe") {
      state.recipes = state.recipes.filter((x) => x.id !== sheet.recipe.id);
      saveState();
      dismissSheet();
      toast("Recipe deleted.");
      return;
    }
    if (act === "log-recipe") {
      showSheet({ type: "log-recipe", recipeId: el.getAttribute("data-id") });
      return;
    }
    if (act === "confirm-log-recipe") {
      const r = state.recipes.find((x) => x.id === sheet.recipeId);
      if (!r) return toast("That recipe is no longer in your list.");
      const qty = Number(document.getElementById("s-qty").value || 1);
      if (!isFinite(qty) || qty <= 0) return toast("Enter a serving amount greater than zero.");
      const meal = document.getElementById("s-meal").value;
      const per = C.recipePerServing(r.items || [], r.servings);
      if (per.invalid) return toast("This recipe needs a serving count greater than zero.");
      const targetDay = tab === "journal" ? journalCursor : dayISO;
      addEntry(targetDay, meal, {
        id: uid("e"),
        kind: "recipe",
        recipeId: r.id,
        name: r.name,
        grams: null,
        portionName: qty + (qty === 1 ? " serving" : " servings"),
        kcal: per.kcal * qty,
        protein: per.protein * qty,
        carbs: per.carbs * qty,
        fat: per.fat * qty,
        time: document.getElementById("s-time").value,
        note: document.getElementById("s-note").value,
        servings: qty,
      });
      dismissSheet();
      toast("Servings added to your journal.");
      return;
    }
    if (act === "weigh-in") {
      showSheet({ type: "weigh-in" });
      return;
    }
    if (act === "save-weight") {
      const date = document.getElementById("w-date").value;
      const weight = Number(document.getElementById("w-weight").value);
      if (!date || !weight) return toast("Add a date and weight.");
      state.weights = (state.weights || []).filter((w) => w.date !== date);
      state.weights.push({ date, weight });
      state.weights.sort((a, b) => a.date.localeCompare(b.date));
      saveState();
      dismissSheet();
      toast("Weigh-in saved.");
      return;
    }
    if (act === "del-weight") {
      const date = el.getAttribute("data-date");
      state.weights = state.weights.filter((w) => w.date !== date);
      saveState();
      render();
      return;
    }
    if (act === "habit-toggle") {
      const i = Number(el.getAttribute("data-week"));
      const hid = el.getAttribute("data-habit");
      const target = Number(el.getAttribute("data-target") || 2);
      const week = state.plan.weeks[i];
      const cur = Number(week.checks[hid] || 0);
      week.checks[hid] = cur >= target ? 0 : target;
      saveState();
      render();
      return;
    }
    if (act === "pace-weeks" || act === "pace-intensity" || act === "pace-recommended") {
      const p = state.profile;
      if (!p) return;
      ["p-age", "p-weight", "p-height", "p-goal"].forEach((id) => {
        const eln = document.getElementById(id);
        if (!eln) return;
        const key = { "p-age": "age", "p-weight": "weight", "p-height": "height", "p-goal": "goalWeight" }[id];
        p[key] = Number(eln.value);
      });
      if (document.getElementById("p-sex")) p.sex = document.getElementById("p-sex").value;
      if (document.getElementById("p-activity")) p.activity = document.getElementById("p-activity").value;
      if (act === "pace-weeks") applyPaceTo(p, "weeks", el.getAttribute("data-weeks"));
      else if (act === "pace-intensity") applyPaceTo(p, "intensity", el.getAttribute("data-id"));
      else applyPaceTo(p, "recommended");
      render();
      return;
    }
    if (act === "recalc-plan") {
      const t = targets();
      const latest = lastItem((state.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date)));
      const fromLb = latest ? toLb(latest.weight) : t.weightLb;
      state.plan = buildPlan(today, fromLb);
      saveState();
      toast("Plan updated from where you are now.");
      return;
    }
    if (act === "units") {
      const next = el.getAttribute("data-u");
      if (next === state.profile.units) return;
      if (next === "metric") {
        state.profile.weight = C.round1(C.lbToKg(state.profile.weight));
        state.profile.height = C.round1(C.inToCm(state.profile.height));
        state.profile.goalWeight = C.round1(C.lbToKg(state.profile.goalWeight));
        state.weights = (state.weights || []).map((w) => Object.assign({}, w, { weight: C.round1(C.lbToKg(w.weight)) }));
        if (window.PPGym) state.gym = window.PPGym.convertGymUnits(state.gym, true);
      } else {
        state.profile.weight = C.round1(C.kgToLb(state.profile.weight));
        state.profile.height = C.round1(C.cmToIn(state.profile.height));
        state.profile.goalWeight = C.round1(C.kgToLb(state.profile.goalWeight));
        state.weights = (state.weights || []).map((w) => Object.assign({}, w, { weight: C.round1(C.kgToLb(w.weight)) }));
        if (window.PPGym) state.gym = window.PPGym.convertGymUnits(state.gym, false);
      }
      state.profile.units = next;
      saveState();
      render();
      return;
    }
    if (act === "save-profile") {
      const p = state.profile;
      const age = Number(document.getElementById("p-age").value);
      const weight = Number(document.getElementById("p-weight").value);
      const height = Number(document.getElementById("p-height").value);
      const goalWeight = Number(document.getElementById("p-goal").value);
      const err = C.validateStats({ age, weight, height, goalWeight, units: p.units });
      if (err) return toast(err);
      const oldDir = C.directionOf(
        p.units === "metric" ? C.kgToLb(p.weight) : p.weight,
        p.units === "metric" ? C.kgToLb(p.goalWeight) : p.goalWeight
      );
      p.age = age;
      p.sex = document.getElementById("p-sex").value;
      p.weight = weight;
      p.height = height;
      p.goalWeight = goalWeight;
      p.activity = document.getElementById("p-activity").value;
      p.manualCalories = false;
      p.manualMacros = false;
      if (document.getElementById("p-goal-date") && document.getElementById("p-goal-date").value) {
        if (p.paceMode !== "intensity") applyPaceTo(p, "date", document.getElementById("p-goal-date").value);
      }
      const newDir = C.directionOf(
        p.units === "metric" ? C.kgToLb(p.weight) : p.weight,
        p.units === "metric" ? C.kgToLb(p.goalWeight) : p.goalWeight
      );
      if (oldDir !== newDir && p.paceMode === "weekly") {
        p.weeklyLb = null;
        p.paceMode = "timeframe";
        p.goalWeeks = "";
        p.goalDate = "";
      }
      const t = targets();
      if (!t || !t.valid) return toast("Check the numbers and try again.");
      p.weeklyLb = t.weeklyLb;
      p.goalWeeks = t.goalWeeks;
      p.goalDate = t.goalDate;
      p.intensity = t.intensity;
      state.plan = buildPlan(today, t.weightLb);
      saveState();
      toast("Profile and plan updated.");
      return;
    }
    if (act === "save-targets") {
      const p = state.profile;
      const cal = Number(document.getElementById("p-cal").value);
      const pro = Number(document.getElementById("p-pro").value);
      const carb = Number(document.getElementById("p-carb").value);
      const fat = Number(document.getElementById("p-fat").value);
      if (![cal, pro, carb, fat].every((n) => isFinite(n) && n >= 0)) {
        return toast("Enter calorie and macro targets of zero or more.");
      }
      p.calorieTarget = cal;
      p.proteinG = pro;
      p.carbsG = carb;
      p.fatG = fat;
      p.manualCalories = true;
      p.manualMacros = true;
      const wEl = document.getElementById("p-weekly");
      if (wEl && wEl.value !== "") {
        const raw = Number(wEl.value);
        if (!isFinite(raw)) return toast("Enter a weekly change as a number.");
        p.weeklyLb = p.units === "metric" ? C.round1(C.kgToLb(raw)) : raw;
        p.paceMode = "weekly";
        const t = targets();
        if (t) {
          p.goalWeeks = t.goalWeeks;
          p.goalDate = t.goalDate;
          p.intensity = t.intensity;
        }
      }
      saveState();
      toast("Targets saved.");
      return;
    }
    if (act === "theme") {
      if (!state.settings) state.settings = { theme: "dark", palette: "midnight" };
      state.settings.theme = el.getAttribute("data-th");
      saveState();
      render();
      return;
    }
    if (act === "palette") {
      if (!state.settings) state.settings = { theme: "dark", palette: "midnight" };
      state.settings.palette = el.getAttribute("data-p");
      saveState();
      render();
      return;
    }
    if (act === "install") {
      if (deferredInstall) {
        deferredInstall.prompt();
        deferredInstall = null;
        render();
      }
      return;
    }
    if (act === "billing-select") {
      const billing = window.PPBilling;
      if (!billing) return;
      billing.selectPlan(el.getAttribute("data-plan"));
      render();
      return;
    }
    if (act === "billing-retry") {
      const billing = window.PPBilling;
      if (!billing) return;
      billing.loadProducts().then(() => render()).catch(() => render());
      return;
    }
    if (act === "billing-buy") {
      const billing = window.PPBilling;
      if (!billing) return;
      const plan = (billing.snapshot() && billing.snapshot().selectedPlan) || "yearly";
      billing
        .purchase(plan)
        .then(() => {
          render();
        })
        .catch(() => {
          render();
        });
      return;
    }
    if (act === "billing-restore") {
      const billing = window.PPBilling;
      if (!billing) return;
      billing
        .restore()
        .then(() => {
          render();
        })
        .catch(() => {
          render();
        });
      return;
    }
    if (act === "billing-manage") {
      const billing = window.PPBilling;
      if (!billing) return;
      billing.manage().catch((err) => toast(err.message || "Could not open subscription settings."));
      return;
    }
    if (act === "export-backup") {
      downloadFile("prep-progress-backup.json", backupJSON(), "application/json");
      toast("Backup ready.");
      return;
    }
    if (act === "export-journal-csv") {
      downloadFile("prep-progress-journal.csv", journalCSV(), "text/csv");
      toast("Journal CSV ready.");
      return;
    }
    if (act === "open-signin") {
      if (!rootCloud()) return;
      showSheet({ type: "sign-in", step: "email", email: "", error: "" });
      return;
    }
    if (act === "signin-email") {
      showSheet({ type: "sign-in", step: "email", email: (sheet && sheet.email) || "", error: "" });
      return;
    }
    if (act === "signin-code") {
      showSheet({ type: "sign-in", step: "code", email: (sheet && sheet.email) || "", error: "" });
      return;
    }
    if (act === "signin-check") {
      showSheet({ type: "sign-in", step: "check", email: (sheet && sheet.email) || "", error: "" });
      return;
    }
    if (act === "dismiss-link-note") {
      signedInViaLinkNote = false;
      render();
      return;
    }
    if (act === "dismiss-nudge") {
      syncNudge = false;
      if (!state.settings) state.settings = { theme: "dark", palette: "midnight" };
      state.settings.dismissedSyncNudge = true;
      saveState();
      render();
      return;
    }
    if (act === "send-otp") {
      const cloud = rootCloud();
      if (!cloud) return;
      const input = document.getElementById("auth-email");
      const email = ((input && input.value) || (sheet && sheet.email) || "").trim();
      authBusy = true;
      sheet = Object.assign({}, sheet || { type: "sign-in" }, { email: email, error: "" });
      render();
      cloud
        .sendOtp(email)
        .then((addr) => {
          authBusy = false;
          showSheet({ type: "sign-in", step: "check", email: addr, error: "" });
          toast("Link sent. Check your email.");
        })
        .catch((err) => {
          authBusy = false;
          sheet = Object.assign({}, sheet || { type: "sign-in" }, { email: email, error: err.message || "Could not send the code." });
          render();
        });
      return;
    }
    if (act === "verify-otp") {
      const cloud = rootCloud();
      if (!cloud) return;
      const code = ((document.getElementById("auth-code") || {}).value || "").trim();
      authBusy = true;
      if (sheet) sheet.error = "";
      render();
      cloud
        .verifyOtp(sheet && sheet.email, code)
        .then(() => cloud.afterLogin())
        .then((result) => {
          authBusy = false;
          syncNudge = false;
          if (state.settings) state.settings.dismissedSyncNudge = true;
          saveState({ skipSync: true });
          if (result && result.action === "conflict") {
            /* sheet is opened by onConflict */
            return;
          }
          dismissSheet();
          toast(result && result.action === "pull" ? "Signed in. Cloud copy loaded." : "Signed in. Progress will be saved to the cloud.");
        })
        .catch((err) => {
          authBusy = false;
          if (sheet) sheet.error = err.message || "That code didn't work.";
          render();
        });
      return;
    }
    if (act === "paywall-signin-open") {
      paywallAuth.open = true;
      paywallAuth.error = "";
      paywallAuth.noAccess = false;
      showSheet({ type: "paywall-signin", step: "otp", email: paywallAuth.email || "", error: "" });
      return;
    }
    if (act === "paywall-signin-cancel") {
      paywallAuth.open = false;
      paywallAuth.error = "";
      dismissSheet();
      render();
      return;
    }
    if (act === "paywall-otp") {
      capturePaywallAuth();
      showSheet({ type: "paywall-signin", step: "otp", email: (sheet && sheet.email) || paywallAuth.email || "", error: "" });
      return;
    }
    if (act === "paywall-password") {
      capturePaywallAuth();
      showSheet({ type: "paywall-signin", step: "password", email: (sheet && sheet.email) || paywallAuth.email || "", error: "" });
      return;
    }
    if (act === "paywall-send-otp") {
      const cloud = rootCloud();
      if (!cloud) return;
      const input = document.getElementById("auth-email");
      const email = ((input && input.value) || (sheet && sheet.email) || paywallAuth.email || "").trim();
      if (otpCooldownLeft() && sheet && sheet.step === "otp-code") return;
      authBusy = true;
      paywallAuth.email = email;
      sheet = Object.assign({}, sheet || { type: "paywall-signin" }, { type: "paywall-signin", email: email, error: "" });
      render();
      cloud
        .sendOtp(email)
        .then((addr) => {
          authBusy = false;
          startOtpCooldown();
          showSheet({ type: "paywall-signin", step: "otp-code", email: addr, error: "" });
        })
        .catch((err) => {
          authBusy = false;
          sheet = Object.assign({}, sheet || { type: "paywall-signin" }, { type: "paywall-signin", step: (sheet && sheet.step) || "otp", email: email, error: err.message || "Could not send the code." });
          render();
        });
      return;
    }
    if (act === "paywall-verify-otp") {
      const cloud = rootCloud();
      const billing = window.PPBilling;
      if (!cloud || !billing) return;
      const code = ((document.getElementById("auth-code") || {}).value || "").trim();
      authBusy = true;
      if (sheet) sheet.error = "";
      render();
      cloud
        .verifyOtp(sheet && sheet.email, code)
        .then(() => billing.refreshEntitlement({ silent: true }))
        .then((snap) => finishPaywallSignIn(snap))
        .catch((err) => {
          authBusy = false;
          if (sheet) sheet.error = err.message || "That code didn't work.";
          render();
        });
      return;
    }
    if (act === "paywall-signin") {
      const cloud = rootCloud();
      const billing = window.PPBilling;
      if (!cloud || !billing) return;
      const email = ((document.getElementById("paywall-email") || {}).value || "").trim();
      const password = (document.getElementById("paywall-password") || {}).value || "";
      paywallAuth = { open: true, email: email, password: password, error: "", busy: true, noAccess: false };
      authBusy = true;
      if (sheet) sheet.error = "";
      render();
      cloud
        .signInPassword(email, password)
        .then(() => billing.refreshEntitlement({ silent: true }))
        .then((snap) => finishPaywallSignIn(snap))
        .catch((err) => {
          authBusy = false;
          paywallAuth.busy = false;
          paywallAuth.error = err.message || "Could not sign in.";
          if (sheet) sheet.error = paywallAuth.error;
          render();
        });
      return;
    }
    if (act === "sign-out") {
      const cloud = rootCloud();
      if (!cloud) return;
      cloud.signOut().then(() => {
        if (window.PPBilling && window.PPBilling.clearComplimentary) window.PPBilling.clearComplimentary();
        paywallAuth.noAccess = false;
        toast("Signed out. Your data is still on this phone.");
        render();
      });
      return;
    }
    if (act === "delete-account") {
      const cloud = rootCloud();
      if (!cloud) return;
      if (!confirm("Delete your Prep & Progress cloud account and backup? This cannot be undone. Data on this phone is not erased unless you also choose that.")) return;
      const alsoLocal = confirm("Also erase the copy on this phone? Cancel to keep local data and only remove the cloud account.");
      cloud
        .deleteAccount()
        .then(() => {
          if (window.PPBilling && window.PPBilling.clearComplimentary) window.PPBilling.clearComplimentary();
          if (alsoLocal) {
            state = defaultState();
            localStorage.removeItem(STORE_KEY);
            onb = { step: 0, draft: emptyDraft() };
            tab = "today";
            toast("Cloud account and this phone’s data were deleted.");
          } else {
            toast("Cloud account deleted. This phone still has your data.");
          }
          dismissSheet();
          render();
        })
        .catch((err) => toast(err.message || "Could not delete the account."));
      return;
    }
    if (act === "resolve-conflict") {
      const cloud = rootCloud();
      const choice = el.getAttribute("data-choice");
      if (!cloud || !choice) return;
      cloud
        .syncNow(choice)
        .then(() => {
          dismissSheet();
          toast(choice === "cloud" ? "Cloud copy is now on this phone." : "This phone’s data is now the cloud copy.");
        })
        .catch((err) => toast(err.message || "Could not finish the merge."));
      return;
    }
    if (act === "reset-data") {
      if (!confirm("Erase your profile, journal, and everything in this app on this device? This cannot be undone.")) return;
      state = defaultState();
      localStorage.removeItem(STORE_KEY);
      if (window.PPSuggest) window.PPSuggest.clearKey();
      aiRecipes = [];
      aiError = "";
      aiModelUsed = "";
      aiKeyDraft = "";
      onb = { step: 0, draft: emptyDraft() };
      tab = "today";
      dismissSheet();
      toast("All local data cleared.");
      return;
    }
  }

  /* ---------- Init ---------- */
  async function init() {
    state = loadState();
    applyTheme();
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        if ((state.settings || {}).theme === "system") applyTheme();
      });
    } catch (e) {}
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncKeyboardChrome);
      window.visualViewport.addEventListener("scroll", syncKeyboardChrome);
    }
    window.addEventListener("focusin", (ev) => {
      const el = ev.target;
      if (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName)) {
        setTimeout(() => {
          try {
            el.scrollIntoView({ block: "center", behavior: "smooth" });
          } catch (err) {
            el.scrollIntoView(true);
          }
        }, 350);
      }
    });
    window.addEventListener("focusout", () => setTimeout(syncKeyboardChrome, 50));
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && sheet) {
        ev.preventDefault();
        requestSheetBack();
      }
    });
    document.addEventListener("visibilitychange", () => {
      const ui = ensureGymUI();
      if (ui && state.gym && state.gym.rest) ui.tickRest();
    });
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstall = e;
    });
    ensureGym();
    applyHashTab();
    if (tab !== "today" && window.PPBoot && window.PPBoot.ensureForTab) {
      window.PPBoot.ensureForTab(tab).then(() => render()).catch(() => {});
    }
    window.addEventListener("hashchange", () => {
      applyHashTab();
      const boot = window.PPBoot;
      if (boot && boot.ensureForTab) boot.ensureForTab(tab).then(() => render()).catch(() => render());
      else render();
    });
    if (state.gym && state.gym.settings) {
      gymDraft.goal = state.gym.settings.lastGoal || gymDraft.goal;
      gymDraft.days = state.gym.settings.lastDays || gymDraft.days;
      gymDraft.equipment = state.gym.settings.lastEquipment || gymDraft.equipment;
      gymDraft.sport = state.gym.settings.lastSport || "";
    }
    if (state.profile && !state.plan) {
      const t = targets();
      state.plan = buildPlan(C.localISODate(), t && t.weightLb);
      saveState();
    }
    if (window.PPBilling) {
      window.PPBilling.onChange(() => {
        if (paywallAuth.open || (sheet && sheet.type === "paywall-signin")) return;
        if (window.PPBilling.gated()) render();
      });
      window.PPBilling.init().then(() => {
        if (window.PPBilling.gated()) render();
      }).catch(() => {
        if (window.PPBilling.gated()) render();
      });
    }
    render();
    const foodsReadySoon = loadFoods().then(() => render());
    const recipesLater = new Promise((resolve) => {
      const later = window.PPUtil && window.PPUtil.idle ? window.PPUtil.idle : (fn) => setTimeout(fn, 1);
      later(() => {
        loadRecipes().then(() => {
          render();
          resolve();
        });
      }, 1200);
    });
    window.addEventListener("pagehide", writeStateNow);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") writeStateNow();
      if (document.visibilityState === "visible" && window.PPBilling && window.PPBilling.gated()) {
        window.PPBilling.refreshEntitlement({ silent: true }).then(() => {
          if (!paywallAuth.open && !(sheet && sheet.type === "paywall-signin")) render();
        }).catch(() => {});
      }
    });
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || window.__ppReloading) return;
        window.__ppReloading = true;
        location.reload();
      });
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch((err) => console.warn("SW register failed", err));
    }
    if (window.PPCloud && window.PPCloud.isEnabled()) {
      let boot = null;
      try {
        boot = await window.PPCloud.init({
          getState: () => state,
          applyState: (data) => {
            const next = defaultState();
            next.profile = data.profile || null;
            next.logs = data.logs || {};
            next.weights = data.weights || [];
            next.recipes = data.recipes || [];
            next.customFoods = data.customFoods || [];
            next.favorites = data.favorites || [];
            next.recentsHidden = data.recentsHidden || {};
            next.plan = data.plan || null;
            next.settings = Object.assign({ theme: "dark", palette: "midnight" }, data.settings || {});
            next.achievements = Object.assign({ unlocked: {}, seen: {} }, data.achievements || {});
            next.gym = window.PPGym ? window.PPGym.migrateGym(data.gym) : data.gym || null;
            next.mealPlan = data.mealPlan || null;
            next.mealShop = data.mealShop || [];
            next.partners = window.PPPartners ? window.PPPartners.migratePartners(data.partners) : data.partners || null;
            next.progressMeta = window.PPProgress ? window.PPProgress.migrateMeta(data.progressMeta) : data.progressMeta || [];
            next.tombstones = data.tombstones || {};
            state = next;
            saveState({ skipSync: true });
            applyTheme();
            render();
          },
          onStatus: () => {
            const el = document.querySelector(".sync-status");
            if (!el || !window.PPCloud) return;
            const st = window.PPCloud.getStatus();
            const cls = !st.online || st.status === "offline" ? "offline" : st.status === "syncing" ? "syncing" : st.status === "error" ? "error" : "saved";
            el.className = "sync-status " + cls;
            el.textContent = window.PPCloud.labelForStatus() || "Saved";
          },
          onSession: () => {},
          onConflict: (info) => {
            showSheet({
              type: "sync-conflict",
              local: info.local,
              cloud: info.cloud,
              localAt: info.localAt,
              cloudAt: info.cloudAt,
            });
          },
        });
      } catch (err) {
        console.warn("Cloud sync init failed", err);
      }
      if (boot && boot.via && window.PPCloud && window.PPCloud.isSignedIn()) {
        signedInViaLinkNote = true;
      }
      if (window.PPBilling && window.PPBilling.gated()) {
        try {
          await window.PPBilling.refreshEntitlement({ silent: true });
        } catch (err) {}
      }
    }
    render();
    await foodsReadySoon;
    await recipesLater;
  }

  window.PPApp = {
    init,
    PALETTES,
    applyTheme,
    currentPalette,
    downloadFile,
    getState: () => state,
    setState: (s) => {
      state = Object.assign(defaultState(), s);
      saveState({ immediate: true });
    },
    searchFoods,
    unpackFoods,
    loadFoods,
    loadFoodExtras,
    flushSave: writeStateNow,
    targets,
    dayTotals,
    dayEntries,
    journalCSV,
    backupJSON,
    importBackup,
    importUserFoods,
    addEntry,
    entryFromFood,
    findFood,
    recentFoods: (q, limit) => recentFoods(q || "", limit || 20),
    foods: () => foods,
    builtinRecipes: () => builtinRecipes,
    suggestRank: (opts) => (window.PPSuggest ? window.PPSuggest.rank(opts) : null),
    setTab: (t) => {
      tab = resolveTab(t);
      writeTabHash(tab);
      try { window.scrollTo(0, 0); } catch (err) {}
      if (t === "journal") journalCursor = dayISO;
      if (t === "gym") gymView = state.gym && state.gym.activeWorkout ? "live" : "home";
      if (t === "coach") coachView = "home";
      if (t === "foods" || t === "meals") loadFoodExtras();
      const boot = window.PPBoot;
      if (boot && boot.ensureForTab) boot.ensureForTab(t).then(() => render()).catch(() => render());
      render();
    },
    setGymView: (v) => {
      gymView = v || "home";
      render();
    },
    setCoachView: (v) => {
      coachView = v || "home";
      render();
    },
    dayTargets,
    setDay: (iso) => {
      dayISO = iso;
      journalCursor = iso;
    },
    render,
    STORE_KEY,
    MEALS,
    achievements: () => (window.PPAchievements ? window.PPAchievements.compute(state, { today: C.localISODate(), targets: targets() }) : null),
    cloud: () => window.PPCloud || null,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
