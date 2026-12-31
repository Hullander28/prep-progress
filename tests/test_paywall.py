#!/usr/bin/env python3
"""Paywall checks with a mocked NativePurchases plugin (Chromium + WebKit)."""
from __future__ import annotations

import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PORT = 8782
MONTHLY = "com.crucibleworks.prepprogress.monthly"
YEARLY = "com.crucibleworks.prepprogress.yearly"

MOCK_JS = r"""
(() => {
  const purchases = [];
  const products = [
    { identifier: "monthly", planIdentifier: "com.crucibleworks.prepprogress.monthly", title: "Monthly", price: 9.99, priceString: "€9.99", currencyCode: "EUR", offerId: "trial" },
    { identifier: "yearly", planIdentifier: "com.crucibleworks.prepprogress.yearly", title: "Yearly", price: 69.99, priceString: "€69.99", currencyCode: "EUR", offerId: "trial" }
  ];
  window.__ppPurchases = purchases;
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => "ios",
    Plugins: {
      NativePurchases: {
        isBillingSupported: async () => ({ isBillingSupported: true }),
        getProducts: async () => ({ products }),
        purchaseProduct: async (opts) => {
          const id = opts.productIdentifier;
          const row = {
            productIdentifier: id,
            transactionId: "txn-" + id,
            isActive: true,
            purchaseState: "1",
            expirationDate: new Date(Date.now() + 8 * 86400000).toISOString()
          };
          purchases.splice(0, purchases.length, row);
          return row;
        },
        getPurchases: async () => ({ purchases: purchases.slice() }),
        restorePurchases: async () => {},
        manageSubscriptions: async () => { window.__ppManaged = true; }
      }
    }
  };
})();
"""

SEED = """() => {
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
    logs: { [C.localISODate()]: { breakfast: [{ id: "keep-me", name: "Eggs", kcal: 140, protein: 12, carbs: 1, fat: 10 }], lunch: [], dinner: [], snack: [] } },
    weights: [], recipes: [], customFoods: [],
    settings: { theme: "dark", palette: "midnight" }
  });
}"""


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, fmt, *args):
        pass


def wait_app(page):
    page.wait_for_function("() => window.PPApp && window.PPBilling", timeout=25000)


