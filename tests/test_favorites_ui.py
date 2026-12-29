#!/usr/bin/env python3
"""Phone-sized checks for favorites, copy yesterday, and barcode fallback."""
from __future__ import annotations

import http.server
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8776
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
  const C = window.PPCalc;
  const today = C.localISODate();
  const y = C.addDaysISO(today, -1);
  const s = window.PPApp.getState();
  s.profile = {
    age: 35, sex: "male", units: "us", weight: 200, height: 70,
    goalWeight: 180, activity: "moderate", weeklyLb: -1,
    goalWeeks: 20, paceMode: "timeframe",
    manualCalories: false, manualMacros: false, startedOn: y
  };
  s.logs = {};
  s.logs[y] = { breakfast: [], lunch: [], dinner: [], snack: [], note: "", hunger: "", mood: "", felt: "" };
  s.logs[y].breakfast.push({
    id: "y1", name: "Oats", foodId: "s173905", meal: "breakfast", grams: 234,
    portionName: "1 cup", kcal: 166, protein: 6, carbs: 28, fat: 3.5, time: "08:00"
  });
  s.favorites = [];
  s.recipes = [{
    id: "prep1", name: "Sunday chili", servings: 4,
    items: [{ name: "Beans", grams: 400, kcal: 480, protein: 32, carbs: 80, fat: 4 }]
  }];
  s.settings = Object.assign({}, s.settings || {}, { palette: "midnight", theme: "dark" });
  window.PPApp.setState(s);
  window.PPApp.applyTheme();
  window.PPApp.setDay(today);
  window.PPApp.setTab("today");
  window.PPApp.render();
}"""


def start_server():
    os.chdir(ROOT)
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), http.server.SimpleHTTPRequestHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def run(page):
    page.goto(f"http://127.0.0.1:{PORT}/", wait_until="domcontentloaded")
    page.wait_for_function("() => window.PPApp && window.PPApp.builtinRecipes && window.PPApp.builtinRecipes().length >= 24", timeout=20000)
    page.evaluate(SEED)
    page.locator("[data-act='open-favorites']").first.click()
    page.wait_for_selector("[data-act='copy-day']")
    assert page.locator("[data-act='back-tab']").get_attribute("aria-label") == "Back"
    page.locator("[data-act='copy-day'][data-meal='breakfast']").click()
    page.wait_for_selector("[data-act='toast-undo']")
    copied = page.evaluate("() => window.PPApp.dayEntries(window.PPCalc.localISODate())")
    assert len(copied) == 1 and copied[0]["name"] == "Oats" and copied[0]["meal"] == "breakfast", copied
    page.locator("[data-act='toast-undo']").click()
    page.wait_for_function("() => window.PPApp.dayEntries(window.PPCalc.localISODate()).length === 0")

    page.locator("[data-act='back-tab']").click()
    page.wait_for_selector(".rings")
    page.evaluate(SEED)
    page.locator("[data-act='open-favorites']").first.click()
    page.wait_for_selector("[data-act='toggle-fav-recent']")
    page.locator("[data-act='toggle-fav-recent']").first.click()
    page.wait_for_selector("[data-act='fav-log']")
    page.locator("[data-act='fav-log']").click()
    page.wait_for_selector("[data-act='toast-undo']")
    logged = page.evaluate("() => window.PPApp.dayEntries(window.PPCalc.localISODate())")
    assert len(logged) == 1 and logged[0]["name"] == "Oats", logged
    page.locator("[data-act='toast-undo']").click()

    overflow = page.evaluate("() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
    assert overflow

    page.locator("[data-act='back-tab']").click()
    page.locator(".fab").click()
    page.wait_for_selector("[data-act='open-barcode']")
    page.locator("[data-act='open-barcode']").click()
    page.wait_for_selector("#barcode-manual")
    page.fill("#barcode-manual", "00000000")
    page.locator("[data-act='lookup-barcode']").click()
    page.wait_for_selector("[data-act='barcode-manual-food']", timeout=20000)
    page.locator("[data-act='barcode-manual-food']").click()
    page.wait_for_selector("#c-name")
    assert "00000000" in page.locator(".sheet").inner_text()
    page.locator(".sheet-back").click()
    page.wait_for_selector("#barcode-manual")
    print("favorites ui ok", logged[0]["portionName"], logged[0]["kcal"])


def main():
    start_server()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_context(**S25).new_page()
        page.on("pageerror", lambda err: print("PAGEERROR", err, file=sys.stderr))
        run(page)
        browser.close()


if __name__ == "__main__":
    main()
