#!/usr/bin/env python3
"""Independence and viewport checks for Prep & Progress.

Allow-list for network hosts during a signed-out walkthrough:
- the local app origin
- the Supabase project configured in js/config.js (only if a session exists)
- Open Food Facts hosts used by online search and barcodes
- generativelanguage.googleapis.com (only after the user saves a Gemini key)

The walkthrough stays signed out and does not save a Gemini key, so only the
local origin should be requested. External documentation links are not opened.
"""
from __future__ import annotations

import http.server
import threading
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8771

ALLOW_SUFFIXES = (
    "openfoodfacts.org",
    "openfoodfacts.net",
    "supabase.co",
    "generativelanguage.googleapis.com",
)

VIEWPORTS = [
    (360, 640),
    (390, 844),
    (412, 915),
    (768, 1024),
]


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        pass


def host_allowed(url: str, origin_host: str) -> bool:
    host = urlparse(url).hostname or ""
    if host in ("127.0.0.1", "localhost", origin_host):
        return True
    return any(host == suffix or host.endswith("." + suffix) for suffix in ALLOW_SUFFIXES)


def seed(page):
    page.evaluate(
        """() => {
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
            logs: {}, weights: [], recipes: [], customFoods: [],
            settings: { theme: "dark", palette: "midnight" }
          });
          window.PPApp.setTab("today");
        }"""
    )


def walk(page):
    page.wait_for_function("() => window.PPApp && window.PPCalc", timeout=25000)
    page.wait_for_function("() => window.PPApp.foods().length > 0", timeout=25000)
    seed(page)
    page.wait_for_selector(".tabbar")
    for tab in ["today", "journal", "prep", "foods", "gym", "weight", "plan"]:
        page.evaluate(f"() => window.PPApp.setTab('{tab}')")
        page.wait_for_selector(".shell")
    page.evaluate("() => window.PPApp.setTab('habits')")
    page.wait_for_selector("text=Daily habits", timeout=15000)
    page.evaluate("() => window.PPApp.setTab('health')")
    page.wait_for_selector("text=available in the phone app", timeout=15000)
    page.evaluate("() => window.PPApp.setTab('meals')")
    page.wait_for_selector("[data-act='meal-generate']", timeout=15000)
    page.evaluate("() => window.PPApp.setTab('photos')")
    page.wait_for_selector("text=Private, dated", timeout=15000)
    page.evaluate("() => window.PPApp.setTab('partners')")
    page.wait_for_selector("text=Sign in to invite a partner", timeout=15000)
    page.evaluate("() => window.PPApp.setTab('gym')")
    page.wait_for_function("() => window.PPCoachUI", timeout=15000)
    page.evaluate("() => window.PPApp.setGymView('coach')")
    page.wait_for_selector("text=Coach", timeout=15000)
    # Offline reload of the shell after the service worker has cached it.
    page.evaluate("() => window.PPApp.flushSave && window.PPApp.flushSave()")
    page.evaluate("() => navigator.serviceWorker && navigator.serviceWorker.ready")
    page.wait_for_timeout(400)
    page.context.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("() => window.PPApp", timeout=25000)
    page.wait_for_selector(".tabbar", timeout=15000)
    page.context.set_offline(False)


def main():
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{PORT}"
    unexpected = []
    external = []
    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for width, height in VIEWPORTS:
                for theme in ("light", "dark"):
                    context = browser.new_context(
                        viewport={"width": width, "height": height},
                        color_scheme=theme,
                    )
                    page = context.new_page()
                    def on_request(req, origin_host="127.0.0.1"):
                        host = urlparse(req.url).hostname or ""
                        if host not in ("127.0.0.1", "localhost", origin_host):
                            external.append(req.url)
                        if not host_allowed(req.url, origin_host):
                            unexpected.append(req.url)

                    page.on("request", on_request)
                    page.on("pageerror", lambda err: errors.append(str(err)))
                    page.on(
                        "console",
                        lambda msg: errors.append(msg.text)
                        if msg.type == "error"
                        else None,
                    )
                    page.goto(origin + "/index.html", wait_until="domcontentloaded")
                    page.evaluate(
                        """(theme) => {
                          document.documentElement.setAttribute("data-theme", theme);
                        }""",
                        theme,
                    )
                    walk(page)
                    context.close()
            browser.close()
    finally:
        httpd.shutdown()

    bad = [u for u in unexpected if not host_allowed(u, "127.0.0.1")]
    # Signed-out walkthrough must not call Supabase, Gemini, or Open Food Facts.
    leaked = [
        u
        for u in external
        if any(s in (urlparse(u).hostname or "") for s in ("supabase.co", "openfoodfacts", "googleapis.com"))
    ]
    assert not bad, "unexpected hosts: " + ", ".join(bad[:12])
    assert not leaked, "signed-out walkthrough contacted: " + ", ".join(leaked[:12])
    # Console noise from a missing optional resource is still a failure.
    real_errors = [e for e in errors if "favicon" not in e.lower()]
    assert not real_errors, "console/page errors: " + " | ".join(real_errors[:8])
    print("independence ok", {"viewports": len(VIEWPORTS) * 2, "allow": list(ALLOW_SUFFIXES)})


if __name__ == "__main__":
    main()
