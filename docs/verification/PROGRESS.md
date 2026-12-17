# Development progress

## 17 December 2026 — Preview 0.4.1 photo backup patch

The owner reported a crash and a zero-byte full recovery backup after adding
about 20 photos to Preview 0.4.0. Metadata-only export succeeded. Inspection
found that the photo-inclusive export cloned the full data, serialized it as
one string, copied it through the WebView bridge, and converted it to another
byte array in Android before writing. These simultaneous large allocations
provide a concrete failure path for a photo-heavy wardrobe. No owner data or
crash log was needed to identify the path.

Preview 0.4.1 streams JSON and YAML exports through bounded bridge messages
into an app-private temporary file. The system save picker opens only after
the temporary file is complete. Native code copies the completed backup in
64 KiB reads and removes the temporary file afterward. Existing IndexedDB,
stable IDs, original photos, backups, settings, package and signer are unchanged.
The versionCode is 5, allowing an in-place update from signed Preview 0.4.0.
The backup source is a committed IndexedDB snapshot in normal operation, so
concurrent photo processing cannot change a record midway through export.

Synthetic regression tests cover 20 photo records, the original images,
captures, pending drafts, metadata-only mode, chunk bounds, exact native byte
copy and interrupted staging. The owner should verify the full backup on their
phone after updating, then retain it alongside earlier backups. Device update
and photo-inclusive SAF document writing remain unverified until that check.

