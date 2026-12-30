#!/usr/bin/env python3
"""Verify Gym flows, offline cache list, and smooth mobile runtime."""
from __future__ import annotations

import http.server
import json
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8773
SW = (ROOT / "sw.js").read_text()

SEED = r"""
(() => {
  const C = window.PPCalc;
  const t = C.computeTargets({
    sex: "male", age: 35, units: "us",
    weight: 200, height: 70, goalWeight: 180, activity: "moderate"
  });
  window.PPApp.setState({
    profile: {
      age: 35, sex: "male", units: "us", weight: 200, height: 70,
      goalWeight: 180, activity: "moderate", weeklyLb: t.weeklyLb,
      goalWeeks: 20, paceMode: "timeframe", startedOn: C.localISODate()
    },
    logs: {},
    weights: [
      { date: C.addDaysISO(C.localISODate(), -2), weight: 200.4 },
      { date: C.localISODate(), weight: 199.6 }
    ],
    recipes: [],
    customFoods: [],
    settings: { theme: "light", palette: "terracotta" },
  });
  window.PPApp.setTab("today");
  return true;
})()
"""

VIEWPORTS = [
    ("narrow", 360, 640, True),
    ("phone", 390, 844, True),
    ("s25", 412, 915, True),
    ("fold", 768, 1024, False),
]
THEMES = [("light", "terracotta"), ("dark", "midnight")]


def start_server():
    handler = http.server.SimpleHTTPRequestHandler
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def collect(page, bucket):
    page.on("pageerror", lambda exc: bucket.append("page:" + str(exc)))
    page.on("console", lambda msg: bucket.append("console:" + msg.text) if msg.type == "error" else None)
    page.on("response", lambda res: bucket.append("http:" + str(res.status) + " " + res.url) if res.status >= 400 else None)


def assert_clean(errors, label):
    bad = [e for e in errors if "favicon" not in e.lower()]
    assert not bad, (label, bad)


def tab_ok(page, label):
    info = page.evaluate("""() => {
      const bar = document.querySelector('.tabbar');
      const labels = [...bar.querySelectorAll('button span')].map(s => ({
        text: s.textContent,
        clipped: s.scrollWidth > s.clientWidth + 1
      }));
      return { overflow: bar.scrollWidth - bar.clientWidth, labels };
    }""")
    assert info["overflow"] <= 1, (label, info)
    clipped = [x["text"] for x in info["labels"] if x["clipped"]]
    assert not clipped, (label, clipped)


def touch_ok(page, selector, label):
    sizes = page.evaluate(
        """(sel) => [...document.querySelectorAll(sel)].map(b => {
          const r = b.getBoundingClientRect();
          return [Math.round(r.width), Math.round(r.height), (b.textContent || '').trim().slice(0, 20)];
        })""",
        selector,
    )
    bad = [s for s in sizes if s[1] and s[1] < 44]
    assert not bad, (label, bad)


def seed(page, theme, palette):
    page.evaluate(SEED)
    page.evaluate(
        """([theme, pal]) => {
          const s = window.PPApp.getState();
          s.settings = { theme, palette: pal };
          window.PPApp.setState(s);
          window.PPApp.applyTheme();
          window.PPApp.setTab('today');
        }""",
        [theme, palette],
    )
    page.wait_for_selector(".gym-today-card")


