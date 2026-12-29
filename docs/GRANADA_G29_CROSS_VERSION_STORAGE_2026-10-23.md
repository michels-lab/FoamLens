## 2026-12-29 — official public v1.8.40 binary upgrade gate

- The first official-binary v1.8.40 workflow run [52630509130](https://github.com/michels-lab/FoamLens/actions/runs/52630509130) stopped before downloads or installation because the newly added test used an invalid JavaScript regex for Windows path separators. Replaced those path/version checks with literal String.includes assertions; no product binaries were executed and no release result is inferred from that run.

The current-main source-built G29 proof is green (run 52628134506), and the current-main G24 lifecycle is green (run 52628706593). This PR additionally updates the official-binary upgrade workflow from the historical v1.8.10 → v1.8.25 pair to the actual public v1.8.10 → v1.8.40 release pair.

v1.8.40 release integrity artifact [18134156946](https://github.com/michels-lab/FoamLens/actions/runs/52495671050) supplies the public asset SHA-256 and byte lengths: Setup 69,226,269 bytes / `97b6b12782537de4bde0425e6c6963a5981ed6928f2338305e2966b73d550719`; Portable 74,918,160 bytes / `32605526a2f0a16babd84e2ea328319b8c349cc95842b0f05f0d23ce0b0234c6`. Source tag `v1.8.40` resolves to `07c766a0e2fe20fdad724d2a92687c66fdddc08b`. The workflow downloads the actual public Setup/Portable files, independently checks sidecars, pinned SHA and byte sizes, then runs the real native in-place upgrade and unbundled-residue negative test.

Release v1.8.40 is explicitly unsigned; the test requires `officialAuthenticodeSigned=false` and does not convert that into a release failure. It still requires `releaseReady=false` because this workflow is evidence only, not a release authorization.

## 2026-12-29 — Granada G29 exact-main cross-version storage proof

- [PR #507](https://github.com/michels-lab/FoamLens/pull/507) draft branch is superseded by this clean-main candidate; the earlier branch diverged from main after PR #502 and is not the merge target.
- Original stable source tag `v1.8.9` (`ca3f1e6e804cc33c84ff76a6f27f066a6f985ff5`) upgraded in place to current main source `eb1706903441d171a6f64bfced495f54593be32b`, project version `1.8.40`.
- Exact-main native Windows workflow [52628134506](https://github.com/michels-lab/FoamLens/actions/runs/52628134506): SUCCESS, 21/21 steps; source guards passed Ubuntu/Windows and genuine native WebView2/Setup upgrade passed.
- Sanitized artifact [18190197674](https://github.com/michels-lab/FoamLens/actions/runs/52628134506) confirms `actualInstalledToInstalledUpgrade`, `realLocalStoragePreserved`, `realIndexedDbPreserved`, `officialInstalledAndPortableRejectedUnbundledResidue`, `originIsolationVerified`, `developerProfileIsolationVerified`, `tamperedTokenRejected`, `newPortableAfterUninstallVerified`, `syntheticBrowserKeysCleaned` and `preservedUnrelatedFileSha256` are all true.
- Explicit non-claims remain false: `userSettingsSchemaMigrationProven`, `physicalDpiAndRealUserDataProven`, `independentlyNumericalScienceProven`, `officialAuthenticodeSigned` and `releaseReady`. This is browser-storage continuity, not all-settings migration, physical owner acceptance, CFD validity, signing or release approval.
- Failed runs are retained as evidence: [52626977636](https://github.com/michels-lab/FoamLens/actions/runs/52626977636) exposed a report-field mismatch and missing residue switch; [52627716226](https://github.com/michels-lab/FoamLens/actions/runs/52627716226) exposed YAML indentation; [52627855554](https://github.com/michels-lab/FoamLens/actions/runs/52627855554) correctly failed closed when main moved during its run. These were corrected before the 21/21 PASS.
- Current-main G24 same-version reinstall/relocation lifecycle [run 52628706593](https://github.com/michels-lab/FoamLens/actions/runs/52628706593) completed SUCCESS on the exact current-main source; sanitized artifact [18191450235](https://github.com/michels-lab/FoamLens/actions/runs/52628706593) confirms real localStorage/IndexedDB persistence, origin isolation, Developer-profile isolation, physical frontend relocation, and cleanup of only synthetic keys. `physicalDpiOwnerAcceptance=false`, `actualPublisherSignatureVerified=false` and `finalReleaseReady=false` remain explicit. [PR #506](https://github.com/michels-lab/FoamLens/pull/506) adds the pull_request trigger so this current-main lifecycle is reproducible before future merges.
- G5 report accuracy fix [PR #505](https://github.com/michels-lab/FoamLens/pull/505) merged as `3b2628254d8a01df63f76da84ade6cb8870f8f9d`; PR-head and post-merge G5 source regressions passed on Ubuntu/Windows.
- No release or acceptance milestone is added; stable remains v1.8.40 and progress remains 8/15 (53%).

**G30-safe reconciliation 2026-10-27:** Historical pre-G30 main smoke [40493416036](https://github.com/michels-lab/FoamLens/actions/runs/40493416036) passed. Current main now `a0d06fb913bac6e1358c5a1d9b32bf61ad3423c4`; G29 is rebased/converged as a QA-only original-owner branch with original G30 audit preserved. Repeat exact-source Windows migration CI required on the post-G30 actual product before merge. Full user settings, physical monitor DPI and genuine signed stable release remain blocked.

**Convergence update 2026-10-27:** Original G29 QA is reconciled onto current merged main `b329e7e1e1b04588f6e695fb15864446f638f005`. The old exact-head PASS is historical; current main with CAD, G35 trusted-JS and G37 intermittent Play testing requires fresh Windows v1.8.9 to v1.8.10 actual native upgrade verification. No product source changes, no release.

# FoamLens Granada G29 — real old-to-new Windows WebView2 profile upgrade

**Date:** 2026-10-23. **QA-only independent branch:** `test/granada-g29-real-189-to-1810-storage-migration-20261023`. **Official public baseline:** `v1.8.10`; no new release.

## Why another test?

[G24 #245](https://github.com/michels-lab/FoamLens/pull/245) already produced a genuine [successful original Windows WebView2 test](https://github.com/michels-lab/FoamLens/actions/runs/40006244265) on its immutable QA head `c0f3932a5221e5e4243942a2ecfb7023ba2ea9cf`. That verifies same-version reboot/reinstall/uninstall, actual `localStorage` and IndexedDB, origin/profile isolation and cleanup. **It does not prove an actual upgrade from one different officially released app version to another.**

G29 is an independent native QA experiment and does not modify G24's branch, the science/CAD/Field owner PRs, updater/security G21, or any actual product code.

## Exact end-to-end acceptance

1. Checkout official **v1.8.9** as an immutable tagged source and checkout the **current live main**, whose genuine source project version must be **1.8.10**. Refuse moving main, same-version comparison or mismatched original Inno `AppId`.
2. Build each original WinForms/.NET8/WebView2 bundled frontend into its own actual **Setup + Portable** executable, using its own icon and installer sources. No binary overlays, release artifacts or synthetic product code grafts.
3. Install real v1.8.9, execute its actual native `--smoke-test` against real `https://foamlens.local` WebView2, and use the previously successful **read-only reused G24 QA probe at its exact reviewed commit** to commit an isolated random synthetic value into *both* real Chromium `localStorage` and a real completed IndexedDB transaction.
4. Start a new v1.8.9 process, require exact readback, and prove a deliberately wrong value is **rejected**, not misreported as a pass.
5. Install the actual original v1.8.10 **over the real v1.8.9 installation directory** using matching Inno identity, check installed EXE SHA-256 parity with its own new Portable, start the new installed native app, and require both browser APIs to return the original synthetic values with the *new* physical version-specific frontend.
6. Start original new Portable, verify again, and prove unrelated alternate-origin and Developer browser profiles cannot read those values. Uninstall with the actual official Inno uninstaller and verify new Portable still reads both values; remove **only the disposable test keys/database through Chromium APIs**; prove absence and preserve an unrelated sentinel file checksum.
7. Independently fail closed on the final current official `main` SHA; publish **metadata-only** evidence (`true/false` flags and public source hashes), never the browser profile, tokens, user's settings, proprietary OpenFOAM data or binaries. CI only runs on disposable GitHub-hosted Windows.

## First native result and root-cause correction

- [Initial exact-head native Windows #40015015451](https://github.com/michels-lab/FoamLens/actions/runs/40015015451): the two real original versioned product executables and both Inno installers **compiled successfully**. Actual original installed v1.8.9 application **started successfully**, but the QA-only probe wrapper then failed before writing browser storage: **`Cannot overwrite variable host because it is read-only or constant`**. The PowerShell helper used `[string]$host`, colliding case-insensitively with the read-only automatic `$Host` variable. This was a **test harness defect, not evidence of user-data loss**. No cross-version storage result was produced in that run.
- Correction only in G29 independent QA script: rename `$host` to `$originHost`, and rename potentially ambiguous `$profile` helper to `$browserProfile`. A direct regression now injects the original `$Host` collision and requires rejection. Re-run exact-head dual-OS source and genuine Windows native installer tests. **Do not mark runtime PASS until the new run finishes green.**

## Proof boundaries (must not be conflated)

| What this tests | What it does not certify |
| --- | --- |
| Genuine original old/new installed applications on Windows | No real person's workstation tested |
| Chromium localStorage and IndexedDB synthetic-value durability across **different versions** | No semantic migration of all real FoamLens settings or future schema compatibility |
| Original secure virtual host and independent Developer browser profile | No independent CFD numerical correctness or recalescence interpretation |
| Genuine Setup and Portable packaging with executable hash parity | No real publisher Authenticode signature and official signed update distribution |
| Repeated original native application starts and real in-place installer upgrade | No owner physical DPI 125–200%, 36 screenshot acceptance or final release gate |

**Status:** candidate implementation; independent Windows job needs terminal exact-head pass before this can be marked verified. If the native test fails, keep the gate **BLOCKED**; do not relax the proof or publish a release. Release blocker [#238](https://github.com/michels-lab/FoamLens/issues/238) stays open. CI link: [G29 workflow](https://github.com/michels-lab/FoamLens/actions/workflows/granada-g29-real-version-storage-migration.yml).
