## 2026-12-29 — current-main G29 revalidation (supersedes the 1.8.10 target below)

- The first native run [52626977636](https://github.com/michels-lab/FoamLens/actions/runs/52626977636) actually completed the old Installed → new Installed → new Portable flow and verified LocalStorage/IndexedDB, wrong-token rejection, origin/Developer isolation, post-uninstall Portable readback, synthetic cleanup and unrelated-file SHA preservation. Its final evidence validator correctly failed because the report emitted \`oldOriginalRef\` but omitted the separately required \`oldOriginalVersion\` field. Inspection also showed the workflow had not passed the optional \`-VerifyTrustedResidue\` switch, so G49's unbundled-script negative witness was not run. Neither gap is treated as a product-data failure or a complete G29 PASS.
- The first follow-up after enabling residue verification [52627716226](https://github.com/michels-lab/FoamLens/actions/runs/52627716226) had no jobs because the newly inserted PowerShell condition was under-indented outside the YAML block scalar. This is a workflow syntax/detection defect, not a product result. The guard suite now asserts the exact indentation of the residue condition so a future edit cannot silently invalidate the workflow.
- The exact-head rerun [52627855554](https://github.com/michels-lab/FoamLens/actions/runs/52627855554) failed closed at the first identity gate because main advanced from \`fc1581f0c3a700f3e78dee7e590d0524e5563415\` to \`3b2628254d8a01df63f76da84ade6cb8870f8f9d\` when independent G5 PR #505 merged during the run. The workflow correctly refused to combine evidence from two main revisions; it did not run the native migration. Re-run only after main is stable at the exact SHA, and do not count this as product failure or PASS.
- The exact-main run [52628134506](https://github.com/michels-lab/FoamLens/actions/runs/52628134506) passed both source guards and pinned the original v1.8.9 tag, but a scheduled File Steward commit advanced \`main\` from \`3b2628254d8a01df63f76da84ade6cb8870f8f9d\` to \`eb1706903441d171a6f64bfced495f54593be32b\` while the two-version native build was running. Its full-commit drift gate correctly prevented combining revisions, but it was over-strict for a documentation-only change. G24's established contract already distinguishes report-only drift from product/installer drift. G29 now uses the same precise rule: pin the tested main commit and require identical product, installer and canonical-icon trees at start and finish; allow unrelated docs/QA report commits. The actual product source remains SHA-bound in the sanitized report.
- Corrective re-entry: add the exact old-version field, require the report's \`officialInstalledAndPortableRejectedUnbundledResidue=true\`, pass \`-VerifyTrustedResidue\` to the native script, and add a negative source guard proving that removing this switch fails. The next exact-head run must pass the complete native flow plus this residue test.

The QA-only branch \`granada/foamlens-p0-g29-current-main-20261229\` now compares the immutable original public tag \`v1.8.9\` against the version read from the **live exact \`main\`** project file. At this checkpoint, the current-main project version is \`1.8.40\`; the workflow records both source SHAs and refuses main drift, equal versions, mismatched Inno AppIds, or non-increasing versions. It builds the genuine original Setup/Portable pair for each source and tests real installed-to-installed upgrade with native WebView2 localStorage and IndexedDB probes on a disposable GitHub-hosted Windows runner. It does not touch user profiles or personal data, and it explicitly does not prove migration of all FoamLens settings or release readiness.

- First current-main source run [52545411642](https://github.com/michels-lab/FoamLens/actions/runs/52545411642) failed in the QA guard only: its JavaScript regex treated the literal PowerShell type marker \`[version]\` as a character class. A first attempted escape was over-escaped; rerun [52626674979](https://github.com/michels-lab/FoamLens/actions/runs/52626674979) confirmed the same guard defect on both OS. This was a test-contract failure, not a product or storage failure; native migration was correctly skipped.
- Root-cause correction: use one escaped bracket pair in the JavaScript regex and retain a negative test that removes the exact-main identity guard. The workflow now also triggers on \`main\` after QA integration, not only on its isolated branch.
- Exact branch commits are recorded by GitHub; the current rerun must finish all source gates and the genuine Windows native job before this QA stream can be integrated. No product source or release asset changes.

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


## 2026-12-29 exact-main current-version upgrade rerun

- Old public source: `v1.8.9`; current original main: `a1286da9db0b6730143c4a861faa23bdf08cacd5`, product version `1.8.40`.
- This QA branch makes the target version dynamic from the current main `FoamLensDesktop.csproj`; the script now requires `-NewVersion` explicitly. It must not retain the obsolete fixed `1.8.10` target.
- Scope: disposable hosted Windows runner, original v1.8.9 Setup upgraded in place to the exact current-main Setup, then current Portable verification. Browser data only; no user profile, solver case or release.
- No report/result is claimed yet. The G29 workflow will run after its branch trigger is updated in the next commit; acceptance requires exact old/current SHA identity, real localStorage + IndexedDB continuity, origin/Developer isolation and the final no-drift check.
