# Development and GitFlow

The public upstream is https://github.com/behniafb/ai-wardrobe. Read `AGENTS.md`
and `PROJECT_CONTEXT.md` before changing the product. This is a local-first Android
app; tests and builds use synthetic data without API credentials.

## Branches and versions

- `main` holds the release baseline. A commit on `main` is not proof of device
  validation; release readiness is documented separately.
- `develop` integrates reviewed development work.
- Create `feature/<topic>` from `develop`; merge through a pull request to
  `develop` after the checks pass. Preserve a clear merge boundary (`--no-ff`).
- Create `release/<version>` from `develop` only when preparing a tested release.
  Merge it to both `main` and `develop`, then tag `main` with `v<version>`.
- Create `hotfix/<topic>` from `main` for an urgent released-app fix; after testing,
  merge it to `main` and `develop` and tag the corrected release.
- Keep commits small and descriptive. Do not force-push shared branches, rewrite
  published history or delete branches with unmerged work.

The Preview development iteration uses `0.4.0` / versionCode `4`.
No release tag is warranted until its build and relevant installation/device
gates pass. For a release, update Android `versionName`, monotonically increase
`versionCode`, and update the displayed app version and release notes together.
Debug builds and APK artifacts are test builds, not production releases.

## Required checks

```sh
python build_web.py
node --test tests/core.test.cjs tests/analysis.test.cjs tests/styling.test.cjs tests/weather.test.cjs
python tests/vendor_integrity_test.py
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
bash ./gradlew --no-daemon :app:assemblePreview :app:lintPreview
```

Windows uses `.\gradlew.bat` instead of `bash ./gradlew`. Use JDK 17, SDK 35
and Build Tools 35.0.0. The GitHub workflow builds the APK without local SDK setup.
Inspect the diff and `git diff --cached` before committing. After regenerating the
bundle, `git diff --exit-code -- app/src/main/assets/index.html` must pass when no
source change is expected. Follow `docs/verification/ANDROID_SMOKE_TEST.md` for
native checks; browser tests do not establish native installation/persistence.

The owner approved a side-by-side Preview package, `com.aiwardrobe.app.preview`.
CI uploads unsigned candidates and verification reports. Verify archives/source
with `scripts/verify_preview.py`, then sign locally with `scripts/sign_preview.py`.
The retained private signer stays in ignored `.signing/`; only its public SHA256
certificate pin is committed. Never create a replacement signer for a missing
key, and never distribute runner-generated debug signatures as updates.

## Public repository hygiene

Only commit reviewed source, synthetic fixtures, build configuration and public
documentation. Keep credentials, signing keys, personal photos, user exports,
private design URLs and local caches out of commits and artifacts. Enter optional
AI keys only in the app. Use a repository-local GitHub no-reply commit email.
Illustrative design mockups and opt-in sample garments are not owner wardrobe data.

GitHub Actions should use read-only repository permissions, pinned action commits,
ordinary unprivileged pull-request checks and short-lived artifacts. Maintain
action pins with reviewed updates. Protect `main` and `develop` with required pull
requests and the `build` check when repository settings are available. Do not
enable paid services or publish releases as part of ordinary CI.

No open-source license has been selected by the owner. Public visibility alone
does not grant a license; adding a license is a separate owner decision.
