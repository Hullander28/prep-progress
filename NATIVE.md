# Native wrapper notes (Capacitor 7)

The iOS and Android store apps are a Capacitor 7 wrapper kept **outside this repo**. They bundle these web files and inject `native-bridge.js`. This repo never imports Capacitor packages. Native APIs are reached only through `js/native.js`, which checks `window.Capacitor?.Plugins`.

If a plugin is missing, each feature falls back to web APIs (or a clear in-app message).

## Plugins the wrapper should install

Use the Capacitor **7** line. Do not install Capacitor 8/9 plugin majors into a Capacitor 7 app.

| Feature | npm package | Version for Capacitor 7 | Plugin name on `window.Capacitor.Plugins` |
| --- | --- | --- | --- |
| Rest-timer alerts | `@capacitor/local-notifications` | `7.0.7` (`npm i @capacitor/local-notifications@7`) | `LocalNotifications` |
| Voice entry | `@capacitor-community/speech-recognition` | `7.0.1` (`npm i @capacitor-community/speech-recognition@7.0.1`) | `SpeechRecognition` |

Photo entry uses `<input type="file" accept="image/*" capture>`, which works in the WebView and on iOS without a camera plugin. Barcode scanning is unchanged.

Optional, not required by this repo:

- `@capacitor/app` `^7` if the wrapper wants to resume rest timers on `appStateChange`.
- `@capacitor/keyboard` is unrelated to these features.

After installing:

```bash
npx cap sync
```

Confirm `native-bridge.js` still registers plugins on `window.Capacitor.Plugins`.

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

Rest notification id is `71001`. Skip, ±15s, pause, finish, and discard cancel or reschedule that id.

## Cloud backup (already in this repo)

Supabase URL and the publishable anon key live in `js/config.js`. Do not put the service_role key in the app. Setup steps are in `supabase/SETUP.md`. Signed-out use stays local-only.
