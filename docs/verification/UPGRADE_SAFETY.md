# Existing installations and upgrade safety

## Current signing limitation

The owner reports an existing phone installation with real photos and records.
Do not uninstall it, clear its storage or replace it with sample data.

The earlier GitHub-hosted debug APK used a runner-generated debug signing key.
That private keystore was not retained. The documented run 46658313392 certificate fingerprint is
`eff97773a45a6807fe6f785b41d6c0411e2119411592687d751c4a291344c85f`.
An APK/certificate cannot recreate its private signing key. A subsequent hosted
debug build normally has a different signer and cannot update that installation.
Compilation success does not make such an APK a safe in-place upgrade.

The current source keeps `com.aiwardrobe.app` and increases versionCode to 2;
its debug artifact is for isolated testing until the installed signer is matched
or the owner approves a separate preview installation. A signing mismatch should
be allowed to fail; never work around it by uninstalling the owner's app.

The verified v0.2.0 run 47080495203 has certificate SHA256
`6d054ced7de6ca2daffc2286772ae952320e8fc8cac9b5f942796bfb70323bc7`,
which differs from the earlier documented artifact. Both APKs were verified
locally; the phone's installed package has not been inspected directly.

## Data compatibility in this iteration

- Schema version 1, IndexedDB database/store/key, localStorage fallback key and
  Android asset origin are unchanged. Existing clothing IDs and outfit, plan,
  wear-history and real-photo references are preserved.
- Optional `originalImages` retains the source when a cutout is accepted. Full
  exports include originals; metadata-only imports preserve existing images.
- Optional local `photoAnalysis` saves queued work and unapproved proposals.
  Reopening pauses it. Standard/recovery exports omit queue internals and AI
  credentials; recovery includes pending garment drafts and their photos.
- Saved inventory is changed only by explicit per-field/image approval.
  Unknown values do not erase details. Concurrent edits are protected.
- No destructive migration, automatic reset, record replacement or sample-data
  insertion is part of startup or upgrade.

## Before any installation/transfer

1. In the installed app, Profile → Data management → Export JSON with local
   photos included. Save the file outside the app; retain the old APK as well.
2. For pending drafts on v0.1.0, use Application settings → Reset all local data
   only to open its backup prompt → Export recovery backup. Save the backup,
   then **cancel the final reset confirmation**. Do not confirm reset.
   v0.2.0 exposes Full recovery backup directly in Data management.
3. Validate a copy of the JSON in an isolated test/preview app, check counts,
   originals/photos, outfits, plans and history. Never use public GitHub or chat
   to transfer the owner's backup.
4. An in-place update requires the same package and signing identity plus a
   higher versionCode. Test cold restart and update with synthetic data before
   claiming native preservation. Browser reload tests establish schema/storage
   compatibility, not Android package-manager behavior.

If the original private signer is unavailable, the safe proposed alternative is
an **owner-approved, separately named preview app** installed alongside the old
one, followed by local import/preview/confirmation of the full recovery backup.
The old installation stays intact until verification. This changes application
identity and needs the owner's decision; it has not been applied in this branch.

Future distributed builds need one retained signing key, backed up securely by
the owner and supplied through repository-scoped CI secrets when authorized.
Never commit a keystore, put its password in workflow source/logs, or generate
a new signing identity for every distributed upgrade. Production/release signing
and public distribution remain separate decisions.
