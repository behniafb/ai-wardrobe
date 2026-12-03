# AI Wardrobe — v0.2.0 development

Android-first, local-first personal wardrobe and outfit planner. This is a working first implementation of the approved UX, not a production release. The interface follows the approved warm ivory / sage olive design with simple cards, garment photos, five bottom-navigation tabs, and no redundant Quick Actions dashboard.

Development update (1 December 2026): the [debug APK build](https://github.com/behniafb/ai-wardrobe/actions/runs/46658313392) passed all 22 domain tests, all three browser suites, Android assembly/lint and APK signature/package verification. The downloaded APK was checked against the build's checksums and source commit `293b5d1`. See [the progress log](docs/verification/PROGRESS.md) for evidence and remaining Android gates. Installation and native on-device operation are not yet verified.

Development update (3 December 2026): local background removal, queued AI photo
extraction/retry, inventory reanalysis with selective difference review, original
photo retention and fullscreen garment photos are implemented. All 29 domain
tests, vendor integrity checks and five browser suites passed locally, including
real offline model inference in a worker. The owner reports installation and
successful Groq analysis of two photos followed by quota exhaustion on v0.1.0;
this is owner feedback, not a developer native/live-provider verification.
[Android verification run 47080495203](https://github.com/behniafb/ai-wardrobe/actions/runs/47080495203)
passed all checks, assembly, lint and APK signature/package validation on source
`6e82090`. The downloaded 9,048,905-byte APK matches artifact digests, bundled
source and all seven pinned model/runtime/license files. Native device inference
and installation/update have not been tested.
**Existing installations: read [upgrade safety](docs/verification/UPGRADE_SAFETY.md)
before installing another APK. Do not uninstall the app with your real data.**

## Try it now (no account or AI key required)

Open `app/src/main/assets/index.html` in a recent Chrome, Edge, or Chromium browser. It is self-contained and does not need a web server for its interface. If your browser restricts storage on `file://` URLs, use a local server for a stable origin:

```sh
python -m http.server 8080 --directory app/src/main/assets
```

Open `http://localhost:8080/index.html`. Keep the same origin for future visits. In the first screen, choose **Explore with sample wardrobe** for a quick test, or **Get started** to start with your own clothes. Sample clothes are isolated illustrative garment crops from the approved mockup; they are not actual wardrobe records until you opt in to load them. Background removal needs this local server (or Android) and the bundled `vendor/` folder; opening only the HTML using `file://` does not provide the required model-loading origin.

## Android installation (build from source)

The native Android host is a Java Activity using a WebView with bundled HTML/CSS/JavaScript. There are no remote UI libraries, backend servers, sign-in or AndroidX dependencies. It provides Android document pickers, local file export, device-local encrypted API key storage and a restricted native HTTPS bridge. It supports Android 8.0+ (API 26). Local background removal requires a recent Android System WebView with WebAssembly SIMD and worker support; failures retain the original photo and manual editing remains available.

### Android Studio

1. Install Android Studio (or use an existing Android development machine). Install Android SDK Platform 35 and Build Tools 35.0.0.
2. Open this directory as a Gradle project. Use JDK 17 and the included Gradle 8.9 wrapper (Android Gradle Plugin 8.7.3).
3. Sync Gradle and build **Build > Build App Bundle(s) / APK(s) > Build APK(s)**, or run the app on a device with USB debugging enabled.
4. APK output: `app/build/outputs/apk/debug/app-debug.apk`.

With JDK 17 and the Android SDK configured, use:

```sh
# Windows PowerShell
.\gradlew.bat --no-daemon :app:assembleDebug :app:lintDebug
# macOS/Linux
bash ./gradlew --no-daemon :app:assembleDebug :app:lintDebug
```

The wrapper JAR and Gradle distribution are checksum pinned. Local development still needs a compatible JDK and Android SDK. Android picker, Keystore, WebView persistence and installation require device verification; see [the native smoke checklist](docs/verification/ANDROID_SMOKE_TEST.md).

### GitHub Actions (without setting up Android Studio)

The owner selected the public repository [behniafb/ai-wardrobe](https://github.com/behniafb/ai-wardrobe). Upload only reviewed public source, including `.github/workflows/android.yml`, `gradle/wrapper/` and both wrapper scripts. The workflow follows the branch rules in [CONTRIBUTING.md](CONTRIBUTING.md), including `main`, `develop`, feature/release/hotfix branches and pull requests. It uses JDK 17, SDK 35, Build Tools 35.0.0 and the pinned wrapper; regenerates HTML; runs domain tests, pinned vendor-file checks and all five browser suites; then builds and lints the debug APK. The `ai-wardrobe-debug-apk` artifact is for isolated testing. Existing installations must pass the signing/data checks in [upgrade safety](docs/verification/UPGRADE_SAFETY.md) before installation. Test screenshots and lint reports are uploaded separately.

Git versioning uses `main`, `develop` and feature branches; see [CONTRIBUTING.md](CONTRIBUTING.md). Photo work is on `feature/photo-analysis`, based on the verified P0 branch pending integration. Publishing and triggering Actions require valid GitHub write access. No AI API credentials or build secrets are required for diagnostic compilation. Use standard GitHub-hosted runners and keep paid services disabled. Public logs/artifacts contain synthetic test data only. Actions are pinned to verified commits, credentials are not retained by checkout, and artifacts expire after 14 days. Hosted debug keystores from earlier runs were not retained: a new debug APK is **not a supported in-place update** for the earlier installed artifact. Do not uninstall to bypass a signing mismatch. Future distributed updates require a retained signing identity.

## Main product flows

- **Today:** immediately view a recommendation, try another, see composition, wear it, record wear history/status, attach a real outfit photo, optionally give feedback. No redundant Quick Actions.
- **Wardrobe:** search, filter, sort, category chips, grid/list, add manually or select one/multiple clothing photos, editable metadata, status changes, related outfits, delete.
- **Batch photos:** local drafts, individual AI or manual review, bulk accept and save valid records, failed/unreviewed drafts retained. AI failure never deletes photos.
- **Photo processing:** choose online details extraction and/or local background removal. Processing is sequential, saved and paced; transient errors receive up to two automatic retries, respecting `Retry-After`. Long cooldowns/auth errors pause for explicit recovery. Work continues while the app stays open, pauses after reopening, and offers resume/retry/cancel/clear-finished. Completed AI results are retained if local cleanup needs retry. Switching provider requires fresh photo consent. No Android background service or paid fallback is used.
- **Reanalyze wardrobe:** analyzes each garment's primary original photo. Existing inventory stays unchanged until review. Compare current/proposed details and photo, deselect unwanted changes, then apply. Similar wording is skipped at 80% by default (70/90% options); meaningful color/category/pattern/material/brand changes are always shown. This is word overlap, not an AI confidence score. Empty/unknown values never erase details. Originals and other garment images are retained; restore the original in Edit. Photo/draft edits made during processing are protected. Tap garment photos in details/edit/batch/review to view fullscreen and zoom.
- **Outfits:** manual selection by top, bottom, shoes, outerwear, accessories; editable saved combinations; replacement, duplication and planner integration. Outfit records reference clothing IDs.
- **Planner:** week/month, select actual date, add/change/remove a plan, select saved outfit or generate/build a new one. Future plans may contain unavailable clothes and warn before wearing.
- **Photos:** select multiple real photos of yourself, attach to a saved outfit, browse gallery, move an attachment to another saved outfit, remove. Images stay on-device and are not sent to a styling model automatically. A wear action records and retains the outfit.
- **Profile:** optional preferences, manual location/temperature, feedback/wear history, AI configuration, local data and backup controls.
- **Data:** JSON and a documented block-style YAML 1.2 subset, validate before merging, stable IDs, review changes and resolve record conflicts, preserve missing local records and existing photos for metadata-only imports. The merged result is revalidated against live data after conflict choices. Dates must be real calendar dates; duplicate IDs/references, invalid history and unsafe images are rejected. The YAML parser handles the app's export format and ordinary supported scalar/list/mapping syntax, not the entire YAML language (anchors, tags and complex multiline syntax are intentionally unsupported). JSON is the recommended interoperability format.
- **Deletion:** removing a garment keeps saved outfits, their real photos, plans and historical wear records. Incomplete outfits must be rebuilt before wearing. Reset first exports a recovery backup, then requires confirmation after checking the saved file.

### Approved availability rule

Ready is preferred. Worn remains available at lower AI recommendation priority. Dirty, Washing, Drying and Needs Repair are excluded from recommendations and cannot be worn until their status is changed. Future planner entries are permitted, with an availability warning. The local engine checks item IDs and status before wear; structured AI outputs are validated against the actual wardrobe before showing them. Conversational AI output is advisory and does not mutate data.

## Free AI configuration

**No AI API key is needed for local recommendations, data management, laundry, photo attachment or outfit planning.** To activate online AI, go to Profile > AI settings. Enter your own key *in the app*, not in a public repo, a chat message or a source file. Do not enable a paid provider plan if your goal is zero costs.

| Provider | Use | Model | Free constraint |
|---|---|---|---|
| Groq (primary) | Styling and structured outfit recommendations | `openai/gpt-oss-20b` | User confirms Groq Free plan before making requests; actual model access and quotas depend on account |
| Groq (primary vision) | Clothing image metadata | `qwen/qwen3.8-27b` | Vision-capable preview model, subject to availability and free-plan limits |
| OpenRouter (optional alternative) | Text and clothing image understanding | `openrouter/free` | Explicitly free-only router; no paid-model fallback; data collection denied; requests may fail if no compatible free route |

- Groq keys: https://console.groq.com/keys ; plan limits: https://console.groq.com/docs/rate-limits ; models: https://console.groq.com/docs/models ; vision: https://console.groq.com/docs/vision ; data controls: https://console.groq.com/docs/your-data . Groq's normal model pricing is nonzero on paid plans; do not assume use is free if billing is enabled. Account-level limits and provider models change over time.
- OpenRouter keys: https://openrouter.ai/keys ; free router: https://openrouter.ai/openrouter/free ; limits: https://openrouter.ai/collections/free-models . Free variants have account rate limits; provider data policy filters can reduce availability. No automatic chargeable fallback.
- Gemini was evaluated but not chosen by default because free-tier data-use rules and regional availability vary; see https://ai.google.dev/gemini-api/docs/pricing .

The browser version holds keys in memory during the session only. The Android host uses AES-GCM with an Android Keystore-generated key and stores encrypted credentials in private app storage. API keys are never included in exports. Only garment metadata is used for text recommendations; clothing-image analysis requires an explicit confirmation before transmission. Personal outfit photos are kept local. Groq/OpenRouter calls have not been tested with live credentials here; free quotas, availability and actual model response quality must be verified with a user's account. If an AI request fails, use local generation or manual review instead.

## Storage and privacy

Wardrobe, plans, photos and history are persisted to IndexedDB (fallback to localStorage if possible). Android loads a stable, isolated local HTTPS asset origin; all ordinary remote WebView navigation is blocked, and the native bridge calls only fixed HTTPS AI endpoints/models. Only four exact bundled runtime/model asset paths are additionally allowed for local processing. On photo import, photos are downscaled to a maximum dimension of 1200 px and re-encoded as JPEG to reduce local storage and remove metadata. Accepted cutouts are transparent PNGs with originals retained. Use Profile → Data management → Full recovery backup before updating/transferring. Never uninstall to bypass a signer mismatch; see [upgrade safety](docs/verification/UPGRADE_SAFETY.md). No remote sync or account database.

U2NETp and ONNX Runtime Web are bundled for offline background removal. They add
roughly 20 MB of uncompressed assets; APK download size is smaller after compression.
No image-removal API/key/upload is required. Segmentation can miss edges or include
unwanted foreground objects: review the comparison and retain/restore the original.
See [third-party notices](THIRD_PARTY_NOTICES.md) and pinned asset provenance.

Automatic cloud backup and device transfer are explicitly excluded for app data on Android 12+, including WebView/IndexedDB, photos and encrypted preferences; legacy backup remains disabled on older versions. Explicit JSON/YAML export is the backup path. Transfer behavior on actual OEM devices remains a device-test gate.

Changes are confirmed only after the storage transaction completes. If saving fails, changes/photos remain in memory and an explicit recovery panel offers Retry and a JSON recovery backup. Further actions wait for recovery to prevent duplicate writes. Recovery files include pending photo drafts and can be imported through the usual preview; ordinary exports omit drafts and all exports omit AI settings/keys. A failed or damaged storage read blocks overwriting existing data. Fallback data is recovered when IndexedDB becomes available again. In-memory recovery cannot survive closing the app until a retry or backup succeeds.

## Development and verification

- `app/src/main/assets/core.js` — domain model, scoring, import validation and merge, YAML, wear logic
- `app/src/main/assets/app.js` — UI state, actual user journeys, AI requests, file/photograph handling
- `analysis.js`, `photo-workflow.js`, `photo-tools.js` — metadata normalization/diff, durable review queue, local worker segmentation
- `app/src/main/assets/style.css` — approved theme, accessible controls, responsive portrait layout
- `app/src/main/assets/demo.js` — optional sample garment images
- `build_web.py` — produces self-contained bundled `index.html` from the source files
- `MainActivity.java` — Android host, encrypted credentials, document picker and fixed-provider networking

After changes run:

```sh
python build_web.py
node --test tests/*.test.cjs
python tests/vendor_integrity_test.py
```

The domain suites contain 29 tests. Browser suites use an isolated localhost origin and disposable profiles, block external requests and require Python Playwright plus Chromium/Chrome/Edge:

```sh
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python tests/browser_test.py
python tests/extended_browser_test.py
python tests/persistence_browser_test.py
python tests/photo_browser_test.py
python tests/photo_queue_browser_test.py
```

The helper detects an installed browser or uses Playwright Chromium. Override with `WARDROBE_BROWSER_PATH` or `WARDROBE_BROWSER_CHANNEL`; `WARDROBE_TEST_OUTPUT` controls screenshots (default `tests/artifacts/`, ignored by Git). Tests cover actual-origin restarts, local photo lifecycle and storage failure recovery. Mocked AI checks validate requests and responses, not live inference. The current executed results and native blockers are recorded in the progress log.

## Scope and known limitations

This version implements the main offline workflows, all five top-level sections, and online AI text/vision integration. It is deliberately an Android hybrid implementation rather than a full Jetpack Compose rewrite to provide a portable working build and local-only operations without a backend. The original 80-frame wireframe is an interaction reference, not a claim that every optional feature has been implemented. Virtual try-on image generation is **not implemented**: neither selected LLM provides a verified reliable free try-on generation service. Current weather is manually entered rather than fetched automatically; direct camera capture, voice input/notes, notifications, profile photo management, full settings/theme/language localization, Android sharing of visualizations and production release signing remain future work. Browser preview uses standard file selection; Android document picker uses the gallery/files. No fake virtual try-on images are presented as actual results. Real personal photo attachment is fully implemented and interaction-tested. Test on a real Android device before daily use.
