#!/usr/bin/env python3
"""Health, meal plan, photos, partners, and habits UI on a phone viewport."""
from __future__ import annotations

import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8783


def start_server():
    handler = http.server.SimpleHTTPRequestHandler
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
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
    weights: [{ date: C.localISODate(), weight: 199.6 }],
    recipes: [],
    customFoods: [],
    settings: { theme: "light", palette: "terracotta" },
  });
  window.PPApp.setTab("today");
  return true;
})()
"""


def main():
    httpd = start_server()
    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
            page = context.new_page()
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append("console:" + msg.text) if msg.type == "error" else None)
            page.goto(f"http://127.0.0.1:{PORT}/", wait_until="networkidle")
            page.wait_for_function("() => window.PPApp && window.PPWellnessUI && window.PPMealPlan && window.PPApp.foods().length > 0", timeout=25000)
            page.evaluate(SEED)
            page.wait_for_selector("text=Sleep & more")
            page.locator("[data-act='water-add'][data-ml='250']").click()
            water = page.evaluate("() => window.PPApp.getState().gym.habits.water[window.PPCalc.localISODate()]")
            assert water == 250, water

            page.evaluate("() => window.PPApp.setTab('habits')")
            page.wait_for_selector("text=Daily habits")
            page.fill("#sleep-hours", "7.5")
            page.locator("[data-act='sleep-save']").click()
            page.locator("[data-act='supp-toggle'][data-id='creatine']").click()
            habits = page.evaluate("() => window.PPApp.getState().gym.habits")
            assert habits["sleep"]
            assert habits["checks"]

            page.evaluate("() => window.PPApp.setTab('health')")
            page.wait_for_selector("text=available in the phone app")
            page.wait_for_selector("text=Heart rate")
            page.wait_for_selector("[data-act='health-toggle'][data-k='steps']")
            assert page.locator("[data-act='health-toggle'][data-k='sleep']").count() == 0
            assert page.locator("[data-act='health-toggle'][data-k='workouts']").count() == 0
            assert page.locator("text=unavailable on this device").count() == 0

            page.evaluate("() => window.PPApp.setTab('meals')")
            page.wait_for_selector("[data-act='meal-generate']")
            page.select_option("#meal-days", "2")
            page.locator("[data-act='meal-generate']").click()
            page.wait_for_selector("[data-act='meal-swap']")
            page.locator("[data-act='meal-swap']").first.click()
            page.locator("[data-act='meal-shop']").click()
            plan = page.evaluate("() => window.PPApp.getState().mealPlan")
            assert plan and len(plan["days"]) == 2, plan
            page.locator("[data-act='meal-log-day']").first.click()

            page.evaluate("() => window.PPApp.setTab('photos')")
            page.wait_for_selector("text=Private, dated")
            page.wait_for_selector("text=left out of cloud sync")

            page.evaluate("() => window.PPApp.setTab('partners')")
            page.wait_for_selector("text=Sign in to invite a partner")

            for theme, pal, w, h in (("light", "terracotta", 360, 640), ("dark", "midnight", 412, 915), ("light", "ocean", 768, 1024)):
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate(
                    """([theme, pal]) => {
                      const s = window.PPApp.getState();
                      s.settings = Object.assign({}, s.settings, { theme, palette: pal });
                      window.PPApp.setState(s);
                      window.PPApp.applyTheme();
                      window.PPApp.setTab('habits');
                    }""",
                    [theme, pal],
                )
                page.wait_for_selector("text=Daily habits")
                overflow = page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
                assert overflow <= 2, (theme, w, overflow)

            bad = [e for e in errors if "favicon" not in e.lower()]
            assert not bad, bad
            browser.close()
    finally:
        httpd.shutdown()
    print("test_wellness_ui.py ok")


if __name__ == "__main__":
    main()
