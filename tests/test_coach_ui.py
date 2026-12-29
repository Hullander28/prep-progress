#!/usr/bin/env python3
"""Coach setup, accept routine, today's start, and weekly check-in."""
from __future__ import annotations

import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8779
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
            page.wait_for_function("() => window.PPApp && window.PPCoach && window.PPCoachUI && window.PPApp.foods().length > 0", timeout=25000)
            page.evaluate(SEED)
            page.wait_for_selector(".tabbar [data-tab='gym']")
            page.wait_for_selector("text=Coach")
            page.locator("[data-act='gym-view'][data-view='coach']").first.click()
            page.wait_for_selector("text=Coach setup")
            page.locator("[data-act='coach-draft'][data-k='primaryGoal'][data-v='strength']").click()
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=Experience")
            page.locator("[data-act='coach-draft'][data-k='experience'][data-v='beginner']").click()
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=Days per week")
            page.locator("[data-act='coach-days'][data-v='3']").click()
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=BJJ or mat days")
            page.locator("[data-act='coach-mat'][data-d='1']").click()
            page.locator("[data-act='coach-mat'][data-d='3']").click()
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=Session length")
            page.locator("[data-act='coach-draft'][data-k='sessionMin'][data-v='45']").click()
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=Equipment")
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=Injuries or areas to protect")
            page.locator("[data-act='coach-injury'][data-v='shoulder']").click()
            page.locator("[data-act='coach-step'][data-d='1']").click()
            page.wait_for_selector("text=Target date or event")
            page.fill("#coach-event", "Open mat tournament")
            page.locator("[data-act='coach-generate']").click()
            page.wait_for_selector("text=Accept routine")
            page.wait_for_selector(".coach-week")
            pending = page.evaluate("() => window.PPApp.getState().gym.coach.pendingRoutine")
            assert pending and pending["daysPerWeek"] == 3, pending
            assert pending["why"]
            page.screenshot(path=str(SCREEN / "coach.png"), full_page=False)
            page.locator("[data-act='coach-accept']").click()
            page.wait_for_selector("text=This week")
            state = page.evaluate("() => window.PPApp.getState().gym")
            assert state["coach"]["setupComplete"] is True
            assert state["plan"] and state["plan"]["days"], state["plan"]
            assert state["plan"]["coachRoutineId"]

            page.evaluate("() => window.PPApp.setTab('today')")
            page.wait_for_selector(".coach-today-card")
            assert page.locator(".coach-today-card").first.is_visible()
            start = page.locator("[data-act='coach-start-today']")
            if start.count():
                start.first.click()
                page.wait_for_selector(".gym-live")
                page.once("dialog", lambda d: d.accept())
                page.locator("[data-act='gym-discard']").click()
                page.wait_for_selector(".gym-hero")
            else:
                page.evaluate("() => window.PPApp.setTab('gym')")
                page.wait_for_selector(".coach-home-card")

            page.evaluate("() => window.PPApp.setTab('gym')")
            page.wait_for_selector(".coach-home-card")
            page.locator("[data-act='coach-open-checkin']").first.click()
            page.wait_for_selector("text=Weekly check-in")
            page.wait_for_selector("text=Next week")
            page.locator("[data-act='coach-apply-week']").click()
            page.wait_for_selector("text=This week")
            week = page.evaluate("() => window.PPApp.getState().gym.coach.routine.currentWeek")
            assert week >= 1

            backup = page.evaluate("() => JSON.parse(window.PPApp.backupJSON())")
            assert backup["gym"]["coach"]["setupComplete"] is True
            packed = page.evaluate("() => window.PPCloud.packState(window.PPApp.getState())")
            assert packed["gym"]["coach"]["setupComplete"] is True

            for theme, pal, w, h in (
                ("light", "terracotta", 360, 640),
                ("dark", "midnight", 390, 844),
                ("light", "ocean", 412, 915),
                ("dark", "fresh", 768, 1024),
            ):
                page.set_viewport_size({"width": w, "height": h})
                page.evaluate(
                    """([theme, pal]) => {
                      const s = window.PPApp.getState();
                      s.settings = { theme, palette: pal };
                      window.PPApp.setState(s);
                      window.PPApp.applyTheme();
                      window.PPApp.setTab('gym');
                      window.PPApp.setGymView('coach');
                    }""",
                    [theme, pal],
                )
                page.wait_for_selector(".coach-home-card")
                overflow = page.evaluate("""() => document.documentElement.scrollWidth - document.documentElement.clientWidth""")
                assert overflow <= 2, (theme, pal, w, overflow)

            js_errors = [e for e in errors if "favicon" not in e.lower()]
            assert not js_errors, js_errors
            context.close()
            browser.close()
    finally:
        httpd.shutdown()
    print("test_coach_ui.py ok")


if __name__ == "__main__":
    main()
