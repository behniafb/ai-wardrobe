# AI Wardrobe - full Codex project handoff

**Next-release requests, 10 December 2026 (planned, not implemented):** the owner
requested implementation of the accepted UI-first plan plus complete local garment
metadata, weather-appropriate Today suggestions, preset/custom multi-select tags,
fit exclusions separate from laundry, and optional outfit names with suggestions.
The owner selected new variations for garment replacement, in-app unmatched-photo
reminders and a free online single-garment try-on pilot with explicit consent.
Application implementation remains gated on concrete UI sketch review. The
[next-release contract](docs/product/NEXT_RELEASE_REVIEW.md) records exact behavior,
schema-v2/legacy-photo safeguards, acceptance checks and the fresh baseline recheck;
it supersedes conflicting historical rules for those affected flows. Existing
source/APK behavior below remains v0.3.0 Preview until implemented and verified.

The [interactive UI review](docs/design/next-release/README.md) contains 18 linked
screens and editable HTML/CSS/JS sources. Native Figma completion is blocked by
the Starter tool-call limit; the local prototype is offered at the same owner
review gate. It uses only illustrative assets and isolated demo storage. Its
weather, photo pickers and AI generation are explicitly simulated. No application
source/schema migration or new APK has been implemented in this review stage.

**Current owner decisions, 4 December 2026:** the owner confirmed successful
0.2.0 backup/import and restart preservation after personally reinstalling for a
signer mismatch; there were no pending drafts. They re-entered their Groq key.
They requested faster photo-heavy pages (initial eight items, lazy append on
scroll), a selection checklist before reanalysis with Select all, Old (کهنه)
excluded from suggestions but manually wearable, corrected outfit AI and current/
next-week weather. They selected city search without GPS and a separate app beside
0.2.0 for the signing transition. These choices are approved.

The v0.3.0 Preview iteration on `feature/wardrobe-speed-weather` continues the
verified photo/P0 branches; it is not a stack rewrite. New sources add disposable
local thumbnails, eight-item incremental lists, targeted queue updates preserving
review choices, selected-ID reanalysis and per-job thresholds. The original state,
image bytes, stable IDs, schema v1 and Android asset origin are retained. The
thumbnail database is disposable and never exported. Export projection avoids
cloning queues/caches/private settings before discarding them.

Old is a separate manual-wear state: automatic eligibility remains Ready/Worn;
manual wearability includes Old and preserves Old after wear. AI uses saved
preferences, richer bounded garment metadata and actual Planner-date weather,
strict Groq JSON output/low reasoning, independent ID/status checks and a visible
AI/local source label. A balanced candidate set preserves included IDs/core slots
within 64 records and 12 KB metadata. Weather uses explicit city selection and
Open-Meteo current/14-day forecasts, fixed native endpoints, cache/offline states
and C/F conversion. Imported city metadata does not enable weather automatically.
Photos/keys/location coordinates are excluded from AI styling requests.

