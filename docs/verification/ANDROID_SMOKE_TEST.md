# Android P0 device verification

Status: this is a reproducible checklist, not evidence that device tests passed.
Use a spare test installation with synthetic wardrobe data and non-personal image
fixtures. Keep actual owner photos, exports, credentials and logs out of Git.

## Build and installation

Use JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Set `JAVA_HOME`
and `ANDROID_HOME` to their actual installed locations. The wrapper downloads
Gradle 8.9 and verifies the distribution SHA-256 before execution.

```powershell
python build_web.py
node --test tests/core.test.cjs
.\gradlew.bat --no-daemon :app:assembleDebug :app:lintDebug
adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.aiwardrobe.app/.MainActivity
```

On Linux/macOS, substitute `bash ./gradlew` for `.\gradlew.bat`. A build without
an SDK or an authorized Android device does not complete this gate. In GitHub
Actions, download and unzip `ai-wardrobe-debug-apk` after a successful workflow.
The workflow itself has no access to a physical phone.

If an update reports `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, stop. Do not uninstall
or clear app data. Export a backup from the installed application first. Fresh
GitHub runners can produce different debug signing keys, so a successful build
does not guarantee an in-place update from a previously downloaded artifact.
For update testing use builds signed with the same locally retained debug key.
Release signing and distribution remain a separate owner decision.

## Offline journeys and persistence

1. Enable airplane mode. Cold launch and skip optional onboarding. Verify useful
   empty states and manual add/import without an account or API key.
2. Add distinct Top, Bottom and Shoes records; include Ready, Worn and Dirty
   statuses. Verify Ready priority, Worn eligibility and immediate exclusion of
   Dirty, Washing, Drying and Needs Repair from wear/recommendations.
3. Wear from Today. Check actual item IDs, local date, Worn status, optional
   feedback and a single wear record. Replace a Top and check other slots stay
   unchanged. Build/save/edit/duplicate another outfit.
4. Plan an exact future date across a month/year boundary. Exercise saved,
   generated and manual selection; preserve occasion/notes/date when returning.
   Future unavailable pieces warn; actual wear revalidates status.
5. Attach multiple large synthetic JPEG/PNG fixtures to one saved outfit. View
   each, move one to a second outfit, remove one, and verify other attachments
   remain. Inspect compressed dimensions (maximum 1200 px) and normal scrolling.
6. Add batch drafts and leave one failed or unreviewed. Modify preferences,
   create a plan, wear history and feedback. Force-stop and reopen:

   ```sh
   adb shell am force-stop com.aiwardrobe.app
   adb shell am start -n com.aiwardrobe.app/.MainActivity
   ```

   Verify all committed garments, photos, plans, drafts, history and preferences
   return. Install a second build with `adb install -r` using the same signing
   key and repeat. Do not interpret WebView memory state as restart persistence.
7. Export full JSON and YAML through Android's document picker. Cancel once,
   retry and save. Edit metadata externally, import, review conflicts, apply and
   restart. Metadata-only imports must preserve local images and omitted records.
8. Reject corrupt/oversized import files, duplicate IDs, impossible dates,
   unsupported statuses and broken references without changing existing data.
   Test low storage in an emulator snapshot; failed saves must remain visible and
   retryable, and must not report successful durable persistence.

## Native controls and privacy

- Exercise Back at each primary/secondary route, while editing, with keyboard
  open and after picker cancel. Check small/large screens and Android font scaling.
- Use one/multiple document selections, cancel, then select again. Verify URI
  access is limited to the explicit selection, no broad storage permission needed.
- With an owner-configured free account, enter a key only in Profile > AI settings.
  Restart, use it, clear it, restart and verify further calls require a key. Test
  401/403/429/offline responses. This live step is optional and separate from CI.
- Inspect explicit exports and app general state for absence of credentials.
  Inspect `secure_keys` only on a debug emulator via a local debugger; values must
  be AES-GCM ciphertext. Do not print keys or private data in test reports.
- Verify remote main-frame navigation is blocked, mixed content remains disabled,
  ordinary styling sends no image bytes, garment analysis asks for consent and
  real outfit photos never enter either request.
- Check privacy settings before/after an app update. Backup is explicit export;
  platform automatic app backup is disabled. Never run `adb shell pm clear` or
  uninstall a real installation as a troubleshooting shortcut.

Record device/model, API level, Android System WebView version, APK hash, signing
identity match, commands, observed results and unresolved failures. Mark APK
compilation, emulator/physical-device tests, browser tests and live provider tests
separately.
