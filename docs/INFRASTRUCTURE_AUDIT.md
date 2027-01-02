## 2027-01-02 — Exact-main QA provenance remains fail closed

#520 per-ref isolation integrated. G37 53258532367 and #524 G24 53258818910 refused product drift caused by subsequent source merges; neither failure is evidence of a playback/storage runtime defect. Native retry requested after latest product merge #517 `85f76817`. No guard loosened. #519 inherited exact approved main workflow and source guard blobs to avoid old global concurrency. Current-main full Windows/storage acceptance and stable release remain pending.

## 2027-01-01 — Recurrent storage CI cancellation root cause

The G24/G29 workflows had fixed global concurrency groups with `cancel-in-progress: true`, cancelling unrelated PR/main runs. [PR #520](https://github.com/michels-lab/FoamLens/pull/520) scopes each group to `github.ref` and adds negative source regressions. 19 source guard tests via JavaScript adapter passed; actual hosted Windows acceptance pending. Original live-main checkout, exact-product checks, installer/migration, security and negative tests remain unchanged. Do not count candidate-triggered G24/G29 as candidate binary evidence. Existing cancelled checks remain unresolved until revalidated; no release.

## 2026-12-29 — Granada: FoamLens source, presentation and storage-gate convergence

- **Source merges:** [PR #500](https://github.com/michels-lab/FoamLens/pull/500) → `e070ca415b7d48b64bb3dc4ee16b486358fc744a` (scalable Scientific Case Health log/CSV parsing); [PR #501](https://github.com/michels-lab/FoamLens/pull/501) → `b292e5afa1d9dbb30e1ca4b613c4f2522958eb40` (Phase/Momentum dictionary provenance). #156 include/macro expansion and runtime activation remain unverified.
- **Presentation:** [PR #499](https://github.com/michels-lab/FoamLens/pull/499) merged as `a1286da9db0b6730143c4a861faa23bdf08cacd5`; Premium README, relative documentation links and official v1.8.40 download assets were checked.
- **Exact-main Windows build:** [run 52541265798](https://github.com/michels-lab/FoamLens/actions/runs/52541265798) SUCCESS, 154 steps, zero failed. It includes Setup/Portable install and smoke, native WebView2/workspace persistence tests and real QuickCup B13 checks. The publisher job was skipped; no release was made.
- **G5 capture:** artifact [18153981583](https://github.com/michels-lab/FoamLens/actions/runs/52541265798) contains 36/36 matrix pictures across nine surfaces; installed and portable artifact hashes are verified. Capture is not visual approval or DPI certification. Owner visual/physical review remains post-release.
- **Storage gates:** [PR #502](https://github.com/michels-lab/FoamLens/pull/502) merged as `f404e555a580ae480048f016fcd1b141ec6c1998`. G24 and G29 now run on current main; [G24 run](https://github.com/michels-lab/FoamLens/actions/runs/52545776401) and [G29 run](https://github.com/michels-lab/FoamLens/actions/runs/52545776309) were queued/running at this checkpoint. G29 is bound to v1.8.39 → current-main v1.8.40. Product-tree checks allow report-only drift but fail on source/installer changes.
- The old G24 branch is 1,096 commits behind and is not current-main evidence. A separate G29 branch remains unmerged and is not used as evidence. CAD drafts #386/#496 remain untouched.
- Official stable remains **v1.8.40**; no new release. Progress remains **8/15 (53%)**. No scientific/CFD results, meshes, models or physical claims were changed.

# FoamLens — Infrastructure & External Services Audit

Last reviewed: **2026-10-06**

This file records FoamLens infrastructure decisions separately from scientific feature work.

## Planned Developer-only application variant and audit infrastructure — 2026-10-19

- `FoamLensDeveloper.exe` compiled by `FoamLensDeveloper=true` from same .NET/WebView2 source, developer-only embedded JS resource and distinct local profile/caches and Setup AppId. The regular product is not a mode toggle.
- No Developer binary attached to public GitHub Releases or Microsoft Store. CI may compile/test the private variant but must not upload it by default; authenticated private channels remain a separate distribution decision.
- Audit evidence consists of locally observed incidents and bounded checks; sanitized prompt and JSON exported only by user click. Best-effort secret/path redaction is not a substitute for manual review. See `docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md` / #158.
- Developer software errors and scientific OpenFOAM `checkMesh` integrity (#150) are different domains and separate evidence.

## CAD/STEP/IGES/STL infrastructure boundary — 2026-10-19 (surface preview candidate only)

- Product plan: [`DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md`](DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md), issues #147 and #148. Native geometry kernel **candidate** Open CASCADE/OCCT, not yet installed/redistributed; perform platform binary + LGPL exception analysis first. Gmsh/DXF, WSL and possible mesh generation are future optional dependencies with distinct license/version gates, never cloud requirements.
- Preserve original source STEP/IGES and CAD units; STL triangulates *surfaces*, has no reliable built-in physical unit and is not an OpenFOAM volume mesh. Confirm exact Foundation or OpenFOAM.com edition before writing `constant/geometry` vs `constant/triSurface` and dictionary templates. Export separate named regions and provenance for metal/mold only if genuinely present in the imported source.
- Continue local-only work, no automatic solver execution in GitHub Actions, no case mutation without explicit user action. Implement as independently cancellable .NET/WebView2 native worker with progress and caps only after validation. A bounded STL/OBJ browser/WebView2-only read-only preview and local metric STL export exists on a candidate development branch; **not shipped**, not a native CAD worker and does not change the planned verified OCCT/isolated-worker requirement. The testable core remains bundled offline. Source-coordinate units must be confirmed independently per imported file before STL export; composite geometries are rendered in meters only when every visible file's units are confirmed. File count/size/triangle caps mitigate accidental large imports but do not replace worker isolation and cancellation. Native STEP/IGES/BREP remains NOT implemented; do not advertise it as supported.

## Current architecture
- Primary data model: **local-first** OpenFOAM case analysis.
- User simulation/case data are not uploaded to a cloud backend by the application.
- GitHub is used for source, CI, release artifacts and optional private real-fixture integration.
- Windows direct builds publish portable/installer artifacts with SHA-256 checksums.
- Microsoft Store distribution now has a separate MSIX channel bound to Partner Center Store ID `9P0PTHSQ89LL`; Store builds disable the GitHub self-updater and leave signing to Microsoft Store after submission.
- No Google Drive, Supabase Auth, Supabase Database, or other end-user cloud sync is currently required for core operation.

## Why local-first is correct
OpenFOAM projects can be large and can contain unpublished research data. Cloud upload must never be introduced implicitly. A future cloud feature must be opt-in and must distinguish lightweight workspace metadata from raw simulation data.

## Gaps / required follow-up
1. Automatic update path was introduced in FoamLens v1.6.0 and remains validated in the current v1.6.1 direct-release channel with semantic-version comparison, explicit user approval and SHA-256 installer verification. Keep current-HEAD updater and checksum regression coverage in every release gate.
2. Root product/license naming is reconciled from the legacy `OpenFOAM PostPlotter` label to FoamLens in the current v1.6.1 line; the packaged desktop license uses FoamLens.
3. Move duplicated About/developer presentation toward the shared Michel's Lab component contract while preserving the active official FoamLens product identity.
4. Keep CI proving current HEAD rather than relying on existence of prior release artifacts.
5. If remote project metadata is ever added, define privacy/storage limits before implementation.

## Cloud decision boundary
Do **not** add Supabase or Google Drive merely to make FoamLens “cloud enabled.”

Acceptable future cloud candidates:
- user-owned preferences/workspace metadata;
- optional project catalog metadata;
- explicit collaboration metadata;
- optional account/profile features.

Raw OpenFOAM case trees remain local unless the user explicitly chooses a remote-storage feature designed for large scientific datasets.

## Secret rule
Any future provider tokens, signing keys, private fixture tokens or service credentials must live in GitHub Actions/provider secret stores, never source or frontend code.

## Microsoft Store channel
- Partner Center package identity: `MichelDuarte.FoamLens`.
- Publisher: `CN=D2024BFC-8238-4063-A8DD-A91208327224`.
- Publisher display name: `Michel Duarte`.
- Store ID: `9P0PTHSQ89LL`.
- The Store package is a separate distribution channel, not a replacement for GitHub Setup/Portable builds.
- Store CI produces an unsigned MSIX for Partner Center; it must not be presented as a signed direct-download installer.
- Store submission/certification/publication are manual provider evidence and remain pending until actually completed in Partner Center.

5. Microsoft Store MSIX validation now runs on `main` as well as `distribution/**`, so shared-source changes cannot silently bypass the Store packaging contract after integration.
6. Runtime version identity no longer falls back to a prior real release literal; missing assembly metadata fails explicitly instead of reporting stale version identity.

## 2026-10-15 — Private case structural catalog candidate
- Stores relative case filenames/sizes/modification ticks and directory identities exclusively in %LOCALAPPDATA%/FoamLens/Desktop/ScientificCache/case-inventory-v1; research filenames are private local metadata and are not uploaded or included in exported performance reports.
- SHA-256 protects checkpoint integrity, while each use compares against a newly enumerated current inventory. Never use this structural cache to claim content-level identity or reuse scientific measurements: NativeTemporalCache independently verifies full raw source SHA-256. Can disable with FOAMLENS_DISABLE_CASE_CATALOG=1. Source directories remain read-only.

## 2026-12-29 — Granada G24/G29 lifecycle gates

- G24 now runs against the original current-main product tree on relevant pull requests as well as main; QA branch changes are not compiled into the product. Exact PR-head run 52628706593 passed native Windows WebView2 persistence and Ubuntu/Windows source guards. PR #506 is merged as 11a7f4d04982a84115bdbb70351d92d5766461a8.
- G29 validates actual cross-version storage continuity from original v1.8.9 to exact current main and, separately, official public v1.8.10 to v1.8.40 Setup/Portable. PR #508 is merged as 28b5c1871294aa4fdf2a72a18264d6484626c748; exact-head PR and post-merge G29 runs passed. The official public binary run independently verifies pinned SHA-256, sidecars and byte sizes before real native install/upgrade/portable tests.
- Current-main reruns 52638216527 (G24) and 52638216585 (G29) completed SUCCESS on exact main 11a7f4d04982a84115bdbb70351d92d5766461a8: G24 18/18 and G29 21/21.
- These gates do not prove complete semantic user-settings schema migration, physical owner DPI, real personal data, scientific CFD correctness or Authenticode signing. The official v1.8.40 release is explicitly unsigned; Authenticode is optional for direct GitHub distribution. Owner physical/visual review is post-release and not a pre-release gate under current master standards.
- No app source, installer, release assets, user data, OpenFOAM case or mesh-quality threshold changed.
