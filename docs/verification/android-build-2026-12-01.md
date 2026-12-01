# Android build evidence - 1 December 2026

## Current cloud verification

[Run 46658313392](https://github.com/behniafb/ai-wardrobe/actions/runs/46658313392)
passed on source commit `293b5d1c79c2eacaa0d3763b9df6e01e07583ffd`:

- JDK 17, Gradle 8.9, AGP 8.7.3, SDK 35 / Build Tools 35.0.0.
- Wrapper validation, generated-bundle consistency, 22 domain tests and all three browser suites.
- `:app:assembleDebug` and `:app:lintDebug`, with no lint errors.
- APK Signature Scheme v2 verification, package `com.aiwardrobe.app`, version `0.1.0` / code `1`, minSdk 26 and targetSdk 34.
- Both downloaded artifact archive digests matched GitHub metadata. The APK digest matched the CI report, and `assets/index.html` matched the source commit byte for byte.

APK SHA-256:

```text
946aca8ce9061e2e253756809e37aa890ada3e08a1b171ee110c30dc397ecf7d
```

The APK is available as `ai-wardrobe-debug-apk` in that run, retained through
15 December 2026. A local copy is in ignored verification storage under
`.verification/ci/run-46658313392/ai-wardrobe-debug-apk/app-debug.apk`.
It is a debug-signed test build. No APK installation or device test was performed;
P0's full Android release gate remains incomplete. The earlier local failures
below are historical and are superseded by this successful cloud build.

## Environment and actual commands

- The supplied folder has no Git repository or remote.
- Windows PATH resolves Java/Javac 11. JDK 21.0.5 is also installed at
  `C:\Program Files\Java\jdk-21`; no JDK 17 was found in the inspected locations.
- `gradle`, `sdkmanager`, `adb` and `gh` were absent from PATH; the standard
  Android SDK locations inspected were absent.
- Ubuntu WSL was also checked: only Java 8 JVM directories were found, with no
  Gradle, SDK manager or adb. WSL warned that C: had insufficient space for its
  swap file. No SDK installation or disk cleanup was attempted.
- The initial `gradle --no-daemon :app:assembleDebug` failed because Gradle was
  not installed. This missing launcher is addressed by the supplied wrapper.

The following actually succeeded after downloading Gradle into the ignored
workspace-local cache:

```powershell
$env:JAVA_HOME='C:\Program Files\Java\jdk-21'
$env:GRADLE_USER_HOME=Join-Path $PWD '.gradle-user-home'
.\gradlew.bat --version
```

Observed: Gradle **8.9**, revision
`d536ef36a19186ccc596d8817123e5445f30fef8`, launcher JVM **21.0.5**, Windows 10.
CI continues to use the handoff's recommended JDK 17.

The actual APK attempt was:

```powershell
.\gradlew.bat --no-daemon :app:assembleDebug
```

Result: **BUILD FAILED in 2m 38s**, before Android compilation:

```text
Plugin [id: 'com.android.application', version: '8.7.3', apply: false]
was not found in any of the following sources:
- Gradle Core Plugins
- Included Builds
- Plugin Repositories (could not resolve plugin artifact
  'com.android.application:com.android.application.gradle.plugin:8.7.3')
Searched: Google, MavenRepo, Gradle Central Plugin Repository
```

Separate Python HTTPS probes returned HTTP 200 for both official Google Maven
AGP 8.7.3 marker and plugin POMs. The artifact exists; the precise cause of the
JVM's resolution failure was not established. A JVM network/proxy issue is a
hypothesis, not a confirmed diagnosis. An Android SDK is also absent, so fixing
artifact resolution alone would not complete a local build.

## Trusted wrapper provenance

The wrapper JAR and scripts came from the official Gradle GitHub `v8.9.0` tag.
The JAR's SHA-256 was compared to the independently downloaded
[official wrapper checksum](https://services.gradle.org/distributions/gradle-8.9-wrapper.jar.sha256):

```text
498495120a03b9a6ab5d155f5de3c8f0d986a449153702fb80fc80e134484f17
```

`gradle-wrapper.properties` pins the Gradle 8.9 distribution to its
[official SHA-256](https://services.gradle.org/distributions/gradle-8.9-bin.zip.sha256):

```text
d725d707bfabd4dfdc958c624003b3c80accc03f7037b5122c4b1d0ef15cecab
```

The successful wrapper execution exercised that download and checksum check.
[Android's AGP 8.7 compatibility table](https://developer.android.com/build/releases/agp-8-7-0-release-notes)
confirms Gradle 8.9, JDK 17 and compile SDK support up to API 35. No SDK/target/AGP
upgrade was introduced. Build Tools 35.0.0 is now explicit, matching the handoff
and CI installation.

## Historical fallback setup and remaining verification

`.github/workflows/android.yml` now uses the verified wrapper with JDK 17,
Node 22 and Python 3.12. It runs domain tests, portable browser suites and
real-origin persistence tests before Android build/lint, and publishes APK and
verification artifacts. This workflow has not been run on GitHub in this
iteration; no private repository URL or GitHub connection was available.

Native credential save/clear now check disk commit results and report failure
instead of claiming success when Android preferences fail to persist. This
change has source review only; it has not been compiled or exercised on Android.

Follow [ANDROID_SMOKE_TEST.md](ANDROID_SMOKE_TEST.md) after a successful APK
build. Installation, picker/export, native WebView persistence, Keystore,
force-stop/reopen, in-place update and live free-provider behavior remain
unverified. Different ephemeral GitHub debug signing identities can prevent
in-place updates: never uninstall or clear real app data to resolve that without
an explicit backup and owner decision.
