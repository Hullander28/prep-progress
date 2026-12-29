#!/usr/bin/env python3
"""Phone-sized checks for Surprise me. Viewport matches a Samsung Galaxy S25 Ultra CSS size."""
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
PORT = 8775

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
  s.recipes = [{
    id: "prep1", name: "Sunday chili", servings: 4,
    items: [{ name: "Kidney beans", grams: 400, kcal: 480, protein: 32, carbs: 80, fat: 4 }]
  }];
  s.settings = Object.assign({}, s.settings || {}, { palette: "midnight", theme: "dark" });
  window.PPSuggest.clearKey();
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
          return { w: Math.round(r.width), h: Math.round(r.height) };
        }""",
        selector,
    )
    assert size["h"] >= minimum and size["w"] >= 44, (label, size)
    return size


def run(page, label):
    page.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded")
    page.wait_for_function(
        "() => window.PPApp && window.PPSuggest && window.PPApp.builtinRecipes && window.PPApp.builtinRecipes().length >= 24",
        timeout=20000,
    )
    page.evaluate(SEED)
    page.locator("[data-act='open-surprise']").first.click()
    page.wait_for_selector("#surprise-card h3:not(.tiny)")
    page.wait_for_selector("#surprise-card .ing")
    page.wait_for_function(
        """() => {
          const card = document.querySelector('#surprise-card');
          return card && (card.querySelector('.steps li') || /cooking steps/i.test(card.innerText));
        }"""
    )
    assert page.locator("[data-act='back-tab']").get_attribute("aria-label") == "Back"
    assert_tap(page, "[data-act='back-tab']", label + " back")
    assert_tap(page, "[data-act='surprise-roll']", label + " reroll", 48)
    assert_tap(page, "[data-act='log-surprise']", label + " log", 48)
    assert page.locator("[data-act='surprise-ai']").is_disabled()
    assert "Google AI Studio" in page.inner_text("body")
    assert_no_overflow(page, label + " surprise")

    first = page.locator("#surprise-card h3:not(.tiny)").inner_text()
    changed = False
    for _ in range(6):
        page.locator("[data-act='surprise-roll']").click()
        page.wait_for_selector("#surprise-card h3:not(.tiny)")
        if page.locator("#surprise-card h3:not(.tiny)").inner_text() != first:
            changed = True
            break
    assert changed, first

    page.locator("[data-act='surprise-meal'][data-meal='snack']").click()
    page.wait_for_selector("#surprise-card")
    assert "snacks" in page.locator("#surprise-card .meta").inner_text().lower()

    page.locator("[data-act='surprise-mode'][data-mode='servings']").click()
    page.wait_for_selector(".stepper")
    one_kcal = page.evaluate("() => document.querySelector('#surprise-card .macro-pills span').textContent")
    page.locator("[aria-label='More servings']").click()
    page.locator("[aria-label='More servings']").click()
    assert "1.5" in page.locator(".stepper strong").inner_text()
    serv_kcal = page.evaluate("() => document.querySelector('#surprise-card .macro-pills span').textContent")
    assert serv_kcal != one_kcal, (one_kcal, serv_kcal)

    page.locator("[data-act='surprise-mode'][data-mode='size']").click()
    page.locator("[data-act='surprise-size'][data-size='small']").click()
    assert "Small" in page.locator("#surprise-card .meta").inner_text()
    page.screenshot(path=str(SCREEN / "surprise-me.png"), full_page=False)

    page.locator("[data-act='log-surprise']").click()
    page.wait_for_selector(".toast")
    logged = page.evaluate(
        """() => window.PPApp.dayEntries(window.PPCalc.localISODate()).map(e => ({name:e.name, meal:e.meal, kcal:Math.round(e.kcal), portion:e.portionName}))"""
    )
    assert len(logged) == 1, logged
    assert logged[0]["meal"] == "snack", logged
    assert logged[0]["kcal"] > 0
    page.locator("[data-act='toast-undo']").click()
    page.wait_for_function("() => window.PPApp.dayEntries(window.PPCalc.localISODate()).length === 0")

    page.locator("[data-act='back-tab']").click()
    page.wait_for_selector(".rings")
    assert page.locator("[data-act='open-surprise']").first.is_visible()
    assert_no_overflow(page, label + " today")
    print(label, "ok", logged[0]["name"], logged[0]["portion"], logged[0]["kcal"])


def main():
    start_server()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(**S25)
        page = context.new_page()
        page.on("pageerror", lambda err: print("PAGEERROR", err, file=sys.stderr))
        run(page, "s25")
        page.set_viewport_size({"width": 412, "height": 915})
        run(page, "s25-wide")
        browser.close()


if __name__ == "__main__":
    main()
