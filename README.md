# AI Wardrobe — v0.4.1 Preview development

Android-first, local-first personal wardrobe and outfit planner. This is a working first implementation of the approved UX, not a production release. The interface follows the approved warm ivory / sage olive design with simple cards, garment photos, five bottom-navigation tabs, and no redundant Quick Actions dashboard.

Preview 0.4.1 repairs photo-inclusive exports on Android. Backups are staged in
small chunks before the save picker opens, so a photo-heavy wardrobe no longer
has to cross the Android bridge as one large string. The application stores
wardrobe data under the same package and IndexedDB name; this patch only changes
the export path. The signed 0.4.1 APK uses the retained Preview certificate and
versionCode 5 so Android can update 0.4.0 in place. See
[upgrade safety](docs/verification/UPGRADE_SAFETY.md).

Preview 0.4.0 brought AI outfit suggestions to Today, added weather and fit checks
throughout recommendations, and uses the free FASHN pilot to preview a top or
bottom on a personal photo. It also adds optional AI outfit names, Size and
Warmth fields, preset/custom tags, fullscreen garment zoom, outfit variations,
and a dated style-photo journal. See the [implementation contract](docs/product/NEXT_RELEASE_REVIEW.md)
and [development progress](docs/verification/PROGRESS.md). The
[18-screen interactive review](docs/design/next-release/index.html) is an isolated
design prototype with simulated inputs.

Current iteration (4 December 2026): eight-item initial image lists with lazy
scroll loading and local thumbnail caching; selected-only reanalysis; **Old (کهنه)**
for manually wearable clothes excluded from automatic suggestions; corrected AI
context/structured output and visible local fallback; city-selected current weather
and a 14-day forecast. No GPS permission is requested. The owner confirmed 0.2.0
backup/import restored their data after a signing mismatch and re-entered Groq
credentials. That feedback verifies owner recovery, not an in-place update.

**Installation uses the separately identified AI Wardrobe Preview app**, keeping
0.2.0 installed. Preview 0.4.1 uses `com.aiwardrobe.app.preview`, versionCode 5,
and the retained signer from Preview 0.3.0. Keep the existing metadata backup
and update Preview in place; make a full recovery backup after the patch is
installed. Install the locally verified and signed delivery APK. See
[upgrade safety](docs/verification/UPGRADE_SAFETY.md) and the
[current progress/evidence](docs/verification/PROGRESS.md).

