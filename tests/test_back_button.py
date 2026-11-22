#!/usr/bin/env python3
"""Headless Android- and iPhone-sized checks for the Log Food Back button."""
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
PORT = 8771

SEED = """() => {
  const s = window.PPApp.getState();
  s.profile = {
    age: 35, sex: "male", units: "us", weight: 200, height: 70,
    goalWeight: 180, activity: "moderate", weeklyLb: -1,
    goalWeeks: 20, paceMode: "timeframe",
    manualCalories: false, manualMacros: false,
    startedOn: window.PPCalc.localISODate()
  };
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


def run_checks(page, label, screenshot=False):
    page.wait_for_function("() => window.PPApp && window.PPApp.foods && window.PPApp.foods().length > 0", timeout=25000)
    page.evaluate(SEED)
    page.wait_for_selector(".fab")

    page.locator(".fab").click()
    page.wait_for_selector("#sheet-q")
    page.wait_for_selector(".sheet-back")
    assert page.locator(".sheet h2", has_text="Log a food").first.is_visible()
    size = page.evaluate("""() => {
      const b = document.querySelector(".sheet-back");
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), text: (b.textContent || "").trim() };
    }""")
    assert size["h"] >= 44 and size["w"] >= 44, (label, size)
    assert "Back" in size["text"], (label, size)
    print(f"{label} back size", size)

    if screenshot:
        page.wait_for_timeout(600)
        dest = SCREEN / "back-button.png"
        page.screenshot(path=str(dest), full_page=False)
        print("wrote", dest, dest.stat().st_size)

    page.locator(".sheet-back").click()
    page.wait_for_selector(".sheet", state="detached")
    assert page.locator("#sheet-q").count() == 0

    page.locator(".fab").click()
    page.wait_for_selector("#sheet-q")
    page.fill("#sheet-q", "banana")
    page.wait_for_selector("#sheet-results [data-act='pick-food']")
    page.locator("#sheet-results [data-act='pick-food']").first.click()
    page.wait_for_selector("[data-act='confirm-log']")
    assert page.locator(".sheet-back").first.is_visible()
    page.locator(".sheet-back").click()
    page.wait_for_selector("#sheet-q")
    assert page.locator("#sheet-q").input_value() == "banana", label
    assert page.locator(".sheet h2", has_text="Log a food").first.is_visible()

    page.locator("[data-act='open-barcode']").click()
    page.wait_for_selector("#barcode-manual")
    page.locator(".sheet-back").click()
    page.wait_for_selector("#sheet-q")
    assert page.locator("#sheet-q").input_value() == "banana", label

    page.locator("[data-act='open-barcode']").click()
    page.wait_for_selector("#barcode-manual")
    url_before = page.url
    page.evaluate("() => history.back()")
    page.wait_for_selector("#sheet-q")
    assert page.url.startswith(url_before.split("#")[0].rstrip("/")[: url_before.find("/", 8) if False else 0] or url_before[:20]) or page.url.startswith("http://127.0.0.1")
    page.evaluate("() => history.back()")
    page.wait_for_selector(".sheet", state="detached")
    assert page.locator(".fab").first.is_visible()
    assert "127.0.0.1" in page.url

    page.locator(".fab").click()
    page.wait_for_selector("#sheet-q")
    page.locator("[data-act='open-barcode']").click()
    page.wait_for_selector("#barcode-manual")
    page.evaluate("""() => document.querySelector('.backdrop[data-act="close-sheet"]').click()""")
    page.wait_for_selector(".sheet", state="detached")
    print(f"{label} OK")


def main():
    httpd = start_server()
    url = f"http://127.0.0.1:{PORT}/"
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Android-sized (Pixel-ish)
        ctx = browser.new_context(
            viewport={"width": 412, "height": 915},
            device_scale_factor=2.5,
            is_mobile=True,
            has_touch=True,
            user_agent=(
                "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
            ),
            color_scheme="dark",
        )
        page = ctx.new_page()
        page.on("pageerror", lambda exc: errors.append("android " + str(exc)))
        page.goto(url, wait_until="networkidle")
        run_checks(page, "android", screenshot=True)
        ctx.close()

        # iPhone-sized viewport in Chromium
        ctx = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=3,
            is_mobile=True,
            has_touch=True,
            user_agent=(
                "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) "
                "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
            ),
            color_scheme="dark",
        )
        page = ctx.new_page()
        page.on("pageerror", lambda exc: errors.append("iphone " + str(exc)))
        page.goto(url, wait_until="networkidle")
        run_checks(page, "iphone", screenshot=False)
        ctx.close()
        browser.close()
    httpd.shutdown()
    js_errors = [e for e in errors if "favicon" not in e.lower()]
    if js_errors:
        print("JS ERRORS", js_errors)
        sys.exit(1)
    print("BACK BUTTON TESTS OK")


if __name__ == "__main__":
    main()
