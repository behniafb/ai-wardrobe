# Next release: UI review and implementation contract

Updated 10 December 2026. This document consolidates the owner's accepted plan
and latest requests. It describes **planned behavior, not shipped features**.
It supersedes conflicting historical requirements for the affected flows only.

## Review gate and delivery order

The owner requested editable UI sketches before application implementation.
Application source changes remain gated on review of the concrete screens and
flows. The intended design destination is the existing private file; keep its
URL out of this public repository. The native Figma tool reached its Starter
call limit during setup, so a local interactive review prototype is the review
fallback. It is not a completed native Figma design or an implemented application.
The owner may review/edit the prototype and accept the UI at the same gate.

1. Review the sketches for the flows below, including empty, loading, failure,
   quota and cancel states. Preserve the approved ivory/olive light theme, five
   bottom destinations and simple Today screen; do not add a Quick Actions panel.
2. Implement the accepted daily-use and data-integrity work incrementally in the
   existing Java WebView/shared JavaScript architecture.
3. Validate a free single-garment try-on pilot before enabling real generation.
4. Deliver a verified, locally signed Preview APK, then complete device/update
   checks. CI, browser mocks and device/provider evidence remain separate.

## Garment data, choices and fit

- Retain the complete supported garment record locally: stable ID, category,
  availability, brand, main/secondary colors, material, pattern, style, occasion,
  season, formality, purchase information, notes, wear history, photos and retained
  originals. Add optional free-text `size`; existing items default to blank.
  Offer optional Warmth choices Unknown, Light, Medium and Warm to improve
  suitability data. Do not infer warmth or fill unknown values from appearance
  alone. Use confirmed metadata, wear recency and feedback where supported;
  retaining these data does not imply a separately trained personal AI model.
- The app must preserve data even when a particular recommendation does not need
  every field. AI request limits must never truncate or overwrite stored records.
  Continue a bounded projection of eligible candidates (currently 64 records /
  12 KB metadata), retaining explicitly included garments and required slots.
  Do not transmit personal photos, image bytes, credentials or city coordinates
  as ordinary styling context.
- Use selectable presets plus an explicit custom-value entry for finite or
  commonly repeated choices. Style, Occasion and Season support multiple selected
  chips; deselecting, adding a custom chip and reopening the editor must work.
  Season presets are Spring, Summer, Autumn and Winter. Empty means unspecified,
  not an automatic selection of every season.
- Preserve existing free text and imported custom values as editable chips;
  never drop values because they are absent from presets. Normalize preset
  matching/deduplication without rewriting the owner's custom wording. Use the
  same controls in garment editing, relevant outfit forms and preferences.
  Names, notes, brand and numeric/date inputs need not become tag controls.
- Keep fit separate from laundry/availability so changing fit cannot erase Ready,
  Worn, Old, Dirty, Washing, Drying or Needs Repair. Offer Not checked, Fits,
  Too small and Too large; the canonical stored values are `unspecified`, `fits`,
  `too-small` and `too-large`. Too small/Too large exclude a garment from automatic
  suggestions regardless of its laundry status; unspecified legacy garments
  remain eligible under the existing availability rule. Deliberate manual
  selection remains available with a fit warning and normal wearability checks.
  Recording wear must not reset fit. Never infer body fit or garment size from
  an ordinary garment photograph.

## Weather-aware suggestions on every route

- Today must resolve the actual current local date, rather than a previously
  selected Planner date. Planner/generation retain their explicitly selected
  date. Re-resolve and revalidate on day changes, returning to the foreground,
  updated weather, fit/status edits and before wearing.
- Share one weather/fit eligibility policy across Today, local generation,
  candidate selection, AI-response validation, regeneration and automatic
  replacement suggestions. Prompt instructions alone are insufficient.
- Use the resolved apparent temperature when available, otherwise temperature,
  with Celsius/Fahrenheit converted consistently. Preserve the existing priority:
  explicit request temperature, date-specific weather, manual profile temperature,
  then unknown. Clearly label cached/stale/unavailable weather.
- For the first practical cold-weather rule, **exclude Shorts from automatic
  suggestions below 15 degrees Celsius**. At 15 degrees the exclusion does not
  apply. This is a styling heuristic, not a medical safety guarantee. Prefer
  recorded seasons/layers and appropriate outerwear where supported, while
  preserving Ready preference and Worn eligibility.