def run_engine(browser, engine_name):
    origin = f"http://127.0.0.1:{PORT}"

    # Ungated web path
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.goto(origin + "/index.html", wait_until="domcontentloaded")
    wait_app(page)
    page.evaluate(SEED)
    page.evaluate("() => window.PPApp.render()")
    page.wait_for_selector(".tabbar", timeout=15000)
    assert page.locator("#paywall").count() == 0, engine_name + " web path showed a paywall"
    context.close()

    # Native paywall, purchase, restore, lapse, offline grace
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.add_init_script(MOCK_JS)
    page.goto(origin + "/index.html", wait_until="domcontentloaded")
    wait_app(page)
    page.evaluate(SEED)
    page.wait_for_selector("#paywall", timeout=15000)
    page.wait_for_selector("text=€69.99", timeout=15000)
    assert page.locator("text=Best value").count() >= 1
    assert page.locator("text=7-day free trial").count() >= 1
    assert page.locator("text=Restore purchases").count() >= 1
    assert page.locator("a[href='./privacy.html']").count() >= 1
    assert page.locator("a[href*='stdeula']").count() >= 1
    assert page.locator("text=Export my data").count() >= 1
    assert page.locator("[data-act='billing-select'][data-plan='yearly'][aria-pressed='true']").count() == 1
    assert page.locator("[data-act='billing-buy']").inner_text() == "Start 7-day free trial"
    assert page.locator("text=Apple ID").count() >= 1
    page.locator("[data-act='billing-buy']").click()
    page.wait_for_selector(".tabbar", timeout=15000)
    assert page.locator("#paywall").count() == 0

    page.evaluate("() => window.PPApp.setTab('profile')")
    page.wait_for_selector("#subscription-settings", timeout=10000)
    page.locator("[data-act='billing-manage']").click()
    page.wait_for_function("() => window.__ppManaged === true", timeout=5000)

    # Lapse: store returns no purchases, local journal stays
    page.evaluate("() => { window.__ppPurchases.splice(0, window.__ppPurchases.length); }")
    page.evaluate("() => window.PPBilling.refreshEntitlement()")
    page.wait_for_selector("#paywall", timeout=15000)
    kept = page.evaluate("() => window.PPApp.getState().logs[window.PPCalc.localISODate()].breakfast[0].id")
    assert kept == "keep-me", engine_name + " lapse deleted journal data"

    # Restore brings access back
    page.evaluate(
        """() => {
          window.__ppPurchases.push({
            productIdentifier: "com.crucibleworks.prepprogress.yearly",
            transactionId: "restored",
            isActive: true,
            purchaseState: "1",
            expirationDate: new Date(Date.now() + 86400000).toISOString()
          });
        }"""
    )
    page.locator("[data-act='billing-restore']").click()
    page.wait_for_selector(".tabbar", timeout=15000)

    # Offline grace: store throws, cached entitlement still opens the app
    page.evaluate(
        """() => {
          window.Capacitor.Plugins.NativePurchases.getPurchases = async () => { throw new Error("offline"); };
        }"""
    )
    page.evaluate("() => window.PPBilling.refreshEntitlement()")
    page.wait_for_function("() => window.PPBilling.snapshot().entitled === true", timeout=10000)
    page.evaluate("() => window.PPApp.render()")
    page.wait_for_selector(".tabbar", timeout=10000)
    context.close()

    # Complimentary access: sign in on the paywall, unlock, then sign out
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.add_init_script(MOCK_JS)
    page.add_init_script(
        """(() => {
          window.__ppCompRows = [];
          const orig = window.fetch.bind(window);
          window.fetch = async (url, opts) => {
            const u = String(url);
            if (u.includes("/auth/v1/token") && u.includes("grant_type=password")) {
              return new Response(JSON.stringify({
                access_token: "tok", refresh_token: "ref", expires_in: 3600,
                user: { id: "review-user", email: "review@example.com" }
              }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (u.includes("/rest/v1/comp_access")) {
              return new Response(JSON.stringify(window.__ppCompRows || []), {
                status: 200, headers: { "Content-Type": "application/json" }
              });
            }
            if (u.includes("supabase.co")) {
              return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
            }
            return orig(url, opts);
          };
        })()"""
    )
    page.goto(origin + "/index.html", wait_until="domcontentloaded")
    wait_app(page)
    page.evaluate(SEED)
    page.wait_for_selector("#paywall", timeout=15000)
    sign_in = page.locator("[data-act='paywall-signin-open']")
    assert sign_in.is_visible()
    assert "Already have an account? Sign in" in sign_in.inner_text()
    box = sign_in.bounding_box()
    assert box and box["y"] + box["height"] <= 844, box
    sign_in.click()
    page.wait_for_selector(".sheet", timeout=8000)
    page.wait_for_selector("[data-act='paywall-send-otp']", timeout=8000)
    assert page.locator("text=Email me a 6-digit code").count() >= 1
    page.locator("[data-act='paywall-password']").click()
    page.fill("#paywall-email", "review@example.com")
    page.fill("#paywall-password", "review-pass")
    page.locator("[data-act='paywall-signin']").click()
    page.wait_for_selector("text=This account does not have complimentary access.", timeout=15000)
    assert page.locator("#paywall").count() == 1

    page.evaluate("() => { window.__ppCompRows = [{ user_id: 'review-user', expires_at: null }]; }")
    page.locator("[data-act='paywall-signin-open']").click()
    page.locator("[data-act='paywall-password']").click()
    page.fill("#paywall-email", "review@example.com")
    page.fill("#paywall-password", "review-pass")
    page.locator("[data-act='paywall-signin']").click()
    page.wait_for_selector(".tabbar", timeout=15000)
    page.evaluate("() => window.PPApp.setTab('profile')")
    page.locator("[data-act='sign-out']").click()
    page.wait_for_selector("#paywall", timeout=15000)
    context.close()

    # Email-code sign-in is the default path, and a 360x640 phone still shows Sign in
    context = browser.new_context(viewport={"width": 360, "height": 640})
    page = context.new_page()
    page.add_init_script(MOCK_JS)
    page.add_init_script(
        """(() => {
          window.__ppCompRows = [{ user_id: "otp-user", expires_at: null }];
          const orig = window.fetch.bind(window);
          window.fetch = async (url, opts) => {
            const u = String(url);
            if (u.includes("/auth/v1/otp")) {
              window.__ppOtpSent = true;
              return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (u.includes("/auth/v1/verify")) {
              return new Response(JSON.stringify({
                access_token: "tok", refresh_token: "ref", expires_in: 3600,
                user: { id: "otp-user", email: "family@example.com" }
              }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            if (u.includes("/rest/v1/comp_access")) {
              return new Response(JSON.stringify(window.__ppCompRows || []), {
                status: 200, headers: { "Content-Type": "application/json" }
              });
            }
            if (u.includes("supabase.co")) {
              return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
            }
            return orig(url, opts);
          };
        })()"""
    )
    page.goto(origin + "/index.html", wait_until="domcontentloaded")
    wait_app(page)
    page.evaluate(SEED)
    page.wait_for_selector("#paywall", timeout=15000)
    sign_in = page.locator("[data-act='paywall-signin-open']")
    box = sign_in.bounding_box()
    assert sign_in.is_visible()
    assert box and box["y"] + box["height"] <= 640, box
    sign_in.click()
    page.fill("#auth-email", "family@example.com")
    page.locator("[data-act='paywall-send-otp']").click()
    page.wait_for_selector("#auth-code", timeout=10000)
    assert page.evaluate("() => window.__ppOtpSent === true")
    page.fill("#auth-code", "123456")
    page.locator("[data-act='paywall-verify-otp']").click()
    page.wait_for_selector(".tabbar", timeout=15000)
    context.close()

    # Cancel, store error, pending, hang timeout, and a purchase that finishes after the timeout
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.add_init_script(MOCK_JS)
    page.goto(origin + "/index.html", wait_until="domcontentloaded")
    wait_app(page)
    page.evaluate(SEED)
    page.wait_for_selector("#paywall", timeout=15000)

    page.evaluate(
        """() => {
          window.Capacitor.Plugins.NativePurchases.purchaseProduct = async () => {
            throw new Error("User cancelled");
          };
        }"""
    )
    page.locator("[data-act='billing-buy']").click()
    page.wait_for_selector("#paywall-status", timeout=10000)
    assert "Purchase cancelled." in page.locator("#paywall-status").inner_text()
    assert "stage: purchase" in page.locator("#paywall-diagnostic").inner_text()
    assert "User cancelled" in page.locator("#paywall-diagnostic").inner_text()
    assert page.locator("#paywall").count() == 1

    page.evaluate(
        """() => {
          window.Capacitor.Plugins.NativePurchases.purchaseProduct = async () => {
            throw new Error("Cannot find product for id com.crucibleworks.prepprogress.yearly");
          };
        }"""
    )
    page.locator("[data-act='billing-buy']").click()
    page.wait_for_selector("#paywall-error", timeout=10000)
    assert "could not be completed" in page.locator("#paywall-error").inner_text()
    diag = page.locator("#paywall-diagnostic").inner_text()
    assert "Cannot find product" in diag
    assert "cancelled" not in diag.lower()

    page.evaluate(
        """() => {
          window.Capacitor.Plugins.NativePurchases.purchaseProduct = async () => {
            throw new Error("Transaction pending");
          };
        }"""
    )
    page.locator("[data-act='billing-buy']").click()
    page.wait_for_selector("text=Purchase pending", timeout=10000)
    assert "stage: purchase" in page.locator("#paywall-diagnostic").inner_text()

    page.evaluate(
        """() => {
          window.PPBilling.setPurchaseTimeoutMs(1500);
          window.__ppLateResolve = null;
          window.Capacitor.Plugins.NativePurchases.purchaseProduct = () => new Promise((resolve) => {
            window.__ppLateResolve = resolve;
          });
        }"""
    )
    page.locator("[data-act='billing-buy']").click()
    page.wait_for_selector("text=Waiting for the store", timeout=5000)
    assert page.locator("[data-act='billing-buy']").is_disabled()
    page.wait_for_selector("text=taking longer", timeout=5000)
    assert not page.locator("[data-act='billing-buy']").is_disabled()
    assert "purchase_timeout" in page.locator("#paywall-diagnostic").inner_text()
    page.evaluate(
        """() => {
          const row = {
            productIdentifier: "com.crucibleworks.prepprogress.yearly",
            transactionId: "late-txn",
            isActive: true,
            purchaseState: "1",
            expirationDate: new Date(Date.now() + 86400000).toISOString()
          };
          window.__ppPurchases.splice(0, window.__ppPurchases.length, row);
          window.__ppLateResolve(row);
        }"""
    )
    page.wait_for_selector(".tabbar", timeout=10000)
    assert page.locator("#paywall").count() == 0
    context.close()


def main():
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            for name, launcher in (("chromium", p.chromium), ("webkit", p.webkit)):
                browser = launcher.launch(headless=True)
                run_engine(browser, name)
                browser.close()
    finally:
        httpd.shutdown()
    print("paywall ok", {"engines": ["chromium", "webkit"], "monthly": MONTHLY, "yearly": YEARLY})


if __name__ == "__main__":
    main()