[Verified 0.4.0 build 48648774055](https://github.com/behniafb/ai-wardrobe/actions/runs/48648774055)
passed domain, browser and native checks on source `b504ca0`. The 8.36 MB
signed installer is `.verification/deliveries/AI-Wardrobe-Preview-v0.4.0.apk`
in the local workspace. It uses the same verified certificate as Preview 0.3.0.
The [verification record](docs/verification/PROGRESS.md) lists its SHA256 and
the remaining phone checks.

The earlier [0.3.0 build 47262356004](https://github.com/behniafb/ai-wardrobe/actions/runs/47262356004)
passed all checks on source `2f09022`. Its downloaded candidate/source/vendor
digests match; the locally signed **8.32 MB** delivery has the pinned certificate
and identical packaged contents. APK SHA256:
`4ad2a62ef48f4231fbfe096a998b207879e3a92cb1c321875d8bd566e62c71c3`.
The signed installer is saved locally as
`.verification/deliveries/AI-Wardrobe-Preview-v0.3.0.apk`.
Phone install/update and live Groq outfit quality still require owner checks.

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
3. Sync Gradle, select the `preview` build variant, then build the APK.
4. Unsigned output: `app/build/outputs/apk/preview/app-preview-unsigned.apk`. Verify and sign locally before delivery.

With JDK 17 and the Android SDK configured, use:

```sh
# Windows PowerShell
.\gradlew.bat --no-daemon :app:assemblePreview :app:lintPreview
# macOS/Linux
bash ./gradlew --no-daemon :app:assemblePreview :app:lintPreview
```

The wrapper JAR and Gradle distribution are checksum pinned. Local development still needs a compatible JDK and Android SDK. Android picker, Keystore, WebView persistence and installation require device verification; see [the native smoke checklist](docs/verification/ANDROID_SMOKE_TEST.md).

### GitHub Actions (without setting up Android Studio)

The workflow uses JDK 17, SDK 35, Build Tools 35.0.0 and the pinned wrapper;
regenerates HTML; runs domain tests, pinned vendor checks and all ten browser
suites; builds/lints Preview; then checks its package, alignment and checksums.
`ai-wardrobe-preview-unsigned` is not an installable delivery.
`ai-wardrobe-preview-verification-reports` includes the checksums, lint/screenshots
and official SDK signing tool. After downloading both archives and their GitHub
digest metadata into ignored `.verification/ci/run-<id>/`, use:

```sh
python scripts/verify_preview.py <successful-run-id> <full-source-commit>
python scripts/sign_preview.py sign <verified-unsigned-apk> <verified-apksigner.jar> <delivery.apk>
```

The signer verifies its committed public certificate pin and identical packaged
contents, then writes a signed-delivery verification JSON. Private signing files
stay in ignored `.signing/`, protected by an encrypted keystore and a Windows-user
encrypted password. Back up the keystore and keep its password separately in your
password manager. `python scripts/sign_preview.py copy-password` copies it locally
without printing it. No cloud signing secret or broader GitHub access is needed.

GitFlow uses main/develop and short-lived feature branches. The 0.4.0 source is
stacked on the 0.3.0 and UI review work on `feature/ai-and-outfit-workflows`.
Actions are pinned, use read-only checkout credentials and retain synthetic
artifacts for 14 days. Preview deliveries use the retained local signer.

## Main product flows

- **Today:** see a weather-appropriate suggestion with an AI or local source label. With free AI enabled, Today requests a new set of ideas each day and lets you refresh. Review the outfit, try another, wear it, attach a photo or give feedback.
- **Wardrobe:** search, filter, sort and edit garment photos and details. Size, fit and warmth are optional. Style, occasion and season offer preset and custom chips. Fit is tracked separately from laundry. Too small and Too large garments remain available for deliberate manual selection with a warning.
- **Faster photo lists:** start with eight items and append eight on scrolling or Load more. Small local WebP thumbnails replace full image payloads in list HTML; originals remain unchanged. Wardrobe, selection, drafts, saved outfits, outfit-photo gallery and processing lists use incremental rendering. Queue progress updates affected rows and preserves unchecked review choices. Thumbnail storage is a disposable cache, never a backup or source of truth.
- **Batch photos:** local drafts, individual AI or manual review, bulk accept and save valid records, failed/unreviewed drafts retained. AI failure never deletes photos.
- **Photo processing:** choose online details extraction and/or local background removal. Processing is sequential, saved and paced; transient errors receive up to two automatic retries, respecting `Retry-After`. Long cooldowns/auth errors pause for explicit recovery. Work continues while the app stays open, pauses after reopening, and offers resume/retry/cancel/clear-finished. Completed AI results are retained if local cleanup needs retry. Switching provider requires fresh photo consent. No Android background service or paid fallback is used.
- **Reanalyze selected clothes:** opens an initially unchecked clothing list with search/category, Select all matching and Clear selection. Selection persists across filters/lazy batches. Only chosen garments enter the queue; each uses its primary original photo. Existing inventory stays unchanged until review. Compare current/proposed details and photo, deselect unwanted changes, then apply. Similar wording is skipped at 80% by default (70/90% options); important garment-field differences are always shown. This is word overlap, not AI confidence. Unknown values never erase details. Originals and other images remain; restore the original in Edit. Concurrent edits are protected. Tap garment photos in details/edit/batch/review for fullscreen zoom.
- **Outfits:** tap any garment for fullscreen zoom, details or replacement. Preview a replacement before saving the combination as a new variation. Names can stay blank or use a local or AI suggestion. Outfit records reference clothing IDs.
- **Planner:** view the week or month and reuse an existing plan on another date. Saving a variation in a plan changes only that plan. Future plans can include unavailable clothes with a warning.
- **Style photos:** save one or more real photos for a date and match them later from the journal. You can move or remove an attachment, and deleting an outfit leaves its photos in Needs matching. Matching does not record a wear.
- **Profile:** optional preferences, manual location/temperature, feedback/wear history, AI configuration, local data and backup controls.
- **Data:** JSON and a block-style YAML 1.2 subset with import preview and stable-ID merge. Version 2 preserves existing photos and plans and accepts version 1 backups. Upgrading in place retains a pre-upgrade checkpoint available in Data management. Metadata-only imports keep existing images. Use JSON for interoperability.
- **Deletion:** removing a garment keeps saved outfits, their real photos, plans and historical wear records. Incomplete outfits must be rebuilt before wearing. Reset first exports a recovery backup, then requires confirmation after checking the saved file.

### Approved availability rule

Ready is preferred. Worn remains available at lower AI recommendation priority. Dirty, Washing, Drying and Needs Repair are excluded from recommendations and cannot be worn until their status is changed. Future planner entries are permitted, with an availability warning. The local engine checks item IDs and status before wear; structured AI outputs are validated against the actual wardrobe before showing them. Conversational AI output is advisory and does not mutate data.

Automatic suggestions exclude shorts below 15 °C using the applicable forecast
or temperature override. Items marked Too small or Too large are also filtered.
Manual selection shows the suitability warning.

**Old (کهنه)** can be chosen in the manual builder and worn, but local/AI automatic
recommendations exclude it. Recording wear leaves it Old unless the user changes
the status explicitly. Older 0.2.0 import validators do not support the new Old
enum; keep the pre-Preview backup and original app intact.

## Free AI configuration

**No AI API key is needed for local recommendations, data management, laundry, photo attachment or outfit planning.** To activate online AI, go to Profile > AI settings. Enter your own key *in the app*, not in a public repo, a chat message or a source file. Do not enable a paid provider plan if your goal is zero costs.

| Provider | Use | Model | Free constraint |
|---|---|---|---|
| Groq (primary) | Styling and structured outfit recommendations | `openai/gpt-oss-20b` | User confirms Groq Free plan before making requests; actual model access and quotas depend on account |
| Groq (primary vision) | Clothing image metadata | `qwen/qwen3.8-27b` | Vision-capable preview model, subject to availability and free-plan limits |
| OpenRouter (optional alternative) | Text and clothing image understanding | `openrouter/free` | Explicitly free-only router; no paid-model fallback; data collection denied; requests may fail if no compatible free route |
| FASHN public demo | Single top or bottom try-on | FASHN VTON 1.5 | Anonymous free capacity. Each preview requires explicit consent to send the two selected photos. |

- Groq keys: https://console.groq.com/keys ; plan limits: https://console.groq.com/docs/rate-limits ; models: https://console.groq.com/docs/models ; vision: https://console.groq.com/docs/vision ; data controls: https://console.groq.com/docs/your-data . Groq's normal model pricing is nonzero on paid plans; do not assume use is free if billing is enabled. Account-level limits and provider models change over time.
- OpenRouter keys: https://openrouter.ai/keys ; free router: https://openrouter.ai/openrouter/free ; limits: https://openrouter.ai/collections/free-models . Free variants have account rate limits; provider data policy filters can reduce availability. No automatic chargeable fallback.
- Gemini was evaluated but not chosen by default because free-tier data-use rules and regional availability vary; see https://ai.google.dev/gemini-api/docs/pricing .

The browser version holds keys in memory during the session. Android encrypts
keys with Android Keystore and excludes them from exports. Outfit suggestions use
garment metadata, style preferences and summarized weather. Clothing image
analysis asks before sending the selected garment photos. Live Groq and
OpenRouter quality and quotas depend on the owner's existing free account.

**Try on me** opens on Android from Today, Stylist and outfit details. Review
the chosen person and garment photos before sending. The result is approximate
and can be saved as a separate JPEG. The public demo's deletion time is
unspecified. Cancel stops local waiting, and upstream processing may continue.
Availability depends on free capacity. See the [FASHN demo](https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5)
and [Hugging Face privacy policy](https://huggingface.co/privacy).

Outfit generation now merges the requested date/form choices with saved style,
favorite/disliked colors and formality, plus date-specific weather. Metadata
includes secondary colors, material and pattern. A balanced candidate set retains
required garments and core slots, capped at 64 candidates / 12 KB metadata.
Groq GPT-OSS uses [strict structured output](https://console.groq.com/docs/structured-outputs)
and [low reasoning effort](https://console.groq.com/docs/reasoning), with an explicit
completion budget. IDs/status/slots are still checked locally. Truncation,
refusal, invalid output and HTTP errors leave a persistent explanation and mark
fallback results **Local suggestions**; they are never presented as AI success.
Re-enter optional AI keys in Preview after importing: keys/settings are not backups.

## Current weather and forecasts

Profile → Weather & location offers explicit city search/result selection and
current conditions plus 14 forecast days from [Open-Meteo](https://open-meteo.com/en/docs).
Its [free API terms](https://open-meteo.com/en/terms) permit personal non-commercial
use; attribution is shown in-app. City search and city-level coordinates are sent
to that provider. No GPS, photos, wardrobe or AI keys are sent. A narrow native
bridge constructs fixed HTTPS URLs; it does not permit arbitrary fetching.

The selected city and timestamped forecast stay local. Cached conditions remain
available offline and are labeled cached/stale. Foreground/open/generation checks
refresh forecasts older than an hour, with manual refresh available. The actual
Planner date is used for styling; missing forecast dates fall back to manual
temperature. Request-level temperature overrides take priority. Celsius/Fahrenheit
display is supported. Exports include only the selected city; imported cities
require **Enable weather for this city** before requests resume.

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
- `image-view.js`, `styling.js`, `weather.js` — disposable thumbnails/lazy collections, styling context and bounded candidates, city weather/cache
- `app/src/main/assets/style.css` — approved theme, accessible controls, responsive portrait layout
- `app/src/main/assets/demo.js` — optional sample garment images
- `build_web.py` — produces self-contained bundled `index.html` from the source files
- `MainActivity.java` — Android host, encrypted credentials, document picker and fixed-provider networking

After changes run:

```sh
python build_web.py
node --test tests/core.test.cjs tests/analysis.test.cjs tests/styling.test.cjs tests/weather.test.cjs
python tests/vendor_integrity_test.py
```

The domain suites contain 50 tests. Browser suites use an isolated localhost
origin and disposable profiles, block external requests and require Python
Playwright plus Chromium, Chrome or Edge.

```sh
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python tests/browser_test.py
python tests/extended_browser_test.py
python tests/persistence_browser_test.py
python tests/photo_browser_test.py
python tests/photo_queue_browser_test.py
python tests/weather_browser_test.py
python tests/performance_browser_test.py
python tests/stylist_browser_test.py
python tests/next_release_browser_test.py
python tests/backup_browser_test.py
```

The helper detects an installed browser or uses Playwright Chromium. Override with `WARDROBE_BROWSER_PATH` or `WARDROBE_BROWSER_CHANNEL`; `WARDROBE_TEST_OUTPUT` controls screenshots (default `tests/artifacts/`, ignored by Git). Tests cover actual-origin restarts, local photo lifecycle and storage failure recovery. Mocked AI checks validate requests and responses, not live inference. The current executed results and native blockers are recorded in the progress log.

## Scope and known limitations

This continues the existing hybrid implementation and approved five sections.
Full-outfit try-on, direct camera/voice capture, system notifications,
localization and public-store distribution remain future work.
Preview has retained signing for personal updates; it is not a production release.
Photo decoding, WebView scrolling, native weather/pickers/Keystore and a real
signed update still need device checks. Live Groq outfit quality/quotas require
owner testing; browser AI responses are synthetic. No real owner photos or keys
are used in development tests.
