# Preview installation and retained signing

## Owner-confirmed recovery

On 4 December 2026 the owner reported that 0.2.0 required uninstall/reinstall
because its debug signer differed, and that importing the saved backup restored
their records/photos. Restart preserved everything; no drafts were pending.
They re-entered their Groq key. This confirms their recovery/import experience,
not an in-place Android update.

The earlier CI private debug keys were not retained. The verified 0.2.0 artifact's
certificate was `6d054ced7de6ca2daffc2286772ae952320e8fc8cac9b5f942796bfb70323bc7`.
Do not try to replace that installation with a differently signed APK.

## Approved route: keep 0.2.0 alongside Preview

The owner approved a separate application and one retained signing identity.
Preview uses:

- Label: **AI Wardrobe Preview**
- Package: `com.aiwardrobe.app.preview`
- Version: `0.3.0`, versionCode `3`
- Certificate SHA256:
  `ec4b73f341e3298202d1e04f602db6999c70084d48232599370a19ede0ea9961`
- Public pin: `app/preview-signing.sha256`

Its separate Android identity keeps the installed 0.2.0 app and its private
database/keys intact. The UI/database schema, stable clothing IDs, original
photos, plans, outfits and history remain compatible for explicit backup import.
No destructive data migration or reset is part of startup.

1. In 0.2.0, use **Profile → Data management → Full recovery backup**. Save the
   JSON outside the app; retain the earlier backup as well.
2. Install only the verified, locally signed Preview delivery APK. GitHub's
   `ai-wardrobe-preview-unsigned` artifact is a build candidate, not an installer.
3. Open **AI Wardrobe Preview**, choose Import existing data, select the private
   recovery JSON, review counts and confirm. Do not upload backups/photos to GitHub
   or chat.
4. Compare clothing/outfit/photo/history counts with 0.2.0. Open several original
   and processed photos, then force-stop/reopen Preview and verify persistence.
5. Re-enter optional AI credentials in Preview; they are intentionally absent
   from exports. Choose a weather city explicitly. Imported city metadata does
   not enable requests without **Enable weather for this city**.
6. Keep 0.2.0 intact while testing Preview. Records are separate after import;
   subsequent edits in one application do not synchronize to the other.

Old (کهنه) is supported by Preview and retained in v1 exports. Older versions
reject that status rather than silently convert it. Keep the pre-Preview backup.

## Future updates and key backup

Future Preview APKs must use the same package and pinned certificate with a
higher versionCode. They should update the Preview installation without a fresh
import; an actual signed Android update remains a device-test gate.

Actions performs tests/build/lint and produces an unsigned, aligned candidate.
After archive/source/tool verification with `scripts/verify_preview.py`,
`scripts/sign_preview.py` signs locally. It checks the public pin, verifies the
APK signature and confirms packaged files are identical to the tested candidate.
It refuses missing/mismatched retained keys. No private signing key/password is
committed, sent to chat or uploaded to Actions.

The permanent local key is `.signing/wardrobe-preview.p12` (ignored by Git).
Its random password is encrypted for the current Windows user in
`.signing/windows-password.json`. Back up the **keystore file**, and store the
password **separately in your password manager**. To copy it locally without
printing or sending it:

```powershell
python scripts/sign_preview.py copy-password
```

Paste into your password manager, then clear the clipboard. The Windows-encrypted
password file alone is not portable to another Windows account/computer. After
restoring the original keystore on a new Windows account, use the hidden terminal
prompt in `python scripts/sign_preview.py restore-password`; it verifies the same
certificate before re-encrypting the password. Never initialize a different key
to work around missing backup files.

## Phone checks for this iteration

- Open Wardrobe and processing lists: first eight items, scrolling/Load more
  appends eight without rebuilding previous cards. Verify search and Back retain
  the expected selection/position; check actual scrolling speed on the phone.
- Select only two garments for local background removal; verify only those two
  are queued. Uncheck a proposed change while the other job runs; it stays unchecked.
- Mark a garment Old. It stays out of automatic suggestions, can be built/worn
  manually, records history and remains Old after wearing.
- Choose a city, inspect today's conditions/next week's forecast, then try offline
  cached weather. Generate for a future Planner date and check the shown context.
- Configure Groq Free locally. Test one outfit request and report the exact error
  if it fails. Local fallback must be labeled; no developer live-key test is claimed.

CI/browser checks do not prove native picker/Keystore/weather bridge behavior,
device memory/frame rate or installation/update success. Record owner device
results separately from automated evidence.
