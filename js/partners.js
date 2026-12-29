/* Prep & Progress — training partner invites, opt-in sharing, and weekly challenges.
   Network calls use the signed-in Supabase session. Signed-out users stay local. */
(function (root) {
  const SHARE_KEYS = [
    { id: "streaks", label: "Streaks" },
    { id: "prs", label: "PRs" },
    { id: "volume", label: "Weekly volume" },
    { id: "mat", label: "Mat sessions" },
    { id: "food", label: "Food logs" },
    { id: "weight", label: "Weight" },
    { id: "photos", label: "Progress photos" },
  ];

  function defaultPartners() {
    return {
      link: null,
      inviteCode: "",
      share: { streaks: true, prs: true, volume: true, mat: true, food: false, weight: false, photos: false },
      challenge: null,
      session: null,
      partnerView: null,
    };
  }

  function migratePartners(raw) {
    const blank = defaultPartners();
    const p = raw && typeof raw === "object" ? raw : blank;
    p.share = Object.assign(blank.share, p.share || {});
    p.share.food = !!p.share.food;
    p.share.weight = !!p.share.weight;
    p.share.photos = !!p.share.photos;
    return p;
  }

  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
    return out;
  }

  function snapshotForShare(state, share) {
    const s = state || {};
    const flags = migratePartners({ share: share }).share;
    const gym = s.gym || {};
    const out = { updatedAt: new Date().toISOString() };
    if (flags.streaks && root.PPGym && root.PPGym.gymStreak) out.streak = root.PPGym.gymStreak(gym, root.PPCalc && root.PPCalc.localISODate());
    if (flags.prs) out.prs = gym.prs || {};
    if (flags.volume && root.PPGym && root.PPGym.weeklyVolume) out.volume = root.PPGym.weeklyVolume(gym, root.PPCalc && root.PPCalc.localISODate());
    if (flags.mat) out.matSessions = (gym.matSessions || []).slice(-14);
    if (flags.food) out.logs = s.logs || {};
    if (flags.weight) out.weights = s.weights || [];
    if (flags.photos) out.progressMeta = s.progressMeta || [];
    return out;
  }

  function visiblePartner(snapshot, share) {
    const flags = migratePartners({ share: share }).share;
    const src = snapshot || {};
    const out = {};
    if (flags.streaks) out.streak = src.streak || null;
    if (flags.prs) out.prs = src.prs || {};
    if (flags.volume) out.volume = src.volume || [];
    if (flags.mat) out.matSessions = src.matSessions || [];
    if (flags.food) out.logs = src.logs || {};
    if (flags.weight) out.weights = src.weights || [];
    if (flags.photos) out.progressMeta = src.progressMeta || [];
    return out;
  }

  function challengeProgress(challenge, mine, theirs) {
    const c = challenge || {};
    const kind = c.kind || "sessions";
    const a = Number((mine && mine[kind]) || 0);
    const b = Number((theirs && theirs[kind]) || 0);
    return { kind: kind, mine: a, theirs: b, leader: a === b ? "tie" : a > b ? "you" : "partner" };
  }

  function cloud() {
    return root.PPCloud && root.PPCloud.isEnabled && root.PPCloud.isEnabled() ? root.PPCloud : null;
  }

  async function rest(path, opts) {
    const c = cloud();
    if (!c || !c.isSignedIn || !c.isSignedIn()) throw new Error("Sign in to use training partners.");
    const cfg = root.PPConfig || {};
    const sess = c.getSession ? c.getSession() : null;
    const res = await fetch(String(cfg.SUPABASE_URL || "").replace(/\/$/, "") + path, {
      method: (opts && opts.method) || "GET",
      headers: {
        apikey: cfg.SUPABASE_ANON_KEY,
        Authorization: "Bearer " + ((sess && sess.access_token) || cfg.SUPABASE_ANON_KEY),
        "Content-Type": "application/json",
        Prefer: (opts && opts.prefer) || "return=representation",
      },
      body: opts && opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error((json && (json.message || json.error)) || "Partner request failed.");
    return json;
  }

  async function createInvite() {
    const code = makeCode();
    const user = cloud() && cloud().getUser ? cloud().getUser() : null;
    if (!user) throw new Error("Sign in to invite a partner.");
    await rest("/rest/v1/partner_invites", {
      method: "POST",
      body: { code: code, from_user: user.id, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() },
    });
    return code;
  }

  async function publishSnapshot(state, share) {
    const user = cloud() && cloud().getUser ? cloud().getUser() : null;
    if (!user) return null;
    const snap = snapshotForShare(state, share);
    const links = await rest("/rest/v1/partner_links?or=(user_a.eq." + user.id + ",user_b.eq." + user.id + ")&select=*");
    const link = links && links[0];
    if (!link) return null;
    const patch = link.user_a === user.id ? { snapshot_a: snap, share_a: share } : { snapshot_b: snap, share_b: share };
    await rest("/rest/v1/partner_links?id=eq." + link.id, { method: "PATCH", body: patch });
    return snap;
  }

  async function acceptInvite(code) {
    const user = cloud() && cloud().getUser ? cloud().getUser() : null;
    if (!user) throw new Error("Sign in to accept a partner invite.");
    const rows = await rest("/rest/v1/partner_invites?code=eq." + encodeURIComponent(String(code || "").toUpperCase()) + "&select=*");
    const invite = rows && rows[0];
    if (!invite) throw new Error("That invite code was not found.");
    if (invite.from_user === user.id) throw new Error("You cannot accept your own invite.");
    const link = await rest("/rest/v1/partner_links", {
      method: "POST",
      body: { user_a: invite.from_user, user_b: user.id, share_a: defaultPartners().share, share_b: defaultPartners().share },
    });
    return Array.isArray(link) ? link[0] : link;
  }

  const api = {
    SHARE_KEYS: SHARE_KEYS,
    defaultPartners: defaultPartners,
    migratePartners: migratePartners,
    makeCode: makeCode,
    snapshotForShare: snapshotForShare,
    visiblePartner: visiblePartner,
    challengeProgress: challengeProgress,
    createInvite: createInvite,
    acceptInvite: acceptInvite,
    publishSnapshot: publishSnapshot,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPPartners = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
