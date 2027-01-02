# FoamLens Desktop

The native source version is defined in [`FoamLensDesktop.csproj`](src/FoamLensDesktop/FoamLensDesktop.csproj); the packaged frontend identity is **v51**. Published releases are recorded separately below and in the [public downloads](../README.md).

**Published FoamLens Desktop v1.8.40 with frontend v51** implements fixed-clock scientific video export, explicit frame timestamps, native minimized-window acceptance and codec-independent fallbacks. The [official stable v1.8.40](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.40) was published on 29 December 2026 with Windows Setup, Portable and both SHA-256 sidecars, from [exact source 07c766a0](https://github.com/michels-lab/FoamLens/commit/07c766a0e2fe20fdad724d2a92687c66fdddc08b). The [protected Windows publisher](https://github.com/michels-lab/FoamLens/actions/runs/52493975943) and [independent public binary/checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/52495671050) passed. Later source commits are not included in this published release; owner physical acceptance remains separate.

**FoamLens Desktop v1.8.34 with frontend v51** is the [prior latest officially verified stable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.34), source tag/commit `2740d03ac70ea883e14460d48e2db5ee5a217531`, with actual QuickCup, Setup/Portable, G5 [49344749781](https://github.com/michels-lab/FoamLens/actions/runs/49344749781) SUCCESS, G23 profile [49344749693](https://github.com/michels-lab/FoamLens/actions/runs/49344749693) SUCCESS, and G37 B13 six-cycle [49344749758](https://github.com/michels-lab/FoamLens/actions/runs/49344749758) SUCCESS. It contains durable original HD photo, video and PNG user choices from #486, but not the later #488 source-integrity fix.

**FoamLens Desktop v1.8.33 with frontend v51** was the [previous official verified stable Windows Setup and Portable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.33), published 2026-12-14 from immutable tag/commit `15bd9abebad553e8602e23b2543e67f49d05b062`. Exact [real OpenFOAM QuickCup, native Windows installed Setup + Portable, G5 and SHA-256 publisher](https://github.com/michels-lab/FoamLens/actions/runs/49337671714) **SUCCESS**, [independent publicly downloaded PE+sidecar checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/49340190693) **SUCCESS**. [#484](https://github.com/michels-lab/FoamLens/pull/484) rejects scientific photo/PNG/ZIP receipts with forged physical clocks, wrong field/color-scale/vector components and impossible dimensions or panels. The distinct original native HD/photo/video/PNG preference recovery [#486](https://github.com/michels-lab/FoamLens/pull/486) is still candidate source, not included in v1.8.33. Experimental strict snappyMesh #386 remains scientifically failing; owner B14/C14/WSL physical review is post-release.

**FoamLens Desktop v1.8.32 with frontend v51** was the [previous official stable Windows Setup + Portable release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.32), exact tag/source SHA `8e46d1f1c0b392a80d5a98aebfaf089cb88dc38b`, protected original QuickCup/installed native/G5 [49327882160](https://github.com/michels-lab/FoamLens/actions/runs/49327882160) SUCCESS, and independent public downloaded PE/checksum [49330514745](https://github.com/michels-lab/FoamLens/actions/runs/49330514745) SUCCESS. It integrates [scientific ZIP source #482](https://github.com/michels-lab/FoamLens/pull/482) into the source-owned Ribbon: independent actual HD photo, panel/composition, verified scientific PNG time-series ZIP and multipart archive validation with source field/region/units/scale/physical clocks, CRC/SHA and mandatory complete frame-chain integrity. Original QuickCup/installed Setup/Portable/G5 and a new independently audited public release are required for this version. No RC or separate Developer Edition, no modified OpenFOAM results or mesh quality thresholds; `snappyHexMesh` #386 still fails experimental native tests.

## Previous published stable: v1.8.34

[Official v1.8.34 Setup, Portable and SHA-256](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.34) from the exact published source, validated by native QuickCup/installed Windows/G5 and independent release evidence; experimental snappy CAD remains excluded.

## Previous published stable: v1.8.33

[Official release with exact original Windows source, Setup, Portable and hashes](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.33); publisher and independent downloaded-PE audit PASS. No separate Developer Edition or unverified CAD solver claims.

## Previous published stable: v1.8.32

Original scientific ZIP photo/panel/time-series verifier is included in public v1.8.32, confirmed against the same source SHA by installed Windows and downloaded assets. Experimental snappyMesh remains nonconformal and excluded.

## Previous published stable: v1.8.31

**v1.8.31 was the previous independently audited public stable.** [Official Setup/Portable and checksums](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.31); [exact protected Windows/QuickCup/G5](https://github.com/michels-lab/FoamLens/actions/runs/49276952430) and [independent public PE hash audit](https://github.com/michels-lab/FoamLens/actions/runs/49278630834) PASS. Owner B14/C14/WSL physical review remains post-release.

## Previous source/release history


**FoamLens Desktop v1.8.31 with frontend v51** is the [official latest stable Setup and Portable Windows release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.31), published 2026-12-14 from exact `5b54a24d6080a127cc1ed33cc1d0bf33b1fde009`. [Protected real QuickCup + installed Setup/Portable + G5 Windows publication](https://github.com/michels-lab/FoamLens/actions/runs/49276952430) **SUCCESS**, [independent downloaded PE and checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/49278630834) **SUCCESS**, original six-cycle B13 3+3 verification [G37 PASS](https://github.com/michels-lab/FoamLens/actions/runs/49272942150), and actual same-commit installer/profile lifecycle [G23 PASS](https://github.com/michels-lab/FoamLens/actions/runs/49276952643). HD A/B/C/D camera/time/scale/XYZ/DPI source snapshots through async PNG and ZIP, changed-then-restored control detection, and exclusive video/PNG/ZIP export transactions (#481). No modified CFD data, RC, or separate Developer edition. Strict experimental snappy #386 still FAIL; owner's original B14/C14/WSL review remains postrelease.

**FoamLens Desktop v1.8.30 with frontend v51** was the [previous verified stable Windows Setup and Portable release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.30), published 2026-12-13 from immutable commit `8bb41cbccece9e3567d63919f4911c992ea6383c`. [Real QuickCup, native Windows Setup/Portable installed, G5 and public SHA-256 validation](https://github.com/michels-lab/FoamLens/actions/runs/49131870268) **SUCCESS** and [independent downloaded PE and checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/49132995643) **SUCCESS**. Incluye PNG/ZIP científico desde Exportar (#477), tiempo físico original riguroso (#478) y bloqueo/reactivación coherente de exportación PNG/ZIP/video (#479). Sin RC ni Developer Edition pública. CAD experimental `snappyHexMesh` #386 sigue fallando; revisión B14/C14/WSL del propietario después de publicación.

## Latest published stable: v1.8.30

The latest official public Windows build is [v1.8.30](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.30) with verified Setup, Portable, SHA-256 sidecars, native QuickCup/installed/G5 [49131870268](https://github.com/michels-lab/FoamLens/actions/runs/49131870268) and post-release downloaded-asset audit [49132995643](https://github.com/michels-lab/FoamLens/actions/runs/49132995643). Experimental strict snappy mesh remains excluded from certified CAD output.

## Previous published stable: v1.8.29

**FoamLens Desktop v1.8.29 with frontend v51** was the [previous official stable Windows release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.29), exact release source `ba7dd66f4c2c55137bf28b7e9ac2a4912d22cf69`. [Protected QuickCup, Windows Setup/Portable, G5 36/36 and public SHA-256 publication](https://github.com/michels-lab/FoamLens/actions/runs/49025365308) **SUCCESS**; [independent public executable/checksum verification](https://github.com/michels-lab/FoamLens/actions/runs/49026494852) **SUCCESS**. Integrated #474 selects actual installed WSL Foundation 13/14, performs isolated SHA-256 and challenge-bound staging of original source files, and verifies native multi-region `polyMesh`/interface geometry. Experimental strict `snappyHexMesh` #386 still FAIL and is excluded; owner B14/C14 and personal WSL verification are postrelease.

## Previous published stable: v1.8.28

**FoamLens Desktop v1.8.28 with frontend v51** is the [previous official stable Setup + Portable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.28) from exact source `1c1d574e42548a71a9fd095ced45553654af08ab`. [Protected Windows/QuickCup/G5 36/36 pipeline](https://github.com/michels-lab/FoamLens/actions/runs/49015494259) **SUCCESS** and [independent downloaded Setup, Portable and SHA-256 audit](https://github.com/michels-lab/FoamLens/actions/runs/49016633626) **SUCCESS**. Native HD Photo, original source-backed scientific figures and physical-time PNG/ZIP included. Strict snappyHexMesh #386/#405 is experimental and still fails; B14/C14 owner testing and visual review are post-release.

## Previous published stable: v1.8.27

**FoamLens Desktop v1.8.27 with frontend v51** is the [official verified Windows stable release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27), exact tag `8114f8786109e3954f64524fa180d993b908597d`. [Protected Windows/QuickCup, G5 and public binary audit](https://github.com/michels-lab/FoamLens/actions/runs/48175729561) succeeded. Setup and Portable have exact SHA-256 sidecars; unsigned binaries may show SmartScreen. Includes #400/#402/#403/#404. #407 optional figure provenance integrated after the release source, not included in v1.8.27; #386/#405/#408 excluded. No physical or experimental acceptance implied.

## Previous published stable: v1.8.25

[v1.8.25](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.25) is the official published Windows stable (2026-11-28 UTC). [Protected publisher](https://github.com/michels-lab/FoamLens/actions/runs/46093586120) succeeded on exact source 88f62018c7604577b86fe6075588e6d3fb4a8991; Setup and Portable with SHA-256 sidecars.

## Previous published stable: v1.8.24

[v1.8.24](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.24) is historical; [publisher](https://github.com/michels-lab/FoamLens/actions/runs/45737560786) and [public binary audit](https://github.com/michels-lab/FoamLens/actions/runs/45738655721) passed.

## Previous published stable: v1.8.23

[v1.8.23](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.23) is a historical stable release.

## Previous published stable: v1.8.22

[v1.8.22](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.22) published with Setup, Portable and SHA256 sidecars after [exact source release workflow](https://github.com/michels-lab/FoamLens/actions/runs/45338202552) SUCCESS. Real B14/C14 feedback remains unresolved until owner rechecks the new version.

## Previous published stable: v1.8.21

**FoamLens Desktop v1.8.21 with frontend v51** is the [**published stable Windows release**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.21) from exact source commit [`98f5a958`](https://github.com/michels-lab/FoamLens/commit/98f5a95895a402b9f52783c555b5dbbeebea3268). [QuickCup, native 64-bit Setup/Portable runtime and visual evidence](https://github.com/michels-lab/FoamLens/actions/runs/44594122858) **SUCCESS**, followed by [independent actual downloaded executable/checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/44595471470) **SUCCESS**. B/C/D source selectors enumerate every imported OpenFOAM case and accurately distinguish unready 3D data; an initially empty A now starts on a genuinely-ready case when present. Original measured times, source fields and GPU renderers remain unchanged. The B14 case's actual indexing readiness and owner's physical Windows aesthetic acceptance were not proven by CI; direct GitHub binaries may be unsigned.

## Previous published stable: v1.8.20

**FoamLens Desktop v1.8.20 with frontend v51** is the [**published stable Windows release**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.20). Exact source [`d1d1d9bd`](https://github.com/michels-lab/FoamLens/commit/d1d1d9bd65a8d5cba3963ca155e6961dfdeb0d22) passed [QuickCup B13/VTK, scientific field and camera tests, native 64-bit Setup/Portable processes and visual release gate](https://github.com/michels-lab/FoamLens/actions/runs/44405665755) (**SUCCESS**). [Independent public binary/sidecar download and SHA-256 integrity audit](https://github.com/michels-lab/FoamLens/actions/runs/44407597973) also **SUCCESS**. Includes the F2 Size-grip fourth-child layout correction, native select baseline/44px height fix, wrapped B caption and statistics, true A/B–C/D row alignment and derived Δ view ordering. Preserves measured OpenFOAM fields, no fabricated physics. Owner physical Windows display aesthetics/125–200% DPI are not certified by CI; unsigned GitHub binaries may trigger SmartScreen.

## Previous published stable: v1.8.19

**FoamLens Desktop v1.8.19 with frontend v51** is the [**published stable Windows release**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.19), built from exact source commit [`16d3d323`](https://github.com/michels-lab/FoamLens/commit/16d3d3239b9b1baf1876eb493ffdf9025a38083d). The [protected original Windows/QuickCup/G5 release run](https://github.com/michels-lab/FoamLens/actions/runs/44393085250) passed and the [independent downloaded public executable and SHA-256 audit](https://github.com/michels-lab/FoamLens/actions/runs/44395146854) independently passed. Actual Windows Setup + Portable and both SHA-256 sidecars are publicly uploaded, not RC/draft. Corrects the owner-reported v1.8.18 scrollbar regression by fitting A/B and C/D in the available width, matching canvas baselines and keeping genuine per-view Case controls visible while advanced field/material editors expand only by request (PR #367). Original OpenFOAM cases and physical values remain unchanged. Direct unsigned GitHub executables can trigger SmartScreen; automated screenshot evidence does not certify physical Windows DPI or owner final visual acceptance.

## Previous stable release: v1.8.18

**FoamLens Desktop v1.8.18 with frontend v51** is now the [**published stable Windows release**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.18). Exact release source commit [`e5b502e`](https://github.com/michels-lab/FoamLens/commit/e5b502e8356f964f117820e16a5cb5cda300083b) passed [original QuickCup B13, Windows installer + portable smoke, 36-slot native visual and release SHA-256 gates](https://github.com/michels-lab/FoamLens/actions/runs/44381050449) and [independent downloaded public executable/checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/44382486071). It includes aligned A/B/C/D two-column viewports, immediately editable per-view OpenFOAM case and field menus, readable toolbar controls and atomic full physical-time metal/mold GPU snapshots ([PR #366](https://github.com/michels-lab/FoamLens/pull/366)). Original Web v51/frontend solvers are unchanged. Public GitHub binaries are unsigned; SmartScreen may warn. Native screenshot automation does not certify physical DPI or final owner acceptance.

## Previous published stable: v1.8.17

Native Windows host embedding the **FoamLens v51 frontend**.

**FoamLens Desktop v1.8.17 with frontend v51** is the [**published stable Windows release**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.17). Actual 64-bit Setup and Portable executables and both SHA-256 sidecars were published from exactly [`c4be18ecca5e2fc0df454508b2bd6b88f5b27aa5`](https://github.com/michels-lab/FoamLens/commit/c4be18ecca5e2fc0df454508b2bd6b88f5b27aa5) after the [protected Windows native release workflow](https://github.com/michels-lab/FoamLens/actions/runs/44234222264) finished **success**, including original QuickCup B13, Field/CAD/Time Series scientific tests, installed and Portable process smoke, native UI provenance and verification of downloaded public assets. [Original 3D Difference corrections](https://github.com/michels-lab/FoamLens/pull/361) prevent partial cell comparisons, old nonfinite frame ranges and crashes from 300,000-element array spreads, replacing full-range copies with a streaming O(N) reduction. [Read-only benchmark improvements](https://github.com/michels-lab/FoamLens/pull/362) bind the SHA to the full OpenFOAM source tree, including empty physical-time directories, but **do not establish a faster import on the owner's real 3,008-file case**. GitHub distribution can remain unsigned and Windows SmartScreen may warn. Native CSS viewport images and automated screenshots do not certify physical OS DPI at 125–200%, final owner aesthetic approval or independent CFD accuracy.

## Previous verified release: v1.8.16

**FoamLens Desktop v1.8.16 with frontend v51** is merged stable release source at commit [`2b993913`](https://github.com/michels-lab/FoamLens/commit/2b993913ffd036de6b5176ebd2bdafa86daefa8d). It preserves original OpenFOAM time/field provenance, fixes source-backed failed-frame invalidation for Field B/C/D, and lets independent C/D 3D reads start concurrently without inventing OpenFOAM data or forcing synchronized clocks. The [stable v1.8.16 Windows release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.16) is **publicly published** with original Setup, Portable and both SHA-256 sidecars after the [exact-source Windows release workflow](https://github.com/michels-lab/FoamLens/actions/runs/44228227055) passed native QuickCup B13, installed/portable and 36-workspace checks. The separate [published-release audit](https://github.com/michels-lab/FoamLens/actions/runs/44230314224) also passed. Code integration alone would not have counted as publication. The nine original app workspaces (Home, About, Data, Field, Time Series, Field compare, Analysis, Review and Live) are captured on two native viewport widths for each of the independent installed and portable executable processes, creating **36 binary-bound UI slots**. Native CDP screenshots carry per-process SHA-256 receipts, without fabricating scientific data or graphics. G5's complete matrix is **technical evidence**, not a declaration of physical OS DPI 125–200% or owner aesthetic approval.

The preceding [published stable v1.8.15](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.15) retains source-owned Time Series T1 dimensional/units guards, independent Field physical times and native visual provenance; those scientific protections remain in v1.8.16. A source version, candidate build or CI artifact is **not** a published public release: a new tag is created only by the protected main-branch `release:` workflow after source-exact native QuickCup, Setup/Portable runtime checks, 36-slot visual evidence, checksum sidecars and strict publishing gate pass. Direct GitHub executables may remain **unsigned**, and Windows SmartScreen can warn before first launch.

## Windows GitHub release process

The original `Build FoamLens Desktop for Windows` workflow validates actual physical source data and the installed native package. A `release:` main commit requests a stable version; only successful genuine Windows validation may publish it. No RC or paid certificate is required for direct GitHub distribution.

## Architecture

- **UI:** existing FoamLens HTML/CSS/JavaScript rendered in Microsoft WebView2.
- **Native host:** C# / .NET 8 / Windows Forms.
- **Folder discovery:** native Windows directory enumeration on a background Task.
- **File I/O:** native on-demand reads through a tokenized JS↔C# bridge; CPU-heavy OpenFOAM field parsing is dispatched off the WinForms UI thread so 3D visual controls stay responsive while frames load.
- **foamLog parsing:** native C# batch parser, parallelized across CPU cores.
- **Background behavior:** WebView2 launches with Chromium background/occlusion throttling disabled so long FoamLens analyses are not paused merely because the app is minimized or another application has focus.
- **Spatial Profiles playback:** multiple visible cases use one common physical-time clock; Nearest and safe temporal Interpolate alignment are independent of each case's write times.
- **Field-analysis index:** time-directory volume fields and physical/configuration dictionaries are indexed without automatically plotting every field.
- **General discovery model:** indexes scalar/vector/tensor field classes, dimensions, representative boundary patches, physical time directories, region evidence, logs, dictionaries, probes, sampled sets, volume/surface reductions, and arbitrary tabular `postProcessing` outputs by structure/content rather than project names.
- **Data Catalog:** exposes discovered provenance and metadata without adding all detected fields to the active plot.
- **Phase Change / Momentum:** analysis is enabled from detected capabilities and explicit field mapping, with cell-wise statistics, phase subsets, mechanism ratios, correlations, temporal evolution, derived-rate calculations and formula verification.
- **Field Workspace:** Field View is a first-class top-level 3D mode. Spatial Profile, Time Series and Solver Log plotting is accessed from the Data workspace; in-Field companion Data plots are isolated so hidden selections cannot corrupt the active Data view. Multi-view controls expose up to four synchronized 3D viewports with independent case/region/field/component selections, and all visible views remain eligible for one video export.
- **3D Field View:** transient OpenFOAM volume scalar/vector fields can be rendered on ASCII or native Desktop binary `polyMesh`, including time-varying/dynamic mesh snapshots. Field View supports physical-time playback, slices, iso-surfaces, 3D picking, vectors and streamlines; explicit orbit/pan/zoom controls, standard camera views and an interactive XYZ orientation gizmo; intelligent current/global/manual color ranges; cached/prefetched temporal fields; synchronized multi-view analysis with independent case/region/field/component selections; strict signed difference fields for geometrically/topologically equivalent meshes; and synchronized multi-view animation/video export. The entry remains discoverable when required data are missing and reports what is unavailable.
- **Read-only safety:** analyses read files on demand and persist only FoamLens mappings/settings; OpenFOAM case files are never modified.

The frontend retains its normal web folder flow when opened as HTML. The native bridge is detected automatically only inside FoamLens Desktop.

## Automatic updates

FoamLens Desktop checks the official GitHub Releases endpoint in the background on normal startup. When a newer semantic version is available, the user can choose whether to update; nothing is installed without that choice.

The native updater downloads the release installer and its matching `.sha256` file, verifies the installer with SHA-256, and only then launches the installer. A manual **Updates / Actualizaciones** action is also exposed in the Ribbon. Update checks transmit only the normal HTTPS request needed to query/download the public release; OpenFOAM project or simulation data are never uploaded.

The updater is disabled during packaged smoke tests so CI does not depend on live release-network behavior.

## GitHub Windows build

The **Build FoamLens Desktop for Windows** workflow reconstructs the v51 frontend and produces:

- `FoamLens-Portable-vX.Y.Z.exe` — portable self-contained Windows executable.
- `FoamLens-Setup-vX.Y.Z.exe` — installer generated with Inno Setup.
- `FoamLens-Portable-vX.Y.Z.exe.sha256` — SHA-256 checksum.

The version is read from `FoamLensDesktop.csproj`. Tagged or explicitly published builds can be attached directly to a GitHub Release. Optional Authenticode signing is supported when Windows signing secrets are configured.

CI always runs general synthetic discovery regressions. When `QUICKCUP_FIXTURE_TOKEN` is configured, it also checks out the private real OpenFOAM fixture repository into the runner and executes integration tests against its current files; private fixture data are never vendored into FoamLens.

## Native operations in Desktop v1

- choosing the OpenFOAM project folder;
- recursive folder walking;
- file metadata discovery;
- file reads / header slices;
- foamLog two-column numeric parsing.

Other FoamLens scientific logic remains in the frontend for compatibility with the web edition.

FoamLens is proprietary software by **Michel Armando Duarte Flores / Michel's Lab**. See LICENSE.txt.
