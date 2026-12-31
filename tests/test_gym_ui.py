#!/usr/bin/env python3
"""Gym tab UI flows on a phone-size Chromium viewport."""
from __future__ import annotations

import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8767
SCREEN = ROOT / "screens"
SCREEN.mkdir(parents=True, exist_ok=True)


def start_server():
    handler = http.server.SimpleHTTPRequestHandler
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd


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
  window.PPApp.setTab("gym");
  return true;
})()
"""


def main():
    httpd = start_server()
    url = f"http://127.0.0.1:{PORT}/"
    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                user_agent=(
                    "Mozilla/5.0 (Linux; Android 15; SM-S938U) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
                ),
            )
            page = context.new_page()
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append("console:" + msg.text) if msg.type == "error" else None)
            page.goto(url, wait_until="networkidle")
            page.wait_for_function("() => window.PPApp && window.PPGym && window.PPApp.foods().length > 0", timeout=25000)
            page.evaluate(SEED)
            page.wait_for_selector(".tabbar [data-tab='train']")
            assert page.locator(".tabbar [data-tab]").count() == 5
            page.wait_for_selector(".coach-home-card")
            page.locator("details.more-block summary", has_text="Progress").click()
            page.wait_for_selector("text=Body weight")
            assert page.locator("text=Latest").first.is_visible()
            page.screenshot(path=str(SCREEN / "gym.png"), full_page=False)

            page.locator("[data-act='gym-view'][data-view='suggested']").first.click()
            page.wait_for_selector("text=Suggested")
            page.locator("[data-act='gym-draft'][data-k='sport'][data-v='bjj']").click()
            page.wait_for_selector("text=Grip & Base Strength")
            page.locator("[data-act='gym-draft'][data-k='sport'][data-v='basketball']").click()
            page.wait_for_selector("text=Jump and land")
            page.locator("[data-act='gym-save-suggest']").first.click()
            page.wait_for_selector("text=Edit plan")
            saved = page.evaluate("() => window.PPApp.getState().gym")
            assert saved["plan"] and saved["plan"]["days"][0]["exercises"], saved["plan"]
            assert saved["settings"]["lastSport"] == "basketball"
            page.locator("[data-act='back-tab']").click()
            page.wait_for_selector("text=Quick workout")
            page.locator("[data-act='gym-view'][data-view='suggested']").first.click()
            page.locator("[data-act='gym-start-suggest']").first.click()
            page.wait_for_selector(".gym-live")
            page.once("dialog", lambda dialog: dialog.accept())
            page.locator("[data-act='gym-discard']").click()
            page.wait_for_selector("text=Quick workout")

            page.locator("[data-act='gym-view'][data-view='setup']").first.click()
            page.wait_for_selector("text=Build a plan")
            page.locator("[data-act='gym-draft'][data-k='goal'][data-v='strength']").click()
            page.locator("[data-act='gym-draft'][data-k='days'][data-v='4']").click()
            page.locator("[data-act='gym-generate']").click()
            page.wait_for_selector("text=Edit plan")
            plan = page.evaluate("() => window.PPApp.getState().gym.plan")
            assert plan and len(plan["days"]) == 4, plan
            assert plan["goal"] == "strength"

            page.locator("[data-act='back-tab']").click()
            page.wait_for_selector("[data-act='gym-start-empty'], [data-act='gym-start-planned']")
            page.locator("[data-act='gym-start-empty']").click()
            page.wait_for_selector(".gym-live")
            page.locator("[data-act='gym-add-live-ex']").click()
            page.wait_for_selector("#gym-lib-q")
            page.fill("#gym-lib-q", "bench press")
            page.wait_for_timeout(150)
            page.locator("[data-act='gym-lib-pick']").first.click()
            page.wait_for_selector(".gym-set-w")
            page.fill(".gym-set-w", "135")
            page.fill(".gym-set-r", "5")
            page.locator("[data-act='gym-toggle-set']").first.click()
            page.wait_for_selector("#gym-rest-banner")
            page.locator("[data-act='gym-rest-stop']").first.click()
            page.wait_for_selector("#gym-rest-banner", state="detached")
            page.locator("[data-act='gym-warmup']").first.click()
            page.wait_for_selector(".gym-set.warmup")
            page.locator("[data-act='gym-finish']").click()
            page.wait_for_selector("text=Workout summary")
            page.locator("[data-act='gym-view'][data-view='history']").click()
            page.wait_for_selector("text=History")
            workouts = page.evaluate("() => window.PPApp.getState().gym.workouts")
            assert workouts and len(workouts) == 1, workouts

            page.locator("[data-act='gym-open-workout']").first.click()
            page.wait_for_selector("[data-act='gym-repeat']")
            page.locator("[data-act='gym-repeat']").click()
            page.wait_for_selector(".gym-set-w")
            prefill = page.locator(".gym-set:not(.warmup) .gym-set-w").first.input_value()
            assert float(prefill) == 135, prefill
            page.locator("[data-act='gym-swap-live']").first.click()
            page.wait_for_selector("text=Swap exercise")
            page.locator("[data-act='gym-confirm-swap']").first.click()
            page.wait_for_selector(".gym-live")
            page.once("dialog", lambda dialog: dialog.accept())
            page.locator("[data-act='gym-discard']").click()
            page.wait_for_selector(".gym-hero")
            page.locator("details.more-block summary", has_text="Tools and history").click()
            page.locator("[data-act='gym-view'][data-view='plates']").click()
            page.wait_for_selector("#gym-plate-target")
            page.fill("#gym-plate-target", "135")
            page.fill("#gym-plate-bar", "45")
            page.locator("[data-act='gym-calc-plates']").click()
            page.wait_for_selector(".gym-barbell")
            assert page.locator("text=per side").first.is_visible()

            page.locator("[data-act='back-tab']").click()
            page.locator("details.more-block summary", has_text="Tools and history").click()
            page.locator("button.btn-outline", has_text="Strength goals").click()
            page.wait_for_selector("#gym-goal-w")
            page.fill("#gym-goal-w", "185")
            page.locator("[data-act='gym-add-goal']").click()
            page.wait_for_selector(".gym-goal")

            page.locator("[data-act='back-tab']").click()
            page.locator("details.more-block summary", has_text="Tools and history").click()
            page.locator("[data-act='gym-view'][data-view='measures']").click()
            page.fill("#gym-m-waist", "34")
            page.locator("[data-act='gym-save-measure']").click()
            page.wait_for_selector("text=Waist 34")

            page.evaluate("() => window.PPApp.setTab('today')")
            page.wait_for_selector(".gym-today-card")
            assert page.locator(".gym-today-card").first.is_visible()

            page.evaluate("() => window.PPApp.setTab('weight')")
            page.locator("details.more-block summary").click()
            page.wait_for_selector("text=Tape measurements")

            page.evaluate("() => window.PPApp.setTab('plan')")
            page.locator("details.more-block summary").click()
            page.wait_for_selector("text=Gym this week")

            backup = page.evaluate("() => JSON.parse(window.PPApp.backupJSON())")
            assert backup.get("gym") and backup["gym"]["workouts"], backup.keys()
            assert backup["gym"]["settings"]["lastSport"] == "basketball"
            packed = page.evaluate("() => window.PPCloud.packState(window.PPApp.getState())")
            assert packed["gym"]["settings"]["lastSport"] == "basketball"

            # Narrow phone + fold inner widths, plus a dark palette
            page.set_viewport_size({"width": 360, "height": 740})
            page.evaluate("() => window.PPApp.setTab('gym')")
            page.wait_for_selector(".tabbar")
            overflow = page.evaluate("""() => {
              const bar = document.querySelector('.tabbar');
              return bar.scrollWidth - bar.clientWidth;
            }""")
            assert overflow <= 1, overflow
            page.set_viewport_size({"width": 412, "height": 915})
            page.evaluate("""() => {
              const s = window.PPApp.getState();
              s.settings = { theme: 'dark', palette: 'midnight' };
              window.PPApp.setState(s);
              window.PPApp.applyTheme();
              window.PPApp.setTab('gym');
            }""")
            page.wait_for_selector("text=Gym")
            page.set_viewport_size({"width": 673, "height": 841})
            page.wait_for_timeout(150)
            page.screenshot(path=str(SCREEN / "gym-fold.png"), full_page=False)

            js_errors = [e for e in errors if "favicon" not in e.lower()]
            assert not js_errors, js_errors
            context.close()
            browser.close()
    finally:
        httpd.shutdown()
    print("test_gym_ui.py ok")


if __name__ == "__main__":
    main()
