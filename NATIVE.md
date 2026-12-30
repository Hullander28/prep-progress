# Native wrapper notes (Capacitor 7)

The iOS and Android store apps are a Capacitor 7 wrapper kept **outside this repo**. They bundle these web files and inject `native-bridge.js`. This repo never imports Capacitor packages. Native APIs are reached only through `js/native.js` and `js/billing.js`, which check `window.Capacitor?.Plugins`.

If a plugin is missing, each feature falls back to web APIs (or a clear in-app message). The website and installed PWA stay usable without a subscription. The phone apps require an active store subscription.

## Plugins the wrapper should install

Use the Capacitor **7** line. Do not install Capacitor 8/9 plugin majors into a Capacitor 7 app.

| Feature | npm package | Version for Capacitor 7 | Plugin name on `window.Capacitor.Plugins` |
| --- | --- | --- | --- |
| Rest-timer alerts | `@capacitor/local-notifications` | `7.0.7` (`npm i @capacitor/local-notifications@7`) | `LocalNotifications` |
| Voice entry | `@capacitor-community/speech-recognition` | `7.0.1` (`npm i @capacitor-community/speech-recognition@7.0.1`) | `SpeechRecognition` |
| Health sync | `@capgo/capacitor-health` | `7.2.15` (`npm i @capgo/capacitor-health@7.2.15`) | `Health` |
| Subscriptions | `@capgo/native-purchases` | `7.19.3` (`npm i @capgo/native-purchases@7.19.3`) | `NativePurchases` |

Photo entry uses `<input type="file" accept="image/*" capture>`, which works in the WebView and on iOS without a camera plugin. Barcode scanning is unchanged.

Optional, not required by this repo:

- `@capacitor/app` `^7` if the wrapper wants to resume rest timers on `appStateChange`. The web app already rechecks the subscription on `visibilitychange`.
- `@capacitor/keyboard` is unrelated to these features.

After installing:

```bash
npx cap sync
```

Confirm `native-bridge.js` still registers plugins on `window.Capacitor.Plugins`, including `NativePurchases`.

**JS shim:** do not bundle `@capgo/native-purchases` into this web repo. Capacitor registers the plugin on the native bridge. The web app calls `window.Capacitor.Plugins.NativePurchases` only. No extra purchases JavaScript file is required in `www` / `public` beyond the files in this repo.

## Subscriptions (`@capgo/native-purchases@7.19.3`)

Pinned after reading the published `7.19.3` package (`dist/esm/definitions.d.ts`, Android `NativePurchasesPlugin.java`, iOS StoreKit sources). npm dist-tag `lts-v7` currently points at `7.19.3`. License: MPL-2.0. No paid receipt service.

Verified calls used by `js/billing.js`:

- `isBillingSupported()` → `{ isBillingSupported }`
- `getProducts({ productIdentifiers, productType: "subs" })` → `{ products }` with `title`, `priceString`, `price`, and on Android `identifier` (base plan id), `planIdentifier` (subscription id), `offerToken`, `offerId`
- `purchaseProduct({ productIdentifier, planIdentifier, productType: "subs", quantity: 1 })` → `Transaction`
- `getPurchases({ productType: "subs" })` → `{ purchases }`
- `restorePurchases()` → resolves with no purchase list; the app then calls `getPurchases`
- `manageSubscriptions()`

Product IDs:

| Store | Monthly | Yearly |
| --- | --- | --- |
| App Store product ID | `com.crucibleworks.prepprogress.monthly` | `com.crucibleworks.prepprogress.yearly` |
| Google Play subscription ID | `com.crucibleworks.prepprogress.monthly` | `com.crucibleworks.prepprogress.yearly` |
| Google Play base plan ID | `monthly` | `yearly` |

Create both as auto-renewing subscriptions in one subscription group. Add a 7-day free trial: on Apple, an introductory offer of 7 days free; on Google Play, a 7-day free trial offer on each base plan.

On Android, `purchaseProduct` requires `planIdentifier` set to the **base plan id** (`monthly` or `yearly`). `productIdentifier` is the subscription id. Version 7.19.3 does not accept `offerToken` on `purchaseProduct`. In `NativePurchasesPlugin.java`, the purchase loop keeps the **first** `SubscriptionOfferDetails` whose `getBasePlanId()` equals `planIdentifier`. If Play returns the paid base offer before the free-trial offer, the trial is skipped.

Patch that loop in the wrapper’s copied plugin source (or a patch-package) so a matching offer with a free pricing phase wins:

```java
ProductDetails.SubscriptionOfferDetails selectedOfferDetails = null;
ProductDetails.SubscriptionOfferDetails freeTrialOffer = null;
for (ProductDetails.SubscriptionOfferDetails offerDetails : productDetailsItem.getSubscriptionOfferDetails()) {
    if (!offerDetails.getBasePlanId().equals(planIdentifier)) continue;
    if (selectedOfferDetails == null) selectedOfferDetails = offerDetails;
    if (offerDetails.getPricingPhases() != null) {
        for (ProductDetails.PricingPhase phase : offerDetails.getPricingPhases().getPricingPhaseList()) {
            if (phase.getPriceAmountMicros() == 0) {
                freeTrialOffer = offerDetails;
                break;
            }
        }
    }
}
if (freeTrialOffer != null) selectedOfferDetails = freeTrialOffer;
if (selectedOfferDetails == null) {
    selectedOfferDetails = productDetailsItem.getSubscriptionOfferDetails().get(0);
}
```

