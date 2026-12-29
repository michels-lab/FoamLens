# Granada closeout — 2026-12-29

## P0 storage, cleanup and recovery gate: PASS

The current-main storage/recovery evidence is complete. The product source used by the official G24/G29 runs is `bd6ebbf4e98eaaf318feeb24a5e0054b63c9d3c6` (v1.8.40). The main branch subsequently received file-steward/documentation-only updates; the official workflows' product-source/installer identity guard passed.

- **Native packaged build:** [Windows build 52541265798](https://github.com/michels-lab/FoamLens/actions/runs/52541265798) SUCCESS, 154/154 steps, zero failed. Includes the native workspace-metadata self-test and installed profile-removal, metadata-corruption and previous-generation recovery smoke. Setup/Portable build, install, startup, uninstall and shortcut checks passed.
- **G5 visual capture:** artifact [18153981583](https://github.com/michels-lab/FoamLens/actions/runs/52541265798) contains 36/36 captures across nine surfaces, with Setup/Portable artifact hashes verified. `human_approved=false`; this is capture coverage, not visual sign-off or 125%/200% DPI certification.
- **G24 real WebView2 persistence:** [run 52545776401](https://github.com/michels-lab/FoamLens/actions/runs/52545776401) SUCCESS. The sanitized report confirms real LocalStorage and IndexedDB persistence, same-origin frontend relocation, different-origin isolation, Developer-profile isolation, two real Inno installs, one uninstall, three Portable starts and two Installed starts. `crossVersionUpgradeVerified=false`, `physicalDpiOwnerAcceptance=false`, and `finalReleaseReady=false` remain explicit.
- **G29 actual cross-version upgrade:** [run 52545776309](https://github.com/michels-lab/FoamLens/actions/runs/52545776309) SUCCESS. Original v1.8.39 source `3067083e7df6d167f1e40eea3a2acc23888d6a0a` upgraded to current-main v1.8.40 source `bd6ebbf4e98eaaf318feeb24a5e0054b63c9d3c6`. The report confirms actual Installed→Installed upgrade, Portable verification after uninstall, LocalStorage/IndexedDB preservation, origin and Developer-profile isolation, tampered-token rejection, and preservation of an unrelated file's SHA-256. `userSettingsSchemaMigrationProven=false`, `physicalDpiAndRealUserDataProven=false`, `releaseReady=false`, and Authenticode signed=false remain explicit.

This closes the automated cleanup/recovery/upgrade evidence gap. It does not certify complete user-settings schema migration, physical DPI, real user-data migration, owner acceptance or scientific validity.

## Source changes merged

- [PR #500](https://github.com/michels-lab/FoamLens/pull/500), merge `e070ca415b7d48b64bb3dc4ee16b486358fc744a`: scalable local Scientific Case Health parsing for solver logs and native postrun CSV; arbitrary fixed log/CSV byte/sample ceilings removed while the independent 12 MiB `checkMesh` report guard remains.
- [PR #501](https://github.com/michels-lab/FoamLens/pull/501), merge `b292e5afa1d9dbb30e1ca4b613c4f2522958eb40`: read-only Phase/Momentum provenance for `fvModels`, `fvOptions`, `fvSchemes` and `fvSolution`, with exact source path/region/key/value/dimensions and imported-snapshot replay before JSON export. It does not expand `#include`/macros or prove runtime activation, model dominance, causality or physical validity.
- [PR #499](https://github.com/michels-lab/FoamLens/pull/499), merge `a1286da9db0b6730143c4a861faa23bdf08cacd5`: Premium README landing page and verified relative links/assets.
- [PR #502](https://github.com/michels-lab/FoamLens/pull/502), merge `f404e555a580ae480048f016fcd1b141ec6c1998`: current-main G24/G29 workflow triggers and product-source/installer identity guards.

## Release and acceptance boundary

- Latest official stable remains **v1.8.40**. Its public Setup/Portable download, PE, file-size and SHA-256 sidecar audit [52495671050](https://github.com/michels-lab/FoamLens/actions/runs/52495671050) passed.
- No new release was created; the publisher job in build 52541265798 was skipped.
- Historical route remains **8/15 (53%)**. No milestone increment is claimed.
- Issues [#155](https://github.com/michels-lab/FoamLens/issues/155), [#156](https://github.com/michels-lab/FoamLens/issues/156) and [#238](https://github.com/michels-lab/FoamLens/issues/238) remain open. Owner real-case scientific acceptance and post-release visual/physical review remain pending. CAD drafts #386/#496 were not modified; strict Foundation 13/14 octree failures were not relaxed.
- No original CFD case data, solver settings, meshes, CAD assets or scientific thresholds were changed.

**Decision:** automated P0 storage/recovery/upgrade gate is complete; keep v1.8.40 as the latest stable and do not publish a new version as part of this operation.