- If an explicitly included garment conflicts with fit/weather eligibility,
  explain the conflict before a request. If no suitable bottom/combination exists,
  explain what is missing; do not silently recommend cold-weather shorts or invent
  clothes. Unknown temperature must not become a fabricated zero-degree reading.
  Manual outfit creation is still possible with a suitability warning; existing
  unavailable-item restrictions on actual wear continue to apply.
- Continue city-selected Open-Meteo weather without GPS, offline cached access,
  manual temperature fallback and no paid weather integration.

## Outfit photos, replacement and naming

- Tapping a garment photo in an outfit exposes View larger, Garment details and
  Replace. The fullscreen viewer uses the full stored source and supports pan,
  pinch/double-tap and accessible zoom controls. Preserve selection/navigation
  behavior in pickers and return to the exact originating context.
- Replacement uses the correct slot, previews the actual changed garment and
  allows cancel without mutation. The owner selected **New variation**: save a
  fresh outfit ID referencing existing clothing IDs with no copied real photos.
  Keep the original outfit, its photos and other planned dates unchanged.
- A Today/AI suggestion remains a draft until explicitly saved, worn or planned.
  From Planner, retain plan ID, date, occasion and notes; only Save plan changes
  that plan's outfit reference. Do not let composition-based save helpers resolve
  a staged variation back to the original outfit accidentally.
- History renders recorded `wear.itemIds` snapshots, with honest placeholders for
  deleted garments; it must not substitute a saved outfit's current composition.
- Outfit names are optional, including on save/import/reopen. This change does
  not remove the required garment name. Persist a blank
  name when the owner leaves it blank. A shared display-name helper provides a
  useful computed label from the combination/occasion, falling back to
  "Untitled outfit"; it does not fill the stored name secretly.
- Offer a lightweight local suggested name that can be accepted or edited.
  Optional "Suggest with AI" is an explicit action using the configured free-only
  provider and minimal garment metadata. It must not be required to save, run
  automatically or overwrite a chosen name. Failure preserves the draft and the
  offline naming/save path. Existing names remain unchanged.

## Dated real-photo journal and schema v2

- Save one or multiple real style photos offline with a date (default today) and
  optional outfit association (default none unless entered from a specific
  outfit). Allow multiple looks/photos on the same day. No saved outfit is needed
  to capture a photo, and no placeholder/fake outfit is created.
- Show a persistent in-app Needs matching count/filter. The owner selected this
  reminder instead of OS notifications. Link to an existing outfit or create one
  and return to the same captures/date. Cancel or failed save retains the photos.
  Linking/moving a photo is not a wear action and changes no garment status/fit.
- Add stable dated capture records with ID, image, date and nullable outfit ID.
  New captures require a real calendar date. Retain legacy nested `outfit.photos`
  through an adapter without invented dates; dating/detaching a legacy attachment
  promotes it atomically, removing its old storage reference without duplicating
  image bytes. An undated legacy capture may retain a null date until supplied.
- Outfit deletion detaches retained captures, including legacy attachments, as
  unmatched instead of deleting their images. Photo removal is a separate explicit
  action. Keep garment photos, actual wear photos and generated previews distinct.
- Move the document/backup schema to version 2. Accept and validate version 1
  input through an explicit tested migration; export version 2 so old importers
  reject it rather than silently dropping captures/new fields. Preserve database,
  store/key, asset origin, IDs and existing image bytes. Retain a recoverable
  pre-upgrade checkpoint; preserve the original until full validation and an
  atomic write succeed. Unsupported/corrupt state blocks overwriting.
- Cover captures, optional Size/Fit, tags and unnamed outfits in JSON/YAML export,
  validation, stable-ID merge, conflict review and full recovery backup. Missing
  records are not deletions; metadata-only updates preserve current images.
  Revalidate the final merge against live references after conflict choices.
  Keep the original pre-Preview backup; version 2 files are not old-app backups.
- Retain eight-item lazy lists, thumbnail caching, selection across filters and
  original-image access. New journal/photos must not reintroduce full-size image
  payloads throughout list HTML.

## Free single-garment try-on pilot

The owner selected a one-garment pilot before full-outfit rendering and explicitly
consented to a free online option with informed consent for each selected upload.
FASHN VTON 1.5's official public Hugging Face demo is the first candidate; this is
not its commercial API. Recheck official endpoint, license, privacy and free-use
conditions on implementation day. Prior metadata research is not evidence of
successful generation or guaranteed future service availability.