Preview is `com.aiwardrobe.app.preview`, versionCode 3, label AI Wardrobe Preview.
CI builds an unsigned candidate; `scripts/verify_preview.py` checks provenance and
`scripts/sign_preview.py` signs locally with one retained key in ignored `.signing/`.
The public certificate pin is `app/preview-signing.sha256`. Missing key files must
block signing rather than create a replacement. No cloud secret/broader GitHub
permission is required. Keep 0.2.0 installed; import a private full recovery backup
into Preview once, then verify records/photos and configure optional AI/weather.
The historical signing-gate notes below are superseded by this approved route.
Actions [run 47262356004](https://github.com/behniafb/ai-wardrobe/actions/runs/47262356004)
passed all 46 domain tests, vendor checks, eight browser suites and Preview
assembly/lint/package/alignment checks on source `2f09022`. Downloaded archives,
packaged source/vendor files and SDK tool match their digests. The 8,320,867-byte
local delivery was signed with the pinned retained certificate; APK v2 signature
and identical packaged contents were verified. See the progress log for hashes.
Native device operation/update and live Groq quality remain separate gates.

**Baseline:** v0.1.0 Android-first working MVP source, as delivered on 30 November 2026.  
**Purpose:** continue development of the existing application; do not restart from a blank project or redesign the approved theme.  
**Audience:** Codex / coding agent acting as senior Android engineer, UX engineer and product architect.  
**Status:** owner-approved product direction and light theme; working browser-based implementation and Android host. Debug APK assembly, lint and signature/package verification passed in [GitHub Actions](https://github.com/behniafb/ai-wardrobe/actions/runs/46658313392) from source commit `293b5d1`. The downloaded artifact matches the reported checksums and bundled source. Device installation/operation and live AI calls remain open. No account, paid service or server is required by design.

**Development update, 1 December 2026:** the first P0 hardening iteration continues this baseline. A verified Gradle 8.9 wrapper and expanded CI are included. All 22 domain tests and all three browser suites passed in the successful APK run. Persistence failures have explicit retry/recovery controls; garment deletion retains outfits/photos/plans/history; imports validate real dates, history, images, drafts and the final merge. Android 8.0 has a compatible navigation-bar fallback, and Android 12+ has explicit automatic backup/transfer exclusions. See [the progress log](docs/verification/PROGRESS.md) and [Android build evidence](docs/verification/android-build-2026-12-01.md). Installation/device verification and live provider calls remain open; the historical v0.1.0 evidence below is retained for provenance.

**Repository decision, 1 December 2026:** the owner created the public upstream [behniafb/ai-wardrobe](https://github.com/behniafb/ai-wardrobe) and requested GitFlow. Local branches `main`, `develop` and `feature/android-ci` are initialized from the current validated P0 source; no earlier commit history was fabricated. Follow [CONTRIBUTING.md](CONTRIBUTING.md). Private design URLs are omitted from this public handoff; the original is retained locally outside Git. Only reviewed source and illustrative design/test assets may be published. Actual publication, CI and APK evidence are recorded in the progress log, independently of local commit creation.

**Owner request and development update, 3 December 2026:** the owner reports
v0.1.0 installed with real photos/data, two successful Groq photo analyses and
then quota exhaustion. They requested background removal, better automatic
details/secondary colors, durable queued retries, whole-inventory reanalysis with
similarity suppression and before/after review, fullscreen garment photos, and
data-safe upgrades. These features are authorized; do not ask to reapprove them.

The `feature/photo-analysis` implementation is v0.2.0 / versionCode 2, continuing
the verified P0 branch. It adds bundled optional U2NETp/ONNX Runtime Web inference
in a worker (no background-removal upload), a sequential durable photo queue,
provider-bound photo consent and bounded `Retry-After` recovery. Existing saved
items require selective field/image approval; drafts remain editable. Similarity
defaults to 80% word overlap (70/90% options), with meaningful color/category/
pattern/material/brand differences always reviewed. Unknown values do not erase
details. Original photos are retained. Completed job assets are compacted and
history can be cleared. Queue processing is while the app stays open, pauses
on reopen, and has no Android background service or paid fallback.

Schema version 1, stable IDs, IndexedDB/localStorage keys and Android asset origin
are unchanged. Optional `originalImages` is included in full backups and preserved
on metadata-only merge; local `photoAnalysis` queues/proposals are omitted from
portable exports. Full recovery backup is directly available in Data management.
All 29 domain tests, vendor hash checks and all five browser suites passed locally,
including real worker inference, persistence, quota recovery, concurrent edits,
saved-draft transfer and provider consent. Android assembly, lint and APK signature/
package validation passed in [run 47080495203](https://github.com/behniafb/ai-wardrobe/actions/runs/47080495203),
source `6e82090`. Downloaded archive/APK/source/vendor checks match. New WebView
device operation, update and live AI behavior remain separate gates; see the progress log.

**Upgrade signing gate:** the old hosted debug private key was not retained.
The new hosted debug APK cannot be assumed to update the owner's installation.
Do not uninstall/clear storage to bypass this. Keep package `com.aiwardrobe.app`
until a separate preview identity is explicitly approved. No identity change or
signing secret provisioning has been applied. Read
[UPGRADE_SAFETY.md](docs/verification/UPGRADE_SAFETY.md) before APK delivery;
the safe alternatives are the original private signing key or an owner-approved
side-by-side app plus a locally validated full backup transfer.

## 1. How to use this handoff

Open the extracted `AI-Wardrobe` folder in Codex (preferably as a Git repository), not just this Markdown file. `AGENTS.md` contains standing repository instructions. Read this document, `README.md`, the original brief and the design reference files before making changes. The existing source, build configuration and test suites are included in the same folder.

Source-of-truth precedence:

1. Latest explicit owner approvals in this document (especially Worn availability, real outfit photos, simplicity and free APIs).
2. Approved light visual direction, interpreted using the simplicity rule rather than copying redundant elements literally.
3. Original brief for comprehensive requirements and Figma for screen relationships and interaction ideas.
4. Existing v0.1.0 code for actual baseline behavior, which must be checked before assuming a feature works.

If the original brief, Figma, mockups or source differ, preserve the latest approvals. Make routine technical/UX fixes without asking for repeated approval; flag significant new product, privacy, architecture or cost choices. The unapproved items in the backlog are proposed implementation priorities, not new commitments.

## 2. Reference links and local files

| Reference | Link / repository-relative path | Notes |
|---|---|---|
| Complete Figma wireframe | AI Wardrobe - Android UX Wireframes (owner-private design reference; URL not published) | Private Figma workspace; 80 frames, 18 reusable component masters, 9 starting points. Requires owner's Figma access. |
| Information architecture and journey board | Figma 00A (owner-private design reference; URL not published) | Best overview, not authoritative for later availability change. |
| Reusable wireframe components | Figma 00B (owner-private design reference; URL not published) | Low-fidelity, not a production visual design system. |
| Today wireframe | B1 (owner-private design reference; URL not published) | Daily hero and related navigation. |
| Wardrobe wireframe | C1 (owner-private design reference; URL not published) | Inventory and add flows. |
| Planner wireframe | F1 (owner-private design reference; URL not published) | Calendar and plans. |
| AI Stylist wireframe | G1 (owner-private design reference; URL not published) | AI entry points. |
| Profile wireframe | I1 (owner-private design reference; URL not published) | Preferences/data/settings. |
| Original full product requirements | [ORIGINAL_PRODUCT_BRIEF.md](docs/product/ORIGINAL_PRODUCT_BRIEF.md) | Verbatim initial brief, including all 42 original screens and 17 sections. Superseded rules are called out below. |
| Approved Today visual direction | [today-approved-light-mockup.png](docs/design/today-approved-light-mockup.png) | High-fidelity cream/olive concept. Remove unnecessary Quick Actions and verbose rules. |
| Approved Wardrobe visual direction | [wardrobe-approved-light-mockup.png](docs/design/wardrobe-approved-light-mockup.png) | Approved style, not every sample UI detail. |
| Alternative NOT selected | [today-rejected-dark-concept.png](docs/design/today-rejected-dark-concept.png) | Historical dark luxury alternative; do not use as default theme. |
| Actual implemented Today | [today-v0.1.0-actual.png](docs/design/today-v0.1.0-actual.png) | Screenshot of functioning implementation, not aspirational design. |
| Actual implemented Wardrobe | [wardrobe-v0.1.0-actual.png](docs/design/wardrobe-v0.1.0-actual.png) | Screenshot of functioning implementation. |
| Runnable browser preview | [index.html](app/src/main/assets/index.html) | Self-contained generated bundle, no API key required for local features. |
| Setup / build docs | [README.md](README.md) | Original baseline technical README. |
| Agent instructions | [AGENTS.md](AGENTS.md) | Persistent repository rules. |

The visual mockup PNGs are conceptual images, not editable Figma UI assets. Do not use a screenshot of the whole UI as a background to implement the interface. Mockup names, dates, weather, plan entries, sample wardrobe counts and people are illustrative, not actual owner data. All live content must come from user data or clearly marked demo data. The Figma Starter MCP write limit was reached before applying the final Worn rule and related corrections; the Figma file may still show Ready-only rules and outdated static sample context. The actual source implements the later rule. No need for paid Figma access to continue coding. If Figma tools become available, update the existing file only when useful; do not block development on this.

## 3. Product vision and success criteria

AI Wardrobe is a private, practical Android personal wardrobe manager and optional AI styling assistant. Its core question is **"What should I wear today?"** The user should immediately see a usable recommendation on app launch, be able to wear it or change it with minimal interaction, know what clothes are available, and discover combinations they already own. The app should help organize wardrobe inventory, plan future occasions, record wear history and outfit feedback, track laundry/repair status, attach real pictures of outfits on the user, and optionally use AI to extract garment metadata and help style clothing.

Success means the everyday flows take little effort; local features work without internet or an account; the user owns their data and can export, edit and reimport it; styling suggestions are practical and reference real garments; unavailable clothes are never recommended as currently wearable; and AI is a useful enhancement, not a prerequisite. Never overload the app with analytics, decoration or new features unrelated to the brief.

Primary platform is Android phones, portrait, touch-first. The original wireframes use 390 x 844 logical pixels; support actual Android screen sizes and text scaling, safe areas, gestures, keyboards and accessibility. The browser version is a useful development and trial surface; Android is the primary product, not a desktop dashboard.

## 4. Owner decisions (all approved; do not ask again)

| Decision | Final approved behavior |
|---|---|
| Daily experience | Direct "Wear this outfit" on Today without first opening details. Provide detail and replacement paths when needed. |
| Clothing availability | Ready preferred; Worn remains available at lower recommendation priority. Marking worn records wear history and does not make clothing unavailable. |
| Batch upload | Bulk-accept AI metadata and save valid items while failed items remain drafts; users can edit/retry. |
| Planner | Allow future plans containing unavailable clothes; warn and recheck availability before actual wear. |
| Data import | Stable-ID merge/update; preview; resolve conflicts; never automatically delete local records missing from import. |
| Account and privacy | No registration required. Explicit consent before sending personal photos to online AI services. Real outfit photos local by default. |
| Feature prioritization | Everyday wardrobe management and daily outfit selection first; virtual try-on and conversational styling secondary. |

Additional explicit directions after the approvals:

- **Real outfit photos:** the user can upload pictures of themselves actually wearing outfits, attach to saved outfits, and reattach to another outfit later. This is distinct from garment photos and synthetic virtual try-on.
- **Design:** first (light) Today theme selected over the dark alternative; Wardrobe light design also approved. The owner explicitly wants simple UI, not a busy layout. Remove redundant Quick Actions because the same sections are reachable from the bottom bar. Do not copy mockup redundancy (e.g. status repeated in subtitle and badge, long product-rule banners, duplicate links, needless decoration); use progressive disclosure.
- **AI costs:** use the best practical free LLM APIs where helpful, e.g. Groq; owner can supply API credentials. Research current options, choose free-only configuration, keep ordinary tasks offline. Do not secretly enable billing or chargeable fallbacks.

## 5. UX and visual design system

### Navigation

Five persistent top-level destinations, in this order: Today, Wardrobe, Planner, AI Stylist (short label Stylist), Profile. Use standard Android back behavior and contextual secondary routes. Use detail pages, bottom sheets/dialogs, tabs and filters only when needed. Return to the originating flow with selections and drafts intact, not generic placeholder screens. No duplicated shortcuts to the primary sections unless there is a meaningful contextual task (e.g. plan this specific outfit). Manual outfit building and saved outfits must be discoverable without adding a sixth bottom tab.

### Approved style

- Warm ivory/off-white background, cream surfaces, muted olive/sage accent, restrained neutral colors, clear sans-serif type and simple line icons. Calm, premium and usable rather than editorial luxury or decorative. Garment photos have visual priority over embellishments.
- Rounded cards and chips, subtle borders and minimal shadow; avoid unnecessary backgrounds, gradients, repeated header branding and information-only sections that crowd the main action. Use status badges with text, not color alone.
- Current CSS tokens (baseline, not permanent brand requirements): `--bg:#f6f2ec`, `--surface:#fffdf9`, `--ink:#262823`, `--muted:#6d7067`, `--line:#e4ded5`, `--accent:#5d6b43`, `--accent-dark:#455233`, `--sage:#e7ecd9`, `--warm:#f0e5d4`, `--rose:#f2ded8`, `--blue:#e1e9ed`, `--radius:18px`. System sans-serif. Current CSS uses ~44-46px touch targets; verify Android equivalent at least 48dp where appropriate, focus states and accessible labels. Use layout tokens and consistent components instead of one-off styles.
- Today: primary recommendation first with actual garment images, name, occasion/weather suitability, Wear and Try another. Keep plan, wardrobe status and real outfit photo access compact; avoid turning it into an analytics dashboard. Additional suggestions can appear after primary action. If no recommendation, explain why and give the shortest recovery action.
- Wardrobe: title/count, search, category chips, filter/sort, scannable two-column clothing grid (list option), concise distinct status badges, easy add action, status/laundry access. Show only useful metadata in cards; details contain the rest. Do not duplicate all Today information.
- All other screens should inherit this visual language. Their exact high-fidelity UI has not separately been approved; extend the established theme consistently, make routine refinements, present major theme/layout changes for owner review if needed.

### UX states

Explicit empty states (wardrobe, outfits, plans, feedback, import, search), loading/progress states for AI generation, batch/photo analysis, import, virtual try-on; failure states for no network, photo decode/upload, AI error, malformed JSON/YAML, validation conflicts; clear success feedback for clothing saved, batch saved, outfit saved, planner added, data export/import. Preserve data/drafts and support retry/cancel/manual actions. Do not block local operations just because AI/network is unavailable. Do not show simulated AI output as real.

## 6. Complete functional requirements and screen inventory

The original brief provides exhaustive field-by-field requirements. The following consolidated scope covers the nine sections and integrates the later decisions. IDs refer to Figma frames, not necessarily source routes.

### A. Onboarding (A1-A5)

A1 Welcome: short introduction and Get Started; no mandatory sign-in. A2 optional style preferences (favorite/disliked colors, styles, formality, occasions). A3 optional profile photo, styling context/gender presentation, height/measurements, location; explicit optionality. A4 choose manual/photo add or import existing JSON/YAML, or skip. A5 empty wardrobe with prominent Add Clothes. Sample wardrobe is opt-in only, never silently create fake owner clothes. Onboarding should be short/skippable and settings editable later. MVP has an onboarding path, not necessarily every optional original screen/field implemented.

### B. Today (B1-B4)

B1 immediate daily recommendation, date/weather when available, profile shortcut, suitability, direct Wear, Try another, outfit details, today's plan, compact availability/status and alternative ideas. Manual building/plan actions should be contextual and not a separate redundant Quick Actions panel. B2 composition with clothing IDs/images/category, rationale, weather/occasion suitability and styling suggestions; wear, save, add to planner, replace a garment, regenerate and feedback. B3 replacement selection restricted to compatible category/slot and eligible items by default, with filters and preview/confirmation. B4 optional quick overall rating, comfort, satisfaction, confidence, compliments/reactions, notes and optional voice note. Record wear history; do not require feedback to finish the daily flow.

### C. Wardrobe (C1-C7)

C1 overview: total, categories, search, filters, sorting, add clothes, grid. C2 category view: scoped search, filters/sort, grid/list and add within category. Category list: Tops, Shirts, T-shirts, Sweaters & hoodies, Jackets & coats, Trousers, Jeans, Shorts, Shoes, Accessories, Other. The UI may group subcategories but preserve exact schema categories. C3 detail: main/additional images; name, category, brand, main/secondary colors, material, pattern, style, season, formality, occasions, optional purchase date/price, notes and status; edit/delete/status/add to outfit/view related outfits. C4 add from camera/gallery/multiple photos or manual entry without AI. C5 efficient batch selection, optional batch category, progress, extracted metadata, successes/failures/pending review, retry/skip, bulk confirmation and partial save. C6 distinguish suggestions from user-confirmed fields; accept all, edit/reject individual fields, retry, save. C7 complete metadata form and image management, grouped logically, not an unnecessarily long forced form. Manual editing always available even when offline.

### D. Laundry and availability (D1-D3)

D1 quick per-item status from detail/grid/outfit contexts. D2 status-grouped list (dirty, washing, drying, needs repair; show Worn as still available); bulk/quick progression and individual update. D3 after confirming wear, record outfit and wear history; default to Worn for selected pieces; allow individual override (e.g. Dirty) without extra dialogs. See authoritative availability table in section 7. Never imply Worn is unavailable. The user may return clothing to Ready when desired, but it is not required to recommend Worn items again.

### E. Manual outfit builder (E1-E4)

E1 independent slots for Top, Bottom, Shoes, Outerwear, Accessories; choose/replace/remove, preview, save. Default show eligible Ready and Worn. E2 picker with actual slot/category, search, filter, eligible default and deliberate all-wardrobe override. E3 name, occasion, style, season, tags and notes. E4 saved outfit details with garment references, edit, duplicate, wear, add to planner, delete, and real photo management. Save independently of planner. Reusing one item across many saved outfits is normal. Do not silently duplicate garment records. Verify how multiple accessories/layers are represented; the current implementation uses slot-based selection.

### F. Planner (F1-F4)

F1 week/month calendar and upcoming outfits, days with/without plans, quick add. F2 selected day, outfit, occasion, notes and weather if available, add/change/remove plan. F3 choose saved outfit, generate or build new; set actual selected date, occasion, notes; return with selected outfit without losing plan context. F4 quick assign/reuse/replace outfits across a week, clear visibility of unplanned days. Future dates may reference currently unavailable clothes; show warning and validate on actual day/wear. Calendar must remain simple, use correct local date, weekday and month boundaries, not the mockup's sample dates.

### G. AI Stylist (G1-G4)

G1 useful entries for daily, occasion, weather, style specific clothing, new combinations and chat. G2 optional occasion, weather/temperature, season, style, formality, colors, include/exclude selected items; no requirement to fill everything. G3 several valid suggestions with images/item list, explanation, suitability, save/modify/regenerate. G4 conversational assistant for real wardrobe questions with text, eventual voice, contextual clothing and outfit preview cards. Use only wardrobe items actually owned unless user explicitly requests shopping ideas; do not invent inventory. Prefer local generation for simple suggestions. Online requests optional, explicit and validated. Conversational responses are advisory and must not mutate user data automatically.

### H. Virtual try-on (H1-H5; secondary, unfinished)

H1 explain optional visualization; H2 choose camera/gallery/profile photo; H3 choose saved/generated/manual outfit while preserving originating outfit/photo context; H4 processing progress/cancel/failure; H5 original vs generated image, try another, save/share or return to outfit. Results must be labeled generated/approximate, not real wear or accurate fit; no automatic photo transfer and no real photo overwritten. Verify a truly free reliable generation provider and data policy before implementing. The text/vision LLMs in the baseline understand images but are not verified virtual try-on image generators. Until then show an honest unavailable state and retain local real-photo support.

### I. Profile and settings (I1-I6)

I1 optional profile photo/info, style preferences, settings, data management, saved outfits and feedback/history where useful. I2 favorite/disliked colors/styles, formality, outfit types, occasions, seasonal preferences. I3 location, C/F units, weather-based recommendation preference, season. I4 first-class JSON/YAML export/import, optional images/references, outfits/plans/preferences, readable external-edit workflow. I5 import preview counts new/updated/unchanged, errors/warnings/conflicts, review/resolve before applying. I6 language, theme, notifications, privacy, AI preferences, image storage, backups, About. Only settings that actually work should be enabled; unimplemented ones must be labeled or omitted until ready. Maintain optional personal info and no registration.

### J. Real outfit photos (post-brief addition; core, not virtual try-on)

Attach one or multiple local photos of the actual user to a saved outfit, from Today/wear confirmation, saved outfit details or gallery. If a suggestion is not saved, explicitly save/reference it before attaching. Allow viewing thumbnails/full photo, adding more, deleting an attachment, and moving/reattaching to another saved outfit without duplicating or losing the picture. A gallery can show photos across outfits. Distinguish real photos from garment photos and generated try-on outputs in UI and storage. Real photos remain local and are never automatically sent to styling/metadata endpoints. Export/import should preserve attachments if selected; metadata-only import must not wipe existing photos. Verify after restart and export/import. MVP represents photos as arrays of encoded image strings within outfit records; stable photo IDs, timestamps, captions or attachment records may be a future migration if needed, not a requirement to rewrite now.

### K. Shared search, filtering, controls

Search clothing name/category/color/brand/style and saved outfits where relevant. Filters for category, color, season, occasion, style, availability; sorting; clear/reset; no-results recovery. Reuse common Android app bar, bottom nav, cards, chips, badges, empty/loading states, dialog and sheet patterns. Avoid treating search/filter labels as dead controls. Users may deliberately browse all statuses while recommendations still respect eligibility.

## 7. Authoritative product logic and data invariants

| Clothing status | Automatic recommendation | Manual wear | Treatment |
|---|---|---|---|
| Ready | Yes | Yes | Preferred |
| Worn | Yes | Yes | Lower priority; encourage variety |
| Old (کهنه) | No | Yes | Deliberate manual selection; stays Old after wear |
| Dirty | No | No | Excluded until status changes |
| Washing | No | No | Excluded until status changes |
| Drying | No | No | Excluded until status changes |
| Needs Repair | No | No | Excluded until status changes |

A wear action validates all referenced items against live state, records date/outfit/item IDs, and updates last-worn data/status, typically Worn. Allow individual overrides. Do not confuse eligibility with ranking: Worn can be recommended when appropriate. Explicit include/avoid preferences must be honored or explain no valid combination. Do not bypass eligibility in AI outputs or a saved outfit's actual wear action. Future planning is intentionally different and can reference unavailable items, with a clear warning. Marking a garment Dirty/Washing/etc. immediately changes recommendations. Cached suggestions must be revalidated. Never fabricate unavailable or nonexistent item IDs. If wardrobe lacks a compatible top/bottom/shoes or no eligible combination, guide user to add items, adjust preferences or update status.

Outfits reference stable clothing IDs; a garment can be used in multiple outfits, and an outfit can be planned on multiple days. Keep wear history, photos and feedback independent of destructive edits as far as feasible. Before deleting records, show dependencies/impact and handle references safely. `removeItem` now removes only the garment and its references in saved outfit compositions; it retains empty outfits, real photos, plans and historical wear snapshots. Incomplete outfits cannot be worn until rebuilt. Explicit outfit deletion still confirms removal of its photos/plans. Deletion UX is not permission to silently cascade unrelated data. Drafts, unconfirmed AI metadata and failed images must survive recoverable errors. Preserve source context throughout selection and back navigation.

Data portability: readable schema-versioned JSON and YAML, stable IDs; export complete data or metadata-only as requested; no API keys or private provider settings. For a round-trip, export -> external text editor/LLM -> import -> validate -> preview changes -> resolve conflicts -> confirm/apply. Missing records are not deletions. Reject duplicate IDs, invalid status/categories/types, unsupported schema, unsafe image payloads and broken references. Check the final merged data after conflict choices. Use atomic updates where feasible; never mutate before confirmation. If extending the schema, preserve existing v1 data or add tested migrations and backups. Prefer JSON for interoperability until a full YAML parser is safely supported; document unsupported YAML syntax rather than silently accepting it.

## 8. Figma wireframe audit and journey checklist

The original Figma project has 42 core screen frames (A1-A5, B1-B4, C1-C7, D1-D3, E1-E4, F1-F4, G1-G4, H1-H5, I1-I6), plus 38 supplementary frames X01-X38, 18 components and 9 prototype starts. 522 navigation reactions were created; 24 same-frame reactions were rejected by Figma (some intended active-tab no-ops, others represented reset/selection actions). The last read-only audit confirmed 508 navigations inside the 80 screen frames and no missing cross-frame targets among declared links. Navigation reachability is not the same as validating actual data/state or visually testing all frames. Full visual/interaction verification was not completed. Do not report all workflows as end-to-end verified just because prototype links exist.

| Journey | Representative Figma path / behavior | Acceptance in real app |
|---|---|---|
| J1 First time | A1 -> A2 -> A3 -> A4 -> C4 -> C5 -> X07 -> C6 -> X09 -> X10 -> C1 -> B1 | Skip optional info, add or import clothes, go directly to useful Today. No mandatory cloud/account. |
| J2 Daily outfit | B1 -> B2 -> B3 -> X14 -> B2 -> D3 -> X13 -> B1; direct Wear from B1 | Actual selected items/date, one direct wear action plus brief confirmation if necessary, record history and Worn. |
| J3 Batch add | C1 -> C4 -> C5 -> X06 -> X07 -> X09 -> C6 -> X09 -> X10 -> C1 | Multiple photos; editable drafts; save valid, retry others; no data lost. |
| J4 Manual outfit | E1 -> E2 per slot -> E1 -> E3 -> X11 -> E4 | Each slot preserves independent selections; save, reopen, edit and reuse. |
| J5 Upcoming occasion | F1 -> F2/F3 -> G2 -> X19 -> G3 -> B2 -> F3 -> X18 -> F2 | Preserve chosen date and occasion; return to plan; allow future unavailable outfits with warning. |
| J6 AI Stylist | G1 -> G2/G4 -> X19 -> G3 -> E3 -> X11 | Respect wardrobe IDs, statuses and preferences; handle unavailable API; save only with user action. |
| J7 Laundry | C1 -> C3 -> D1 -> X13 -> D2/B1 | Correct garment and new status; Ready preferred, Worn eligible; other statuses excluded. |
| J8 Data round-trip | I1 -> I4 -> X23 -> X36 -> external edit -> X24 -> X37 -> I5 -> X26 -> X38 | Valid merge preview, actual differences/conflicts, no destructive implicit deletion. |
| J9 Try-on | G1/B2 -> H1 -> H2 -> H3 -> H4 -> H5 | Keep actual photo/outfit context; explicit consent, real generation or honest unsupported state. |
| J10 Manual single item | C1 -> C4 -> C7 -> X10 -> C1 | Correct newly created item; no AI required. |
| J11 Saved outfits | B1 -> X02 -> E4 -> D3 | Save/view/modify, validate availability before wear. |
| J12 Search | C1 -> X04 -> X05 -> C3 | Search/filter to actual record, scoped state preserved. |
| J13 Real outfit photo | Added after Figma audit; Today or E4 -> picker -> attach -> gallery -> reattach/remove | Real photo linked to correct saved outfit, survives restart, move is lossless, local privacy. |

Supplementary Figma states (all present in file): X01 Today empty; X02 Saved outfits; X03 Saved outfits empty; X04 Filter/sort; X05 Search results; X06 Choose photos; X07 Batch processing; X08 AI analysis failed; X09 Batch review; X10 Clothing saved; X11 Outfit saved; X12 Confirm removal; X13 Availability updated; X14 Replacement preview; X15 Feedback saved; X16 Voice input; X17 Monthly planner; X18 Outfit planned; X19 Generating outfits; X20 Try-on failed; X21 Visualization saved; X22 Feedback history; X23 Export; X24 Import; X25 Import history empty; X26 Review imported changes; X27 Validation failed; X28 Setting detail; X29 Wardrobe empty; X30 Planner empty; X31 No search results; X32 Photo upload failed; X33 Generation failed; X34 Offline; X35 No available combination; X36 Export completed; X37 Validating import; X38 Import completed.

Known wireframe issues to avoid reproducing in code: different category/item buttons routed to a single generic Shirts/Black Oxford details screen; outfit builder slots used the same Top picker; status choices led to a generic Worn confirmation; dates and selected outfits were static; planner/try-on selection could lose originating context; onboarding profile photo incorrectly routed to try-on; import shortcut skipped file validation; some conflict/reset controls did not mutate state. These were identified as routine corrections, not pending approval. The v0.1.0 implementation already covers several of these using real state; inspect and test rather than assume all persist. No need to require the owner to review all 80 wireframes.

## 9. Existing implementation: technical context

### Architecture and build

The existing MVP intentionally uses a thin native Java Android Activity hosting a self-contained WebView UI shared with the browser. It is not a React, Flutter, Kotlin/Compose or server-side app. Continue incrementally in this architecture unless a concrete need justifies a migration. A rewrite is not authorized by default.

| Area | Current baseline |
|---|---|
| Android application ID / namespace | `com.aiwardrobe.app` |
| App version | `0.1.0`, versionCode `1` |
| SDK | minSdk 26 (Android 8.0+); compileSdk 35; targetSdk 34 |
| Build tooling | JDK 17, Android Gradle Plugin 8.7.3, Gradle 8.9, SDK platform 35, build-tools 35.0.0 |
| Native host | Java `MainActivity`, one WebView, portrait; native document picker/export and optional AI HTTPS bridge |
| UI | Plain JavaScript, HTML, CSS, SVG line icons; no CDN/UI framework or mandatory remote dependencies |
| Domain | Pure JavaScript in `core.js`, reused by browser and Android; Node-compatible tests |
| Persistence | IndexedDB `ai-wardrobe-v1`, store `store`, key `data`; localStorage `wardrobe-v1` fallback if necessary |
| Photo storage | Images in state as validated data URLs; compress/re-encode to JPEG up to 1200px maximum dimension; review large wardrobe performance |
| Authentication | No account or backend; user enters their own optional AI keys |
| Network | Optional provider HTTPS calls; no general remote WebView browsing or remote UI loads |
| CI | GitHub Actions builds debug APK; manual dispatch or pushes to `main` |

### Repository map

```text
AI-Wardrobe/
  AGENTS.md                         standing Codex instructions (new handoff)
  PROJECT_CONTEXT.md                this consolidated handoff
  README.md                         original setup and MVP notes
  build.gradle                     AGP version
  settings.gradle                  project and repositories
  gradle.properties
  build_web.py                     generates bundled HTML; edit sources instead
  .github/workflows/android.yml     build/test/debug APK artifact
  app/
    build.gradle                   namespace, min/target/compile SDK, version
    src/main/
      AndroidManifest.xml          INTERNET, local-only backup settings, portrait host
      assets/
        index.template.html        template with CSS/core/app replacement markers
        style.css                  approved light visual tokens/components/layout
        core.js                    domain, score, wear, import/merge, YAML, AI guard
        demo.js                    opt-in illustrative sample garment data
        app.js                     UI rendering, navigation, CRUD, dialogs, storage, AI
        index.html                 GENERATED self-contained app/preview
      java/com/aiwardrobe/app/MainActivity.java
      res/drawable/ic_wardrobe.xml
      res/values/styles.xml
  tests/
    core.test.cjs                  automated domain suite
    browser_test.py                original browser smoke/integration suite
    extended_browser_test.py       builder, photo move, batch, mocked AI, YAML
    core-test-results.txt
    browser-test-results.txt
  docs/
    product/ORIGINAL_PRODUCT_BRIEF.md
    design/                        selected concepts, rejected alternate, actual screenshots
    verification/domain-recheck.txt  fresh domain test report from this handoff
```

Useful code entry points (verify current function signatures in the actual file):

- `core.js`: `statuses`, `categories`, `slots`, `slotOf`, `eligible`, `empty`, `item`, `outfit`, `itemsOf`, `availableOutfit`, `recommend`, `wear`, `removeItem`, `exportData`, `validateImport`, `applyImport`, `toYAML`, `fromYAML`, `aiOutfit`.
- `app.js`: `openDB`, `load`, `save`, `navigate`, `back`, `setTab`, `render`; `today`, `wardrobe`, `wardrobeList`, `itemDetail`, `editItem`, `addPage`, `batchPage`, `laundry`; `savedOutfits`, `outfitDetail`, `builder`, `selectItems`, `planner`, `planPage`, `capturePlan`, `returnToPlan`; `stylist`, `generatePage`, `resultPage`, `chatPage`, `profile`, `preferencesPage`, `photoGallery`, `feedbackPage`, `historyPage`, `dataPage`, `previewPage`, `aiSettings`, `settingsPage`, `tryOnPage`; `showWear`, `statusModal`, `filterModal`, `ensureSaved`, `attachStart`, `photoView`, `compressPhoto`, `readPhotos`, `aiRequest`, `analyzeImage`, `consentAI`, `runBatch`, `availableMetadata`, `generateAI`, `localResults`, `action`, `submit`.
- `MainActivity.java`: stable isolated asset origin `https://appassets.androidplatform.net/assets/index.html`; `WardrobeNative` JS interface; native `saveKey`, `clearKeys`, `requestAI`, `exportFile`; document picker, WebView navigation interception, Android back, AES-GCM key encryption via Android Keystore. Model allowlists exist in native bridge **and** JS. Change both consistently when upgrading models.

### Data model and algorithm (schema version 1)

The exact schema is the implementation, not an invented server contract. Start from `core.js`; see exports and tests for real records.

- Root: `version:1`, `items`, `outfits`, `plans`, `wears`, `feedback`, `drafts`, `profile`, `settings`, `onboarded`.
- Item: `id`, `name`, `category`, `status`, `brand`, `color`, `secondaryColors`, `material`, `pattern`, `style`, `season`, `formality`, `occasions`, `price`, `purchaseDate`, `notes`, `images`, `lastWorn`. Existing optional textual fields are strings, images are arrays.
- Outfit: `id`, `name`, `itemIds`, `occasion`, `style`, `season`, `tags`, `notes`, `photos`. `itemIds` link to `items`; `photos` are real outfit photos, not garment images.
- Plans: `id`, `date` (`YYYY-MM-DD` local date), `outfitId`, occasion/notes. Wear records contain `id`, `outfitId`, `itemIds`, `date`. Inspect actual feedback/draft records before changes; keep the fields already saved. Profile includes name, style/color/avoid/formality/occasion/season preferences, location, manually entered temperature, `units` C/F, notes and measurements. Settings include provider, AI enabled flag, Groq Free confirmation. API key itself is not part of the exported state.
- `slotOf` maps Tops/Shirts/T-shirts/Sweaters & hoodies to Top, Trousers/Jeans/Shorts to Bottom, Shoes to Shoes, Jackets & coats to Outerwear, Accessories to Accessories. Other does not fill a required core slot.
- Local recommender filters eligible statuses and avoid IDs, ranks garments (Ready base score 100, Worn base 30; last-worn recency and preference bonuses), explores up to 12 candidates per required Top/Bottom/Shoes slot, ranks combinations, optionally adds outerwear below a temperature threshold and includes requested outerwear/accessories. "Try another" uses an offset; validate diversity and preference handling with real data. This is a heuristic MVP, not a trained stylist or guaranteed optimal algorithm. Exact scoring can be refined while preserving the approved eligibility and Ready preference.
- `availableOutfit` and `wear` recheck live item existence/eligibility; default each worn item to Worn and record the event. `aiOutfit` validates structured suggestions. Do not rely on a natural-language model prompt alone as an integrity check.
- Ordinary JSON/YAML export excludes settings, onboarded and drafts. Recovery backups additionally include validated photo drafts, which the import preview can merge by stable IDs. Metadata-only mode empties image/photo arrays; import preserves current live images/photos when an incoming record omits or supplies empty arrays. Final merged references are revalidated after conflict choices. Validation limits are 10,000 records per collection, 20,000 characters per textual field and 16 MiB per encoded image. Intentional photo deletion uses explicit app actions; empty imported arrays do not delete attachments. YAML is a limited block-style YAML 1.2 subset, not a complete YAML implementation. Anchors, tags and complex multiline syntax remain unsupported.
- Local state is stored as one object. Preserve compatibility if moving to SQLite/Room or separate image files later. A migration must be justified by measurable need, tested with existing v1 exports, recoverable, and not introduced just for novelty.

### Native privacy and security boundaries

The Android host uses a trusted bundled HTTPS-like origin, disallows file/universal access from file URLs, blocks general HTTP(S) resource loads, disables mixed content and remote navigation, and allows only fixed HTTPS AI endpoints/models. Android backup is disabled in the manifest; the user's explicit portable export is the backup path. API keys use Android Keystore AES/GCM and encrypted private preferences (`secure_keys`); the browser preview retains keys in session memory only. Device tests have not yet verified these controls.

Do not weaken origin checks, add a general network/eval/file bridge or load remote HTML into the privileged WebView. Treat AI text, imported fields, image metadata and provider error messages as untrusted. Escape them before rendering; validate and size-limit input files/images, responses and native bridge requests. Prefer user-visible, minimal permissions (Android document/photo picker, explicit camera/mic only if added). Do not record secrets or sensitive personal photos in logs, analytics, test fixtures or Git. Personal images must never be included in ordinary styling metadata. For new provider integrations, review terms, region restrictions, retention and consent; use least necessary data. No paid API calls without explicit separate owner approval.

## 10. AI implementation and provider decisions

Use a local engine for most recommendations, status, CRUD, planning, photo attachment, import/export and data management. Online AI is optional for more sophisticated styling and extracting clothing metadata. The chosen v0.1.0 integrations are below; these are historical configuration choices, not promises of present or permanent free access. Verify actual model IDs, image capabilities, free quotas, API shapes, provider terms and geographic/account availability on the day of implementation or testing. Do not substitute an unverified paid model to make a test pass.

| Provider | Baseline model / use | Official reference |
|---|---|---|
| Groq (primary, text) | `openai/gpt-oss-20b` for structured outfit recommendations and chat; user confirms their free plan before requests | [Models](https://console.groq.com/docs/models), [Keys](https://console.groq.com/keys), [Rate limits](https://console.groq.com/docs/rate-limits) |
| Groq (primary, vision) | `qwen/qwen3.8-27b` for garment metadata; preview model availability can change | [Vision](https://console.groq.com/docs/vision), [Data controls](https://console.groq.com/docs/your-data) |
| OpenRouter (optional alternative) | `openrouter/free`; free-only router with `data_collection:'deny'` and `allow_fallbacks:false` in baseline request; may fail if no eligible route | [Free router](https://openrouter.ai/openrouter/free), [Keys](https://openrouter.ai/keys), [Free models](https://openrouter.ai/collections/free-models) |
| Gemini (previously considered, not default) | Evaluate only if current free-tier data-use/availability is acceptable; no implicit adoption | [Pricing/free tier](https://ai.google.dev/gemini-api/docs/pricing) |
| Virtual try-on | No reliable verified free generative image service selected | Research separately, keep feature honestly disabled until verified |

Current endpoint paths: `https://api.groq.com/openai/v1/chat/completions` and `https://openrouter.ai/api/v1/chat/completions`. Both use OpenAI-compatible chat completions in the baseline. Browser uses `fetch` with an abort timeout and in-memory keys; native bridge uses allowlisted endpoints, HTTPS, no redirects, request/response size limits and timeouts. API request code is in `aiRequest`, image extraction in `analyzeImage`, outfit generation in `generateAI`; `MainActivity.java` enforces the model allowlist. Provider selection is manual/explicit, not an automatic fallback to paid services. 429 should offer retry later/local mode. For 401/403/model removed, show clear instructions rather than retry indefinitely. Do not promise exact quotas or charge-free usage if the owner's account enables billing.

### Structured outputs and data minimization

- Vision prompt requests JSON only with name, category, color, secondaryColors, material, pattern, style, season, formality, occasions, brand; unknown fields empty; category enum restricted. Validate response, bound text lengths, require usable name, preserve originals and show suggestions editable. Request explicit consent before transmitting a garment photo. If network/AI fails, save a local draft and allow manual editing.
- Styling prompt requests at most 3 `outfits` objects with `name`, `itemIds`, `reason` (JSON). Send only eligible wardrobe metadata and requested preferences; baseline metadata capped at 200 records. No garment/personal image bytes in text requests. Enforce valid IDs, core slot composition, includes/excludes and current status independently of the model. Recheck upon actual wear; don't let AI change data automatically. Handle invalid/malformed, empty or unsafe output by local fallback. Evaluate performance with larger wardrobes and selection filters rather than sending everything indiscriminately.
- Chat is optional and advisory. Add specific item/outfit context, honor actual wardrobe and user preferences; provide save/modify as explicit UI actions. Voice remains future work.
- Real outfit photos are never automatically sent by clothing-analysis or text-generation features. Future virtual try-on needs explicit informed consent for selected photo and outfit, an honest provider/status display, approximate image labeling and local deletion/export controls.
- User can provide their own key via Profile -> AI settings. Never ask to paste a credential into Codex, a chat message, `.env` committed to Git, a test fixture or a screenshot. For developer live tests, use an owner-approved local secret method and redact all output. Verify live usage only when the owner chooses to configure a free account.

## 11. What exists versus what remains unfinished

This is a working first version, not a production release and not a fully validated native app. Interpret the following as baseline claims and test evidence, not a guarantee every detailed screen requirement is implemented.

| Area | v0.1.0 status / verification |
|---|---|
| Onboarding / sample wardrobe | Local setup and opt-in demo implemented; browser-tested. Detailed optional onboarding/profile fields may be incomplete. |
| Today / wardrobe / search / manual edit | Implemented; browser smoke test passed. Daily recommendation, direct wear, search, status, edit and add. |
| Batch image input and metadata review | Implemented, including manual review/partial save; browser-tested with local image fixtures. Live vision inference not tested. |
| Availability / wear history | Implemented approved Ready/Worn logic; domain + browser tests passed. |
| Outfit builder / saved outfits | Implemented independent slots and save; extended browser test passed. Recheck all edit/duplicate/replace/related flows on device. |
| Planner | Week/month, dates and local plan creation implemented; browser-tested date and occasion. Verify full calendar and returning from all selection flows. |
| Real outfit photos | Attach/view/move/remove implemented; attach and move browser-tested with a small image fixture. Real user photo scale, native picker, restart persistence and full export/import need tests. |
| Wear history / feedback | Implemented baseline; voice not implemented. Broader field/UX audit required. |
| JSON / YAML | JSON export/import, stable ID merge and YAML subset implemented; domain/browser tests passed, schema and conflict corner cases still need audit. |
| AI text / vision | Request integration and validation present; one mocked structured text response passed browser test. No live Groq/OpenRouter credential or inference test completed. |
| Virtual try-on | Honest unsupported screen; no generated try-on output. |
| Weather | Manual location/temperature and preferences; no automatic weather fetching. |
| Native camera / voice / notifications | Not implemented; gallery/file picker bridge exists but no actual-device validation. |
| Personal profile photo / settings | Full photo management, detailed notification/privacy/storage/backup settings, theme, language/localization not complete. |
| Android packaging | Gradle source and CI workflow included; no compiled APK or Gradle wrapper JAR included. Java/Android build and install not verified. |
| Persistence / security | Storage code and native secure-key code present. Browser harness had opaque origin and could not validate data after real navigation/restart. Android Keystore, export/picker, origin controls and storage need native validation. |
| Visual quality | Selected two light concepts and implemented Today/Wardrobe screenshots. Do not confuse mockups with production views; remaining screens need device UX review. |

Previous limitations: original authoring environment had no Android SDK and outbound DNS/downloads were blocked; browser administrator policy blocked normal `file://` and localhost navigation. The two browser suites used `page.set_content()` with bundled HTML, so state tests verify in-memory interaction, not persistence across actual restarts. Full Figma screenshot QA was not completed. No actual APK, live API response, Play Store release or production security review exists in this baseline. The handoff did not modify the v0.1.0 app code; it adds context files and design references.

## 12. Exact build and testing instructions

### First steps in Codex / local development

Extract the handoff ZIP. Open `AI-Wardrobe/` as the working directory. If desired, initialize a new private Git repository; the archive contains source, not a preconfigured remote. Do not publish owner data, photos or keys. Establish a clean baseline commit if using Git, then make small scoped commits. No repository remote URL was supplied; ask only if publishing/pushing is explicitly requested.

```sh
# From AI-Wardrobe/
python build_web.py
node --test tests/core.test.cjs
```

On Windows use `py -3 build_web.py` if `python` is not on PATH. Open `app/src/main/assets/index.html` in Chrome/Edge to try the application. If local-file storage is restricted, use a stable localhost origin:

```sh
python -m http.server 8080 --directory app/src/main/assets
```

Then open http://localhost:8080/index.html. Always use the same origin when testing persistence. Choose **Explore with sample wardrobe** for demo workflows or **Get started** to start empty. Never assume sample data is the owner's data. Regenerate `index.html` whenever changing CSS/template/core/app/demo modules. Do not hand-edit only the generated HTML. If browser preview is redistributed, keep it in sync with the source.

### Browser integration tests

Use Python with Playwright and a compatible Chromium install. For a machine that permits downloads, typical setup is:

```sh
python -m pip install playwright
python -m playwright install chromium
```

Baseline test scripts are not portable as written: both hardcode `/usr/bin/chromium` as `executable_path`, and `browser_test.py` writes screenshots to `/mnt/data/`. Before running on Windows/another OS, change them to use the Playwright-managed browser (or configurable installed path) and repo-relative configurable output directory. Preserve the test coverage. Run:

```sh
python tests/browser_test.py
python tests/extended_browser_test.py
```

Do not report persistence verified merely because the tests inspect `state`; add a real-origin test that reloads the browser and recovers records, photos, drafts, plans, wear history and settings. Add negative/edge tests and test with actual image sizes, no network, empty wardrobe, imported data conflicts, invalid AI output, and varied viewport sizes. Do not make tests require paid providers or real secrets by default.

### Native Android build and install (first release gate)

Install Android Studio or SDK command-line tools, JDK 17, SDK platform 35, build-tools 35.0.0 and Gradle 8.9. Open the extracted project folder; sync Gradle. Verify AGP/Gradle/JDK compatibility and official Android requirements before updating SDK/target values. Use the existing tooling first, unless current release policy requires change.

```sh
python build_web.py
node --test tests/core.test.cjs
# Gradle 8.9 on PATH, Android SDK configured
# The archive has no Gradle wrapper JAR; use installed Gradle initially.
gradle --no-daemon :app:assembleDebug
```

Expected debug APK: `app/build/outputs/apk/debug/app-debug.apk`. In Android Studio use Build > Build App Bundle(s) / APK(s) > Build APK(s), or run on a device/emulator. Enable USB debugging for direct device tests if owner chooses. With SDK/platform-tools available:

```sh
adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

If signing mismatch requires uninstall, warn first and export existing data before any uninstall. Add a reproducible Gradle wrapper using trusted tooling and commit wrapper configuration/JAR when verified, rather than assuming the wrapper already exists. Debug signing is for personal testing; release signing, app store policy, target SDK compliance and distribution are later decisions.

### Existing GitHub Actions alternative

If a local SDK is unavailable, the owner can create a private GitHub repository and upload the project. `.github/workflows/android.yml` uses `actions/checkout@v4`, `actions/setup-java@v4`, `android-actions/setup-android@v3`, `sdkmanager` for platform 35/build-tools 35.0.0, `gradle/actions/setup-gradle@v4` with Gradle 8.9, regenerates HTML, runs Node domain tests, runs `:app:assembleDebug`, uploads artifact `ai-wardrobe-debug-apk`. Trigger on `main` pushes or manual dispatch. Download APK artifact from Actions; install on phone. No key is required for APK compilation; hosted runner allowances depend on the user's account. CI is provided but has not been run successfully in this project context. Do not claim an APK exists before a green build and actual artifact.

### Test evidence at handoff

Original `tests/core-test-results.txt`: 12/12 domain tests passed. Fresh `docs/verification/domain-recheck.txt`: 12/12 domain tests passed again from the unpacked source archive. They cover Ready outranking Worn/unavailable exclusion, all status rules, wear and last-worn, rejection of unavailable outfit wear, individual wear statuses, future plans with unavailable clothes, rejecting invented/unavailable AI IDs, export/YAML round-trip, stable-ID merge/conflicts, import rejection of invalid states/references, preservation of images in metadata-only imports, and include/exclude preferences.

Original `tests/browser-test-results.txt` and prior execution output: 2 browser suites passed. Main smoke suite: sample onboarding, direct wear, wardrobe search/status/edit/manual add, photo attach/gallery, plan date/occasion, JSON export/import, mobile width and no uncaught JS errors. Extended suite: independent builder slots, save, attach/move photo, partial batch save, mocked free-tier text request and JSON validation, YAML round-trip. Browser suites were not rerun during the handoff packaging. No live inference, actual native build or device test is represented by these results.

## 13. Development roadmap and release gates

Treat the priorities below as a recommended engineering sequence, not a request to implement everything in one unreviewable change. Keep each iteration independently runnable and testable. Prioritize high-frequency workflows over advanced AI. Fix concrete defects found by inspection/test; do not introduce unnecessary architecture or features. The owner wants to approve meaningful UI/product choices, not manage routine technical fixes.

### P0 - Get a reliable installable Android baseline (next milestone)

1. **Reproducible build.** Inspect existing source/CI, install or use available SDK/JDK/Gradle; run the baseline tests and APK build. Resolve build warnings/errors that actually matter; introduce a verified Gradle wrapper, portable test paths and a documented build/test process. If the machine cannot build, give exact blocker and use owner-authorized CI; do not claim success or invent an APK. Target a debug APK installable on a real Android phone.
2. **Native smoke tests and data integrity.** Install on Android device/emulator. Verify cold launch, back gesture, screen insets/status bars, keyboard, device rotation/lifecycle, gallery/document picker (one/many/cancel), image compression, JSON/YAML save/import, IndexedDB persistence after force-stop/reopen and an in-place app update. Test missing/corrupt/oversized files, low storage and canceled actions. Verify encrypted key storage, clear-key behavior, no key in exports/logs, no remote privileged WebView navigation. Make persistence failures explicit and avoid claiming changes were saved if not persisted. Export a backup before destructive operations.
3. **High-frequency UX fixes.** Exercise all primary and secondary paths in section 8 with actual distinct garment/outfit/date records, not generic sample screens. Fix incorrect context propagation, dead controls, back/draft retention, stale status/recommendation, duplicate actions, and invalid planner return paths. Check empty/partial wardrobe, available and unavailable clothes, Worn ranking, offline mode, feedback optionality and no redundant Today sections. Make photo attach/reattach accessible from wear and outfit detail; verify actual photos and export round-trip.
4. **Import and deletion safety.** Inspect `validateImport`, `applyImport`, `removeItem`, `safeImage`, YAML parser, image and history references. Test malformed and malicious inputs, invalid real dates, duplicates, type limits, conflicts, references after final conflict selections, storage capacity and records with missing fields. Prevent unintended cascade deletion, data loss or dangling references. Review explicit deletion UX, history preservation and backup/rollback. Changes to schema require a tested migration from version 1. Do not label every concern as a confirmed bug without reproducing it.
5. **Visual and accessibility QA.** Compare real Today/Wardrobe with approved concepts but follow latest simplicity rule. Verify other screens use a consistent hierarchy, bottom nav, buttons and status styling. Test a small Android screen, larger phones, text scaling, screen-reader labels, focus, contrast, actual target size and no clipped/offscreen controls. Use screenshots of implemented UI for owner review only when meaningful. Prefer efficient scannable layouts and a short wear flow.
6. **Regression tests.** Preserve 12/12 domain tests; make both browser tests portable and runnable; add tests for real-origin persistence, negative AI responses, malformed imports, duplicate/stale IDs, context, photo moves and edge cases. Add native instrumentation or a documented reproducible device smoke test. Record exact commands, actual outputs and unresolved blockers.

**P0 definition of done:** successful debug APK build and install, core workflows operate offline and survive restart/update, no known critical data-loss/privacy issue, all relevant tests pass, high-frequency UX reviewed on device. If the device is unavailable, mark this gate incomplete and deliver the strongest verified build/test evidence; do not call it production ready.

### P1 - Complete ordinary daily use and real online AI

- Complete garment metadata, category/search/filter and laundry workflows where the MVP is missing original requirements. Add direct camera capture with minimal permission and safe cancel/return. Improve batch progress, cancel/resume/retry, optional category, confirmed vs suggested fields, multiple images per garment and partial saves. Audit all optional feedback fields and wear history.
- Improve Today/replacement and local recommendation quality using actual wardrobe, preferences, temperature and wear recency. Respect Worn eligibility and Ready preference. Make saved outfits and contextual Build/Plan actions easy to find without a redundant Quick Actions block. Test realistic wardrobe sizes and alternative variety.
- Finish planner date/occasion/context, quick week reuse and availability warnings. Support actual chosen dates and date boundaries. Integrate optional current/forecast weather only after verifying a free API and privacy/region conditions. Manual location and temperature remain available; no location permission or network is mandatory. Use cached data and indicate stale/unavailable forecasts.
- Complete and test real personal outfit photo flow with large real image fixtures that are safe to use, multiple attachments, photo move/removal, backup/import, app restart and clear distinction from synthetic try-on. Measure image/database performance; improve thumbnails/storage only if needed. Do not introduce remote storage.
- Verify current free Groq and OpenRouter text/vision configurations in official docs and with an owner-configured free key. Test 401/403/429/timeouts/no free route/model removal/malformed output/offline. Confirm requests contain only necessary data and user-consented garment images, not real personal photos. Do not burn credits or require an API key for test suites; use mocked responses for CI and small opted-in live tests. If selected model no longer free/available, propose verified free alternative, update both JS and native allowlist and retain manual/local fallback.
- Harden actual AI result validation and explain limitations. Keep model/provider configurable only within reviewed free-only allowlists, do not enable chargeable fallback. Improve contextual chat if useful after basic recommendation works well.

**P1 definition of done:** practical daily-use release with complete high-frequency wardrobe/planner/real-photo flows, reliable offline baseline, confirmed free-tier online text/vision behavior (or honestly disabled optional AI), and adequate persistence/UX/error coverage.

### P2 - Secondary features and polish

- Full optional onboarding/profile photo, styling context and measurement editing; review permission and photo storage.
- Optional text/voice notes or stylist voice input using Android capabilities where free and privacy-appropriate; no compulsory cloud transcription. Optional notifications for planner/laundry only if useful, opt-in and respecting Android permission settings. Language/localization, optional theme settings, privacy controls, image-storage controls, backup/restore UI, About; keep selected light theme as default.
- Virtual try-on only after a real free, usable and privacy-compatible generation path is verified. Research constraints, input/output size, actual visual quality, local/offline alternative and data retention. Get owner approval for any paid requirement or material data transfer change. Provide consent, selection, cancellation/progress/retry, original-vs-generated comparison and explicit save/share. Never generate or label fake previews as actual personal try-on results. Keep secondary feature discoverable but not dominant.
- Performance tuning and production readiness: large-wardrobe benchmarks, storage migration if justified, crash/restore tests, security review, production signing/release distribution if owner requests it, accessibility/visual refinements across all screens. Do not assume a public store launch or backend.

## 14. High-priority acceptance test matrix for Codex

Use this to plan regression tests and a real device QA checklist. Tests may combine multiple interactions. Mark separately: automated domain, browser UI, native device, live provider; do not conflate them.

| ID | Given / When | Expected result |
|---|---|---|
| AC01 | Fresh install, airplane mode; skip optional onboarding | Usable empty Today, add/import affordance, no account/key/network required. |
| AC02 | Populate a small wardrobe with Ready, Worn and unavailable items | Local recommendation uses real IDs; Ready preferred, Worn eligible, other states never recommended; missing core slots yield recovery UI. |
| AC03 | Tap Wear on Today, confirm or override individual status | Wear event stored with actual date and outfit/items, status/lastWorn updated, no duplicate accidental record, optional feedback, Today still usable. |
| AC04 | Mark item Worn then Dirty, try another outfit; reopen old saved outfit | Worn eligible at lower priority; Dirty excluded immediately; old outfit cannot be worn while containing unavailable or deleted item. |
| AC05 | Replace a Top from a recommendation, pick a different garment | Correct slot and garment, preview reflects selected item, other slots unchanged, saved/worn composition matches preview. |
| AC06 | Search/filter/sort and select different category/item | Results and details match actual selected records; clearing filters works; no misleading generic details; return preserves search/category as appropriate. |
| AC07 | Add one item manually while offline, edit all supported fields/images | New stable ID, valid category/status, edits persisted; no AI needed; cancel does not overwrite existing record. |
| AC08 | Select several clothing photos; simulate mixed success/failure/offline | Local drafts created; suggested metadata editable; bulk save valid items; failures remain retryable; no duplicate or lost photos. |
| AC09 | Build and save outfit using distinct Top/Bottom/Shoes and optional slots | Independent correct selections; edit/duplicate/remove operates on intended outfit; shared item IDs, not duplicate clothes. |
| AC10 | Pick a future date and generate/build/choose saved outfit | Date/occasion/notes retained through navigation; plan saved for exact date; unavailable items permitted with clear warning; revalidate actual wear. |
| AC11 | Navigate week/month across month/year boundaries, including empty days | Correct date/weekday and plan display, change/remove/reuse affects intended day only. |
| AC12 | Upload one or multiple real photos to a saved outfit; view gallery and move one | Correct source/target association, no duplicate/lost photo; removing an attachment does not delete unrelated wardrobe/outfits; stays local. |
| AC13 | Force-stop/reload after adding/editing garments, photos, plans and drafts | All committed records reappear on same origin/app installation; no hidden storage reset; graceful recovery on storage failure. |
| AC14 | Export JSON with/without images, edit metadata externally, import | Readable file, stable IDs, preview actual new/changed/unchanged, conflict choices honored, no deletion of omitted records, existing images preserved in metadata-only merge. |
| AC15 | Invalid schema/JSON/YAML/IDs/status/reference, huge input or cancel | No mutation before valid confirmation; clear error, retry/cancel, no unsafe rendering; original data retained. |
| AC16 | AI disabled/no key/offline/free quota exhausted or provider error | Local recommendations/manual management continue; no paid fallback; clear recoverable message. |
| AC17 | Mock AI with invented ID, unavailable item, wrong slots or missing include/avoid preferences | Reject invalid output independently of prompt; show valid options or local fallback. No unsolicited state mutation. |
| AC18 | Garment photo analysis without explicit consent, then consent | No image sent until explicit action; only intended clothing photo sent; suggestions reviewed before saving. Real outfit photos excluded from text/vision by default. |
| AC19 | Configure key, restart app, use then clear it; export and inspect logs/state | Android encryption works, no plaintext key in general storage/exports/logs, clear actually removes access; browser key session-only. |
| AC20 | Real device Back/keyboard/picker cancel and tiny/large viewport | Predictable back behavior, context/drafts retained where appropriate; no trapped flow, content overlap or inaccessible primary actions. |
| AC21 | Delete clothing/outfit or reset data with dependencies | Explicit impact/confirmation, no accidental cascades or dangling references, protect history/photos as designed; backup before destructive reset. |
| AC22 | Try-on not configured or provider fails | Honest unavailable/error state, original photos/outfits remain, real photo attachment usable; no fake generated output. |

## 15. What the owner still needs to approve (only when necessary)

No original product decision is outstanding. The owner selected the light design and approved Wardrobe style, simplicity, direct wear, Worn eligibility, batch behavior, planner rules, import semantics, local privacy and prioritization. They also requested real outfit photo attachment and free LLM APIs. Do not ask the same questions again. Routine UI consistency, bug fixes, test improvements, error handling and context preservation are engineering responsibilities.

Ask for a decision only when necessary: a significant visual direction change away from the selected theme, new feature/scope beyond requirements, a materially different architecture or storage migration affecting the user's data, public release/distribution/signing strategy, a privacy-sensitive new transfer of personal information, or any non-free service. For testing online AI, the owner can provide a free account/key in the app, but the development of all offline functions should proceed without credentials. Do not expose secrets in conversation.

## 16. Suggested first Codex prompt (copy/paste)

```text
Continue development of my existing AI Wardrobe Android project. Read AGENTS.md,
PROJECT_CONTEXT.md and README.md in full, then inspect docs/product/ORIGINAL_PRODUCT_BRIEF.md,
docs/design/ and the source/test files. The later approved decisions in PROJECT_CONTEXT.md
supersede any contradictory original wireframe rules. Use the approved cream/olive light UI,
keep it simple, and do not add a redundant Quick Actions section. Preserve Ready/Worn
eligibility, local-first data, real outfit-photo attachment/reattachment, safe JSON/YAML
round-trips, and free-only optional AI.

Do not rebuild from scratch. First establish the v0.1.0 baseline: inspect the current repo,
regenerate the web bundle, run the domain and applicable browser tests, check actual Android
SDK/JDK/Gradle availability, and build a debug APK. Fix actual blockers and test portability.
Then follow the P0 roadmap in PROJECT_CONTEXT.md, focusing on device validation, persistence,
core user journeys, data safety and privacy before secondary features. Make small verified
changes. If a real device, SDK or live free API key is unavailable, explain the exact blocker
and keep progressing on testable work; never claim unexecuted tests passed. Do not ask me to
reapprove decisions already recorded. Do not commit or ask me to paste API keys into chat.
Only request approval for material new product, design, privacy, cost or architecture choices.
Report what changed, files, tests/commands and remaining tasks. Keep the context and README
up to date as you continue.
```

## 17. Handoff maintenance

As Codex implements work, keep approved requirements distinct from current completion status. Maintain a short changelog/progress record with date, version/commit, milestone, changed files, tests actually run, known blockers and new decisions. Update this context only where behavior or approvals change; retain the original brief and chosen design references as historical evidence. A screenshot, working browser mockup, Figma navigation link, mocked API result and native-device test are different types of evidence. Report them accurately.

The complete project bundle is intended to eliminate the need for Codex to retrieve this chat or recreate the application. Figma requires the owner's access; local reference images and the original brief are included so development is not dependent on Figma MCP availability. Current commands and completion evidence take precedence over historical setup limitations above; use the included wrapper and portable tests documented in README.
