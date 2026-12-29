# Native wrapper notes (Capacitor 7)

The iOS and Android store apps are a Capacitor 7 wrapper kept **outside this repo**. They bundle these web files and inject `native-bridge.js`. This repo never imports Capacitor packages. Native APIs are reached only through `js/native.js`, which checks `window.Capacitor?.Plugins`.

If a plugin is missing, each feature falls back to web APIs (or a clear in-app message).

## Plugins the wrapper should install

Use the Capacitor **7** line. Do not install Capacitor 8/9 plugin majors into a Capacitor 7 app.

| Feature | npm package | Version for Capacitor 7 | Plugin name on `window.Capacitor.Plugins` |
| --- | --- | --- | --- |
| Rest-timer alerts | `@capacitor/local-notifications` | `7.0.7` (`npm i @capacitor/local-notifications@7`) | `LocalNotifications` |
| Voice entry | `@capacitor-community/speech-recognition` | `7.0.1` (`npm i @capacitor-community/speech-recognition@7.0.1`) | `SpeechRecognition` |
| Health sync | `@capgo/capacitor-health` | `7.2.15` (`npm i @capgo/capacitor-health@7.2.15`) | `Health` |

Photo entry uses `<input type="file" accept="image/*" capture>`, which works in the WebView and on iOS without a camera plugin. Barcode scanning is unchanged.

Optional, not required by this repo:

- `@capacitor/app` `^7` if the wrapper wants to resume rest timers on `appStateChange`.
- `@capacitor/keyboard` is unrelated to these features.

After installing:

```bash
npx cap sync
```

Confirm `native-bridge.js` still registers plugins on `window.Capacitor.Plugins`.

## Health sync (Apple HealthKit and Android Health Connect)

The web/PWA cannot read Samsung Health or Apple Health. The phone app uses `@capgo/capacitor-health@7.2.15`, which matches Capacitor 7 and talks to HealthKit on iOS and Health Connect on Android. Do not install the v8 or v9 plugin line into the Capacitor 7 wrapper.

```bash
npm i @capgo/capacitor-health@7.2.15
npx cap sync
```

Feature scripts load after the first screen (`js/boot.js`). The native bridge in `js/native.js` is part of the startup shell, so plugin checks still work before Gym or Health screens open.

The web app looks for `window.Capacitor.Plugins.Health` and calls `isAvailable`, `requestAuthorization`, `readSamples`, and `saveSample`. `@capgo/capacitor-health` 7.2.15 only accepts `steps`, `distance`, `calories`, `heartRate`, and `weight`. The app requests only those types. Sleep and workout sync are labeled unavailable on device; manual sleep and Gym workouts still work.

### iOS HealthKit

In Xcode, enable the **HealthKit** capability (and HealthKit Background Delivery only if the wrapper later wants background reads). Add:

```xml
<key>NSHealthShareUsageDescription</key>
<string>Prep &amp; Progress reads weigh-ins, steps, sleep, resting heart rate, and workouts so the coach can ease training after poor sleep or hard sessions.</string>
<key>NSHealthUpdateUsageDescription</key>
<string>Prep &amp; Progress can write a completed workout or weigh-in back to Apple Health when you turn that on.</string>
```

### Android Health Connect

Health Connect needs min SDK 26. The plugin manifest already declares the read/write permissions for steps, heart rate, resting heart rate, weight, and sleep. Also add history access if you want more than about 30 days:

```xml
<uses-permission android:name="android.permission.health.READ_HEALTH_DATA_HISTORY" />
<uses-permission android:name="android.permission.health.READ_WEIGHT" />
<uses-permission android:name="android.permission.health.READ_STEPS" />
<uses-permission android:name="android.permission.health.READ_SLEEP" />
<uses-permission android:name="android.permission.health.READ_RESTING_HEART_RATE" />
<uses-permission android:name="android.permission.health.READ_EXERCISE" />
<uses-permission android:name="android.permission.health.WRITE_WEIGHT" />
<uses-permission android:name="android.permission.health.WRITE_EXERCISE" />
```

Add an intent filter so Health Connect can show the rationale, and a privacy policy. Copy a short policy into `android/app/src/main/assets/public/privacypolicy.html`, or set `health_connect_privacy_policy_url` in `strings.xml`. On Android 13 and below, the user may need the Health Connect app from the Play Store. Samsung Health data reaches the app through Health Connect after the user allows Samsung Health to sync into Health Connect.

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
```

`POST_NOTIFICATIONS` is required on Android 13+. `SCHEDULE_EXACT_ALARM` keeps rest-timer alerts on time on Android 12+. Android 14+ may also accept `USE_EXACT_ALARM` for timer-style apps; prefer `SCHEDULE_EXACT_ALARM` unless the store listing is clearly a timer.

`CAMERA` is for the existing barcode flow and for `capture` photo inputs. Voice needs `RECORD_AUDIO`.

On Android 13+, request notification permission the first time a rest timer starts (the web app already calls the plugin’s `requestPermissions`).

## What the web app calls

`js/native.js`:

- `LocalNotifications.requestPermissions` / `checkPermissions` / `schedule` / `cancel`
- `SpeechRecognition.requestPermissions` / `start` / `stop`
- `Health.isAvailable` / `requestAuthorization` / `readSamples` / `saveSample`

Rest notification id is `71001`. Skip, ±15s, pause, finish, and discard cancel or reschedule that id.

## Cloud backup (already in this repo)

Supabase URL and the publishable anon key live in `js/config.js`. Do not put the service_role key in the app. Setup steps are in `supabase/SETUP.md`. Signed-out use stays local-only.