Play only returns offers the current account is eligible for, so a free phase on a returned offer means that user can start the trial. After the patch, confirm a license tester sees the free trial on the Play purchase sheet.

`purchaseProduct` resolves with a `Transaction`. On iOS that object includes `productIdentifier`, `expirationDate`, and `isActive`. On Android it includes `productIdentifier` (the subscription id) and `purchaseState` `"1"` when Play reports `PURCHASED`. The plugin auto-acknowledges when `autoAcknowledgePurchases` is left at its default `true`. A cancelled sheet rejects with `User cancelled` on iOS. On Android, `@capgo/native-purchases@7.19.3` rejects both a user cancel and many other Play failures with `Purchase is not purchased`, so the app shows that store-closed note and the diagnostic line instead of treating it as a cancel.

### iOS StoreKit purchase sheet (required wrapper patch)

`@capgo/native-purchases@7.19.3` starts the purchase with `product.purchase(options:)`. Apple’s current StoreKit docs say UIKit apps should use `purchase(confirmIn:options:)`. This wrapper adopted the `UIScene` lifecycle, and a scene-less purchase can fail to find a UI anchor: the sheet never appears and the call may hang or throw. The plugin deployment target is iOS 15, and `purchase(confirmIn:scene:options:)` is available from iOS 17, so the patch must be availability-gated.

Apply `native-patches/crucible-ios-purchase-confirm-in-scene.patch` in the `crucible-ios` repo, or copy the purchase change into `shared/scripts/configure_prepprogress_ios.py` so the next iOS build rewrites `NativePurchasesPlugin.swift` after `npm install`. The patched call is:

```swift
let result: Product.PurchaseResult
if #available(iOS 17.0, *) {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let scene = scenes.first(where: { $0.activationState == .foregroundActive })
        ?? scenes.first(where: { $0.activationState == .foregroundInactive })
        ?? scenes.first
    if let scene = scene {
        result = try await product.purchase(confirmIn: scene, options: purchaseOptions)
    } else {
        result = try await product.purchase(options: purchaseOptions)
    }
} else {
    result = try await product.purchase(options: purchaseOptions)
}
```

Keep the existing introductory-offer patch. Rebuild and upload a new TestFlight build after applying this; a web deploy alone cannot change the native StoreKit call.

The paywall shows `product.priceString` from the store. If the store is unreachable, or Android returns only a free-trial pricing phase (`price` 0), the UI falls back to `$10.00` and `$75.00`.

### Android Gradle and manifest

```bash
npm i @capgo/native-purchases@7.19.3
npx cap sync android
```

The plugin `android/build.gradle` pulls Google Play Billing `8.3.0` and depends on `capacitor-android`. The plugin manifest is empty, so add the billing permission to the **app** manifest:

```xml
<uses-permission android:name="com.android.vending.BILLING" />
```

No extra Gradle repository is required beyond the default Capacitor Android project. The app must be installed from a Play testing track for real subscription purchases.

### iOS CocoaPods, SPM, and entitlements

Capacitor 7 iOS projects should use **CocoaPods** for this pin:

```bash
npm i @capgo/native-purchases@7.19.3
npx cap sync ios
```

`npx cap sync` adds the `CapgoNativePurchases` pod from `CapgoNativePurchases.podspec`. The pod depends on `Capacitor` and targets iOS 15.

Do **not** add this version through Swift Package Manager on a Capacitor 7 app. The `7.19.3` `Package.swift` depends on `capacitor-swift-pm` from `8.0.0`.

In Xcode, enable the **In-App Purchase** capability on the app target. That writes the StoreKit entitlement. No extra Info.plist usage string is required for purchases.

Create the two auto-renewable subscriptions in App Store Connect, attach a 7-day free trial, and submit them with the app. Sandbox testers can buy without a real charge.

## Health sync (Apple HealthKit and Android Health Connect)

The web/PWA cannot read Samsung Health or Apple Health. The phone app uses `@capgo/capacitor-health@7.2.15`, which matches Capacitor 7 and talks to HealthKit on iOS and Health Connect on Android. Do not install the v8 or v9 plugin line into the Capacitor 7 wrapper.

```bash
npm i @capgo/capacitor-health@7.2.15
npx cap sync
```

Feature scripts load after the first screen (`js/boot.js`). The native bridge in `js/native.js` is part of the startup shell, so plugin checks still work before Gym or Health screens open.

The web app looks for `window.Capacitor.Plugins.Health` and calls `isAvailable`, `requestAuthorization`, and `readSamples`. This app requests **read** access for `steps`, `heartRate`, and `weight` only.

