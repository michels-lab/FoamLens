# FoamLens — premium repository presentation

**Date:** 2026-12-30 · **Scope:** GitHub documentation only · **Status:** proposed; individual graphic and Home capture inspected; GitHub render/review pending

## Baseline and changes

- Baseline `8878445959fae1fc2299d491987be219682a51f6` on `main`; prior landing-page pilot [PR #499](https://github.com/michels-lab/FoamLens/pull/499).
- Apply the [master premium repository presentation standard](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/GITHUB_REPOSITORY_PRESENTATION_STANDARD.md). Add a centered editorial header, official product icon, succinct tagline, primary download/navigation actions, and clearly visible Michel's Lab attribution. All prior technical scope, download integrity instructions, edition guidance, limitation/independence notices, license and historical links remain in the landing page.
- The reused icon is the existing local asset `desktop/src/FoamLensDesktop/frontend/assets/branding/official-app-icon.svg`, Git blob `e6872fe2da6bbcf45b904f6564c8d4a6fc415acc`, independently matched to the master approved FoamLens icon. No asset copied or altered.
- The GitHub Releases API reports published stable `v1.8.40` with Windows Setup, Portable and corresponding SHA-256 assets; no new release is requested or implied.
- Initial pass deliberately omitted screenshots. The second pass inspected authentic captures and admitted only the clean Home screen described below. Social preview artwork prepared in the branch; GitHub repository settings (social preview, description, website and topics) remain unmodified.
- Do not append session diaries to the README; maintain technical evidence in the existing audit log and release history in CHANGELOG.md.
- Product source, tests, workflows, release assets, scientific results, thresholds, and progress milestones unchanged (8/15 = 53%). Open CAD PRs #496 and #386 remain untouched.

## Validation

Static validation: local README targets checked against the pinned Git tree, official asset identity matched, current release links checked against the release asset listing, prior substantive text retained. GitHub rendering and hosted exact-PR status are separate; do not claim visual approval, scientific validation, or artifact certification from this documentation change.

## Visual assets — second pass

| Asset | Provenance and purpose |
| --- | --- |
| [README banner](../assets/presentation/readme-hero.png) | New editorial graphic, 1280 × 400 PNG. Uses the unaltered local official mark, blob `660319463cc06c6c2a782f71c1ead33960ad02d3`, with typography and real 3D Case A sampled temperature points. Independently rendered research artwork, not a screenshot. |
| [Social preview artwork](../assets/presentation/github-social-preview.png) | 1280 × 640 PNG, 141,090 bytes, with real Case A sampled temperature points. Prepared for repository social preview settings; not installed or activated there. |
| [Home screenshot](../assets/presentation/home-v1.8.40.png) | Unmodified original PNG, 1140 × 820. Native installed Windows QA [run 52541265798](https://github.com/michels-lab/FoamLens/actions/runs/52541265798), artifact 18153981583, manifest source `b292e5afa1d9dbb30e1ca4b613c4f2522958eb40`, capture method `Page.captureScreenshot`, embedded version 1.8.40, SHA-256 `d19c88d11482712559ce1142be6c35d93f015dbc32cbdd1210c51a172c2eadd4`. Screen inspected: no case loaded, no project paths or private identifiers visible. Frontend footer v51 is distinct from native packaging version. No other captures committed; Field and Field Compare expose case identifiers. |

Banner/social PNGs were rendered and visually inspected as full images; neither changes the original brand mark or the app. Original QA Home bytes matched the capture receipt before reuse. Native QA evidence does not establish owner visual acceptance or release-binary identity. GitHub light/dark README rendering and exact-head hosted status still require verification. No GitHub settings changed.

## MasterProject — actual research case illustrations

Public source [MasterProject pinned commit](https://github.com/michels-lab/MasterProject/tree/262beb816c1fd26abc70368efac55b68c3efcdf8) accessed read-only. No case files copied into FoamLens, no solver run, no scientific or commercial validation asserted. The current public case catalog and source tree do not provide a complete native volumetric case for A/B; documented compact archive manifests explicitly omit volume fields. Do not invent a full surface/volume temperature distribution or label independent plots as a native FoamLens export.

### Case A — C14-3DA, 9.9 s

- [Public case source](https://github.com/michels-lab/MasterProject/tree/262beb816c1fd26abc70368efac55b68c3efcdf8/cases_3d/C3D_04_rounded_multiblock_pilot/C14_3D_A_faithful).
- Imported 13 additional3DProfiles and three horizontalProfiles native `.xy` files at 9.9 s. Each Git object matched the public source blob (listed below). Each row's scalar `T` was read unmodified; physical coordinates were resolved by using the declared sampling-line axis and start/end from `system/additional3DProfiles` and `system/lineProfiles`. Coordinates converted from m to mm; no interpolation of missing temperatures, extrapolation, volumetric fill, new solver run or physical acceptance.
- 16 lines, 1,220 rows, recorded T range 1421.63–1470.39 K. Used in [main banner](../assets/presentation/readme-hero.png), [social artwork](../assets/presentation/github-social-preview.png) and [full scientific illustration](../assets/presentation/masterproject-case-a-temperature.png). Portfolio rendering produced independently with Matplotlib; not a FoamLens UI capture.
- The line profiles connect only adjacent native observations at their physical X coordinate. The center-plane plots use line names as documented height above the sample base. Scientific interpretation is not part of this change.

| Native file (9.9 s) | Git blob SHA |
| --- | --- |
| `height10_angle135.xy` | `1036bff6f3df9a772b4995b648c466c79556f09e` |
| `height10_angle45.xy` | `5332136a7cbcce87db2bcb60759c92fd62ddaf10` |
| `height10_angle90.xy` | `dd39aae5c0896446587b9fff2002bb36363efcbb` |
| `height20_angle135.xy` | `806f850a4a055cd0c3ab77215033cde6db2f60d0` |
| `height20_angle45.xy` | `bc411604f95202a66707b30af0cb9107e1e040bd` |
| `height20_angle90.xy` | `430cd4126530453e5779622bcb29173d501bd90e` |
| `height30_angle135.xy` | `98602878b137862faedcd98ff269191d706f8bdf` |
| `height30_angle45.xy` | `80942a0b03968ccde591e70f8094912d331abddc` |
| `height30_angle90.xy` | `8a48d1404bab8385ceaa658132981b6cafb2736e` |
| `vertical_xminus10.xy` | `a7d94b9862c00ed7335fece84ea97f81ccdb05a7` |
| `vertical_xplus10.xy` | `e1e759f99b2bf9c60603c4a011e89566ad62c72d` |
| `vertical_zminus10.xy` | `b16103388756081f597f8feacb2e8c727cabeb45` |
| `vertical_zplus10.xy` | `f477b736ad3935ea311251187a6f04f8fb04a8c4` |
| `line_y10mm.xy` | `0f2572cd4b8ee5029a1fad910f1d649025dabe0b` |
| `line_y20mm.xy` | `275678e8e5ce9e18169edc5cfb4a0378915ca9bb` |
| `line_y30mm.xy` | `5f71bd307245f2bd714271f3fcaba38ea0f799e8` |

### Case B — C3D-05

- [Public source CAD](https://github.com/michels-lab/MasterProject/tree/262beb816c1fd26abc70368efac55b68c3efcdf8/cases_3d/C3D_05_step_gmsh_conformal/constant/geometry).
- Original `QuickCupmm.STEP` blob `3fd753e268a3027e1dfb495a13a006b0d82101f5` and `metalmm.STEP` blob `604c63f136dc53443f73fe1259aedde9d798fc42` retrieved and hash-matched. Each contains one solid. CAD tessellation used for [geometry illustration](../assets/presentation/masterproject-case-b-cad.png) only, without editing STEP or producing a CFD mesh; same axis scale, colors are component identifiers. No temperature/pressure/velocity values applied to this geometry.
- Do not use the product repo as a mirror or runtime dependency of MasterProject. Full native field imagery requires a complete, authorized exported input/result directory with actual mesh and time fields, and a real FoamLens session; no screenshot of that kind is included.
