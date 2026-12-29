#!/usr/bin/env python3
"""Phone-sized checks for the meal prep scaler."""
from __future__ import annotations

import http.server
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8777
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

SEED = r"""() => {
  const s = window.PPApp.getState();
  s.profile = {
    age: 35, sex: "female", units: "us", weight: 160, height: 66,
    goalWeight: 145, activity: "moderate", weeklyLb: -0.5,
    goalWeeks: 16, paceMode: "timeframe",
    manualCalories: false, manualMacros: false,
    startedOn: window.PPCalc.localISODate()
  };
  s.logs = {};
  s.recipes = [{
    id: "chili", name: "Sunday chili", servings: 4,
    items: [
      { name: "Kidney beans", grams: 520, kcal: 660, protein: 44, carbs: 120, fat: 2 },
      { name: "Lean ground turkey, cooked", grams: 480, kcal: 1020, protein: 130, carbs: 0, fat: 56 }
    ]
  }];
  s.settings = Object.assign({}, s.settings || {}, { palette: "midnight", theme: "dark" });
  window.PPApp.setState(s);
  window.PPApp.applyTheme();
  window.PPApp.setDay(window.PPCalc.localISODate());
  window.PPApp.setTab("prep");
  window.PPApp.render();
}"""


def start_server():
    os.chdir(ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), http.server.SimpleHTTPRequestHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def run(page):
    page.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded")
    page.wait_for_function("() => window.PPApp && window.PPScaler && window.PPApp.builtinRecipes().length >= 24", timeout=20000)
    page.evaluate(SEED)
    page.locator("[data-act='open-scaler'][data-id='prep:chili']").click()
    page.wait_for_selector("#scaler-recipe")
    assert page.locator("[data-act='back-tab']").get_attribute("aria-label") == "Back"
    assert "container" in page.locator(".remain-line").inner_text().lower()
    page.locator("[aria-label='More containers']").click()
    page.wait_for_selector(".remain-line")
    text = page.locator(".remain-line").inner_text()
    assert text.startswith("5"), text
    page.locator("[data-act='scaler-log']").click()
    page.wait_for_selector("[data-act='toast-undo']")
    logged = page.evaluate("() => window.PPApp.dayEntries(window.PPCalc.localISODate())")
    assert logged and logged[0]["portionName"] == "1 container", logged
    assert logged[0]["kind"] == "recipe"
    page.locator("[data-act='toast-undo']").click()
    page.wait_for_function("() => window.PPApp.dayEntries(window.PPCalc.localISODate()).length === 0")

    page.locator("[data-act='scaler-mode'][data-mode='shop']").click()
    page.wait_for_selector("[data-act='scaler-share']")
    page.locator("[data-act='scaler-portion'][data-mode='size']").click()
    page.locator("[data-act='scaler-size'][data-size='large']").click()
    assert "Buy in total" in page.locator(".card").last.inner_text() or "Buy in total" in page.inner_text("body")
    page.locator("[data-act='scaler-share']").click()
    page.wait_for_selector(".toast")
    overflow = page.evaluate("() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
    assert overflow, "horizontal overflow"
    page.locator("[data-act='back-tab']").click()
    page.locator("details.more-block summary").click()
    page.wait_for_selector("[data-act='open-scaler'][data-mode='shop']")
    print("scaler ui ok", logged[0]["kcal"])


def main():
    start_server()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_context(**S25).new_page()
        page.on("pageerror", lambda err: print("PAGEERROR", err, file=sys.stderr))
        run(page)
        page.set_viewport_size({"width": 412, "height": 915})
        run(page)
        browser.close()


if __name__ == "__main__":
    main()