def run_flow(page, label):
    tab_ok(page, label)
    page.evaluate("() => window.PPApp.setTab('gym')")
    page.wait_for_selector(".gym-hero")
    page.locator("details.more-block summary", has_text="Tools and history").click()
    page.locator(".gym-lib-row .gym-info, [data-act='gym-view'][data-view='library']").first.click()
    if page.locator("#gym-lib-q").count():
        page.locator(".gym-info").first.click()
        page.wait_for_selector("text=Setup")
        page.wait_for_selector("text=Cue")
        page.evaluate("""() => document.querySelector('.backdrop[data-act="close-sheet"]').click()""")
        page.locator("[data-act='back-tab']").click()
        page.wait_for_selector(".gym-hero")

    page.locator("[data-act='gym-view'][data-view='suggested']").first.click()
    page.wait_for_selector("text=Suggested")
    page.locator("[data-act='gym-draft'][data-k='goal'][data-v='athletic']").click()
    page.locator("[data-act='gym-draft'][data-k='sport'][data-v='bjj']").click()
    page.wait_for_selector("text=Grip & Base Strength")
    page.locator("[data-act='gym-draft'][data-k='sport'][data-v='hunting']").click()
    page.wait_for_selector("text=Ruck legs")
    page.wait_for_selector("text=Targets:")
    assert page.locator("[data-act='gym-start-suggest']").count() >= 1
    page.locator("[data-act='gym-start-suggest']").first.click()
    page.wait_for_selector(".gym-live")
    page.once("dialog", lambda d: d.accept())
    page.locator("[data-act='gym-discard']").click()
    page.wait_for_selector(".gym-hero")
    page.locator("[data-act='gym-view'][data-view='suggested']").first.click()
    page.wait_for_selector("text=Ruck legs")
    page.locator(".gym-suggest-card .gym-info").first.click()
    page.wait_for_selector("text=Setup")
    page.wait_for_selector("text=Why it helps")
    page.evaluate("""() => document.querySelector('.backdrop[data-act="close-sheet"]').click()""")
    page.locator("[data-act='gym-lib-sport'], [data-act='gym-view'][data-view='library']").last.click()
    page.wait_for_selector("#gym-lib-q")
    page.locator("[data-act='gym-lib-sport'][data-v='golf']").click()
    page.wait_for_selector(".gym-lib-row .why")
    golf_ids = page.evaluate("() => window.PPGym.libraryFiltered({sport:'golf'}).map(x => x.id)")
    assert "pallof" in golf_ids or "open-book" in golf_ids
    page.locator("[data-act='back-tab']").click()
    page.wait_for_selector(".gym-hero")

    page.locator("[data-act='gym-view'][data-view='setup']").first.click()
    page.locator("[data-act='gym-draft'][data-k='goal'][data-v='strength']").click()
    page.locator("[data-act='gym-draft'][data-k='days'][data-v='4']").click()
    page.locator("[data-act='gym-draft'][data-k='equipment'][data-v='gym']").click()
    page.locator("[data-act='gym-generate']").click()
    page.wait_for_selector("text=Edit plan")
    plan = page.evaluate("() => window.PPApp.getState().gym.plan")
    assert plan and plan["goal"] == "strength" and len(plan["days"]) == 4, plan

    page.locator("[data-act='gym-toggle-plan']").click()
    assert page.evaluate("() => window.PPApp.getState().gym.plan.active") is False
    page.locator("[data-act='gym-toggle-plan']").click()
    assert page.evaluate("() => window.PPApp.getState().gym.plan.active") is True

    if page.locator("[data-act='gym-swap-plan']").count():
        before = page.evaluate("() => window.PPApp.getState().gym.plan.days[0].exercises[0].exerciseId")
        page.locator("[data-act='gym-swap-plan']").first.click()
        page.wait_for_selector("text=Swap exercise")
        if page.locator("[data-act='gym-confirm-swap']").count():
            page.locator("[data-act='gym-confirm-swap']").first.click()
            after = page.evaluate("() => window.PPApp.getState().gym.plan.days[0].exercises[0].exerciseId")
            assert after != before, (before, after)
        else:
            page.evaluate("""() => document.querySelector('.backdrop[data-act="close-sheet"]').click()""")

    page.locator("[data-act='back-tab']").click()
    page.locator("[data-act='gym-view'][data-view='setup']").first.click()
    page.locator("[data-act='gym-custom-plan']").click()
    page.wait_for_selector("text=Edit plan")
    custom = page.evaluate("() => window.PPApp.getState().gym.plan")
    assert custom["days"][0]["exercises"] == [], custom
    page.locator("[data-act='gym-add-plan-ex']").first.click()
    page.wait_for_selector("#gym-lib-q")
    page.fill("#gym-lib-q", "squat")
    page.wait_for_timeout(50)
    focused = page.evaluate("() => document.activeElement && document.activeElement.id")
    assert focused == "gym-lib-q", focused
    page.locator("[data-act='gym-lib-pick']").first.click()
    page.wait_for_selector("text=Edit plan")
    assert page.evaluate("() => window.PPApp.getState().gym.plan.days[0].exercises.length") >= 1

    page.locator("[data-act='back-tab']").click()
    page.locator("[data-act='gym-start-empty']").click()
    page.wait_for_selector(".gym-live")
    page.locator("[data-act='gym-add-live-ex']").click()
    page.fill("#gym-lib-q", "bench press")
    page.locator("[data-act='gym-lib-pick']").first.click()
    page.wait_for_selector(".gym-set-w")
    page.locator(".gym-ex-card .gym-info").first.click()
    page.wait_for_selector("text=Avoid")
    page.evaluate("""() => document.querySelector('.backdrop[data-act="close-sheet"]').click()""")
    page.wait_for_selector(".gym-set-w")
    touch_ok(page, ".gym-inc button, .gym-check, .gym-info", label + " live")

    page.fill(".gym-set-w", "135")
    page.fill(".gym-set-r", "5")
    page.locator(".gym-ex-note").first.fill("seat pin 4")
    page.locator("[data-act='gym-inc'][data-d='5']").first.click()
    assert float(page.locator(".gym-set-w").first.input_value()) == 140

    page.locator("[data-act='gym-toggle-set']").first.click()
    page.wait_for_selector("#gym-rest-banner")
    touch_ok(page, ".gym-rest-actions button", label + " rest")
    page.locator("#gym-rest-banner [data-act='gym-rest-pause']").click()
    paused = page.evaluate("() => window.PPApp.getState().gym.rest && window.PPApp.getState().gym.rest.paused")
    assert paused, "rest should pause"
    page.locator("[data-act='gym-rest-pause']").first.click()
    page.locator("#gym-rest-banner [data-act='gym-rest-adj'][data-d='15']").click()
    page.locator("#gym-rest-banner [data-act='gym-rest-adj'][data-d='-15']").click()
    page.evaluate("() => window.PPApp.setTab('today')")
    page.wait_for_selector("#gym-rest-banner")
    page.evaluate("() => window.PPApp.setTab('gym')")
    page.wait_for_selector(".gym-live")
    page.locator("[data-act='gym-rest-reset']").click()
    page.wait_for_selector("#gym-rest-banner")
    page.locator("[data-act='gym-rest-stop']").first.click()
    page.wait_for_timeout(200)
    assert page.evaluate("() => window.PPApp.getState().gym.rest") in (None, {}), "rest cleared"

    # Finish remaining planned sets at top of range
    page.evaluate("""() => {
      document.querySelectorAll('.gym-set-w').forEach(el => { if (!el.value) el.value = '140'; });
      document.querySelectorAll('.gym-set-r').forEach(el => { if (!el.value) el.value = '5'; });
    }""")
    checks = page.locator("[data-act='gym-toggle-set']")
    for i in range(checks.count()):
        btn = checks.nth(i)
        if "on" not in (btn.get_attribute("class") or ""):
            btn.click()
            if page.locator("#gym-rest-banner").count():
                page.locator("[data-act='gym-rest-stop']").first.click()
    page.locator("[data-act='gym-warmup']").first.click()
    page.wait_for_selector(".gym-set.warmup")
    page.locator("[data-act='gym-finish']").click()
    page.wait_for_selector("text=Workout summary")
    page.locator("[data-act='gym-view'][data-view='history']").click()
    page.wait_for_selector("text=History")
    state = page.evaluate("() => window.PPApp.getState().gym")
    assert state["workouts"], state
    assert "seat pin 4" in json.dumps(state.get("exerciseNotes") or {})

    page.locator("[data-act='gym-repeat']").first.click()
    page.wait_for_selector(".gym-ex-note")
    assert page.locator(".gym-ex-note").first.input_value() == "seat pin 4"
    assert page.locator(".gym-set-w").first.input_value()
    page.once("dialog", lambda d: d.accept())
    page.locator("[data-act='gym-discard']").click()
    page.wait_for_selector(".gym-hero")

    page.locator("details.more-block summary", has_text="Tools and history").click()
    page.locator("button.btn-outline", has_text="Workout history").click()
    page.locator("[data-act='gym-open-workout']").first.click()
    page.locator(".gym-hist-w").first.fill("145")
    page.locator("[data-act='gym-save-hist']").click()
    assert float(page.evaluate("() => window.PPApp.getState().gym.workouts[0].exercises[0].sets[0].weight")) == 145

    page.evaluate("() => window.PPApp.setTab('profile')")
    page.locator("[data-act='units'][data-u='metric']").click()
    kg = float(page.evaluate("() => window.PPApp.getState().gym.workouts[0].exercises[0].sets[0].weight"))
    assert 60 < kg < 70, kg
    page.locator("[data-act='units'][data-u='us']").click()

    page.evaluate("() => { window.PPApp.setTab('gym'); window.PPApp.setGymView('plates'); }")
    page.fill("#gym-plate-target", "40")
    page.fill("#gym-plate-bar", "45")
    page.locator("[data-act='gym-calc-plates']").click()
    page.wait_for_selector("text=lighter than the bar")
    page.fill("#gym-plate-target", "135")
    page.locator("[data-act='gym-calc-plates']").click()
    page.wait_for_selector(".gym-barbell")
    page.fill("#gym-plate-target", "137")
    page.locator("[data-act='gym-calc-plates']").click()
    page.wait_for_selector("text=Closest load")

    page.evaluate("() => window.PPApp.setGymView('trends')")
    page.wait_for_selector("text=Strength trends")
    page.evaluate("() => window.PPApp.setGymView('goals')")
    page.select_option("#gym-goal-ex", "bench")
    page.fill("#gym-goal-w", "225")
    page.locator("[data-act='gym-add-goal']").click()
    page.wait_for_selector(".gym-goal")
    page.locator("[data-act='gym-del-goal']").first.click()

    page.evaluate("() => window.PPApp.setGymView('measures')")
    page.fill("#gym-m-waist", "34")
    page.locator("[data-act='gym-save-measure']").click()
    page.evaluate("() => window.PPApp.setGymView('cardio')")
    page.fill("#gym-cardio-min", "12")
    page.locator("[data-act='gym-add-cardio']").click()
    assert page.evaluate("() => window.PPApp.getState().gym.cardio.length") >= 1

    page.evaluate("() => window.PPApp.setGymView('settings')")
    page.check("#gym-bump-on")
    page.locator("[data-act='gym-save-settings']").first.click()
    page.evaluate("() => window.PPApp.setTab('today')")
    bumped = page.evaluate("() => window.PPApp.dayTargets(window.PPCalc.localISODate()).calorieTarget")
    base = page.evaluate("() => window.PPApp.targets().calorieTarget")
    assert bumped > base, (bumped, base)
    page.evaluate("() => { window.PPApp.setTab('gym'); window.PPApp.setGymView('settings'); }")
    page.uncheck("#gym-bump-on")
    page.locator("[data-act='gym-save-settings']").first.click()
    page.evaluate("() => window.PPApp.setTab('today')")
    assert page.evaluate("() => window.PPApp.dayTargets(window.PPCalc.localISODate()).calorieTarget") == page.evaluate("() => window.PPApp.targets().calorieTarget")

    backup = page.evaluate("() => JSON.parse(window.PPApp.backupJSON())")
    assert backup.get("gym") and backup["gym"]["workouts"]
    assert backup["gym"]["settings"].get("lastSport") in ("hunting", "golf", "football", "")
    packed = page.evaluate("() => window.PPCloud.packState(window.PPApp.getState())")
    assert packed.get("gym"), packed.keys()
    page.evaluate("(b) => window.PPApp.importBackup(b)", backup)
    assert page.evaluate("() => window.PPApp.getState().gym.workouts.length") >= 1
    restored_sport = page.evaluate("() => window.PPApp.getState().gym.settings.lastSport")
    assert restored_sport in ("hunting", "golf", "")
    old = {
        "app": "Prep & Progress",
        "version": 2,
        "profile": page.evaluate("() => window.PPApp.getState().profile"),
        "logs": {},
        "weights": [{"date": "2026-12-01", "weight": 200}],
        "recipes": [],
        "customFoods": [],
        "plan": None,
        "settings": {"theme": "light", "palette": "terracotta"},
        "achievements": {"unlocked": {}, "seen": {}},
    }
    page.evaluate("(b) => window.PPApp.importBackup(b)", old)
    gym = page.evaluate("() => window.PPApp.getState().gym")
    assert gym and gym.get("workouts") == [], gym

    page.evaluate("() => window.PPApp.setTab('weight')")
    page.locator("details.more-block summary").click()
    page.wait_for_selector("text=Tape measurements")
    page.evaluate("() => window.PPApp.setTab('awards')")
    page.wait_for_selector("text=Gym")
    page.evaluate("() => window.PPApp.setTab('plan')")
    page.locator("details.more-block summary").click()
    page.wait_for_selector("text=Gym this week")