- Initially support a selected top or bottom, with the originating outfit/date
  retained. Do not claim whole-outfit, shoes/accessories or accurate-fit support.
- Use anonymous access only: no HF token setting, billing integration, commercial
  API, paid fallback or automatic provider switching. Quota exhaustion stops work
  and retains inputs. Do not automatically resubmit uncertain/interrupted jobs.
- Require per-use consent identifying the person photo, garment photo and provider.
  Disclose that server deletion time is not guaranteed and cancellation may not
  stop already-running processing. No personal-photo upload happens during
  ordinary styling, background removal, journal matching or app startup.
- Use a dedicated narrow native bridge with a fixed reviewed provider origin,
  typed start/poll/cancel/result operations, one active job, bounded re-encoded
  images/responses and strict result-host validation. Keep arbitrary remote WebView
  networking blocked; do not add a general fetch bridge or backend.
- Display indeterminate progress rather than invented percentages/queue positions.
  Cancel stops local waiting immediately and rejects late results; upstream
  cancellation is best effort. Preserve originals and label results AI preview.
  Provide original/result comparison and an explicit separate Save image action;
  generated previews never enter the real-wear photo journal automatically.
- Enable real generation only after approved UI, adversarial bridge/mock tests and
  a nonpersonal-image upload/queue/result/device feasibility test. Otherwise retain
  an honest unavailable state and record the blocker. Live tests do not use owner
  photos, keys or paid credits.

## Release acceptance and remaining roadmap

Acceptance includes domain/browser tests for preset/custom preservation, fit
independent of laundry, all-route weather validation (14.9/15 Celsius and equivalent
Fahrenheit, unknown/stale weather, no suitable bottom, explicit conflicts, local
day rollover), blank names/local suggestions/AI failure, variation cancel/save and
history snapshots, v1-to-v2 migration/restart/failure recovery, capture matching/
deletion and JSON/YAML round-trips with and without images. Test try-on consent,
quota, malformed results, external URLs, interruption and cancel races separately.

Use the existing test commands, all eight browser suites, Android build/lint and
candidate provenance checks. Installable deliveries must be locally signed using
the retained pinned Preview identity, with increasing versionCode; GitHub Actions
continues producing unsigned candidates, not installers. Never uninstall the
owner's original app or replace a missing signing identity. Complete real-device
offline restart, picker/back/zoom/performance/Keystore checks and an in-place
same-signer Preview update before closing P0.

P1 still includes direct camera capture, planner reuse/context polish, feedback/
history audit and opted-in live free-tier text/vision quality checks. P2 includes
broader try-on after evidence, optional profile/measurements, voice, notifications,
localization/accessibility and production distribution only if requested. No
mandatory account/backend, paid dependency or public-store release is introduced.

## Baseline recheck executed 10 December 2026

No new application features or APK were produced by this recheck.

- All 46 domain tests passed using the existing `node:test` files loaded in one
  process. Standard `node --test` child spawning hit sandbox EPERM; direct loading
  executed the same suites successfully. All seven vendor pins passed.
- All eight browser suites passed using the existing local Playwright installation
  with subprocess sandbox escalation, synthetic/demo fixtures and blocked external
  requests. This includes actual local worker segmentation, storage recovery,
  photo/queue/weather journeys and mocked online-AI paths.
- The synthetic 200-photo test passed initial-eight/lazy loading and reported
  34 ms rendering / 6,009 bytes initial HTML in this run. This is not a phone
  performance guarantee. In-memory bundle regeneration matched tracked HTML.
- Cached CI run 47262356004 archives matched their recorded GitHub SHA256 digests;
  candidate HTML/vendor assets matched current source. Existing signed v0.3.0
  delivery checksum matched documentation; official SDK apksigner verified
  v2/v3 with the committed certificate pin. No private signing credentials read.
- A new local offline Gradle build with available JDK 21 failed resolving uncached
  Android Gradle Plugin 8.7.3; no Android SDK was found/configured. Default Java is
  11. No new APK build, device install/update or live-provider inference is claimed.

Keep focused GitFlow changes and record actual results in the progress log.
Never include keys, owner photos/exports or private design links in public Git.
