# Native wrapper patches

These patches belong in the separate Capacitor wrapper repos. This web repo cannot change StoreKit or Play Billing by itself.

## iOS purchase sheet (`crucible-ios`)

`crucible-ios-purchase-confirm-in-scene.patch` updates `shared/scripts/configure_prepprogress_ios.py`.

The iOS wrapper already patches `@capgo/native-purchases@7.19.3` so `getProducts` can report a free-trial introductory offer. This patch adds a second rewrite of `NativePurchasesPlugin.swift`:

- Keep the plugin deployment target at iOS 15.
- On iOS 17 and later, call `product.purchase(confirmIn: scene, options:)` with the foreground `UIWindowScene`.
- On iOS 15 and 16, keep `product.purchase(options:)`.

Apply it from a `crucible-ios` checkout:

```bash
git apply /path/to/prep-progress/native-patches/crucible-ios-purchase-confirm-in-scene.patch
```

Then rebuild and upload a new TestFlight build. Shipping only the web files leaves the old scene-less StoreKit call in the installed app.

`NativePurchasesPlugin.purchase-confirm-in-scene.swift.diff` is the same StoreKit change against the stock `7.19.3` plugin source, for a wrapper that patches the pod directly.