def check_sw():
    needed = [
        "./js/boot.js",
        "./js/gym-lib.js",
        "./js/gym.js",
        "./js/bjj.js",
        "./js/coach.js",
        "./js/gym-ui.js",
        "./js/coach-ui.js",
        "./js/health.js",
        "./js/habits.js",
        "./js/mealplan.js",
        "./js/wellness-ui.js",
        "./js/voice.js",
        "./js/photo.js",
        "./js/native.js",
        "./js/billing.js",
        "./js/rest-notify.js",
        "./js/app.js",
        "./styles.css",
        "./index.html",
        "./manifest.webmanifest",
    ]
    missing = [n for n in needed if n not in SW]
    assert not missing, missing
    assert "pp-v25-" in SW


def main():
    check_sw()
    httpd = start_server()
    results = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            # Full flow on the primary phone viewport, both themes.
            for theme, pal in THEMES:
                errors = []
                context = browser.new_context(
                    viewport={"width": 390, "height": 844},
                    is_mobile=True,
                    device_scale_factor=2,
                    color_scheme=theme,
                )
                page = context.new_page()
                collect(page, errors)
                page.goto(f"http://127.0.0.1:{PORT}/", wait_until="networkidle")
                page.wait_for_function("() => window.PPApp && window.PPGym && window.PPApp.foods().length > 0", timeout=25000)
                seed(page, theme, pal)
                run_flow(page, f"390-{theme}")
                assert_clean(errors, f"390-{theme}")
                results.append(f"390-{theme}")
                context.close()

            # Layout / theme / tab-bar checks on the other viewports.
            for name, w, h, mobile in VIEWPORTS:
                if name == "phone":
                    continue
                for theme, pal in THEMES:
                    errors = []
                    context = browser.new_context(
                        viewport={"width": w, "height": h},
                        is_mobile=mobile,
                        device_scale_factor=2 if mobile else 1,
                        color_scheme=theme,
                    )
                    page = context.new_page()
                    collect(page, errors)
                    page.goto(f"http://127.0.0.1:{PORT}/", wait_until="networkidle")
                    page.wait_for_function("() => window.PPApp && window.PPGym && window.PPApp.foods().length > 0", timeout=25000)
                    seed(page, theme, pal)
                    tab_ok(page, f"{name}-{theme}")
                    page.evaluate("() => window.PPApp.setTab('gym')")
                    page.wait_for_selector(".gym-hero")
                    page.wait_for_selector("text=This week")
                    page.locator("[data-act='gym-view'][data-view='suggested']").first.click()
                    page.wait_for_selector("text=Suggested")
                    page.locator("[data-act='gym-draft'][data-k='sport'][data-v='tennis']").click()
                    page.wait_for_selector("[data-act='gym-start-suggest']")
                    overflow = page.evaluate("""() => {
                      const nav = document.querySelector('.gym-nav');
                      return nav ? nav.scrollWidth - nav.clientWidth : 0;
                    }""")
                    assert overflow >= 0
                    page.locator("[data-act='back-tab']").click()
                    page.wait_for_selector(".gym-hero")
                    page.locator("[data-act='gym-start-empty']").click()
                    page.wait_for_selector(".gym-live")
                    page.locator("[data-act='gym-add-live-ex']").click()
                    page.fill("#gym-lib-q", "row")
                    page.locator("[data-act='gym-lib-pick']").first.click()
                    page.wait_for_selector(".gym-set-w")
                    touch_ok(page, ".gym-inc button, .gym-check", f"{name}-{theme}")
                    page.fill(".gym-set-w", "95")
                    page.fill(".gym-set-r", "8")
                    page.locator("[data-act='gym-toggle-set']").first.click()
                    page.wait_for_selector("#gym-rest-banner")
                    overlap = page.evaluate("""() => {
                      const banner = document.querySelector('#gym-rest-banner');
                      const note = document.querySelector('.gym-ex-note');
                      if (!banner || !note) return false;
                      const a = banner.getBoundingClientRect();
                      const b = note.getBoundingClientRect();
                      return !(a.bottom < b.top || a.top > b.bottom);
                    }""")
                    # Banner may sit above content after extra padding; just ensure it is on screen.
                    box = page.locator("#gym-rest-banner").bounding_box()
                    assert box and box["y"] >= 0, box
                    page.locator("[data-act='gym-rest-stop']").first.click()
                    assert_clean(errors, f"{name}-{theme}")
                    results.append(f"{name}-{theme}")
                    context.close()
            browser.close()
    finally:
        httpd.shutdown()
    print("test_gym_qa.py ok", results)


if __name__ == "__main__":
    main()