### iOS HealthKit

In Xcode, enable the **HealthKit** capability. Add both usage strings. `@capgo/capacitor-health@7.2.15` links HealthKit write APIs (`requestAuthorization(toShare:)` and `HKHealthStore.save`) even though this app only reads, and App Store processing can reject a build that is missing the update string:

```xml
<key>NSHealthShareUsageDescription</key>
<string>Prep &amp; Progress can read steps, heart rate, and weight from Apple Health when you turn on Health sync.</string>
<key>NSHealthUpdateUsageDescription</key>
<string>Prep &amp; Progress does not save data to Apple Health. This permission is unused.</string>
```

### Android Health Connect

Health Connect needs min SDK 26. After `npx cap sync`, keep only these Health Connect permissions in the merged app manifest:

```xml
<uses-permission android:name="android.permission.health.READ_STEPS" />
<uses-permission android:name="android.permission.health.READ_HEART_RATE" />
<uses-permission android:name="android.permission.health.READ_WEIGHT" />
```

The `@capgo/capacitor-health@7.2.15` plugin manifest also declares write access and read access for distance and active calories. Remove those unused permissions in the app manifest:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
    <uses-permission android:name="android.permission.health.WRITE_STEPS" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_DISTANCE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_DISTANCE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_ACTIVE_CALORIES_BURNED" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_ACTIVE_CALORIES_BURNED" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_HEART_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_WEIGHT" tools:node="remove" />
</manifest>
```

Point Health Connect at the public privacy policy:

`https://hullander28.github.io/prep-progress/privacy.html`

or the shorter health note at `https://hullander28.github.io/prep-progress/privacy-health.html`. Set `health_connect_privacy_policy_url` in `strings.xml`, or copy the page into the Android assets. On Android 13 and below, the user may need the Health Connect app from the Play Store. Samsung Health data reaches the app through Health Connect after the user allows Samsung Health to sync into Health Connect.

## iOS `Info.plist`

Add these usage strings (wording can be friendlier, but the keys are required):

```xml
<key>NSMicrophoneUsageDescription</key>
<string>Prep &amp; Progress uses the microphone so you can log food, lifts, and weigh-ins by voice.</string>
<key>NSSpeechRecognitionUsageDescription</key>
<string>Prep &amp; Progress turns what you say into a log entry you can confirm before saving.</string>
<key>NSCameraUsageDescription</key>
<string>Prep &amp; Progress uses the camera for barcodes and meal, label, or workout photos.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>Prep &amp; Progress can read a photo you pick for barcodes, meals, labels, or workouts.</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>Prep &amp; Progress does not save photos to your library unless you export them yourself.</string>
```

Local notifications use the standard iOS permission prompt. No extra Info.plist key is required beyond the plugin. Background modes are not required for a scheduled local notification.

If the wrapper uses App Transport Security defaults, leave HTTPS allowed for GitHub Pages, Supabase, Gemini, and Open Food Facts.

## Android manifest

Inside `<manifest>`:

```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="com.android.vending.BILLING" />
```

`POST_NOTIFICATIONS` is required on Android 13+. `SCHEDULE_EXACT_ALARM` keeps rest-timer alerts on time on Android 12+. Android 14+ may also accept `USE_EXACT_ALARM` for timer-style apps; prefer `SCHEDULE_EXACT_ALARM` unless the store listing is clearly a timer.

`CAMERA` is for the existing barcode flow and for `capture` photo inputs. Voice needs `RECORD_AUDIO`.

On Android 13+, request notification permission the first time a rest timer starts (the web app already calls the plugin’s `requestPermissions`).

## What the web app calls

`js/native.js`:

- `LocalNotifications.requestPermissions` / `checkPermissions` / `schedule` / `cancel`
- `SpeechRecognition.requestPermissions` / `start` / `stop`
- `Health.isAvailable` / `requestAuthorization` / `readSamples` / `saveSample`

`js/billing.js`:

- `NativePurchases.isBillingSupported` / `getProducts` / `purchaseProduct` / `getPurchases` / `restorePurchases` / `manageSubscriptions`

Rest notification id is `71001`. Skip, ±15s, pause, finish, and discard cancel or reschedule that id.

## Store listing URLs

- Privacy policy: `https://hullander28.github.io/prep-progress/privacy.html`
- Terms of use: `https://hullander28.github.io/prep-progress/terms.html` (iOS paywall also links Apple’s standard EULA)
- Account deletion: `https://hullander28.github.io/prep-progress/delete-account.html`
- Health data note: `https://hullander28.github.io/prep-progress/privacy-health.html`

## Cloud backup (already in this repo)

Supabase URL and the publishable anon key live in `js/config.js`. Do not put the service_role key in the app. Setup steps are in `supabase/SETUP.md`. Signed-out use stays local-only.

If the hosted project was created from an older `schema.sql`, run the current `supabase/schema.sql` again so `delete_own_account()` also removes partner rows and `progress-photos` storage objects for that user.
