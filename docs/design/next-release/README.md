# Next release interactive UI review

This is a separate design prototype, not an update to the Android application.
It uses the approved light theme and illustrative garment crops from the existing
demo. It contains no owner photos, credentials, personal exports or live APIs.

Open `index.html` directly in a modern browser, or serve this folder:

```powershell
python -m http.server 8090 --directory docs/design/next-release
```

Visit `http://localhost:8090`. Choose any of the 18 screens from the review panel,
then follow the controls inside the phone. On narrow screens the selector becomes
a dropdown. The phone body scrolls independently.

Implemented review interactions include preset/custom tags, fit and size,
fullscreen image zoom, same-slot replacement and a new variation, saving an outfit
with no name, dated photo capture without an outfit, later matching or creating an
outfit, and one-garment try-on consent/queue/quota/result layouts.

All weather is illustrative. File pickers use sample garment layouts; no real
files are requested. Person and generated result areas are labeled placeholders.
Try-on and naming AI never call a service or generate an image. Review-only
controls outside the phone expose quota and result states.

Only `ai-wardrobe-design-review-v1` is used in localStorage. Reset demo clears this
prototype's data by replacing that key; application keys are not read or modified.
Demo storage failure is reported. The design works without persistence if browser
restrictions prevent localStorage access.

To run focused browser verification with the repository's existing Playwright:

```powershell
$env:PYTHONPATH = '.tools/python'
python docs/design/next-release/test_review.py
```

Screenshots are written to ignored `.verification/design-review/screenshots/`.
Application implementation remains subject to review of these screens.
To package the whole review as one offline HTML file with embedded images:

```powershell
python docs/design/next-release/build_review.py
```

The generated delivery is ignored at
`.verification/design-review/AI-Wardrobe-UI-review.html`; it needs no server or
adjacent files. The separate HTML/CSS/JS remain the editable source of truth.
