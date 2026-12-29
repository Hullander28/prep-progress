#!/usr/bin/env python3
"""Phone-sized checks for meal ideas. Viewport matches a Samsung Galaxy S25 Ultra CSS size."""
from __future__ import annotations

import http.server
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCREEN = ROOT / "screens"
SCREEN.mkdir(parents=True, exist_ok=True)
PORT = 8773

# S25 Ultra is 1440×3120 at ~3.75 dppx → about 384×832 CSS pixels.
S25 = {
    "viewport": {"width": 384, "height": 832},
    "device_scale_factor": 3,
    "is_mobile": True,
    "has_touch": True,
    "user_agent": (
        "Mozilla/5.0 (Linux; Android 15; SM-S938U) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
    ),
}

SEED = """() => {
  const s = window.PPApp.getState();
  s.profile = {
    age: 35, sex: "male", units: "us", weight: 200, height: 70,
    goalWeight: 180, activity: "moderate", weeklyLb: -1,
    goalWeeks: 20, paceMode: "timeframe",
    manualCalories: false, manualMacros: false,
    startedOn: window.PPCalc.localISODate()
  };
  s.logs = {};
  s.recipes = [];
  s.settings = Object.assign({}, s.settings || {}, { palette: "midnight", theme: "dark" });
  window.PPApp.setState(s);
  window.PPApp.applyTheme();
  window.PPApp.setDay(window.PPCalc.localISODate());
  window.PPApp.setTab("today");
  window.PPApp.render();
}"""


def start_server():
    os.chdir(ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), http.server.SimpleHTTPRequestHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def assert_no_overflow(page, label):
    box = page.evaluate(
        """() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth
        })"""
    )
    assert box["scroll"] <= box["client"] + 1, (label, box)


def assert_tap(page, selector, label, minimum=44):
    size = page.evaluate(
        """(sel) => {
          const el = document.querySelector(sel);
          const r = el.getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height), text: (el.innerText || el.getAttribute('aria-label') || '').trim() };
        }""",
        selector,
    )
    assert size["h"] >= minimum and size["w"] >= minimum, (label, size)
    return size


def run(page, label):
    page.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded")
    page.wait_for_function(
        "() => window.PPApp && window.PPSuggest && window.PPApp.builtinRecipes && window.PPApp.builtinRecipes().length >= 24",
        timeout=20000,
    )
    page.evaluate(SEED)
    page.wait_for_selector("[data-act='open-suggest'], [data-act='log-suggest']")
    assert_no_overflow(page, label + " today")

    page.locator("[data-act='open-suggest']").first.click()
    page.wait_for_selector(".suggest-item")
    assert page.locator(".topbar h1", has_text="Meal ideas").is_visible()
    back = assert_tap(page, "[data-act='back-tab']", label + " screen back")
    assert "Back" in back["text"] or back["text"] == ""
    # aria-label is Back; innerText may be empty because the icon is an svg.
    assert page.locator("[data-act='back-tab']").get_attribute("aria-label") == "Back"

    page.locator("[data-act='suggest-meal'][data-meal='breakfast']").click()
    page.wait_for_selector(".suggest-item h3")
    names = page.locator(".suggest-item h3").all_inner_texts()
    assert len(names) >= 3, names
    assert page.locator(".suggest-item").first.inner_text().lower().find("serving") >= 0
    log_btn = assert_tap(page, ".suggest-item .btn-primary", label + " log", 48)
    assert "Log it" in log_btn["text"]
    assert_no_overflow(page, label + " list")

    # AI option is visible and muted until a key exists. Generate stays unavailable.
    page.locator("[data-act='suggest-source'][data-source='ai']").click()
    page.wait_for_selector("#ai-settings, [data-act='goto-ai-settings'], [data-act='generate-ideas']")
    assert page.get_by_text("Google AI Studio").first.is_visible()
    assert page.locator(".needs-key").count() == 1
    assert page.locator("[data-act='generate-ideas']").count() == 0
    page.locator("[data-act='suggest-source'][data-source='builtin']").click()
    page.wait_for_selector(".suggest-item")

    page.locator(".suggest-item [data-act='suggest-detail']").first.click()
    page.wait_for_selector(".sheet .steps li")
    page.wait_for_selector(".sheet .ing")
    assert page.locator(".sheet h2").first.is_visible()
    assert_tap(page, ".sheet-back", label + " sheet back")
    assert "Back" in (page.locator(".sheet-back").inner_text() or "")
    assert_no_overflow(page, label + " recipe")
    page.screenshot(path=str(SCREEN / "meal-ideas.png"), full_page=False)

    page.locator(".sheet [data-act='log-suggest']").click()
    page.wait_for_selector(".sheet", state="detached")
    page.wait_for_selector(".toast")
    logged = page.evaluate(
        """() => {
          const day = window.PPCalc.localISODate();
          const entries = window.PPApp.dayEntries(day);
          return entries.map(e => ({ name: e.name, meal: e.meal, kcal: e.kcal, portion: e.portionName, kind: e.kind }));
        }"""
    )
    assert len(logged) == 1, logged
    assert logged[0]["meal"] == "breakfast", logged
    assert logged[0]["kcal"] > 50, logged
    assert "serving" in (logged[0]["portion"] or ""), logged

    # Screen back returns to Today, and the logged meal is there.
    page.locator("[data-act='back-tab']").click()
    page.wait_for_selector(".rings")
    assert page.locator(".entry .name", has_text=logged[0]["name"]).first.is_visible()
    assert_no_overflow(page, label + " after log")

    # Key stays out of the journal backup.
    page.evaluate("() => window.PPSuggest.saveKey('AIzaSyExampleKey1234567890')")
    leaked = page.evaluate(
        """() => {
          const backup = window.PPApp.backupJSON();
          const state = JSON.stringify(window.PPApp.getState());
          return { backup: backup.indexOf('AIza') >= 0, state: state.indexOf('AIza') >= 0, stored: !!window.PPSuggest.loadKey() };
        }"""
    )
    assert leaked["stored"] is True
    assert leaked["backup"] is False, leaked
    assert leaked["state"] is False, leaked
    page.locator("[data-act='goto-profile']").click()
    page.wait_for_selector("#ai-settings")
    assert page.locator("#ai-key").input_value() == ""
    assert page.get_by_text("A key is saved on this phone").is_visible()
    page.locator("[data-act='clear-ai-key']").click()
    page.wait_for_function("() => window.PPSuggest.loadKey() === ''")
    print(label, "ok", logged[0]["name"], logged[0]["portion"], logged[0]["kcal"])


def main():
    start_server()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(**S25)
        page = context.new_page()
        page.on("pageerror", lambda err: print("PAGEERROR", err, file=sys.stderr))
        run(page, "s25")
        # A slightly wider Galaxy CSS width, in case density is reported as 3.5.
        page.set_viewport_size({"width": 412, "height": 915})
        run(page, "s25-wide")
        browser.close()


if __name__ == "__main__":
    main()