GitHub Actions [run 49997071431](https://github.com/behniafb/ai-wardrobe/actions/runs/49997071431)
passed all browser suites, Android build/lint, native transfer tests and APK
candidate checks for source `b6e4eb365d81e0749a2836bff14192262f5f6d5f`.
The verified candidate was signed locally with the retained certificate.
Delivery: `.verification/deliveries/AI-Wardrobe-Preview-v0.4.1.apk` (8,362,023
bytes, SHA256 `9bc5963af01580eaf67adfbee55d4c912de1bbb0cce6e9e03d637e549dbb888c`).
Its v2 signature and packaged contents were verified; no device installation
was performed.

## 11 December 2026 — AI and outfit workflows in Preview 0.4.0

- Today uses AI when a free provider is configured, with a labeled local
  suggestion while waiting or when unavailable. Today, Stylist and Planner
  use the relevant day, shared weather and fit criteria, and existing wardrobe
  IDs. Below 15 °C, automatic suggestions exclude shorts. On the garment form,
  Size, Fit, Warmth and preset/custom tags supplement the existing metadata.
- Saved outfit variations retain the original outfit and photos. The Planner
  commits the new outfit reference only on Save plan. Outfit names are optional,
  with local and explicit AI suggestions. Real style photos can be dated and
  matched later. Wear records retain their original clothing snapshot.
- State 2 accepts version 1 backups. In-place migration writes the new data
  and a pre-upgrade checkpoint together in existing IndexedDB storage. The
  browser regression includes a failed write and retry against a seeded
  version 1 wardrobe. The migration keeps stable IDs, existing image bytes,
  plans, wear history and pending drafts.
- FASHN's free public demo returned valid images both for a top and for a bottom
  using its own public examples. The Android flow asks for consent to send two
  images, shows progress and supports cancel and standalone JPEG save. Personal
  inputs and generated previews bypass the thumbnail cache. The browser suite
  exercises the bridge contract with synthetic fixtures. Live Groq account
  behavior and Android device try-on remain to be checked.
- APK candidates use `com.aiwardrobe.app.preview`, versionCode 4. Signed
  deliveries require the retained Preview certificate. See the [installation
  and phone checks](UPGRADE_SAFETY.md).
- Local checks passed all 50 domain tests, all nine Chromium suites and the
  seven pinned vendor-file checks. Android CI assembles and lints Preview and
  exercises the actual Java result address guard. Native installation and the
  0.3.0 to 0.4.0 Android update remain device checks.

[Actions run 48648774055](https://github.com/behniafb/ai-wardrobe/actions/runs/48648774055)
passed those checks, Android assembly/lint and unsigned package/alignment
verification on `b504ca0e613041a324da373963c2a3414b6bfc7a`. Lint has the
same four advisory warnings as Preview 0.3.0 and zero errors. The candidate and
SDK signing archives matched GitHub's digests. The bundled web app and vendor
assets matched the tested commit.

The local signed delivery is
`.verification/deliveries/AI-Wardrobe-Preview-v0.4.0.apk`, 8,357,927 bytes,
SHA256 `220b81fadea9203f905f56e2ab51d7a94c275cc6dfdb03c8fab674b86d888f33`.
The signed APK contains identical packaged files and passes APK Signature
Scheme v2 verification. Both the 0.3.0 and 0.4.0 installers independently verify
against the same retained certificate. Phone upgrade, native picker and
Keystore persistence, live Groq quality and try-on with a personal photo need
device checks. See [Preview installation and phone checks](UPGRADE_SAFETY.md).

## 1 December 2026 — P0 build, persistence and data integrity

Continued the supplied v0.1.0 Java/WebView implementation, five destinations and approved ivory/olive light theme. This extracted folder has no Git metadata or remote; no commits, uploads or releases were made.

### Implemented

- Checksum-verified official Gradle 8.9 wrapper, explicit Build Tools 35.0.0, and a CI job using JDK 17. CI generates the bundle, tests domain/browser/persistence behavior, builds and lints Android, and uploads APK/screenshots/lint reports. Build evidence and exact blockers: [android-build-2026-12-01.md](android-build-2026-12-01.md).
- Explicit storage failure handling: success waits for transaction completion, failed writes keep submitted data/photos/drafts in memory and offer Retry or a recovery backup. Further interaction waits for recovery to prevent duplicate wear/feedback. Failed/corrupt reads cannot overwrite existing data. Fallback data migrates into IndexedDB, and an established IndexedDB store is not silently replaced by stale fallback data.
- Item/outfit editor drafts survive failed saves. Photo attachment and planner return wait for storage rather than navigating after a failed write. UI operations are serialized; native Back waits during an active operation. Full outfit photos can be viewed without cropping; icon controls have accessible names and ordinary controls target 48px.
- Garment deletion shows affected outfit/plan counts and retains saved outfits, real photos, plans and wear history. Incomplete outfits require rebuilding before wear. Reset exports a recovery backup and asks the user to verify it before destructive confirmation.
- Import validation covers real dates, typed history, duplicate IDs/references, bounded image/text/record sizes, safe YAML mapping keys and final merged references. Metadata-only imports preserve the latest live photos. Recovery backups include pending/reviewed drafts, with normal import preview and conflict review. No schema migration was introduced.
- Structured AI validation now independently enforces include/avoid preferences, unique IDs and one item per supported slot. Provider endpoints/models were unchanged; there were no live API calls or credentials.
- Portable browser harness uses localhost, isolated profiles, configurable browser/output paths, blocked external traffic and synthetic photo fixtures. UTF-8 web generation is explicit across Windows/Linux.
- Native secure-key writes and clearing report failed preference commits instead of claiming success.

### Executed verification

- Initial `python build_web.py`: passed. Initial `node --test tests/core.test.cjs`: 12/12 passed outside the restricted sandbox; the sandbox alone returned `spawn EPERM`.
- Current `python build_web.py` and JavaScript syntax checks: passed. Regeneration was also checked for deterministic output matching the source modules; the wrapper JAR checksum was independently rechecked locally.
- Current `node --test tests/core.test.cjs`: 22/22 passed (12 original and 10 new regressions).
- `python tests/browser_test.py` and `python tests/extended_browser_test.py`: passed on installed Chromium/Chrome using the real-origin harness. Coverage includes ordinary CRUD, daily wear, builder, exact planner date, batch partial saves, attach/move photos, JSON/YAML merge and mocked AI.
- `python tests/persistence_browser_test.py`: passed. Verified full browser shutdown/restart, multiple photo attachments, viewing/moving/removing photos without altering unrelated attachments, and exact final photo associations through restart and recovery export/import. Synthetic 1600×2400 and 2400×1600 PNGs were converted to JPEG at 800×1200 and 1200×800; removed photos remained absent. Also covered drafts/plans/history/settings, duplicate wear protection, aborted write retaining both memory changes and the previous durable snapshot, recovery download/import, retry, failed reads, schema/nested corruption protection, stale-fallback prevention and 320px layout. All three suites passed on the final integrated app; the expanded persistence suite was rerun successfully after its final assertions. Python compilation checks passed for all four test/harness files. Browser checks do not substitute for Android/WebView tests.
- Gradle wrapper `--version`: passed using installed JDK 21. Actual `:app:assembleDebug`: failed resolving AGP 8.7.3 before compilation. Windows/Ubuntu probes found no Android SDK/adb/device. CI YAML parsed successfully; no GitHub run or APK artifact has been verified.

Browser tools were installed only in ignored workspace directories. Exact local PowerShell environment for the successful runs:

```powershell
$env:PYTHONPATH=(Resolve-Path .tools/python).Path
$env:TEMP=(Resolve-Path .tools/tmp).Path
$env:TMP=$env:TEMP
python tests/browser_test.py
python tests/extended_browser_test.py
python tests/persistence_browser_test.py
python -m py_compile tests/browser_support.py tests/browser_test.py tests/extended_browser_test.py tests/persistence_browser_test.py
```

The default C: temporary directory caused canceled browser downloads while disk space was constrained; using workspace temporary storage resolved the test environment issue. This was not an app export defect. Today/Wardrobe screenshots in ignored `tests/artifacts/` were visually compared with the approved light references; the theme and uncluttered layout are preserved.

### Remaining release gates

P0 remains incomplete until an APK builds and installs, and native offline/picker/back/lifecycle/persistence/update/security checks pass. Use [ANDROID_SMOKE_TEST.md](ANDROID_SMOKE_TEST.md) on a device/emulator after building. The owner supplied a public upstream; valid GitHub write access is needed for cloud execution. The prepared workflow requires no AI API keys. Retain the current APK and back up data before any signing-mismatch uninstall. Live free-tier text/vision behavior remains untested and optional; no paid fallback was added.

In-memory recovery survives the failed operation, not closing the app: retry or export before closing. Test photos are synthetic; Android gallery behavior, real owner photos at scale, and actual low-storage devices still need device verification. Hosted debug signing may change between runs; production signing/distribution remains a separate owner decision.

### GitHub Actions handoff

1. The owner selected public upstream `https://github.com/behniafb/ai-wardrobe`. Only publish reviewed source, including `.github`, both `gradlew` scripts and `gradle/wrapper`; exclude `.tools`, `.verification`, `.gradle*`, `tests/artifacts`, build outputs, keys, personal photos, private design links and exports. The `.gitignore` records the generated/local exclusions. GitFlow and release/tag rules are documented in `CONTRIBUTING.md`.
2. The workflow at `.github/workflows/android.yml` can run from **Actions → Build Android APK → Run workflow**, or on a push to `main`. No AI credentials or signing secrets are needed for this debug build. Use the account's free Actions allowance without enabling paid usage.
3. Only after a green build, download **ai-wardrobe-debug-apk**, unzip it and install `app-debug.apk`. Download **ai-wardrobe-verification-reports** for screenshots/lint evidence. Follow the native smoke checklist before relying on the app daily. A repository upload/cloud run has not been performed by this iteration.

## 1 December 2026 — public repository and GitFlow bootstrap

- Confirmed public upstream exists and is empty. Source publication is authorized by the owner's repository/GitFlow instruction.
- Audited the source upload list: no credentials or owner photos found. Removed eight private Figma URLs from public documentation; original handoff files remain in ignored local verification storage. Added ignores for environment files, private keys, owner exports/photos and Android bundles.
- Created initial commit `529a0dd` (`chore: import validated AI Wardrobe P0 baseline`) and local `main`, `develop`, `feature/android-ci` branches. The initial commit records the current working source, including prior verified P0 fixes; it does not pretend to reconstruct older commits. Commit identity uses the owner's verified public GitHub ID and no-reply address, not the configured work email. Text line endings are normalized; the wrapper is executable on Linux.
- CI now covers GitFlow branches and PRs, uses verified full action SHAs/read-only token permissions, disables persistent checkout credentials, validates the wrapper/generated bundle, cancels superseded branch runs and retains artifacts for 14 days. Dependabot targets `develop` for reviewed weekly action updates. No paid service or release/license decision was introduced.
- Direct GitHub HTTPS works. The configured local proxy timed out; only repository-local Git routing was adjusted, with TLS verification intact. The cached GitHub credential returned HTTP 401. Git Credential Manager browser reauthentication was initiated; publishing/CI require completion of that sign-in. No token is stored in this repository or printed.
- Before publication: `git diff --cached --check` passes after line-ending normalization; the public file list excludes caches, builds and personal data. Workflow/dependabot YAML and semantic checks passed. No cloud APK or device test is claimed by this local bootstrap.

### Authentication correction

The owner rejected account-wide authorization and requires repository-only least privilege. The pending Git Credential Manager browser login was canceled without publishing anything. Future authentication for this task must select only `behniafb/ai-wardrobe`, with Contents write, Workflows write and Actions read, and a short expiry. No account/organization administration or access to other repositories is requested. Push events start the build; Actions write is unnecessary. The earlier broad sign-in method is superseded and must not be retried.

### Repository publication

The owner configured a fine-grained repository-selected credential locally. It is encrypted for the Windows user outside tracked files; the task client only accesses `behniafb/ai-wardrobe` and bypasses unrelated global credential helpers. The reviewed source was successfully pushed with an atomic update of `main`, `develop` and `feature/android-ci`. No token, local helper, owner photo/export or private Figma URL was published. The workflow is registered as active on GitHub; its first build result is still pending. Repository publication is now verified independently of the remaining APK/device gate.

### First cloud build and SDK setup correction

The owner manually started [run 46617985387](https://github.com/behniafb/ai-wardrobe/actions/runs/46617985387) on `feature/android-ci`, commit `03fe236`. It failed in Android SDK setup before domain/browser tests or project compilation. The pinned setup action's default requested obsolete package `tools`; Google's SDK repository returned `Failed to find package 'tools'`. The workflow will request only this project's explicit SDK packages. This is a reproduced CI provisioning issue; no Android application compilation result or APK is represented by that run. Action runtime deprecation warnings were separate from the failure and do not justify unrelated application/toolchain changes.

[Run 46618901233](https://github.com/behniafb/ai-wardrobe/actions/runs/46618901233), triggered automatically by the SDK-fix push (`5623d9e`), passed SDK provisioning, wrapper validation, generated-bundle verification and all 22 domain tests. The browser smoke suite failed after reloading an import: the test asserted the updated in-memory record and reloaded before the asynchronous transaction had completed. The app already waits for transaction completion before showing import success; the test must wait for that completion before testing restart persistence. Android compilation/signature checks were correctly skipped by the failed browser gate. This is being fixed without weakening the persisted-data assertions or bypassing the test gate.

[Run 46657009285](https://github.com/behniafb/ai-wardrobe/actions/runs/46657009285) (`0285569`) passed all 22 domain tests and all three browser suites, and assembled the Android debug application. Lint then correctly blocked publication: `windowLightNavigationBar` requires API 27 while minSdk remains 26. The theme now shares its common light styling through `BaseAppTheme`, applies dark navigation icons with an ivory navigation bar in `values-v27`, and uses an olive navigation bar with light icons on Android 8.0. No lint suppression, minimum-SDK increase or app-theme redesign is involved. Signature verification and artifact publication still require a fully green run.

[Run 46657660209](https://github.com/behniafb/ai-wardrobe/actions/runs/46657660209) (`534d3be`) completed successfully: 22 domain tests, all three browser suites, Android assembly/lint, and APK signature/package/digest checks passed. Its remaining lint privacy warning prompted explicit Android 12+ backup exclusions: all nine supported app-data domains are excluded for both cloud backup and device transfer, including WebView/IndexedDB root storage and encrypted-key preferences. Legacy backup flags remain disabled, manual JSON/YAML export remains available, and no new permission or data transfer is introduced. OEM transfer behavior has not been device-tested; this closes a documented prevention gap rather than demonstrating a previously observed leak.

### Verified APK delivery

The final privacy-hardened [run 46658313392](https://github.com/behniafb/ai-wardrobe/actions/runs/46658313392) passed on commit `293b5d1c79c2eacaa0d3763b9df6e01e07583ffd`. Wrapper validation, generated-bundle consistency, 22 domain tests, all three browser suites, Android assembly/lint and APK signature/package checks all passed. Both artifacts were downloaded; their archive digests matched GitHub metadata. The APK SHA-256 matched the CI report, and its bundled web application matched that commit byte for byte. The resulting package is `com.aiwardrobe.app`, version `0.1.0` / code `1`, Android 8.0+ (minSdk 26), debug signed with APK Signature Scheme v2.

APK SHA-256: `946aca8ce9061e2e253756809e37aa890ada3e08a1b171ee110c30dc397ecf7d`.

The local APK and detailed verification JSON are ignored under `.verification/ci/run-46658313392/`; no build artifact or credential is committed. GitHub artifacts expire on 15 December 2026. Four non-fatal lint warnings remain: the historical target SDK, two portrait-orientation notices and JavaScript enabled for the restricted local WebView. No warnings were hidden or baselined. Device installation, actual Android persistence/pickers/Keystore/OEM transfer behavior and live optional AI calls remain unverified; follow `ANDROID_SMOKE_TEST.md` before daily use.

Code remains on `feature/android-ci`, ready for review into `develop`. Creating a pull request automatically would require an additional repository permission; instead use the repository's compare page with base `develop` and compare `feature/android-ci`. No release tag, release publication or production signing was performed. The final documentation-only commit records verified results without changing the tested application.

## 3 December 2026 — garment photo processing (v0.2.0 development)

The owner reports the earlier APK installed with real records/photos and live
Groq extraction succeeding for two of five photos before a quota error. No owner
database, photo or API key was accessed during this development iteration.

Implemented on `feature/photo-analysis`, based on the verified P0 feature branch:

- Optional local background removal with bundled U2NETp and ONNX Runtime Web
  1.31.1. Real model inference runs in a worker; no removal service/key/upload.
  Retain originals and provide restoration; include comparison and fullscreen zoom.
- Improved garment-only vision prompt and array/string secondary-color parsing.
  Unknown values are suppressed; malformed extraction does not burn automatic
  retries. Current provider/model allowlists and free-only policy are unchanged.
- Persisted serial queue with 12-second online spacing, maximum three attempts,
  exponential waits respecting HTTP `Retry-After`, and long-window/auth pauses.
  Reopen requires explicit resume; completed metadata survives cleanup failure.
  Short-term rate limits may recover by waiting; daily quotas cannot be bypassed.
- Whole-inventory primary-photo reanalysis with 80% wording overlap default and
  70/90% options. Important garment fields are always reviewed. Per-field/image
  acceptance, stale-edit checks, protection for concurrent draft edits/confirmation,
  and safe draft-to-inventory transfer prevent unsolicited overwrites/duplicates.
- Bind queued photo consent to provider; changed/missing consent cancels unsent
  work and requires new consent. Real outfit-gallery photos remain excluded.
  Compact finished image copies and allow clearing completed history.
- Optional v1-compatible original-photo/queue fields, safe import/export original
  preservation, and direct Full recovery backup (including pending drafts).
  Database/origin/IDs are unchanged; no destructive migration or reset.
- Pin model/runtime hashes and bundle verified MIT/Apache licenses and Microsoft
  notices. NPM tar integrity and official rembg model MD5 were checked. Exact MIT
  and notices came from Microsoft's same-version NuGet package using ZIP range
  extraction with source CRC/hash checks. Notices normalized to LF for Git.

Local checks actually executed and passed:

```text
python build_web.py
node --test tests/core.test.cjs tests/analysis.test.cjs     29/29
python tests/vendor_integrity_test.py                     7 pinned files
python tests/browser_test.py                              PASS
python tests/extended_browser_test.py                     PASS
python tests/persistence_browser_test.py                  PASS
python tests/photo_browser_test.py                        PASS (real WASM/model)
python tests/photo_queue_browser_test.py                  PASS
```

Browser profiles use only synthetic/demo data, block external requests, and test
actual-origin restart/storage recovery. New cases cover worker responsiveness,
transport HTTP429 cooldown, secondary colors, selective apply/original retention,
durable quota recovery, draft concurrency/transfer and provider-specific consent.
No live provider call, owner-data upgrade or native WebView inference is claimed.

The expanded [Android CI run 47080495203](https://github.com/behniafb/ai-wardrobe/actions/runs/47080495203)
completed successfully on source `6e82090bda645f5da21ac8261a7491a3d394c0f9`:
29 domain tests, vendor integrity, all five browser suites, Android assembly/lint,
and APK signature/package verification. The local machine has JDK 11 and no adb;
CI supplied JDK 17/SDK 35. Both artifacts were downloaded into ignored local
verification storage. Archive digests match GitHub metadata; the APK digest
matches its CI report; bundled HTML and all seven vendor assets match the tested
commit byte for byte. The APK is 9,048,905 bytes (~9.05 MB), package
`com.aiwardrobe.app`, v0.2.0/code 2, APK Signature Scheme v2.

APK SHA256: `5a6b9e2f0d67d1f315c2a014ed99163853d97b17d0432e5fa6b0b22766f89cba`.

New debug certificate SHA256:
`6d054ced7de6ca2daffc2286772ae952320e8fc8cac9b5f942796bfb70323bc7`.
It differs from the earlier documented APK's certificate, confirming this
artifact cannot update that APK in place. It is an isolated-test build, not a
phone upgrade recommendation. Four existing non-fatal lint warnings remain:
OldTargetApi, LockedOrientationActivity, DiscouragedApi (portrait orientation)
and SetJavaScriptEnabled for the restricted local WebView. No warnings suppressed.
No release tag/merge or device installation is performed.

**Signing/data blocker:** the previous hosted runner's private debug key was not
retained. A new debug signature cannot update that installation. Do not uninstall
the owner's app. No package identity change is made without approval; the owner
was asked about a separate preview alongside the original, or an available original
private signer. This decision remains pending. See [upgrade safety](UPGRADE_SAFETY.md)
for backup/validation and retained future signing requirements. Device installation,
in-place update and real native inference remain open gates.

## 4 December 2026 — v0.3.0 Preview, performance, Old, AI and weather

Owner feedback: 0.2.0 backup/import and restart preserved real records/photos
after they personally reinstalled for the signature mismatch. No drafts remained.
Groq was reconfigured. They requested initial eight-item lazy photo lists,
selected-only reanalysis, Old (کهنه), outfit AI fixes and current/next-week weather.
They approved city search without GPS and a separately identified application for
the retained-signing transition. Their 0.2.0 phone installation/data was not
accessed or changed by development tools.

Implementation on `feature/wardrobe-speed-weather`:

- Local 320px WebP thumbnails, at most two concurrent decodes, bounded disposable
  thumbnail/Blob URL caches, no original image payloads in list HTML. Wardrobe,
  processing, checklist, drafts, saved outfits, care lists and manual selection
  start at eight rows and append eight on scroll or Load more. Original images
  remain in the v1 authoritative state; full viewers use originals/current full photos.
- Real processing route avoids rendering Today first. Job progress patches affected
  rows/header, retains review DOM/choices/focus, and avoids rebuilding Wardrobe.
  Draft completion patches its card/summary; export projects private/heavy runtime
  fields out before cloning. No authoritative-image storage migration is introduced.
- Initially unchecked reanalysis checklist, search/category, Select all matching,
  Clear selection, stable-ID selection across lazy batches, exact selected count,
  selected-only queue and per-job similarity thresholds. Original/metadata review,
  stale-edit protection, quota recovery and provider consent are retained.
- Separate automatic eligibility (Ready/Worn) from actual wearability (Ready/Worn/
  Old). Manual wear retains Old unless changed; AI/local/Today automatic suggestions
  exclude Old. Stable references/export/import/restart are regression tested.
- Shared date/profile/weather styling context; richer bounded metadata and balanced
  candidates preserve required IDs/core slots. Limit 64 candidates/12 KB UTF8 metadata;
  strict Groq JSON output, low reasoning, 3072 completion budget, explicit
  truncation/refusal/invalid-output errors and persistent honest local fallback.
  Planner passes its actual date; blank temperature overrides use that day's weather.
- Explicit city selection and Open-Meteo current/14-day forecasts, C/F conversion,
  cache/staleness/offline/manual fallback, fixed native HTTPS methods and separate
  weather executor. Imported city metadata does not grant network consent. Weather
  exports contain location only; AI styling contains weather summary without location
  coordinates, profile names/free-form notes, garment images or credentials. Public Berlin sample endpoint
  returned HTTP200/14days with the exact request variables; no owner location was used.
- Separate Preview package `com.aiwardrobe.app.preview`, code3, label AI Wardrobe
  Preview. CI builds unsigned candidates; provenance verification precedes local
  signing with a retained RSA key and encrypted Windows-user password in ignored
  `.signing/`. Public certificate pin committed; no signing secret uploaded.

Local verification on the integrated source passed:

```text
python build_web.py
node --test tests/core.test.cjs tests/analysis.test.cjs tests/styling.test.cjs tests/weather.test.cjs
  46/46 PASS
python tests/vendor_integrity_test.py             7 pinned files PASS
python tests/browser_test.py                      PASS
python tests/extended_browser_test.py             PASS
python tests/persistence_browser_test.py          PASS
python tests/photo_browser_test.py                PASS (real worker/WASM/model)
python tests/photo_queue_browser_test.py          PASS
python tests/weather_browser_test.py              PASS
python tests/performance_browser_test.py          PASS
python tests/stylist_browser_test.py              PASS
```

The synthetic 200-record/789KiB-photo desktop probe rendered the initial eight
Wardrobe cards in 37ms with 6009 bytes of HTML. This measures rendering overhead,
not native Android frame rate or real-owner database loading. Tests preserve old
card nodes and review choices, exercise selected-only processing/restart, explicit
weather consent/cache, strict actual request bodies, Old manual wear and persistent
AI fallback for 401/429/truncation/refusal/malformed/invalid IDs. All online AI
responses are synthetic. Initial test failures were fixture issues (stale bundle,
ambiguous duplicate buttons and invalid demo references after replacing the synthetic
inventory); they were corrected without weakening behavior assertions. Node's
sandbox `spawn EPERM` needed normal test process permission, not a code workaround.

Retained signing key initialization/reuse and the pinned certificate were verified
locally without exposing private data. Android build/signature evidence follows;
native device performance, install/update, weather bridge and live Groq quality
remain separate owner/device checks.

### Verified Preview build and local signing

[Actions run 47262356004](https://github.com/behniafb/ai-wardrobe/actions/runs/47262356004)
passed on source `2f09022b1ff5dbc8d21df6439a3d150a09484afc`: generated bundle,
46 domain tests, vendor pins, all eight browser suites, `assemblePreview`,
`lintPreview`, package/label/minSdk/version and unsigned APK alignment/checksums.
The APK requests INTERNET only. Its launch activity resolves to
`com.aiwardrobe.app.MainActivity` under `com.aiwardrobe.app.preview`, label
AI Wardrobe Preview, v0.3.0/code3.

Both archives were downloaded with repository-only access. Digests match GitHub
metadata; the unsigned APK, SDK tool, HTML and all seven vendor files match the
tested source/reports. Local JDK11 used the verified SDK signing tool successfully.
Signing reused the retained key, verified APK Signature Scheme v2 and the pinned
certificate, and confirmed every packaged file was identical to the CI candidate.

Signed delivery (ignored local file):
`.verification/deliveries/AI-Wardrobe-Preview-v0.3.0.apk`, **8,320,867 bytes**.

Signed APK SHA256:
`4ad2a62ef48f4231fbfe096a998b207879e3a92cb1c321875d8bd566e62c71c3`.

Certificate SHA256:
`ec4b73f341e3298202d1e04f602db6999c70084d48232599370a19ede0ea9961`.

Retained signing files remain private in ignored `.signing/`; an encrypted local
initialization backup is also retained. Back up the keystore and keep its password
separately as described in UPGRADE_SAFETY.md. No key/password, owner image, backup
or API credential was sent to CI or published. Four existing non-fatal lint warnings
remain: OldTargetApi, LockedOrientationActivity, DiscouragedApi (portrait) and
SetJavaScriptEnabled for the local WebView. No warnings suppressed/minSdk changed.

Synthetic mobile screenshots of Wardrobe, selection, Old detail and Today were
visually inspected against the approved light layout. The 200-record fixture uses
eight distinct synthetic photos reused across records; measurements describe list
rendering overhead, not Android decoding/frame rate or real-owner database loading.

Draft PR creation with the existing repository-only token returned HTTP403
(Pull requests write is outside its configured permissions). Browser fallback
could not initialize its automation kernel. No broader OAuth or permission request
was made. Source is pushed, ready for
[review into develop](https://github.com/behniafb/ai-wardrobe/compare/develop...feature/wardrobe-speed-weather);
the draft body is saved in ignored local verification storage. No merge or release
tag/publication was performed. Phone installation/update, frame rate, native
weather/picker/Keystore behavior and live Groq quality remain owner/device gates.

## 10 December 2026 — next-release UI review and baseline recheck

Created an isolated [18-screen interactive design review](../design/next-release/README.md)
and the [implementation contract](../product/NEXT_RELEASE_REVIEW.md). The design
covers weather-aware Today, Size/Fit, preset/custom metadata tags, optional outfit
names, garment zoom/replacement variations, dated unmatched style photos and the
single-garment try-on pilot. These are review simulations, not shipped features.
Only illustrative garment crops are included; no owner photos, keys or exports.

The original UI-before-code review gate remains pending owner feedback. Figma
tool access reached its Starter call limit after creating an isolated empty
review section and light tokens/styles. No new native Figma screens are complete;
existing screens were not changed. The browser automation connection was also
unavailable. The local editable prototype is the review fallback, without a paid
plan or changed application architecture.

Executed baseline checks: 46 domain tests, all seven vendor integrity pins and all
eight browser suites passed. Standard Node test child spawning was blocked by the
sandbox; loading the same node:test suites directly in one process passed. The
browser suites used the existing local Playwright package with subprocess access,
synthetic fixtures and blocked external calls. The synthetic 200-photo fixture
reported 34 ms rendering and 6,009 bytes initial HTML, with initial-eight/lazy
loading and preserved originals. This is not a native-phone performance result.

In-memory web-bundle regeneration matched tracked HTML. Cached CI candidate
archives/source/vendor digests were rechecked; the existing signed v0.3.0 delivery
again passed official apksigner v2/v3 and the committed certificate pin. No private
signing credentials were accessed. A new offline local Gradle attempt failed
resolving uncached AGP 8.7.3, and no Android SDK was found/configured. No new APK,
device installation/update or live provider inference is claimed.

Prototype verification passed all 18 desktop/mobile routes, no horizontal overflow,
custom Persian tag/Size/Fit persistence, blank outfit names, dated unmatched photo
matching, fresh variation IDs with unchanged original photos, consent/quota/cancel
states and an application-storage sentinel. Independent checks also passed the
downloadable single-file HTML offline with browser storage disabled. No external
requests or uncaught JavaScript errors occurred. Photos/pickers/weather and AI
results remain explicitly illustrative; no inference or personal upload occurred.

Confirmed an existing application bug for the next implementation: at apparent
3°C the local recommender can choose Summer shorts, the AI candidates include
them, and AI-result validation accepts them. Current cold handling only adds an
outer layer. Shared thermal/fit checks and actual Today date are specified in the
review contract; the application fix is still pending the UI review gate.

Work is isolated on `feature/next-release-ui-review`, stacked on the verified
`c7a3d03` baseline pending earlier integration. Application sources, package,
signer, schema and the owner's untracked `.vscode/` work are unchanged. No public
push, merge, release tag or distribution was performed in this review stage.
