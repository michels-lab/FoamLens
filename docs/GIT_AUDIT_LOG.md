## 2026-12-29 — Granada #156 source-backed solver dictionary evidence

Original #156 Phase/Momentum explorer is already on main via [PR #169](https://github.com/michels-lab/FoamLens/pull/169), merge `e53a5a1ba7333a0b266d4852092b465ffc1b9f77`; prior docs incorrectly described it as unmerged.

New isolated [PR #501](https://github.com/michels-lab/FoamLens/pull/501), branch `granada/156-dictionary-provenance-20261229`, implementation SHA `79ce42c6050a8b2d9068c5fa7cc3afa25e3cc91f`, PR head `e2b6979f2a83d911305250f3024b30fcb89b7f3f`: reuses local dictionary inventory/metadata entries for fvModels, fvOptions, fvSchemes and fvSolution; reports exact source path, region, dictionary path/key/value/dimensions and explicit unreadable/size-limit states; binds this evidence into JSON export and invalidates on metadata change. No second parser, no case mutation, no automatic physical interpretation. #include/macro expansion and runtime activation remain unverified.

Exact PR head `e2b6979f2a83d911305250f3024b30fcb89b7f3f` (implementation `79ce42c6050a8b2d9068c5fa7cc3afa25e3cc91f`): Phase/Momentum push and PR workflows [52538429314](https://github.com/michels-lab/FoamLens/actions/runs/52538429314) and [52538436148](https://github.com/michels-lab/FoamLens/actions/runs/52538436148) PASS on Ubuntu/Windows; ownership [52538435973](https://github.com/michels-lab/FoamLens/actions/runs/52538435973) PASS. Broader Granada [52538435924](https://github.com/michels-lab/FoamLens/actions/runs/52538435924): QuickCup B13 and checkMesh/multipanel PASS both OS, native Windows WebView2 still in progress. Full Windows build [52538435966](https://github.com/michels-lab/FoamLens/actions/runs/52538435966) remains in the original QuickCup fixture. Post-merge main build [52536218067](https://github.com/michels-lab/FoamLens/actions/runs/52536218067) PASS 154/154 including Setup/Portable install and smoke; G21 Authenticode skipped because no signing secret. No release or acceptance milestone claimed. #156 remains open and no acceptance milestone or release is claimed.

## 2026-12-29 — Granada #155 scalable Scientific Case Health; v1.8.40 release reconciled

**Progress remains 8/15 (53%).** Stable [v1.8.40](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.40) is now published from exact source [07c766a0](https://github.com/michels-lab/FoamLens/commit/07c766a0e2fe20fdad724d2a92687c66fdddc08b). Original Windows publisher [52493975943](https://github.com/michels-lab/FoamLens/actions/runs/52493975943) succeeded; independent public Setup/Portable PE and SHA-256 audit [52495671050](https://github.com/michels-lab/FoamLens/actions/runs/52495671050) succeeded. README release metadata corrected; Authenticode remains unsigned/optional.

### Scientific Case Health #155 — scalable local source parsing
- Branch [granada/155-scalable-case-health-20261229](https://github.com/michels-lab/FoamLens/tree/granada/155-scalable-case-health-20261229), draft [PR #500](https://github.com/michels-lab/FoamLens/pull/500), source implementation commit `6f9b0ce5825317258253486ef572a77ebf874f7c` (current PR branch also contains documentation/progress commits).
- Runtime logs are scanned by source-string offsets, avoiding a second full `split()` array; the 4 MiB rejection was removed. Native postrun CSV is scanned row-by-row, preserving every sample without the 4 MiB/10,000-sample caps. Mesh report parser and its independent 12 MiB input-size safety boundary remain unchanged; only solver-log and native postrun CSV ceilings are removed. All processing stays local; strict physical-time ordering, finite-number checks, attribution caveats and `overall: not-certified` remain.
- New regressions cover >4 MiB solver logs, >10,000 CSV samples and multi-megabyte CSV. A first exact run exposed incorrect newline escaping; the follow-up exposed duplicate timestamp retention in the new CSV scanner. Both were corrected and retested.
- Exact candidate [Scientific Case Health workflow 52531302712](https://github.com/michels-lab/FoamLens/actions/runs/52531302712) SUCCESS on Ubuntu and Windows. [Postrun CSV workflow 52531302733](https://github.com/michels-lab/FoamLens/actions/runs/52531302733) SUCCESS on Ubuntu and Windows. Repository ownership regression [52531302721](https://github.com/michels-lab/FoamLens/actions/runs/52531302721) SUCCESS on both OS. Integrated QuickCup B13, checkMesh/multipanel on Ubuntu/Windows and native Windows WebView2 passed on exact head 08051cb; a final source-only follow-up restored the independent 12 MiB checkMesh guard, so all exact-head workflows are rerunning before merge; no merge or release of #500.
- No CAD-owned files, original CFD cases, solver settings or mesh thresholds changed. PR #386/#496 preserved. Overall route stays **8/15 (53%)**; this work does not close an acceptance milestone by itself.

### Current release/documentation reconciliation
- README now points to v1.8.40 stable and its exact source, Windows publisher and independent binary audit. Setup/Portable assets and SHA-256 sidecars exist; release notes disclose unsigned executables and SmartScreen implications.
- Owner post-release visual/physical review remains pending and is not a pre-release gate.
- Master progress synchronization completed through [Michel's Software Standards PR #317](https://github.com/michels-lab/Michel-Software-Standards/pull/317), merged as `568e02fd6bdf30ba0c609072d9dfc98194c704ec`; exact receipt validation [52532275908](https://github.com/michels-lab/Michel-Software-Standards/actions/runs/52532275908) SUCCESS. Master row remains 8/15 and points to this child evidence.

## 2026-12-29 — Premium GitHub presentation pilot (README only)

Read-only presentation audit found that the previous README mixed the product introduction with duplicated release history and contradictory stable-version statements. GitHub's authoritative latest-release endpoint confirms **v1.8.40**, published 2026-12-29, with Windows Setup, Portable, and matching SHA-256 sidecars. The new landing page puts the current download actions, product capabilities, edition guidance, documentation, audit trail, and proprietary license near the top; detailed history remains in `CHANGELOG.md`.

- Proposed on isolated branch: `docs/premium-readme-pilot`.
- Scope: `README.md` and this audit entry only; no source code, workflow, release, product behavior, repository metadata, or Git history rewrite.
- Presentation validation: README links and release asset names/URLs checked against the repository docs index and GitHub latest-release metadata. No build or functional test was needed or run for this documentation-only change.
- Visual asset decision: no hero image added because no approved, current product screenshot/hero asset was verified during this pass.
- Status: PR review required; no change to `main` or release artifacts until merge approval.

## 2026-12-24 — Capture convergence and official v1.8.39 preparation

**8/15 (53%) unchanged.** #497 previous HEAD `45db6cb93f45df6518431b0a41723e5ec7febe87`: 14/16 workflows PASS; Windows stopped in multipanel performance on the obsolete per-ID Camera-shelf CSS assertion, while native WebView2 compact Field showed the capture button inherited hidden launch-shell visibility. Root ownership: the dedicated primary Capture group now owns the same scoped visibility and text-width contract for both original commands and is excluded directly from compact icon-only rules. Native smoke verifies both actions in all camera/context states and real loaded workspace hit-testing. Shared language change now updates visible labels, tooltips and accessible names while preserving physical XYZ orientation. Local Ribbon, full multipanel/performance, G6 25 groups, 95 Node video/PNG/G12 tests PASS; version-consistency full tree still requires hosted checkout. Explicit owner release order: candidate 1.8.39 (only published after exact QA), stable remains 1.8.38. No CAD or original scientific data changed. Prior failed [Windows](https://github.com/michels-lab/FoamLens/actions/runs/51655771784) and [native runtime](https://github.com/michels-lab/FoamLens/actions/runs/51655771754) retained. Master prior checkpoint receipt verified at ec098e3eb11c0677c716b726e8abe5d0786c019e; new receipt follows. No owner review required before publication.
 
## 2026-12-24 — Granada: first-class 3D capture and transaction continuity

**8/15 verified (53%) unchanged.** Base `d784c40043e6b936bbb128f82dafffa468d66718`. Stable [v1.8.38](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.38) source `977e1ee15944a4af44a841092ff46fe501697c23`; exact [Windows](https://github.com/michels-lab/FoamLens/actions/runs/51641472441), [published audit](https://github.com/michels-lab/FoamLens/actions/runs/51641472508), and [scientific video](https://github.com/michels-lab/FoamLens/actions/runs/51641472442) succeeded. New candidate: dedicated first-class Capture group in Field (single original HD photo and video actions); shared 13px control token replaces 7px split label and 11px laptop Play; scientific time refresh cannot rebuild frozen controls during render/save; immediate native save receipts cannot be overwritten by encoding status; shared PNG mode blocks dialog close/switch while busy; control labels linked. New native Windows smoke verifies primary Ribbon placement, bounds and visible label. 51 source tests passed on Node 24.24.0 with FFmpeg and ffprobe; Ribbon scope/ownership suite PASS. Local runner Linux: Windows exact artifact and hosted checks pending. Existing loader regression expected obsolete mutable AppRoot enumeration; repaired assertion to require authoritative embedded extensions and reject old loader. CAD drafts #386 and #496 left intact (Program.cs diff on #386 only CAD IPC). No original CFD data modified or new release claimed; owner review post-release. Central sync pending canonical receipt.

## 2026-12-24 — Granada: complete media export convergence and scientific provenance integration

Merged independently validated #494 into main `47c98846588d3acb91d6ad7ed50552759ce74ed0` after all 5 exact PR workflows passed (including [Windows](https://github.com/michels-lab/FoamLens/actions/runs/51245409855) and [G38](https://github.com/michels-lab/FoamLens/actions/runs/51245409834)). Preserves derived CSV/JSON source classification, original dimensions and operand evidence, not merely labels. Latest stable remains v1.8.37.

#495 v1.8.38 previous head `1fb449d5984c6302564732d1453912097a4c1733`: 16/17 workflows passed; [Windows run](https://github.com/michels-lab/FoamLens/actions/runs/51434134303) stopped at multipanel's compact photo selector. Restored explicit original HD Photo selector and equivalent direct Video selector. Broader local exact-source verification also found stale mounted-inspector preferences fixture; updated it to assert a real source-owned dialog, body attachment, initial restored choices and no duplicate persisted listeners. Separate Video/PNG modes hide unrelated format controls, use independent physical-time summary even when video codec is unavailable, and lock settings/Close while the original scientific export or native save is pending. Native smoke exercises the distinct dialog modes, actual focus, lock/unlock on cancellation, and existing actual frame decoding/save. Local executable Node suites: 241 tests passed, zero failures; private OpenFOAM fixture and VTK input commands excluded from local invocation and remain hosted gates. Main integrated via preserved nonoverlapping branch tree, exact Windows candidate still required; no release or milestone completion claimed.

## 2026-12-23 — Owner-reported hidden video configuration and mixed typography

Evidence: owner screenshot on v1.8.37-era Windows UI, Field workspace with 201 physical times; Export showed ready yet only the request was logged. Base `7374ee0f345ad7a9ccba12c5e270aeacdb691ff2`. Source defect: Ribbon opened a details element inside potentially hidden Inspector and scrolled it, with no visible configuration or download. Source repair: one native dialog owned by v14 original export module, a permanent contextual Export video action beside HD Photo, same dialog for Export and PNG sequence, keyboard focus and cancellation/save guards. Scientific engine and source-time provenance unchanged; both original codec paths retained. Collapsible diagnostics reclaim viewport; common 13px controls and 12px secondary UI typography preserve scientific glyphs. G13's two stale assertions expected pre-G35 mutable directory injection and pre-dataset shelf reparenting; these were updated to enforce the current trusted embedded source contract. Negative regression reproduces hidden-inspector route; exact Windows runtime smoke now checks direct Field action, modal bounds, consistent computed typography and existing real source-video decoding/download. Local original-source suites: 82 Node tests passed; First exact Windows checkMesh/multipanel smoke (51431965841) correctly rejected its hard-coded previous 10px typography assertion; all other Field geometry checks passed. Changed the real rendered assertion to the new 13px requirement and expanded it to both media actions; rerun required. Second run passed 15/16 workflows, including corrected real native geometry. Full Windows source suite stopped at historical title token `Animation / Video`; restored the original bilingual title and ran the complete Field View suite locally successfully. Candidate version 1.8.38 prepared for requested final release; exact Windows candidate validation pending, no publication claimed. Linux local browser attempt blocked because Chromium executable was not installed (wrapper only). User's private 201-time case not available.

## 2026-12-22 — Official v1.8.37 published and audited

**8/15 (53%) unchanged.** [Stable v1.8.37](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.37) is published from exact source `78da4ee7e5f9054f9b594e9175d9e0284822b4b8` with Setup/Portable and both SHA-256 sidecars. The [official Windows publisher](https://github.com/michels-lab/FoamLens/actions/runs/51244558425) completed SUCCESS including real QuickCup, install/launch and G5 36-slot rendered evidence, and actual published binary/checksums. Independent [public release audit](https://github.com/michels-lab/FoamLens/actions/runs/51246317319) SUCCESS. Authenticode optional, unsigned. [Master initial receipt](https://github.com/michels-lab/Michel-Software-Standards/commit/2bed7ee2ff43d71cb269e3eb956d860b10a96900) validated and merged; final publication receipt follows. #493/#494 are separate source candidates, no claim they are in the released installer. PENDING POST-RELEASE OWNER REVIEW; experimental CAD #386 separate.

## 2026-12-22 — Granada: direct CAD, Setup and scientific source integrity

**8/15 (53%) → 8/15 (53%).** #492 merged at `78da4ee7e5f9054f9b594e9175d9e0284822b4b8`; #491 also closed as merged. Exact PR six workflows passed, including actual Foundation 13/14 core and snappy, 35,208 / 42,560 cells, 1,536 wall faces each, 0.875 m³ fluid volume and zero measured thickness error on synthetic cuboids. Windows Setup/Portable, real QuickCup and automated render passed. Official release publisher [51244558425](https://github.com/michels-lab/FoamLens/actions/runs/51244558425) is running; latest confirmed stable remains v1.8.36 at this checkpoint. Exact merged native CAD [51244558463](https://github.com/michels-lab/FoamLens/actions/runs/51244558463) passed. No claim of solver readiness or arbitrary CAD success.

- [#493](https://github.com/michels-lab/FoamLens/pull/493), `3227a096e60984e34352513f6f4f2d55b9ba862a`: original residual root-only pairing false-positive reproduced, exact source/root/subiteration/clock pairing, derived difference exclusion and missing physical End-time guard. Full original Node suite plus negative cases PASS; hosted health and postrun suites PASS, Windows QA pending.
- [#494](https://github.com/michels-lab/FoamLens/pull/494), `9a0b23f394aba0494be3b36d9cc85b1d6972f5cb`: original export false native classification reproduced, consistent derived provenance, retained reported sourceKind and explicit no additional alignment semantics. 35 Node checks + 23 SVG groups PASS; G38 hosted PASS, Windows pending. Neither follow-up is part of v1.8.37.
- No scientific original files changed. Owner B14/C14 and visual review pending after release. #386 remains separate. Master synchronization through canonical validated receipt, pending at this checkpoint.

## 2026-12-19 — Direct wall topology and Windows Setup convergence

**8/15 (53%) unchanged.** Verified v1.8.36 published 2026-12-18 at source [64688ea](https://github.com/michels-lab/FoamLens/commit/64688ea856870984895f3c807777bc108a15eb29); 15/15 exact-main workflows succeeded including [Windows](https://github.com/michels-lab/FoamLens/actions/runs/50347306220), [native CAD](https://github.com/michels-lab/FoamLens/actions/runs/50347306197), [audit](https://github.com/michels-lab/FoamLens/actions/runs/50347306219). Prior advanced snappy had zero actual full layers, so the new explicit direct cuboid route constructs wall-normal physical bands rather than loosening checkMesh or pretending extrusion succeeded. Native quality and measured columns must agree. The synthetic 1 m domain / 0.5 m cavity plan has 1536 wall faces; one and two layer plans predict 35208 and 42560 cells respectively. Actual widths and volume must be independently verified from generated topology. Integrate the owner's non-misleading installer change (#491) on current base, with fresh Windows tests. No physical acceptance claimed. General CAD #386 remains separate. Candidate 1.8.37, not yet published.

## 2026-12-18 — Correct generation versus independent checkMesh threshold

Exact [1392c92](https://github.com/michels-lab/FoamLens/commit/1392c926e7b8adb06d179da068e1b4c177a6a715) regressed Foundation 13/14 snappy-advanced after an automated change mistakenly treated the generation dictionary as the independent checkMesh threshold. [CAD 50261104673](https://github.com/michels-lab/FoamLens/actions/runs/50261104673) reports 24 low-weight faces (minimum 0.0305451447252 in 13) against 0.05, while 16 other PR workflows, including Windows, succeeded. The earlier 7e2afdf candidate passed the unchanged native checkMesh. The repaired generator explicitly shares the 0.05 lower bound; the checkMesh command remains unchanged. The native verification also recomputes volume and each wall plane/area from actual polyMesh and parses final nSurfaceLayers instead of treating the requested count as generated. Reports/CSV distinguish unavailable and incomplete coverage. v1.8.36 candidate requires new exact-head QA; stable remains v1.8.35 until publication.

## 2026-12-16 — Video preferences through the mounted panel

[Windows validation at 5ee5bb7](https://github.com/michels-lab/FoamLens/actions/runs/49980729059) passed version checks, then stopped at a test requiring three adjacent strings in the installer function. New summary listeners broke the string match. The regression now invokes the production mount twice against the preference bridge and parsed panel options. It asserts AVI and MP4 restoration before the first refresh, one listener, one subsequent native write, preserved photo and PNG choices, and no initial write. Removing restoration, binding or initial refresh independently failed this test. All 104 selected local Node tests passed. Windows validation remains required.

**Seguimiento de #490 · 16-dic-2026.** La revisión [25461e9](https://github.com/michels-lab/FoamLens/commit/25461e97e71c3181066d3ed0d46f29fe54be45a6) superó las pruebas de video, Field y QuickCup. El [build](https://github.com/michels-lab/FoamLens/actions/runs/49917478331) se detuvo porque al actualizar el README se había quitado el nombre canónico de Desktop exigido por la comprobación de versión. Fallo reproducido y corregido en la presentación de la versión oficial. La comprobación original pasó localmente sin modificarla. El instalador con verificación de huella requiere la nueva ejecución.

## 16 de diciembre de 2026 · Grabación científica de Windows · [PR #490](https://github.com/michels-lab/FoamLens/pull/490)

**8/15 (53 %) → 8/15 (53 %)**. La estable comprobada es [v1.8.35](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.35), [fuente](https://github.com/michels-lab/FoamLens/commit/d5845c87788e8155aec44d0275f1b37dd75f3c37), [publicador](https://github.com/michels-lab/FoamLens/actions/runs/49357799025) y [auditoría](https://github.com/michels-lab/FoamLens/actions/runs/49357799214). El desarrollo de video se valida aparte.

- El verificador lee cabeceras, dimensiones, reloj e índice AVI y contrasta cada JPEG con la muestra original. El contador ya no se toma de la solicitud. La memoria temporal de verificación se limita a un bloque de entradas y un fotograma comprimido a la vez. Auto conserva temporalmente las imágenes comprimidas hasta terminar o superar el límite de RIFF.
- La barra y la grabación usan una misma decisión de formato. El resumen distingue tiempos físicos, último instante incluido y duración de reproducción prevista. Un cambio de intervalo, paso, resolución, FPS, formato, anotaciones o fuente cancela la entrega.
- Windows asocia cada respuesta de guardado al blob solicitado y comprueba el tamaño en disco. La prueba de instalación compara además el SHA-256 del archivo con el original en memoria.

**Evidencia inicial**. [Video Windows/Ubuntu](https://github.com/michels-lab/FoamLens/actions/runs/49915120592) y [Field](https://github.com/michels-lab/FoamLens/actions/runs/49915120973) aprobados en [9c46085](https://github.com/michels-lab/FoamLens/commit/9c460856433c73f8fa68aece02d512c22e20071b). [QuickCup, Portable e instalación de Windows](https://github.com/michels-lab/FoamLens/actions/runs/49915121053) aprobados en esa misma revisión con AVI 1280 × 720 de dos tiempos físicos. Este registro distingue esa primera revisión del cambio posterior de barra y guardado, que requiere su propia ejecución. [Calidad CAD](https://github.com/michels-lab/FoamLens/actions/runs/49915120878) mantiene el fallo estricto de snappyHexMesh 13/14 independiente del video. Sin cambio de versión ni publicación en este corte.

### Origen, reproducciones y reentrada

En f22508a, los controles de [video](https://github.com/michels-lab/FoamLens/actions/runs/49907856607) y [Field](https://github.com/michels-lab/FoamLens/actions/runs/49907856612) buscaban una secuencia literal anterior al respaldo de Auto. [Windows](https://github.com/michels-lab/FoamLens/actions/runs/49907856651) se detenía antes del ejecutable. La prueba aislada de la cabecera aceptaba un conteo inventado. Su JPEG de ejemplo tenía una tabla mal formada tolerada por el decodificador. Se conservó como negativo. La barra seguía requiriendo MediaRecorder por separado. La confirmación anterior liberaba todas las URL pendientes, incluso si pertenecían a otra escritura.

Se reprodujeron el conteo falso, la captura sin pista utilizable y el bloqueo de Auto. Nuevas regresiones ejecutan vaExport con tiempos sintéticos 0, 0.125 y 20 s, pérdida de códec al inicio, durante captura y al finalizar, cancelación, cambio de catálogo y recibos tardíos. FFmpeg decodificó rojo, verde y azul en ese orden. Estos colores prueban la secuencia, no representan una simulación. El ensayo local de Chromium no inició por falta del binario. La prueba empaquetada de Windows usa WebView2 y el caso de CI.

Reentrada en la rama fix/granada-video-avi-recording-20261216, base 0c0a95e100657938c2a22fcd6147731bc108e4aa. Verificar el último SHA de #490 con la barra, el archivo y su huella en Portable e instalado. Mantener #386 separado y sin rebajar checkMesh. Revisión humana posterior a la publicación.

## Bitácora verificable FoamLens Granada — 14-dic-2026: release v1.8.32 verificable y fidelidad científica del ZIP

**Avance global: 8/15 (53%) → 8/15 (53%), sin inventar hitos.**

[PR #483](https://github.com/michels-lab/FoamLens/pull/483) fusionado 8e46d1f1c0b392a80d5a98aebfaf089cb88dc38b y [estable v1.8.32](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.32) publicada como Setup Windows + Portable + dos SHA-256. [Publisher protegido QuickCup/Windows instalado/G5](https://github.com/michels-lab/FoamLens/actions/runs/49327882160) SUCCESS; [auditoría independiente de binarios PE públicos descargados, tamaño y checksum](https://github.com/michels-lab/FoamLens/actions/runs/49330514745) SUCCESS; [G23 vida del perfil/instalador](https://github.com/michels-lab/FoamLens/actions/runs/49327881954) SUCCESS. Contiene el verificador ZIP foto HD, multipanel y PNG de tiempo físico desde los verificadores originales del [#482](https://github.com/michels-lab/FoamLens/pull/482), sin reabrir casos CFD.

**Nueva reparación de origen, pendiente de integrar:** [#484](https://github.com/michels-lab/FoamLens/pull/484) reproduce que el auditor antiguo aceptaba recibo de captura t=20 s e identidad física original t=22 s pese a SHA rehash correcto. El generador y auditor ahora comprueban campo, componente, tiempo y escala de la región principal, duplicados de escala, paneles y tamaños, manteniendo tiempos auténticos independientes en regiones secundarias; archivos antiguos sin anotaciones quedan explícitamente calificados como no verificables en físico. Suite científica ZIP/PNG Windows+Ubuntu anterior PASS; nuevo HEAD con refuerzo campo/componente y Windows real aún bajo CI. Esta funcionalidad NO está distribuida en v1.8.32.

**Límites:** Foundation 13/14 snappyHexMesh experimental #386 continúa FAIL con 144/132/585 celdas cóncavas y 24 caras lowWeight; no hubo cambios a checkMesh, OpenFOAM ni datos CFD. Revisión B14/C14 y hardware WSL por propietario después de publicación, aún no certificada. G37 B13 3+3 es gate independiente [49327882006](https://github.com/michels-lab/FoamLens/actions/runs/49327882006), no atribuir PASS hasta finalizar.

## 2026-12-14 — Granada: unified original scientific ZIP verification source (QA pending)

- [PR #482](https://github.com/michels-lab/FoamLens/pull/482) on isolated `feat/granada-20261214-unified-scientific-zip-audit` includes functional original v15 Ribbon, v16 figure/panel ZIP verification, v24 native preflight, original scientific negative tests and dedicated cross-platform scientific CI trigger. No numerical source/mesh/temperature field or research file was edited. No Developer Edition and no RC.
- Original case-free read-only verifier handles one original scientific HD photo/figure/panel ZIP or complete multipart physical-time PNG sequence ZIPs. Dispatch is based on source manifest schema and original ZIP CRC, never file name. Photo/figure audit remains usable without animation backend; frame chains require original SHA verifier. Unknown schemas, corruption, overbudget files, impossible source-claimed scale/time metadata and incomplete chains fail closed. Native UI source-owned busy indicator never enables failed report export; scale details show recorded units/ranges and explicit NOT CFD validation boundary.
- **Source evidence:** isolated direct source V8 JS syntax PASS and original source dispatch positive/negative runtime checks PASS. Dedicated [scientific Windows/Ubuntu](https://github.com/michels-lab/FoamLens/actions/runs/49298487356) and [QuickCup native Windows Setup/Portable/G5](https://github.com/michels-lab/FoamLens/actions/runs/49298487460) are QUEUED/PENDING at recording. No integration, installer or post-release PASS for this feature until exact-head CI and any necessary corrections.
- Latest **official stable v1.8.31** [download](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.31), exact release source `5b54a24d6080a127cc1ed33cc1d0bf33b1fde009`; [original protected publisher](https://github.com/michels-lab/FoamLens/actions/runs/49276952430) SUCCESS, [independently downloaded public PE+sidecar audit](https://github.com/michels-lab/FoamLens/actions/runs/49278630834) SUCCESS. Global progress **8/15 (53%) unchanged**, human B14/C14/WSL PENDING POST-RELEASE OWNER REVIEW; experimental Foundation13/14 snappy #386 remains strict checkMesh FAIL.

## 2026-12-13 — FOAMLENS OFICIAL v1.8.30 · integridad pública confirmada

- [PR #479](https://github.com/michels-lab/FoamLens/pull/479) fusionado en el commit exacto `8bb41cbccece9e3567d63919f4911c992ea6383c` (versionado de Setup/Portable y corrección original del ciclo de vida de exportación video, PNG y auditoría ZIP). [Publicador oficial](https://github.com/michels-lab/FoamLens/actions/runs/49131870268) **SUCCESS**, QuickCup auténtico, build Windows completo, instalador, portátil, ejecución, controles G5 y publicación de cuatro assets reales.
- [Release estable v1.8.30](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.30) publicada el 13-dic-2026, no pre-release y no Developer Edition. El tag `v1.8.30` apunta a `8bb41cb`. Setup SHA-256 `093a359ee9d664d338a63490bbb9d2c07df3f1cbbf02ade33f19c790f8ea29a4`; Portable SHA-256 `8df5dba2ea7bf2ff2922bb9707c40b41bcf305ec6c52a1055c6e80ebf31ed5f5`. Ambos sidecars publicados.
- [Auditoría independiente](https://github.com/michels-lab/FoamLens/actions/runs/49132995643) **SUCCESS**: comprobó tag/source exacto, descargó binarios y sidecars públicos, validó PE/tamaños/SHA-256. [G23 real perfil/reinstalación](https://github.com/michels-lab/FoamLens/actions/runs/49131870279) **SUCCESS**; [video científico](https://github.com/michels-lab/FoamLens/actions/runs/49131870277) y [PNG/ZIP](https://github.com/michels-lab/FoamLens/actions/runs/49131870373) **SUCCESS** en `main`.
- **Límites preservados:** CAD experimental `snappyHexMesh` Foundation13/14 #386 todavía falla científicamente, con 144/132/585 celdas cóncavas y 24 caras de baja ponderación. No se relajó `checkMesh`, no se certificaron mallas no conformes, no se inventaron datos CFD. Aceptación física/visual B14/C14/WSL del propietario posterior al release. Avance global **8/15 (53%)**, sin nuevo hito asumido.

## 2026-12-13 — Granada: fuente científica PNG/ZIP y tiempo físico, próxima estable v1.8.30

- Implementación real [#477](https://github.com/michels-lab/FoamLens/pull/477) fusionada como d25dc056c6230238a4744e8a20ff109c7cc1e7b9: secuencias PNG científicas y auditoría ZIP offline accesibles desde la cinta Export; regresiones científicas Windows/Ubuntu y Windows Setup/Portable/QuickCup/G5 del [run 49080808337](https://github.com/michels-lab/FoamLens/actions/runs/49080808337) SUCCESS.
- Corrección original [#478](https://github.com/michels-lab/FoamLens/pull/478) fusionada como 438215055e0e92ee60c6dd0e75c4f3a40ecc2877: evita tiempo cero falsificado por conversión de raw OpenFOAM y rechaza índices ambiguos. Pruebas originales de escala/video/Windows SUCCESS antes del merge.
- Este branch prepara únicamente la versión interna 1.8.30; NO es publicación ni evidencia de su Setup/Portable. La última estable pública sigue siendo v1.8.29. Falta QA nativa de la fuente versionada, integridad de instalador/Portable y auditoría de descargas. El CAD snappyMesh #386 continúa fallando y está fuera de la declaración solver-ready. Progreso global 8/15=53% intacto.

## FoamLens Granada 2026-12-12 — Native Foundation WSL scientific v1.8.29 officially released

**Overall 53% (8/15) → 53% (8/15); no invented milestone.** Functional [#474](https://github.com/michels-lab/FoamLens/pull/474) merged `651d074` with selected WSL distro, exact Foundation 13/14 preflight, SHA-256+nonce original input staging and native `polyMesh` multi-region faces/interface area and normals. Original CAD native core suites 13/14 and [Windows installed/portable QuickCup/G5 candidate](https://github.com/michels-lab/FoamLens/actions/runs/49022336903) PASS. Old overlapping #405 closed as superseded, not marked merged. First v1.8.29 version candidate failed true README/front-end identity regression; corrected source, not test, in `6fb0973`, exact [Windows candidate](https://github.com/michels-lab/FoamLens/actions/runs/49024282070) PASS.

[**Official stable v1.8.29**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.29) released from exact [`ba7dd66`](https://github.com/michels-lab/FoamLens/commit/ba7dd66f4c2c55137bf28b7e9ac2a4912d22cf69), public Setup, Portable and two SHA-256 sidecars. [Protected publisher](https://github.com/michels-lab/FoamLens/actions/runs/49025365308) **SUCCESS** QuickCup/native Windows/G5/public downloaded assets; [independent postpublication audit](https://github.com/michels-lab/FoamLens/actions/runs/49026494852) **SUCCESS**; [two Windows reinstall/Unicode/profile runs](https://github.com/michels-lab/FoamLens/actions/runs/49025365537) PASS. Personal WSL/B14/C14 physical/visual review follows stable release.

**Unsolved genuine science:** strict experimental `snappyHexMesh` Foundation13/14 #386 FAIL (144/132/585 concave, 24 low interpolation weights), also 96 concave with snapping OFF at refinement interface. Actual `cellLevel`, `owner/neighbour`, `concaveCells` proof documented on [#386](https://github.com/michels-lab/FoamLens/pull/386). This is **root-cause diagnosis, not a fix**; no `checkMesh` threshold relax, no solver-readiness or simulated physics claim.

## Operación Granada 2026-12-12 — FoamLens v1.8.28 oficial y científicamente trazable

**Avance 53% (8/15) → 53% (8/15), sin inflar hitos.** [Versión estable v1.8.28](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.28) publicada desde [`1c1d574`](https://github.com/michels-lab/FoamLens/commit/1c1d574e42548a71a9fd095ced45553654af08ab), Setup + Portable + dos sidecars SHA-256. [Publicador protegido](https://github.com/michels-lab/FoamLens/actions/runs/49015494259) SUCCESS: QuickCup real, Windows instalado/Portable, G5 36/36 y descargas comprobadas. [Auditor independiente postrelease](https://github.com/michels-lab/FoamLens/actions/runs/49016633626) SUCCESS: binarios públicos y checksums. Aceptación física/visual de Michel con casos privados B14/C14 se mantiene **post-release**.

**Trabajo de código:** raíz de falso rechazo de nombres ZIP corregida en [`0d01d51`](https://github.com/michels-lab/FoamLens/commit/0d01d51a52fdeaf99ae096b4b37036f5a982245f), **41/41 Windows y 41/41 Ubuntu**, sin modificar resultados CFD. [PR #472](https://github.com/michels-lab/FoamLens/pull/472) fusionada como [`2ae3cb5`](https://github.com/michels-lab/FoamLens/commit/2ae3cb5cde33b07e4f4bba3a60835c651df78929) incluyó auditoría original por vista/caso/región/campo/unidad/tiempo físico, overlays, secuencias y multipart ZIP. [PR #469](https://github.com/michels-lab/FoamLens/pull/469) integró el Windows versionado con figuras 2D, Time Series y HD Photo, validado después en main [49014433684](https://github.com/michels-lab/FoamLens/actions/runs/49014433684).

**Pendientes reales:** `snappyHexMesh` experimental Foundation 13/14 [#386](https://github.com/michels-lab/FoamLens/pull/386)/[#405](https://github.com/michels-lab/FoamLens/pull/405) falla calidad estricta ([CI](https://github.com/michels-lab/FoamLens/actions/runs/49015494276)); excluido de esta estable, sin relajar `checkMesh`. Verificar independientemente G37 seis ciclos B13, propietario B14/C14 post-release. No Developer Edition ni resultados físicos inventados.

### Actual native OpenFOAM Foundation 13/14 CAD results — Granada 2026-12-12

[CI exact CAD previous head 0a7af5f](https://github.com/michels-lab/FoamLens/actions/runs/49006529139) **COMPLETED**: `core` Foundation 13/14 **PASS**, `cad-surface` **PASS**, `cartesian-host` **FAIL** (NativeCartesianMesh.SelfTest:326, `Snappy dictionary self-test failed.`). Root confirmed in source: after switching physical retained point to (0.41, 0.43, 0.37) to avoid cell-face ambiguity, the self-test expected rounded decimal text, while original native G17 writer correctly emits round-trip doubles (e.g. 0.41 -> 0.40999999999999998). Repaired **in owning CAD #386** head [`66090525`](https://github.com/michels-lab/FoamLens/commit/660905252cb7a877a09f4e35903b7d43ff97a977), using independently parsed exact physical doubles and negative wrong/duplicate/renamed insidePoint fixtures. [Original native CAD CI](https://github.com/michels-lab/FoamLens/actions/runs/49010145905) / [Windows CI](https://github.com/michels-lab/FoamLens/actions/runs/49010145876) of that new exact head were **QUEUED/PENDING**. No PASS inferred on new source.

**Unresolved native scientific problem:** original `snappyHexMesh` strict Foundation 13 and 14 **FAIL**; observed concave transition cells at castellated phase single 216, multi 132, advanced 708; snapped advanced 489. Conformal-band alternative showed 96 underdetermined cells. Strict `checkMesh` unchanged; these outputs are **NOT** solver-ready or scientifically equivalent to approved mesh. No release; latest stable v1.8.27. Main PR #472 PNG source changes remain DRAFT pending its own exact tests. Global 8/15 = 53%, unchanged.

### 2026-12-12 · Corrección de cierre de fuente y CI (no integración)

SHA exacto **`8051d753296cd9f2457542be1599e482c5f8a5cc`** de la PR [#472](https://github.com/michels-lab/FoamLens/pull/472), que agrega a los paquetes anteriores la relación estricta entre `caseId` original de OpenFOAM en la vista A y el del fotograma físico (fixtures negativos B13/C14). Las pruebas semánticas directas de esa relación fueron **5/5 PASS** en V8 junto al conversor físico original; no son tests nativos. La suite original [PNG Node24 Windows/Linux](https://github.com/michels-lab/FoamLens/actions/runs/49009805487), [Windows build](https://github.com/michels-lab/FoamLens/actions/runs/49009805495), [ownership](https://github.com/michels-lab/FoamLens/actions/runs/49009805472) y [Granada](https://github.com/michels-lab/FoamLens/actions/runs/49009805492) estaban **queued/pending** en el corte, por tanto **NO MERGE / NO RELEASE**, 8/15=53% sin promoción. Fuente `main` independiente de esta PR, respetar cambios de otros agentes y CAD #386/#405. Oficial v1.8.27.

## Granada 2026-12-12 — Fuente original de figuras PNG de tesis (A/B/C/D, metal/molde y ZIP)

**Producto: 8/15 = 53% antes/después; no release ni merge.** [PR #472](https://github.com/michels-lab/FoamLens/pull/472), **DRAFT**, HEAD [`1113072`](https://github.com/michels-lab/FoamLens/commit/111307210eb0ef5fac1e5876f0eadad6f4a9d756). Modificados solamente los dos archivos originales `v35-scientific-frame-sequence.js` y `desktop/tests/scientific-frame-sequence.test.cjs`.

**Entrega funcional:** validación física nativa/nearest/tolerance/interpolated/difference con delta/pesos y conteos por vista; unidades mostradas comparadas contra el conversor original `pmUnitFromDimensions`, y dimensiones originales de la región OpenFOAM A/B/C/D (Kelvin no se confunde con velocidad); barras con campo, región, reloj y escala probados sin duplicados. Los ZIP conservan selección independiente de región, visibilidad, campo, storage, componente, opacidad y paleta, comparándola con la evidencia de la escena original metal/molde/oculta por instante, sin falsos errores para región medida deliberadamente sin colorear; archivos ZIP anteriores sin esta sección siguen aceptados. Los lotes se distinguen por rango de tiempo físico, resolución, SHA de sesión y ordinal; nombres de archivos Windows acotados con identidad SHA para casos extensos. Fuente original preservada: ninguna modificación del CFD, interpolación numérica original ni píxeles PNG.

**QA reproducida y alcance:** sintaxis completa de código y de suite original JavaScript **PASS**; múltiples ensayos semánticos ejecutando las funciones originales con la tabla original de dimensiones en V8 **PASS**: T/K frente a U/m/s, base física falsa, mold alpha1, escalas intercambiadas, campo/opacidad/paleta manipulada, hidden geometry, no-color medido, ZIP viejo y filename Windows. Esto es **validación parcial real**, no una suite Node original ni WebView2/Setup/Portable. [Original Node24 Windows+Ubuntu](https://github.com/michels-lab/FoamLens/actions/runs/49009580122), [Windows build](https://github.com/michels-lab/FoamLens/actions/runs/49009580077), [ownership](https://github.com/michels-lab/FoamLens/actions/runs/49009580082) y [Granada](https://github.com/michels-lab/FoamLens/actions/runs/49009580118) constan **QUEUED** en el corte; no se fusionó por falta de gates. CAD original [#386](https://github.com/michels-lab/FoamLens/pull/386) sigue DRAFT con errores estrictos de concavidad snappy y [#405](https://github.com/michels-lab/FoamLens/pull/405) conserva dueño WSL. Release v1.8.28 [#469](https://github.com/michels-lab/FoamLens/pull/469) DRAFT; oficial estable **v1.8.27**. Revisión humana posrelease y no convertida en gate previo. Próximo trabajo: logs originales exact-SHA, corrección de CI, rebase/merge controlado y QA final; no falsificar PASS.

## 2026-12-12 — Granada científica: secuencias PNG de tesis con procedencia real por panel

**Avance global 8/15 = 53% antes y después, sin publicación.** Nueva PR [#472](https://github.com/michels-lab/FoamLens/pull/472), rama independiente de CAD, head candidato [`556218e`](https://github.com/michels-lab/FoamLens/commit/556218e52a9e17c005a0881ac935b4ec4ac49b03), **DRAFT, NO MERGED**. Su módulo original `v35-scientific-frame-sequence.js` pasó de validar solamente orden textual y CRC/SHA de ZIP a contrastar *relaciones físicas* entre sourceTime/renderedTime/targetTime, bases native/nearest/tolerance-match/interpolated/difference, delta y peso exacto de interpolación; diferencias A−B exigen dos operandos con procedencia independiente. Regiones OpenFOAM field/hidden/geometry-only ya no admiten estados o tiempos inventados; campos y unidades del scale bar se cotejan con la fuente física y se rechazan rangos no finitos, rutas o campos cruzados. Conserva unidades compuestas `m/s`, `W/(m K)`, unidad desconocida explícita `null` y campos cualificados `phaseChangeSource:alpha1`. El motor original agrega a exportación y verificación posterior de ZIP simple/multipartes el recuento por panel de cuadros OpenFOAM nativos y cuadros interpolados/comparados/derivados, con visualización bilingüe. No altera ningún valor/campo CFD, geometría ni PNG original.

**Validación ejecutada:** `new Function` sobre fuente productiva y regresiones JS exactas PASS; pruebas V8 focalizadas de contrato real native/difference/nearest, campo cualificado, escala del campo correcto, región oculto/geometría y delta falsificado PASS. Eso NO equivale a los tests Node24 completos ni a una imagen WebView2, QuickCup o instalador. [CI PNG original Windows+Ubuntu](https://github.com/michels-lab/FoamLens/actions/runs/49008077611) y [compilación Windows](https://github.com/michels-lab/FoamLens/actions/runs/49008077652) en cola/pending en el corte consultado de PR; la suite debe ejecutarse sobre el HEAD final. El CAD/WSL [#386](https://github.com/michels-lab/FoamLens/pull/386) sigue DRAFT con `snappyHexMesh` estricto fallando por celdas cóncavas; [#405](https://github.com/michels-lab/FoamLens/pull/405) conserva su ownership y el versionado [#469](https://github.com/michels-lab/FoamLens/pull/469) v1.8.28 permanece DRAFT. Oficial estable verificada v1.8.27; no RC ni release. Próximo gate: ejecutar original Node24/Windows/OpenFOAM exact-head y corregir cualquier fallo, después reconciliar `main` y validar antes de fusionar/publicar. Revisión humana del propietario pospublicación.

## 2026-12-12 — Granada CAD/WSL root-source, existing PR #386: scientific safety & provenance

**8/15 = 53% antes → 53% después; versión oficial estable v1.8.27.** [PR #386](https://github.com/michels-lab/FoamLens/pull/386) permanece **DRAFT / NO MERGED**, head candidato [`0a7af5f`](https://github.com/michels-lab/FoamLens/commit/0a7af5fcfe2cdf8e97716e32eb406453c451eeac). Cambios *de código en la rama propietaria* (sin crear PR nueva): C# original rechaza retained points dentro/sobre cuboides STL cerrados y con orientación comprobada, o en caras conocidas de `blockMesh`; nunca deduce pertenencia a un sólido arbitrario de su bounding box. UI conserva **bytes exactos** de STL al confirmar IDs de piezas/capas y antes de iniciar WSL; invalida cambios con mismos nombres/tris y compara SHA-256 del STL original congelado contra `stagingInputs` devueltos. C# calcula otra vez SHA-256 de entradas originales **después** del comando nativo; detecta mutaciones aunque tengan igual longitud, sin copiar la malla generada. Se añadieron pruebas negativas de contenido mutable, puntos en sólido/plano, rechazos de identidad, WSL manifest cambiado, swaps y SHA. Ejecución local original: **37 grupos JS en adaptador V8 PASS**, con crypto inyectada en adaptador; NO equivale a hash real de Node/WebView2, ni a C# compilado ni checkMesh. GitHub del head `0a7af5f`: [CAD/FOAM 49006529139](https://github.com/michels-lab/FoamLens/actions/runs/49006529139) y [Windows 49006529141](https://github.com/michels-lab/FoamLens/actions/runs/49006529141) aún **QUEUED** en corte. El fallo científico original no se ha cerrado: transiciones octree/castellated de snappy originan celdas cóncavas; 144/132/585 y 24 pesos bajos avanzados en logs históricos. Los controles de recuperación con `Mesh OK` son **alternativas geométricas explícitas**, no equivalencia de la malla original ni aceptación solver. No cambiamos umbrales. [PR #405](https://github.com/michels-lab/FoamLens/pull/405) conserva su ownership WSL y [#469](https://github.com/michels-lab/FoamLens/pull/469) versión Windows 1.8.28 sigue DRAFT/no release. Reentrada: CI exacta y corrección científica restante sin degradar QA; revisión humana del usuario pospublicación únicamente.

## 2026-12-12 — Granada exact-SHA: native video source repaired and merged

PR [#449](https://github.com/michels-lab/FoamLens/pull/449) merged `288d182` for original HD Photo B preview WebView2 controls and invalidation. PR [#471](https://github.com/michels-lab/FoamLens/pull/471) merged [`b8dcad21fd10031d03a9fa3127aa61e47ebc81ba`](https://github.com/michels-lab/FoamLens/commit/b8dcad21fd10031d03a9fa3127aa61e47ebc81ba) for original frame-triggered physical video capture after OpenFOAM render, explicit fallback and cleanup, source guards and honest provenance. Exact-head native scientific video 48998885267, ownership 48998885361, Granada 48998885368, Windows Portable/Installed Setup actual science 48998885362 **all SUCCESS**; no release run, publisher SKIPPED. Main and v1.8.28 draft [#469](https://github.com/michels-lab/FoamLens/pull/469) reconciled [`431a456`](https://github.com/michels-lab/FoamLens/commit/431a4562d138fd539a723bc7112f138bc0857f94). Native CAD strict snappy Foundation 13/14 remains FAILED (144,132,585 concave; 24 low weights), owners #386/#405. 8/15 (53%) unchanged, official stable v1.8.27; owner visual/physical POST-RELEASE.

## 2026-12-12 — Granada: captura de video físico por frame, regresión HD nativa integrada y Windows 1.8.28 reconciliado

- **Función HD integrada**: [PR #449](https://github.com/michels-lab/FoamLens/pull/449), squash [288d182](https://github.com/michels-lab/FoamLens/commit/288d182fcfcf026235e9b5bdab7ee2aef9b39ada). Pruebas de WebView2 instalado sobre el PNG original View B, invalidación de ejes/tiempo y revocación de recursos. Tests Windows/QuickCup exitosos en SHA del PR; fallos snappy CAD independientes NO pasaron.
- **Video original, nueva función verificable**: [PR #471](https://github.com/michels-lab/FoamLens/pull/471), HEAD `0906c14638edcf307ea91dcc7b33e0f6d7644fb0`. En `v14-animation-export.js`, cuando WebView2 ofrece `requestFrame`, el `captureStream(0)` solo solicita captura tras renderizar físicamente cada tiempo validado, evitando capturas de transición/frames antiguos durante carga; fallback temporizado explícito si falta API, cierra el stream de prueba y aborta si el track termina. `sourceSampleMappingVerified:false`: conteo de muestras MP4 no acredita correspondencia 1:1. Pruebas negativas en archivo original, [CI científico original 48998885267 SUCCESS](https://github.com/michels-lab/FoamLens/actions/runs/48998885267), sin afirmar Windows integral hasta cierre de su run.
- **Windows 1.8.28**: [PR #469](https://github.com/michels-lab/FoamLens/pull/469) solo preparación DRAFT; merge de reconciliación `a9913e5cdf44bbf9408b52cdb5a6ec06105388a1` conserva los 10 paths de versión y el main con HD nativo. CI del SHA nuevo no aceptado todavía. Sin tag ni instalador publicado. **CAD realmente rojo**: Foundation 13/14 `checkMesh` ve 144/132/585 celdas cóncavas y 24 caras de pesos bajos en avanzado, corresponde a [#386](https://github.com/michels-lab/FoamLens/pull/386) y [#405](https://github.com/michels-lab/FoamLens/pull/405), no rebajar umbrales.
- **Progreso global**: 8/15 = **53% → 53%**; última estable oficial `v1.8.27`; validación personal física, visual y B14/C14/DPI del propietario POST-RELEASE. Gates automatizados Windows/Setup/Portable/QuickCup, procedencia y CAD aplicables pendientes. No se simuló publicación ni aceptación física.

## 2026-12-12 — Granada: updater seguro integrado y release Windows reunificada

- **[PR #470](https://github.com/michels-lab/FoamLens/pull/470) fusionado**: commit [6ee988f](https://github.com/michels-lab/FoamLens/commit/6ee988f22538ca29d8cb74ade90b68d463b316d7). Verificador oficial de URL/checksum en codigo de produccion rechaza tags beta/RC, cuatro componentes o no canonicos antes de descargar/ejecutar actualizaciones; SHA256, origen HTTPS y consentimiento originales intactos. **12 checks SUCCESS exact-head**, incluidas pruebas nativas C# Windows/Ubuntu, WebView2, QuickCup y Windows instalado Setup/Portable; publica SKIPPED intencionalmente.
- **[PR #469](https://github.com/michels-lab/FoamLens/pull/469) preparado, no fusionado**: commit de reconciliacion 5b248ed69b8157b8136d18f85c422b5dfe4e4e95 combina el producto de main con la seguridad #470, conserva todos los reportes actuales y limita la diferencia a 10 archivos propios de version/Setup/README/QA. Verificacion previa de la reparacion de identidad Windows: 25 SUCCESS y 2 FALLIDOS nativos Foundation 13/14 snappyHexMesh; nuevo QA del arbol combinado pendiente.
- **No release**: v1.8.27 sigue publicada. Los defectos de malla (144/132/585 celdas concavas y 24 caras de baja interpolacion) no se dieron por correctos ni se bajaron umbrales. CAD se conserva en PRs #386/#405 y su propietario fue informado.
- Inspeccion personal fisica/visual de Michel, B14/C14 y DPI es **POST-RELEASE**, nunca gate previo; QA automatizada si sigue obligatoria. 8/15=53% antes y despues.

## 2026-12-12 — Granada: correccion de origen del instalador y seguridad del actualizador

- [PR #469](https://github.com/michels-lab/FoamLens/pull/469) (DRAFT, SHA 1b96026d): la version Windows 1.8.28 queda vinculada al ensamblado, frontend, Inno Setup y documentos; Inno rechaza una version predeterminada antigua y el HTML sin host muestra version no disponible. Se preservan los tests de iconos, EULA y accesos directos. CI del SHA: **25 SUCCESS**, incluyendo Windows instalado; **2 FAIL** en mallado nativo Foundation 13/14 snappy. No se rebajaron criterios ni se publico una release.
- [PR #470](https://github.com/michels-lab/FoamLens/pull/470) (SHA a5ebcbe4): corregido el limite de integridad de actualizaciones oficiales para rechazar tags RC, beta, 4 componentes y no canonicos antes de descargar binarios. Regresiones originales .NET C# en Ubuntu y Windows y diez checks adicionales PASS; build integral Windows instalado pendiente de resultado en este punto. Sin merge declarado hasta cumplir QA.
- La calidad de CAD sigue bajo #386/#405: los defectos aparecen incluso en refinamiento de nivel uno con snap deshabilitado. Se notifico al propietario de ese codigo sin modificar sus archivos.
- La inspeccion fisica/visual de Michel, DPI y casos privados B14/C14 ocurre DESPUES del release, nunca antes. Los gates automatizados siguen exigibles. Progreso general verificado 8/15 = 53% (sin cambio); ultima release oficial v1.8.27.

## 2026-12-12 — Granada: original 2D figures, time-series physical units and HD photo preview integrated

**Source and QA evidence:** PR #466 main `aaafc77d31096a46984b26ffca76d789c11c8956` integrates original 2D figure source domain, gaps, units, legends, safe PNG/SVG and metadata with original QuickCup/Windows/WebView2 gates successful. PR #467 main `3392cfaea6e515d1e15a465cda7add7f2f418fc0` fixes seven-exponent OpenFOAM dimensional identity at its source: raw formatting did not change physical semantics but previously forced false axis separation and evidence warning. Original source and negative 17-group tests PASSED Ubuntu+Windows; two exact-head Windows Setup/Portable builds SUCCESS. PR #468 main `8065e0dce6406e2439614f1d798813ec8181f0cc` transfers the exact original HD Photo preview/export JS and negative regression from #449. Both exact source Windows installed candidates and export/QuickCup/native WebView2 checks SUCCESS. The unique added C# native photo preview smoke check remains only in #449; branch not closed, scientific snappy failure not waived.

**Truthful remaining blockers:** stable published is v1.8.27; version prep PR #469 DRAFT v1.8.28 requires clean final combined-source release QA. Actual Foundation 13/14 snappy experimental quality still fails the strict original checkMesh acceptance (144/132/585 concave cells; advanced 24 low-interpolation-weight faces), CAD #405/#386 remain separate. No changed OpenFOAM research cases, physics solver, data or mesh constraints. Owner physical/manual B14/C14, DPI and visual review are explicitly POST-RELEASE, NEVER a prerelease gate, per owner mandate in Main Repo.

**Progress:** verified milestone count 8/15=53% before and after. A PR/test merge does not prove owner acceptance, CFD experimental validity, distribution or stable publish.

## 2026-12-12 — Granada #466: segunda capa funcional de protección original PNG/SVG

**Causa adicional verificada:** la vista previa conservaba imagen vacía cuando había fuentes seleccionadas pero no era posible generar ejes físicos; el compositor dibujaba y marcaba la exportación incluso si fallaba una subvista y dejaba flags mutables tras excepción. En SVG se podían ignorar escalas bloqueadas de perfil para animación, reubicar leyendas interiores distintas a la selección del usuario y estimar ancho de letras por caracteres en lugar de medir el texto; el recibo no llevaba tiempo físico de perfil ni la asociación de muestras.

**Implementado en fuente original [PR #466](https://github.com/michels-lab/FoamLens/pull/466), corte `128137cab956e5846d1b57cfdcbccb14b332cf76`:** resultado booleano de composición completa, `try/finally` de flags y `ctx.save/restore`, PNG rechaza archivo incompleto, estado vacío bilingüe de la gráfica, SVG toma escalas bloqueadas de `animationLockedRanges` iguales a Canvas, soporta las 4 posiciones interiores, mide ancho de glifos con Canvas para evitar recorte, escapa controles XML y hex de colores, y guarda metadata portable `foamlens/scientific-svg/2` con caso/región/campo/componente/soporte/unidad, tiempos físicos y cobertura sin rutas privadas. Los datos originales y las rutas del productor no se modificaron.

**Pruebas:** 23 grupos científicos nuevos dentro del test canónico ejecutaron sin error bajo V8 más adaptadores equivalentes a fs/assert/vm: aislamiento de rutas privadas, reproducción de perfil a 20 s, escalas bloqueadas, leyendas de texto real, discontinuidades numéricas/foamLog, cero frente a vacío, cómputo y geometría, capturas incompletas y fallo con recuperación. No afirmar certificación por mocks: exact-head Actions G38/Granada/Windows **QUEUED**, no ejecutadas a corte; acceso local Git por DNS no disponible, no se pidió al dueño corregir DNS. No merge, nueva stable ni aceptación B14/C14; 8/15 permanece. Registro maestro canónico pendiente validación/receipt, `MASTER_SYNC_BLOCKED`.

## 2026-12-12 — Granada #466: fuente original de figuras científicas 2D PNG/SVG y preview (CI pendiente)

**Fallo raíz reproducido en `desktop/src/FoamLensDesktop/frontend/index.html`:** los exportadores y la vista 2D usaban solo primera/última muestra para el rango físico X, conectaban puntos separados por valores ausentes/NaN y descartaban tramos que cruzaban límites de ejes. Las entradas térmicas vacías convertidas mediante `Number('')` fabricaban referencias físicas de cero. SVG truncaba la planificación de leyenda a veinte líneas y omitía posiciones internas/laterales; rangos inválidos caían a escalas fabricadas, con riesgo de que una figura de tesis luciera válida sin serlo. Misma causa existía en el estado original compartido PNG/Canvas, no solo SVG.

**Código reparado realmente en [PR #466](https://github.com/michels-lab/FoamLens/pull/466):** `flSvgOriginalPair` valida fuentes decimales finitas y para foamLog evolution solo subiteraciones originales enteras seguras/no negativas; `flSvgSourceDomain` recorre todos los pares originales y `flSvgAxisDomain`/custom Y no aceptan ceros inventados. `buildState` compartido con PNG/vista previa aplica el mismo dominio, rangos finitos y fracciones estables con valores extremos. `renderSingle` y `exportSVG` rompen trazos en ausentes, preservan mediciones aisladas, recortan geometría real sin fabricar interpolación; `drawPhaseLines`/`drawReferenceLines` interpretan vacíos como datos ausentes, aceptando cero real. SVG exporta información de fuente/unidades sin directorios privados, dispone leyendas completas interior/superior/izquierda/derecha y falla si no caben. PNG comprueba dominio y leyenda antes de generar fichero para tesis, sin suavizar datos científicos ni esconder nombres.

**Prueba negativa nueva dentro del test canónico ya existente `desktop/tests/reproducible-export.test.cjs`:** fuentes fuera de orden y tipadas (120001 muestras, NaN central), validación decimal/log, discontinuidad vs falsa recta, clipping, metadatos XML, leyendas de múltiples casos y las cuatro posiciones, rango físico, referencias ausentes vs cero medido, renderizador Canvas verdadero con dos movimientos y un segmento, geometría demasiado pequeña. Un archivo de test aparte se retiró y se integró en el original porque `test-suite-manifest` exige cada suite exactamente una vez y el build workflow pertenece a otra rama; ningún workflow de CAD se alteró.

**Evidencia ejecutada y pendiente:** evaluaciones directas del código original extraído devolvieron SVG vectorial con hueco verdadero, metadata/leyenda lateral, Canvas con 2 moveTo / 1 lineTo / 1 clip y dominio X exacto, extremos numéricos y foamLog entero. Primer candidato de G38 encontró una aserción errónea sobre mostrar solidus 0 fuera de la escala 300 K; corregido con caso visible de cero medido, sin rebajar criterio. Otro flujo detectó test separado no incluido en manifiesto; corregido integrándolo en suite obligatoria. **GitHub Actions exact-head G38/Windows/QuickCup están QUEUED, todavía no hay PASS del candidato definitivo, merge ni release.** [G38](https://github.com/michels-lab/FoamLens/actions/runs/48951109433), [Granada](https://github.com/michels-lab/FoamLens/actions/runs/48951109478), [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48951109431).

**Estados:** progreso global 8/15=53% antes y después; release oficial estable v1.8.27 sin cambios. No se alteraron los casos del propietario, CAD #405/#386 ni HD 3D #449; faltan prueba original B14/C14, Windows física DPI 125–200%, capturas de tesis/aceptación y strict snappy. Ruta de sincronización central con recibo/validador obligatorio inaccesible mediante conector disponible: `MASTER_SYNC_BLOCKED`, sin simulación de escritura maestra.

## 2026-12-12 — Granada #465 integrada con QA del candidato exacto

**Integración real:** [PR #465](https://github.com/michels-lab/FoamLens/pull/465) candidato `069a00fb9ce7596c0908fa816d811c061d231a8b` → squash `main` [`e33c5b2360c437c018f95f82cd9f534de0b15bff`](https://github.com/michels-lab/FoamLens/commit/e33c5b2360c437c018f95f82cd9f534de0b15bff). Fuente original `v13-reproducible-export.js`: paquete CSV+JSON de todas las curvas verdaderamente visibles, con manifiesto por caso/región/variable/componente/probe/soporte y tiempos independientes sin interpolación adicional; los huecos y fuentes vacías no se falsean. La exportación seleccionada existente ahora calcula filas/estadística finita robusta/cobertura y omisiones en una sola pasada, sin arrays de puntos intermediarios. Pruebas negativas: tiempos fuente distintos, asociación, log iteration, CSV injection, ceros medidos/unknown, IDs de muestra malformados, 120001 muestras sin truncar y paridad exacta con cálculo anterior.

**QA exact-head original:** [G38 Ubuntu+Windows](https://github.com/michels-lab/FoamLens/actions/runs/48947700887) SUCCESS, [Granada CheckMesh/multipanel/QuickCup y WebView2](https://github.com/michels-lab/FoamLens/actions/runs/48947700907) SUCCESS, [ownership y límites del producto](https://github.com/michels-lab/FoamLens/actions/runs/48947700939) SUCCESS y [Windows real Setup+Portable, instalación, desinstalación y capturas G5](https://github.com/michels-lab/FoamLens/actions/runs/48947700862) SUCCESS con publicación SKIPPED. Primeros candidatos revelaron assertions literales de algoritmo anterior y harness de inicialización sin inyección de nuevas dependencias; fueron corregidas sin retirar invariantes, e introducida regresión de paridad numérica. [CI de main postmerge](https://github.com/michels-lab/FoamLens/actions/runs/48948596543) lanzado, resultado distinto del candidato y pendiente al redactar este informe.

**Estado de release/progreso:** v1.8.27 última stable oficial, no release nueva. 8/15=53% → 8/15=53%, no se convierte la fuente en aceptación física de tesis. El dueño todavía debe validar B14/C14 originales, DPI 125–200% y figura HD Windows; #449 HD y #405/#386 CAD/WSL guardan independencia y fallos estrictos snappy Foundation. Maestro: `MASTER_SYNC_BLOCKED` porque el publicador de recibo/validador canónico de project-progress no está disponible por las acciones GitHub conectadas en esta sesión; no escribimos reportes master manualmente ni fingimos commit.

## 2026-12-12 — Granada original: exportación conjunta de series visibles y procesamiento científico de una pasada (#465)

**Causa raíz y cambio funcional:** `v13-reproducible-export.js` solo ofrecía descargar una curva seleccionada y no un paquete reproducible con curvas **realmente visibles** de diferentes casos, regiones, campos y ejes. Una salida conjunta naive habría alineado tiempos físicamente distintos o perdido procedencia. El mismo exportador creaba primero un arreglo de muestras válidas, volvía a recorrerlo para filas y estadísticos y escaneaba de nuevo fuente para cobertura/rangos omitidos, duplicando memoria en grandes fuentes. [PR #465](https://github.com/michels-lab/FoamLens/pull/465): los controles originales Data añaden JSON/CSV de todas las fuentes `visibleCurrentSeries()`, con identidad individual, `sourceIndex` y `sampleIndex` físico sin remapear, unidad, dimensiones, región, campo, componente, asociación, sonda y procedencia; manifiesto conserva incluso series visibles sin medidas válidas. El paquete declara **no-alignment**, cero interpolaciones adicionales, y mantiene ejes individuales de tiempo, espacio y foamLog; no mezcla silenciosamente escalas inconmensurables. CSV solo exporta celdas científicas finitas y nombres/rutas como comentario JSON saneado, no fórmulas de hoja de cálculo.

**Reparación de origen para escalabilidad:** `rxSourceRows` construye en **una sola lectura** filas, estadísticas finitas estables (escalado RMS), cobertura exacta y rangos continuos de índices omitidos para el exportador individual y el paquete conjunto. No se impone techo arbitrario ni se tocan buffers originales. Las regresiones comparan salida con las funciones independientes existentes en Time Series, perfiles, foamLog y magnitudes extremas, además de 120001 muestras compactas y NaN interno sin truncación. También prueban selección visible contra series ocultas, múltiples casos y ejes, origen sin datos, CSV malicioso y falsificación de muestras. No acredita rendimiento de millones de celdas ni evidencia experimental.

**Integración y gates:** candidato de código `08adc380f7ab3feeb62505360830f69d69456012`, PR #465 abierto, CI final en curso. Hubo dos errores instrumentales en candidatos anteriores: el aislado `rxInit` no recibía dependencias nuevas; y un test literal exigía `statistics:rxStats(points)` aunque el código ya lo calculaba en una pasada. Ambos ajustados manteniendo nuevas regresiones numéricas y de fuente; candidato intermedio `70217ca6` validado en Ubuntu y Windows en [G38](https://github.com/michels-lab/FoamLens/actions/runs/48947196639). La validación de la cabeza final, Windows instalado/Portable, QuickCup y visual no se considera PASS hasta consultar resultados exactos. No se integró ni publicó por ahora. [Ejecución candidata](https://github.com/michels-lab/FoamLens/actions/runs/48947343803).

**Riesgos/límites:** 8/15=53% permanece, release oficial v1.8.27 sin cambio. #449 HD y #405/#386 CAD no se tocaron; Foundation 13/14 strict snappy sigue rojo. B14/C14 originales, Windows DPI 125–200% y exportación final tesis requieren evidencia real. Acceso local GitHub DNS no disponible, Actions es vía de pruebas; sincronización maestro pendiente del validador canónico, sin escritura central directa no validada (`MASTER_SYNC_BLOCKED` mientras no haya recibo y commit maestro).

## 2026-12-12 — Granada P0: trazabilidad científica de series y exportación CSV integrada (#464)

**Causa raíz:** el Ribbon original `v24-granada-g6-export-preflight.js` usaba `Array.isArray` y coerción JavaScript `Number(...)`; esto bloqueaba series OpenFOAM compactas `Float64Array/Float32Array` que el exportador realmente admitía y podía habilitar exportación con `false`, hexadecimal o pseudonúmeros. `v13-reproducible-export.js` omitía la asociación y componente originales, sonda/ubicación y tiempo/eje/unidad del perfil en los comentarios CSV. Aunque la cobertura contaba muestras incompletas, no permitía localizar el índice original exacto de cada muestra descartada. Un CSV suministrado con índices de origen negativos, repetidos o desordenados podía representar una fuente ficticia.

**Solución funcional de origen:** [PR #464](https://github.com/michels-lab/FoamLens/pull/464), candidato final `1796d3e6eaaff08531d1b269faa8c0dda76e81ab`, merge `f4ae0a1b971a9ee7417c521832060386b50dc6ad`. (1) Ribbon admite `ArrayBuffer.isView` de secuencias numéricas e interpreta solo muestras científicas decimales finitas. (2) foamLog evolution exige iteraciones enteras no negativas reales; 3D rechaza tiempos y extremos de rango booleanos/hexadecimales o no finitos sin tocar los campos. (3) CSV expone `component`, `association`, `probe`, `probeLocation`, `profile` con tiempo de medición, eje y unidad, además de dimensiones, unidad, campo, ruta y metadatos anteriores. (4) JSON y CSV registran rangos contiguos exactos de muestras inválidas o despareadas `invalid-pair`, `unpaired-x`, `unpaired-y`, respetando índices originales sin inventar/interpolar resultados. (5) CSV exige índices originales enteros seguros, estrictamente ascendentes y sin repetición; los descartes siguen explícitos.

**Pruebas negativas reales:** fuente original `desktop/tests/reproducible-export.test.cjs` y `granada-177-g6-export-preflight.spec.cjs`: typed original con NaN intercalado, `false`/hex/binario y muestras 0 válidas, campos 3D con rangos fuente inválidos, 0 segundos y notación científica, índice foamLog fraccionario, procedencia fuente espacial y sonda, saltos de muestras y rangos omitidos, índices negativos/repetidos/falsificados. La primera candidata `25c7239e` detectó regresión de expresión regular escapada doble en G6 Windows/Ubuntu; se corrigió en `1796d3e6` **sin relajar tests**. [Run G38 numérico/CSV](https://github.com/michels-lab/FoamLens/actions/runs/48944707747), [G6 real original ambos sistemas](https://github.com/michels-lab/FoamLens/actions/runs/48944707764), [native checkMesh/WebView2 QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48944707749) y [Windows original Setup/Portable real y G5 visual](https://github.com/michels-lab/FoamLens/actions/runs/48944707770): candidato exacto **12 checks SUCCESS, 1 publicación SKIPPED, 0 FAILED**. Postmerge main debe verificarse separadamente.

**Límites:** avances verificados **8/15=53% → 8/15=53%**, release oficial **v1.8.27** sin cambio, no publicamos otra. No se alteró ni publicó investigación, CFD, malla, valores térmicos ni vídeo/foto del otro ejecutor. Mantener #449 (fotografías HD, `snappyHexMesh` Foundation 13/14 realmente rojo) y #405/#386 CAD/WSL con sus propietarios. Falta aceptación humana B14/C14, Windows 125–200% DPI y figura final de tesis.

## 2026-12-12 — Granada P0 de recuperación durable Windows / OpenFOAM: #463 integrado

**Causa raíz y código corregido:** [PR #463](https://github.com/michels-lab/FoamLens/pull/463), cabeza candidata `62ece8902efaf34a1441489ef28a32a3a45e6a69` → squash en `main` `acff59335c64413be0af63ccfbe219446673ade9`. Cinco fallos de un mismo flujo de usuario reparados en fuentes originales: (1) `localStorage.clear()` fallido restaurando B destruía previamente C..Z y solo preservaba B; ahora conserva **todas las claves originales** en generación `preCleanupBrowserValues` exportable/seleccionable. (2) respuesta nativa WebView2 CAS perdida retenía indefinidamente `requests`; expiración acotada a 5 s marca estado **UNKNOWN**, nunca éxito, evita retransmitir a ciegas y conserva copia nativa confirmada y navegador no confirmado; respuesta tardía no puede autorizar un CAS vencido. (3) `flush()` verifica importación, cola, rollback y ACK antes de declarar guardado completo. (4) eliminación web sin ACK deja prueba de clave faltante, no tombstone nativo supuesto. (5) sesión Field con nombre `T` podía recuperar `volume` en vez del `surface` original; ahora persiste `association`, exige opción única por nombre+asociación y tiempo físico exacto. Un catálogo con tiempos NaN/duplicados no se filtra para desplazar índices; restauración antigua sin asociación solo si unívoca.

**Regresión real:** pruebas negativas contra `WorkspaceMetadataBootstrap.js`, `v34-workspace-recovery.js`, `v23-session-state.js` (limpieza interrumpida tras B con C desaparecido de navegador pero exportable, CAS sin respuesta y respuesta tardía, eliminación pendiente, selección OpenFOAM volume/surface y tiempos duplicados). Candidato exacto: **8 checks SUCCESS, 1 publicación SKIPPED, 0 FAILED**. [Windows Setup/Portable instalado, smoke real, autoprueba nativa, pantallas y QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48943142937); [regresión nativa WebView2 y metal/mold](https://github.com/michels-lab/FoamLens/actions/runs/48943142915); [ownership](https://github.com/michels-lab/FoamLens/actions/runs/48943142916). QuickCup B13 es fixture científico acotado; **no** acredita los casos propietarios B14/C14, aceptación física de monitor/DPI, ni integridad de simulaciones independientes.

**Límites y releases:** `8/15=53%` antes y después; última release final estable oficial **v1.8.27**, ninguna publicación de esta Granada; postmerge main CI del commit squash tiene verificación propia. No se tocó el solver OpenFOAM, CFD ni archivos de meshing CAD o exportaciones HD de [#449](https://github.com/michels-lab/FoamLens/pull/449), [#405](https://github.com/michels-lab/FoamLens/pull/405), [#386](https://github.com/michels-lab/FoamLens/pull/386). Pendiente aceptación personal B14/C14 y Windows DPI 125/150/175/200, figuras HD de tesis y resolución estricta de celdas cóncavas (Foundation 13/14), sin relajar `checkMesh`.

## 2026-12-11 — Granada T1/T2 #458: comparación científica independiente de fuentes integrada
**Causa raíz:** el control Time Series filtraba `timeSeriesOptionsBase` y `seriesMatchesGlobalContext` por un único caso/región global antes de alimentar plot/export; las variables compartían el mismo probe y se prohibía T/T. **Solución propietaria:** selecciones A/B de caso/región/sonda independientes, override exclusivo Data Time Series solo con fuente explícita, catálogos y registros de procedencia coincidentes con el mismo set dibujado; no se altera OpenFOAM ni se clonan nodos DOM. Seguridad de ejes físicos, avisos y rendimiento estable. PR [#458](https://github.com/michels-lab/FoamLens/pull/458), candidate `ae66135de45da2357f9c9ee19c3920c155520099`, squash `342968047261a78e060fae37c3c0625fb41cb879`.
**Evidencia:** 22 CI success y 1 skip publicación, QuickCup B13, native WebView2, Windows Setup+Portable y todos tests T1/T2. Postmerge aún independiente. **8/15 53%, estable v1.8.27**, aceptación owner B14/C14+DPI y PR #449 HD / #405/#386 CAD pendientes.

## 2026-12-11 — Cierre verificable Granada P0 #456 + #457
Código nativo/WebView2/backup [#456](https://github.com/michels-lab/FoamLens/pull/456) head `0280f2bcb75a27eb1f38931c02a92bbb32676b80` → merge `90a24393a074329e722a27c20e9ba67f155bb6ef` (10 PASS +2 SKIPPED). Código web fuente `index.html` [#457](https://github.com/michels-lab/FoamLens/pull/457) head `0e8866ef8b15a2a555d6b12c69169cfd54271145` → merge `aec3778d95672ff4b92209cdac94cdcb3827ebca` (14 PASS +2 SKIPPED), ambos Windows Setup/Portable y OpenFOAM QuickCup CI. Regresión negativa duplicados/huérfanos/series vacías, preservación de sesión y restauración incremental de fuentes sin estado parcial. Ninguna edición de datos CFD; CAD/HD owners sin intervención. Version estable v1.8.27, **8/15 = 53% sin aumento**, aceptación B14/C14/DPI y releases aún sin acreditar. Checkpoint inferior previo al merge web.

## 2026-12-11 — Granada de causa raíz: identidad de sesiones científicas nativas y web

**Base main anterior:** `23fc2c626f9e13641bd9ba4f404eb48f435d3de5`; posterior File Steward independiente `41e9c405157cf66f473d4cdc57e318f8033c173b` sin tocar estos módulos. **#456:** candidate `0280f2bcb75a27eb1f38931c02a92bbb32676b80` → merge `90a24393a074329e722a27c20e9ba67f155bb6ef`, exact-head 10 PASS/2 publish SKIPPED, dos Windows Setup/Portable nativos y autoprueba de recuperación reales, QuickCup. **#457:** head `0e8866ef8b15a2a555d6b12c69169cfd54271145`, 12/14 CI PASS, restantes builds Windows pendientes al checkpoint; no merge declarado ni release.

**Regresiones negativas:** snapshot con raíces de casos duplicadas, claves de serie repetidas, nombre sin raíz ambiguo, contexto activo no presente, nombres/campos vacíos; migración corrupta rechazada antes del overwrite, última generación preservada. Positivos: mismas etiquetas con distintas rutas físicas, configuración sin fuentes y solo series. Importación manual inválida antes borraba copia y cambiaba hallazgos; ahora aborta sin mutaciones. Web v50 antes consumía restore al aparecer un solo caso y elegía otro por nombre; nuevo plan exige todos casos y series unívocos y preserva pendiente hasta completar.

**Responsables respetados:** nativo `NativeWorkspaceMetadata.cs`/`WorkspaceMetadataBootstrap.js`/`v34-workspace-recovery.js`, web raíz `index.html` y suites `workspace-recovery.test.cjs`/`workspace-ux.test.cjs`; ningún código de CAD/Field renderer/export HD, datos ni agentes ajenos modificados. **8/15 sin cambio**. Gates propietarios y release oficial pendientes.

## 2026-12-11 — Granada Field F2 #455 fusionada: persistencia de geometría y DPI
**Producto real, sin parches cosméticos:** [PR #455](https://github.com/michels-lab/FoamLens/pull/455) HEAD exacto `e6b87009bee738526bbbf76d7029daf10340e27e`, merge `913a636d31bf26331924b559aac254877758357b`. Se inspeccionaron código, issues/PR/ownership actuales y estándar maestro; se preservaron #449 foto HD y propietarios CAD #386/#405.

**Fallo negativo reproducido en original main:** una vista A con posición X=980/ancho 600 en panel de 1640 px se transforma al contraer temporalmente a panel de 420 px en X=0/ancho 420; por error `pvFloatApply` pasaba el resultado a `pvFloatSet`, que escribía esos valores *como preferencia persistente*. Al restaurar ancho 1640, X=0/ancho 420 se quedaban y la colocación independiente se perdía. La antigua suite solo probaba clamps y geometría instantánea, no una secuencia de reflow/cold restart o intención de MOVE frente a RESIZE.

**Solución en propietario `v24-field-f2-viewport-layout.js`:** `pvFloating` persistente y `pvFloatRendered` temporal; focus Z preserva tamaño, pointer preview/cancel/lost capture no comitea, MOVE/teclado guarda solo posición, RESIZE de borde comitea tamaño; restauración de reinicio, minimización. Nuevo comando contextual de acomodar ventanas reales sin modificar cámara/tiempo/región ni valores OpenFOAM; A/B/C/D en fila y Δ de ancho completo cuando hay espacio; modo estrecho apila sin colisiones. El reset explícito limpia ambos estados. Solo dos archivos cambiaron: el módulo F2 y su test original.

**Regresión directa** contra módulo original: `1640→420→1640` antes RED, después PASS (X=980/W=600 permanecen). El test original integrado comprueba cinco IDs reales A–D/Δ, gestos, pérdida de captura, overflow Z, resize vs move, 7 anchos de 380 a 1920, no intersecciones y cold-restart. **Exact PR candidate: 14 PASS + 2 SKIPPED (publicación no autorizada), 0 FAILED**, incluidas dos compilaciones/instalaciones nativas Windows [#1](https://github.com/michels-lab/FoamLens/actions/runs/48925326234) y [#2](https://github.com/michels-lab/FoamLens/actions/runs/48925320674), Field Ubuntu/Windows [suite](https://github.com/michels-lab/FoamLens/actions/runs/48925326221), original QuickCup/checkMesh. Fixtures CSS son sintéticas, no validan DPI real de Windows ni ciencia numérica.

**Gates:** postmerge main tiene su CI independiente; no declarar aprobado el DPI físico 125–200% del propietario ni B14/C14 sin instalación/capturas reales en monitor; no debilitar los fallos Foundation 13/14 snappy celdas cóncavas de #449 y CAD propios. Sin nueva release; última estable v1.8.27. Avance honesto **8/15 = 53%**.

## 2026-12-11 — Granada integró #453 y #454: secuencia PNG original y Time Series sin DOM masivo
**Autorización:** Operación Granada de FoamLens del propietario; sin promoción de versión ni cambio de datos de simulación. Se verificó `main`, archivos fuente reales, `AGENTS.md` local y maestro, ramas/PR abiertos y colisiones. Trabajo aislado de CAD #386/#405 y previsualización HD #449; File Steward solo modificó reportes de gobierno sin afectar fuentes.

1. **PR #453 — [fusionado](https://github.com/michels-lab/FoamLens/pull/453)**: HEAD original `7318f46c8f0c404beacee537c16c6b7596c73b8b`, squash `e5591dabd701c3c0749d1c890e38095346e8cfa5`. Causa raíz: toda la secuencia PNG original se acumulaba en memoria del WebView2 y el lector ZIP estaba limitado deliberadamente a 128 MiB/1001 entradas; no era válido levantar ese límite ni omitir tiempos. Se implementaron lotes codificados con presupuesto por ZIP, trazabilidad global de índice físico del catálogo, cadena SHA-256 entre partes, huella congelada de fuente/tiempo/escalas/anotaciones, verificador local de ZIP descargados (CRC+SHA256+decodificación de PNG), estados de cancelación completos/incompletos y selector bilingüe sin modificar el modo ZIP único.
2. **PR #454 — [fusionado](https://github.com/michels-lab/FoamLens/pull/454)**: HEAD original `cd2eed63368c7eb09dac044a9e0e5bf789c80779`, squash `3e17de7559102ce9ff981cedff7383a91e70fe4c`. Causa raíz: el propio controlador de Time Series escondía toda la procedencia en `<details>` salvo cuando había advertencias y agregaba DOM por cada uno de los 3,008 historiales; la virtualización anterior de curvas no controlaba este segundo origen de latencia. Se sustituyó en el módulo propietario por evidencia científica permanente de campo/caso/región/unidad/muestras verificadas; dos campos independientes; máximo **ocho** historiales por página incluso en página 376 con navegación directa y no se modificaron valores. Una fixture DOM anterior carecía de `setAttribute` nativo: corregida esa fixture sin relajar la interfaz. Todas las entradas no confiables siguen como texto, no HTML.
3. **Validación reproducible en CI:** #453 **10 PASS + 1 publicación SKIPPED**; [Windows Setup+Portable](https://github.com/michels-lab/FoamLens/actions/runs/48921697561) incluye instalación/desinstalación, Home/About/Data/Field dos tamaños, comprobación WebView2, y QuickCup B13; [PNG/ZIP Ubuntu+Windows](https://github.com/michels-lab/FoamLens/actions/runs/48921697267) + [Granada](https://github.com/michels-lab/FoamLens/actions/runs/48921697652). #454 **12 PASS + 1 publicación SKIPPED**; [Windows Setup+Portable](https://github.com/michels-lab/FoamLens/actions/runs/48922751228), [T2 original Ubuntu+Windows](https://github.com/michels-lab/FoamLens/actions/runs/48922751311), [catálogo](https://github.com/michels-lab/FoamLens/actions/runs/48922751241), QuickCup, checkMesh y límites entre aplicaciones. Las pruebas de 3,008 registros y PNG 2×2 son sintéticas para lógica/UI, no datos experimentales.
4. **Gates reales pendientes:** validación del `main` combinado posterior al squash; física original B14/C14 en equipo instalado y DPI del sistema 125/150/175/200%, revisión humana; #449 snappy concave Foundation 13/14 sin rebajar `checkMesh`; #238 del instalador final firmado opcional/SmartScreen y distribución. **Progreso 8/15 = 53%**; última release pública **v1.8.27**; sin Developer Edition, sin release nueva. Informe maestro a reconciliar con escritura central no conflictiva.

## 11-dic-2026 — Granada grande: secuencia de imágenes científicas + integridad de nombres OpenFOAM
**Estado comprobado:** 8/15 hitos = 53%; **última estable pública: v1.8.27**, sin nueva release. PR [#451](https://github.com/michels-lab/FoamLens/pull/451) fusionado a [`1935a1e`](https://github.com/michels-lab/FoamLens/commit/1935a1e11f83660c2733c744d5de3c3a70cb563e): secuencias de un PNG por tiempo físico de OpenFOAM, composición de vistas 3D A–D/Δ y overlays opcionales (tiempo, leyendas y XYZ), empaquetado ZIP verificable con manifiesto, CRC, SHA-256 de imágenes y manifiesto, validación de PNG decodificado, recuperación del tiempo y cancelación sin entrega parcial.

**Causa raíz y corrección:** el saneador de nombres genéricos interpretaba `phaseChangeSource:alpha1` como esquema URI y escribía `fieldName: null` en la procedencia científica. Se añadió validación específica de campos OpenFOAM, conservando el nombre exacto en manifiesto general, vistas por fotograma y prefijo ZIP seguro; se retuvo la exclusión de rutas privadas/URI. PR [#452](https://github.com/michels-lab/FoamLens/pull/452), fuente `2f65bcf85317eed5fdf2241818ac849f4c47dbfa`, fusionado en [`f19c81a`](https://github.com/michels-lab/FoamLens/commit/f19c81a0c5cbaad3d29a25c3230eeb2d864aaf2a). Regresión negativa del valor perdido y prueba completa del PNG/ZIP real con dos tiempos físicos (fixture, no medición CFD).

**Gates reales antes del merge #452:** 12 comprobaciones PASS y 2 pasos de publicación SKIPPED deliberadamente; original Windows Setup y Portable instalados/ejecutados, QuickCup B13 de prueba de integración, casos estrictos multi-panel/checkMesh, PNG/ZIP íntegro en Windows/Ubuntu y controles de repositorio. QA de artefacto instalado del propietario no equivale a fixture de CI. La publicación automática fue omitida; esto NO es una nueva release. Se respetaron el cambio concurrente de File Steward y la titularidad CAD.

**Pendientes reales:** preview [#449](https://github.com/michels-lab/FoamLens/pull/449) bloqueado por snappyHexMesh y concavidad genuina Foundation 13/14; ramas CAD [#386](https://github.com/michels-lab/FoamLens/pull/386)/[#405](https://github.com/michels-lab/FoamLens/pull/405) sin invasión; casos originales del propietario B14/C14, monitores Windows DPI físico 125–200%, aceptación visual/humana y [#238](https://github.com/michels-lab/FoamLens/issues/238) sin cierre. No modificar resultados CFD, no certificar datos de tesis desde fixtures, no relajar checks.

## 11-dic-2026 — Granada científica Windows: video atómico integrado y secuencias PNG por tiempo físico en QA

**Progreso global: 8/15 = 53%; última versión estable publicada v1.8.27 (sin release nueva).** [PR #450](https://github.com/michels-lab/FoamLens/pull/450) integrado a `af4d55b6e7028b33dce013b07748bd9cf29a26f3` después de **13 checks PASS y publicación correctamente SKIPPED**, incluidos build Windows, QuickCup real y pruebas multipanel WebView2. El video permite controles independientes de escala medida, tiempo, ejes XYZ originales A–D/Δ y frames de composición atómica con cámara/fuente verificadas.

[PR #451](https://github.com/michels-lab/FoamLens/pull/451), candidato `2fd0b0eddbd99048c8f5c40a974614d9d08ec283`: **nuevo exportador real PNG por cada tiempo físico** seleccionado (sin asumir correspondencia 1:1 de cuadros MP4/WebM). Conserva índice original, caso/campo/región, tiempo, soporte temporal, escalas y ejes/cámara por vista, empaqueta ZIP único con PNG CRC/IHDR y decodificación real, SHA-256 de cada imagen y manifiesto y verificación antes de descarga. Opciones 300/600 ppp solo en metadatos de impresión, selector bilingüe estable al cambiar idioma; transacción cancelable y abortada ante cambios de fuente, rango, tiempo o DPI; límite operativo temporal 128 MiB explícito, sin truncar tiempos. **Candidato sin fusionar.** Suite con catorce negativos/positivos creada; CI exacto pendiente. Fallos anteriores de fixture PNG big-endian y prueba combinada de tiempo/SHA aislados y corregidos sin relajar checks; no inventar PASS nuevo.

[PR #449](https://github.com/michels-lab/FoamLens/pull/449) sigue **bloqueado** por [checkMesh auténtico Foundation 13/14 snappyHexMesh](https://github.com/michels-lab/FoamLens/actions/runs/48837150953): celdas cóncavas y algunas caras con peso bajo. CAD #386/#405 del propietario continúan independientes; ninguna modificación solapada. Caso científico B14/C14, aceptación física DPI 125–200%, instalador final y gate [#238](https://github.com/michels-lab/FoamLens/issues/238) siguen pendientes. No se alteraron campos de OpenFOAM ni se publicó release.

## 11-dic-2026 — Granada Windows: seis ciclos reales B13 aprobados y video científico con transacción atómica

**53% = 8/15; sin release nueva (estable v1.8.27).** Sobre fuente integrada exacta `f7cda7a`, [compilación Windows](https://github.com/michels-lab/FoamLens/actions/runs/48835914848) y [G37, QuickCup B13 genuino, tres Portable + tres Installed](https://github.com/michels-lab/FoamLens/actions/runs/48835914905) finalizaron **SUCCESS**; esto no sustituye DPI físico ni aceptación B14/C14.

[PR #450 — video científico original](https://github.com/michels-lab/FoamLens/pull/450), SHA `dd5d7ad46bad198098b445e0748ef2f3305c14a2`, **candidato sin fusionar hasta verde CI**. Implementa etiquetas bilingües independientes de escalas medidas, tiempo original y ejes XYZ derivados de geometría/cámara para cada vista A/B/C/D/Δ, con fuentes congeladas por vista y verificación conjunta antes de publicar, composición offscreen atómica para no grabar frames parciales al esperar SVG, procedencia por frame, cancelación al cambiar anotaciones y eliminación del tope UI de paso=100. Se ejecutaron **8/8 pruebas de funciones originales V8 PASS**, dos pruebas RED sobre versión previa c349c821 y PASS con corrección. Workflow Windows/Linux y manifest Windows registrados; CI exacto en ejecución al corte.

[PR #449 — preview PNG original](https://github.com/michels-lab/FoamLens/pull/449), SHA `b8d90b821d27a724b30681ae6bae2079d728257a`, no fusionado: 29 checks verdes, dos omitidos, **dos rojos legítimos** de [CAD OpenFOAM Foundation 13/14](https://github.com/michels-lab/FoamLens/actions/runs/48837150953) por celdas cóncavas `snappyHexMesh` (144, 132, 585; además 24 caras de bajo peso en advanced). El generador CAD afectado está en curso en #386/#405, no se tocó ni se debilitó `checkMesh`. Pendientes instalación+figuras DPI físicas, B14/C14 propietario y gate #238; no claim de aprobación física.

## 11-dic-2026 — Granada extensa: Time Series y fotos científicas HD integradas; vista previa original en QA

**53% → 53% (8/15)**; última estable **v1.8.27**. [#447](https://github.com/michels-lab/FoamLens/pull/447) finalizó 23/23 checks aplicables (publicación omitida correctamente) y se **fusionó** en `344909c9d3a8b484e3d61b00f1d4c01ba69a604e`: fuente original metal/molde, regiones/timestamps, Probe XYZ y dominio espacial. [#448](https://github.com/michels-lab/FoamLens/pull/448) 10/10 checks aplicables y **fusionado** en `f7cda7ab40abd9be91a8ff44ebe46843ee8ee005`: capturas A/B/C/D independientes, export HD PNG/ZIP por tandas verificadas sin parciales y congelación de procedencia durante PNG/ZIP. Se mantienen los datos y tiempos OpenFOAM originales.

Nuevo bloque funcional [#449](https://github.com/michels-lab/FoamLens/pull/449) exacto `b8d90b821d27a724b30681ae6bae2079d728257a` (no fusionado): botón bilingüe de **vista previa real** del PNG científico desde `meCapturePhoto`, motor original a tamaño acotado, distinta de la exportación HD final, control de escala/tiempo/ejes/fondo, espera de decodificación real de `img`, dimensiones originales, cancelación de vistas y opciones obsoletas y limpieza de blob URLs. Se agregó verificación en WebView2 instalado Windows del preview B y de revocación del recurso; **CI Windows nativo pendiente**. Pruebas de funciones originales V8: negativo sin preview RED en main, versión candidata PASS para raster y validación tardía, dimensiones incorrectas, imagen fallida y liberación; sintaxis JS PASS. QA combinada main [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48835914848) pendiente; [G37 B13 nativo](https://github.com/michels-lab/FoamLens/actions/runs/48835914905) en progreso al corte (anterior `6aaef` falló primer Portable, no se declara solucionado). CAD estricto #386/#405, DPI real, B14/C14 propietario y release #238 independientes. **No release ni aceptación física inventada.**

## 2026-12-10 — Granada P0: fotos HD científicas independientes con tandas verificadas (#448)

**Avance global: 8/15 = 53% antes y después; estable v1.8.27 sin nueva publicación.** [PR #448](https://github.com/michels-lab/FoamLens/pull/448) candidato exacto `4853e3bd4155d6f9a44f90b23d9ce54708ce2ba5` (NO fusionado). Se corrigió desde origen en `v16-multipanel-export.js`: (1) snapshot de controles de vistas A/B/C/D independientes y Δ=A+B; (2) preflight de escala, ejes XYZ, anotaciones y DPI antes de foto; (3) lote de PNG/ZIP individuales preparado y verificado COMPLETO antes de descargar, abortando sin artefactos parciales ante deriva de fuente; (4) revalidación científica de fuente original tras codificación PNG y ZIP/SHA asíncronos; (5) datos faltantes ya no se convierten en falso t=0. Se conservaron memoria acotada, restauración de raster y evidencia de tiempos/variables originales. **Pruebas propias:** funciones originales y regresiones negativas ejecutadas por V8, anterior RED→candidato PASS; fuente y suite sintácticamente válidas. **CI GitHub Windows/Ubuntu/QuickCup:** pendiente en el SHA, no certificado. PR #447 Time Series trabaja archivos disjuntos; #386/#405 CAD sigue aparte. Sin merge, release, aceptación del dueño, prueba física de DPI ni alteración de archivos CFD.

## 2026-12-10 — FoamLens Granada: convergencia Field + integridad Time Series

**Integración completada:** [#445](https://github.com/michels-lab/FoamLens/pull/445) fusionado con commit `6aaef0985980f498cefcc002c99a00b075bb576f`: vectores B/C/D y semillas independientes; 12 checks SHA-exacto PASS, omisión prevista de publicación. **Candidato en CI, NO fusionado:** [#447](https://github.com/michels-lab/FoamLens/pull/447), SHA `d850d8c83fddea0413bc20ebae7b12d1fee956f6`. Se leyeron logs reales de 4 workflows rojos (Windows build, Field transport, T2 Windows/Ubuntu, Granada Ubuntu) y se repararon los propios contratos que aislaban funciones sin sus dependencias o exigían una cadena literal obsoleta. Cambios funcionales de origen: archivos Windows con separador \ único identifican metal/molde; etiquetas de región contradichas por ruta se rechazan; el generador exige dominio espacial original común; Probe XYZ/region/vista se fija antes de lectura y cancela cambios a mitad de I/O, sin mezclar frames; importación original, clocks y evidencia científica conservadas. **QA directa verificada:** 5/5 suites científicas de funciones originales y 6 contratos CI existentes PASS en V8; manifiesto real Windows 107/107 tests sin duplicados; fast Time Series Ubuntu/Windows ahora ejecuta dependencias de Field/ownership/T2. **Pendiente:** CI de #447 exact SHA todavía sin aceptación Windows, combinación completa #445/#447, B14/C14 humana, CAD strict #386/#405, DPI #149, release #238. **53% (8/15) antes/después**, estable pública **v1.8.27**, sin release ni modificación de resultados OpenFOAM.

## 2026-12-10 — Granada extensa: 5 funciones Time Series originales en #447 (pendiente CI nativa)

**8/15 = 53% antes/después; estable pública v1.8.27.** [PR #447](https://github.com/michels-lab/FoamLens/pull/447) head `378844054e64f4a22a51606d0ac5402c4bb558a5` implementó: (1) fuentes físicas independientes por caso/región con rechazo de ambigüedades metal/molde; (2) selector de perfiles sin set y arreglos del catálogo de `postProcessing/{0,10}/` para preservar el MISMO output source sin duplicarlo por timestamp, sin interpretar carpeta raíz `2026` como tiempo; (3) tiempo bajo/sobre flujo `1e-999`/`1e309` rechazado sin fabricar t=0; (4) probes con identidad XYZ binary64 exacta, visualización bilingüe de referencia nearest-mesh-element y máxima separación sin inventar interpolación temporal; (5) intersección espacial válida entre los tiempos originales y preflight común de dimensiones/unidades/ejes antes de ofrecer coordenadas.

**QA ya ejecutada:** cinco tests sobre funciones originales V8, incluyendo regresiones previas ROJAS y actuales PASS, 5/5; árbol del candidato contiene 107 tests `.test.cjs`, exactamente 107 comandos del build Windows y ningún duplicado. **QA todavía no obtenida:** 21 checks SHA-exacto de #447 en cola (no se fusiona). #445 pruebas exactas 4 success, 7 queued, 1 skipped; no merge. #386/#405 strict CAD y aceptación física B14/C14/DPI #149 separadas. No se modificaron fuentes CFD originales ni se publicó instalador. El último #446 HD ya estaba fusionado previamente en `0b2724d1a9d987459cd979aeadbc37512b78c4a8`. Evidencia de esta fase: [#447](https://github.com/michels-lab/FoamLens/pull/447), [progreso dueño](https://github.com/michels-lab/FoamLens/blob/main/.michelslab/project-progress.json).

## 10-dic-2026 — Granada ciencia: exportación HD integrada y Time Series multirregión implementada en QA

**53% → 53% (8/15).** [#446](https://github.com/michels-lab/FoamLens/pull/446) pasó los **10/10 checks aplicables de su SHA exacto**, incluidos Windows/QuickCup y regresiones científicas de PNG; fusionado con squash commit [0b2724d1](https://github.com/michels-lab/FoamLens/commit/0b2724d1a9d987459cd979aeadbc37512b78c4a8). Fotografías HD A/B/C/D/Δ rechazan controles y fuentes vectoriales obsoletas, detectan vectorPending, mantienen procedencia y verifican la identidad del estado después del raster asíncrono; Windows posmerge [48662761879](https://github.com/michels-lab/FoamLens/actions/runs/48662761879) está en cola al corte.

[#447](https://github.com/michels-lab/FoamLens/pull/447) exact `923d0cc0ff5866153537ed4b1cde79599cb7b9d7`: corrección de origen del generador de Time Series de perfiles, separa metal/molde y regiones arbitrarias mediante identidad de fuente original; selectores independientes 1/2, coordenada física sin colisión a 12 dígitos, dimensión/eje/tiempo comprobados, rechazo de fuente ambigua, filtros Data reconocen región de curvas derivadas, registro de ficheros originales y evidencia de coordenada exacta frente a muestreo espacial. Dos suites ejecutaron funciones **originales** del generador/UI/Data en V8 y dieron PASS, con negativos de mezcla de unidades/regiones/ejes/tiempos, identidad y cancelación. CI Ubuntu/Windows y Windows nativo/Setup/Portable en cola; **no fusionado**.

[#445](https://github.com/michels-lab/FoamLens/pull/445) permanece independiente, QuickCup exact PASS y Windows en curso, demás checks en cola; CAD estricto [#386](https://github.com/michels-lab/FoamLens/pull/386)/[#405](https://github.com/michels-lab/FoamLens/pull/405), DPI #149 y validación B14/C14 del dueño pendientes. Última estable **v1.8.27**, sin nueva publicación, sin cambios sobre resultados OpenFOAM originales ni aceptación humana inventada.

## 2026-12-10 — Granada raíz de Field/HD #443–#446: evidencia y gates

- #443 (head 7a1ad0eff4f68c2b1979601affa922f261de8efe) 6/6 CI SUCCESS incluyendo Windows, squash merge 1374f2b5fa45717e431302e39e29001b44445faa; [CI Windows main](https://github.com/michels-lab/FoamLens/actions/runs/48657583325) SUCCESS. Public v1.8.27 anterior a estas modificaciones.
- #445 [PR](https://github.com/michels-lab/FoamLens/pull/445) exact dda122efb5302083e60361be148649f1a2b49217: B/C/D source & controls propios, semillas por parche original, reject missing/ambiguous duplicate original patches, ignorar processor patches y vectorPending para bloquear fotos de overlays inestables. Test V8 ejecuta función original fvSeedPatch: 4 semillas para wall, 0 para missing, 0 para duplicate, 0 para processor. También ejecutó originales A/B/C/D loaders y owner de settings, seis regresiones PASS. Seis workflows SHA exacto en cola, sin merge.
- #446 [PR](https://github.com/michels-lab/FoamLens/pull/446) exact 647a180857695610f1c5cffaaa655db5e2a18737: mePhotoSource original valida todos los selectores y asociación de A/B/C/D y Δ, exactitud de tiempo vectorial; meFigureSnapshot incluye vector y controles; meCapturePhoto transaccional rechaza cambios durante PNG asíncrono sin imagen inconsistente. Regresión V8 original B/C/Δ, pending vector, asociación equivocada, 19.9 ≠ 20 s, liberación raster: PASS. Cuatro workflows SHA exacto en cola, sin merge.
- Evidencia delimitada: 8/15=53% antes/después, v1.8.27 último público, no release nueva. No se ejecutó solver sobre fuentes reales del usuario ni se afirmó aceptación humana. CAD estrictos #386/#405, B14/C14 físicos y Field DPI #149 siguen pendientes.

## 2026-12-10 — Addendum raíz de View A, #443 SHA 7a1ad0e

- El controlador A de vectores iniciaba lecturas asíncronas sin un epoch vectorial independiente. Al cambiar U→W en el mismo frame, el resultado antiguo podía reemplazar GPU y etiquetas; al avanzar T, viejas flechas podían mostrarse antes de que el nuevo archivo U terminara. Se corrigió en `v14-field-view.js`: epoch por origen, invalidación de glyphs antes de I/O, comparación de timestamp exacto, limpieza opcional de fallo sin descartar T/phase/mesh/t = 20 s. Regresiones de funciones reales `testOriginalViewAExactVectorTime` y `testOriginalViewAVectorSourceEpoch` PASS (V8). Último head [#443](https://github.com/michels-lab/FoamLens/pull/443) `7a1ad0eff4f68c2b1979601affa922f261de8efe` con 6 workflows SHA exacto en cola; ninguna fusión/publicación de esta rama. Sin alterar casos científicos originales, 53% (8/15).

## 2026-12-10 — Granada de convergencia #442/#444 y reparación científica #443

- **Fuente integrada:** #442 `59b7509faa772ed56de7aab3b319db0ed27f1975` 7/7 workflows success, merge `d36526e851ada0282cb2ceeb34496f7e7627cb86`; colisiones numéricas de etiquetas OpenFOAM ahora fallan cerradas. #444 `2cd3cdfd67493d33790743cd9e774aa45c179749` 5/5 workflows success, Windows QuickCup/Setup/Portable aprobado, merge `4eb200c8ed63431c516bbac292375879fcfe6e52`; la posición exportada no sustituye identidad A/B/C/D ni Δ del panel.
- **CI roja de origen analizada y corregida, no silenciada:** #443 `9a3cff8c` tres workflows (Field playback, G2, Windows) fallaban por `ReferenceError: fvBuildSpatialHash is not defined` en fixture aislado de `fcExtraUpload` (job Linux 149474323448, Windows 149474321857). La creación eager de índice espacial en cada frame escalar C/D también era sobrecarga física innecesaria. Fuente corregida en `d2f6f0a324c7ce8f0b6283d264a6b73c270fa3f9`: hash solo en streamlines, reutilizable por malla, sin dependencia escalar; nunca interpolación implícita de velocidad a un tiempo distinto del escalar.
- **Resiliencia vectorial:** #443 ahora conserva geometría, escalar, tiempo y exportación medidos si falla una superposición derivada de vectores; limpia exclusivamente glyphs/streamlines y reporta causa en cada B/C/D. Fuente `17bd3f57063f57c5175150b3c4fa4eb189ef42e1`; V8 con los controladores reales B/C/D, respuesta obsoleta, timestamps cercanos, hash por malla y glyph inválido: PASS. Candidato actual `73ac044d52e4d9744e16363bf60a0766137d92e5`, todos los workflows SHA-exacto pendientes al último corte; no integrado/no release.
- **Corte de evidencia:** main tras integraciones `1156807e85f5cc3eec0b2fe36acd2758d847e6a5` (incluye commit posterior de steward `[skip ci]`), 18 issues reales, PR abiertos #386/#405/#443, #442/#444 fusionados. Stable real `v1.8.27`. Progreso global **8/15=53% antes y después**; #149 DPI/aprobación física, B14/C14 originales y CAD estricto siguen pendientes. No inventar solver, pruebas reales del propietario, publicación o datos nuevos.

## 2026-12-10 — Granada #441: Field A origen de asociación ambigua detectado en WebView2 Windows

- **Fallo nativo reproducido, gate retenido:** [PR #441](https://github.com/michels-lab/FoamLens/pull/441) versión inicial `aafbc2a534559d0e48499ba45b1e5a91022e5dd3`, [Windows 48613057357](https://github.com/michels-lab/FoamLens/actions/runs/48613057357) FALLÓ en `Smoke-test packaged FoamLens executable` con `Swapped source association no longer available`. No se ignoró ni relajó. La investigación del código real descubrió que `fvRefreshSelectors` del propietario **Field A** construía opciones sin `data-storage`, y `fvCurrentFieldGroup` escogía el primer nombre `T` cuando coexistían campos volume/surface/point. Fallo de origen tanto para swap como para visualización científica A.
- **Corrección fuente original:** la selector A ahora registra la asociación OpenFOAM original, preserva selección por nombre + almacenamiento y el resolvedor sólo entrega exactamente un grupo coincidente. Asociación ausente con duplicidad o repetición de mismo campo/asociación → rechazada sin escoger arbitrariamente. El swap A/B antes de mutar verifica caso, región, componente, tipo/almacenamiento y timestamp EXACTO; ya no sustituye t=9.8 s por t=10.0 s. Archivos `v14-field-view.js`, `v14-z-field-compare.js`, `field-compare.test.cjs`; nuevos commits en el MISMO PR `fdef815c` y `9bd36dba34042e6962d41498c617802c883b68dc`.
- **QA real en sesión:** ejecutada la suite `field-compare.test.cjs` con fuente real mediante adaptador V8, 514 aserciones PASS; además ejecutadas `fvRefreshSelectors` y `fvCurrentFieldGroup` originales con DOM de selección simulado: T/surface se conserva frente a T/volume y duplicidad idéntica bloqueada. Exact-head workflows Field playback, physical scale, command y ownership en verde; Windows + Granada `9bd36dba` todavía en marcha en el último corte. **No fusionar hasta SUCCESS final ni afirmar instalación aprobada**.
- **Estado:** F2 durabilidad [#440](https://github.com/michels-lab/FoamLens/pull/440) ya fusionada `ce744bea`, 3/3 CI SUCCESS; CAD #386/#405 sigue bloqueado; #149 DPI/visual y B14/C14 reales pendientes, v1.8.27 oficial, 8/15 = 53%.

## 2026-12-10 — Granada de raíz: recuperación A–D integrada y A/B tiempo exacto en QA

- **Fusión real:** [PR #440](https://github.com/michels-lab/FoamLens/pull/440), candidato final `9d4d2515edf8bd3bbf7e21b1ba16bcee3f2e2446`, squash `ce744bea2a06b0c9fa3745f9d12569ba9ec4b351`. Tres workflows exact-head **SUCCESS**: [Windows Build 48610979787](https://github.com/michels-lab/FoamLens/actions/runs/48610979787), [Granada 48610980801](https://github.com/michels-lab/FoamLens/actions/runs/48610980801) y [ownership 48610980026](https://github.com/michels-lab/FoamLens/actions/runs/48610980026). El build Windows incluyó QuickCup original, `workspace-recovery.test.cjs`, self-test de metadatos nativos, arranque Portable, instalador y smoke real. El P0 real reproducido era ausencia de durabilidad de alturas A–D, deck y ventanas flotantes al borrar WebView2; restaurado en generaciones checksum/CAS separadas, migración y recuperación de corrupción. `localStorage.clear()` retiene claves duraderas sin crear tombstones; `removeItem` sigue siendo borrado explícito.
- **Segunda causa corregida dentro de #440:** `Storage.prototype.setItem` dejaba sobrescribir valor local inválido ANTES de su validación, causando pérdida de copia buena y bloqueo lógico del almacén; ahora prevalidación transaccional conserva la generación nativa/navegador y el CAS pendiente. Regresión Windows exacta PASS; ejecución suplementaria de prueba real en adaptador V8 + fuente original: **374 aserciones PASS**, no confundir con host físico. Los CI rojos anteriores quedan como evidencia (CS0136 de fixture y expectativa histórica `clear()` errónea), corregidos sin relajar gates.
- **Nuevo defecto científico original reproducido y fuente reparada:** `fcSwapPrimaryCompare` del renderer A/B tomaba tiempo A **9.8 s** pero sustituía por vecino **10.0 s** si B sólo contenía [9,10] s. [PR #441](https://github.com/michels-lab/FoamLens/pull/441), candidato `aafbc2a534559d0e48499ba45b1e5a91022e5dd3`: verifica antes de tocar controles caso original, región, asociación volumen/face/point, componente y tiempo EXACTO en catálogo; si no existe devuelve false sin mutar fuente; tras selección valida fuente y carga sólo índice exacto. Suite real `field-compare.test.cjs` **505 aserciones PASS** mediante adaptador V8; workflows de comando/ownership/convergencia/cámara/Granada ya verdes, Windows integral aún en QA al momento de este corte. **NO fusionado** hasta CI exacta aprobada. No cambia casos originales.
- **Balance vivo:** 18 issues reales abiertos; #149 DPI y aceptación visual permanece abierto; #386/#405 CAD nativo estricto fallido/no tocado. Versión publicada `v1.8.27`, ningún release nuevo, sin certificación física B14/C14 ni imágenes instaladas. Progreso base **8/15 = 53% → 53%**, sin inventar hitos.

## 2026-12-10 — Granada de convergencia: Field F2 + export HD integrados; recuperación A–D en QA

- **Dos merges reales al main:** [Field F2 #439](https://github.com/michels-lab/FoamLens/pull/439) fuente `97d0ff62` → squash `dd2c8d7be5f104b405255f8bec7c816ae96e593b`. Siete workflows exact-head SUCCESS, incluido build Windows; resta DPI/legibilidad física 125–200% y aceptación visual issue #149. [Integridad HD #437](https://github.com/michels-lab/FoamLens/pull/437) fuente `f3559fa8` → squash `08d1c3df21d06d6cf037a44a5ef56cbd47643e3b`. Cuatro workflows exact-head SUCCESS incluido Windows y Granada. ZIP/CRC/PNG/SHA y procedencia científica integrados; la aceptación instalada real de figuras aún es requisito independiente.
- **Brecha P0 nueva de persistencia (raíz):** `v24-field-f2-viewport-layout.js` guarda alturas A–D, modo de deck y posiciones flotantes en tres claves `localStorage`; ninguna figuraba en la allowlist `NativeWorkspaceMetadata`. Con perfil WebView2 eliminado estas tres preferencias desaparecían pese a que la sesión general sobrevivía. [PR #440](https://github.com/michels-lab/FoamLens/pull/440) implementa generaciones nativas checksum/CAS independientes, validación coincidente JS/C#, migración legada, recuperación de primario corrupto y `localStorage.clear()` que limpia caché no administrada sin producir tombstones ni perder modificaciones pendientes. Archivos: `NativeWorkspaceMetadata.cs`, `WorkspaceMetadataBootstrap.js`, `workspace-recovery.test.cjs`, sin modificar CAD ni campos originales. 
- **Prueba negativa:** en main tres claves F2 existían pero ninguna tenía durabilidad nativa. Pruebas JavaScript dirigidas 33 verificaciones PASS y 275 aserciones en adaptador V8 de prueba original hasta limitación externa `node:crypto` no disponible en ese adaptador (no reclamar prueba completa). CI de primera cabeza `e28dfda`: [Granada 48601920581](https://github.com/michels-lab/FoamLens/actions/runs/48601920581) FALLÓ C# CS0136 en fixture nuevo (shadowing local), corregido dentro del mismo PR en `29cf192b377e52f08b3b269d77e51923076a6e50`; CI Windows/Granada exact-head sucesor pendiente. Conservar failed evidence; sin relajar gates ni fusionar #440 hasta verde.
- **Corte honesto:** PR abiertos 4 → 3 (fusionados 2, creado 1), issues reales abiertos 18 → 18, CAD #386/#405 strict snappy FAIL, issue #149 abierto, 8/15 = 53% sin inflación, release oficial sigue `v1.8.27`; ni nueva versión ni aceptación propietaria proclamada.

## 2026-12-10 — Granada Field F2: causa raíz de cifras científicas recortadas

- **PR fuente y pruebas:** [#439](https://github.com/michels-lab/FoamLens/pull/439), candidato exacto `97d0ff62e2de0dcc02ec6ea2e185b314041d9253`, sobre base `0a48fdc969bc62613593271fae2e7cb9f560289e`. Cuatro archivos fuente/prueba: `v14-field-view.js`, `v14-z-field-compare.js`, `v24-field-f2-viewport-layout.js`, `field-f2-viewport-layout.spec.cjs`. Sin colisión con export #437 ni CAD #386/#405. No se reservaron claims ficticios.
- **Fallo reproducido:** el CSS original `white-space:nowrap; overflow:hidden; text-overflow:ellipsis` ocultaba números/leyendas científicos aun cuando el contenedor padre cabía. El auditor original devolvía `no-observed-conflict` para el ejemplo negativo; el candidato da `layout-conflict` con `scientific-label-clipped` horizontal/vertical. Corrección en los **propietarios originales** Field y Compare: valores/rangos/títulos completos con ajuste de línea; F2 conserva sólo medición anónima de hojas de texto y se quitaron sobrescrituras de presentación redundantes. No se recalculó ni transformó ningún campo físico.
- **QA ejecutada en sesión:** análisis sintáctico JavaScript real con V8 para fuentes y test, `pvClassify` del código de producción en caso previo y reparado; `pvMeasure` real con DOM simulado de leyenda, casos positivo, recorte horizontal/vertical, y etiqueta de tamaño cero no certificable. **PASS de comprobaciones directas limitadas**, no Node completo ni Windows físico.
- **QA externa:** [Field F2 CI](https://github.com/michels-lab/FoamLens/actions/runs/48597011322) y [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48597011487) solicitadas sobre candidato, **pendientes al corte**; #149 permanece abierto hasta DPI WebView2/Setup+Portable y aceptación física. [Export HD #437](https://github.com/michels-lab/FoamLens/pull/437) exacto `f3559fa8`: QuickCup B13 y ownership terminados SUCCESS, instalador y Granada aún sin conclusión. CAD #386/#405 sigue bloqueado por strict native mesh QA.
- **Métricas:** 53% → 53%, **8/15**; PR abiertos 3 → 4, drafts 1 → 1; 18 issues reales iniciales, ninguno cerrado artificialmente; 0 merges y 0 releases en este bloque al corte. Estable oficial v1.8.27, aceptación propietaria y datos reales B14/C14 **pendientes**.

## 2026-12-10 — RCA Granada: PNG decodable / QA lineage from source

- Photo/composition/individual batch scientific export readback in [#437](https://github.com/michels-lab/FoamLens/pull/437) `dcc3180`: exact ZIP CRC/local-central structure, PNG chunk CRC, actual native PNG pixel decode, SHA-256 PNG+provenance; fail-closed before download; read-only import and report for original photo, composition or panel ZIP; originally captured panel dimensions kept separate from composed figure. Photo/ZIP audit and export share one busy invariant, no parallel stale receipts. Synthetic actual writer+reader V8 test positive and CRC negative; full Node DEFLATE/browser/Windows acceptance **PENDING**.
- Reproduced [#48584678433](https://github.com/michels-lab/FoamLens/actions/runs/48584678433) native Windows outcome: 6/6 actual QuickCup B13 Installed+Portable cycles internally PASS, final workflow FAIL because original G37 `granada_native_qa_lineage.cjs` rejected 7 administrative commits (>4) after `a4ef2d9`. Verified 7 changed only progress/Steward paths, no product source changes. [#438](https://github.com/michels-lab/FoamLens/pull/438) `9b62194c` uses exact every-first-parent tracked diff (100644 only), detects hidden product edits, rejects symlink/merge/add/delete, preserves legacy checkpoint. Synthetic 9-commit positive and hidden edit negative PASS; exact-head CI, actual G37 postmerge rerun **PENDING**.
- Two product/QA candidates open. No merged candidate or release this invocation until complete exact-head CI; 8/15 = 53% unchanged. v1.8.27 is latest stable; original CAD #386/#405 strict mesh gate still red/blocked.

## 2026-12-10 — Granada continuation: one-ZIP HD export merged; verifiable ZIP import under CI

- **Merged:** [#436](https://github.com/michels-lab/FoamLens/pull/436) exact head `f80b4c5` 5/5 workflow SUCCESS; native Windows and QuickCup [48578172891](https://github.com/michels-lab/FoamLens/actions/runs/48578172891), real WebView2/multipanel [48578172864](https://github.com/michels-lab/FoamLens/actions/runs/48578172864); merged commit `a4ef2d9fc07ac56f8068bc51bee21ae26ad09e1f`.
- **New functional QA candidate:** [#437](https://github.com/michels-lab/FoamLens/pull/437) `ebec220a`: actual production STORE ZIP roundtrip read-only audit, CRC32 and SHA-256 checks, PNG pixel dimensions, matching source/physical-time receipts and standalone audit JSON; refuses download until full archive integrity passes; optional same-time enforcement for multi-3D thesis figures. Tests use generated synthetic 2×2 PNG, never private OpenFOAM fields.
- First CI red in new negative fixture was test targeting filename offset, not PNG content; exact source cause corrected, no safety checks disabled. Remaining native CI and visual QA PENDING. Stable v1.8.27 unchanged. **53% → 53%, 8/15**, no release or physical acceptance. CAD #386/#405 strict red remains independent.

## 2026-12-10 — Granada HD/export and source-volume science convergence

- **Source:** [PR #435](https://github.com/michels-lab/FoamLens/pull/435) HEAD `6f305f3f50f44480897624075020336832a848b8`; 5/5 applicable Actions PASS, exact Windows Installed/Portable and real QuickCup regression [48565158680 attempt 2](https://github.com/michels-lab/FoamLens/actions/runs/48565158680) PASS after first attempt's workspace-recovery seed smoke failure; merged into main `7f5e051e16bd4c03eedf8b586e93f9bc8cbee06a`. No fabricated physical validation.
- **Independent HD export:** [PR #436](https://github.com/michels-lab/FoamLens/pull/436), head `f80b4c5f8a765ca2e5f498d713e898fa2d66bb5d`. Existing renderer reused for per-panel A–D/Δ/plots; one verified PNG/provenance/SHA-256 manifest ZIP; cancellation ensures no partial local archive; exact per-panel physical state retained; no OpenFOAM case modification. 9 focused Node tests including missing evidence, malicious path, SHA tamper, duplicates, allocation and cancellation; initial two CI source/test harness defects fixed and exact-head Ubuntu+Windows [48578172965](https://github.com/michels-lab/FoamLens/actions/runs/48578172965) SUCCESS, original checkMesh/QuickCup multipanel run [48578172864](https://github.com/michels-lab/FoamLens/actions/runs/48578172864) SUCCESS. Full Windows build/WebView2 acceptance pending; #436 open.
- **Metrics:** 53%→53%, 8/15, V2 N/D; stable v1.8.27 remains, post-merge #435 Windows queued; no new release/owner acceptance. Strict CAD PR #386/#405 quality gates remain blocked; no other product touched. Master progress synchronization required and verified separately.

## 2026-12-10 — Granada: Energy integration and volume-weighted phase evidence

53% → 53% (8/15, exact 53.3%, V2 N/D). #434 6fc4be7 all five candidate workflows SUCCESS including actual QuickCup and Windows build 48469241962 (publish step correctly skipped). Verified base drift administrative only; merged 071e0e226046a4c9b51d4785bc3377113769315b. Post-merge Energy scientific 48563360959 and ownership 48563361254 SUCCESS, Windows 48563361018 pending. #435 advances independent existing issue #156 after integration; no CAD files touched. 86745b5 source-volume weighted mean/std/quantiles, same exact time and region, positive volumes, matching partitions, explicit user confirmation of cell ordering, selected/total volume and CSV/JSON. bc93d26 rejects missing processors witnessed by other fields at same region/time and detects original projected cell loss (finite vector components can overflow magnitude), binds full vector components in source replay. c51684a adds absolute selected phase volume and phase volume fraction with exact written times, preserves zero phase frames, output dimensions distinct from source. 6f305f3 validates volScalarField/volVectorField class and matching object identity; contextual weighting controls; actual production OpenFOAM text parser used on synthetic fields (300,600 K; volumes 1,3 m³; weighted 525 K within 1e-10). Full V8 adapter suite 177 assertions PASS including three async suites; old candidate c51684a scientific push 48564683895 SUCCESS; final scientific/Windows runs queued at snapshot. No local Windows/OpenFOAM executable run; parser fixtures synthetic, no experimental or owner acceptance. CAD #386/#405 strict snappy unchanged; no new native CAD tests attempted this campaign (avoid equivalent repetition). 3→3 open PRs, one integrated, one created, one draft, zero stacked, 18 issues. No release, no external agent launched, no source-case edits. Main drift during work was File Steward-only; reconciled before publication.

Next: Check merged Energy 071e0e22 Windows 48563361018 and #435 final 6f305f3 scientific 48565158887/48565145312, Windows 48565158680 and governance. Integrate only exact verified candidate. #386/#405 strict native concavity/determinant/layer failures unchanged; independent review recommended. No owner physical acceptance or new release.

Evidence: [1](https://github.com/michels-lab/FoamLens/actions/runs/48469241962) · [2](https://github.com/michels-lab/FoamLens/actions/runs/48469241942) · [3](https://github.com/michels-lab/FoamLens/actions/runs/48563360959) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48563361018) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48564683895) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48565158887) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48565145312) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48565158680) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48565158915) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48565159273) · [11](https://github.com/michels-lab/FoamLens/pull/434) · [12](https://github.com/michels-lab/FoamLens/pull/435) · [13](https://github.com/michels-lab/FoamLens/pull/386) · [14](https://github.com/michels-lab/FoamLens/pull/405).

## 2026-12-09 — Granada: measured energy components and temporal closure

53% → 53% (8/15; exact 53.3%, V2 N/D). Revalidated #386 5117abd Windows 48435769203 SUCCESS; native Foundation 13/14 core and diagnostic steps PASS, strict snappy jobs FAIL (unchanged concavity, determinant, zero extrusion). Actual native 148774022504/148774022704: relative60 zero retained faces and zero thickness; relative100 1536/1536, 0.0078125 m; absolute control 1536/1536, 0.00390625 m; multi 216/216 per patch, 0.00390625 m, all positive control ratios 1. #405 8ffba6e Windows 48435413583 SUCCESS; Foundation 13/14 actual native split core 148772796057/148772795954 PASS: Cartesian 512 cells, 256/region, 64 opposite interface faces, 1 m² interface and 0.5 m³ per region; Gmsh 16 cells, 8/region, 4 opposite interface faces, 4 m² interface, 8 m³ per region. Strict local-refinement single/multi/advanced still FAIL both versions; no gate relaxed. Changed strategy to independent issue #151 (two CAD PRs stalled, only three functional lines after admission). #434 four functional commits: measured sensible/latent/other inventory exclusive of measured total, per-component changes avoid loss of small latent variation from large constant offsets, multiple signed boundary/source powers and source-column dedup; exact physical interval and cumulative residuals expose time/region cancellation, CSV export; Analysis UI components + three boundary and three source slots per region, physical attestations reset on mapping changes; exact source metadata/sample snapshots reject stale exports after in-place edits or removals. 276 complete direct V8 adapter assertions PASS (72 added across four commits, not native evidence); exact final PR/push scientific runs 48469241942/48469235331 SUCCESS on Linux and Windows, ownership 48469241945 SUCCESS, native Windows 48469241962 and Granada 48469241952 pending. No product merge or release yet; 2→3 open PRs, one draft, zero stacked, 18 issues. No separate agent launched, no local native runtime, no owner simulation edited. Actual CAD fixtures synthetic and actual Foundation generated; energy fixtures synthetic analytical and mock DOM, not actual experiment or installed UI acceptance.

Next: Check #434 exact 6fc4be7 Windows 48469241962 and Granada 48469241952, then integrate only when exact applicable gates pass. #386/#405 actual Foundation strict snappy remains blocked; independent review of transition topology and physical extrusion recommended, retain original checks. No owner experimental data or release acceptance yet.

Evidence: [1](https://github.com/michels-lab/FoamLens/actions/runs/48435769203) · [2](https://github.com/michels-lab/FoamLens/actions/runs/48435768932) · [3](https://github.com/michels-lab/FoamLens/actions/runs/48435413583) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48435413642) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48469241942) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48469235331) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48469241945) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48469241962) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48469241952) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48435768932/job/148774022504) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48435768932/job/148774022704) · [12](https://github.com/michels-lab/FoamLens/actions/runs/48435413642/job/148772796057) · [13](https://github.com/michels-lab/FoamLens/actions/runs/48435413642/job/148772795954) · [14](https://github.com/michels-lab/FoamLens/pull/434).

## 2026-12-09 — Granada: native layer field compatibility, interface and diagnostic evidence

53% → 53% (8/15; exact 53.3%, V2 N/D). Integrated G37 faa309c3 push 48430988317 all 3 jobs SUCCESS, including six genuine native B13 starts (three installed + three portable); integrated thermocouple Windows 48430975427 SUCCESS. Prior #405 and #386 Windows and surface/host/core CI green, strict snappy red. #386 4d5d708: previous native parser rejected Foundation dimensionless [] in actual 148759284706; upstream dimensionSetIO and snappyLayerDriver confirm empty dimension syntax. Fixed [] / seven zero exponents only; added final mesh face-area weighted layer coverage. 11 direct V8 checks including reproduction PASS. Actual Foundation 13 48434714003 job 148770316331 diagnostic step PASS: relative60 0/1536, relative100 and absolute 1536/1536 each, multi-patch 216/216 each, area fractions 0/1. The entire snappy job remains FAIL due to original strict scenarios. #405 3a6020a: rejected native topology receipts preserved as diagnostic-only, cancellation propagates, no normal mesh files on parser rejection; production topology parser connected to native Cartesian and Gmsh split CI. 15 direct checks PASS. #405 8ffba6e: exact cyclic polygon correspondence, opposite normals, duplicate/invalid-face rejection, independent root/per-region checkMesh gate for normal export; native tests add analytical interface area and regional volume. Prior classification allowed normal export on failed quality, reproduced; 24 direct checks PASS. #386 5117abd captures Foundation thickness and thicknessFraction under shared transfer budget; independent field identity/count/units, area-weighted and retained-area means, min/max and disagreement flags, raw fields and CSV export; missing/rejected fields independent; 27 direct checks PASS. 77 direct assertions in total, no full local Node/Windows/OpenFOAM execution; new native CI pending. Four commits across two existing PRs; no new product PR, no merges or releases this turn, no relaxation of strict native thresholds. All mesh fixtures synthetic; no source simulation changes. No external reviewer actually launched.

Next: Check #405 8ffba6e CAD 48435413642 and Windows 48435413583, #386 5117abd CAD 48435768932 and Windows 48435769203. Retain original strict concavity/determinant/layer gates; verify actual interfaces and thickness on both editions. Independent CAD review remains recommended; no release until all applicable gates pass.

Evidence: [1](https://github.com/michels-lab/FoamLens/actions/runs/48430988317) · [2](https://github.com/michels-lab/FoamLens/actions/runs/48430975427) · [3](https://github.com/michels-lab/FoamLens/actions/runs/48431574691) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48431840420) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48434714003) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48435413642) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48435413583) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48435768932) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48435769203) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48434714003/job/148770316331) · [11](https://github.com/michels-lab/FoamLens/pull/405) · [12](https://github.com/michels-lab/FoamLens/pull/386).

## 2026-12-09 — Granada: integrated native QA and CAD topology / layer evidence

53% → 53% (8/15; exact 53.3%, V2 N/D). #433 exact 2809cac9 7/7 workflows SUCCESS including Windows Setup/Portable and actual QuickCup 48417174916, merged 5eb9a8f9. #432 exact 3a07ea41 6/6 workflows SUCCESS including real B13 native 48416092773 job 148704731479: three installed + three portable, per-start SHA and PNG CRC; merged faa309c3. Integrated G23 and ownership SUCCESS; combined G37 48430988317 and thermocouple Windows 48430975427 running at snapshot. #386 e8207791 enables native layerFields, bounded raw nSurfaceLayers capture, requested-patch per-face adjacent-cell column-count histogram, zero/partial/full counts and raw/CSV export; 26 direct V8 assertions PASS, new native CI pending. This is face-count evidence, not area coverage or solver certification. Prior actual Foundation 13/14 #386 native logs: baseline 144/132/489 concave cells all at transitions, castellated 216/132/708; conformal bands 96 underdetermined without transition; recovery 1216/2616 Mesh OK, advanced 15587 Mesh OK but zero layers; relative 60-degree zero layers, 100-degree control 30208 cells, 1536 patch faces, average 1 layer, 0.00781 m. Strict historical failures remain; no thresholds relaxed. #405 8a29a7d6 independently parses transferred polyMesh before inspect/export, checks actual region/cell counts, cancellation between regions and no certification; 20 direct V8 assertions PASS, new CAD/Windows pending. Prior #405 Windows PASS, strict snappy FAIL. Four deliverables: two integrations and two functional code changes on existing PRs, 4→2 PRs, 18 issues, one draft, no new PR. No local native execution, no owner data edits, no external analyst run, no release. Independent review requested as recommendation only.

Next: Inspect exact integrated G37 48430988317 and thermocouple Windows 48430975427; inspect #386 CAD 48431574691 and #405 CAD 48431840420 with strict Foundation 13/14 gates unchanged. Independent read-only review of transition concavity and conformal-band determinant failures; no release until required gates pass.

Evidence: [1](https://github.com/michels-lab/FoamLens/pull/432) · [2](https://github.com/michels-lab/FoamLens/pull/433) · [3](https://github.com/michels-lab/FoamLens/pull/386) · [4](https://github.com/michels-lab/FoamLens/pull/405) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48417174916) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48416092773) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48430988317) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48430975427) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48378392838) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48431574691) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48431840420) · [12](https://github.com/michels-lab/FoamLens/actions/runs/48431840301).

## 2026-12-09 — Granada: lineage, mesh output and thermocouple evidence

53% → 53% (8/15), V2 baseline not inventoried. #432 3a07ea41: exact historic three-file administrative lineage repair; reproduced postmerge failure 48380908245, 32 V8 adapter assertions, five PR workflows green, native 48416092773 running actual six starts. #405 557256ab: independently bind staged region names and cell counts to output, reject incomplete/contradictory polyMesh; preserve failed diagnostic receipts. 22 direct V8 assertions; CAD host/surface and Foundation 13/14 core success on 48416561296; both strict snappy red, Windows pending. #433 2809cac9: dense finite XYZ, exact containment flag/cell ID/units; robust normalized compensated sample and time integrations, threshold interpolation. Reproduced invalid empty probe receipt and finite arithmetic overflow; 43 direct V8 assertions; actual thermocouple PR/push 48417174904/48417148745 success, Windows pending. Four substantive changes across three code commits, two new PRs and existing #405 advanced. No milestone promoted, no release, no physical owner acceptance. Local GitHub DNS unavailable, no dotnet/pwsh; native evidence from Actions only. No separate analyst ran; strict CAD independent read-only review recommended. No source simulation or thresholds changed.

Next: Check exact #432 native 48416092773 and merge if all required gates pass; #433 Windows 48417174916 and exact integration; #405 strict Foundation 13/14 and #386 native CAD remain red, diagnose without weakening thresholds.

Evidence: [1](https://github.com/michels-lab/FoamLens/pull/432) · [2](https://github.com/michels-lab/FoamLens/pull/405) · [3](https://github.com/michels-lab/FoamLens/pull/433) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48380908245) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48416092773) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48416130429) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48416561296) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48416561636) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48417174904) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48417148745) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48417174916).

## 2026-12-09 — G37 native closure

G37 closure: exact #431 42356f8139ac0148b8bf4523ea52f92c480486b6 push native 48377542847 SUCCESS, actual job 148566696231 logs six per-start original B13 SHA + two Field PNG CRC witnesses, genuine 3 Installed + 3 Portable, 1140/640 Play metal+mold. Normal merge 27d9823893545f2ed7e92c1e13f774cc5461732c after disjoint administrative base delta. Exact merged main rerun 48380908245 in progress; not yet counted. 8/15 unchanged, no release. #386/#405 strict gates remain red/pending. Central #193 already merged and canonical pass; final native closure is recorded here and master handoff.

## 2026-12-09 — Central progress reconciliation verified

MASTER_SYNC_RESOLVED 2026-12-09: prospective FoamLens-only master PR #193 exact 5eb5e84f21838a40b3a619cc953e6ef35e8b76f2 canonical Python CI 48379918155 SUCCESS (26 actual tests, structural validation of eight governed entries); normal merge b78dc3825ef2a2ca125d4b4dbda65637b2e7f445, postmerge canonical 48380127787 SUCCESS, live central row verified against child checkpoint 99cae56ac85f4d0c4d8cee0973156fbf80cba448. No other project row changed; local DNS unavailable but canonical validator executed in actual GitHub CI before authoritative master merge. No milestone/QA/release claim changed.

## 2026-12-09 — Integrated Granada: exact Windows, relative CAD and WSL integrity

2026-12-09 Granada integrated continuation. Exact combined main product 1e3eaa2a Windows 48375895392 SUCCESS (real QuickCup, Windows native portable and installer). Main G37 48375738121 failed closed before six launches because real intervening HD source merge was not administrative lineage; HD module absent from trigger. #431 42356f8139ac0148b8bf4523ea52f92c480486b6 adds nine explicit Field/render/export/packaging path triggers and scoped QA branch, no product or guard relaxation. 58 direct V8 assertions incl 10 negative reproductions; exact 4/4 PR workflows PASS, push native 48377542847 reached six actual launches, pending at observation. #386 b52518119ac903c9ac8101d803bbd985aa6e8f45 supports explicitly relative layer sizing on aligned isotropic grids, minimum aligned isotropic counts within user budget, nominal vs actual thickness preview and export; 578 direct V8-adapter designer assertions PASS. Actual Foundation 13 job 148569290206 and Foundation 14 job 148569338115 reproduced exact synthetic cuboid, 32768 background, same CAD bytes/point/strict quality and nominal thickness .0078125 m, same 40000 explicit budget. Relative 60 deg: 28672 final, Mesh OK but zero mean layers and 168 peak low-weight faces; FAIL positive extrusion. Relative 100 deg: 30208 final, Mesh OK, zero concavities and peak low-weight faces, volume .875 m3, area 1.5 m2, 1536 patch faces, mean one layer, .00781 m rounded mean thickness, determinant ~.999951, min face weight ~.135767. 60/100 difference only angle in these two runs, not general physical equivalence. Original seven strict scenarios remain failed; new relative60 failed too. Push Foundation14 job 148569290355 failed official package mirror timeout before meshing; PR Foundation14 actual evidence available. Four CAD core/host/surface jobs pass on exact PR. #405 prior c92f232 Windows 48375004463 SUCCESS; new 9b72e553825f6d1439bf30bcae4b46ccc4a16e60 binds returned blockMeshDict tokens/numerical double values to requested axes, grading, patches and zones; verifies actual staged split region names against CAD/Gmsh request; aligns bridge deadlines with native 520/1040/2600s host plus overhead and rejects cancellation immediately even without late native acknowledgement; 28 direct V8 checks PASS, new CI pending/strict baseline red. 8/15 unchanged; 2→3 PRs; no release, owner physical acceptance, solver certification, or user case mutation. No independent analyst executed, recommend bounded read-only CAD review. Local GitHub DNS unavailable, no local .NET/Foundation; V8 tests distinguished from actual GitHub native CI.

Next: Complete exact #431 six native starts 48377542847; integrate only if applicable gates pass, then exact main native run; check #386 b5251811 and #405 9b72e553 current Windows/strict CI; investigate original octree concavity/underdetermined and angle60 failures without lowering thresholds.

## 2026-12-09 — Granada convergence

- Exact #429 38f7f9c all four applicable workflows passed; native run 48372811155 job 148549681001 6/6 original B13 Play with source SHA and PNG CRC every restart, three installed and three portable. Normal expected-head merge 0c4f2b4c.
- Exact #430 aad1c0f all four applicable workflows passed including Windows 48373040748 and Granada 48373040776; nonoverlapping main changes verified, merged 1e3eaa2a. Combined Windows 48375895392 pending.
- Existing #386 59b1cba nominal projected target resolution, aligned counts and explicit budget guard, 554 direct V8-adapter checks PASS. Foundation 13/14 exact push 48374411012 jobs 148555135290/148555135589 both 30208 retained, 32768 background, Mesh OK, zero concavities, .875 m3, 1.5 m2, 1536 patch faces, one mean layer .00391 m, zero peak low-weight faces. Separate 40000 budget, exact STL/retained point and quality controls; seven original strict failures remain. Not equivalent local refinement or solver certification.
- Existing #405 c92f232 WSL displayed-default identity frozen across preflight and native request; 10 direct checks PASS, CAD surface/host PASS; inherited strict snappy red, remaining exact CI pending.
- No gate relaxation, release, physical owner acceptance or original case modification. 8/15, v1.8.27. Local DNS blocks checkout and central canonical validator; independent review recommended but not executed.

## 2026-12-09 — GRANADA: exact original G37 fixture recovery and scientific HD export integrity

**53% → 53% (8/15); V2 baseline not measured.** G23 main-native lifecycle run 48369658673 SUCCESS; G37 prior main run failed missing artifact ID. #429 fixes PowerShell automatic Matches collision, exact artifact-ID selection, six unique native receipts and single-artifact extraction root; actual Windows downloaded 407618559 bytes and validated digest on 5e11213, then failed nested extraction; corrected 38f7f9c. Latest exact source workflows G37/ownership SUCCESS, native Windows run 48372811155 reached compilation after original fixture checks; Granada pending. #430 aad1c0f implements HD raster budget for photo and 3D panel, immutable captured descriptor/aspect, bounded streaming PNG CRC/structure plus archive validation. 7 direct V8 byte-slice adapter checks and syntax PASS; ownership/backlog SUCCESS; Windows/Granada pending. Earlier 20 direct G37 JS cases/394 assertions on 5e11213, actual PowerShell source tests Windows and Ubuntu SUCCESS. 2→4 open PRs; 18 issues unchanged at intake; no merges or release. Strict CAD #405/#386 retained, no new CAD acceptance. MASTER_SYNC_BLOCKED: local GitHub checkout DNS unavailable, cannot execute mandatory canonical Python central progress validator before writing reports; structured handoff and continuity recorded separately.

**Reentry:** Verify exact #429 38f7f9c six-cycle native run 48372811155 and Granada 48372824754; then exact #430 aad1c0f Windows 48373040748 and Granada 48373040776; reconcile latest main and all gates before merge, continue strict CAD #405/#386 without lowering thresholds.

Evidence: [G23](https://github.com/michels-lab/FoamLens/actions/runs/48369658673) · [G37 failed main](https://github.com/michels-lab/FoamLens/actions/runs/48369658684) · [#429](https://github.com/michels-lab/FoamLens/pull/429) · [G37 download evidence](https://github.com/michels-lab/FoamLens/actions/runs/48372101891/job/148547162348) · [G37 exact native](https://github.com/michels-lab/FoamLens/actions/runs/48372811155) · [#430](https://github.com/michels-lab/FoamLens/pull/430) · [HD exact Windows](https://github.com/michels-lab/FoamLens/actions/runs/48373040748).

## 2026-12-09 — same Granada final integration: #428 QA-only merge

**Same-campaign convergence, 53% (8/15) unchanged.** Exact #428 7beeb8e54228f3d5a01847297a9a569068c69a46 all 5/5 applicable PR workflows SUCCESS including Granada 48368975100 genuine Windows coexistence, actual temporary Git lineage regression in G23/G37 source jobs on both Windows/Ubuntu; main-only native G23/G37 jobs intentionally skipped on PR, not accepted. Normal expected-head merge confirmed 27257ce68188af57a59d1d3812cb2361adba86a0; exact candidate-to-merge diff is six administrative report files, no product or QA-code difference. New main G23 48369658673 and G37 48369658684 native workflows in progress at observation; actual final native proof remains pending. Open PRs 2 (#405/#386, one draft); 18 issues, no release; stable v1.8.27. Preserve strict CAD red and no change in verified milestone count. Main Repo central validation uses Python half-even rounding (existing unrelated 5/8=62%); previous local JS structural validator's Math.round mismatch identified, do not change other project.

## 2026-12-09 — GRANADA: native Windows G23/G37 provenance reentry and verified multi-CAD control

**53% → 53% (8/15, exact 53.3%; V2 N/D).** Intake main f8afcfee, 18 issues, three PR incl concurrent governance #427. Exclusive master claim by chatgpt-master-core4-rollout-20261209 blocked writes; read-only native QA investigation and isolated Python prototype (26 real temporary Git tests PASS) performed. #427 merged by other owner dc34dd01; waited only by productive independent read-only work, then verified release of claim and acquired own foamlens-cleanup-recovery. #386 exact 4a4250b1 actual Foundation 13/14 multi-uniform control BOTH PASS: 13824 final cells, 13824 background, retained volume .96875 m3, each CAD patch .375 m2/216 faces, mean 1 retained layer at .00391 m reported, peak attempted low-weight faces 0. Strict seven original scenarios still fail; no equivalence or solver certification. #405 b9da0aed Windows/QuickCup PASS, 14/16 workflows PASS, two snappy strict RED. Exact integrated main f0b6f378 14/17 PASS (Windows/QuickCup PASS); CAD strict RED, G23 and G37 provenance FAIL. G23 148507897339 actual four launches and install/reinstall/uninstall PASS on efafc1b7; final job RED because only File Steward 3 tracked paths changed. G37 148508094459 did not reach six native starts; f0b6f378→f8afcfee four commits/eight administrative paths verified with full tracked tree (606 blobs), no other changes; stale literal 1.8.10 vs actual csproj 1.8.27. Independent fixture metadata builder 48359973059 job QuickCup PASS, artifact 16310954695, 407618559 bytes, advertised digest only, unexpired at query. No private data fetched. New QA-only PR #428 six commits ac907e14, a6c74d1b, 4ab663b5, c8ef2ab1, c8665caf, 7beeb8e5 exact 7beeb8e54228f3d5a01847297a9a569068c69a46: G23 initial/final bounded per-commit lineage proof, G37 exact source version/compiled Portable file resource and Setup name, before/after live ancestry, fixture-only explicit QA/managed instruction paths + per-commit full tree, unique complete job/artifact inventory, sanitized IDs/digest receipt. 22 direct V8 lineage assertions, 27 source test cases/375 direct V8 assertions PASS (on preceding c8665caf), then G23 malformed YAML on run 48368509416 (0 jobs, suffix doubled by JS replacement), reproduced/repaired in 7beeb8e5 with 12 additional direct checks incl rejection of prior malformed file. Prior exact G37 PR source workflow 48368689107 SUCCESS, native skipped as designed, not six-cycle evidence. Final PR #428 CI {"total":5,"success":4,"failed":0,"pending":1,"runs":[[48368975728,"G41 original Windows Field Play diagnostics regression (no release)","completed","success"],[48368975158,"G37 real private QuickCup B13 six original Installed and Portable Play cycles - no release","completed","success"],[48368975096,"G23 original Windows Setup and Portable profile lifecycle (test only)","completed","success"]]}; #405 {"total":16,"success":14,"failed":2,"pending":0,"runs":[[48360253757,"Granada CAD F3 — original assembly tree and source-visible exports","completed","success"],[48360253937,"G41 original Windows Field Play diagnostics regression (no release)","completed","success"],[48360254026,"G25 original FoamLens Windows external-navigation security (no release)","completed","success"],[48360253933,"Build FoamLens Desktop for Windows","completed","success"],[48360253900,"CAD surface scientific fast tests","completed","failure"],[48360240952,"CAD surface scientific fast tests","completed","failure"]]}; #386 {"total":15,"success":13,"failed":1,"pending":1,"runs":[[48359630735,"G41 original Windows Field Play diagnostics regression (no release)","completed","success"],[48359630829,"Granada CAD F3 — original assembly tree and source-visible exports","completed","success"],[48359631227,"G25 original FoamLens Windows external-navigation security (no release)","completed","success"],[48359630946,"CAD surface scientific fast tests","completed","failure"],[48359630840,"Build FoamLens Desktop for Windows","completed","success"],[48359616873,"CAD surface scientific fast tests","in_progress",null]]}. No merge or release this campaign; build-workflow overlap avoided; PR count 3→3 (one governance merged by other agent and one new scoped QA PR), issues 18, stable v1.8.27. Do not claim old green on new SHA. Local .NET/OpenFOAM/Pwsh unavailable, local Python prototype not product code. Independent analyst log absent from tracked tree; no Claude executed; strict CAD second opinion remains recommended.

Evidence: [1](https://github.com/michels-lab/FoamLens/pull/428) · [2](https://github.com/michels-lab/FoamLens/commit/ac907e14043784a79b5ffd9eebdbfe0a1129f19a) · [3](https://github.com/michels-lab/FoamLens/commit/a6c74d1b6c76c43bc87f1947eb508bea2d924edd) · [4](https://github.com/michels-lab/FoamLens/commit/4ab663b558b87c06e1cdcb4c86d464c118d69c30) · [5](https://github.com/michels-lab/FoamLens/commit/c8ef2ab156348ca1e3157a5de66baab6cc16892c) · [6](https://github.com/michels-lab/FoamLens/commit/c8665caf3eb5839bbca1fdef0167548ead8558fb) · [7](https://github.com/michels-lab/FoamLens/commit/7beeb8e54228f3d5a01847297a9a569068c69a46) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48359973059) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48359973416/job/148507897339) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48359972943/job/148508094459) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48359630946/job/148502281558) · [12](https://github.com/michels-lab/FoamLens/actions/runs/48359630946/job/148502281336) · [13](https://github.com/michels-lab/FoamLens/actions/runs/48360253933) · [14](https://github.com/michels-lab/FoamLens/actions/runs/48368689107) · [15](https://github.com/michels-lab/FoamLens/actions/runs/48368509416) · [16](https://github.com/michels-lab/FoamLens/actions/runs/48368975728) · [17](https://github.com/michels-lab/FoamLens/actions/runs/48368975158) · [18](https://github.com/michels-lab/FoamLens/actions/runs/48368975096)

## 2026-12-09 — GRANADA: integrated recovery/HD, multi-surface uniform controls and A/B native layers

**53% (8/15), unchanged.** #425 exact 67c4f6d8: 20/21 observed workflows PASS (19/20 PR plus Windows push), actual installed/portable recovery after isolated profile removal/checksum corruption, exact WebCrypto and HD PNG decode/dimensions PASS in PR job 148491310166 and push job 148489176941. Only strict CAD workflow 48354305590 RED, 13/14 identical historical failures: 144/132/585 concave cells, 24 low-weight faces in advanced. All eight standalone CAD source/workflow blobs equal current main, four non-snappy jobs PASS; documentation-only base drift. Explicit scoped normal merge #425 f0b6f37862481c62b254fdad221db76f0341d897, GitHub merge success, exact candidate-to-main diff docs/reports only; no branch-rule override or gate change, no release; CAD #386/#405 strict acceptance remains red. Decision in PR comment 7559670888. #386 594578b4, 36e63150, 4a4250b1 implement 1–8 disjoint exact cuboid uniform control, analytic excluded/retained volume and pre-layer patch faces, pairwise clearance and absolute layer thickness guards; minimum-cell aligned count search with requested minima, budget and fixed retained point; per-patch A/B native layer means, attempted peak and missing-safe physical-unit CSV, patch identity guard. Direct V8 assertions 24+21+32=77 PASS (old multi-surface and absent A/B implementation reproduced); new actual 13/14 multi-patch diagnostic fixture requires unchanged strict thresholds, exact original CAD/point, analytic retained volume .96875 m3 and .375 m2 per patch, Mesh OK and positive extrusion for each requested patch. 13824 background, 13392 predicted before layers; not observed native multi-patch result. Old strict scenarios retained. #405 exact prior 03837ad4 14/16 workflows PASS incl Windows, host/surface and core; 2 native snappy workflows RED. Reconciled after #425 merge in b9da0aedbc07acc0b9bd5c5fe4f516ec21d54819: 11 candidate paths retained; only overlap Program.cs, four exact WSL substitutions reproduced old complete candidate delta then applied to merged host without losing recovery code. New CI exact snapshots main {"total":16,"success":0,"failed":0,"pending":16}; #405 {"total":15,"success":0,"failed":0,"pending":15}; #386 {"total":14,"success":0,"failed":0,"pending":14}. PR 3→2 (one draft), issues 19→18 (GitHub confirmed #422 closed at 17:18:20Z following #425 merge; remaining physical/release gates not accepted), no new PR. Stable v1.8.27 unchanged. Local checkout DNS inaccessible; no independent Claude log found in tracked tree or independent agent run; no local .NET/OpenFOAM/physical owner cases. Recommend bounded independent review of strict CAD transition concavity and layer failure; do not wait for advice. No solver certification or owner acceptance.

Evidence: [1](https://github.com/michels-lab/FoamLens/commit/594578b4630052bdb2899a999c28cf56cc0469fd) · [2](https://github.com/michels-lab/FoamLens/commit/36e63150e6dd3ccabdd6de5cffa64296976aadb7) · [3](https://github.com/michels-lab/FoamLens/commit/4a4250b13077004102f2b5f84cbaef57e16a2824) · [4](https://github.com/michels-lab/FoamLens/commit/f0b6f37862481c62b254fdad221db76f0341d897) · [5](https://github.com/michels-lab/FoamLens/commit/b9da0aedbc07acc0b9bd5c5fe4f516ec21d54819) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48354304335) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48354278601) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48354305590) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48355243832) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48355240392) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48359973059) · [12](https://github.com/michels-lab/FoamLens/actions/runs/48359972963) · [13](https://github.com/michels-lab/FoamLens/actions/runs/48360253900) · [14](https://github.com/michels-lab/FoamLens/actions/runs/48360253933) · [15](https://github.com/michels-lab/FoamLens/actions/runs/48359630946) · [16](https://github.com/michels-lab/FoamLens/actions/runs/48359630840)

## 2026-12-09 — GRANADA: durable recovery and invocation-bound WSL staging

**53% (8/15), unchanged.** Existing #425 commits c0413f19, 67c4f6d8 seed and verify two durable metadata copies on first write, repair one-copy legacy recovery, preserve verified primary when backup unavailable, preserve tombstones, reject lexical mismatch, and seal exported recovery data in a SHA-256 v2 envelope (legacy warning, exact payload bytes, duplicate/tamper rejection). Old lexical regression reproduced; 28 direct V8 assertions and 11 real Node WebCrypto assertions PASS. Existing #405 03837ad4 binds Windows-created unique staging challenge before WSL translation to both mesh and surface tool invocations, validates before any OpenFOAM utility and verifies after return; source hashes independently retained. Old wrong-directory acceptance reproduced; 8 actual Bash scenarios PASS on extracted source matching exact connector fingerprint. Both branches reconciled against 447c2a30 at implementation baseline (447c2a30); no new PR. Exact workflow snapshot #425 {"total":20,"success":4,"failed":0,"pending":16}; #405 {"total":16,"success":0,"failed":0,"pending":16}. Prior #425 Windows 48346313760/48346297692 PASS and #405 Windows 48345951572 PASS are prior SHA, not current acceptance. #386 238cad4a Windows 48348465100 PASS; Foundation 13/14 strict native failures remain in 48348465380, despite positive uniform control; no thresholds weakened. Recommend independent review of strict transition-cell concavity, conformal-band underdetermination and zero retained layers; no reviewer executed. Local checkout unavailable (DNS), no local .NET/OpenFOAM or owner's physical cases; direct source tests and CI distinct. No functional main merge, no release, no owner physical acceptance. Stable v1.8.27.

Evidence: [1](https://github.com/michels-lab/FoamLens/commit/c0413f19e0cf10a018f3291921f687dabbbfaf79) · [2](https://github.com/michels-lab/FoamLens/commit/67c4f6d8bbd7dbcd4f80a978f6f81972314a41ef) · [3](https://github.com/michels-lab/FoamLens/commit/03837ad485e146286e0f9eecc394701bd59d7c74) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48354304335) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48354278601) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48355243832) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48355240392) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48348465380) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48348465100)

## 2026-12-09 — GRANADA: actual native proof of production uniform layer planner

Final exact CAD UI-derived native evidence: 238cad4a actual Foundation 13 and 14 PR jobs 148462041480/148462041873 and push 148461967085/148461967232 all reproduced the uniform control: 12960 final cells, 13824 background, Mesh OK, 864 patch faces, mean layer 1, thickness 0.00391 m rounded, peak low weights 0, volume 0.875 m3, patch area 1.5 m2. Original seven strict scenarios remain failed; UI-derived planner is physically validated on this synthetic geometry only, not solver certification or local-resolution equivalence. CAD surface/host and both core PR jobs PASS; push Foundation 13 core mirror timeout job 148461967213 rerun requested, not yet success. Windows PR 48348465100 pending at observation. Combined #425 Windows PR/push + G25 SUCCESS; separate #417 closed superseded. 3 open PR, 19 issues, 8/15 unchanged. No product merge or release.

## 2026-12-09 — GRANADA convergence: validated joint successor, redundant PR closed

Granada consolidation: #417 closed without merge as superseded (not functional milestone): head 2af33a6501e0bdf25e076b41866daf67b05f4e67 is ancestor of #425 916b7f800435b7a4a735b3ff78b629c7806d80cd, reverse compare zero ahead commits/zero files, forward adds only recovery paths; closure comment 7558149745. Exact successor Windows PR 48346313760 and push 48346297692 both SUCCESS and G25 48346313704 SUCCESS. Preserve branch/history, do not delete. Open PRs 4→3, drafts 1, issues 19; no new product PR or functional main merge. Strict CAD red remains. Next: #425 integration only after applicable gates, #405 and #386 exact results. New CAD UI candidate 238cad4a pending native proof. 8/15 unchanged.

## 2026-12-09 — Same GRANADA: combined installed Windows proof

Final same-campaign evidence: exact joint #425 916b7f8 push Windows 48346297692 SUCCESS, real native installed/portable HD decode and four-generation metadata recovery after profile deletion/checksum corruption both PASS in one binary candidate (job 148456676470). G25 #425 48346313704 and #417 48346118018 SUCCESS. #405 full Windows 48345951572 SUCCESS. Latest exact run observations [{"id":48346313760,"status":"completed","conclusion":"success"},{"id":48346297692,"status":"completed","conclusion":"success"},{"id":48346118144,"status":"completed","conclusion":"success"},{"id":48346105808,"status":"in_progress","conclusion":null},{"id":48348465380,"status":"in_progress","conclusion":null},{"id":48348444747,"status":"in_progress","conclusion":null},{"id":48348465100,"status":"in_progress","conclusion":null}]. New CAD planner host and surface fast jobs PASS on PR/push; one Foundation 13 core push failed downloading official package from SourceForge mirror (timeout, apt exit 100), not a mesh result; retain failed state until rerun. Prior independent uniform 13/14 diagnostic physically succeeds, original strict cases red. No functional merge or release, no owner physical acceptance. Main report #170 already merged; final follow-up report requested.

## 2026-12-09 — Same GRANADA: real uniform layer recovery and production planner

**53% → 53% (8/15; V2 N/D).** Same Granada follow-up: CONTROLLED SCIENTIFIC BREAKTHROUGH on exact 93e2809363be3f4fedf1cb230573a819685d9760: native Foundation 13 and 14, both PR and push, identical uniform 24^3=13824 background, 12960 retained final cells, Mesh OK, retained volume 0.875 m3, CAD patch area 1.5 m2, 864 patch faces, native mean retained layers 1, thickness 0.00391 m (reported rounded), 100% reported thickness (NOT face coverage), peak low-weight attempted faces 0; exact same snappy dictionary, original source bytes and retained point. Nonuniform advanced absolute variant 19683 background/15587 retained, 1536 patch faces, zero layers, peak low-weight 768. Relative variants peak 780/768 and zero layers. Same absolute layer controls, only background changed. This is strong evidence of background dependence, not proof of a universal cause or equivalent local resolution; no original strict test was removed, original failures still red. New existing #386 commit 238cad4a0573e5bff74e7b55345c8a9ca63d5065 exposes explicit uniform layer control for one exact outward closed axis-aligned cuboid with absolute SI layer sizing, user counts, plane/retained-point/budget/clearance validation, preview/export/apply confirmation, local-resolution non-equivalence warning and no automatic run; native fixture generated from actual UI planner and compared to original dictionary/STL, 459 designer + 179 manifest/generator direct V8-adapter assertions PASS (638 total), syntax PASS. First local attempt found source-token guard for balance key order, fixed before commit. New exact candidate native CI pending. #405 bafce26 full Windows PR 48345951572 PASS, including installed/portable; G25, cartesian-host (real link tests + 14 Bash staging scenarios), CAD surface, core 13/14 PASS; inherited snappy red. #417 2af33a6 and joint #425 916b7f8 G25 complete PASS, no cross-PR cancellation; Windows combined still running at checkpoint. Main report #170 canonical governance PASS 48347117736 and merged e5af8871a86296a6576eed237bb793811d4c68cc; later evidence needs report update. No new milestone/merge to product main/release. No user case data modified. Independent review recommendation remains for original strict local-refinement failures, not an assertion that a third party ran.

Evidence: [1](https://github.com/michels-lab/FoamLens/commit/238cad4a0573e5bff74e7b55345c8a9ca63d5065) · [2](https://github.com/michels-lab/FoamLens/commit/93e2809363be3f4fedf1cb230573a819685d9760) · [3](https://github.com/michels-lab/FoamLens/actions/runs/48346583393) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48346561526) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48348465380) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48348444747) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48348465100) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48345951572) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48346118018) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48346313704).

Next: Complete joint #425 Windows PR/push 48346313760/48346297692 and #417 48346118144/48346105808; both exact G25 already pass. Joint includes #417 ancestry, reconcile current main before considering safe convergence/closure. #405 Windows/core/host/G25 pass but strict inherited snappy red. #386 new UI-derived uniform control 238cad4a0573e5bff74e7b55345c8a9ca63d5065 native PR/push 48348465380/48348444747 and Windows 48348465100 pending; validate same physical result without certifying local-resolution equivalence or removing original strict cases. Original strict CAD gates and owner scientific acceptance remain open; no release while applicable gates red. Sync final same-campaign evidence centrally.

## 2026-12-09 — GRANADA: joint recovery and scientific figures; WSL and CAD convergence

**53% → 53% (8/15; V2 N/D).** 2026-12-09 convergence after prior incomplete handoff: 8/15 unchanged (53% rounded, 53.3% exact, V2 N/D); four PR, one draft, 19 issues, stable v1.8.27. Prior #425 d9e1277 actual Windows PR/push success, including four distinct recovery generations and portable-to-installed after profile removal/checksum corruption; #417 fd0974b actual Windows PR/push success, decoded 4K/8K/custom PNG, optional annotations and video. Prior #386 2d6613e Windows and G25 success, fast/host/core 13/14 PASS; native strict snappy 13/14 FAIL with 144/132/489 concave cells and 96 underdetermined conformal-band cells; original advanced recovery 15587 cells, 1536 surface faces, zero layers at relative 60/100 and explicit absolute 0.00390625 m; same-source simple/multi 1216/2616 Mesh OK. #405 fc8e502 failed native C# compile CS0136, self-test local name colliding with outer valid; fixed bafce26, exact cartesian-host incl symlink self-test + 14 actual Bash staging cases, CAD surface, Foundation 13/14 core and G25 PASS; Windows full pending, snappy inherited failure. G25 repeated cancellation root global concurrency group; scoped by PR/ref in #417 2af33a6, reconciled main 6bc4d28 with exact nonoverlap, retained all prior candidate blobs. Combined #425 916b7f8 preserves #417 and #425 ancestry, reconstructs both Program.cs parent blobs exactly from common ancestor, 11+4 disjoint hunks; all other changes copied as exact blobs, based on current main. CAD native smoke inputs and workflow + native quality asset blobs identical to main (8 checked), no scientific gate removed. New #386 93e2809 adds separate uniform 24^3=13824 background diagnostic, same absolute sizing, exact snappy dictionary and STL/retained point, no gate changes, explicit non-equivalence of local resolution; logs peak attempted low-weight faces, verifies actual geometry volume/area, no result yet. Owner independent review still recommended, not run. No new functional PR, no merge to main, no release, no original data modification. Local clone unavailable, exact CI authoritative. Prior 389 direct assertions were in previous Granada, not counted as new; current exact CI results separate.

Evidence: [1](https://github.com/michels-lab/FoamLens/commit/916b7f800435b7a4a735b3ff78b629c7806d80cd) · [2](https://github.com/michels-lab/FoamLens/commit/2af33a6501e0bdf25e076b41866daf67b05f4e67) · [3](https://github.com/michels-lab/FoamLens/commit/bafce26e089654208c05a04800de80fd13aa528c) · [4](https://github.com/michels-lab/FoamLens/commit/93e2809363be3f4fedf1cb230573a819685d9760) · [5](https://github.com/michels-lab/FoamLens/commit/d9e1277a94d12b22fc289f5f82af23c05134d0ec) · [6](https://github.com/michels-lab/FoamLens/commit/fd0974b8402a1ecb6f882adc47f0d85880d8df67) · [7](https://github.com/michels-lab/FoamLens/commit/2d6613ed23e77a105cd1bbd644f89ce367c391d7) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48339949355) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48339922697) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48332255137) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48332236811) · [12](https://github.com/michels-lab/FoamLens/actions/runs/48339542815) · [13](https://github.com/michels-lab/FoamLens/actions/runs/48345951819) · [14](https://github.com/michels-lab/FoamLens/actions/runs/48345951433) · [15](https://github.com/michels-lab/FoamLens/actions/runs/48345951572) · [16](https://github.com/michels-lab/FoamLens/actions/runs/48346118006) · [17](https://github.com/michels-lab/FoamLens/actions/runs/48346118018) · [18](https://github.com/michels-lab/FoamLens/actions/runs/48346118144) · [19](https://github.com/michels-lab/FoamLens/actions/runs/48346313704) · [20](https://github.com/michels-lab/FoamLens/actions/runs/48346313760) · [21](https://github.com/michels-lab/FoamLens/actions/runs/48346297692) · [22](https://github.com/michels-lab/FoamLens/actions/runs/48340202278) · [23](https://github.com/michels-lab/FoamLens/actions/runs/48340202520) · [24](https://github.com/michels-lab/FoamLens/actions/runs/48346583393) · [25](https://github.com/michels-lab/FoamLens/actions/runs/48346561526).

Next: Check combined #425 916b7f8 Windows PR/push 48346313760/48346297692 and per-PR G25 48346313704; exact #417 2af33a6 PR/push 48346118144/48346105808 and G25 48346118018. Do not merge on missing/red applicable checks; reconcile current main before integration, preserve strict CAD failures (native inputs unchanged in combined branch). #405 bafce26 Windows 48345951572 pending; #386 93e2809 native uniform diagnostic 48346583393/48346561526 pending; independent scientific review on previous repeated zero-layer evidence. Store paused, owner physical acceptance separate. Sync central reports through canonical governance CI.

## 2026-12-09 — Same Granada follow-up: exact regression and governance checkpoint

Follow-up same campaign: exact #386 cd54b80 complete CAD designer test file 439 V8 adapter assertions PASS (includes 8 focused retention tests), fixture generator run for 13/14 core/snappy 174 further assertions PASS; 9 snappy and 2 core fixtures per version, absolute variant 27^3 planned background preserved, axis min/max spacing 0.02/0.125 m, not measured final mesh. Exact #417 fd0974b Windows job 148406322231 Test multi-panel export and progressive performance SUCCESS (previous failure reproduced in actual CI); QuickCup SUCCESS, full installed/portable pending. Main Repo report-only PR #168 edebe1a reconciled to 255312c including concurrent ShiftMe registration, canonical Project Progress Governance run 48333720294 completed/success; not merged. No master dashboard main sync claim until validator pass and merge. Current operational blocker runner queue and inherited strict CAD; no actual native extrusion result for new variant.

## 2026-12-09 — GRANADA: protected recovery, figure CI regression and retained layers

**53% → 53% (8/15; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact; V2 N/D). Intake four PRs, one draft, zero stacked, 19 issues; stable v1.8.27. #425 previous ecbe318 exact Windows PR 48329344075 and push 48329330082 SUCCESS; 18/19 PR workflows pass, inherited strict CAD red. #417 previous be2cd70 Windows PR/push failed at Test multi-panel export and progressive performance, ReferenceError meFreezeFigureSources not defined in extracted compositor test; QuickCup PASS. New #417 fd0974b8402a1ecb6f882adc47f0d85880d8df67 corrects isolated fixture while retaining original raster-failure test; separates internal transaction from public compose to prevent verifier override, detects in-place plot numeric drift via full-series two-accumulator fingerprint (noncryptographic, not collision-free), excludes cache/insertion-order churn, tests guard and raster disposal. 19 focused V8-adapter assertions PASS; syntax PASS. New #425 c58a6010654f2d611a54aaea41822297e65cc53f guards asynchronous file supersession/cancel, disallows import during replay, preserves previous browser generation and freezes writes on failed rollback; full exact recovery test file 224 V8-adapter assertions PASS, syntax PASS. New existing draft #386 cd54b8039074696ccda51ea9119a41df4ff34808 distinguishes partial/no/mean-reported layer retention with explicit unverified per-face coverage, adds separate same-source absolute SI thickness 0.00390625 m and minimum 0.0009765625 m at prior angle 100, exact dictionary/STL/background and strict quality controls unchanged except explicitly selected sizing; 8 direct V8 assertions PASS, JS syntax PASS, native C# and actual Foundation result pending. Prior #386 2319fa4 native Foundation 13/14 original strict concavity and determinant failures, advanced same-source Mesh OK 15587 cells but zero layers with both angles; simple/multi same-source 1216/2616 cells Mesh OK. New candidate CI queued/in progress. No original case changes, release, merge, issue closure, separate agents or new functional PR. Exclusive claim a5127d6. No local full checkout/Node/.NET/OpenFOAM; V8 and actual Actions evidence separate. No guarantee hash detects every in-place mutation. Prior owner physical acceptance pending; Store paused.

Evidence: [1](https://github.com/michels-lab/FoamLens/commit/c58a6010654f2d611a54aaea41822297e65cc53f) · [2](https://github.com/michels-lab/FoamLens/commit/fd0974b8402a1ecb6f882adc47f0d85880d8df67) · [3](https://github.com/michels-lab/FoamLens/commit/cd54b8039074696ccda51ea9119a41df4ff34808) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48330584625) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48330566955) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48329344075) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48329330082) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48332474326) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48332455883) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48332255137) · [11](https://github.com/michels-lab/FoamLens/actions/runs/48332236811) · [12](https://github.com/michels-lab/FoamLens/actions/runs/48332895657) · [13](https://github.com/michels-lab/FoamLens/actions/runs/48332878910) · [14](https://github.com/michels-lab/FoamLens/actions/runs/48325927654).

Next: Complete exact #425 recovery UI/Windows and #417 figure integration/Windows, including cancellation and rollback evidence; run #386 absolute-sizing alternative in native Foundation 13/14 without replacing any original strict fixture. Reconcile #405 WSL changes only after ownership and exact gates, strict CAD and original owner data acceptance remain pending. No release before all applicable gates. Master progress sync to be validated by actual canonical governance CI on a report-only branch; local Git DNS unavailable.

## 2026-12-09 — GRANADA: backup generation recovery, coherent HD figures and CAD gate evidence

**53% → 53% (8/15; V2 N/D).** 8/15 unchanged (53% rounded; 53.3% exact; V2 N/D). Existing #425 ecbe318156d96fcbbaecdeb07d4112c2371e051b adds selectable browser/verified-native/unacknowledged backup generations, explicit read-only per-key conflict preview, selected-key acknowledgement, write isolation and partial-acknowledgement recovery UI preserving backup export. 210 assertions via V8 adapter PASS, source syntax PASS. Existing #417 be2cd70f6cf456940794e73471526ca1326ecdc4 freezes selected figure source/visual metadata, camera, scale, region and buffer references across composition/separate panel exports; rejects observed drift before/after rendering, 25 direct assertions and syntax PASS. No full local Node/.NET/Windows run. #425 exact PR at observation 17 success, 1 CAD failure, Windows in progress; push Windows in progress. #417 exact PR 12 pending, push Windows pending. Previous exact #425 c5265d7 and #417 1c9f82e native Windows PR/push PASS, not proof of new SHA. #386 exact 2319fa4 actual Foundation 13/14 core and simple/multi same-input Mesh OK, 1216/2616 cells; advanced 15587 cells Mesh OK but zero retained layers, even 100-degree test; original strict defects 144/132/489 concave, 96 low determinant, not resolved. No thresholds changed. Four open PRs at intake (one draft), no new PR/merge/release or issue closed, no case edits or external agents. Master exclusive P0 claim 0ba274a, extended to independent figures scope 9806b6f. DNS prevents local checkout; no independent canonical validator run yet. Preview may need stale file-read guard; figure guard does not hash same-reference in-place data mutations, visual/native interaction still pending.

Evidence: [1](https://github.com/michels-lab/FoamLens/commit/ecbe318156d96fcbbaecdeb07d4112c2371e051b) · [2](https://github.com/michels-lab/FoamLens/commit/be2cd70f6cf456940794e73471526ca1326ecdc4) · [3](https://github.com/michels-lab/FoamLens/actions/runs/48329344075) · [4](https://github.com/michels-lab/FoamLens/actions/runs/48329330082) · [5](https://github.com/michels-lab/FoamLens/actions/runs/48329344128) · [6](https://github.com/michels-lab/FoamLens/actions/runs/48330584625) · [7](https://github.com/michels-lab/FoamLens/actions/runs/48330566955) · [8](https://github.com/michels-lab/FoamLens/actions/runs/48325927654) · [9](https://github.com/michels-lab/FoamLens/actions/runs/48311990904) · [10](https://github.com/michels-lab/FoamLens/actions/runs/48311280626).

Next: Finish exact #425 and #417 Windows source/installed/portable CI and visual recovery/figure interaction tests; verify preview overlapping file reads and plot in-place edits; resolve original strict CAD Foundation 13/14 and advanced same-source retained layers without relaxing gates, reconcile #405/#386 shared code only under claim; owner physical acceptance pending. No merge or release until applicable acceptance passes.

## 2026-12-09 — GRANADA: protected replay, incremental workspace and physical-time video

**53% → 53% (8/15; 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded; 53.3% exact; V2 N/D). #425 a4ed6e5 implements all-or-pending restore of exact cases and series, strict observed field/component/time, GUID-owned WebView2 disposal and bounded deletion verification; 5e3e3a7 protects original saved metadata until replay settles, blocks autosave on failed recovery, exposes explicit retry and override; c5265d7 binds regression to actual fixture names. #417 1c9f82e resolves live physical-time indices during preload/initial/capture, rejects changed/missing rendered source and labels tolerance-match provenance (including difference). Exact workspace recovery test file 183 V8-adapter assertions PASS; 26 focused video assertions PASS; JS syntax PASS. #425 prior a570639 PR native Windows SUCCESS with profile cleanup/corruption PASS, push Windows FAIL on actual synthetic profile removal despite executable/3D PASS; new SHA has no native acceptance yet. #417 prior af0ac4e exact PR and push Windows PASS; new SHA Field PASS 48311280808, CAD FAIL 48311280845, Windows running at checkpoint. #425 final Field PASS 48311990928; at last poll PR workflows 6 success, 13 pending; #417 10 success, 1 failure, 1 cancelled, 1 running. Governance #426 merged independently by master agent; exclusive claim respected until released, then acquired bounded P0 claim via CAS b329fa6. 5→4 PRs from live opening inventory, one draft, zero stacked; no new PR, no functional merge, no issue closed, no release, no case edits, no external agents launched. Local Git clone DNS blocked; connector writes, direct V8 adapters and GitHub Actions only. Strict CAD not altered.

- [#425 exact code](https://github.com/michels-lab/FoamLens/commit/c5265d794987f8caddf264c73dd0f857d1dd344f) · [Field](https://github.com/michels-lab/FoamLens/actions/runs/48311990928) · [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48311990904).
- [#417 exact code](https://github.com/michels-lab/FoamLens/commit/1c9f82ee540c4cc5366ac73214d911de8f1ce4cf) · [Field](https://github.com/michels-lab/FoamLens/actions/runs/48311280808) · [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48311280626) · [strict CAD failure](https://github.com/michels-lab/FoamLens/actions/runs/48311280845).
- Next: Finish #425 exact Windows push/PR and actual portable-to-installed recovery cleanup/corruption, #417 exact Windows video/HD PNG and any required cancelled security CI; verify physical data/UI with owner and strict Foundation 13/14 CAD #386/#405 without weakening acceptance. No candidate merge or release until applicable checks pass; Store remains paused.

## 2026-12-09 — GRANADA: P0 Windows recovery and scientific video convergence

**53% → 53% (8/15; 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded; 53.3% exact; V2 N/D). #425 prior Windows failures: installed Field workspace not true single-view 3D, inspector/profile leaked; shared browser profile is a plausible cause, not confirmed until native run. a570639 isolates ordinary smoke WebView2 and metadata roots, leaves normal profile and explicit recovery fixture intact; missing time stays null, ambiguous case rejected, exact physical time only. 22 direct V8 assertions including 2 old-behavior reproductions; source syntax PASS. #417 af0ac4e checks policy, finite delta, interpolation weight and exact tolerance-match provenance, validates comparison times during preload, restores actual rendered primary time instead of slider index; 12 direct V8 assertions including two old-behavior reproductions; source/test syntax PASS. At checkpoint #425 PR CI 10 success, 1 cancelled, 3 pending; separate push CAD failed and Windows running. #417 13 PR runs queued, push Windows queued. Prior #417 Windows MP4/HD PNG evidence does not certify new SHA. #386/#405 strict CAD still red and overlapping native files not modified. Four open PRs, one draft, 19 issues; no merge/close/new PR/release. Central claims inspected with no active FoamLens claim found; no lease acquired or agents launched. No owner CFD data touched. No full local Node/.NET or Windows execution for these commits; direct adapters and actual Actions only.

- [#425 exact code](https://github.com/michels-lab/FoamLens/commit/a57063992ed888ae5d0f52cc103bf285444566f5) · [Windows CI](https://github.com/michels-lab/FoamLens/actions/runs/48305565945).
- [#417 exact code](https://github.com/michels-lab/FoamLens/commit/af0ac4e30f27af5b979a5fb58b07979de6e88ba5) · [Windows CI](https://github.com/michels-lab/FoamLens/actions/runs/48306316270).
- Next: Finish #425 exact Windows installed/portable and explicit recovery cleanup/corruption fixture, rerun cancelled G25 if required; finish #417 exact Windows/Field checks and inspect tolerance-match label and source coverage. Strict Foundation 13/14 CAD #386/#405 unresolved; no weakened checks. Explicit partial workspace restore and owner data/physical acceptance remain unverified. Stable v1.8.27; Store paused.

## 2026-12-09 — GRANADA: P0 local workspace metadata cleanup recovery

**53% → 53% (8/15; 53.3% exact; V2 N/D).** New owner P0 #422 / master foamlens-cleanup-recovery: [#425](https://github.com/michels-lab/FoamLens/pull/425) exact ec41162937302a2415b564074cfe2ce9fc209d33, five functional/source-test commits. Native per-key SHA-256 current/previous generations outside WebView2/cache/versioned AppRoot, CAS lock/token and explicit tombstone; startup seed migration and verified fallback, preserve browser/native conflicts, explicit validated repair retains damaged files. Existing workspace payload (case references, series styles, findings and phase/momentum observations) saved independently, deferred exact case+series matching and manual override, validated local backup export/import, normal close flush and refresh seed. No case auto-open/copy/delete, no actual owner profile access. Final 67 direct V8 adapter assertions PASS; original 21 session regression scenarios / 154 direct assertions PASS on intermediate 5fba451 (session source unchanged at final); JS syntax PASS. Native C# self-test and actual isolated GUID-owned portable→installed WebView2 deletion and corruption fixture wired into Windows CI, not yet proven. Final exact CI 10/14 PASS, 0 FAIL, 0 cancelled, 4 pending at checkpoint. Intermediate Windows cancelled due supersession; no proof native recovery yet. #417 exact 0b88518 12/13 PASS, native Windows 48291551876 job 148263421970 log reports actual MP4 1280x720, 3 declared samples for 2 source samples both installed/portable, 21641/21677 bytes, source mapping unverified; strict Foundation 13/14 snappy still red. #405/#386 remain blocked; no relaxed CAD thresholds. #424 merged previous turn, both managed blocks no longer match live canonical master; scope separate. 3→4 PRs (one P0 created, zero merge/closure this invocation, one draft, zero stacked), 19 issues. No new release, no separate agents, local Git DNS unavailable; connector writes and GitHub Actions used.

- Next: Finish exact #425 native C# build, actual portable→installed WebView2 profile deletion/corruption fixture, all applicable CI; actual previous-release upgrade and owner profile acceptance remain unverified. #417 exact Windows PASS and MP4 sample table counts 3/3, not 1:1 source mapping; native strict CAD #386/#405/#417 and #425 trigger remain unresolved. Reconcile new canonical master contract drift separately. Stable v1.8.27 only; Store paused.

## 2026-12-09 — GRANADA: temporal audit convergence, shared P0 and encoded MP4 evidence

**53% → 53% (8/15; exact 53.3%; V2 N/D).** Convergence: #423 exact 7/7 SUCCESS incl. Windows Setup/Portable and real QuickCup, merged e187f9d8d320e2a13a5c211737f9b321f90afbde; #424 master P0 managed contracts 2026-12-09.1 exactly synchronized, unmanaged text preserved, exact 2/2 CI SUCCESS, merged 6d49c3c64805e491b9a78a20f34ac1b82beea54b. Existing #417 code c047a6b4691fd65848873c9dd2631d50b2ec644f: bounded MP4 normal/fragmented video-track sample-table evidence, reject malformed/undersized evidence and fewer samples than selected scientific times, hold each composite AFTER actual paint (not subtract OpenFOAM load), record elapsed/dwell evidence, strengthen native smoke. 25 direct checks including baseline/syntax; actual FFmpeg synthetic normal/fragmented videos independently decoded by ffprobe (3/4 frames) match the exact parser (3/4 samples). This is not per-source 1:1 decoded-frame proof; WebM count explicitly unknown. First Field CI 48290661743 failed on unchanged literal token requiring original property order; corrected source without weakening assertion at 0b885185553c92fc6ff42a11aab53f3397b47396, 23 direct regression checks rerun PASS, all literal animationSource.includes checks matched; exact new CI queued/in progress at checkpoint. Native CAD unchanged, no new release. Open PRs 4→3 (one governance PR created, two merged, one existing functional PR advanced), one draft, zero stacked, 19 open issues. No separate agents launched. Local Git clone DNS blocked, connector + actual GitHub CI used. No original case edits.

- Next: Complete exact #417 revised-head Field/Windows and all applicable CI; preserve source-frame mapping limitations and WebM unknown count. Resolve native strict CAD #386/#405/#417 without relaxed gates; combined #423 Windows pending at checkpoint. Owner B14/C14, experimental and physical DPI evidence remain pending. Stable v1.8.27, Store paused.
- [#423 integrated](https://github.com/michels-lab/FoamLens/pull/423), [#424 integrated](https://github.com/michels-lab/FoamLens/pull/424), [#417 in QA](https://github.com/michels-lab/FoamLens/pull/417)

## 2026-12-09 — GRANADA: actual checkMesh report integrity and import transaction

**53% → 53% (8/15; 53.3% exact; V2 N/D).** Issue #150: [#421](https://github.com/michels-lab/FoamLens/pull/421) code/test head `ef6c0f08796f6f71f8ec5f48d2377094ce18e8d2`, four source/test commits, 83 direct V8 assertions PASS (including actual Foundation 13 CI excerpts with 144/132/585 concave cells, 24 low-weight faces in advanced, failed-check summaries 1/1/2); complete actual Node suite [48285935019](https://github.com/michels-lab/FoamLens/actions/runs/48285935019) SUCCESS, ownership [48285935062](https://github.com/michels-lab/FoamLens/actions/runs/48285935062) SUCCESS, backlog [48285935020](https://github.com/michels-lab/FoamLens/actions/runs/48285935020) SUCCESS; Windows [48285935029](https://github.com/michels-lab/FoamLens/actions/runs/48285935029) and Granada [48285935054](https://github.com/michels-lab/FoamLens/actions/runs/48285935054) pending at checkpoint. Original parser classified a real failed summary as incomplete; fixed both summary orders, explicit quality metrics, count evidence, repeated/partial region sections and original line references, and stale local import/export state. No native mesh generation changes, no source data modifications, no release or owner acceptance. #417/#405/#386 strict native CAD failure remains; 3→4 PRs, 1 draft, no merges or closures in this invocation. Claim registered in master; no separate agents launched.

- Next: Finish exact #421 Windows/Granada CI, compare current main, then integrate only if applicable gates pass. #417/#405/#386 strict native CAD still red, no quality threshold relaxation. Original owner B14/C14, installed DPI, physical/experimental acceptance and actual encoded frame count remain pending. Store remains paused; stable v1.8.27. Central synchronization to be reconciled after this source checkpoint.

## 2026-12-09 — GRANADA: exact scientific video transaction, media acceptance and native CAD evidence

**53% → 53% (8/15; 53.3% exact; V2 N/D).** #417 three functional video transactions (33+32+38=103 direct V8 assertions PASS, source/test syntax PASS): exact sampled interval and physical restoration; independent/nearest/interpolated/derived comparison provenance and safe range validation; source-bound exact time selectors and production first-frame decode/dimension verification before download. Actual original null range defect reproduced; no claim complete encoded frame count. Exact head 82a496c0353181a1a131ec80bd00481441106f5b: 10/13 PR workflows PASS, 1 FAIL, 0 cancelled, 2 pending. Prior c2f8c0c native Setup/Portable HD PNG and MP4 decode/cancel PASS; not evidence of new head. #405 892d735 Windows PASS, Foundation strict CAD FAIL, G25 cancelled. #386 06472ec native Foundation 13/14: absolute and relative 100-degree two-surface synthetic recovery each Mesh OK, 4160 cells, each of two 96-face surfaces retained one layer / 100% coverage; absolute 0.00781 m, relative 0.0156 m, minimum determinant approximately 0.21459/0.87465 respectively. Original four strict cases remain failed (144/132/489 concave cells and 96 low-determinant cells). No relaxed thresholds or owner data changes. No new PR, merge or release; 3 existing PRs, 1 draft, 0 stacked; prior live inventory 18 issues, no active FoamLens claim observed.

- [Implementation 1: bd64854](https://github.com/michels-lab/FoamLens/commit/bd648548aa7cf652cf7260820940a0764b614f6e)
- [Implementation 2: d0682f1](https://github.com/michels-lab/FoamLens/commit/d0682f1c5ef713f563fc559fb8c33d30129635e5)
- [Implementation 3: 82a496c](https://github.com/michels-lab/FoamLens/commit/82a496c0353181a1a131ec80bd00481441106f5b)
- [Exact Windows](https://github.com/michels-lab/FoamLens/actions/runs/48283097060), [CAD](https://github.com/michels-lab/FoamLens/actions/runs/48283096985), [previous native Windows](https://github.com/michels-lab/FoamLens/actions/runs/48200154723).
- [Foundation 13 actual log](https://github.com/michels-lab/FoamLens/actions/runs/48202391156/job/147957738427) and [Foundation 14 actual log](https://github.com/michels-lab/FoamLens/actions/runs/48202391156/job/147957738871): synthetic evidence only.
- Next: Finish exact #417 Windows and remaining checks; retain original strict CAD gates and resolve #386/#405 with canonical claim coordination and nonoverlapping scopes; owner B14/C14, physical DPI and encoded frame count unverified. Stable v1.8.27 only; Store paused. MASTER_SYNC_BLOCKED: local checkout unavailable (GitHub DNS failure); connector cannot execute canonical master progress validator, so central reports not written. Reentry: checkout Michel-Software-Standards, synchronize exact child candidate evidence and run python3 tools/validate_project_progress.py before central commit.

## 2026-12-08 — GRANADA: actual Windows MP4, WSL staging provenance and physical CAD layers

**53% → 53% (8/15; 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact). #417 c2f8c0c native Windows run 48200154723 job 147951722028 SUCCESS: actual installed/portable 4K/8K/custom PNG pHYs 11811/23622 with decoded dimensions/content/restoration, MP4 ftyp 1280x720 actual bytes 21678/21584, decoded color evidence, two physical source samples, cancellation and restoration valid; encoded frame count not measured. Exact candidate 12/13 PASS; 0 FAIL; 0 cancelled; 1 pending. #420 integrated 1d3d636 postmerge Windows 48200729368 + real QuickCup PASS; combined 6/7 PASS; 0 FAIL; 1 cancelled; 0 pending. #405 892d735 reconciles main ead5816, independently hashes staged STL in frontend and native receipt, checks detected Foundation and triangle counts, freezes source unit, rejects late replies after cancellation, strict WSL path parsing and linked staging traversal rejection. Old late-reply success reproduced; 13 direct V8 checks with mock digest/syntax PASS, real Node/C# CI 7/13 PASS; 0 FAIL; 1 cancelled; 5 pending. #386 06472ec adds explicit SI or relative layer sizing and optional angle, receipt and A/B roundtrip; 375 full JS suite assertions via V8 adapter PASS; three new real native diagnostic experiments pending, exact CI 2/12 PASS; 0 FAIL; 0 cancelled; 10 pending. Previous #386 native Foundation 13 recovery controls passed at 1216/2616/1685/5476 cells, original strict local single/multi/advanced 144/132/489 concave and conformal bands 96 low determinant failures remain; previous layer attempts all zero extrusion, no guarantee of new recovery. Open PR 3→3, one draft, zero stacked, 18 issues at live inventory, zero new PR, zero merge/close in this invocation. No release, original case changes, owner acceptance or claim fabricated.

- [#417 native Windows](https://github.com/michels-lab/FoamLens/actions/runs/48200154723) [actual job logs](https://github.com/michels-lab/FoamLens/actions/runs/48200154723/job/147951722028): decoded real MP4 with two distinct source samples, dimensions/content/header checked, active recording cancellation and restoration in Setup and Portable. [CAD](https://github.com/michels-lab/FoamLens/actions/runs/48200154748) still independent, no complete acceptance.
- [#420 combined Windows](https://github.com/michels-lab/FoamLens/actions/runs/48200729368) PASS; [File Steward](https://github.com/michels-lab/FoamLens/actions/runs/48200729161) cancelled, do not report all seven successful.
- [#405](https://github.com/michels-lab/FoamLens/pull/405) [892d735](https://github.com/michels-lab/FoamLens/commit/892d735467fca64d98b1c43a4171d54db486f01d) reconciled source, 13 direct checks; [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48201803297), [CAD](https://github.com/michels-lab/FoamLens/actions/runs/48201803209) new QA.
- [#386](https://github.com/michels-lab/FoamLens/pull/386) [06472ec](https://github.com/michels-lab/FoamLens/commit/06472ecd6c06603ffc2250f72c630167869361ef) explicit meters/relative layer units and angle, 375 direct JS checks, [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48202390973), [Foundation](https://github.com/michels-lab/FoamLens/actions/runs/48202391156) pending; [previous native logs](https://github.com/michels-lab/FoamLens/actions/runs/48190801608/job/147917780964) retain all original strict failures and zero layer outcomes. No new scientific acceptance or release.
- Next: Complete all exact-head workflows for #417/#405/#386. Original CAD strict Foundation 13/14 failures remain unresolved, no threshold/fixture relaxation. #405 source and native validation pending; reconcile common WSL paths with #386 when appropriate. #386 new absolute/relative angle experiments must measure final retained layers and native quality separately. #417 encoded video frame count not measured; actual owner B14/C14 and physical DPI acceptance pending. Combined #420 scientific/Windows PASS; File Steward cancelled on that SHA, no claim all checks green. Store paused, stable v1.8.27 only; no release until applicable gates.

## 2026-12-08 — bulk CSV integration: exact 9/9 CI and convergence

**53% → 53% (8/15, 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact). #420 exact 33a7aeb all 9 workflows SUCCESS including G38 on both OS, QuickCup and real Windows installed/portable; no overlapping main delta, no active FoamLens claim, merged 1d3d636. Main combined #420 CI newly triggered/pending (not counted green). #419 combined exact main Windows/QuickCup PASS. #417 previous native installed/portable 4K/8K/custom PNG pHYs PASS, strict CAD red; c2f8c0c new media header, bounded stop, native decode/cancel gate in QA. Open PR 4→3, one integration, zero new PR, one draft, 0 stacked, 18 issues at prior live inventory. No release, no case mutations.

- [#420](https://github.com/michels-lab/FoamLens/pull/420) merged [1d3d636](https://github.com/michels-lab/FoamLens/commit/1d3d636e80fd4ab63007373e338a45832a085958) after [Windows/QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48198312528) and [G38](https://github.com/michels-lab/FoamLens/actions/runs/48198312657) PASS; all 9 workflows green. Combined CI: [File Steward - tracked-tree audit](https://github.com/michels-lab/FoamLens/actions/runs/48200729161) pending/pending; [Granada 156 — Phase Momentum evidence explorer](https://github.com/michels-lab/FoamLens/actions/runs/48200729277) queued/pending; [Build FoamLens Desktop for Windows](https://github.com/michels-lab/FoamLens/actions/runs/48200729368) queued/pending; [FoamLens scientific fast-import regression](https://github.com/michels-lab/FoamLens/actions/runs/48200729228) queued/pending; [FoamLens Granada - repository ownership regression](https://github.com/michels-lab/FoamLens/actions/runs/48200729241) queued/pending; [Granada 149 — Field viewport DPI and resizing](https://github.com/michels-lab/FoamLens/actions/runs/48200729231) queued/pending; [Data loaded-case comparison contract](https://github.com/michels-lab/FoamLens/actions/runs/48200729135) queued/pending.
- Next: Validate #420 combined main exact source after merge; #417 c2f8c0c new native video gate and applicable CI, strict CAD red on previous head; preserve #386/#405 recovery and WSL candidates; no CAD threshold relaxation. Store paused; stale generated master audit refresh unavailable via connector. #252 technical prior upgrade evidence, owner acceptance pending. No owner physical DPI or original B14/C14 acceptance; stable release only after all applicable gates.

## 2026-12-08 — GRANADA: real HD print evidence, video runtime gate and source integration QA

**53% → 53% (8/15; 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact). Combined main #419 run 48198395283 and both other postmerge workflows PASS. #417 prior exact 1b4e895 Windows installed/portable real 4K/8K/custom PNG pHYs 11811/23622 and pixel/size/restoration proof PASS; strict Foundation 13/14 snappy FAIL (144/132/585 concave cells in Foundation 13 original scenarios; no thresholds changed). New existing #417 commits 14afedb/c2f8c0c implement bounded MediaRecorder finalization, byte-header verification and native no-download two-time decoding plus recording cancellation gate; 7 direct helper checks and syntax PASS, corrected source extraction anchors and async result handling, exact native CI pending. #420 actual G38 both OS and 7 other workflows PASS, Windows build/install pending; QuickCup job PASS. #252 official old-to-v1.8.25 upgrade and unbundled residue rejection already proven, latest v1.8.27 tagged source contains embedded-only loader; owner acceptance pending. Master Store rule on actual Program.cs PASS with two negative mutations rejected, static check only, generated live report stale. Open PRs 4→4 (1 draft, 0 stacked), no new PR/merge this checkpoint, 18 issues unchanged. No release, no owner case edits.

- [Native HD Windows](https://github.com/michels-lab/FoamLens/actions/runs/48197624457) [actual logs](https://github.com/michels-lab/FoamLens/actions/runs/48197624457/job/147943412888) confirm six decoded outputs, 4K 3840×2160 at 300 dpi; 8K 7680×4320 at 600 dpi; custom 2160×3000 at 300 dpi, installed and portable. The evidence is for 1b4e895, not new c2f8c0c. [CAD](https://github.com/michels-lab/FoamLens/actions/runs/48197624742) remains red.
- [Video candidate](https://github.com/michels-lab/FoamLens/commit/c2f8c0c2748f1c039b225b3ede2249db80d68536): [Windows decode/cancel](https://github.com/michels-lab/FoamLens/actions/runs/48200154723), [CAD](https://github.com/michels-lab/FoamLens/actions/runs/48200154748) pending. Native codec evidence not yet certified; byte signature is not full media validation. Native capture samples distinct from encoded frame count.
- [#419 combined Windows](https://github.com/michels-lab/FoamLens/actions/runs/48198395283) PASS; [#420 G38](https://github.com/michels-lab/FoamLens/actions/runs/48198312657) PASS, [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48198312528) running. No merge without completed applicable gate.
- [#252 official upgrade](https://github.com/michels-lab/FoamLens/actions/runs/48159353504) historical technical evidence; latest release source still uses embedded loader. Master Store rule fixed by [previous merge](https://github.com/michels-lab/Michel-Software-Standards/commit/7808b2aae6baed9b3f3c0895d5bb8cf35c353bdc), actual direct regex pass and negative guard mutations rejected, no report refresh or provider action.
- Next: Complete #420 Windows exact run 48198312528 and merge only after all checks and conflict-free current base. #417 new exact c2f8c0c native video gate 48200154723 and all applicable CI pending; prior native PNG pHYs evidence remains exact-head scoped. CAD strict Foundation 13/14 original failures still unresolved; no relaxation. #405/#386 preserve distinct extraction/recovery. Store audit source rule passes direct read-only check but live generated report refresh unavailable via connector; Store paused. #252 hosted official upgrade/residue evidence retained, owner acceptance pending. No owner hardware or B14/C14 acceptance, no release.

## 2026-12-08 — GRANADA: scientific export convergence, HD/video transaction and visible CSV

**53% → 53% (8/15, 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact). #419 exact 5/5 workflows PASS, including original QuickCup and Windows Setup/Portable; merged 76114b0 after disjoint base delta; #418 combined Windows 48196610892 PASS. #417 reconciled current main and preserved #418 density tests, commit 1b4e895: exact video time rejection, region-choice cancellation, raster failure cleanup and shared PNG encoder + actual native 300/600 dpi acceptance; 14 direct V8 checks and syntax PASS, Windows and CAD pending (historical strict CAD red). #420 commit 33a7aeb: visible CSV Web/Desktop preserves missing/unpaired samples, source and unit metadata, safe spreadsheet cells and chunked intermediate text. Old null T -> -273.15 C reproduced; both-platform direct regression including synthetic 3008 curves/6016 rows PASS, CI pending. Open PRs 4→4, one merge, one new scoped candidate, one draft, zero stacked, 18 issues. No active FoamLens claim observed, no claim fabricated. No release or original case changes.

- [#419](https://github.com/michels-lab/FoamLens/pull/419) merged [76114b0](https://github.com/michels-lab/FoamLens/commit/76114b0d68dc3fbda42b6e1b791665af916dd878) after [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48196310925), [G38](https://github.com/michels-lab/FoamLens/actions/runs/48196310846) and remaining exact-head workflows PASS. [#418 combined Windows](https://github.com/michels-lab/FoamLens/actions/runs/48196610892) PASS. [Combined #419 Windows](https://github.com/michels-lab/FoamLens/actions/runs/48198395283) queued.
- [#417](https://github.com/michels-lab/FoamLens/pull/417) [1b4e895](https://github.com/michels-lab/FoamLens/commit/1b4e8956459423d1ddd053c5fcd5449198d3b0be): current main reconciled; prior density fixtures retained; actual new source checks PASS via direct V8 adapter, native [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48197624457) and [CAD](https://github.com/michels-lab/FoamLens/actions/runs/48197624742) pending. No strict CAD gate relaxation.
- [#420](https://github.com/michels-lab/FoamLens/pull/420) [33a7aeb](https://github.com/michels-lab/FoamLens/commit/33a7aeb9d120093495a9413c5ca61e3a6c495e4b): both active platform HTML cores and source regressions; [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48198312528) queued. No measured production memory improvement, disk streaming, or native runtime result claimed.
- Next: Complete postmerge combined Windows 48198395283; #417 exact native HD density and other CI including CAD; #420 exact G38/Windows and remaining workflows; compare to current main before merge. Strict original Foundation 13/14 snappy failures remain unresolved; do not relax quality or publish unfinished CAD. No native codec proof, no physical owner DPI or original B14/C14 acceptance. Store paused. Stable only after all applicable release gates.

## 2026-12-08 — verified PNG density integration and scientific export CI

**53% → 53% (8/15, 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact). #418 exact 4/4 workflows PASS including original QuickCup and Windows Setup/Portable; merged 71ad776; combined main Windows queued. #419 selected transient export and foamLog axis/source fidelity: 22 direct V8 checks (six new), G38, ownership and backlog CI PASS; Windows running, Granada queued. #417 12/13 CI PASS, strict CAD red; #386/#405 remain open. 4→4 open PRs, 1 new scoped export candidate, 1 merged, 0 closed without merge, 1 draft, 0 stacked; no active FoamLens claim observed. No release or original data mutation.

- [#418](https://github.com/michels-lab/FoamLens/pull/418) merged [71ad776](https://github.com/michels-lab/FoamLens/commit/71ad776eb6b026bbb75f3676fd695d34a363a7b1) after [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48195035512) and all four exact-head workflows passed; base delta only documentation/reporting and no active claim. [Combined Windows](https://github.com/michels-lab/FoamLens/actions/runs/48196610892) queued. No native print-density pixel/metadata proof beyond current suite claimed.
- [#419](https://github.com/michels-lab/FoamLens/pull/419) [G38](https://github.com/michels-lab/FoamLens/actions/runs/48196310846), [ownership](https://github.com/michels-lab/FoamLens/actions/runs/48196310987), [backlog](https://github.com/michels-lab/FoamLens/actions/runs/48196310973) PASS; [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48196310925) running, [Granada](https://github.com/michels-lab/FoamLens/actions/runs/48196311091) queued. Candidate not yet integrated.
- Next: Complete postmerge combined Windows 48196610892; #419 exact Windows/Granada, reconcile against current main and merge only after applicable gates. #417 actual native HD PNG evidence retained; strict native Foundation 13/14 CAD failure remains unresolved, reconcile #417 with integrated #418 test hunks and #386/#405 CAD ownership. No new release, no original case or owner physical acceptance. Store paused.

## 2026-12-08 — GRANADA: selected-series scientific export and exact-head convergence

**53% → 53% (8/15, 53.3% exact; V2 N/D).** 8/15 unchanged (53% rounded, 53.3% exact). #419 actual previous source mislabels subiteration 3 as physical time 3 s when selected physical time is 20 s; current-view selection, explicit log evolution time/subiteration schema, source ordinal and typed-array coverage/probe provenance fixed; 22 direct V8 checks PASS (six new), syntax PASS, exact CI pending. #418 3/4 CI PASS, Windows running, QuickCup job PASS. #417 12/13 CI PASS, strict CAD red; #386/#405 remain open. 4→5 open PRs, 1 new scoped export candidate, 0 merged/closed, 1 draft, 0 stacked; no active FoamLens claim observed, no overlapping source/test files; no claim fabricated. No release or original data mutation.

- [PR #419](https://github.com/michels-lab/FoamLens/pull/419) [ad2899b](https://github.com/michels-lab/FoamLens/commit/ad2899b592d3af2d7c0bfa3e5770c7420963cd0d), [G38](https://github.com/michels-lab/FoamLens/actions/runs/48196310846), [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48196310925), [ownership](https://github.com/michels-lab/FoamLens/actions/runs/48196310987), [backlog](https://github.com/michels-lab/FoamLens/actions/runs/48196310973), [Granada](https://github.com/michels-lab/FoamLens/actions/runs/48196311091). Source direct V8 adapter only, actual CI pending; no claim of installed behavior or whole-app typed-array support.
- [#418 Windows](https://github.com/michels-lab/FoamLens/actions/runs/48195035512) still running; prior 3 green workflows and QuickCup PASS. No equivalent strict CAD rerun or quality relaxation.
- Next: Complete exact #418 Windows and #419 G38/Windows/other CI, reconcile against main and merge only after applicable gates. #417 actual native HD PNG evidence retained; strict native Foundation 13/14 CAD failure remains unresolved, coordinate #417/#418 test hunks and #386/#405 CAD ownership. No new release, no original case or owner physical acceptance. Store paused.

## 2026-12-08 — combined HD/public-only Windows gate verified

[48192671928](https://github.com/michels-lab/FoamLens/actions/runs/48192671928) SUCCESS on e061095707735fb1136cc6c18b0931cdd362912e. Actual QuickCup and ordinary Windows Setup/Portable pass. No new release; #417 strict CAD gate still red and #418 CI pending. 8/15 unchanged.

## 2026-12-08 — GRANADA: actual 4K/8K/custom native PNGs, print-density metadata and raster lifetime

**53% → 53% (8/15, 53.3% exact; V2 N/D).** Stable [v1.8.27](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27) unchanged. No new public binaries. Open PRs 3 → 4 (one new independent export candidate).

- [#417](https://github.com/michels-lab/FoamLens/pull/417) exact [Windows 48193349767](https://github.com/michels-lab/FoamLens/actions/runs/48193349767) SUCCESS. Actual packaged WebView2 Setup/Portable receipts [147928020317](https://github.com/michels-lab/FoamLens/actions/runs/48193349767/job/147928020317), both at 00:15:12 and 00:17:11 UTC on Dec 9 (Dec 8 local): 4K 3840×2160, 3,897,765 bytes, left/right nonwhite 11494/11536; 8K 7680×4320, 9,251,391 bytes, 11298/11411; custom portrait 2160×3000, 1,769,523 bytes, 5057/4666. Each valid=true, panelEvidence=true, restored=true, 57,600 opaque samples. Real QuickCup regression also PASS. Six decoded figures; no physical monitor, human visual or actual thesis data acceptance claimed. Native video codec/cancel proof still not claimed.
- #417 exact workflow checkpoint 12/13 PASS, 1 failed, 0 pending. [CAD 48193349872](https://github.com/michels-lab/FoamLens/actions/runs/48193349872) failure on both Foundation 13/14 original strict snappy, same inherited baseline (core both PASS). No loosening, no merging red gate. #386/#405 remain separate overlapping CAD candidates; no equivalent native retest triggered from this Granada for CAD.
- Combined [Windows 48192577233](https://github.com/michels-lab/FoamLens/actions/runs/48192577233) after #416 PASS; latest #415/#416 [48192671928](https://github.com/michels-lab/FoamLens/actions/runs/48192671928) in_progress/pending.
- [#418](https://github.com/michels-lab/FoamLens/pull/418) [0732e7d](https://github.com/michels-lab/FoamLens/commit/0732e7d985c9c90c37377b142209390882293ae7): optional browser-default/300/600 dpi in individual and multipanel PNG with expected print dimensions in cm. Valid pHYs CRC32 chunk insertion/replacement, preserve all original IHDR/IDAT bytes, reject duplicate/invalid density, bind selected density in archive and verify actual chunk before SHA-256. Explicitly release temporary panel/composite/photo raster after use without modifying live WebGL viewport. Correct malformed small PNG fixture (independently encoded 2×2 RGB PNG). 17 direct V8 checks with byte-slice Blob adapter and source/test syntax PASS; actual repository CI 2/4 PASS, 0 failed, 2 pending. No measured performance claim. Print density is not simulation physical scale, and external print software may override it. #417 test append and #418 test edits in same file require hunk review before merge, not parallel conflicting source modifications.
- Master #129 merged but live audit still stale at 23:48:05Z. No Store submission or original scientific case modifications. Next: Complete exact #418 CI and combined #415/#416 Windows; preserve #417 actual HD evidence but resolve inherited strict CAD gate before merge, coordinate overlapping test hunks. Pursue a genuinely different meshing strategy rather than repeating equivalent native runs. Refresh master audit when actual workflow dispatch available. Official stable only after applicable gates; human visual review post-release, original B14/C14 and physical acceptance separate. Store paused.

## 2026-12-08 — GRANADA extensa: HD and public-only Windows integrated, scientific video transaction, native HD acceptance gate

**53% → 53% (8/15, 53.3% exact; V2 N/D).** Stable [v1.8.27](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27) unchanged. Open PRs 4 → 3; two merged and one new scoped export candidate. No new public binary or private data mutation.

- Prior integrated [971a43d](https://github.com/michels-lab/FoamLens/commit/971a43d975ac9f27a6ce282ddce138a17328fd33) [Windows 48190539462](https://github.com/michels-lab/FoamLens/actions/runs/48190539462) SUCCESS including original QuickCup and native Setup/Portable. [#386](https://github.com/michels-lab/FoamLens/pull/386) exact [Windows 48190801504](https://github.com/michels-lab/FoamLens/actions/runs/48190801504) SUCCESS, 12/13 workflows green; strict actual snappy quality remains red, #405 overlapping. No repeat equivalent mesh retests.
- [#416](https://github.com/michels-lab/FoamLens/pull/416) [Windows 48191427145](https://github.com/michels-lab/FoamLens/actions/runs/48191427145) and all 5 PR workflows PASS, merged [53231aa](https://github.com/michels-lab/FoamLens/commit/53231aac14ac3caccd267f80a327afb206185463); active public pipeline no separate Developer compilation and old standalone build workflow removed; historic files retained, ordinary public QA unchanged.
- [#415](https://github.com/michels-lab/FoamLens/pull/415) [Windows 48191292972](https://github.com/michels-lab/FoamLens/actions/runs/48191292972) and all 4 workflows PASS, merged [e061095](https://github.com/michels-lab/FoamLens/commit/e061095707735fb1136cc6c18b0931cdd362912e) after no-overlap comparison. 4K/8K/custom and exact encoded PNG validation now in main; existing native smoke not proof of actual 8K allocation. [Combined Windows](https://github.com/michels-lab/FoamLens/actions/runs/48192671928) pending.
- [#417](https://github.com/michels-lab/FoamLens/pull/417) [a3c3efe](https://github.com/michels-lab/FoamLens/commit/a3c3efe9be168f68a60461f14478181d27e25c6e) locks initial source identity/order across video scan/capture/download, including both delta sources; cooperative cancellation, no partial file, restore original index only if source unchanged. 20 direct V8 assertions and source/test syntax PASS. Does not lock camera or certify actual codec frame count.
- Same PR [eede92d](https://github.com/michels-lab/FoamLens/commit/eede92de0704b6ab27b801eb62502ab0fa6f31aa) adds mandatory real Windows WebView2 figure encode/decode for 3840x2160, 7680x4320 and 2160x3000, actual UI controls, two source receipts/time/aspect/annotation flags, sampled opaque/nonwhite pixels, restored canvases and bounded temporary memory. Program.cs hunks confined to secondary visual smoke; #386/#405 patches inspected at 4293+ WSL handlers, no conflicting hunks. Embedded JS/test syntax PASS; full actual native [48193349767](https://github.com/michels-lab/FoamLens/actions/runs/48193349767) queued at checkpoint. Earlier #417 Windows 48192907080 cancelled by head change; not PASS. Secondary stage 60s→120s; outer 300s unchanged. No new private figure artifact uploaded.
- Master #129 merged and verified previously; live audit report remains old literal FAIL at 23:48:05Z, not falsely marked fixed. No workflow dispatch action exposed; Store remains paused. Human review is post-publication under current master, automated current SHA gates mandatory. Next: Complete combined main 48192671928 and #417 exact Windows 48193349767 plus other applicable gates, inspect native 4K/8K/custom PNG receipts and video source/cancellation regressions; if green converge and prepare official stable release per automated gates, human review post-release. Strict native CAD #386/#405 red; no quality relaxation or repeated identical retests. Master #129 merged but live audit report still stale; no available workflow dispatch connector. B14/C14 physical and owner scientific acceptance separate; Store paused.

## 2026-12-08 — GRANADA extensa: integrated video, native CAD convergence, custom HD and retired Developer CI

**53% → 53% (8/15, 53.3% exact; V2 N/D).** Stable [v1.8.27](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27) unchanged. No new public binaries. Open PRs 3 → 4 (one functional integration, two new scoped candidates).

- [#414](https://github.com/michels-lab/FoamLens/pull/414) 5/5 exact workflows PASS, [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48188914317) SUCCESS, merged [971a43d](https://github.com/michels-lab/FoamLens/commit/971a43d975ac9f27a6ce282ddce138a17328fd33) after no-overlap comparison. Previous integrated 75100b7 [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48188448480) SUCCESS including native QuickCup and Setup/Portable; latest combination [48190539462](https://github.com/michels-lab/FoamLens/actions/runs/48190539462) pending at checkpoint. No actual codec pixel proof claimed from generic CI.
- [#386](https://github.com/michels-lab/FoamLens/pull/386) reconciled 30 exact candidate blob SHAs on main bd7201f, [e5d4075](https://github.com/michels-lab/FoamLens/commit/e5d407532b5cf87685e4b7332203a226ee9942fb). [Native run](https://github.com/michels-lab/FoamLens/actions/runs/48190801608): CAD fast and cartesian host PASS, actual Foundation 13/14 core PASS. Both versions return explicit strict failure receipts with 144/132/489 concave cells and 96 underdetermined cells. Four generated recovery planner cases PASS on both: 1216/2616/1685/5476 retained cells, zero concavity, determinant 0.702331961591/1/0.98876953125/1, zero nonorthogonality. These are synthetic geometry tests, not original research cases. Strict gate remains red and no solver-ready claim. Windows revalidation pending; #405 overlap retained. Diagnostic task itself verified, broader CAD issue remains open.
- [#415](https://github.com/michels-lab/FoamLens/pull/415) [ce916a8](https://github.com/michels-lab/FoamLens/commit/ce916a8ec79822a5cc3df93705e68f12f5a35b27): 4K/8K and custom composite pixels, exact custom/4K/8K per-panel resolution, actual visual DOM order, readable title and explicit raster safety, actual encoded IHDR dimensions and terminal PNG check in ordinary and archive paths. Temporary 256 MiB RGBA per-composite allocation budget, 32767-pixel side guard; not a scientific data limit. 16 direct V8 assertions and syntax PASS; actual Windows rendering/large allocation pending [48191292972](https://github.com/michels-lab/FoamLens/actions/runs/48191292972).
- [#416](https://github.com/michels-lab/FoamLens/pull/416) [a810be5](https://github.com/michels-lab/FoamLens/commit/a810be5f070921331407c9c4ad6bf1a616bd0726): actual Windows log still built cancelled Developer twin contrary to rule 21; retire primary separate build step and standalone build workflow, preserve historic code and user notes, replace test with public-only isolation regression and keep all ordinary QA. 14 direct checks and syntax PASS; actual [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48191427145) pending. Not yet integrated, no separate edition delivered.
- [Master #129](https://github.com/michels-lab/Michel-Software-Standards/pull/129) reconciled scoped FoamLens-only config/test hunks onto repaired registry; #51 Life and concurrent unrelated changes preserved. [Governance](https://github.com/michels-lab/Michel-Software-Standards/actions/runs/48190969639) SUCCESS, including coordination and cross-app contracts; merged [7808b2a](https://github.com/michels-lab/Michel-Software-Standards/commit/7808b2aae6baed9b3f3c0895d5bb8cf35c353bdc). Live audit refresh pending; Store paused. No other app code modified.
- Exact workflow checkpoint 0d4a282: 5/5 PASS, 0 pending, 0 non-success; e5d4075: 11/13 PASS, 1 pending, 1 non-success; ce916a8: 3/4 PASS, 1 pending, 0 non-success; a810be5: 4/5 PASS, 1 pending, 0 non-success; fc621df: 1/1 PASS, 0 pending, 0 non-success. Next: Complete latest integrated Windows 48190539462, #415 exact Windows 48191292972 and #416 48191427145; inspect actual 4K/8K and custom PNG plus release gates. Strict snappy #386/#405 still blocked, do not relax quality or repeat equivalent retests without a new strategy. Refresh master distribution audit after merged #129. Original B14/C14, physical DPI, scientific acceptance and v1.8.27 upgrade on owner's device remain separate. Store paused.

## 2026-12-08 — master P1 auditor CI blocker

Master #129 governance run 48189311410 FAILED before cross-app tests: four unrelated Granada Engine claim-history references have missing handoffs (ledger-concurrency, supervisor-decision, orca-integration, orca-version-contract). Do not alter other project records from FoamLens; direct regex checks are not Python CI. Scoped claim released with handoff, patch retained, Store pause unchanged. [Actual failed job](https://github.com/michels-lab/Michel-Software-Standards/actions/runs/48189311410/job/147912642397). 8/15 unchanged. No unrelated registry mutation.

## 2026-12-08 — GRANADA extensa: four functional integrations, scientific painted video scales

**53% → 53% (8/15, 53.3% exact; V2 N/D).** Stable [v1.8.27](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27) unchanged; no new public binaries. Six open PRs → three (four merged, one new). No owner acceptance or private data mutation.

- [#411](https://github.com/michels-lab/FoamLens/pull/411) merged [cf9bfdb](https://github.com/michels-lab/FoamLens/commit/cf9bfdba26d79e465df09002cd96e428d9f7ff51) after 3/3 exact PR workflows SUCCESS, including [Windows / QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48185739870). Current main comparison showed no candidate file intersections before each merge.
- [#408](https://github.com/michels-lab/FoamLens/pull/408) merged [0fc7ec3](https://github.com/michels-lab/FoamLens/commit/0fc7ec3eb937035253c1d18d92d5259ed3747082) after 5/5 exact PR workflows SUCCESS, including [Windows / QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48185775132). Current main comparison showed no candidate file intersections before each merge.
- [#412](https://github.com/michels-lab/FoamLens/pull/412) merged [73404c1](https://github.com/michels-lab/FoamLens/commit/73404c105e4747a0c036dc99f72387a01cb06fb2) after 5/5 exact PR workflows SUCCESS, including [Windows / QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48185979915). Current main comparison showed no candidate file intersections before each merge.
- [#413](https://github.com/michels-lab/FoamLens/pull/413) merged [75100b7](https://github.com/michels-lab/FoamLens/commit/75100b7fd5ed04370a3bfe622ffa624bec033a5f) after 5/5 exact PR workflows SUCCESS, including [Windows / QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48186253506). Current main comparison showed no candidate file intersections before each merge.
- #411 actual Windows job 147901364876: Portable and Setup installed smoke recorded true photoPngHeader, photoSizeValid, photoContentValid, photoOverlayCombinations, photoOverlayRestored and photoRestored. G5 generated 36/36 independent native capture slots with zero ambiguous identical pixels; human review remains separate. Scientific ZIP SHA/PNG dimensions tested; actual author B14/C14 and physical DPI not claimed.
- Combined source [75100b7](https://github.com/michels-lab/FoamLens/commit/75100b7fd5ed04370a3bfe622ffa624bec033a5f) [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48188448480) queued; Field physical-scale, ownership and File Steward SUCCESS. Intermediate main Windows 48188416275/48188431933 cancelled, not validation of combination. No release while integrated gate pending.
- [#414](https://github.com/michels-lab/FoamLens/pull/414) [0d4a282](https://github.com/michels-lab/FoamLens/commit/0d4a282919b18ad58de7f2ff1fceb3876259e788): correct actual scientific video per-view/region scales by reusing HD photo painted evidence; prior global palette could falsely label B/C/D/Δ. Actual palette/range/unit/time, uniform swatch, fail on unreadable scale layout rather than discard, per-source-frame metadata. 11 direct V8 assertions (original wrong palette reproduced), syntax and 4/5 workflows PASS; [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48188914317) in progress. Real codec output not measured.
- Scoped [master #129](https://github.com/michels-lab/Michel-Software-Standards/pull/129): stale Store updater literal corrected in master QA only; #51 Life-only hunks disjoint, other app configs unchanged. 10 direct regex checks including actual old failure, safe AND and unsafe OR/inverted/no-break mutations; Python CI pending. Store remains paused, Program.cs unchanged.
- #386 and #405 remain open and overlapping; native Foundation 13/14 core PASS but strict original snappy fails 144/132/489 concave cells and 96 underdetermined cells. No relaxed criteria. Next: Complete exact integrated Windows 48188448480 and #414 Windows 48188914317; review actual video recording and rendered multi-panel figures; stable release only after applicable gates. #386 strict snappy 144/132/489 concave + 96 underdetermined cells remains red, #405 overlapping WSL staging retained. Owner real B14/C14/DPI/scientific acceptance separate. Master #129 Python CI and audit refresh; Store submission paused.

## 2026-12-08 — GRANADA extensa: convergence, scientific export coverage and video integrity

**53% → 53% (8/15, 53.3% exact; V2 N/D).** Stable [v1.8.27](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27) unchanged. No new public binaries or owner acceptance.

- [#410](https://github.com/michels-lab/FoamLens/pull/410) merged [f9cda7c](https://github.com/michels-lab/FoamLens/commit/f9cda7c1dc6a3bf7b89cd826e26934c3623d9a7c); both exact governance [48183437925](https://github.com/michels-lab/FoamLens/actions/runs/48183437925) and [48183437834](https://github.com/michels-lab/FoamLens/actions/runs/48183437834) SUCCESS, canonical managed body independently matched in both files. Local instructions preserved.
- [#386](https://github.com/michels-lab/FoamLens/pull/386) [native run 48183425684](https://github.com/michels-lab/FoamLens/actions/runs/48183425684): complete actual Foundation 13/14 core jobs 147892115707/147892115824 SUCCESS after prior JsonDocument receipt repair. Strict original snappy FAIL on both versions: 144/132/489 concave cells and 96 underdetermined cells in conformal-band mesh. Explicit uniform/protected clearance/recovery alternatives pass; no relaxation or certification of failing meshes. #405 overlap and inherited red gate retained.
- [#411](https://github.com/michels-lab/FoamLens/pull/411) previous Windows [48183883967](https://github.com/michels-lab/FoamLens/actions/runs/48183883967) and [#408](https://github.com/michels-lab/FoamLens/pull/408) [48184249562](https://github.com/michels-lab/FoamLens/actions/runs/48184249562) both QuickCup PASS but build failed exact README version literal on stale merge base. Reconciled each using true merge with current repaired main, preserving all three candidate blobs per PR and confirming nonoverlap: [b568c44](https://github.com/michels-lab/FoamLens/commit/b568c44d0a71e3452d0bf91532178adaa9a4ecc9) and [1ed4c73](https://github.com/michels-lab/FoamLens/commit/1ed4c738d3d690562fe1d1d3d26f9c302536b683). New [Windows 48185739870](https://github.com/michels-lab/FoamLens/actions/runs/48185739870) / [48185775132](https://github.com/michels-lab/FoamLens/actions/runs/48185775132) in progress at checkpoint, exact non-Windows CI PASS.
- [#412](https://github.com/michels-lab/FoamLens/pull/412) [08a1461](https://github.com/michels-lab/FoamLens/commit/08a1461770ae4bf409294b85a41e5c8656f5d956): unknown profile time/log subiteration no longer coerced to zero, coverage counts for invalid and unpaired samples in JSON/CSV and visible UI; actual zero and original indices preserved. 39 direct V8 assertions + syntax PASS; [G38 CI](https://github.com/michels-lab/FoamLens/actions/runs/48185980127) SUCCESS; Windows pending.
- [#413](https://github.com/michels-lab/FoamLens/pull/413) [7506f0e](https://github.com/michels-lab/FoamLens/commit/7506f0e21147158a3143431b5e9a2a80ab713a0e): validate requested/actual encoder container and non-empty media; avoid same-size capture buffer reset; validate physical provenance before range scan; distinguish real-time source samples from unmeasured encoded frames. 10 direct V8 assertions + syntax PASS, [Field physical-scale CI](https://github.com/michels-lab/FoamLens/actions/runs/48186253539) SUCCESS; Windows and actual WebView2 codec output pending.
- Distribution auditor literal false positive still overlaps open master #51; no unrelated changes. Store pause retained. No private research case data modified. Next: Complete exact-head Windows/QuickCup and rendered export tests, merge eligible nonoverlapping #411/#408/#412/#413; #386 strict snappy remains blocked by 144/132/489 concave cells and 96 underdetermined conformal-band cells; #405 overlaps #386. Owner physical/DPI/B14/C14 and scientific acceptance remain pending. Store submission paused; separate master distribution auditor overlap #51.

## 2026-12-08 — follow-up: Windows version consistency P0

Actual #386 [Windows CI](https://github.com/michels-lab/FoamLens/actions/runs/48183425613) QuickCup PASS; build failed `version-consistency.test.cjs:32` on merge c7c919f. Both candidate project and public README correctly identified v1.8.27, but the current README lacked literal `for Windows` required by the unchanged regression. Restored that phrase on main, reproduced the exact assertion failure with old README and verified it with fixed README using direct V8 adapter (not full Windows suite). No version change, test weakening or new release. Existing native runs retained; reconcile and revalidate on current base. 8/15 unchanged.

## 2026-12-08 — GRANADA extensa: CAD native receipt, scientific viewport aspect, Case Health convergence

**53% → 53% (8/15, 53.3% exact; V2 N/D).** Stable [v1.8.27](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27) unchanged; independent [published audit 48180865750](https://github.com/michels-lab/FoamLens/actions/runs/48180865750) SUCCESS. No new public binaries.

- [#386](https://github.com/michels-lab/FoamLens/pull/386) exact prior 52d798d: actual Foundation 13/14 core jobs 147880479209 and 147880479227 report PASS for cuboid single/multi (512/1200 cells, zero concavity and nonorthogonality, determinant 1, expected volume and paired patch counts). Complete core job FAILED serializing borrowed JsonElement after fixture disposal. [102e704](https://github.com/michels-lab/FoamLens/commit/102e704798075a73590e27783d68c09123cd7652) snapshots typed volume/face dictionaries, preserves all physical checks and adds post-disposal serialization regression; [new CI](https://github.com/michels-lab/FoamLens/actions/runs/48183425684) pending. Strict original snappy failures unchanged, no thresholds relaxed. #405 strict baseline remains red.
- [#411](https://github.com/michels-lab/FoamLens/pull/411) [374525a](https://github.com/michels-lab/FoamLens/commit/374525a7ca3428f065b850dd1d4824e474a35f1a): fit live 3D viewport aspect into scientific composed or individual panel, preserve exact GPU raster and independent time/scale/axes, save original aspect in provenance. 21 direct V8 adapter assertions + syntax PASS; actual Node/Windows, QuickCup and rendered validation [pending](https://github.com/michels-lab/FoamLens/actions/runs/48183883967).
- [#408](https://github.com/michels-lab/FoamLens/pull/408) prior 87c777d: six exact workflows SUCCESS, including [Windows/QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48180934070), scientific Case Health and postrun. Reconciled on current main 5ed4104 in [e7a01cd](https://github.com/michels-lab/FoamLens/commit/e7a01cd87358d53d611b01a653e65422068e14f5) preserving all three candidate blob SHAs, no intersecting files with base delta; new exact-head CI needed, not merged.
- [#410](https://github.com/michels-lab/FoamLens/pull/410) [b3d6afb](https://github.com/michels-lab/FoamLens/commit/b3d6afbf8afaf88ca5b658cba7c770eaae8fa796): exact canonical managed block in AGENTS and Copilot instructions, one marker each and local prefixes/suffixes unchanged. CI pending. [#409](https://github.com/michels-lab/FoamLens/pull/409) merged [5ed4104](https://github.com/michels-lab/FoamLens/commit/5ed4104ff298740cd0f48b2a9c63a9298e747505) after both documentary gates PASS, eight Sources v2.1 and manifest preserved; Developer cancellation rule 21 overrides stale v2.0. No product milestone claimed.
- Master distribution audit false positive: current Program.cs startup guard is `if (!StoreDistributionChannel && !DeveloperEdition)` and manual check blocks Store. Do not alter active CAD-owned Program.cs to satisfy stale literal. Master config/test overlap with unrelated #51; no cross-app mutation. Store submission paused.
- PR inventory 4 → 5, one documentary merge and two new independent branches, one existing CAD correction, one Case Health base reconciliation. 18 open issues at opening; no closure or private case mutation. #386 4/12 exact workflows successful (7 pending, 1 completed non-success); #408 0/5 exact workflows successful (5 pending, 0 completed non-success); #410 1/2 exact workflows successful (1 pending, 0 completed non-success); #411 0/4 exact workflows successful (4 pending, 0 completed non-success) at checkpoint. Seven acceptance milestones remain. Next: Complete new exact-head #386 native summary and strict snappy quality without relaxing thresholds; #408 reconciled CI and integration; #410 shared-contract CI; #411 Windows/QuickCup and visual capture; #405 inherited strict baseline failure; distribution audit false positive coordinated separately from overlapping master #51. Owner physical/scientific acceptance and V2 milestone inventory pending.

## 2026-12-08 — GRANADA grande: actual merges and extraction of independent scientific work

**53% → 53% (8/15, exact 53.3%; V2 N/D).** No new physical milestone claimed. Stable remains [v1.8.26](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.26); no new public binaries.

- [#210](https://github.com/michels-lab/FoamLens/pull/210) merged `43d951f6736195f8e456f268e6b0212f7c27fdf3`. Same historic unique native footprint criterion, verified current original installer/portable SHA and 36 G5 slots; each compact chart 598px / 16 qualifying rows (480px / 5 minimum); 7 Python tests passed. [Native proof](https://github.com/michels-lab/FoamLens/actions/runs/48167065224), ownership PASS. No stale product graft or physical DPI acceptance.
- [#401](https://github.com/michels-lab/FoamLens/pull/401) merged `2cfaff503467af6526582af05f36dd79f3007974`: 4/4 exact PR workflows PASS, including [Windows/QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48164929331). Exact physical-time knots, 120001-knot regression, robust errors, native/interpolated support, provenance CSV. No mesh or experiment equivalence claim.
- [#400](https://github.com/michels-lab/FoamLens/pull/400) previous Windows [failed](https://github.com/michels-lab/FoamLens/actions/runs/48165177133) because old incremental parser source-test literal excluded optional fresh argument. New exact `06ec54b0c97f718d5a29ed26c02ac1c5a476b744` retains all original gates; direct original loader/parser cache identity, changed same-size/mtime bytes, native dispatch mock and cancellation 68 assertions PASS; [scientific Ubuntu+Windows jobs](https://github.com/michels-lab/FoamLens/actions/runs/48168070060) PASS; [new Windows build](https://github.com/michels-lab/FoamLens/actions/runs/48168070041) pending. Native dispatch mock is not native execution.
- [#402](https://github.com/michels-lab/FoamLens/pull/402) independent extraction from #386 exact `1ad34d35b68594b3edd8803ba38db43f58c3ac01`: front components and phase rates, cell arrival/dwell and spatial slab, thermocouple time windows/derivatives, incremental experimental UTF8 import; actual alpha source time/path/partition and mesh receipt validation, no unstitched processor-interface total or centroid velocity claim. 379 direct assertions (Blob skipped in adapter); scientific Ubuntu/Windows gates [front](https://github.com/michels-lab/FoamLens/actions/runs/48166532982) and [thermocouple](https://github.com/michels-lab/FoamLens/actions/runs/48166533061) PASS, governance/ownership/backlog PASS; exact Windows build status at checkpoint: in_progress. Original source and CAD branch preserved.
- [#403](https://github.com/michels-lab/FoamLens/pull/403) exact `fac4bccdd776e5dc1ae8d527511163aca32e3f0d`: independent Case Builder draft and incremental A/B residual/log analysis from #386; existing main CAD UI and ZIP helpers verified, 338 direct assertions including 60001 log rows and >8 MiB input, source-only no CFD. Actual Blob and native Foundation 13/14 preflight and Windows [CI](https://github.com/michels-lab/FoamLens/actions/runs/48168537696) pending. Kept original local helper check-only native gate.
- [#386](https://github.com/michels-lab/FoamLens/pull/386) unchanged draft, strict native failure evidence [48154544233](https://github.com/michels-lab/FoamLens/actions/runs/48154544233) remains: four scenarios fail with concavity/determinant defects, protected controls pass. No tolerance weakening, no owner CFD modifications, no automatic solver. Independent extractions are convergence of its existing work, not extra unrelated feature lines. PR count 4 → 4 (two merged, two extractions), no historical branch deleted.
- Pending: Complete exact #400 Windows and remaining CI, #402 native packaged runtime, #403 independent Foundation 13/14 and Windows gates; after extraction merges reconcile #386, keeping strict failures; owner physical/scientific acceptance and next exact release pending.

## 2026-12-08 — GRANADA extensa: exact scientific time and public v1.8.26

**53% → 53% (8/15; exact 53.3%); roadmap V2 N/D.** Verified [official stable v1.8.26](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.26), tag da7141383a485910f64f52cfa3c610b2d35cf867, four assets, [protected Windows/QuickCup, G5, publisher and post-publication binary downloads](https://github.com/michels-lab/FoamLens/actions/runs/48159792509) SUCCESS. Direct Windows unsigned distribution may show SmartScreen; owner physical acceptance separate. Corrected stale release metadata in README, desktop README and changelog.

- [#400](https://github.com/michels-lab/FoamLens/pull/400), exact head `1892079a7265491fbbd7ae3c484d410b49e128f8`: strict time/region/partition/declared cell count, fresh original parser bypass of metadata-only cache, one-pass source index, selected-statistic computation (scaled compensated mean/std, typed exact quantile only when requested), one-frame-at-a-time reduction, optional physical-time bounds, progress/cancel, complete CSV/JSON, bounded table preview and phase-source replay including nonselected values. Full source suite 128 V8 assertions PASS, including 1204 source times, 240001-value frame, 3001 records; no owner benchmark or native certification. [Node workflow](https://github.com/michels-lab/FoamLens/actions/runs/48165170435) and [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48165177133) queued at checkpoint.
- [#401](https://github.com/michels-lab/FoamLens/pull/401), exact head `62f866fad2aaa87e005a5b592bf9d048f4a3e290`: exact unique physical clocks and linear union, no fixed knot ceiling, optional operational budget, overflow-resistant interpolation and errors, exact requested interval with source brackets, selected/full shared range and provenance CSV. Full source suite 194 V8 assertions PASS including 120001 knots and explicit boundary negatives. [Fast CI](https://github.com/michels-lab/FoamLens/actions/runs/48164929339) SUCCESS; [Windows](https://github.com/michels-lab/FoamLens/actions/runs/48164929331) running at checkpoint. Both candidates remain unmerged and excluded from v1.8.26.
- #386 exact 9776e6e1 Windows and Foundation core 13/14 SUCCESS; actual strict snappy fails in both editions, Foundation 13 log reports 144/132/489 concave cells and 96 low-determinant cells in the unprotected conformal fixture. Protected controls passed; no gate relaxed, no CAD code or solver rerun. #210 historic unique visual QA retained.
- Claims registry inspected; no FoamLens active claim; two new independent scientific branches, no merges or archived PR this invocation at this checkpoint. 18 issues; PR 2 → 4, drafts 2, one stacked historical QA. No source data upload or CFD modification. Physical acceptance and full-case scalability remain open.

## 2026-12-08 — GRANADA final P0 native convergence

#399 exact 4c29e8d: all four workflows PASS, including [actual Windows official upgrade and residue rejection](https://github.com/michels-lab/FoamLens/actions/runs/48159353504). Merged 0e6e299de1eaff214c35d78939de4afb6b9926ad. #252 technical evidence recorded; owner acceptance remains open. Final PR convergence 6 → 2 (three merged, two archived, one new and merged); historical 8/15 unchanged. Publisher remains separate.

## 2026-12-08 — GRANADA grande: publicación fotográfica, actualización P0 y convergencia

**53% → 53% (8/15; exacto 53.3%); V2 N/D.** #398 fusionado como 89749d0c: [actual actualización 1.8.10 → 1.8.25](https://github.com/michels-lab/FoamLens/actions/runs/48156118797) PASS con cuatro ejecutables oficiales, SHA256, instalación real, LocalStorage/IndexedDB y Portable. #399 [4c29e8d](https://github.com/michels-lab/FoamLens/commit/4c29e8d9ca6e75a26578d973cd9e51083353945b) implementa verificación P0 de rechazo de residuo local no empaquetado en ambos binarios, 11 comprobaciones directas + 4 mutaciones negativas PASS; [CI nativa](https://github.com/michels-lab/FoamLens/actions/runs/48159353504) pendiente. #252 no cerrado. #186/#189 archivados sin fusionar tras verificar sus fuentes propietarias fusionadas y sucesor Windows actual; ramas y pruebas históricas conservadas; #210 preservado por su comprobación de geometría de imagen única. #397 exacto bc32a416: [Windows/QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/48153006353) PASS, [Foundation 13/14 core](https://github.com/michels-lab/FoamLens/actions/runs/48153006396) PASS tras reintento; snappy estricto FAIL en ambas versiones, diagnóstico excluido. Fusionado da7141383a485910f64f52cfa3c610b2d35cf867, [publicador protegido exact-main](https://github.com/michels-lab/FoamLens/actions/runs/48159792509) en cola al verificar. Última release pública comprobada v1.8.25, cuatro assets; no afirmar publicación 1.8.26 hasta comprobar tag y descargas. #386 Windows PASS, estricta calidad de malla aún pendiente; no se integró. Inventario consultado 18 issues, 6 → 3 PR (2 fusiones, 2 archivos históricos, 1 nuevo P0), 4 → 2 drafts. Sin cambios en datos CFD ni aceptación física.

## 2026-12-08 — Granada native scientific photography integration and release preparation

#396 exact efd97798169b5a6338d0d93930fae217bf058702 passed 14 workflows including Windows 48138672411 (both installed/portable PNG overlay combinations, secondary and restoration true), QuickCup and G5 36/36. Merged 1ab07e1ae1ccf048dd1c4a339b39d8db355a8d7f. Two CAD workflows remain failed for unchanged strict snappy Foundation 13/14 (144,132,585 concave cells); CAD surface/core/cartesian passed. No quality gate relaxed. #386 remains separate with unique CAD/Case Builder/front code and shared photo/host conflicts, 96 ahead/26 behind at reconciliation. Current official v1.8.25; prepare version-only v1.8.26 from integrated main a343313b8ed75b904e3dcd3a9cbf39fc5f9eefc7. No publication or physical owner claim before applicable gates. Historical 8/15; V2 N/D.

## 2026-12-08 — Granada HD scientific photo annotations

Integrated numerical PR #395 as 25741baea915276310f4d15d906dc5f0ea42df99 after four exact-head CI workflows. Owner requested independent optional physical time, actual color scales and projected XYZ axes in every HD PNG. Candidate: checkbox defaults scale/time on, axes off; API with no options retains unannotated legacy behavior. Actual uploaded GPU paint-range receipts for A/B/extra (manual/shared/override), real multi-region measured ranges (skip geometry-only), derived difference palette/percent unit, exact physical time, existing physical-axis projection rendered offscreen independent of live UI state, contrast cards and exact-size PNG. All eight combinations across HD/4K/8K/custom direct tests; 422 assertions using V8 adapter, not native Windows. Native smoke added for decoded pixels of all eight combinations (A transparent), B black and restoration, exact CI pending. No version bump, no CAD/WSL changes; #386 remains separately conflicted and must reconcile shared paths before merging. Physical acceptance pending.

## 2026-11-30 — Granada G-E adaptive curve numerical integrity

Independent of active CAD/WSL/3D PR #386. Reproduced unequal-grid centered secant error in thermal, physical/spatial, phase and experimental derivative cores. Interior local quadratic derivative, one-sided endpoint secants retained. Distinct close timestamps preserved in th/pa/sa; physical numeric inputs reject missing/boolean/blank values in derivative, balance and correlation. Exact piecewise-linear time-weighted thermal RMS, scaled compensated sums and streaming extrema; accumulated heating/cooling and phase variation from measured increments, not quadrature of clipped nodal derivatives. New regression fixtures fail on prior source and all four full suites pass (305 direct assertions with V8 adapter, not native Windows), including 150001 points, large-magnitude RMS, signed conservation and missing values. Missing samples still bridge adjacent valid observations under prior contract; no physical mechanism or experimental validation claim. Exact CI and owner real data pending. Stable v1.8.25 remains published; no version bump.

## 2026-11-27 — v1.8.25 urgent thesis photography release candidate

Owner explicitly reprioritized HD 3D photos over further analysis. Candidate rebuilt from main 6d22350a56fcfd2a0d334ca497187f9e2b90ff8a, incorporating only six photo-related paths from #386 exact d6492b7f890a5eded0fc16d0d8eda4bf0c86ac3a; no Case Builder, WSL routing or strict mesh experiments imported. Previous version candidate 76e09898a3ec23c5dda013b28dc77a50c95faa1b retained as parent. Permanent camera shelf and direct per-view HD PNG (1920/3840/7680/custom; GPU checked; no upscaling); scene only, annotated multipanel remains separate. Integrated energy, experimental, temporal and spatial fixes retained. Exact Windows/release gates pending; strict CAD diagnostic remains rejected, no quality thresholds changed. Owner physical acceptance remains separate. No public v1.8.25 claim.

## 2026-11-27 — v1.8.25 version candidate from integrated main

Version metadata and accurate release notes prepared from caa4aeea7cffdd82ba82d08c668377e159ddd8b8 (#383, #390, #380 integrated). Exact #390 main Windows 46037833694 SUCCESS; #380 candidate Windows 46038282534 and 46038276202 SUCCESS; merged product run 46041407637 pending. Previous release branch reused, #386 excluded. Partial version consistency test: 42 assertions passed before V8 filesystem adapter lacked readdirSync; full Node and native CI pending. v1.8.24 remains verified stable, no tag or release. Historical 8/15 unchanged; V2 N/D; owner B14/C14 and physical acceptance pending.

## 2026-11-27 — Scientific Case Health reconciliation

Existing #380 report ownership changes brought up to current main without touching #386 CI. Corrected actual native sigFpe startup false fatal in independent Scientific Case Health parser; direct source/core and asynchronous report ownership regressions passed (211 assertions). Retain actual fatal/abort signals; no solver completion certification. #372/#373 duplicate reviews closed after source and regression reconciliation; branches retained, source already present in main and #386. #380 unique corrections remain candidate, exact CI/owner acceptance pending. No release or MasterProject changes.

## 2026-11-24 — Scientific Case Health source ownership and concurrent report intake

v1.8.23 exact-main Windows release succeeded, tag d21f1680; new work isolated from Field. Existing native CSV charts already in main (do not merge stale PR #373 over them). Fix independent async report ownership so log/checkMesh/CSV reads do not cancel each other, replacement and case/model changes cannot commit stale evidence, failed/reading states prevent audit, visible source cards expose filenames/errors, re-opening unchanged panel preserves results, and chart/CSV/JSON export share binding checks. Direct executable async regression passed. Native package CI remains pending. G37 auxiliary six-cycle test failed on obsolete hardcoded version 1.8.10, not a measured playback failure; unchanged here.

## 2026-11-25 — v1.8.24 published; G-C preflight candidate

Official release [v1.8.24](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.24), published 2026-11-26 01:52:13 UTC (Nov 25 Mexico). Source 9eeeb9c4c2f800f44ac6a736967b8958bf5f5869; publisher [45737560786](https://github.com/michels-lab/FoamLens/actions/runs/45737560786) SUCCESS, independent actual public binary/checksum audit [45738655721](https://github.com/michels-lab/FoamLens/actions/runs/45738655721) SUCCESS. Setup and Portable with SHA256 sidecars. Block 3 source delivered; owner real C3D04/C3D05 and strict refined snappy 4.3 remain open. Historical 8/15=53%, V2 N/D. New [PR #383](https://github.com/michels-lab/FoamLens/pull/383) implements explicit read-only default WSL Foundation 13/14 tool preflight (same environment loader, 10 tools, cancellation, stale-response guard, native CI fixture). Source b88df9f67f260053848c960856df862b1525f267, JS syntax checked, exact native/Windows CI pending; no distro selection or actual owner WSL validation yet. No new release claim.

## 2026-11-25 — Granada block 3 closure: complete JS scripts and PR event recovery
- At source snapshot eac7b438d7074b78a7d98457731e80daee38865b, executed both complete repository JS test scripts in V8 using minimal filesystem/path/assert adapters (not Node CLI, browser or native runtime). Mesh Studio: 300 assertions, Cartesian designer: 70 assertions, all passed. No production source changes in this intervention.
- PR #381 was open, mergeable=false, 173 commits ahead and zero behind main. Newer PR workflow listings returned empty. Closed and immediately reopened the same PR, preserved exact head and base, appended closure status to PR description. Verified PR open, not merged, mergeable=false; no new runs surfaced at recheck. Do not infer CI or bypass gates.
- Last verified exact older source CI 16/17, Windows and host passed. Native extractor and strict snappy acceptance remain open. Formal 8/15 (53%), v1.8.23 stable. No release, no owner physical acceptance and no MasterProject modification. Next: inspect restarted PR CI when available; resolve actual native failures; publish only with required gates.

## 2026-11-25 — Granada block 3 closure: explicit sharp-edge recovery
- Prior PR head 9c1f6c6: GitHub reports mergeable=false, but compare shows 165 commits ahead and zero behind main (afab8fe); no current workflow results surfaced for 9c1f6c6, 7ce0b2f or 7ff610e. Last verified 16/17 CI baseline 5cf7345 remains; no new acceptance inferred.
- Native quality evidence 45516872572 Foundation 14: Cartesian and Gmsh passed; strict snappy single/multi/advanced failed with 144/132/585 concave cells and advanced 24 low-weight faces. New opt-in explicit sharp-edge recovery uses Foundation surfaceFeatures, extendedFeatureEdgeMesh, 150-degree included angle, tolerance 1, 300 solve iterations and explicit snap. Existing defaults and strict gates unchanged. 2987048/96580ea/683a9f9/538b4fd/03965bb: host staging, UI, dictionary/log ZIP, separate diagnostic and regression. No quality recovery proven until actual run.
- Direct frontend syntax and option acceptance/rejection checks passed. New exact-head workflow results absent. Formal 8/15 (53%), v1.8.23 stable, PR #381 unmerged; no release or MasterProject modification. Next: exact native and Windows CI, actual explicit recovery outcomes, remaining snappy defects, real owner cases. 
- Foundation references: https://github.com/OpenFOAM/OpenFOAM-13/tree/master/tutorials/mesh/snappyHexMesh/flange/system and https://cpp.openfoam.org/v13/snappyHexMeshConfig_8C.html.

## 2026-11-25 — Granada block 3 closure: compile recovered, native fixture repaired
- Exact source 5cf7345: 16/17 PR workflows SUCCESS, Windows 45581268314 SUCCESS, CAD fast 45581268326 frontend and C# host SUCCESS; both actual Foundation jobs failed before native execution with smoke Program.cs CS0136 (local name shadows parameter). 7ff610e renames loop variable to asset; 7ce0b2f prints exact build and per-region execution logs on native exporter failure. Retest not yet available; no claim of native exporter success.
- Official Foundation 13/14 meshCheck signatures cross-checked: https://cpp.openfoam.org/v13/polyMeshCheck_8H.html and https://cpp.openfoam.org/v14/polyMeshCheck_8H.html. Previous real native run 45516872572 proved Cartesian/Gmsh, but strict snappy cases still failed (concave cells and advanced low face weights). No quality thresholds weakened.
- Formal 8/15 (53%) unchanged, v1.8.23 stable. PR #381 not merged, no release or physical acceptance. Next exact native run, diagnose snappy using aligned/refinement controls, then release gates. No MasterProject changes.

## 2026-11-25 — Granada block 3 integration: native quality workflow
- e70399b/27b20a4: packaged C++ meshCheck utility, isolated wmake build and six metrics per region; command failures remain separate from checkMesh quality. d094d44 binds CSVs to exact region/mesh counts and IDs, exposes native metrics in Mesh Studio and includes raw data/manifest/logs in ZIP. 9a41ad8/176ee2f/d1b8e7c wire real Foundation 13/14 fixture and synthetic receipt tests.
- Prior exact head 12d88a0 CAD workflow 45580235087: frontend PASS, host and both native jobs FAIL at C# raw interpolation syntax; Windows cancelled. 5cf7345 fixes single-dollar raw interpolation for literal dictionary braces; verified source reread, exact-head compile/runtime pending. No claim of actual C++ compilation or snappy quality acceptance. No release.
- Formal 8/15 (53%) unchanged, v1.8.23 stable; PR #381 remains candidate. Finish actual Foundation quality exporter, snappy quality, native Windows/owner acceptance before release. No MasterProject changes.

## 2026-11-24 — Block 3 CAD/Mesh Studio functional expansion (PR #381)

- Source commits 295f7117 (curved blockMesh, native polyMesh, defect-set location and exact XYZ patch matching), d3b71904 (MSH 2.2 ASCII groups/IDs and HEX8 contact), d242e081 (quality CSV histogram and spatial selection), 3c87bd6b (CAD tessellated vertex distance). Existing Cartesian designer, CAD import/OCCT and Field remain intact.
- Direct JS syntax and executable source assertions passed in this intervention: original MasterProject C3D-04 blockMeshDict and C3D04_V2_BASAL_QUALITY both parsed as 280 vertices, 180 blocks, 144 arcs, 21,312 planned cells (8,960 metal / 12,352 mold), six patches. Counts are dictionary intent, not native mesh/physics.
- Synthetic native cube: correct cell/face/point IDs, defect set range rejection, patch matching and opposite normals, explicit ASCII rejection. Synthetic two adjacent HEX8 volumes: original tags and single shared QUAD4 contact found; mismatched contact and malformed source rejected. Metric CSV partial coverage and bins, invalid IDs/NaN, CAD metric distance validated. Test file desktop/tests/cad-mesh-studio.test.cjs added and fast workflow includes it (3644fcc1). Direct core tests ran; GitHub exact-head CI/native Windows not yet verified here.
- Remaining: original curved dictionary editing/export roundtrip (current original inspector read-only; Cartesian design export separate), projected/spline/variable/include/binary/compressed dictionaries, actual 3D picking/quality field computation and native checkMesh invocation, Gmsh 4.x/higher-order, original C3D05 MSH and bilateral patch evidence on local machine, real OCCT conversion/STEP and UI acceptance. Set association by folder and valid IDs; quality CSV association explicitly manual; no run-hash guarantee. Exact XYZ match does not tolerate roundoff or certify interface physics. Native mesh/CAD projection is sampled, vertex means are not true volume centroids, CAD measurement is tessellated geometry only.
- No MasterProject modifications, CFD rerun or release. Continue #381, not #380. Existing 8/15 historical and V2 unknown progress unchanged pending acceptance.

## 2026-11-24 — CAD block 3 priority, first multi-block designer

Owner explicitly moved CAD/meshing ahead of Analysis. Read C3D04 A rounded multiblock and C3D05 B STEP/Gmsh evidence from MasterProject; no research case changes. New independent CAD module generates a Cartesian structured plan and explicit cellZones with orthogonal slice assignment, original CAD SI bounds as optional editable starting point, conformal shared vertices, planned inter-zone face counts and safe ZIP blockMeshDict+manifest. Direct core tests passed; native OpenFOAM and Windows exact-head tests pending. Curved arbitrary geometry, quality overlays, Gmsh native import and snappyHexMesh remain pending. No volume mesh or physical interfaces claimed.

## 2026-11-24 — native smoke verifies actual Field pointer/keyboard controls

Replace obsolete native smoke checks for HTML draggable=true and permanently expanded Property with actual reachability and the real pointer/keyboard reorder handle. Execute Home/End on the real B viewport when visible, require changed order with identical connected GPU canvas, then restore node order and saved preference. Correct the difference view's Δ move-handle label instead of a NUL character. No gate removed; Windows validation pending.

## 2026-11-24 — GRANADA native startup root cause (PR #379)

Exact-head Windows build 45358771995 passed original QuickCup and source suites, then packaged WebView2 terminated with `Mesh report inspector is not mounted`. Earlier comparison module calls hoisted fwUpdateViewCount during fcInstallUi -> fcUpdateLayout, before the later Field Workspace module initializes its new `let fwSplitFrame`. This is a real temporal-dead-zone startup exception, reproduced directly against prior production code. Replace cross-module call with mounted API and make split scheduling inert before the workspace DOM exists. Regression fails on previous code with ReferenceError and passes on repair, including post-mount coalescing. Add smoke-only pre-navigation JS boot witness and sanitized native checkMesh failure log, no release gate removed. All other owner layout features retained; exact-head native validation pending.

## 2026-11-24 — Field missing-case recovery diagnostics (PR #379)

Previous exact head 035ed870: Field physical scale, playback/cameras, DPI, ownership, Time Series and QuickCup passed. Windows package stopped at actionable-diagnostics regression. Restore the actual problem/cause/action contract alongside the new per-region inventory, with five bilingual recovery categories (no case, mesh, results, matched region/time or selected field). Distinguish missing index entries from deleted files and preserve measured t=0. Direct seven assertions and JS syntax passed; native acceptance and release pending. Separate native checkMesh smoke still failed, without accessible detailed artifact; do not mark complete.

## 2026-11-24 — Field drag order carried into scientific video (PR #379)

Previous PR head 8dcaf905: Field playback/camera, viewport DPI, Time Series, ownership and QuickCup passed; Windows publisher stopped at missing old video UI contract. Found an additional actual defect: video descriptors were in fixed A/B/C/D order even after the user dragged existing viewports. Sort visible descriptors by actual DOM order, retain source identities and use explicit primary clock in video header. Preserve selected end index zero and capture each recorded view's actual source time in the JSON sidecar (null when unknown). Added executable regression for order, visibility, identity, zero and primary clock. JS syntax and direct assertions passed; no native runtime/release claim. Separate Granada native checkMesh smoke returned exit 1 without attached artifacts; not assumed fixed. All release gates retained.

## 2026-11-24 — Field release regression repair (branch; validation pending)

Windows run 45354761471 passed real QuickCup but failed Field controls; runs 45354704775, 45354704682 and 45354704660 reported the same outdated source assertions. Restore explicit bilingual Add 3D View and accessible group semantics in the original visible controls, fix the CSS selector after header reparenting, and route unpatched A playback through selected committed-clock dispatch instead of unconditional companion time. Update old direct-A contract and add executable tests for independent B/C clock, real zero, unavailable frame, nonselected completion and hidden split. No gate removed; no release or Windows acceptance claimed. Latest published v1.8.22; candidate v1.8.23 remains pending exact-head validation.

## 2026-11-24 — owner feedback block integrated, v1.8.23 retry

PR #378 merged as 4726f8ef02a0f30f00f707ebb422633f77476060. Existing view handles now use pointer capture with slot highlight, original canvas identity, persisted viewport order and reset. Structured source, playback, camera and material rows, dedicated speed widths, global transport full-width and grouped profile tools. New companion clock selects a committed frame from A/B/C/D; profile source remains independent. Unavailable A diagnosis no longer duplicates count logic; isolated regression invokes actual diagnostics. Previous official run 45353734411 failed at unavailable selection regression, before publication. Same unpublished version retried with gates intact; last verified v1.8.22. JS syntax checked, no installed acceptance claimed. No CFD changes.

## 2026-11-24 — selectable profile synchronization source and case recovery

Existing 3D+Profile companion may now follow a selected A/B/C/D committed frame, without changing profile case or field. A missing selected source reports waiting rather than inventing zero or silently following A; independent profile mode remains. Hooks follow completed source loads and refresh the list on view add/remove. Source diagnosis uses one authoritative summary and the unavailable-selection regression harness evaluates real diagnostic functions with the real loader. Previous publisher 45353734411 failed in that isolated harness; no gates disabled. JS syntax checked; installed validation pending. No CFD changes.

## 2026-11-24 — owner feedback: reorganized Field controls and visible playback rate

Organize original per-view controls into source identity, source options/copy, full-width independent transport, camera/zoom and material rows. Native playback rate has dedicated 86px selector, global speed labeled and 90px wide; global timeline flexes across full workspace and wraps safely. Header no longer duplicates Add view, original permanent 3D card command remains. Spatial profile controls now grouped in one expandable section, no extra plot canvas or copies of source controls. Existing actual source handlers retained. Product branch includes persistent viewport drag reorder; direct JS syntax checked, real Windows visual verification pending.

## 2026-11-24 — persistent viewport order and pointer drag

Owner requested changing left/right order of real views. Replace native HTML drag with pointer capture on existing viewport handle, 6px threshold, visible actual target slot and insertion highlight; cancellation, keyboard navigation (arrows/Home/End), reset and persisted order by stable viewport IDs. Move original DOM nodes (state-preserving moveBefore where supported, insertBefore fallback), not cloned canvases or swapped OpenFOAM sources. Restore after initial mount and adding extra views, skip hidden views for drop selection. Independent of active v1.8.23 publisher. Direct syntax and two target slot checks passed; native manual acceptance pending. No CFD changes.

## 2026-11-24 — owner approved 3D/profile layout; adjustable split and publisher retry

Owner approved the responsive design. Implemented persistent custom width control (30–75% requested), actual split percentage, distinct auto vs explicitly side-by-side behavior and minimum safe widths for multiple 3D views. Existing chart ownership, source selectors and physical clocks unchanged. Four layout arithmetic cases checked and syntax compiled. Previous publisher 45351043874 passed linked camera and independent time regressions, stopped at obsolete static vector-time expression assertion. Updated it to the actual unified physical-time resolver, and the independent-playback evaluator now includes actual link helper and valid primary state. No assertion or publisher gate removed. Same unpublished 1.8.23 retried; latest verified stable 1.8.22. No native acceptance or CFD modifications.

## 2026-11-24 — responsive 3D/profile workspace and v1.8.23 retry

Previous official publisher 45348751995 stopped at the isolated Field time regression evaluator (missing fcTimeLinkRequested helper and primary-state dependency); previous camera regression passed. Commit 4e05164b includes actual production helper and state and checks suspended/recovered linkage without disabling gates. Product commit f3093ddb: existing 3D + Profile companion now uses measured workspace width and visible view count for automatic/side/stack layout, persisted width priority, adjustable plot height and reset; original plot and source ownership unchanged. Direct syntax and three layout arithmetic cases checked; native appearance not verified. Retry same unpublished v1.8.23, last verified v1.8.22. No CFD changes.

## 2026-11-24 — v1.8.23 publication retry with complete owner feedback block

Initial official run [45345463170](https://github.com/michels-lab/FoamLens/actions/runs/45345463170) failed at independent camera fallback regression (expected existing distance 8, got auto-fit 132.4). No release was published. Source ab7a1054 corrects fallback for an existing A mesh with hidden/invalid visible union, preserves saved independent camera, and fits only when A genuinely lacks a mesh; shared physical axis and legend regression harness now invokes actual new production helper. No checks were disabled.

PR #377 merged as 614e3060631a038a19bb75d1e4db09321520ea4e: adaptive collision-aware shared XYZ labels, compact legends with full precision tooltips, B–D opaque-first and camera-axis sorted transparent regions, edge depth writes disabled, plus real indexed region-level diagnostics for incomplete sources (mesh groups, counts, fields, saved-time ranges and missing indexed component names when inventory exists). Distinguishes imported index from actual disk absence. No solver execution or file cleanup. This retry keeps the unpublished version 1.8.23 and official publisher gates; source syntax checked but exact installed validation and owner acceptance not claimed. Previous verified release v1.8.22.

## 2026-11-24 — owner Field screenshots v1.8.22 → v1.8.23 recovery

Actual owner screenshots: B14 selected, no region/field; C14 has region metal and field solidificationRate but missing t with linked A; independent mode C14 rendered 2/2 regions t=0. Primary cause in code: linked clock read A time regardless of validity; linked camera used A even without fit geometry. Source e880face makes effective linking conditional on valid primary mesh/time, keeps user preference, supports independent fallback and fits target geometry. Region/field availability displayed directly; B14 disk contents not available, no CFD rerun. Equal scene-height default with migrated layout preference, measured toolbar alignment, reclaim empty hidden companion track, theme scrollbar. #375 and #376 merged. v1.8.22 already published. This release retry uses v1.8.23. Source syntax checked, no native owner acceptance claimed. XYZ axis label collisions still require a separate focused change.

## 2026-11-24 — GRANADA: multi-case spatial profiles

Native product source c1770a4c adds an integrated multi-case comparison within existing Data Spatial Quantitative Comparison (not a separate application). Reference A plus up to seven distinct target cases; compatible selection, explicit physical-line equivalence, same actual used physical time (reject mismatched nearest frames), original source path/units/temporal support. Shared positive spatial domain and union of ALL original coordinate knots inside it; reject excessive grids instead of silently decimating. Separate original-coordinate vs spatial interpolation provenance, explicitly labeled temporal interpolation, aligned profile/difference plots, shared coordinate cursor and case-by-case length-weighted MAE/RMSE/bias/peak location, bound JSON/CSV exports. The existing two-case workflow remains intact.

Direct V8 syntax and three differently spaced grids checked: overlap 0.2–2, exact union [0.2,0.5,1,1.2,2], MAE 2 and 1 within floating point tolerance; mismatched actual physical time rejected. Not native Windows rendered evidence or physical case equivalence.

Official prior v1.8.22 is published: exact run 45338202552 SUCCESS; Setup, Portable, SHA256 assets verified present. PR #375 exact branch five recorded workflows successful and merged to main 1187574d. New multi-case branch is separate; no claim that either later feature is contained in published v1.8.22. No modification to CFD cases or solver rerun. Owner physical validation remains pending.

## 2026-11-24 — GRANADA: interactive equivalent-observable workbench

Scope #154 / Data–Analysis block: independent branch while exact-main v1.8.22 publication run 45338202552 is in progress. Product source dc91b774 extends the existing comparator rather than adding a second Analysis module.

- Aligned 2D/3D curves or signed difference 3D minus 2D, physical seconds axes and explicit source unit, linked sample cursor, source status and support timestamps, user-selected physical interval snapped inward to original aligned knots, full overlap and peak difference navigation.
- Time-weighted MAE, RMSE and signed bias integrate piecewise-linear aligned error exactly within the displayed interval; separate from existing equally weighted knot metrics. For sign changes split the segment at its zero crossing; report duration above/below/equal, absolute and signed integral, peak time. No extra measured samples or extrapolation. Full comparison JSON includes duration metrics; existing CSV/JSON export original entire aligned grid and UI states this explicitly.
- Direct V8 syntax and a crossing -2 to +2 over 4 s checked: MAE 1, RMSE sqrt(4/3), signed bias 0, above/below 2 s each. This is a numerical check, not real 2D/3D physical equivalence or owner Windows acceptance.
- Pending native rendered verification and exact-head CI; no claim of new public release, no modification to CFD cases. v1.8.22 active official publication isolated from these new changes. Existing scientific thresholds and source-bound exports retained.

## 2026-11-24 — v1.8.22 publication retry and physical-time navigation

Release run 45321036738: real QuickCup succeeded, Windows build stopped at README/native version consistency (not native compilation); publish skipped. Fixed both README identity strings without weakening version checks; corrected outdated CSV test wording and literal newline fixture, guarded the deck against detached grids and avoided repeated no-op redraw requests. New functional workbench controls: input actual physical seconds, binary search original stored times, previous/next exact samples, jump to metric extrema inside current window, show extrema/time and indexed coverage. No changes to research cases or solver, no RC. Restart official release for same unpublished 1.8.22. Native installed/portable and public release remain unverified until actual workflow succeeds.

## 2026-11-23 — owner-authorized v1.8.22 GRANADA functional release source

Owner explicitly requested advanced product changes and stable release for his own manual validation, not another isolated testing cycle. Integrated source #374 combines #371/#372/#373; additional real feature commits 43667ef9 (native postrun timeline, dual metric, saved-state scrubber, CSV and SVG) and 91716fbf (Field comparison deck, synchronized heights, responsive arrangements). Native CSV opens its workbench immediately after successful import. Version metadata/changelog updated for v1.8.22; no publication claim until GitHub release and asset integrity are actually observed. All automated distribution safeguards preserved, manual owner acceptance after release. Direct Windows Authenticode remains optional per #238. No CFD rerun or source case changes.

## 2026-11-20 — Granada #371: superficie 3D triangulada interpolada, visor y OBJ originales (NO RELEASE)

- **Cambio funcional verificable:** en `v24-solidification-front-3d.js`, el módulo #153 de Analysis pasa de posiciones de cruces de centros a una **malla de triángulos 3D indexada** construida por marching tetrahedra sobre `polyMesh` originales y fracción líquida original importada. Se interpolan valores en vértices del original a partir de los valores celulares; el render muestra la geometría de la reconstrucción en canvas 3D orbital (arrastrar con ratón), permite escoger un `t` original y exporta el **OBJ completo en metros**.
- **Integridad geométrica:** comprueba malla original cerrada/orientada de `owner/neighbour`, tetraedros cara-centro de celda de volumen positivo y suma coincidente con volumen de celda original; rechazo ante celdas no estrella, coordenadas no físicas, facetas degeneradas excesivas y presupuesto explícito de triángulos excedido. A partir de triángulos derivados calcula **área m²**, centroide XYZ por área, aristas de frontera, no-manifold y mesetas ambiguas. Orienta caras hacia alfa creciente; geometría no decimada al exportar. En canvas sólo el muestreo gráfico (cuando aplica) se etiqueta visible y no afecta cálculos.
- **Honestidad científica:** una variable OpenFOAM original centrada en celda NO define una isosuperficie exacta de alta resolución dentro de la celda. La nueva superficie es de un **campo nodal reconstruido por interpolación**, no un `isoSurface` nativo de solver ni una medición física del frente; no se infiere velocidad normal, calor latente o recalescencia. Tampoco prueba la física B14/C14 del usuario.
- **Provenance/export:** registra huella de todos los valores numéricos originales de `points/cellCenters/faceOffsets/facePoints/owner/neighbour` y alfa, así como las rutas fuente por región/partición/tiempo. Antes de crear OBJ, **reabre los originales y recalcula triángulos**, bloqueando el archivo anterior ante cualquier diferencia. No es firma criptográfica.
- **Regresiones originales:** fuente de 2 cubos cerrados, α=0/1, umbral=0.5 → **2 triángulos**, área **1 m²**, centroide `(1,0.5,0.5)` metros, orientación +X y OBJ 1-based; celdas abiertas/no-estrelladas, planos de meseta, umbrales/alfa inválidos, presupuesto excedido y cambios de mesh/celdas. **85 + 76 = 161 aserciones directas V8 PASS**, la [CI #153 Ubuntu/Windows](https://github.com/michels-lab/FoamLens/actions/workflows/granada-153-solidification-front-3d.yml) ejecuta ambas suites. Último SHA de fuente: `7d1ba73ae84bdef63e68ad153a01330907bfeb3e`; estado nativo final debe comprobarse con [PR #371 checks](https://github.com/michels-lab/FoamLens/pull/371/checks).
- **Corrección adicional de malla real de un solo elemento:** el arreglo `neighbours=[]` en un `polyMesh` de una celda y cero caras internas es perfectamente válido. El cálculo de huella geométrica ya lo admite; nueva regresión de cubo cerrado de una celda evita declarar inválida una malla original legítima.
- **Progreso total: 47% (7/15) → 47% (7/15).** El hito #13 no está cerrado sin aceptación B14/C14, equivalencia 2D/3D, Phase/Momentum y velocidad/experimental reales. No merge, no release. El benchmark #117 permanece pospuesto por decisión del propietario.

## 2026-11-20 — GRANADA #371: fuente original de frente de solidificación 3D y volumen por fase (NO RELEASE)

- **Implementación funcional nueva:** `desktop/src/FoamLensDesktop/frontend/v24-solidification-front-3d.js` monta un panel en Analysis y carga el campo volumétrico original de fracción líquida y el `polyMesh` que realmente corresponde a cada `t` y región. Reusa `fvResolveFieldMeshLayout`, `fvLoadMeshForLayout`, `pmLoadStoredFieldSet`, alineación de `processor` y `pmComponentValues`; no se insertan valores o regiones prefijados de QuickCup en el producto.
- **Física 3D:** el volumen de cada celda se obtiene de caras trianguladas originales con orientación propietario/vecino, cierre topológico dirigido por aristas y volumen firmado positivo. Se calculan volúmenes/porcentajes de sólido/pastoso/líquido por umbrales de `alpha` con **celdas completas**, no subceldas inventadas. El frente estimado usa cruce lineal entre los **centros físicos de celdas adyacentes** por cada cara interna. Su posición media e incremento/Δt representan **proxy de desplazamiento**, no superficie exacta ni velocidad normal local; mesetas y ausencias se explicitan.
- **Validaciones fail-closed:** puntos/coordenadas no finitas, orientación inversa, celda abierta, propietario/vecino inconsistente, volumen negativo, campo no adimensional, fracción fuera de `[0,1]`, tiempos ausentes o duplicados, más cuadros que tope explícito (2–500), origen de archivos ausente y cambios de datos antes de exportar bloquean informe y no crean curvas falsas. La exportación rerelee los campos/mallas originales y verifica cada valor mediante huella de cambios; no es prueba criptográfica.
- **Evidencia:** `desktop/tests/solidification-front-3d.spec.cjs` ejecutó **85 aserciones directamente sobre fuente original** en V8; incluyó un poliedro de dos cubos contiguos de **1 m³ cada uno**, malla abierta/cara invertida y frente en `x=1 m`. [Granada #153 dual-OS](https://github.com/michels-lab/FoamLens/actions/runs/44814236958) **SUCCESS Ubuntu + Windows**. Este fixture geométrico NO es comprobación experimental de los casos reales B14/C14. [PR #371](https://github.com/michels-lab/FoamLens/pull/371) permanece borrador.
- **Avance global:** **47% (7/15) → 47% (7/15)**; nueva capacidad de fuente/CI aporta al hito #13, todavía pendiente de frente 3D como isosuperficie real/velocidad física, Phase/Momentum, equivalencia 2D–3D y aceptación de propietario. No equiparar CI con instalada ni declarar publicación. Rendimiento #117 explícitamente fuera del alcance prioritario por instrucción del propietario.
- [Ruta de aceptación global](PROJECT_PROGRESS.md) · [Tablero maestro](https://github.com/michels-lab/Michel-Software-Standards/blob/main/reports/PROJECT_PROGRESS.md).

## 2026-11-20 — Granada #371 Phase/Momentum: datos OpenFOAM originales revalidados en exportación (NO RELEASE)

- **Causa funcional:** `v24-physics-evidence-explorer.js` podía etiquetar un estadístico como `source-backed` si le faltaba `sourcePath` a su lectura, o interpretar `time=null` como cero; se corrigió el filtro de filas originales y los errores ahora quedan trazados como observaciones excluidas con estado de evidencia parcial.
- **La exportación científica ya no confía en el resultado viejo:** `peExport` vuelve a cargar todos los tiempos físicos de `pmLoadFieldSet`, recalcula los estadísticos originales con `pmStats` y compara el resultado y una huella numérica de las celdas y fuentes. Dos valores alterados compensándose y preservando la media ahora invalidan la exportación. Si cambian los selectores de caso/campo, Field Mapping, metadatos o la solicitud en vuelo, se cancela sin escribir un informe obsoleto. **Huella como detector de cambios, NO autenticación criptográfica.**
- **Pruebas:** `desktop/tests/physics-evidence-explorer.spec.cjs` cubre ausencia de fuente, tiempo físico nulo, dos celdas modificadas con misma media, relectura y cancelación. Comprobación directa de núcleos científicos V8 PASS; [Granada 156 CI](https://github.com/michels-lab/FoamLens/actions/runs/44794770797) **SUCCESS** en `194f8c037a16642d945c5002e7f6c04ee48035d2`. El gate general/Windows del SHA actual se comprueba por separado.
- **Avance global sincronizado 47% (7/15) → 47% (7/15).** Phase/Momentum y frente de solidificación, equivalencia geométrica 2D/3D, B14/C14 original, UI instalada y release exact-main **NO** están aprobados físicamente. PR #371 sigue borrador, sin merge ni release.
- [Informe de 15 hitos](PROJECT_PROGRESS.md), [PR #371](https://github.com/michels-lab/FoamLens/pull/371), [tablero central](https://github.com/michels-lab/Michel-Software-Standards/blob/main/reports/PROJECT_PROGRESS.md).

## 2026-11-19 — Granada PR #371: comparación 2D/3D sin recorte de fuentes físicas (NO RELEASE)

- **Causa científica reproduccida:** el comparador `v24-equivalent-observables.js` aplicaba un límite de 1500 muestras mediante submuestreo sin declarar sus tiempos descartados; picos físicos cortos y su efecto en MAE/RMSE/máximo absoluto podían desaparecer sin aviso. Ya se calcula exclusivamente sobre la unión **completa** de los tiempos medidos originales en el intervalo común. El tope seleccionable es ahora 2–100000 (por defecto 20000): si se rebasa **se rechaza con número real de nudos**, nunca se elimina el dato ni se inventa una salida completa. También se evitó pasar grandes arreglos a la pila de argumentos JS en el cálculo de dominio visual.
- **Integridad SI:** prefijos diferencian `mW` y `MW` (`mJ`/`MJ`, `mPa`/`MPa`) sin tratarlos como la misma unidad física (error previo de 10⁹); equivalencia 2D/3D con etiquetas SI ambiguas se bloquea y unidades desconocidas solo admiten coincidencia exacta, sin inventar factores de conversión. Los identificadores de casos `null`/booleanos/hexadecimales ya no se interpretan como caso `0` real. Se rechazan Kelvin negativos de **cualquier** muestra fuente original, aunque caigan fuera del solapamiento visible.
- **Regresiones originales:** `desktop/tests/equivalent-observables.test.cjs` incluye una señal de 1601 tiempos con pico de 10000 que se pierde bajo submuestreo (ahora bloquea) y se conserva con el límite explícito mayor; conversiones físicas y casos ausentes. Suite original completa reproducida en motor V8 directamente sobre fuente remota: **PASS**. [Comprobaciones verificables del PR #371](https://github.com/michels-lab/FoamLens/pull/371/checks) para estado exacto del último SHA.
- **Estado de distribución:** último Windows/QuickCup aprobado fue el commit previo `42278a93` (12/12). El nuevo commit de código `f9f35f12a34524ed15832542bb0f41cf6b1f0b8f` debe aprobar su **propia** CI Windows/QuickCup; la rama se mantiene draft y no hay merge ni release.
- **Progreso global:** **47% = 7/15 hitos → 47% = 7/15**. Mejora la fiabilidad de la comparación del hito #13, pero no cierra científicamente frente de solidificación, phase/momentum ni equivalencia 2D/3D con el propietario. Rendimiento #117 permanece pospuesto por instrucción del propietario.

## 2026-11-19 — GRANADA #371: errores científicos 10^9 en energía y Kelvin imposible (NO RELEASE)

- **Nuevo código científico real, no UI cosmética:** `v24-multiregion-energy.js` diferenció `mW` de `MW` y `mJ` de `MJ` (factor 10⁹). Se conservan unidades y procedencia originales; entradas ambiguas no se aceptan como potencia/energía física. `multiregion-energy-conservation.spec.cjs` prueba símbolos SI correctos y balances invariantes para J/W, mJ/mW y MJ/MW. [CI #151](https://github.com/michels-lab/FoamLens/actions/runs/44616431868) ejecutó las pruebas científicas Ubuntu+Windows con SUCCESS en SHA `b0c13d0a`.
- `v24-thermocouple-xyz-mapping.js` ahora bloquea temperaturas inferiores a 0 K al leer cualquier muestra fuente experimental o OpenFOAM, aun fuera del intervalo de tiempo que luego se grafica; protege los RMSE/MAE exportados, conserva 0 K exacto como límite físico. `thermocouple-xyz-mapping.spec.cjs` cubre K, °C, source/experiment y registros fuera de overlap. [CI #152](https://github.com/michels-lab/FoamLens/actions/runs/44616431528) SUCCESS en SHA `b0c13d0a`.
- **Verificación directa:** sintaxis JS y funciones del núcleo originales evaluadas en V8; dos regiones originales con balance energético invariante, RMSE normal conservado, subzero Kelvin rechazado. No se ejecutó un experimento ni se alteraron casos de OpenFOAM.
- **Progreso integral:** **47% (7/15) → 47% (7/15)**, sin premiar meras correcciones de fuentes ya existentes. Energía/termopares no tienen aceptación física de datos reales del propietario; hito #12 continúa PENDIENTE. Situación del PR: draft, sin merge ni release. Los checks Windows/QuickCup del SHA más reciente son gate separado.
- **Repetición prevenida:** prefijos SI sensible a mayúsculas y control de todo el dominio temporal en fuentes de termopar quedan cubiertos por negativos en los suites canónicos. Referencia operativa [progreso detallado](PROJECT_PROGRESS.md). Rendimiento #117 sigue explícitamente diferido.

## 2026-11-19 — GRANADA #371: asociación física metal/molde A–D y actualización de avance maestro (NO RELEASE)

- **Causa funcional:** los menús de regiones físicas A–D y sus loaders podían elegir el primer `T` por nombre aun cuando existían versiones diferentes de volumen/caras/puntos en el mismo caso/región. Se reparó la fuente original `v14-field-view.js` y `v14-z-field-compare.js`: selección `data-storage` por opción, almacenamiento de asociación por región/caso/vista, carga real solo si `(field,storage)` identifica un campo inequívoco, propagación segura al selector primario y leyendas con asociación explícita. Se preservaron las paletas, transparencias, soporte de un solo caso A/B y estado de cada viewport.
- **Regresiones originales:** `desktop/tests/field-multiview-ux.test.cjs` y `desktop/tests/field-single-case-view-a-only.test.cjs` aseguran que dos `T` de distintas asociaciones no se confundan y que el control primario real mantenga su flujo `change`. Confirmación directa de sintaxis y del reconciliador científico; el nuevo código está en el PR draft, no en release.
- **Avance global:** primera línea base fija **47% (7/15)** en `docs/PROJECT_PROGRESS.md` y `.michelslab/project-progress.json`; sincronizada en `michels-lab/Michel-Software-Standards/main` (JSON y Markdown) y vinculada en `realmichelduarte/Main-Repo---Life-Experience`. La asociación A–D fortalece un hito ya acreditado de fuente/CI y **no aumenta porcentaje sin aceptación adicional**.
- **Verificación estricta:** `f265927d` aprobó 9/9 workflows (incluido Windows + QuickCup); los nuevos commits tienen su propio CI y no heredarán automáticamente ese estado. Mantener sin fusionar/publicar hasta revisar resultados del nuevo HEAD. Siguen pendientes B14/C14 reales, QA visual DPI, módulos científicos y distribución final exact-main.

## 2026-11-19 — GRANADA #371: 9/9 workflows exact-PR, línea base global 47% (NO RELEASE)

- GitHub Actions del commit de fuente validado `f265927dbf3d13861e507b3b781113e308f08f12`: **9/9 workflows SUCCESS**, incluido [Windows + QuickCup](https://github.com/michels-lab/FoamLens/actions/runs/44610913820), [Granada](https://github.com/michels-lab/FoamLens/actions/runs/44610914211), Field, Time Series y CAD. Artefactos privados de CI: `FoamLens-Windows-v1.8.21`, `QuickCup-MultiCase-Windows-runtime`; **NO** son un nuevo release. El runner anterior falló con 0xC0000142; no atribuir causa sin prueba, pero el gate se recuperó en la corrida posterior exacta.
- **Primera línea base del avance GLOBAL de FoamLens:** **47% (7/15 hitos)**, ruta integral finita [`docs/PROJECT_PROGRESS.md`](PROJECT_PROGRESS.md) + [`.michelslab/project-progress.json`](../.michelslab/project-progress.json). Antes figuraba `baseline_pending` y porcentaje nulo en el master; no anunciar falsamente un salto desde 0.
- Siete hitos fuente/CI: catálogo A–D, sincronización, metal/molde B13, Time Series/profiles, diferencias con malla y unidades, CAD de superficie por piezas y compilación nativa candidata. Ocho pendientes: estética/DPI físico A–D; B14/C14 auténticos; Data/Analysis/Review/Live en instalado; CAD/mallado multi-región con herramientas reales; energía/termopares; frente de solidificación/momentum/2D–3D; release final exact-main con hashes y updater; aceptación propietaria Windows.
- PR #371 continúa **draft, sin merge**, última estable pública conocida v1.8.21. No extrapolar 9/9 PR a 100% del producto. Rendimiento #117 queda explícitamente diferido fuera de esta ruta por orden del propietario.
- La tabla de avance es contractual y deberá actualizarse en el **master** [Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards/blob/main/reports/PROJECT_PROGRESS.md) en cada Granada.

## 2026-11-19 — PR #371 Granada integral: perfiles físicos grandes, campo multi-asociación y gate Windows (NO RELEASE)

- Fuente integrada en rama (no main): historial espacial por posición física original sin `Math.min(...many coordinates)`, con 300,001 posiciones de prueba, sin convertir strings mal formados ni datos ausentes a posiciones; selección de campo B/C/D con asociación `volume/surface/point` real y resolución no ambigua también para su propio tiempo.
- Son correcciones funcionales y de integridad científica, **no se declara un benchmark ni una mejora de rendimiento**. La rama conserva los módulos originales, sin versión Developer ni release.
- Una compilación Windows previa fue bloqueada por `0xC0000142` al arrancar el paso `dotnet restore/publish`, posterior a QuickCup y comprobaciones científicas aprobadas. No etiquetar ni distribuir artefactos de PR; mantener PR #371 en borrador y esperar pruebas del último SHA para una decisión de integración.
- Casos B14/C14 propietario, UI 1–4 vistas, estética/DPI físico, componente CAD nativo, revisión de todas las tabs y auditoría de Setup/Portable se mantienen sin aprobación humana.
- Referencia: `docs/GRANADA_INTEGRAL_2026-11-19.md`.

## 2026-11-19 — GRANADA integral PR #371, segunda revisión de Field, Time Series y CAD (NO RELEASE)

- Rama de producto `feat/granada-integral-field-science-20261119`; mantener PR #371 borrador hasta pasar controles nativos y QA propietario.
- Field: fuente original ahora rechaza modo temporal no admitido, interpolación de longitud desigual, rangos invertidos de leyenda y equivalencia de malla sin arrays topológicos presentes. Salir de Field ya no descarta una comparación A/B expresamente activada con un único caso cargado.
- Time Series y perfiles: reloj físico con parser decimal/científico autocontenido y coordenadas espaciales estrictas, sin tiempos/posiciones `null`, vacíos, booleanos, hexadecimal o valores no finitos falsamente convertidos a cero.
- CAD: lectura original STL/OBJ rechaza coerciones de coordenadas ausentes o 0x/0b/0o, conserva cero y notación científica real.
- Regresiones añadidas a los suites originales de Field, Workspace y CAD. Verificación directa en V8 del código original: sintaxis de seis fuentes/pruebas PASS; CAD 8/8 entradas espurias rechazadas, decimal valido; malla ausente no equivalente; posición y tiempo no medidos rechazados. Esto no es verificación de instalación real ni prueba nativa Windows.
- La optimización/importación de 3,008 archivos (#117) está expresamente **pospuesta por decisión del propietario**, sin eliminar capacidades existentes.
- No publicar release ni afirmar cierre del producto hasta pruebas CI del último SHA, 2D/3D con QuickCup y casos del propietario, interfaz completa y aceptación visual en Windows. Matriz: `docs/GRANADA_INTEGRAL_2026-11-19.md`.

## 2026-11-19 — FoamLens v1.8.21 PUBLISHED: recovered original Field case catalog and initially empty 3D canvas

- [Published public stable v1.8.21 release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.21) is non-draft/non-RC, with original 64-bit Windows Setup/Portable and two SHA-256 sidecars. Exact source commit: `98f5a95895a402b9f52783c555b5dbbeebea3268` from PR #370.
- [Protected native Windows scientific QuickCup, installed/Portable smoke, multi-size visual and publication run](https://github.com/michels-lab/FoamLens/actions/runs/44594122858) **SUCCESS**. [Independent audit of actual public Windows PE downloads and their SHA-256 sidecars](https://github.com/michels-lab/FoamLens/actions/runs/44595471470) **SUCCESS**.
- User-provided v1.8.18 screenshot had live C14 original 3D meshes; v1.8.20 screenshot had A B14 with empty Region/Field/time and B C14 without rendering because linked B requires A's measured time. Source fix restores initial A to a genuinely-ready loaded case if available, and enumerates all original imported cases in B/C/D even if not yet renderable. New regression exercises incomplete B14 and ready C14/D14 with preserved independent user choice and late field indexing.
- No source OpenFOAM values, simulation results, interpolation, camera math or styling CSS changed. Lack of physical 3D inventory remains scientifically unavailable, not a fabricated frame.
- **Scope of verification:** CI does not independently prove B14's user's exact imported mesh/field contents, final 125–200% physical monitor/DPI aesthetics or owner approval. Historical G37 stress workflow is still pinned to original v1.8.10 and failed its own version drift precondition on this v1.8.21 main; that job did not run six native cycles for the current version and must not be claimed as a passed stress test. The protected release and independently audited public binaries DID pass.
- Candidate entry below predates these passed publication checks.

## 2026-11-19 — FoamLens v1.8.21 3D-case recovery source candidate

- Owner v1.8.20 Windows images: A B14 selected with no Region/Field; B C14 gradRho selected but no measured t because linked to A, so both GPU canvases blank. A separate older v1.8.18 screenshot shows actual working C14 geometry, axes and physical legends. The case-catalog UI omitted not-yet-ready cases from B/C/D, incorrectly conflating import with eligibility.
- Original code fixes: B/C/D list all imported cases with accurately annotated 3D readiness, preserve their authoritative independent selectors and changes, and recover initial empty A to a genuinely ready original OpenFOAM case if available. No original numerical field values, source timestamps or solver data changed; no more visual CSS churn during this correction.
- New production-function regression includes unready B14, ready C14/D14, B/C/D full catalogs, preserved explicit case choice and late indexing; A mount selects first real ready case when current selection has no 3D inventory. Existing QuickCup and native Windows tested on branch PR #370 before source release candidate creation.
- UNPUBLISHED pending exact-source protected Windows QuickCup, Setup/Portable process and visual provenance gates and independent public SHA-256 verification. The owner’s installed real cases and preferred interface are not certified by CI screenshots.

## 2026-11-18 — FoamLens v1.8.20 PUBLISHED: native Field screenshot corrections confirmed in public Windows binaries

- **Release v1.8.20 verified:** [Setup and Portable Windows executables with both SHA-256 sidecar files](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.20), non-prerelease/non-draft, published from exact source `d1d1d9bd65a8d5cba3963ca155e6961dfdeb0d22`. Previous source-only candidate entry below predates the completed release.
- **Exact-source protected build and publication:** [GitHub Actions 44405665755](https://github.com/michels-lab/FoamLens/actions/runs/44405665755) **SUCCESS**: original QuickCup B13/VTK fixture, Windows original WebView2 source controls and field/region/scientific data, 64-bit Setup and Portable smoke, multi-size native workspace screenshots and signed-in artifact publication/checksum gate. Does not imply the Windows EXE has an Authenticode vendor signature.
- **Independent public binary audit:** [44407597973](https://github.com/michels-lab/FoamLens/actions/runs/44407597973) **SUCCESS**, including verification of downloaded actual public PE executable bytes/sizes and their SHA-256 sidecars, not merely presence of release metadata.
- **User's v1.8.19 screenshots addressed in source:** original metal/mold native selects no longer fixed 30px (allow appropriate line boxes), case/field/timestamp captions and statistics bounded, 3-row subgrid eliminated because F2 inserts fourth Size grip, source A/B and C/D aligned by actual visual row without imposed horizontal/toolbar scrollbar. Derived Δ placed after source views. PR #369 integrated.
- **Acceptance distinction:** automation and source tests cannot certify final aesthetics or 125–200% physical Windows desktop rendering on the owner's device; final visual acceptance remains unverified. No independent CFD solver accuracy is inferred.

## 2026-11-18 — v1.8.20 Field visible-caption and select-baseline correction (candidate)

- User supplied installed v1.8.19 images showing selected native region fields clipped inside metal/mold dropdown boxes, B 3D title colliding with case dimensions and stats headings crowding card margins. Regression was not detected by previous native visual-asset existence tests.
- Source cause: `v24-field-f2-viewport-layout.js` inserts a real 10px Size/resize grip *between scene and caption*, but `v14-z-field-compare.js` enforced `grid-template-rows:subgrid` across only three spanning rows. Fixed by flex-column composition and actual row-based dynamic alignment, preserving the original case/field data and source controls.
- Native OpenFOAM material selects formerly had `height:30px` inherited with large text/padding: now text fits at `min-height:44px` using normalized fonts/line height. Caption and stats headings get bounded wrapping and no text shadow, while A/B and C/D remain genuine equal-width horizontal views. Δ is kept after the source C/D pair.
- Added tests that explicitly check the F2 fourth viewport child, clipped-native-select regression and actual toolbar alignment across A/B/C/D/Δ. v1.8.20 source remains UNPUBLISHED until protected original Windows QuickCup/Setup/Portable/visual and independent downloaded digest gates approve. No physical monitor acceptance claim.

## 2026-11-18 — FoamLens v1.8.19 stable no-scroll release: VERIFIED PUBLICATION

- **Actual public artifacts confirmed:** [v1.8.19 Windows Setup, Portable and both independent SHA-256 sidecars](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.19), published non-draft and non-prerelease from **exact** original source commit `16d3d3239b9b1baf1876eb493ffdf9025a38083d`.
- **Protected original Windows test and publication run:** [44393085250](https://github.com/michels-lab/FoamLens/actions/runs/44393085250) **SUCCESS**. Source-backed QuickCup B13/VTK scientific regression, Field playback/Case selection, 64-bit Setup/Portable process smokes, native viewport screenshots and exact SHA/asset publication gates passed.
- **Independent release audit:** [44395146854](https://github.com/michels-lab/FoamLens/actions/runs/44395146854) **SUCCESS**, verifies publicly downloadable real Windows executable bytes, sizes and SHA-256 sidecars. The previous candidate-only entry below predates publication.
- **UI regression addressed:** owner v1.8.18 comparison screenshot had unwanted horizontal scroll and inside-toolbar scrollbar plus duplicate automatically expanded material editors. This release fixes the original source (PR #367): A/B/C/D use equal width fitting columns with aligned canvas rows, actual per-view original Case selection always visible, Field/Region/Component and metal/mold controls opt-in. Physical field/region/clock provenance unchanged.
- **CI maintenance:** [PR #368](https://github.com/michels-lab/FoamLens/pull/368) integrated separately to regenerate file-governance reports on current main instead of rebasing conflicting concurrent audit commits; no OpenFOAM numerics or installed binaries altered.
- **Acceptance boundary:** native build evidence is not direct confirmation of how FoamLens looks on the owner's actual 125–200% DPI Windows display. No independent CFD solver accuracy or owner aesthetic approval is claimed. Public GitHub binaries may remain unsigned and trigger SmartScreen.

## 2026-11-18 — FoamLens no-scroll 3D Field comparison v1.8.19 candidate

- Owner screenshot from installed v1.8.18 demonstrates the added horizontal scrollbar and redundant vertically scrollable material/field menus, even though A and B share one row. This contradicts the actual requirement for fully fitted, truly side-by-side views.
- Source PR #367 removes the fixed 350px minimum and scroll gutters, stops per-toolbar internal scrolling, and gives A/B and C/D consistent GPU canvas baselines through CSS subgrid rows. Original A/B/C/D Case controls stay directly visible; advanced field/material settings remain accessible under explicit details disclosures without fake scientific data.
- Versions synchronized to 1.8.19 in native project, installer and HTML; version-consistency and original Windows QuickCup/G5/regression gates remain required. THIS ENTRY IS A CANDIDATE RECORD, NOT PROOF OF RELEASE. Previous v1.8.18 public Setup/Portable remain valid until the new release is independently verified.

## 2026-11-18 — CONFIRMADO: FoamLens Desktop v1.8.18 estable publicado

- **Distribución REAL verificada:** [release oficial v1.8.18](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.18), no borrador ni prerelease, con cuatro assets públicos: `FoamLens-Setup-v1.8.18.exe`, `FoamLens-Portable-v1.8.18.exe` y sus dos `.sha256`.
- **Fuente exacta publicada:** [`e5b502e8356f964f117820e16a5cb5cda300083b`](https://github.com/michels-lab/FoamLens/commit/e5b502e8356f964f117820e16a5cb5cda300083b). [Run nativo original `44381050449`](https://github.com/michels-lab/FoamLens/actions/runs/44381050449): QuickCup de origen original, versión, WinForms/WebView2 instalado/Portable, evidencia visual G5 y publicación completa **SUCCESS**.
- **Validación independiente pospublicación:** [`44382486071`](https://github.com/michels-lab/FoamLens/actions/runs/44382486071) **SUCCESS**, incluyendo confirmación del tag y descarga de los ejecutables reales públicos para cotejar bytes PE, tamaños y SHA-256. No se asume firma Authenticode: instaladores directos pueden disparar SmartScreen.
- **UX de propietario incorporada:** PR #366, A/B/C/D lado a lado y alineadas con dos columnas, controles legibles, casos/regiones/variables seleccionables en cada vista, tiempos físicos enlazados o independientes y escena original de metal/molde sin renders vacíos intermedios. La validación visual física en monitor Windows DPI 125–200%, estética final del propietario y precisión CFD independiente no se pueden afirmar por CI.
- **Historial de candidato:** la entrada cronológicamente anterior que sigue debajo dice UNPUBLISHED porque se redactó **antes** de ejecutar la publicación; este registro posterior documenta que dicha condición se resolvió.

## 2026-11-18 — Granada Field A–D integrated release candidate v1.8.18

- Corrected the source CSS 980px comparison breakpoint that forcibly stacked B under A, independent of the actual loaded OpenFOAM case. A/B and C/D now retain two genuine columns; narrow displays scroll horizontally instead of falsifying the side-by-side presentation.
- Original source, real case, region, field and component menus remain immediately editable in each viewport. A fixed-height, independently scrollable toolbar keeps the GPU canvas top aligned even when a pane has extra physical-time or region controls. Increased actual font/target dimensions and let full source captions wrap rather than hide case names.
- Anti-flicker atomic original Field metal/mold source loading landed on main at 963aa710; an original controller regression followed at e7f3ecb. This release candidate includes both, not the previous v1.8.17 distributed binaries.
- Added source regression to prohibit silent one-column fallback and 9–11px controls, plus the existing case independence and playback test suites. Early Field/G2 and repository ownership GitHub Actions must be verified for the **final candidate SHA**, as must exact original Windows Setup/Portable build and true native visual evidence.
- v1.8.18 remains UNPUBLISHED in this candidate entry. Release must not be claimed without GitHub assets and public downloaded SHA-256 sidecar audit. Independent Windows monitor DPI 125–200%, owner aesthetics and scientific validity are not certified by synthetic tests.

### G5/G19 — prueba real del nuevo auditor Windows (2026-11-17, corrida #44173360152)

- **Fixture original aprobado**: QuickCup B13 y pruebas originales de runtime, Windows instalador/setup, EULA y capturas Home/About/Data/Field aprobaron antes de la nueva auditoría.
- El `make_visual_evidence.py` generó **18 archivos** capturados para Setup/Portable (9 por variante, incluidos suplementos), mientras la matriz G5 de nueve workspaces necesita 36 celdas y los cuatro workspaces fuente cubren 16 celdas nominales.
- El auditor más estricto encontró **cinco celdas con imágenes exactamente idénticas a otra captura del mismo workspace**, por lo que solo **11/36 celdas tuvieron hashes de imagen independientes**. No implica necesariamente copia de imágenes: dos ejecuciones pueden producir píxeles iguales; la política ahora informa `indistinguishable-same-workspace` como advertencia y **no cuenta esa segunda celda**, manteniendo el estado `INCOMPLETE` y bloqueando release.
- **Fallo de integración observado:** la primera ejecución del nuevo informe marcó `INVALID` y PowerShell propagó el código de salida del auditor como fallo del build (`44173360152`, paso G5), a pesar de aprobar los tests del producto. Se corrigió la distinción entre la calidad del binario (build) y la evidencia de publicación (`--strict` del publish). En el build, conservar HTML+JSON y advertencia sin eliminar QA original; en publish, error explícito si no son 36 celdas verificables.
- **Evidencia:** <https://github.com/michels-lab/FoamLens/actions/runs/44173360152>; pruebas cruzadas G5 en el run <https://github.com/michels-lab/FoamLens/actions/runs/44173360329>. Esta revisión de causa aún requiere nuevo CI exacto posterior a los commits. No inferir DPI físico ni aprobación visual.

## 2026-11-17 — Granada G5/G19: manifest de 36 pantallas y bloqueo real antes de publicar

- **Hallazgo verificable:** `.github/workflows/build-foamlens-desktop.yml` guardaba capturas originales de Windows Setup y Portable únicamente para Home, About, Data y Field (dos anchos por variante: **16 de los 36 espacios G5**), mientras el paso de publicación exigía solo esas cuatro superficies. Esa aprobación parcial no demuestra la jerarquía Time Series, comparación Field A–D, Analysis, Review o Live exigida por #177/#238.
- **Corrección QA ejecutable:** cada build ahora ejecuta `tools/test_granada_visual_review.cjs`, genera un **HTML offline y JSON** ligado al SHA exacto del código y a los bytes SHA-256 de Setup/Portable; inserta en el resumen de GitHub Actions los espacios capturados, faltantes y estado (`INCOMPLETE` no es aprobado). Conserva esos informes en el artifact Windows sin publicar artefactos ni casos físicos.
- **Barrera nueva de release:** la tarea `publish` vuelve a comprobar con `--strict` la cobertura **36/36** de los nueve workspaces, dos tamaños y los dos binarios distribuidos, antes de invocar `gh release`. El build de investigación puede continuar con matriz parcial, pero un release estable no puede declararse listo por los 16 originales. La revisión estética humana y el DPI físico 125–200% siguen pendientes y no se infieren de esta matriz.
- **Fallo adicional de procedencia visual:** el auditor G5 anterior rechazaba la misma imagen en *pestañas diferentes* pero permitía reutilizar los mismos bytes entre Setup/Portable o entre tamaños **de la misma pestaña**. Ahora rechaza cualquier PNG repetido en dos espacios diferentes, sin contarlo doble. Regresiones: duplicado entre variante, entre tamaño, imagen duplicada entre tabs, matriz 16/36 incompleta, verificación de workflow de publicación y de bundles.
- **Límites de aceptación:** el reporte no crea imágenes faltantes, no finge que un test sintético es captura nativa ni que CSS DPR representa DPI del sistema operativo; la v1.8.14 pública sigue intacta. **Pruebas de CI exactas pendientes al abrir PR**. No RC ni actualización de versión sin gate #238.

## 2026-11-17 — Operación Granada Field A–D: entrada de tiempo físico independiente y etiquetas seguras

- **Reproducción en fuente original `main`:** `fcSetIndependentTime('B','')` aceptaba el selector vacío como `t=0` porque `Number('')===0`; llegó a pedir un nuevo frame, aunque el usuario no seleccionó ningún tiempo físico. El fallback `fcEsc` devolvía texto externo OpenFOAM sin codificar cuando `fvEsc` no estaba disponible o lanzaba excepción; los selectores de tiempos y contextos de Field reutilizan ese escaper.
- **Corrección funcional:** reutilizar el parser físico `fcPhysicalNumber` ya usado por el motor original de comparación, rechazando `null`, blancos, booleanos, literales hex/bin/oct, infinidades y timestamps con texto, pero **aceptando `0`/ `0.0e0` reales** de OpenFOAM; mantener estado y frames de B/C/D independientes. Codificar `& < > " '` en el fallback de `fcEsc`; conservar el helper original `fvEsc` cuando existe.
- **Pruebas añadidas** en `desktop/tests/field-compare.test.cjs`: 15 entradas negativas + 2 positivas de tiempo real, rechazo sin lectura de frame, B/C sin interferencia, bloqueo al enlazar tiempos y etiquetas hostiles literales, también bajo error de `fvEsc`.
- **Verificación directa actual:** funciones originales parcheadas ejecutadas con catálogo físico de B/C; todas las entradas inválidas rechazadas, timestamps válidos cargaron únicamente sus propias vistas y el fallback escapó la entrada hostil. Compilación sintáctica del módulo y test PASS. CI exact-head Windows/Ubuntu, instalador/Portable, QuickCup y WebView2 **pendientes**.
- **Límites:** no interpolar, no crear campos medidos ni modificar solver, física, geometría CAD o perfiles. Sin release automático; gate #238 y aceptación real DPI siguen separados.

## 2026-11-17 — Operación Granada T1.2: fracciones adimensionales y procedencia científica (sin release)

- **Fallo original reproducido después de #349:** una curva `alphaL` con unidad real `-` y dimensiones OpenFOAM `[0 0 0 0 0 0 0]` mostraba unidades vacías y `incompleteUnits=true`. El inspector no enseñaba el caso/región de las curvas ordinarias y no advertía por separado dimensiones malformadas o ausentes.
- **Corrección fuente:** `tsdDimensionPowers` reconoce siete exponentes finitos originales; `-` solo se clasifica como adimensional válido con dimensiones y cantidad verificadas, nunca con `[0 0 0 1 0 0 0]` ni metadatos incompletos. El inspector enseña caso/nombre/región originales, usa `fieldHistoryEvidence` cuando está disponible, informa `incompleteDimensions` e `incompleteUnits`, y avisa en español/inglés sin inferir resultados ni mezclar unidades físicas.
- **Regresión ampliada** en `desktop/tests/timeseries-provenance.test.cjs`: adimensional válido, cuatro metadatos dash inválidos, caso numérico 0, B3 metal/C3 molde, unidad ausente, dimensiones ausentes y aviso en panel DOM. Se reutiliza el test ya listado en CI.
- **Comprobación local de producción:** seis aserciones directas PASS; CI Windows/Ubuntu exact-head y paquete Windows deberán verificarse después de la PR. Ningún cambio en CFD, Field A–D, CAD, archivos experimentales, release pública o datos privados.
- **Release:** GitHub latest sigue siendo **v1.8.14** (2026-11-13 UTC); esta mejora aún no está publicada. #146, #176 y #238 permanecen abiertos y la aceptación física/visual no se infiere de tests.

## 2026-11-17 — Operación Granada T1: identidad de tiempos físicos y seguridad de opciones (sin release)

- **Código propietario:** `desktop/src/FoamLensDesktop/frontend/v14-dual-timeseries.js`, rama `fix/granada-t1-source-identities-20261117`. No se modificaron los modelos de temperatura/CFD, datos, solver, exportación, CAD ni las vistas A–D de Field. Las PR históricas G5/G8 sobre capturas nativas siguen independientes.
- **Reproducción negativa sobre `main`:** `tsdIndexedPhysicalTimes(['0x10','0b101','0o7'])` generaba tiempos `[5,7,16]` por la coerción general de `Number()`, pese a que esas cadenas no son directorios de tiempos físicos decimales de OpenFOAM. También `tsdEsc()` devolvía texto hostil sin codificar cuando el helper global `esc` no estaba disponible.
- **Corrección de producción:** aceptar solo etiquetas originales finitas en notación decimal/científica con signo; rechazar bases JS hexadecimal/binaria/octal y etiquetas incorrectas sin inventar fotogramas. Codificar caracteres HTML tanto en etiquetas de campos como en `value` dinámicos de casos. Mostrar unidades de un campo solo si existe su etiqueta real (sin `[undefined]`, `[]` ni unidades deducidas).
- **Regresión permanente:** se ampliaron `desktop/tests/timeseries-source-catalog.test.cjs` y `desktop/tests/timeseries-provenance.test.cjs` para cubrir bases no decimales, alias numéricos válidos, etiquetas maliciosas, identificadores de caso y unidades ausentes. Los dos archivos ya están registrados en el manifiesto original del workflow Windows.
- **Prueba realizada en este bloque:** seis comprobaciones dinámicas de las funciones **exactas** extraídas de la nueva fuente y sintaxis de tres archivos cambiados: PASS. Estas comprobaciones **no son** el CI completo, importación OpenFOAM real ni prueba Windows instalada; la integración debe esperar ese veredicto exact-head.
- **Verdad de publicación verificada:** GitHub `releases/latest` informa **v1.8.14** estable publicada el 2026-11-13 UTC con Setup, Portable y dos SHA-256 sidecars. Se corrigió el estado desactualizado de `README.md`. Estos cambios T1 **no están** en esos binarios ni constituyen un release nuevo.
- **Pendientes independientes:** completar CI Windows de la rama y aceptar visualmente UI/escala real; `#146` (historias entre casos/metadata multidimensional), `#176` (Time Series T2), `#238` (siguiente release) siguen abiertos. Prohibido afirmar pruebas físicas, validación experimental, merge o distribución por la sola presencia del parche.

## 2026-11-10 — Operación Granada Field F2: cancelación real de resize A–D y propiedad de puntero (sin release)

- **Fallo reproducido en controlador original:** `pvGrip` instalaba la misma rutina de guardado en `pointerup`, `pointercancel` y `lostpointercapture`. Así, después de un cambio provisional de altura mediante `pointermove`, cancelar el gesto guardaba el tamaño en `foamlens.field.f2.viewheights.v1` como si se hubiera confirmado. Además, un `pointerup` de un puntero distinto podía finalizar el arrastre activo. Prueba negativa directa sobre la fuente original falla; la fuente corregida pasa.
- **Corrección en los controles originales:** un único propietario `pointerId` puede mover y finalizar el resize. `pointerup` confirma con la última coordenada válida de ese mismo puntero; `pointercancel` y `lostpointercapture` devuelven la variable CSS `--pvHeight` original, o eliminan el estilo temporal si antes se usaba la altura predeterminada, y **nunca persisten** el gesto cancelado. Se mantiene el control por teclado y los límites existentes de altura; no se altera la cámara, malla, casos ni tiempo físico.
- **Pruebas regresivas:** `desktop/tests/field-f2-runtime-interactions.spec.cjs` ejecuta la función `pvGrip` de producción; comprueba que otro `pointerId` no mueva/cancele/guarde, cancelación sin guardado, pérdida de captura y restauración del estilo por defecto, confirmación con la posición final (no un `getBoundingClientRect` que aún no se actualizó), prevención de doble finalización y teclado. La regresión da **FAIL en el código previo** y **PASS con la corrección** en ejecución directa. Se espera resultado oficial de la suite F2 de Windows/Ubuntu y del build empaquetado Windows antes de integrar.
- **Alcance:** cambio de UX y estado persistido del tamaño de viewports, sin tocar validación científica o datos experimentales. La aceptación visual con Windows/DPI instalado y FreeCAD real continúa como pendiente general. No RC ni release.

## 2026-11-10 — Granada Field 3D: regiones A–D con catálogo tardío y componentes válidos (sin release)

- **Reproducción funcional:** en `desktop/src/FoamLensDesktop/frontend/v14-z-field-compare.js`, `fcPhysicalChoiceList` creaba una opción de campo vacía cuando un caso OpenFOAM estaba siendo indexado, pero **nunca** la reconciliaba al llegar posteriormente sus campos reales. Además iniciaba `component:'value'` incluso para campos vectoriales, cuyos componentes del motor son `magnitude/x/y/z`; el menú podía mostrar un componente diferente al solicitado por el renderizador. `fcPhysicalMenu` almacenaba una clave derivada sólo de región, visibilidad y selección: aunque llegaran campos nuevos en el mismo caso, omitía regenerar sus opciones.
- **Corrección en fuente:** `fcReconcilePhysicalChoice` selecciona exclusivamente un `fvFieldGroups` real y su `fvFieldComponents` válido, preservando selecciones existentes válidas y preferencias de visibilidad/opacidad/paleta. Regiones con catálogo vacío permanecen sin campo inventado. Se aplica al primer descubrimiento y a cambios de catálogo en B/C/D y a los menús físicos de A. La firma del menú incluye nombres, tipos y componentes reales para refrescar opciones cuando termina el indexado. Al cambiar de campo en A, el menú original reconstruye sus componentes inmediatamente; B/C/D utilizan su ruta de carga existente.
- **Regresiones de interfaz/física:** la suite propietaria `desktop/tests/field-multiview-ux.test.cjs` comprueba catálogo inicialmente vacío, llegada de U/T con componente vectorial magnitud, elección manual Z persistente, desaparición de U y cambio a T escalar, opciones reales nuevas sin cambiar la selección actual y render de componentes válidos en A/C. La prueba directa ejecutada sobre el código propietario pasó. El workflow `Field playback and camera usability` debe ejecutar la suite de forma oficial antes de integrar; la aceptación instalada Windows y DPI continúan pendientes.
- **No se modificaron** casos, mallas, datos experimentales, algoritmos de OpenFOAM, tiempos físicos ni resultados de solidificación. Sin RC, versionado ni publicación; trabajo en la misma rama hasta completar CI.

## 2026-11-09 — Granada Time Series #176: Build/Cancel y progreso siempre visibles en compacta (G8)

- **Defecto reproducido en fuente:** `v28-granada-compact-timeseries.js` fijaba `#timeSeriesControls` a `max-height:225px;overflow-y:auto`. El módulo original G3 `v24-granada-timeseries-t2.js` colocaba los controles reales `#fwBuildFieldHistories`, `#gr176Cancel`, `#gr176Pending` y `#fwTsStatus` al final de `#gr176HistoryCard`, detrás de filtros y selectores. En ventanas compactas era necesario desplazarse para construir, cancelar o leer el progreso de una generación real.
- **Corrección funcional:** `dockHistory(compact)` reubica temporalmente, **sin clonar**, `gr176HistoryActions`, `gr176Pending` y `fwTsStatus` del DOM propietario al inicio del panel de Time Series, en un dock `position:sticky;top:0`. Los listeners del generador, la cancelación por época y los estados originales siguen unidos a sus mismos elementos. Al volver a Data alternativo, ampliar ventana o salir de Data, restaura exactamente sus padres y orden mediante anchors nativos. Aumenta el límite de altura del panel compacta a `clamp(290px,40vh,460px)`. El atajo de generación se habilita si existe el generador G3 real aun sin el `<details>` histórico usado exclusivamente para refresco.
- **Regresión negativa y de ciclo:** `tools/granada_g8_compact_timeseries.test.cjs` extiende la maqueta DOM para verificar identidades de los controles y listener previo, dock sticky y conteos reales, retorno ordenado de los nodos con wide/tab/reentrada, foco en selector original y ausencia del ancla obsoleta. El workflow dedicado corre Node 22 en Ubuntu y Windows; su resultado para el HEAD exacto queda **pendiente de CI** hasta completar la ejecución oficial. Las pruebas visuales de Windows instalado y su DPI siguen sin aceptación humana; no se genera release ni RC.
- **Control de ejecución de CI (2026-11-10):** el nuevo código reparó el defecto G58 en fuente y pasó Node G8 Windows+Ubuntu, G7–G11 y ownership en el SHA `eca111ceed76efd49cb87174ea737a30f60ff692`. Sin embargo, el build [42840299486](https://github.com/michels-lab/FoamLens/actions/runs/42840299486) quedó **cancelado** al avanzar una edición posterior sólo de documentación; por tanto **no hay prueba nativa completada** para esta corrección. Tras agregar pruebas explícitas de restauración en Field y repinar el workflow al archivo final, debe completarse nuevo build Windows + QuickCup del HEAD sin más commits hasta conocer el resultado.
- **G58 nativo — fallo real identificado y corregido (2026-11-10):** el build Windows del HEAD anterior, run [42728855568](https://github.com/michels-lab/FoamLens/actions/runs/42728855568), rechazó el `properSurfaces` original: todos los controles eran visibles y los dos slots originales estaban presentes, pero `history.contains(build)&&history.contains(cancel)` dio **false**. La primera versión del dock había reubicado los controles fuera de la tarjeta científica #gr176HistoryCard. Se cambió `dockHistory` para anteponer la tarjeta científica completa y colocar el dock **dentro** de ella; Build, Cancel y progreso siguen originales y visibles, y los marcadores restauran tanto controles como el orden de las tarjetas al salir de compacta. El test G8 ahora comprueba literalmente el contrato nativo de `Program.cs`, el DOM padre, la posición inicial, los listeners, y ciclos compacta/ancha/otras vistas. **16 pruebas JavaScript directas PASS**, pero se requiere build y humo instalado del nuevo commit exacto; no se relaja la comprobación nativa ni se confunde con revisión humana.
- **Reparación de CI de integración:** la primera ejecución G7–G11 [42728206046](https://github.com/michels-lab/FoamLens/actions/runs/42728206046) falló porque la suite comparaba los hashes Git exactos del módulo G8 **anterior** y su archivo de pruebas anterior; no ejecutó los casos siguientes. Se actualizaron ambos hashes al código y tests nuevos verificados en `.github/workflows/granada-g7-g11-source-integration.yml`, conservando intactas las pruebas G7, G8, G10, G11 y las de identidad/series/unidades. La nueva ejecución oficial debe pasar para poder fusionar la PR #306; no se deshabilita la guardia de procedencia.
- **Límites:** cambio únicamente de presentación/DOM original y tests. No hay valores ni tiempos simulados, alteración de curvas, fuentes OpenFOAM, exportación, sincronización temporal física o cambios en casos científicos. El issue #176 permanece abierto hasta completar la aceptación visual integral.

## 2026-11-09 — Granada CAD #303: contrato coherente de capacidad de triangulación OCCT (sin release)

- **Defecto funcional en la rama CAD:** el host nativo `NativeCadOcctConverter.cs` acepta hasta **300000 triángulos** totales y `NativeCadOcctFreecad.py` limita igualmente a 300000, pero `cgBrepModels` de `v24-cad-surface-inspector.js` rechazaba cualquier sólido individual con más de **200000**. Una salida nativa correcta de un solo sólido de 250000 triángulos no aparecía en el inventario CAD pese a estar dentro de todos los límites del motor.
- **Corrección:** `cgBrepRegionTriangleCountOk` comprueba enteros en [1, 300000], sin coerciones, y se utiliza en la ruta real de importación. Permanece el límite global de 300000, las 24 regiones, el tamaño de STL y la validación estructural/nativa. No se reescalan unidades ni se generan geometrías sintéticas.
- **Regresiones:** `desktop/tests/cad-occt-native.test.cjs` verifica el caso negativo antiguo (200001, 250000 y 300000 deben admitirse como *conteos de una región*), rechaza negativos/fracciones/textos/>300000 y vincula explícitamente el contrato al máximo C# original. La prueba del conteo no es una validación de FreeCAD real; la conversión completa con FreeCAD/OpenCascade instalado y aceptación visual de Windows siguen PENDIENTES.
- **Integración de rama:** #303 se reconcilió con main tras integrar Field #304, Review #305 y validación experimental #272. Se preservaron los nueve archivos originales de #303 sin sobrescribir los cambios ajenos; este arreglo se añadió al mismo propietario. No se ha creado release ni RC.

## 2026-11-04 — Granada scientific validation: blank-as-zero and false one-time curve agreement (QA candidate)

- **Reproduced at original current-main core:** JavaScript `Number(null)`/`Number('')`/`Number(false)` silently yielded 0 s or 0 K (including +273.15 K for missing Celsius readings); `evCompareCurves` returned `valid:true` with RMSE from **one shared time** or two duplicate timestamps. Conflicting source readings at the same time also could be silently weighted/selected, producing misleading experimental metrics/phase events.
- **Original source correction:** `v14-experimental-validation.js` now accepts only genuinely finite numbers and nonblank numeric strings for physical samples/shift, rejects contradictory repeated timestamps, collapses identical repeats to one measurement, and requires at least two **distinct** overlapping physical times before comparing simulation and experiment. Unspecified/invalid experimental shift fails in original `evRunValidation`; the Run control requires two experimental times. The earlier explicit `alphaL`/`alphaS` source-role safety and no-automatic-recalescence contract remain unchanged.
- **Negative regression:** `experimental-validation.test.cjs` covers missing/blank/null/boolean values, invalid time shifts, a single overlapping instant, repeated-only or conflicting times, legitimate identical deduplication, and the actual GUI function fail-closed path. Local JavaScript V8 core probes passed 12/12; exact branch Node + Windows WebView2 packaging and original experimental-owner validation **PENDING** until CI. No measured case, scientific model, release binary, installer/signing or private OpenFOAM source was modified.
- Latest published stable remains **v1.8.10**. Physical thermocouple/probe co-location #152, scientific interpretation and signed stable release #238 remain separate acceptance gates.

## 2026-11-09 — Granada Review: actualizar filtros al cambiar hallazgos existentes y navegar con teclado (#177)

- **Defecto reproducido en main:** el filtro original de Review observaba `#allFindings` exclusivamente con `{childList:true}`. Si un hallazgo conservaba su fila pero cambiaba el `span.findingSeverity` de WARNING a FAIL, o reemplazaba texto dentro de la fila, el filtro activo y el contador seguían reflejando el valor antiguo hasta otro evento. Un test negativo de observabilidad sobre el código original confirmó que los cambios de atributo/clase y nodos descendientes no estaban cubiertos.
- **Corrección de producto original:** el mismo `g4FindingsObserver` observa `childList`, `subtree`, `characterData` y sólo el atributo `class`, sin observar `hidden` (escrito por el filtro), evitando un bucle de observación. `g4FocusFirstVisibleFinding` permite que Enter/flecha abajo en la búsqueda enfoque la primera fila original visible, sin copiarla ni tocar `currentFindings` o severidades de origen. Pista y etiquetas de búsqueda bilingües.
- **Prueba negativa funcional:** `granada-177-g4-review-live.spec.cjs` instrumenta el `MutationObserver` real mediante un DOM simulado y ejecuta la ruta original de filtrado frente a cambio de severidad interno, cambio de texto/nodos anidados, ausencia de bucles por `hidden` y navegación Enter/flecha abajo, además de sus pruebas originales de Review/Live. Se ejecutó el archivo real completo en un motor V8 con compatibilidad `fs/path/vm`: **PASS**. La validación oficial Node Windows/Ubuntu del SHA y la revisión visual Windows instalado siguen PENDIENTES.
- **Seguimiento de CI (9-nov, primera corrida de PR #305):** Ubuntu y Windows fallaron en la nueva prueba, no en el producto, porque `node:assert/strict` considera distintos los prototipos de un arreglo `attributeFilter` creado en `vm.runInNewContext` frente al arreglo literal del test. Se sustituyó la igualdad profunda entre realms por dos verificaciones primitivas `length` y elemento `'class'` sin debilitar la especificación. Se requiere CI repetido del HEAD nuevo antes de marcarlo verde.
- **Alcance:** solo módulo Review/Live y pruebas G4. No se alteran lectores OpenFOAM, datos científicos, Live run engine, casos originales, versión, binaries públicos ni release; #177 permanece abierto hasta completar aceptación UX.

## 2026-11-09 — Granada Field: mostrar sólo sincronización temporal comprobada en vistas 3D (#145 / #177)

- **Defecto reproducido en el código main anterior:** `uxTimeText(null)`, `uxTimeText('')` y `uxTimeText(false)` devolvían `0 s` por `Number(...)`, aunque no exista un cuadro de tiempo físico medido. `fcSyncText({ok:false})` devolvía «Nearest / Más cercano» incluso cuando el resolvedor original había rechazado la sincronización Exact/Interpolated. La banda de comparación Field podía afirmar «Nearest» con `fcState.sync=null` y mostrar un modo Δ sin cuadro sincronizado.
- **Cambio real en propietarios existentes:** `v17-workspace-ux.js` reconoce números físicos finitos (incluido cero verdadero), exige `sync.ok===true`, comprueba límites físicos en interpolación y muestra «Not synchronized / Sin sincronizar» cuando no existe tiempo comparado. El distintivo Δ presenta «No frame / Sin frame» en vez del modo de cálculo si no hay sincronía. `v14-z-field-compare.js` usa el estado `ok` y los tiempos de origen del resolvedor, conservando mensajes Exact, Nearest e Interpolated sólo para frames válidos. No se alteran algoritmo de tiempo, resultados, lectores OpenFOAM, geometría ni renderizadores.
- **Regresión negativa con código original ejecutado en V8:** `field-compare.test.cjs` ejercita el resolvedor real y el badge real contra Exact fuera de coincidencia, Interpolated fuera de rango, cero verdadero y traducción ES; `workspace-ux.test.cjs` ejecuta el controlador de estado original con tiempo ausente, cero real, coincidencia Exact, Nearest, Interpolated y sus límites, estado Δ y localización ES. El código previo se reprodujo devolviendo valores falsamente positivos; las funciones de producción corregidas pasan los casos nuevos directos.
- **Compuertas aún no satisfechas:** validar suites Node completas en CI de este SHA, Windows WebView2, Setup/Portable con fuentes reales, vistas A–D y aprobación visual del propietario. No mezclar con PR CAD #303 ni científica #272. Sin versión, RC, prerelease ni publicación.

## 2026-11-04 — Granada Field: 3D + Perfil espacial simultáneos sin perder el estado de Data (#177)

- **Alcance funcional visible:** el Field existente sigue teniendo su única pestaña de navegación `3D`. Se añadió un botón auxiliar **3D + Profile / 3D + Perfil** en la cabecera permanente de la tarjeta 3D, **fuera del `tablist` y de la barra `fwWorkspaceBar` que el Ribbon oculta**, que activa opcionalmente `fwGrid.layout-split`: a la izquierda el renderer 3D real y a la derecha el gráfico de perfiles original de la superficie `FoamLensPlotSurfaces.field`, sin copiar canvas, campos ni valores y sin inventar observaciones.
- **Protección de Data:** antes de activar la superficie Field, el gestor de gráficas guarda la selección, pins y eje de Data. Sólo se toma prestado el selector `profileControls` del DOM original hacia `fw2DControlsHost`; no se mueve `timeSeriesControls`, su generador T2 ni los controles de logs. `FoamLensPlotSurfaces.activate('field',host,{restore:true})` conserva los IDs y estados propios. Al pulsar **Solo 3D** o la pestaña 3D, el selector de perfiles vuelve a su padre original y `FoamLensPlotSurfaces.activate('data',null,{restore:true})` restaura el contexto Data. Al navegar fuera del Field, `fwLeave` devuelve controles y resetea sólo el layout, dejando que el gestor registre la selección Field antes de reactivar Data.
- **No ruptura de contrato:** no se añadió una pestaña de navegación de perfiles a Field, ni se asignó un `currentDataView='profile'` global sin superficie aislada; el perfil se activa únicamente tras confirmar los hosts reales y el gestor de superficies. Si no hay perfiles, el mensaje existente `fwPlotEmpty` lo explica sin simular curvas.
- **Prueba real de control de estados:** ampliado `workspace-ux.test.cjs` para ejecutar las funciones originales `fwToggleProfileCompanion`, `fwSyncProfileCompanionButton` y `fwSetLayout` con el gestor de superficies aislado: `Data.timeseries → Field.profile → Data.timeseries`, gráfico 3D presente, controles de perfil prestados y devueltos, generador de Time Series sin mover, botón ARIA, renders 2D/3D simultáneos, cierre idempotente y entrada Field inactiva. La suite de UX de workspace ejecutada directamente con V8 y archivos originales pasó. CI Windows/Ubuntu y aceptación de pantalla con WebView2 instalado PENDIENTES.
- **Límites:** no se modificó OpenFOAM, la validación científica, los modelos de fase, ni el módulo `index.html` de Data/Time Series que pertenece a PR #277. Sin RC ni release pública; #238 sigue independiente.

## 2026-11-04 — Granada UX Time Series: generación de primera curva desde un panel vacío (#176 / #177)

- **Error reproducido del main**: ejecutando la función original `refreshTimeSeriesControls()` con cero curvas, `panel.classList.add('hidden')` ocultaba **todo** `#timeSeriesControls`, incluido el generador real `fwBuildFieldHistories` cuando ya estaba montado por T2. El usuario no podía generar su primera historia a menos que antes importara otra curva. La ejecución directa antes de la corrección confirmó `hidden=true` incluso con el generador presente.
- **Solución en propietarios originales**: `index.html` solo mantiene el panel visible en Data → Time Series si están montados `gr176HistoryCard` y el botón original; sigue ocultándolo al salir de Time Series o si el generador no existe. Con cero curvas, mantiene los selectores deshabilitados y muestra orientación bilingüe hacia las fuentes OpenFOAM reales, sin simular datos. `v24-granada-timeseries-t2.js` vuelve a revelar el panel cuando la instalación T2 sucede **después** del refresco original con cero curvas, evitando depender del orden de inicialización.
- **Regresión negativa original**: el test `granada-176-timeseries-ui.spec.cjs` ejecuta el `refreshTimeSeriesControls()` real extraído del HTML y verifica cero curvas + generador montado, vista Profiles ajena y generador ausente; también monta T2 sobre un contenedor inicialmente oculto y comprueba que el Build original se conserva. El archivo de tests original más el código real se ejecutaron mediante V8 con `fs`/`vm` adaptados, sin excepciones ni regresiones observadas en sus checks síncronos y asincrónicos. Esto no equivale a WebView2 instalado o a CI Node.
- **CI Windows/Ubuntu y empaquetado**: pendiente del nuevo SHA final. Mantener el issue #176 abierto por aceptación visual física y #238 por firmado/Setup/Portable estable; sin nueva release ni RC, sin validación experimental.

## 2026-11-04 — Granada profunda Time Series: Generar primera historia con 0 curvas (#176 / #177)

- **Defecto de interfaz reproducido en main:** `refreshTimeSeriesControls()` en el `index.html` original ocultaba **todo** `#timeSeriesControls` si `timeSeriesOptionsBase()` devolvía cero series. Eso también ocultaba el generador real de historias OpenFOAM que la integración T2 había trasladado al mismo panel: justamente no se podía generar la **primera curva**. Reproducción ejecutada en el controlador original: 0 curvas + generador presente = `panel.hidden` verdadero; el mensaje pedía cargar series de probe incluso cuando existían campos OpenFOAM listos para Build.
- **Corrección de los propietarios:** `index.html` distingue un generador realmente montado (`#gr176HistoryCard` y `#fwBuildFieldHistories`) de un panel sin fuentes y mantiene accesibles **Crear historia / Generar** sólo dentro de Data → Time Series. No inventa curvas, campos ni resultados; mantiene «0 curvas», deshabilita la variable 2 y ofrece guía bilingüe sobre qué generar. `v24-granada-timeseries-t2.js` también restaura la visibilidad al instalar el generador después de la primera actualización en vacío (montaje tardío).
- **Cobertura negativa real:** ampliado `granada-176-timeseries-ui.spec.cjs` con la ejecución de `refreshTimeSeriesControls()` extraída del `index.html` de producción: cero series con generador, vista Profiles ajena, sin generador y montaje T2 posterior a panel oculto. Suite original completa: **16/16 comprobaciones pasadas ejecutadas directamente en V8** contra archivos del branch, sin falsear que esto sea WebView2 instalado. CI Windows+Ubuntu, empaquetado nativo y revisión visual propietario **PENDIENTES**. No hay autorización para release/RC y la versión estable pública continúa v1.8.10.
- No se ha retomado validación científica experimental. Continúa abierto #176/#177 para aceptación UX completa y la compuerta de publicación firmada #238.

## 2026-11-04 — Granada Field A–D: falla de sincronización de controles y menú de regiones (#145 / #177)

- **Hallazgo reproducido en el código fusionado:** `fcSyncToolbars()` en `v14-z-field-compare.js` recorría las barras reales `forEach(bar => ...)`, pero terminaba llamando `fcPhysicalMenu(toolbar.dataset.fcToolbar)`: **`toolbar` no estaba definida**. Ejecutar la función original con una barra B y un selector real simulado producía `ReferenceError: toolbar is not defined`. Este error abortaba el refresco de menús de regiones físicas por vista; los selectores principales podían actualizarse parcialmente antes del error.
- **Causa de cobertura insuficiente:** `field-multiregion-views.test.cjs` solo verificaba que la cadena incorrecta `fcPhysicalMenu(toolbar.dataset.fcToolbar)` estuviera presente, con lo cual un test verde legitimaba precisamente la referencia rota. No había un test que ejecutase el ciclo original de sincronización de barras A/B/C/D.
- **Corrección del propietario real:** sustituir la referencia por `fcPhysicalMenu(bar.dataset.fcToolbar)` en el módulo de comparación existente, sin crear nuevos controles ni cambiar valores, regiones, cámaras, GPU o resultados. Ajustada la aserción de cadena obsoleta en `field-multiregion-views.test.cjs`.
- **Regresión negativa funcional:** `field-multiview-ux.test.cjs` ahora extrae y ejecuta la **función original** con cuatro toolbars A/B/C/D y Δ, sus 16 selectores fuente, una fuente deshabilitada, actualización del caso/campo de C y aislamiento de B; exige un menú de regiones por vista y ningún `ReferenceError`. La misma prueba **fallaba en el main anterior** sin el arreglo (error observado), y pasó al corregirlo. También pasó ejecutando la prueba existente de las regiones independientes B/C, su geometría metal/molde y cotas XYZ mediante el archivo original en un entorno V8 de JS.
- **Estado exacto:** pruebas directas de función y archivos originales PASS. CI de GitHub, Windows WebView2/Setup/Portable en el commit final **PENDIENTES** hasta evidencia real. Mantener #145/#177 abiertos para revisión visual; sin cambios de validación experimental, sin nueva release ni RC. La versión pública sigue v1.8.10.

## 2026-11-04 — Granada Field F2: maximización recuperable y controles claros en A–D (#149 / #177)

- **Prioridad de producto:** interfaz y funcionalidad Field 3D A–D antes de más calibración científica. No se modifican fuentes OpenFOAM, valores numéricos ni validación experimental.
- **Defecto original:** al maximizar B, el botón seguía anunciando «Maximize» con `aria-pressed=true`; si esa vista se ocultaba mediante cambio de clase o se quitaba del DOM, el observador Field F2 solo miraba `childList` y podía mantener `pvFocus` sobre un panel invisible, ocultando las vistas restantes. No existía Escape contextual para salir, y el grid puede montarse después de DOMContentLoaded.
- **Corrección real en `v24-field-f2-viewport-layout.js`:** los controles de enfoque ahora muestran Maximize/Restore (Maximizar/Restaurar) y etiquetas accesibles según estado, con Escape limitado al grid Field 3D mientras hay foco. Observación de cambios de clase del grid, detección de vistas ocultas, desprendidas o sin ancho, restablecimiento automático y enlace de teclado en el momento real de descubrir el grid. Protección de idempotencia de etiquetas para evitar bucles con MutationObserver. Conservar cámara/tiempo/datos y el tamaño independiente de A–D.
- **Pruebas negativas:** ampliado el test de ejecución original `field-f2-runtime-interactions.spec.cjs` con maximizar/restaurar, accesibilidad EN/ES, Escape en foco y reposo, ocultamiento de B y extracción del DOM, sin modificar Field science. La ejecución directa del JS original y sus pruebas en V8 pasó; el CI oficial exact-head Windows+Ubuntu y la aceptación estética en Windows instalado quedan pendientes hasta reporte de GitHub. Este código aún no está en la release pública v1.8.10; no RC ni nueva release.

## 2026-11-04 — Granada Time Series: aclarar curvas vacías y campos aún no convertidos (UI, #176)

- **Prioridad del usuario:** se pospone la calibración/aceptación científica experimental para dedicar Granada a la interfaz real, controles, Time Series/Field, comparación y estabilidad de Windows. Las pruebas funcionales básicas siguen siendo necesarias; no interpretar un CI verde como aprobación física o científica.
- **Defecto UX existente:** el card de series temporales muestra «0 curves» sin explicar si no existe ninguna curva, si los filtros excluyen curvas cargadas o si hay campos OpenFOAM que todavía requieren generar su historia. El generador original de dos fuentes sí está a la vista en T2, pero carece de ese contexto.
- **Corrección en el módulo UI original** `v24-granada-timeseries-t2.js`: un estado vacío accesible y bilingüe se actualiza con el badge real y el catálogo real de series, distingue ausencia total frente a filtros activos y desaparece cuando hay curvas visibles. Emplea el observador DOM existente, sin duplicar acciones, modificar datos, inventar «Variable 0» o reintroducir menús colapsados. Mantiene visibles las dos fuentes originales, Build, Cancel y el progreso.
- **Segundo defecto UX corregido:** el progreso de 2 fuentes se sobreescribía con la última; ahora `state.progressBySlot` conserva los conteos originales de las series 1 y 2 sin mezclarlos, rechaza eventos tardíos/regresivos o de otra fuente y muestra ambas líneas de progreso hasta terminar/cancelar. El teclado **Escape** dentro del panel cancela una generación activa, invalidando el epoch original sin secuestrar Escape de otras vistas cuando está inactivo.
- **Regresión real del módulo:** `desktop/tests/granada-176-timeseries-ui.spec.cjs` ahora cubre tres estados de curvas, idioma ES, identidad del Build original, dos progresos simultáneos, eventos regresivos, cancelación con Escape y propagación de teclas ajenas. La ejecución directa del **módulo original** en V8 con DOM simulado verificó instalación real del módulo, dos fuentes 10/10 y 2/6, rechazo de progreso tardío y cancelación Esc con epoch invalidado; esto NO equivale a WebView2 instalado ni a CI Node. CI Windows/Ubuntu y revisión visual del propietario siguen **PENDIENTES**; sin mezcla con PR científica #272 y sin release. El backlog #176/#177 continúa abierto.

## 2026-11-03 — Granada experimental validation αL/αS ambiguity (isolated correction, PR QA pending)

- **Root cause in current main:** `v14-experimental-validation.js` accepted any `alpha` field as liquid-fraction evidence. A real αS field could invert solidification/remelting interpretation and liquid-fraction onset/completion. Earlier tests exercised only descending αL.
- **Implemented on branch `fix/granada-experimental-explicit-phase-role-20261103`:** explicit user-confirmed αL or αS source role (default unconfirmed), validated [0,1] dimensionless data, αS→αL normalization, fail-closed invalid thresholds/source metadata, provenance, source-role reset and conspicuous bilingual notice. Temperature validation remains independently available; no private case modifications or network use.
- **Negative regression added:** unconfirmed role, original solid fraction, invalid samples, non-dimensionless field, inverted thresholds; genuine `evRunValidation` run path now rejects phase conclusions while retaining quantitative temperature curve comparison.
- **Evidence truth:** JavaScript syntax checked with V8. Node CI, Windows native WebView2, physical case/calibration and owner acceptance **PENDING**; not merged, not released. Scientific tracker #153 and thermocouple mapping #152 remain independently open; stable release gate #238 remains blocked. [Full source note](GRANADA_EXPERIMENTAL_PHASE_ROLE_2026-11-03.md).

## 2026-10-27 — Granada G59c: exact Installed failure and lossless Data view restore (candidate)

- [Native original packaged Windows #40620213812](https://github.com/michels-lab/FoamLens/actions/runs/40620213812): Portable original QuickCup/T2/Field smoke **PASS** after G59b; Inno compiled/checksum/wizard **PASS**; Installed original real WebView2 state-restoration smoke **FAIL** because stored Data Catalog view returned as Time Series. No overall native acceptance, no release.
- Corrected source owner `v23-session-state.js`: rehydrate saved plot-surface state after mode navigation, which otherwise may clobber saved Data view. Added exact original-function negative Catalog-vs-Time-Series test and removed full private scientific `realCaseJson` from this error's public log. No data conversion, profile deletion, source impersonation or weakened scientific invariant.
- Must verify Windows/Ubuntu original state tests and exact final Windows Portable+Installed original source before merge; physical DPI/36 screenshots, Authenticode and stable release gate #238 remain open. Full investigation in [G59 source note](GRANADA_G59_TIMESERIES_MIXED_SOURCE_REFRESH_2026-10-27.md).

## 2026-10-27 — Granada G59: native Field-to-Data T2 visibility root cause (candidate, NO release)

- **Exact native red evidence:** [Windows original packaged run 40619306827](https://github.com/michels-lab/FoamLens/actions/runs/40619306827), original Portable WebView2 B13 at 1140px: genuine sources/regions, chart and 2 source panels present, but `visibleSources=false`, `buildVisible=false`, `cancelVisible=false` in source-authorized boolean-only diagnostics. The original hard G58 native test FAILED; no scientific data leaked in logs.
- **Root cause and source correction:** the original Field leave action in `v14-zz-field-workspace.js` blindly re-hid `#fwFieldTsControls` even after the existing G3/T2 Data workspace adopted the exact same DOM node. Corrected original `fwLeave()` to leave Data-owned controls visible while retaining legacy Field-owned hide, actual cancellation epoch, playback and inspector cleanup. No CSS overlay, invented controls, new scientific parser or distribution changes.
- **Same-failure regression:** `granada-176-timeseries-ui.spec.cjs` executes the genuine original `fwLeave()` in both real ownership modes and rejects the old hidden result. G59 also fixes the original 3D source catalog refresh when real postProcessing curves are already loaded, with corresponding direct original function fixture in `dual-timeseries.test.cjs`.
- **QA / release truth:** latest G59 integration SHA, Windows/Ubuntu source CI and native Windows Setup/Portable acceptance are **PENDING**; a green unit test is not native acceptance. See [G59 permanent log](GRANADA_G59_TIMESERIES_MIXED_SOURCE_REFRESH_2026-10-27.md), [#146](https://github.com/michels-lab/FoamLens/issues/146), [#176](https://github.com/michels-lab/FoamLens/issues/176), [#238](https://github.com/michels-lab/FoamLens/issues/238). Current public stable remains **v1.8.10**, no new tag/RC/release, still requires signed updater, physical DPI and owner screenshots.

## 2026-10-27 — Granada G58: native original Time Series wide/compact screenshot and two-source hierarchy

- After [G57 6/6 exact native scientific proof #40615421761](https://github.com/michels-lab/FoamLens/actions/runs/40615421761) passed, original #176/#177 Time Series review still has a real gap: native Field and generic Data had screenshot contracts, but the original Time Series two-source builder and both cases had **no dedicated actual Windows screenshot or visible-control acceptance**.
- G58 changes the **existing source-owned G3 style only**: original `gr176HistoryCard` is the container, with a unified responsive two-column grid for *both authentic source slots* at an actual 760px card content width, and a one-column layout below. Original headings, physical-state status, Build, Cancel and progress span both columns; original case/region/field/component selectors and source callbacks are reused unmodified. No new style package layered, no separate fake control IDs, no color/theme-wide changes.
- G58 extends original `CaptureScientificWorkspaceEvidenceAsync` in the packaged WinForms/WebView2 smoke after genuine B13 imported: switch the actual Data ribbon to Time Series at **1140 and 640 CSS px**, fail closed if genuine source `T` not selectable, existing source and generated-field cards, chart, both independent source slots, explicit Build, Cancel idle state, original field catalog and no horizontal card overflow are not present and rendered; capture **real Time Series PNG** for each size. Original G37 runner requires actual `time-series-wide.png` and `time-series-compact.png` (>10 KB) on all 6 native Portable/Installed starts, in addition to original Field PNGs. No private source images, filesystem paths, measured cells or PNGs uploaded; metadata-only booleans.
- Accurate acceptance: CSS width emulation 1140/640 is NOT Windows physical 125/150/175/200% OS DPI and screenshot existence is NOT human aesthetic acceptance; **#176/#177/#238 remain OPEN** for original 36-slot owner review and signed release. G58 CI and native QA need exact SHA proof; latest public stable v1.8.10 unchanged.

## 2026-10-27 — GRANADA G57 VERIFIED native source B13 6/6 + numerical G56 PASS

- **Exact native source:** [commit b2ff9e0819dca7e92de34a4ef4f39d9e2d654eca](https://github.com/michels-lab/FoamLens/commit/b2ff9e0819dca7e92de34a4ef4f39d9e2d654eca), verified by [Actions run 40615421761](https://github.com/michels-lab/FoamLens/actions/runs/40615421761): **COMPLETED SUCCESS**. Source-owned preflight jobs passed on **Windows and Ubuntu**; genuine Windows .NET/Inno packaged native job **COMPLETED SUCCESS**.
- **Source-backed numerical witness:** native job log 122576857897 emitted only sanitized `G57 SANITIZED numerical witness: original Portable B13 metal/mold source arithmetic and physical timestamps VERIFIED` at **2026-10-28 01:34:00 UTC**. The G56 path loaded real private B13 two-region `T` fields, generated original Time Series using original G55 guard, then recomputed arithmetic **unweighted** means over original parsed field cells at sampled real shared physical times; no OpenFOAM input files, cell values, user screenshots or session profiles uploaded.
- **Native 6/6:** same exact job logged `portable` cycles **1, 2, 3** and `installed` cycles **1, 2, 3**, all **success**; ended with `G37 genuine ORIGINAL B13 Play 6/6 PASS`. Original 1140/640 Play/Field gates and Inno install/uninstall maintained. G57 opt-in isolated WebView2 profile resolved the previously observed Installed 1/3 failure on this exact source; this sequence is verified, **not** an assumption of universal machine reliability.
- **Careful limits:** the independent *arithmetic re-reduction* is not a second external OpenFOAM parser, not an independent experimental cooling curve / phase-change solver validation, and does not prove recalescence. Actual owner 36-screen visual sign-off, physical OS DPI 125–200%, Authenticode publisher signature, secure updater acceptance, release gate [#238](https://github.com/michels-lab/FoamLens/issues/238) remain **OPEN**. [#146](https://github.com/michels-lab/FoamLens/issues/146) numerical original-source subgate now evidenced but full issue not automatically closed. **No stable release published; last public tag v1.8.10**.

## 2026-10-27 — Granada G57: real B13 source G56 witness passed but original Installed 1/3 failed

- Inspected [exact-source G56 native #40614131516](https://github.com/michels-lab/FoamLens/actions/runs/40614131516). Windows and Ubuntu source guards PASSED; native .NET / Inno Windows compile PASSED. Runner proceeded through original Portable 1/3 to **Installed 1/3**, and that transition is reachable only when original G56 numerical smoke evidence marker is present and original Portable native exit and Field checks pass. This establishes one real packaged B13 metal/mold Time Series arithmetic witness PASS on Portable, **not** 6/6 native acceptance. The original Installed 1/3 returned nonzero before `realQuickCupCompleted` was logged; original sanitized report stage was broad `webview2-or-host`, so exact Installed cause is UNKNOWN, not proven a thermal physics issue.
- Potential cause to test, NOT established: optional numerical witness manipulates Data Time Series and leaves session state in the same WebView2 profile used by subsequent normal Installed launches. G57 changes only `--smoke-test` with opt-in FOAMLENS_SMOKE_TIMESERIES_B13=1 to use a nested, distinct browser user-data directory; all six launch cycles still use the actual original binary, and five normal launches retain previous standard profile. No user-data deletion or migration. Source path of AppBundle, original OpenFOAM parsing and unweighted numeric reduction unchanged.
- Additional sanitized success log per genuine Portable/Installed cycle records source proof without private raw scientific values or paths, so later failures cannot obscure earlier verified passes. G37 six cycles and original fail-closed QA remain mandatory, no RC or release; current native revalidation requires exact new commit and Windows+Ubuntu source guards.

## 2026-10-27 — G56 root cause: original scientific JS lives in the trusted main frontend IIFE

- [Safe diagnostic native run #40613415897](https://github.com/michels-lab/FoamLens/actions/runs/40613415897) FAILED on Portable 1/3 with precise sanitized result: G56 stage=init code=missing-source-generator. Original .NET Windows executable and Inno build PASSED, original private B13 real Field/Probe case PASS, no numeric result accepted. The original frontend v14 scientific code is correctly injected INSIDE the main IIFE, rather than exposed globally; a standalone ExecuteScriptAsync cannot directly call internal original fwBuildFieldTimeSeries. This is a test-harness scope error, not evidence of a mismatch in source T values.
- Fix: add G56 opt-in **smoke-only** bridge via ApplyFrontendExtensions inside that same original trusted bundled IIFE, exposing exactly original case/series lists, original field generator/parser and original selectors to the disposable packaged smoke context. Bridge exists only when BOTH native --smoke-test and FOAMLENS_SMOKE_TIMESERIES_B13=1; normal FoamLens product sessions do not export its private model. G56 original JS uses this narrow bridge, without fake data, parser changes, broader trust or released API. Existing 6 real Portable/Installed attempts, Field/Play, private source retention and G55 scientific metadata gate unchanged.
- Re-run exact G56 native job REQUIRED before claiming original two-region numerical B13 validation. Physical owner DPI, 36 accepted screens, Authenticode signed update and external experimental cooling-curve calibration remain pending. Stable public release remains v1.8.10.

## 2026-10-27 — G56 first native failure, fail-closed safe diagnostic retry

- [First exact native G56 run #40612815043](https://github.com/michels-lab/FoamLens/actions/runs/40612815043) FAILED on first original Portable 1/3 AFTER source/provenance preflights (Windows/Ubuntu PASS), original B13 Field/Probe source runtime PASS and real Inno Windows compilation PASS, but BEFORE the final original Windows smoke completion. This is a **new opt-in G56 numerical acceptance failure**, not a success and not proof that the earlier G37 6/6 result was wrong.
- Original G37 raw Windows log is intentionally private, not uploaded. Its existing failure report only assigned broad webview2-or-host stage and could not isolate the exact new test. This revision adds **fixed-enumeration-only stage and cause codes** from the original trusted product smoke; never copy exception messages, source paths or measured cell data to the G37 sanitized artifact. Keeps hard native failure, both region requirements, original six-run/Play contracts, no fallback and no release.
- Pending rerun on exact new source; numeric/visual/publisher release gates remain OPEN. The latest public stable remains v1.8.10.

## 2026-10-27 — G56 actual private QuickCup B13 cross-region Time Series numerical smoke

- New opt-in original packaged Windows host path validates real private B13 metal T and mold T field histories on 2–3 actual common physical times, never generating or uploading synthetic source data. Invokes the ORIGINAL G55-protected fwBuildFieldTimeSeries and inspects both committed original curves.
- Numerically recomputes each curve's arithmetic unweighted mean by separately summing finite actual original field-cell values returned by fvLoadFrameData for the same physical time, region and field. Requires original G54 provenance, unchanged physical time, zero interpolation and distinct metal/mold field numbers. A second numerical reduction on the program's real parsed source is NOT external independent OpenFOAM parsing, nor original experimental thermocouple validation.
- The original discovered time arrays are restored in finally. G37 first genuine Portable startup alone enables the G56 smoke; existing three Portable/three Installed cycles, Inno, scientific Field and Play controls remain mandatory. A sanitized boolean is recorded, with no raw cell values, private fixture or screenshots uploaded.
- Status: requires exact SHA native Windows CI; no new release or signature claims; owner visual/OS DPI/signed updater and external scientific calibration remain pending #146/#176/#238.

## 2026-10-27 — GRANADA G55: atomic cross-case Time Series unit identity guard

- Inspected original `fwBuildFieldTimeSeries`: the two original 3D histories could each have consistent per-frame OpenFOAM dimensions, yet still use SAME canonical variable identity (`T`) with conflicting physical units/dimensions or declared quantities between cases/regions. In that situation, the original `Time Series` primary field selector targets both but cannot put them on independent axes. Existing visual metadata warning was insufficient.
- New source-owned `fwFieldTsValidateComparableDrafts` executes only **after both original field parses** and **before original atomic `fwCommitFieldHistoryDrafts`**. If SAME canonical field is selected twice, require matching verified dimensions, unit and quantity (dimensionless `-` accepted only when original dimensions explicitly `[0 0 0 0 0 0 0]`); fail closed with bilingual error, no auto-conversion or mutation. Single-series unknown-unit display remains permitted and flagged by G54. Different canonical fields remain supported with independent physical axes; matched T across independent metal/mold cases remains supported. Does not touch source parser, physical times, original inputs, UI theme, or Windows host.
- Existing dual-OS original G53/G54 test executes G55 original guard within original asynchronous builder and checks atomic success for matching cross-case T(K), rejection for K vs Celsius, pressure/velocity dimensions under same name, unknown dimensions, conflicting physical quantity, valid dimensionless paired fractions, and recovery from failed build without overwriting old curves. Exact-source CI and Windows native package must pass before acceptance. Public stable remains v1.8.10; private QuickCup numerical calibration and signed release gate remain OPEN.

## 2026-10-27 — G54 verified dual-OS final scientific source evidence

- Source integration [67f97132](https://github.com/michels-lab/FoamLens/commit/67f97132c546d2fcfbd08c2d8bfd4fa7e3b30186) added actual per-frame dimensional equality, physical-time profile unit/duplicate guards, case/region/finite-count evidence and sampled arithmetic-unweighted caution. Strict source work excludes changing original OpenFOAM inputs and numerical parser.
- [42a179ad](https://github.com/michels-lab/FoamLens/commit/42a179ad57af13d48ce09719545358ac4da231d8) added **negative original builder** execution of mismatched and missing dimensions, nonfinite sample skipped (no fabricated zero), duplicate physical timestamps and mismatched profile coordinate units. [423e026b](https://github.com/michels-lab/FoamLens/commit/423e026bb341f0156650b7414e3d538b712c44e7) made the unweighted arithmetic mean label bilingual and visible under Data → Time Series scientific evidence; [05d4dd16](https://github.com/michels-lab/FoamLens/commit/05d4dd16fe833fe7d3aed12c5d31f9e166631378) added regression verifying derived keys are not falsely presented as original files.
- **Exact observed CI:** [Time Series T2 Windows+Ubuntu #40608247554](https://github.com/michels-lab/FoamLens/actions/runs/40608247554) PASS on G54 adversarial source at 42a179ad; [Time Series source catalog Windows+Ubuntu #40608384648](https://github.com/michels-lab/FoamLens/actions/runs/40608384648) PASS on 05d4dd16, including prior UI label. [Field Play/cameras #40608052439](https://github.com/michels-lab/FoamLens/actions/runs/40608052439) PASS on 67f97132. Later file-steward-only audit HEAD does not alter product scientific source.
- **Still blocked:** original native Windows exact latest package [#40608384524](https://github.com/michels-lab/FoamLens/actions/runs/40608384524) PENDING and actual B13 6-cycle installed/portable run [#40608052447](https://github.com/michels-lab/FoamLens/actions/runs/40608052447) IN PROGRESS at observation; do not substitute prior greens. Deterministic fixture is not independently measured 2-case experimental result. Physical DPI, 36 owner screenshots, signed Setup/Portable updater and numerical real-case validation remain open #146/#176/#131/#238. Public latest stable remains v1.8.10. 30 PRs / 19 issues still open, no additional PR created.

## 2026-10-27 — G54 adversarial source-read validation coverage

- Extended **original** dual-OS `granada-176-timeseries-ui.spec.cjs` with negative full generator test on changed/missing OpenFOAM dimensions, frame mean `NaN` omitted without inventing a zero value, and original profile builder rejecting mixed source physical/coordinate units and duplicate physical times before any spatial sampling. Historical G54 basic two-case deterministic fixtures already passed Windows and Ubuntu in [#40608052410](https://github.com/michels-lab/FoamLens/actions/runs/40608052410); additional tests require their own exact new SHA CI result.
- Corrected `tsdSourceEvidence` to stop presenting `derived:...` identifiers as if they were original OpenFOAM file paths. Source case/region/field/time counts remain displayed; actual per-frame file path is explicitly **unavailable**, not invented or uploaded. Existing real `postProcessing` source paths retain their identity. No original scientific values modified and no release.

## 2026-10-27 — G54 scientific Time Series source invariants and per-case evidence

- Root cause: original Global/Probe `fvLoadFrameData` histories took **only first parsed frame** dimensions as final curve unit; no per-frame dimensional consistency assertion. Original profile-time generation likewise accepted mixed field/coordinate unit metadata and duplicate physical timestamps. This could produce misleading 2-case plots despite correct original individual data reads.
- Scientific correction in original `v14-zz-field-workspace.js`: explicit same-dimension guard for each actually loaded OpenFOAM frame; no projection of first-frame units onto changed/missing later header. Profile source selection now rejects mixed original field units/dimensions, coordinate units and duplicate physical time rows. Existing original parser, native mesher, source physical times, independent case/region, no time extrapolation, atomic two-draft commit and G53 cancel logic preserved.
- Each derived Global/Probe/Profile history now carries bounded `fieldHistoryEvidence` with literal selected case ID/name/region/field/component, original time count, valid/omitted sample counts, first/last original and valid physical time, dimensions verified flag and sampling provenance. Global `mean` is explicitly labelled **arithmetic-unweighted**, not volume weighted. T2 status reports actual valid samples. Existing original `tsdSourceEvidence` panel exposes case+region provenance and incomplete/unknown-unit notices, without synthesizing source file paths or data.
- Added executed-on-original-source G54 deterministic two-case numerical fixture and mismatch regressions to existing dual-OS G176 suite; synthetic fixtures demonstrate code behavior but do **NOT** represent independent validation on the owner's measured QuickCup data. Full private real-case comparison, installed native Windows, 36 screen/DPI and publisher signing remain pending under #146/#176/#131/#238. No release.

## 2026-10-27 — G53 exact-source dual-OS verification and corrected test runner

- Original G53 source correction integrated in [commit 50c25da](https://github.com/michels-lab/FoamLens/commit/50c25da1ed7c44f71d2cd6bc000f4847c0239f3a). Existing `granada-176-timeseries-t2.yml` gained `main` push source/test/workflow path coverage in [commit 7a2fb6f](https://github.com/michels-lab/FoamLens/commit/7a2fb6f77ba5afe40b870bc0a505a0a0f2dcb79b) instead of creating another QA PR.
- **Failed evidence retained:** [run #40607154510](https://github.com/michels-lab/FoamLens/actions/runs/40607154510) Windows failed in NEW async regression test only, because the test extracted JavaScript with LF-only `\n\nfunction` marker after Windows Git CRLF checkout; Ubuntu passed. After changing to a line-ending-neutral function marker, [run #40607250980](https://github.com/michels-lab/FoamLens/actions/runs/40607250980) exposed an accidental literal escaped `\\n` in the test's comment, which commented out the `end` declaration and failed Ubuntu. Fixed that exact negative fixture in [commit 8a141ad](https://github.com/michels-lab/FoamLens/commit/8a141ad489994e80ff22acb6b88a1fac40a0f4b2). Neither defect required changing physical data or source parser.
- **Exact reviewed source + new tests:** [Granada 176 Windows+Ubuntu run #40607313746](https://github.com/michels-lab/FoamLens/actions/runs/40607313746) **COMPLETED SUCCESS** at `8a141ad489994e80ff22acb6b88a1fac40a0f4b2` (both jobs). It covers original DOM controls, source-generation guarded epochs, stale read/cancellation, duplicate Build, two-slot atomic follow-up, late IO failure suppression, original two-variable catalogue, scientific owner isolation and test suite manifest.
- **Separate native acceptance:** [original Windows build run #40606974587](https://github.com/michels-lab/FoamLens/actions/runs/40606974587) and [real B13 G37 run #40606974490](https://github.com/michels-lab/FoamLens/actions/runs/40606974490) were **IN PROGRESS at audit time**, never accepted as pass. Original physical DPI/36 owner screenshots, true dual-case numerical field validation, verified signed release updater and publisher remain #146/#176/#131/#238 open. No version bump, installer distribution or final release.

## 2026-10-27 — GRANADA G53: original Time Series selection/epoch correctness

- **Root cause:** Original `fwEnsureFieldTsControls` change listeners refreshed controls and immediately reported Ready while an earlier `fvLoadFrameData` request remained active. An in-flight history still carried its old epoch, so changing case/region/variable/probe/profile without using Cancel could commit obsolete source data. Double-clicking Build also spawned overlapping reads; late cancelled IO errors could replace newer status.
- **Source fix:** Original `v14-zz-field-workspace.js` now tracks only the active generation epoch, invalidates the original read when any generator selection changes, blocks same-epoch duplicate Build clicks, suppresses stale IO failures, and clears ownership in `finally` without clearing a newer generation. Existing two-source atomic commit, original physical times/field parser, G52 source-progress counters and all non-Time Series view controls preserved.
- **Regression source:** Extended original `desktop/tests/granada-176-timeseries-ui.spec.cjs` with actual original helper execution, selector wiring checks, async held-source cancellation, repeated Build protection, two-slot atomic follow-up success, and late rejected read. CI/native Windows package verification for exact new SHA remains **PENDING** until observed; no self-reported test pass or v1.8.10 release change.
- **Release gate:** #146 and #176 still OPEN: real multi-case numerical acceptance, 36 installed screenshots, physical DPI 125–200%, Authenticode and signed updater remain outstanding in #131/#238. No prerelease or final build published.

## 2026-10-27 — Operación Granada continuation: evidence-preserving archive of historical Play QA drafts

- Live GitHub reconciliation: **30 open PRs (29 drafts), 19 open issues**, 3 historic stacked draft PRs closed **without merge, release, branch deletion or scientific data mutation**: [G18b CSSOM #239](https://github.com/michels-lab/FoamLens/pull/239), [G18 updater composite #237](https://github.com/michels-lab/FoamLens/pull/237), [G16 forced-compact replay #235](https://github.com/michels-lab/FoamLens/pull/235). Individual closing comments retain successor/evidence and outstanding gates. Their changed-file lists were inspected: exclusively historical workflows/QA helpers/tests and dated documentation, no unique product application-source patch.
- Reason for supersession: original Play root-cause implementation **merged** in [#264](https://github.com/michels-lab/FoamLens/pull/264) (CSS transition-property), real current-main QuickCup Windows 3 Portable + 3 Installed [run #40570675609](https://github.com/michels-lab/FoamLens/actions/runs/40570675609); superseded G16/G18 diagnostic drafts did not become production.
- **Not done:** No Time Series functional code changed by this archive. #146/#176 continue with G51/G52 merged partial functionality; two-variable original-case numerical/provenance and physical installed visual signoff pending. #131/#238 and original physical DPI 125–200%, signed publisher/updater and final release remain **BLOCKED**. Public stable v1.8.10 unchanged.
- **Next noncolliding work:** Block 2 original Time Series independent two-case/region/variable physical-history truth and compact visible/cancel UX acceptance; recheck ownership and exact CI before integrating. Preserve private scientific data; no stacked QA-only PR.

## 2026-10-27 — Granada #154 actual source completeness and export-binding scientific guard

- Original two-case source observables PR #165 independently compares **user-designated**, not geometry-verified, equivalent real time series in 2D/3D. It does NOT prove spatial mesh identity, real sensor mapping, model convergence, liquid-front equivalence, physical weightings or original thesis accuracy.
- Found scientifically material false-validity risk: original pair-normalization can silently discard an unmatched timestamp, invalid/empty measurement or duplicate physical time and still output RMSE/MAE on a partial dataset, incorrectly appearing complete. Strengthened `eoEligible` to reject entire non-unique or incomplete original series before statistics. New negative tests include missing, nonfinite, mismatched and near-duplicate source times.
- Found post-analysis export could become stale if original series data/units changed while the same source object stayed selected. Export now checks source-derived series/metadata snapshots and the user's confirmed mapping/settings; invalidates prior reports before writing. Includes value mutation/unit mutation negative regressions; original user data remain local.
- Reconciled original native `Program.cs` WebView2 panel/API scientific smoke onto latest trusted-embedded extension host only: no restoration of mutable AppRoot `v*-*.js` loader, no old source regression, no duplicate control. Full Windows workflow calls original science test. Security, original OpenFOAM field analyses, scientific #151/#152/#155/#156, benchmark #117 and G43 Field Play remain in current main.
- Owner real 2D/3D source data, installed physical Windows acceptance and signoff, complete geometric equivalence remain PENDING under #154. New stable release and #238 signing remain blocked; v1.8.10 remains last public version.

## 2026-10-19 — Operación Granada #154: source-backed 2D/3D observables candidate

- Owner named the permanent cross-app workflow **Granada**: when a task remains unfinished/actively developed, skip it and choose a separate non-overlapping block, preserving original issues and not claiming release. Master standard `standards/OPERACION_GRANADA_STANDARD.md` merged; FoamLens inherits this in `MICHELS_LAB_PROJECT.md`. Deliberately **skipped active PR #162** (Field A–D multiregion geometry) and **PR #164** (CAD STL/OBJ) instead of rebasing/altering their candidate code.
- On independent branch `feat/granada-2d3d-observables-20261019`, new Analysis section exposes a rigorous comparison of **source-backed two-case real time-series observables only**, with explicit user-declared 2D/3D labels and location/region/mapping statement. Reuses imported `series`/case catalog; never subtracts unmatched mesh cells or manufactures OpenFOAM fields.
- Unit conversion only for explicitly recognized compatible units; reject mismatch in original OpenFOAM dimensions. Time alignment strictly within intersection, interpolate temporally (not spatially), record measured vs interpolated samples, sample counts/MAE/RMSE/3D−2D bias/max |Δ|, source paths and labels. Export observed aligned CSV/JSON only on click; simulation cases remain read-only.
- `desktop/tests/equivalent-observables.test.cjs` and isolated fast GitHub Actions workflow; added mandatory test to the full Windows CI and actual packaged WebView2 smoke for panel/API mounting and good/mismatched-unit samples. Full current-SHA Windows Setup/Portable and human acceptance must be separately verified before merge/release.
- **Remaining #154:** proven 2D/3D geometry identification, mapping physical locations to real OpenFOAM cell coordinates or spatial integration, normalized phase/energy/front observable equivalence and real 2D/3D owner-case validation. Source tree untouched in existing Field/CAD PRs; no app version bump or public release authorized.

## 2026-10-27 — Granada #156 scientific source coverage fixed before re-entry (not released)

- In original owner PR #169, the Phase/Momentum Evidence Explorer could mark a report as `sourced-evidence` if the caller supplied *some* source-time records but silently omitted other physical times from the verified field inventory. Scientific correction: missing source-time records are excluded with `actual original source time was never sampled`, making coverage `partial-evidence`; no false time points, no invalid artificial interpolation.
- Original `peValidate` now explicitly rejects using a dimensionless `alphaL` descriptor from another material region when classifying field cells. Added independent negative tests for wrong-region alphaL and a missing actual source-time sample. No physical mechanisms, recalescence or other unverified data inferred.
- Original loader regression that insisted on mutable AppRoot `Directory.GetFiles(...v*-*.js)` was outdated and **failed cross-platform CI** on the old owner branch despite corrected science tests. Current host has trusted embedded `TrustedEmbeddedFrontendExtensions.ReadFromRunningAssembly()`, so updated spec requires it and forbids mutable AppRoot execution, preserving the current secure native source. The full exact-current-main-ancestry CI is required; don't call the old branch green.
- Source module remains opt-in original Analysis panel, local-only; metadata/partition cell populations are not physical volume weighted. Issue #156 fvModels/fvOptions interpretation, arbitrary derived-field dimension checks, tested owner real case/installed acceptance still OPEN. No version bump, no release.

## 2026-10-19 — Operación Granada #156: independent source-backed Phase/Momentum evidence query

- Read current main `cbf384b81948334b71f1fc67096b026e65b79583`, checked all open PRs and selected #156 as independent from Field #162, CAD #164, 2D/3D #165, multiregion Energy #166, Thermocouple #167 and Case Health #168. Fresh branch `feat/granada-156-physics-evidence-explorer-20261019`. Shared Program.cs, main Windows pipeline and other PR branches untouched.
- Audited main Phase/Momentum core tests and reusable `v13-field-mapping.js`, existing `pmLoadFieldSet`, `pmAlignedComponents`, `pmFilterByPhase`, `pmStats`, native metadata inspection, `v14-momentum-mechanisms.js` and generic derived formula/physical analysis. These already exist; do not duplicate or call them new.
- Added `v24-physics-evidence-explorer.js`: explicit source Case → Analysis Type → Region → Field → Component → Phase Subset → Statistic query, computed at source OpenFOAM **written physical times only**. Field names, region and time sourced from original `volumeFieldInventory`; source kind/dimensions from enriched `discoveryModel.fields`. Original per-region Field Mapping provides role suggestions, editable externally, without case mutation.
- Phase segmentation requires a source-identified matching-region **dimensionless** alphaL, validated configurable thresholds, aligned original partitions and liquid fraction in [0,1]. Invalid/missing data or inconsistent dimensional metadata are rejected; uncertain uniform cell population never reported as definite total. Statistics are unweighted cell-data descriptions and do not prove physically volume-weighted means.
- New chart renders **only original sampled-time points**; deliberately does not join missing times. Read-only source-path evidence JSON on demand, with source warnings and explicit separation of observation vs interpretation. No automatic mechanism/recalescence verdict, no implied cause, no solver operation or upload.
- Added independent Ubuntu/Windows `granada-physics-evidence.yml`, pure regression `physics-evidence-explorer.spec.cjs`, loader/integration spec `physics-evidence-loader.spec.cjs`, together with original unchanged mapping/momentum tests. Exact-commit CI and native Windows/owner-case acceptance are separate required gates.
- Still pending in #156: full fvModels/fvOptions/fvSchemes physics/context source interpretation, general scalar/vector/tensor unit-checked derived-field verification, volume-weighted source statistics, field-history interoperability, extreme-large-file stress, installed WebView2 Setup/Portable acceptance. No version bump, merge or release.

## 2026-10-27 — Granada #117: prevent aliased report writes into OpenFOAM source (candidate, no speedup claim)

- Original #172 CLI asserted read-only source, but a report output whose **parent symlink/junction points inside** the case was not detected: lexical `path.relative(root,out)` would treat it as external and write into original scientific data. This violates its own safety invariant and cannot be approved for user cases.
- Original owner `tools/benchmark-real-case.cjs` now resolves canonical source root and the closest existing output ancestor **before any report-parent creation**, rejects inside-source destinations, then rechecks canonical output parent after creation; original source bytes/3,008 synthetic fixture, UI metrics and digest code otherwise unchanged. Repro fixtures cover a direct alias and a **nonexistent nested directory under alias**; both must reject without creating source file/dir, including Windows junction. Adversarial concurrent path-race immunity is not claimed.
- Original owner exact-branch dual-OS [run #40545502668](https://github.com/michels-lab/FoamLens/actions/runs/40545502668) **PASS** under Linux/Windows on SHA `fa679911aa9df014773099b8258c563f5d259af3`. Old branch predates integrated scientific #151/#152/#155, the G43 Field P0 and original G0–G5 mandate; reconcile new main without copying stale product or losing current audit. Full current SHA CI still required.
- The CLI **does not perform a FoamLens import or prove measured speedup**, OS cold cache, installed Windows source performance, independent UI-case cryptographic binding or original owner's actual 3,008-file 2D case timing. Issue #117 and final version/signing #238 stay open. Do not publish release.

## 2026-10-19 — Operación Granada #117: real-case first/repeat benchmark collector (unreleased)

- Read stable `main` `cbf384b81948334b71f1fc67096b026e65b79583` and active unfinished PRs #162 Field, #164 CAD, #165 2D/3D, #166 Energy, #167 Thermocouple, #168 Case Health, #169 Phase/Momentum and **two independent competing #153 Front PRs #170/#171**. Granada explicitly skipped those areas and chose standalone scientific performance issue #117. New branch `feat/granada-117-real-case-benchmark-evidence-20261019` only changes the independent benchmark script, specs, CI and documentation.
- Verified existing **native** `NativeCaseCatalog.cs` already persists a post-scan file/directory inventory with integrity SHA-256 and corruption/partial-scan protection. Existing `flSanitizedImportPerformanceReport` and `tools/compare-import-performance.cjs` already export/compare real UI parsing, stage and first-interaction timing. No duplicate implementation and no false claim that native pre-scan incremental catalog/reuse is complete.
- Added `tools/benchmark-real-case.cjs` with read-only deterministic source scan, bounded files (250k), complete sequential SHA-256 of every file, cross-pass aggregate path+size+contents hash for dataset identity and sources count/mix/total bytes. Captures only real **Node process** enumeration/read timings and sampled heap/RSS. GUI import data remains separate optional owner UI report; no OS disk-cache clearing, no app launched by CLI, and user-assigned UI ↔ source data association is explicitly **unverified**.
- Fail-closed safety: no source file or secret path/field data exported; no per-file digest; output only outside case; symlinks/special entries, modified or incomplete files, cancellation and mismatched identities reject; CLI suppresses private filenames inside Node I/O error messages.
- Added `tools/tests/benchmark-real-case.test.cjs` and Ubuntu/Windows workflow `granada-117-real-case-benchmark.yml` with **synthetic** 3,008 actual-created files (first/repeat full hash, same-size content modification), 10,000 tiny metadata files, privacy tests, UI-perf comparison and existing large-project parser stress. First run failed solely on a hyphenated category test assertion interpreted as subtraction; corrected. Latest exact-head result to be confirmed separately. CI synthetic times **do not** represent a real owner 2D-case speedup.
- Full owner-real 3,008-file Windows case, OS-cold measurement, CPU/RAM/GPU, native pre-scan incremental cache, high-volume actual mesh, UI installed version SHA and performance regression against 184.8-second screenshot all remain **open #117**. Protocol in `docs/GRANADA_117_REAL_CASE_BENCHMARK_2026-10-19.md`. No version bump/merge/release authorized.

## 2026-10-27 — Granada #177 all-tab UX documentation reconciliation (not a UI release)

- Original [PR #178](https://github.com/michels-lab/FoamLens/pull/178) records the owner's mandatory whole-app UX/UI request: not only Time Series, but Field/3D, Overview, Data, Analysis, Review, Live and subtabs. This backlog requirement is independently tracked by [#177](https://github.com/michels-lab/FoamLens/issues/177) with G0–G5.
- Source requirements to preserve in roadmap: case/source/region/variable/component, physical units and legends, visible critical operations, loading/cancel/error and usable source-backed graphs/3D; avoid hiding essential tools in accordions, duplicate buttons, or one-off CSS overrides. Validate real installed Windows Setup+Portable at multiple viewport widths with true 125–200% DPI and owner visual signoff. Reuse existing scientific logic without modifying it.
- This action integrates **governance only** into the current roadmap/bitácora rather than an obsolete owner branch tree. Does NOT complete UX, close #177/#176/#149, claim physical acceptance, or authorize a release. Current science and Field Play source remain untouched.

## 2026-10-27 — Granada G43 P0 class-independent original Play safety (UNRELEASED)

- Exact initial main `d47f17d2b302a0a3457ed3d0468e8c15b3498d2e` contains integrated #151/152/155 scientific modules, G22 breakpoint compact-only CSS and G16 old wide Play guard. Current stable release v1.8.10; 40 remaining open PR before source candidate. Master active claims had no FoamLens owner collisions. P0 exception to new-feature freeze `.michelslab/GRANADA.md`.
- Original identical Windows source PR #167 real native run #40526002334 first attempt exposed `playComputedWidth=70.3906`, original `playNotCollapsed=false` at 1140px, `playCompactClassAtWide=false`; second same source attempt passed. Key source limitation: v33 G16 only targets `#appShell.gfwCompact`, so its wide backup selector is inapplicable when this failing class is absent. No unproven claim about winning CSSOM origin.
- Bounded repair on original v33 Field Play, media 1025–1250, original Field panel/transport/Play only; min width 112px `!important` regardless compact class; original handlers and 640px rules unchanged; readonly width/flex/boxSizing audit. Regression instantiates original v33 with noncompact 70px fixture, confirms pre-fix no matching original wide G16 rule and post-fix scoped media rule; audit must still report FAIL for the synthetic 70px, not fake success.
- A dual-OS G43 source workflow and original Ribbon/Play regression accompany the product edit, with separate actual original WinForms native QuickCup B13 Setup/Portable native gates. `#230` remains open until repeated unchanged SHA native tests, physical DPI, 36 screenshot owner validation and formal native root cause checks; `#238` signing/updater and scientific case acceptance also open. **No release**.
- Detailed handoff: `docs/GRANADA_G43_PLAY_WIDTH_2026-10-27.md`.

## 2026-10-27 — GRANADA #155 reentry after integrated thermocouple #167 (QA remains owner-gated)

- Latest original source main now contains source thermocouple [#167](https://github.com/michels-lab/FoamLens/pull/167) and prior source energy [#166](https://github.com/michels-lab/FoamLens/pull/166). This second reentry carries only already-owned Scientific Case Health frontend, tests, workflow and issue docs into that exact source, preserving original new native modules and existing main audit.
- The prior scientific dual-OS [run #40530888083](https://github.com/michels-lab/FoamLens/actions/runs/40530888083) was successful on pre-#167 main integration, but does not certify this newer merged head. The ORIGINAL Windows QuickCup/Installed+Portable exact-head gate is required separately; no release until P0 #230 and #238 plus original owner device/physical scientific evidence are satisfied.
- Do not claim that solver-log End, checkMesh report or low PIMPLE residual certifies thermodynamic validity, latent heat energy balance or metal physics.

## 2026-10-27 — Operación Granada #155 — correct terminal End and reconcile trusted native source (NO RELEASE)

- Original case-health code erroneously considered an earlier solver End as proof of run completion even when the very same log showed subsequent physical Time or solver progress. Negative original fixture (Time=1; End; Time=2) returned `explicit-end-reported`, an incorrect per-evidence positive.
- The existing owner module now tracks the LAST solver progress and LAST End; a complete-state assertion is only generated if End follows all recognized progress. Fatal markers still outrank End, older End remains provenance, later correct final End is accepted, and absent terminal End remains warning. Source fix `7be1a989ae5653b196f9a6976679870547d7cd8c`, regression fixture `a83010e16f5a2a718ed098b452a2fde33723666b`.
- Original loader check was updated to require current G35 immutable embedded AppBundle JavaScript and explicitly prohibit old mutable AppRoot wildcard injections. The standalone old-owner branch validation fails this G35 assertion **because its original native Program.cs predates G35**, NOT because the new parser regressed. Do not replace original current G35 native code or disable its safety checks; reconcile on up-to-date main and execute new exact-head dual-OS scientific, security/ownership, Windows QuickCup Installed/Portable.
- Still candidate only. User-selected optional solver/checkMesh report has no cryptographic case binding, so verified evidence states are limited; no global physical validity score or automatically assumed recalescence, no release. Distinguish source CI, native runtime, merging, distribution and user acceptance.

## 2026-10-19 — Operación Granada #155: Scientific Case Health candidate (no release)

- Reviewed open concurrent PRs: #162 Field, #164 CAD, #165 2D/3D observables, #166 Energy and #167 thermocouple mapping. All remain open and independent; skipped their unfinished areas as required by Granada. Fresh branch `feat/granada-155-scientific-case-health-20261019` from current main `cbf384b81948334b71f1fc67096b026e65b79583`.
- Audited existing OpenFOAM source ingestion and solver history: `case.discoveryModel`, native foamLog data, Coupling Audit, Energy Audit and `maPureCheckMesh`; no edits to owned modules or shared Windows Program.cs/build workflow.
- Implemented `v24-scientific-case-health.js`: per-case scientific evidence for original field/time/control/dictionary sources, optional original run log (explicit End/fatal/time order), actual source Courant/continuity/residual logs, PIMPLE metadata, existing checkMesh parser, field dimensions and BC presence, multiregion interface coverage and energy hints.
- States are individual source-evidence observations: verified/warning/error/insufficient-information/not-analyzed/not-applicable. Even with all observed "verified", the overall outcome **cannot be CFD-valid**; `overall: not-certified`. Does not turn lastWriteTime into physical deltaT, low residual into convergence, or `Mesh OK` into full simulation validity. Failure reports outrank End; checkMesh warnings retained; maxCo limits come only from the actual case controlDict.
- User-selected solver/checkMesh text is analyzed read-only and its case binding cannot be verified cryptographically. Explicit local JSON report carries evidence provenance/limitations; switching cases clears attached reports. Reports cannot be exported after source identity changes without recalculating.
- Tests `desktop/tests/scientific-case-health.spec.cjs` (complete, partial, fatal, inconsistent/unknown evidence) and native loader contract test run alongside **unchanged** mesh, coupling and energy regressions in dedicated Ubuntu/Windows workflow. CI and installed Setup/Portable tests, true source-binding, contextual thresholds and owner-case physical acceptance remain distinct.
- Status candidate only; no version bump, merge or public release. Detailed scope/limits: `docs/GRANADA_155_SCIENTIFIC_CASE_HEALTH_2026-10-19.md`.

## 2026-10-27 — G29 native migration QA reconciled after G30 offline integration

- Actual main `a0d06fb913bac6e1358c5a1d9b32bf61ad3423c4` already contains verified Windows offline original Installed/Portable G30 [#250](https://github.com/michels-lab/FoamLens/pull/250), squash `97b8f366b03d53f8321d1f758cfcd070c6251530`; preserve G30 existing complete `docs/GIT_AUDIT_LOG.md` and all current CAD/G35/G37 codes, and add ONLY original G29 native QA files. The prior exact-head G29 genuine 1.8.9→1.8.10 Chromium LS+IDB native WinForms Installed-upgrade-Portable success [40493416036](https://github.com/michels-lab/FoamLens/actions/runs/40493416036) is proved on earlier main `b329e7e1`. The current main product bytes are unchanged by G30 (QA-only), but require **fresh exact-head G29 cross-version CI** to confirm live-main SHA/ledger parity; no success claimed until new run actually passes. Original g29 test-only owner scope preserves old published v1.8.9 tag, real current v1.8.10 code and immutable original G24 Chromium probe; no modifying browser storage outside disposable CI, app source, physics, native CSS, signer or release. Field intermittence #230 and signed release #238 stay open.

## 2026-10-27 — G30 read-only native offline evidence reconciled with current secured main

- Re-integrate original owner [G30 #250](https://github.com/michels-lab/FoamLens/pull/250) QA-only browser Chromium firewall proof against official current `main` `b329e7e1e1b04588f6e695fb15864446f638f005`. Original [G30 historic native Windows PASS 40019796916](https://github.com/michels-lab/FoamLens/actions/runs/40019796916) was executed 2026-10-23 on obsolete product source and **does not certify current code**. Original CI expressly checks out current main in an isolated product directory, verifies matching remote source SHA, bundles actual current source, compiles native WinForms WebView2 portable + official Inno Setup, proves actual online navigation and blocked Chromium outbound requests via disposable Windows Firewall then full native Installed/Portable smoke and normal updater attempts offline. Retain original firewall cleanup and fail-closed source/physics release scope; no product/CFD/CAD/Field/security source touched. No unsigned installer or private files released; G37 [#257](https://github.com/michels-lab/FoamLens/pull/257) original 6x private B13 stress merged, #230 still intermittence-open, #238 still signed release blocked. Requires fresh exact-owner-head QA before merge; CI success does not authorize stable release.

## 2026-10-27 — G37 original negative QA updated to distinguish original G27 culture witness from FoamLens production host

- Original G27+G37 exact-head combined source [run 40488261513](https://github.com/michels-lab/FoamLens/actions/runs/40488261513) failed intentionally under the old conservative G37 regex that rejected *any* Program.cs string, including the isolated original `tools/granada_g27_culture_probe/Program.cs` whose source is independent disposable .NET locale QA. No production source or Windows runtime failure occurred; native job was SKIPPED due cross-source regression failure.
- Surgical original existing G37 adversarial test replacement keeps hard ban on desktop/src and official Windows build workflow, and requires exactly ONE allowed C# path: tools/granada_g27_culture_probe/Program.cs. Reject any second C# source including desktop/src/FoamLensDesktop/Program.cs, so core product original owner still protected. Update stays in original G27 PR #248; no new PR, app source or native physics change.
- Rerun Windows/Ubuntu original G27 + G37 guards and actual Windows 4×2 scientific locale cases at current PR exact head. G37 #230 and release #238 remain open; no release.

## 2026-10-27 — Cross-QA integration: G27 culture tests do not invalidate merged G37 science/Play stress

- Original existing G27 PR #248 additionally makes a **strict six-path read-only QA allowlist extension** in the already merged G37 workflow (original #257): permit only these exact G27 workflow, test, independent culture-probe and G27 documentation paths. Original FoamLens product code remains STRICTLY DENIED; no Play geometry threshold, 1140/640 native source, CAD or physics is changed.
- Original G27 Windows+Ubuntu source stage additionally executes G37 original adversarial stress guards, and a new negative original-gate test fails if the G37 allowlist loses the exact G27 QA entries or accidentally allows desktop/src. This ensures the independent G37 manual stress check remains runnable after G27 merge plus automatic File Steward audits, without broad wildcard exceptions or physics bypass.
- A new exact-head G27 source+Windows locale 8/8 run must PASS; original 40486601623 PASS is now historical for the previous head 20605a9. No stable release; #230/#238 open.

## 2026-10-27 — G27 original four genuine Windows cultures on integrated G37 main

- G37 [PR #257](https://github.com/michels-lab/FoamLens/pull/257) integrated genuine B13 6-restart QA on main, squash 624c5b3c8ae139de2bf22b83829922328b61de99. New main authority is ae3a1a4d09786e6aef13561f4765d36211671c8a including File Steward source audit. The original existing [G27 PR #248](https://github.com/michels-lab/FoamLens/pull/248) is reconciled onto that source without changing original FoamLens Program.cs, CAD, G35 JS, frontend Play or scientific calculations.
- Original exact-pr-head [G27 Windows 4x2 run 40486601623](https://github.com/michels-lab/FoamLens/actions/runs/40486601623) and [source-owner tests 40486609994](https://github.com/michels-lab/FoamLens/actions/runs/40486609994) PASS on parent G27 SHA cf789c457c0ee9581c0578bbb646343ff5fbee0d, but new exact head requires full repeat since main advanced. Native genuine culture changes occur only on disposable Windows GitHub runner and are restored; no CFD or real private thermocouple data published.
- Final release gates #238 signature/updater/DPI/owner physical 36 screenshots, and original native intermittent #230 remain OPEN. No release, RC or experimental B13 numeric accuracy conclusion.

## 2026-10-27 — G37 repeated current-main native QuickCup B13 3+3 replay

- [G37 run 40442487369](https://github.com/michels-lab/FoamLens/actions/runs/40442487369) FAILED on fifth native attempt (Portable3) after Portable1, Installed1, Portable2 and Installed2 passed. [G37 run 40483753324](https://github.com/michels-lab/FoamLens/actions/runs/40483753324) PASSED all six original B13 native starts with exact same unchanged product code: 3 Portable + 3 Installed, original field 1140/640px, five-case OpenFOAM B13 actual metal+mold 9.8 seconds. This is genuine intermittence; the failed original run did not isolate Play vs WebView2 vs science. Original Field Play P0 #230 remains OPEN.
- Original existing G37 PR #257 retains ONLY four original test-only assets and owner audit; current original host Program.cs, CSS, security/CAD and scientific source untouched. New diagnostic extracts only failure mode/cycle/exit, source-completion booleans, and allowlisted original Field contract/viewport metrics; no original B13 case, screenshot, raw log or user profile published.
- G37 original QA reconciled with current main 1a5723a6026356f69337abe3052108c91d09d454 including merged read-only interactive G26 dashboard and File Steward; updated exact-main branch owner-diff guard. Rerun exact-head Windows+Ubuntu safety and real Windows B13 full tests before merge. Stable v1.8.10 remains older published build; native physical DPI, 36 owner screens, signed updater/release #238 still BLOCKED.

## 2026-10-27 — G26 read-only PR map on actual merged latest FoamLens main

- Reconciled the original existing [G26 PR #247](https://github.com/michels-lab/FoamLens/pull/247) into current main source `65889fa6e21477122d59e8658ebb39b576ca89d7`, preserving its unique read-only GitHub API PR overlap index and offline interactive HTML report with XSS regressions. Source tests and live current PR data must be validated on new exact head; previous [G26 native read-only run 39953878372](https://github.com/michels-lab/FoamLens/actions/runs/39953878372) was an older snapshot, not evidence about the current backlog. This change modifies no FoamLens C#/OpenFOAM/Field/CAD/update code, no releases or credentials; the report is public-repo metadata only. Owner issue #230 intermittence now has reproduced fifth-cycle failing Windows stress [40442487369](https://github.com/michels-lab/FoamLens/actions/runs/40442487369) and G37 private-source diagnostic ongoing; final stable #238 blocked.

## 2026-10-26 — G35 security source re-reconciled after CAD #164 merge

- CAD [PR #164](https://github.com/michels-lab/FoamLens/pull/164) merged (squash `c9f5fd29f0b97c623d253a91f65443090ad4f2a9`) after full real QuickCup/Windows Setup+Portable acceptance. Rebased original G35 on exact main parent `0253456641df6d584778c5a3115d9026a3293ada` (including latest native navigation, signing, scientific and File Steward records). The only product behavior change is embedded-only JavaScript trust and its negative regression; no browser profile deletion. Original G35 native installed/Portable [run 40438483011](https://github.com/michels-lab/FoamLens/actions/runs/40438483011) PASS for pre-reconciliation G35 code SHA `56a1f67ad3e560c32d329af102ec9b5938bba101`. New reconciled SHA must independently pass original source, actual Windows and private QuickCup release regressions before merge. Keep #252 and #238 OPEN until actual main validation and stable release gates. No release.

## 2026-10-26 — Granada CAD owner integration candidate on verified current main

- Reconciled original CAD STL/OBJ inspector source, original CAD packaged Windows smoke and regression, roadmap/CHANGELOG and original CAD-native CI with latest original main. Keeps current ExternalNavigationPolicy, G21 publisher signing checks, G22 CSS and G39 Findings intact; original CAD PR #164 branch remains authoritative. Native scientific CAD and complete Windows Setup/Portable validations are pending on new exact head; this is not release authorization.

## 2026-10-26 — G39 exact native Windows FAIL at independent known Field Play 1140px (release/merge BLOCKED)

- Exact six-file G39 source candidate was reconciled with current main in merge commit `eb836c6994d8d0c13cf44316427f2c9df4f0f0da` (main parent `bfe49392f1fa12b29bdb3eb7b388afdf4971becd`). Same-SHA G39 Findings negative scientific/privacy regressions Windows+Ubuntu **PASS** [40409354314](https://github.com/michels-lab/FoamLens/actions/runs/40409354314); ownership boundaries Windows+Ubuntu **PASS** [40409354451](https://github.com/michels-lab/FoamLens/actions/runs/40409354451); real private QuickCup regression job **PASS** in [full Windows 40409354230](https://github.com/michels-lab/FoamLens/actions/runs/40409354230). `Test Review case identity binding` also passed after updating the exact canonical target regression.
- The **full Windows build FAILED** in `Smoke-test packaged FoamLens executable` at original `Field` real rendered 1140 CSS px: `playNotCollapsed=false` with `toolbarHeight=74`, `canvasHeight=420`, real mold `T` at t=9.8, and all other measured region/time/camera predicates true. Native startup then terminated; package smoke step failed and installer/screenshot/release jobs did not complete. [Failing original Windows log + preserved QA artifact](https://github.com/michels-lab/FoamLens/actions/runs/40409354230/artifacts/12692049188). **Do not dismiss the failure as flaky green**.
- G39 only modifies original Findings export and related tests/doc/workflow; `Field` layout/Play code equals current main (exact compare six files). The failure matches outstanding [original Field 1140px P0 #230](https://github.com/michels-lab/FoamLens/issues/230), whose unmerged source correction is [#243](https://github.com/michels-lab/FoamLens/pull/243) in stacked G35/G36 [#256](https://github.com/michels-lab/FoamLens/pull/256) with native G37 QA [#257](https://github.com/michels-lab/FoamLens/pull/257). Preserve ownership: no competing Field CSS edit on G39, no scientific assertion about recalescence or private fixture modification.
- **Actual outcome:** G39 science/privacy source implementation and tests verified; no merge, no release. Main stable remains v1.8.10. **Reentry:** integrate/reconcile owned 1140px Field source safely with main only after exact current-head native repeated validation; then rerun full Windows scientific + Setup/Portable smoke on the resulting original candidate. [Release proof #238](https://github.com/michels-lab/FoamLens/issues/238) physical DPI, visual acceptance, signing and distribution gates remain separate and BLOCKED.

## 2026-10-26 — G39 scientific Findings evidence correctness and public-issue confidentiality (NOT RELEASED)

- From exact original `main` `d651c43e0507c5316070fbd4859c9fb3196850a2` and latest official stable v1.8.10, isolated `desktop/src/FoamLensDesktop/frontend/v22-findings-export.js` and existing actual-source `desktop/tests/findings-export.test.cjs`. G38 PR #258 source and G35–G37 CAD/Play/science PRs are untouched; shared audit log must be reconciled on a normal later merge.
- Reproduced defects in original code: `Number(null/' '/false)` falsely reports missing physical measurements/time as zero; spreading a 350k-length time array to `Math.min/max` exceeds JS function call argument bounds; absent `caseId` attaches Findings to real case 0; repeated shared noncyclic evidence is wrongly labeled circular; public GitHub issue GET link leaks workspace/case names and finding details, and targets a historical repo path.
- Implemented strict finite OpenFOAM dot-decimal parsing, streaming min/max/count over large histories, explicit source-case identity guards, recursion-path WeakSet, canonical `michels-lab/FoamLens` issue route and **aggregate severity only** for public GitHub handoff. The local full Markdown/JSON provenance exports remain unchanged for explicit owner review; no unauthorized upload or issue created.
- Expanded existing production-source tests with adversarial null/false/hex/350k time/case0/private-path/formula metadata and circular-versus-shared references; separate dual-OS nonpublishing read-only G39 CI. Actual GitHub CI and full native Windows installed/QuickCup release checks must be terminal/exact-head before merging or claiming closure. Details and point of reentry: [G39 local audit](GRANADA_G39_FINDINGS_SCIENCE_PUBLIC_HANDOFF_2026-10-26.md). **No RC/beta/tag/release.**

## 2026-10-26 — Owner-directed GRANADA backlog convergence: 65→59 PRs, no source lost

- **Original audit:** GitHub had 65 open PRs (64 drafts), 20 actual open issues (not PRs), 26 stacked PRs and v1.8.10 as latest official stable. Root process problem: the old Granada selection rule rewarded new independent branches instead of integrating or reconciling existing candidates.
- **Verified six source-free historical test snapshots safely closed, NOT merged:** #207, #217, #220, #222, #224, #227. All six only changed the same retired G177 Windows B13 testing workflow and a date-specific QA document. PR conversation contains SHA, rationale, newer G37 #257 Windows B13 source run 40394191015, and remaining #230/#238; no branches deleted. Open PRs became **59**, issues remained **20**. Unique scientific product code and active P0 issues preserved.
- **Operational prevention actually implemented on main:** reusable read-only `tools/granada_backlog_guard.cjs`, adversarial `tools/test_granada_backlog_guard.cjs`, weekly/new-PR CI `.github/workflows/granada-backlog-convergence.yml`, child `.michelslab/GRANADA.md`, and two authoritative master Granada standards. New noncritical PRs refused while >12 open unless P0 documented or backlog-consolidation predecessor links provided; old PR updates grandfathered. Green exact-head guard CI [#40405611961](https://github.com/michels-lab/FoamLens/actions/runs/40405611961); initial negative fixture [#40405463125](https://github.com/michels-lab/FoamLens/actions/runs/40405463125) failed and correctly exposed unsafe `../api` repo acceptance, subsequently corrected without weakening assertion.
- **Issues categorized in GitHub:** `bug` for #252, #238, #230, #117; `enhancement` for #145–156, #158, #176, #177. #131 is a release QA checklist (not forced into a misleading bug/docs label). Backlog reports are advisory; no automatic deletion.
- **Existing failed-PR repair, not new branch:** G39 #259 full Windows CI failed due to `review-case-binding.test.cjs` asserting the retired `realmichelduarte/FoamLens` GitHub issues URL. Its existing branch was corrected at `77a2d0b00284ce60503d1d3ce7ab8dee4a4e1e59`; current exact-head full native Windows QA still required. G38 #258 merged earlier, v1.8.10 remains the only released stable, signing/physical/scientific gates unchanged.
- Exact scope, individual closed PRs, CI/asset links, open blockers and reentry: [GRANADA backlog convergence 2026-10-26](GRANADA_BACKLOG_CONVERGENCE_2026-10-26.md). **No final stable release or fabricated hardware validation.**

## 2026-10-26 — GRANADA G38 independent scientific export correctness (NO release)

- Live `main` baseline `d651c43e0507c5316070fbd4859c9fb3196850a2`; published stable v1.8.10 unchanged. Earlier G37 `3081ce6f0da71187f5de2fe6d9e8e3cb265a9f57` repeated original real QuickCup B13 3 Portable + 3 Installed native cycles successfully ([run 40394191015](https://github.com/michels-lab/FoamLens/actions/runs/40394191015)), but G37/G36/G35/CAD remain stacked draft PRs, not stable main.
- Root cause in main reproducible export: JavaScript `Number(null)`, `Number('')`, `Number(false)` manufacture physical zeros; naive sum/sum-of-squares overflows/underflows finite samples; unescaped source metadata newlines can create extra CSV rows. Existing export tests did not cover these adversarial scientific values.
- Independently changed `v13-reproducible-export.js`: finite strict scientific decimal parsing, stable scaled RMS/mean, one-line metadata sanitization and numeric-only data cells without false time zeros. Added real source regression to existing `desktop/tests/reproducible-export.test.cjs` (14 checks) and targeted read-only dual-OS CI. Science/OpenFOAM, CAD and Field owner PRs and original cases untouched.
- CI and native Windows product verification MUST be checked against the new exact G38 head before integration; initial branch implementation is not a PASS. Full provenance, blockers and reentry: [G38 owning audit](GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md). No tag, merge, RC/beta or stable release.

## 2026-10-23 — G25 real native WebView2 Windows external-protocol security boundary (release BLOCKED)

- **Source vulnerability found:** canonical FoamLens Desktop `main` WebView2 `NewWindowRequested` forwarded arbitrary popup URI to `OpenExternal` -> `Process.Start(... UseShellExecute=true)` **without validating schemes**, while `NavigationStarting` only canceled external HTTP(S) navigations. Native bridge had HTTP(S) checks but popup caller bypassed them. Potential unwanted OS protocol handler launch via `file:`, `ms-settings:`, `shell:`, etc. No evidence of actual user exploitation asserted. No other app involved.
- **Independent source correction:** original `Program.cs` ShellExecute and both WebView2 navigation entry points now enforce a shared `ExternalNavigationPolicy.cs`; internal navigation limited to exact `https://foamlens.local` secure-origin and default port without credentials; external default-browser launch limited to sanitized HTTP(S) origins excluding local/loopback, app host and custom schemes. Native `openExternal` bridge reports failure if OS link launch fails; social links remain intact. No product science/front-end UI changes or merge of other PR branches.
- **Same-bug regressions:** original C# URI policy is directly compiled in isolated .NET8 harness testing real official social links + malicious URI schemes/userinfo/loopback. Node source wiring guards ensure no raw `ProcessStartInfo(uri)` remains. Windows and Ubuntu cross-OS CI plus actual Windows WinForms desktop build under `.github/workflows/granada-g25-external-navigation-guard.yml`. [Full G25 record](GRANADA_G25_NATIVE_EXTERNAL_LINKS_2026-10-23.md); exact-head CI status must be verified **terminal**, not inferred from partial passes.
- **Still blocked:** exact installed-native acceptance, real trusted Authenticode signed publisher and signed updater G21 #242, physical 125–200% OS DPI and owner 36 screenshots G22 #243, independent QuickCup numerics, unresolved G24 native browser storage timeout [#245](https://github.com/michels-lab/FoamLens/pull/245), and [release gate #238](https://github.com/michels-lab/FoamLens/issues/238). No beta/RC, tag, merge or public release. Stable stays v1.8.10.

## 2026-10-22 — GRANADA G18 source-provenance QA PASS; G19 as-shipped-only release blocker tracked

- **Original exact G15 updater method graft fast cross-OS audit [#39900504427](https://github.com/michels-lab/FoamLens/actions/runs/39900504427) PASS** Windows+Ubuntu. The five positive and tamper-negative cases on both OS require the WHOLE current-main original `DownloadVerifyAndLaunchUpdateAsync(UpdateReleaseInfo)` method match the immutable reviewed `01e032279ce165e5d62c1d1e93371fcf52f620c6` byte-for-byte; require 16-owner original science host updater match the historical pinned baseline; preserve every other C# byte (including native CAD, mesh, OpenFOAM and G13/G16 Play) and verify source contamination using exact verified main ownership scanner. The previous fast run [#39900324351](https://github.com/michels-lab/FoamLens/actions/runs/39900324351) correctly passed all 5 updater-method tests but failed solely because historical test branch did not contain the merged `test_repository_boundaries.cjs` path; now imports current-main scanner to test branch only. G15 real production `UpdateAssetIntegrity.cs` and its 28 .NET8 adversarial checksum/origin checks remain required in native workflow.
- **Real multi-owner native QuickCup scientific Windows work continues** in [#39900324375](https://github.com/michels-lab/FoamLens/actions/runs/39900324375) and [#39900504395](https://github.com/michels-lab/FoamLens/actions/runs/39900504395). Both completed original cross-OS scientific suites and real QuickCup source fixture; first reached actual Setup+Portable test. **No 4/4 real native acceptance until terminal job and original per-attempt Play/Field/Camera metal-mold logs and PNG SHA inspected.** G18 is test-only PR #237, NOT a merged product or exact as-shipped binary.
- **Created [G19 release-blocker issue #238](https://github.com/michels-lab/FoamLens/issues/238)** distinguishing the exact as-shipped main-only current product Windows Setup+Portable and code-signed official updater from the 16-owner scientific composite. Required physical Windows DPI 125/150/175/200, 36 screenshot owner review, independent original five-case quantitative scientific checks, per-attempt authentic SHA proven science fixtures kept private, real signing and updater distribution. **No release, RC, beta or speculative pass based on source-only CI.**

## 2026-10-22 — GRANADA G18 two real fail-closed checks and exact-method-only native retry

- **First current-main source integration CI [#39898962357](https://github.com/michels-lab/FoamLens/actions/runs/39898962357) FAILED correctly:** exact current-main G15 28/28 real C# adversarial SHA/release-origin tests PASS, science suites Windows+Linux and QuickCup B13 source fixture PASS, but original native science host refused its C# `Program.cs` baseline overwrite (`granada_native_host_composite.cjs`, pinned historical SHA). No scientific owner hash/Play success threshold bypass.
- **Second [#39899820797](https://github.com/michels-lab/FoamLens/actions/runs/39899820797) FAILED early** in a negative code-graft unit test after its successful source science prerequisites. To preserve owner's source, G18 now saves reviewed `main` `Program.cs` as read-only temporary source reference, runs 16-owner scientific host assembly unchanged, then copies **ONLY `DownloadVerifyAndLaunchUpdateAsync(UpdateReleaseInfo)`** from current-main source into original composed host. First pass checked symbol presence but would have accepted an otherwise modified method; adversarial test correctly rejected this weak guarantee.
- **Corrected fail-closed transplant:** `tools/granada_g18_main_updater_method.cjs` now independently loads immutable exact reviewed source from commit `01e032279ce165e5d62c1d1e93371fcf52f620c6`, requires **full method byte identity**, requires original host updater method match exact pinned baseline `529d7055a6d97d06d2ee4158e858de94037228d7`, and guarantees *all remaining scientific host C# bytes unmodified*. Rejects URL/hash tamper, missing signatures, source drift, graft replay. The genuine main `UpdateAssetIntegrity.cs` is compiled with original host and tested via 28 C# negative/positive cases. G16 exact v33 original module/forced G7 compact at 1140px, B13 scientific Field, 36 captures, real Setup+Portable and 2 additional scientific restarts per distribution remain enforced.
- **Separate quick cross-OS negative [G18 #39900324351](https://github.com/michels-lab/FoamLens/actions/runs/39900324351) and exhaustive real native [#39900324375](https://github.com/michels-lab/FoamLens/actions/runs/39900324375) CI queued/running**; status PENDING until actual terminal reports. Isolated [test PR #237](https://github.com/michels-lab/FoamLens/pull/237) remains draft, never merge. This produces a *scientific multi-owner composite containing current-main exact G15 UPDATE METHOD and G16 MODULE*, **not as-shipped current-main-only binary**. Final installed distribution, physical DPI, owner screenshots, signing, updater network and numerical scientific validation still open; **no stable release, beta or RC**.

## 2026-10-22 — GRANADA G18 exact combined main host in real Windows B13, isolated validation started

- Created **test-only [PR #237](https://github.com/michels-lab/FoamLens/pull/237)** from prior genuine original 16-owner WebView2/QuickCup scientific integration. In disposable Windows CI only, it sources the actual **`main` production `Program.cs` blob `185a71faeb70bd49c11ac06350c81833bc9343c7`** and exact original G15 `UpdateAssetIntegrity.cs`, G15 C# SHA/HTTPS adversarial test harness and original G17 integrated guard source from pinned ancestor `01e032279ce165e5d62c1d1e93371fcf52f620c6`. It fails closed if any reviewed G15/G16 product blob differs from currently live `main`; only THEN reconciles original temporary science/UX B13 owner modules. This tests **actual product host/updater and Play together in a scientific composite**, but is **NOT the exact shipped-only main binary**: original 16 owners contribute additional unmerged components and temporary B13 instrumentation.
- Started real cross-OS/Windows scientific validation [GitHub Actions #39898962357](https://github.com/michels-lab/FoamLens/actions/runs/39898962357). Preserves 5 genuine QuickCup B13 metal/mold cases, time 9.8s, original `playNotCollapsed`, seven cameras, source G16 min-width with disposable G7 class forced at 1140px, 36 original workspaces, true Setup+Portable plus two EXTRA native starts each and independent per-attempt source-bound OpenFOAM field PNG/hash. G15 actual C# adversarial SHA256/official release URL tested in same Windows candidate environment. **Result PENDING when this entry created**: a queued/running CI must never be described as acceptance; read job and raw original native measurements before new merge or signoff.
- No G18 test-only merge, no original Play gate relaxation, no foreign-app code, no QuickCup private physical case tree copied to `main`. No beta, RC, public tagged stable binary, release or automatic updater. [P0 #230](https://github.com/michels-lab/FoamLens/issues/230) mitigation product is merged but final exact-main as-shipped build, human review, physical Windows DPI 125/150/175/200%, code signer, numerical science and live updater distribution remain open.

## 2026-10-22 — GRANADA G17 merged: permanent combined G15+G16 regressions on current main

- **Release-safety CI integrated:** [G17 PR #236](https://github.com/michels-lab/FoamLens/pull/236) merged into `main` at **`0a9d10bdd283f196c8353e9b0addd0f9d66b82d3`** after original exact source PR SHA `717024453344a1d002409d74afbbc2ed4a605602` passed [dual-OS full-integrated G15+G16 CI #39895691342](https://github.com/michels-lab/FoamLens/actions/runs/39895691342) (Ubuntu+Windows both SUCCESS) and [cross-app repo ownership #39895691314](https://github.com/michels-lab/FoamLens/actions/runs/39895691314) (Ubuntu+Windows both SUCCESS). Only adds `.github/workflows/granada-g17-integrated-guards.yml`, `tools/granada_g17_integrated_guards.test.cjs` and `docs/GRANADA_G17_COMBINED_RELEASE_SAFETY_2026-10-22.md`; no product CFD, front-end, installer or case file modifications.
- **Automated future checks** on PRs/pushes to main touching original source: real .NET8 production `UpdateAssetIntegrity.cs` link adversarial checksum and HTTPS release source/asset tests from G15, original updater host consent and SHA download caller regression, original 70.390625px Play failure negative and original G7/G12/G16 higher-specificity positive/compact tests, new combined-current-main `Program.cs` + seven G13 cameras source invariants, and FoamLens foreign-app contamination boundary; all independently run on both Ubuntu and Windows. Never interpret this source CI as installed native, physical Windows scaling, human aesthetic approval, signed package, updater end-to-end network or numerical CFD accuracy.
- **G16 product already merged** by [PR #234](https://github.com/michels-lab/FoamLens/pull/234) to `main` **`5e792da6301a38929d10704f5c0b20db41d7e326`**. Strict forced stale G7 compact WebView2 original B13 [run #39893531580](https://github.com/michels-lab/FoamLens/actions/runs/39893531580) native four jobs PASS, 2× Installed+2× Portable additional true restarts and per-start original source-verified metal/mold Field PNG, original physics and 36 captures. Downloaded [native artifact #12476695920](https://github.com/michels-lab/FoamLens/actions/runs/39893531580/artifacts/12476695920); each original 1140px forced `#appShell.gfwCompact` reports corrected Play 112×32px/minWidth112 and `originalClassRestored:true`, and each 640px retains 106×30 original compact Play. Temporary forced class belongs exclusively to test-only PR #235, not permanent product source. Original test manifest `REQUIRES_HUMAN_REVIEW` and `human_approved:false`; physical OS DPI 125–200% untested.
- **Decision:** G15 and G16 product code, G17 integrated prevention CI are in `main`. Old P0 [#230](https://github.com/michels-lab/FoamLens/issues/230) has actual defect reproduced, source mitigation integrated, and controlled native causal counterfactual verified; keep original issue open for post-merge exact `main` combined installer, human and physical DPI follow-up rather than asserting all future Windows machines flawless. Do not merge the historical stacked test-only PRs as product. **NO final release, RC, beta, or preview binary published.** Outstanding release gates remain original full-tab owner review, DPI at physical scales, science numerical validation, code-signing/publisher, verified updater channel, and exact-main final package.

## 2026-10-22 — GRANADA G16 merged after **forced** original compact CSS collision proof in Installed+Portable

- **Source integration completed:** [G16 product PR #234](https://github.com/michels-lab/FoamLens/pull/234) with original exact reviewed SHA `225f66ae6311e102eb5d40b9222b93d8a6b2d704` squash merged to `main` commit **`5e792da6301a38929d10704f5c0b20db41d7e326`**. New versioned `v33-granada-wide-play-cascade-guard.js` corrects the observed original 1140 CSS px Play 70.390625px issue by adding strictly higher `#appShell.app.gfwCompact` CSS specificity to original source G12 112px Play/transport rules. Applies only to Field 1025–1250 CSS px if stale original G7 `gfwCompact` class survives; original 640/G7 camera/scientific/solver inputs untouched. Source Linux+Windows regression [#39892003035](https://github.com/michels-lab/FoamLens/actions/runs/39892003035), FoamLens repo boundary [#39892003074](https://github.com/michels-lab/FoamLens/actions/runs/39892003074), original actual Windows build+OpenFOAM [#39892003044](https://github.com/michels-lab/FoamLens/actions/runs/39892003044) SUCCESS with publish SKIPPED.
- **Native indirect and direct acceptance both SUCCESS**: [original B13 native run #39892113522](https://github.com/michels-lab/FoamLens/actions/runs/39892113522) first proved genuine full real QuickCup 5-case metal/mold t=9.8 s, science/CAD/Field/Play+Camera and Setup/Portable 4/4 jobs, original 36 captures, and **2 additional** packaged startups for each variant with independent per-launch original scientific Field PNG/log/hash proof. [More stringent **forced** original compact CSS native run #39893531580](https://github.com/michels-lab/FoamLens/actions/runs/39893531580) **4/4 jobs SUCCESS**. Original real [artifact #12476695920](https://github.com/michels-lab/FoamLens/actions/runs/39893531580/artifacts/12476695920) downloaded and parsed: 4 extra true native starts (two Installed, two Portable), all `native_exit_code:0`, source-bound original B13 five-case metal/mold scientific Field PNG proof true, identical binary SHA across installed and portable, original `playNotCollapsed:true` at 1140 & 640. Crucially at **each of the 4 genuine 1140 CSS px launches**, disposable WebView2 synchronous test **temporarily forces original `#appShell.gfwCompact`**, measures ORIGINAL Play **112×32px**, computed minWidth112px/maxWidth:none, original client/scroll 110/110, label/loop intact, `g16ForcedCompactReplay.result:PASS`, `replayClassPresent:true`, `originalClassRestored:true`. At **all 4 actual 640 CSS px launches**, original Play 106×30px, original `playNotCollapsed:true`, G16 override NOT_APPLICABLE, original G7 behavior preserved. Verified 36 native screenshot slots and visually inspected Installed+Portable original Field wide/compact captures. Original screenshot manifest nevertheless declares `status:REQUIRES_HUMAN_REVIEW`, `human_approved:false`: owner aesthetic signoff is NOT claimed. Test-only [native PR #235](https://github.com/michels-lab/FoamLens/pull/235) stays unmerged, as do historical stacked composites; its temporary forced class is NOT included in production source.
- **P0 issue [#230](https://github.com/michels-lab/FoamLens/issues/230)** original failure proven: before fix genuine Installed Play `70.390625×30`, `minWidth:68px`, only minimum original Play-width subcriterion failed (G7 class CSS specificity). The historical asynchronous presence was not directly captured during the failing run, but an independent direct forced G7 class counterfactual now proves the higher-specificity G16 override avoids **that exact original CSS collision**. Mark implemented/mitigated; do not assert 100% impossibility of future startup failures or close release QA without testing exact post-merge main G15+G16 source in final distribution.
- **NO new stable release** or RC/beta/preview created. Additional independent gates remain owner all-tab visual review, physical Windows DPI 125/150/175/200%, scientific numerical accuracy, signing/Windows SmartScreen and end-to-end updater, verified production distribution and post-merge G15+G16 source integration.

## 2026-10-22 — GRANADA G16 native corrected v33 completed 4/4, forced stale compact CSS test underway

- **Complete original real Windows QuickCup B13 G16 run [#39892113522](https://github.com/michels-lab/FoamLens/actions/runs/39892113522) PASS 4/4 native jobs**: original five scientifically sourced metal/mold cases, WebView2, Field 2D/3D/Camera, t=9.8s, genuine Setup+Portable native capture plus two extra native restarts each, original per-start independent OpenFOAM scientific source/Field PNG gate. **True [evidence artifact #12475533411](https://github.com/michels-lab/FoamLens/actions/runs/39892113522/artifacts/12475533411)** downloaded and independently parsed. Four separate packaged `native-original-play.log`, four original multi-region Field PNGs and independent physical-case gate JSON. Summary `all_passed:true`, source-bound B13 Field PNG gate true on all four. Eight per-window original Field data reports: every 1140 Play original `112×32px, minWidth112px, client/scroll110/110`, `playNotCollapsed:true`, `g16NativePlayAudit.result=PASS`; at 640 original compact `106×30px, client/scroll104/104`, `g16NativePlayAudit.result=NOT_APPLICABLE`. All Camera/clock/region physics gates passed. Fixed product exact v33 head `225f66ae6311e102eb5d40b9222b93d8a6b2d704`, source Linux/Windows [#39892003035](https://github.com/michels-lab/FoamLens/actions/runs/39892003035), ownership [#39892003074](https://github.com/michels-lab/FoamLens/actions/runs/39892003074), and actual Windows build/sci [#39892003044](https://github.com/michels-lab/FoamLens/actions/runs/39892003044) also PASS; publish step SKIPPED.
- **Causality caveat:** the new original G16 read-only native audit reports `staleG7CompactClassAtWideWidth:false` on all FOUR successful 1140 readings. Earlier actual G14b Windows [#39889145834](https://github.com/michels-lab/FoamLens/actions/runs/39889145834) and first G16 same-specificity run [#39890840427](https://github.com/michels-lab/FoamLens/actions/runs/39890840427) both failed Installed Play at exact original 70.390625px/minWidth68, matching G7 compact CSS signature. Passing when original compact class not stale cannot alone prove the CSS-precedence collision is fixed.
- To avoid a false P0 signoff, **test-only G16 source branch PR #235** now temporarily **forces actual original `#appShell.gfwCompact` at 1140px within synchronous real WebView2**, checks original Play width >=112px, minWidth>=112px, maxWidth none, read-only text/aria and returns the prior class in `finally` before leaving the same JS tick. It retains the native original `playNotCollapsed` + seven original cameras + physics gate and requires `g16ForcedCompactReplayPass`; compact <=1024 remains NOT_APPLICABLE. Source 8 negative/positive cases pass Linux/Windows [#39893531584](https://github.com/michels-lab/FoamLens/actions/runs/39893531584); real exact native B13 [#39893531580](https://github.com/michels-lab/FoamLens/actions/runs/39893531580) underway, no new real pass claimed yet.
- **Current decision:** product [G16 PR #234](https://github.com/michels-lab/FoamLens/pull/234) still **DRAFT and UNMERGED** until deliberate installed forced compact CSS proof (or other direct native evidence). [P0 Play #230](https://github.com/michels-lab/FoamLens/issues/230) OPEN. No release candidate/beta/prerelease/final release; actual physical Windows DPI/human owner aesthetic approval, updater and scientific numerical accuracy gates remain separate.

## 2026-10-22 — GRANADA G16 first native red, stronger ID-specificity retest underway

- [G16 first real B13 Windows native run #39890840427](https://github.com/michels-lab/FoamLens/actions/runs/39890840427) **FAILED** in the original first extra Installed restart after two genuine Portable repeats passed source-bound QuickCup B13 per-start physics/Field PNG checks. Downloaded [actual native artifact #12474921648](https://github.com/michels-lab/FoamLens/actions/runs/39890840427/artifacts/12474921648): original Play again measured **70.390625×30 px**, `minWidth:68px`, client/scroll `68/68` despite viewport **1140px**; original text/loop aria, physical time/metal/mold, Camera 7/7 passed. Initial G16 additive v33 rule matched G7's CSS selector specificity but could still lose to G7 when its stylesheet was appended later. Correctly rejected, no source merge.
- **G16 revised product** [PR #234](https://github.com/michels-lab/FoamLens/pull/234) exact head `225f66ae6311e102eb5d40b9222b93d8a6b2d704`: new v33 wide Field rule includes additional original `#appShell` ID, guaranteeing higher CSS specificity than G7's `.app.gfwCompact` `!important` selector regardless of injection order, while leaving <=1024px original G7 unaffected. Dual-OS [source #39892003035](https://github.com/michels-lab/FoamLens/actions/runs/39892003035) and boundary [#39892003074](https://github.com/michels-lab/FoamLens/actions/runs/39892003074) PASS; original Windows build [#39892003044](https://github.com/michels-lab/FoamLens/actions/runs/39892003044) running. **No Installed/Portable success yet.**
- The first more stringent G16 native integration [run #39891439619](https://github.com/michels-lab/FoamLens/actions/runs/39891439619) FAILED **before packaging**, in a *test-only* duplicate G14 telemetry graft in source fixture, not product. Fixed the test to respect already composed G14 input. Latest pinned strict [test PR #235](https://github.com/michels-lab/FoamLens/pull/235) [run #39892113522](https://github.com/michels-lab/FoamLens/actions/runs/39892113522) retests corrected exact v33 source with extra original `g16NativePlayAudit` viewport/class-state diagnostic and fail-closed `g16NativePlayPass`, plus B13 source-bound metal/mold/field PNG every extra installed/portable restart. Original native Play, Camera and scientific gates UNWEAKENED.
- **P0 #230 remains open, G16 stays DRAFT and UNMERGED, no RC/beta/prerelease/final public binary.** Separate G15 updater security already merged as product after Windows build; not included in G16 temporary original science native package.

## 2026-10-22 — GRANADA G15 checksum asset integrity MERGED, G16 Play P0 precise native root symptom

- **G15 product security integrated:** [PR #233](https://github.com/michels-lab/FoamLens/pull/233) was squash merged to main SHA `fb0d47e9992da862e62b721f6e8b1e1978a05fc7` after source [G15 original .NET8 C# negative tests Windows+Ubuntu #39890025152](https://github.com/michels-lab/FoamLens/actions/runs/39890025152) PASS, cross-app boundary [#39890025046](https://github.com/michels-lab/FoamLens/actions/runs/39890025046) PASS, original scientific cache checks [#39890025074](https://github.com/michels-lab/FoamLens/actions/runs/39890025074) PASS, original QuickCup scientific regression and actual Windows build/installer smoke [#39890025095](https://github.com/michels-lab/FoamLens/actions/runs/39890025095) PASS. Release publication job SKIPPED; no release binary/tag, RC, beta or stable installer uploaded. Product `UpdateAssetIntegrity.cs` now rejects ambiguous checksum manifests and third-party/different release-tag URLs, binds SHA256 to original requested installer and preserves explicit user consent and developer/Store limitations. **Not a publisher digital signature or end-to-end signed update proof.** Doc: `docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md`.
- **G14b original B13 stricter native failed as designed:** [run #39889145834](https://github.com/michels-lab/FoamLens/actions/runs/39889145834) successfully verified twice Portable with exact 5-case QuickCup metal/mold original source-bound per-restart Field PNG. **First installed extra repeat failed real native `playNotCollapsed`**; downloaded original [evidence artifact #12473769702](https://github.com/michels-lab/FoamLens/actions/runs/39889145834/artifacts/12473769702) and independently parsed original G14 passive telemetry. At CSS wide 1140×820/dpr1, original `fwTimePlay` is **70.390625×30px**, computed **minWidth:68px, maxWidth:100%, fontSize:12px**, client/scroll width **68/68**. **Only original subcondition `rectWidthAtLeast100=false`**; text Play, aria loop, height>=28, font loaded, original 9.8s physical metal/mold, source B13 regions and 7 original Camera controls all true. Earlier Portable same EXE rect 112×32px, computed minWidth112/font11, client/scroll 110/110.
- **Evidence-backed CSS collision:** original G7 compact `v27-granada-compact-workbench.js` `.app.gfwCompact` selector sets **68px min-width!important** with more CSS specificity than original G12 wide `v31` source min112!important. That old G7 rule's computed values match installed failure at 1140. Timing/stale class is a strong hypothesis, **not experimentally confirmed** because original failing telemetry did not record `#appShell.gfwCompact`. Source-only [G16 PR #234](https://github.com/michels-lab/FoamLens/pull/234) adds versioned v33 **@media only 1025–1250px** higher/equal-specificity override for original Play/transport, preserving G7 <=1024 and original physics/cameras. Exact source SHA `0fdaa7bf5d590c9db153e8e41a92721b4bc3f7c5` dual-OS source [#39890656957](https://github.com/michels-lab/FoamLens/actions/runs/39890656957) and boundary [#39890656618](https://github.com/michels-lab/FoamLens/actions/runs/39890656618) PASS.
- **G16 product NOT merged:** isolated source-pinned genuine [B13 Installed+Portable PR #235](https://github.com/michels-lab/FoamLens/pull/235), [run #39890840427](https://github.com/michels-lab/FoamLens/actions/runs/39890840427), tests same original 16-owner scientific/CAD G7–G14b native without changing any original physical gate, 36 PNG screenshot review slots, actual Setup/Portable and two **additional** true starts per distribution with independent source-bounded original 5-case Field PNG/manifest/hash on each attempt. **No native success or release signoff until actual native result read and original replay verified.** Issue [P0 #230](https://github.com/michels-lab/FoamLens/issues/230) remains OPEN, no original `playNotCollapsed` relaxation. Separate G15 updater merge not included in this disposable scientific integration.
- Outstanding stable release gates remain physical OS DPI at 125/150/175/200, original visual owner approval, quantitative numerical case science, signature/provider authenticity and end-to-end updater distribution. No RC/beta, preview or tagged stable binary.

## 2026-10-22 — GRANADA G14 8/8 repeated packaged Play startups PASS; G14b provenance gate started

- Two original real B13 Windows full test executions [#39887228299](https://github.com/michels-lab/FoamLens/actions/runs/39887228299) and [#39887309796](https://github.com/michels-lab/FoamLens/actions/runs/39887309796) each finished **4/4 jobs SUCCESS** including real original physical metal/mold, WinForms/WebView2, Setup/Portable and 36 actual screenshots. EACH ran four additional Play/Camera/Field `--smoke-test` starts (two per distribution), **8/8 total extra native starts passed**.
- Verified [#39887228299 actual artifact #12473607244](https://github.com/michels-lab/FoamLens/actions/runs/39887228299/artifacts/12473607244): four independent original per-run logs and real Field PNGs, JSON status `all_passed:true`, original Portable and Installed EXE SHA256 `8f2f978beebbb5965957be6d1d68222d315bf3c97fbe705bf7ae38c674cde9f2`. Every extra run measured 1140/640 Field: `playNotCollapsed:true`, six independent Play conditions true, client/scroll 110/110px wide and 104/104px compact. Original CAD/checkMesh/OpenFOAM metal+mold View B signatures present. No physical OS DPI or owner aesthetics approved.
- **Intermittent installed P0 #230 remains OPEN.** Earlier actual native [#39871991261](https://github.com/michels-lab/FoamLens/actions/runs/39871991261) failed `playNotCollapsed:false`, without criterion telemetry. Later passing starts do not establish permanent root-cause repair; original Play assertion unchanged.
- New independent **test-only [G14b PR #232](https://github.com/michels-lab/FoamLens/pull/232)** strengthens EACH new real packaged repeat with original `granada_real_case_native_gate.py` on its own log, exact 5-case B13 physical source SHA provenance and real multiregion Field PNG, plus per-attempt gate JSON/image SHA. Dual-OS and real B13 CI queued; no newer success claimed. G14/G14b diagnostic branches not merged to main; no RC, preview, tagged stable release or distribution published.

## 2026-10-22 — GRANADA G13 original Camera UI integrated; G14 native Play P0 intermittent watch remains open

- **Actual product integration:** [G13 original seven-camera PR #228](https://github.com/michels-lab/FoamLens/pull/228) was squash merged into `main` as `f1ad83f1fe9a05c7730151b5586ee7185a94b6b1` after source exact SHA `f394e5f765b8fb3e0ced367d3625eb3bfd59c471` passed full source/ownership/Windows build and two repeated real scientific, native installed and portable B13 end-to-end workflows. Scope only versioned v32 original 7 Camera labels, laptop Field 1025–1250px and compact Camera shelf <=1024px reflow; no duplicate camera controls, OpenFOAM data/time physics or unrelated apps.
- **Two genuine independent Setup+Portable passes:** [#39885432973](https://github.com/michels-lab/FoamLens/actions/runs/39885432973) (all four jobs PASS; [authentic native evidence artifact 12472926006](https://github.com/michels-lab/FoamLens/actions/runs/39885432973/artifacts/12472926006)) and [#39885572940](https://github.com/michels-lab/FoamLens/actions/runs/39885572940) (all four jobs PASS). Both retained original 5 scientifically sourced QuickCup B13 cases, physical metal/mold geometry, time 9.8s, WinForms/WebView2, genuine installed+portable execution and original 36 captured slots. Original G13 camera native contract at 1140 CSS px measured all seven original 95×32px buttons and shelf `scrollWidth=clientWidth=1140`; at 640 Camera shelf fits 640px and Field Play preserved. Actual native installed 1140px + 640px screenshots inspected; no owner visual sign-off `human_approved` or physical OS DPI matrix claimed.
- **G14 passive diagnostic observed (not a proven permanent repair):** each pass had `playNotCollapsed:true` and six original independent criteria true at both sizes. 1140px Play rect 112×32, client/scroll width 110/110, `▶ Play ↻`, loop aria, computed Inter fallback font 11px/800 and G12/G13 stylesheet both loaded; at 640px 106×30, client/scroll 104/104, computed font 12px/800. These measurements show **no original Play failure** on these runs. Earlier actual installed [39871991261](https://github.com/michels-lab/FoamLens/actions/runs/39871991261) did fail `playNotCollapsed:false` without independent measurements. Original intermittent P0 [#230](https://github.com/michels-lab/FoamLens/issues/230) stays open pending recurrence/individual failure diagnosis; no assertion weakening or unverified claim of root cause resolution.
- **G14 instrumentation** remains in **isolated test-only [PR #231](https://github.com/michels-lab/FoamLens/pull/231)**; original native conjunctive Play success gate and source owner files remain unmodified in main. G13 historical native test PR #229 is also test-only; never merge these stacked ephemeral suites as product.
- **Release deliberately NOT authorized:** full production current-main SHA CI, physical Windows DPI 125/150/175/200, cross-tab owner aesthetic review, scientific numeric calibration, updater/signature and final Setup/Portable distribution review still open. No RC/beta/preview or public tagged stable release.

## 2026-10-22 — GRANADA G14 original installed Play diagnostics, no release

- Open P0 [#230](https://github.com/michels-lab/FoamLens/issues/230) follows reproduced genuine installed/portable regression where original `#fwTimePlay` `playNotCollapsed=false` intermittently at 1140 CSS pixels although original physical OpenFOAM metal/mold, time, Camera and previous G12 combined source pass. **Exact failing original criterion is not yet proven**; `playNotCollapsed` includes minimum width, height, text overflow, visible Play/Reproducir label and loop/bucle accessibility.
- Created **test-only** [G14 native PR #231](https://github.com/michels-lab/FoamLens/pull/231), stacked on isolated G13 native #229, never main product. A fail-closed one-time JS graft in temporary Windows native C# host records six separate original Play gate subconditions, actual Play rect/client/scroll dimensions, font family/weight/line height, CSS overflow, text and aria, original physical clock and container dimensions, stylesheet states and DPR. No changes to original G12/G13 modules, UI source, CFD data, handlers or native `playNotCollapsed` truth condition.
- **Eight of eight diagnostic positive/negative tests on both Windows and Linux PASS**, [workflow #39885572936](https://github.com/michels-lab/FoamLens/actions/runs/39885572936). This test stack predates merged source-ownership scanner #208; the cross-platform diagnostic workflow reads the verified scanner from current main and applies it read-only against the actual stacked test checkout, preserving app isolation without merging active product branches. First attempt hit a unit-fixture error-match typo and missing old-branch tool; both diagnosed and repaired before above green run.
- Actual native B13 Windows with original source-backed QuickCup metal/mold, original scientific field/cameras, genuine Setup+Portable and original 36-screen capture contract is scheduled by GitHub CI on G14 test PR. The workflow additionally uses `if: always()` to preserve original last portable/installed app log, individual Play failure diagnostics and original failing Field PNG; no setup executable, case files, tag, prerelease or stable app release is uploaded. **Do not infer native installed approval from the passing eight source tests.** Results must be read against exact native commit; root cause before product fix or G13 merge.
- Release gates still open: actual installed `playNotCollapsed` P0, G13 owner visual acceptance, all-tab screenshots/physical DPI, quantitative CFD checks, updater and signed final distribution. Original product G13 PR #228 remains UNMERGED. No RC/beta/final release.

## 2026-10-22 — GRANADA G13 camera readability source built, native installed Play P0 blocked

- User focus: after G12 corrected Field Play at laptop widths, Camera still occupied a 2293px horizontally overflowing shelf. Implemented isolated [G13 original seven-camera source PR #228](https://github.com/michels-lab/FoamLens/pull/228) as `v32-granada-field-cameras.js`; real original seven camera buttons are labelled/reflow at 1025–1250px. The native first run discovered their original group is reparented from Ribbon to Camera shelf by `v15-ribbon-ui.js`; fixed styles to handle both legitimate parents without duplicating controls. Added only a Camera-only compact 640px shelf wrap to protect G7, never scientific data, time math, original camera callbacks or persisted settings.
- **Source exact SHA `f394e5f765b8fb3e0ced367d3625eb3bfd59c471`**: 11/11 positive/negative original camera tests on both Linux & Windows [#39871966668](https://github.com/michels-lab/FoamLens/actions/runs/39871966668); cross-repo boundary [#39871966649](https://github.com/michels-lab/FoamLens/actions/runs/39871966649) both OS PASS. Read-only `FoamLensGranadaG13.audit()` reports seven actual camera rects, accessible titles, Camera shelf scroll and PASS/FAIL/NOT_APPLICABLE; no native/DPI success fabricated.
- Three genuine native efforts in **test-only [PR #229](https://github.com/michels-lab/FoamLens/pull/229)**, pinning G13 exact source into 16-owner real B13 WinForms/WebView2 and retaining original real metal/mold cases and Field checks:
  - [run 39870171735](https://github.com/michels-lab/FoamLens/actions/runs/39870171735) RED at 1140: original Left 54.44px, Top 53.28px and source Camera shelf overflowing; root cause original DOM parent mismatch. Fixed.
  - [run 39871028632](https://github.com/michels-lab/FoamLens/actions/runs/39871028632): native 1140 **Camera PASS** at seven measured 95×32px and shelf `scrollWidth=clientWidth=1140`, Play/science pass; original 640 G7 Camera shelf retained 2300px horizontal scroll, causing old original toolbar out of view. Fixed via Camera-only compact wrapping.
  - **Final-current source** [run 39871991261](https://github.com/michels-lab/FoamLens/actions/runs/39871991261): raw combined native at both 1140 and 640 passed all original Field/science/Camera/Play checks. In **Portable B13 installed-app smoke** at 1140, seven Camera controls remained PASS (all 95×32, shelf fits exactly 1140), original clock, metal/mold, physical scene, region and camera docking PASS, but original independent `playNotCollapsed=false` caused correctly FAIL. This is an **intermittent G12 original Play packaging/resize/font issue** — old G12 packaged [39865252132](https://github.com/michels-lab/FoamLens/actions/runs/39865252132) PASS with the same original combined semantic gate; individual Play subconditions not logged. Native owner P0 [#230](https://github.com/michels-lab/FoamLens/issues/230) requires explicit original Play rectangle/clientWidth/scrollWidth/text/aria telemetry + exact-SHA installed before any fix. Do not claim 36 G13 final captures, human aesthetic sign-off, physical OS DPI 125–200%, or completed release.
- **State:** G13 source PR #228 remains draft **UNMERGED**; test-only PR #229 remains unmerged; main product source unchanged by G13. Cross-app protection remains intact. No RC, beta, final stable tag or release. Continue independent source-owner analysis and no weakening of `playNotCollapsed`. Next Granada must consult issue #230 before any native acceptance claim.

## 2026-10-22 — GRANADA G12 Field Play laptop layout integrated after original native B13 PASS

- **User-facing code integrated:** [PR #226](https://github.com/michels-lab/FoamLens/pull/226) squash merge **`6971795c42a6445de12e90464168c6d99e9f3b3d`** into main after exact source SHA `c7254c84dca3b4f53a931beaa578c85e1a5890bb` source CI and actual independent native installed proof. Adds versioned `desktop/src/FoamLensDesktop/frontend/v31-granada-wide-field-ribbon.js` for active Field 1025–1250 CSS pixels: original playback transport takes a real first full-width ribbon row, Play fits its source label, and all original time, temperature/region/CAD/3D source paths and existing Field/Time Series modules are unchanged. Original 640px G7 compact UI remains independent.
- **Source and P0 negative regression:** [workflow #39864972093](https://github.com/michels-lab/FoamLens/actions/runs/39864972093) green **11/11 tests on Ubuntu AND Windows**, reproducing clipped/offscreen/narrow original Play at 1140px, missing physical clock, bad loop aria, EN/ES and responsive boundary. [Repository ownership #39864972107](https://github.com/michels-lab/FoamLens/actions/runs/39864972107) passed on both systems. [Full Windows build #39864972086](https://github.com/michels-lab/FoamLens/actions/runs/39864972086) passed source/real OpenFOAM regression and Windows build; release publication job was skipped, as intended.
- **Original real B13 proof:** separate [G12 native PR #227](https://github.com/michels-lab/FoamLens/pull/227), [run #39865252132](https://github.com/michels-lab/FoamLens/actions/runs/39865252132), **4/4 jobs SUCCESS**, preserving original five physically sampled B13 cases (metal/mold), WebView2, WinForms, real Setup and Portable, scientific region/time checks, installer SHA/parity, original 36 workspace screenshot slots. Native Installed **and** Portable logs at width **1140** AND **640** report `playNotCollapsed:true`, `clockMatchesRealFrame:true`, `physicalFrameMatches:true`, `regionLegendMeasured:true`, `cameraDocked:true`. This corrects the genuine earlier 1140px failed assertion [#39666162518](https://github.com/michels-lab/FoamLens/actions/runs/39666162518) **without weakening its condition**.
- **Visual evidence inspected:** Original 1140×820 Field screenshot shows Play/time slider on their own visible top row, controls below, actual metal/mold scene; 640×900 Field retains original G7 compact behavior in Installed/Portable. Both Time Series 640×900 screenshots have chart footprint **598px PASS**, 16/19 qualifying rows per distribution. Native [artifact #12463533655](https://github.com/michels-lab/FoamLens/actions/runs/39865252132/artifacts/12463533655), SHA256 `9d24154bf76b542df589d751e8060ac2ac96df9842c18811678f2b4a9cd09fa5`; 36/36 PNG slots captured with no missing surfaces.
- **Limits / NOT a stable release:** Original visual review schema remains `REQUIRES_HUMAN_REVIEW`, `human_approved:false`. Parity document acknowledges only 16 source-bound original screenshot slots, the remaining 20 captured but not scientifically verified; physical Windows OS DPI 125/150/175/200 NOT measured, CFD numerical solution accuracy NOT certified, no user aesthetic approval, no final updater/signed distribution assets. Test-only stacked PR #227 is **not product code** and must not be merged to main. **No RC, preview, stable release, tag, installer or public binary published by this Granada.** Continue cross-tab Field/camera overflow design and unified final release readiness in independent owner branches; preserve all work.

## 2026-10-21 — GRANADA G8 honest real-Windows failure handoff

- Scope: new compact Data/Time Series PR [#209](https://github.com/michels-lab/FoamLens/pull/209), isolated real Setup/Portable G8 + G7 test PR [#210](https://github.com/michels-lab/FoamLens/pull/210); neither merged nor released.
- Earlier real Windows B13 [run 39662729129](https://github.com/michels-lab/FoamLens/actions/runs/39662729129) passed 4/4 source and physical jobs; installed+portable original screenshots showed an approximately **220px→598px** continuous white chart footprint at 640px, with other 40 comparable screenshots unchanged except minor dynamic runtime pixels. That evidence predates later G8 fix to reveal original scientific series panel and preserve original hidden-list preference/ARIA state; do not reuse it as final G8 acceptance.
- G8 source final SHA `a2fa8ac52815949652c89f37b0f95d86d9b15719` passed Linux+Windows original-selector and cross-app ownership regression workflows [39666057798](https://github.com/michels-lab/FoamLens/actions/runs/39666057798), [39666057882](https://github.com/michels-lab/FoamLens/actions/runs/39666057882). The test-only B13 branch uses exact-source pin and adds a screenshot-width fail-closed gate + five negative cases.
- **Latest real Windows B13 [run 39666162518](https://github.com/michels-lab/FoamLens/actions/runs/39666162518) FAILED**, intentionally blocking further release gates, at original Field wide (1140px) native `playNotCollapsed=false`: `#flFieldContextShelf.scrollWidth=2293`, `clientWidth=1140`, `scrollLeft=870`, toolbar width `1410.80` and right `1410.73`. Other metal/mold physical tests passed (`clockMatchesRealFrame=true`, `regionLegendMeasured=true`, `cameraDocked=true` etc.), but that is not a UI pass. Native Setup/Portable 36 G8-final screenshots and G8 new pixel-width gate did **not** execute after this failure; do not claim 36/36 on final source.
- Failure belongs to original Field Ribbon/G7 active owners [#179](https://github.com/michels-lab/FoamLens/pull/179) and [#205](https://github.com/michels-lab/FoamLens/pull/205), not G8 Data-only CSS. Precise condition sent to their PR conversation threads and PR #210. Original time transport uses 106px Play and fixed 460px transport; actual scroll/client/text/ARIA subcondition must be measured before changing. Do not weaken `playNotCollapsed`.
- **Status:** source G8 implemented and dual-OS unit/regression passed; native final G8 QA blocked by Field wide visual regression, not merged and no release. Next: source-owner fix or exact reproduction for Field 1140px EN/ES and DPI, then rerun G8 final B13 pinned integration and inspect new installed+portable images. Source snapshots, original OpenFOAM data and user installations preserved.

## 2026-10-21 — GRANADA FoamLens boundary protection merged (#208)

- Completed one isolated cross-app repository integrity block, with no scientific engine, CAD/Field/Time Series UI or owner-case data modified. GitHub PR [#208](https://github.com/michels-lab/FoamLens/pull/208) merged to main at `18698eea67b60132d9060b9746dc5716964312e0`, exact reviewed head `b56ceaa0121d31f81ffb75662067ff7705094526`.
- New source ownership guard `tools/test_repository_boundaries.cjs` uses tracked files only, detects foreign-app source imports, fixture paths and product identity, emits optional JSON, and fails for unreadable/oversized tracked source. Companion `tools/test_repository_boundaries_selftest.cjs` checks negative/positive and temporary real Git index behavior. Workflow `.github/workflows/foamlens-boundary-regression.yml` gates Linux/Windows PRs and reruns existing scientific File Steward checks on Linux.
- **Actual CI evidence:** [run 39658724876](https://github.com/michels-lab/FoamLens/actions/runs/39658724876), both Linux and Windows SUCCESS. Linux: 32 assertions PASS, 174 tracked source/test files scanned, zero eligible foreign-app signatures, 12 existing File Steward tests PASS and inventory read-only PASS. Earlier red CI exposed an undetected JSON-quoted identity; fixed and verified before merge.
- This is **source/test provenance QA**, not a desktop app release, human UX approval, native DPI acceptance, or CFD physical validation. The G0–G7 and installed B13 branches remain independent and in progress; no stable app release published here. Full handoff: [boundary validation](granada/FOAMLENS_REPOSITORY_BOUNDARY_20261021.md).

## 2026-10-21 — Correction: Perspective Council is for ChatGPT, not Copilot

- Owner clarified these perspectives must help the assistant doing Michel's Lab development. The four mistakenly Copilot-specific perspective profiles are removed, replaced by four provider-neutral `.michelslab/agents/*.md` role instructions, readable through GitHub and usable with the master offline prompt pack.
- No independent AI execution, parallel workers, background process, product code edit or release is claimed. Existing unrelated GitHub/Copilot infrastructure stays unchanged.

## 2026-10-21 — Product Perspective Council agent profiles (branch candidate)

- Added **read-first review agents**: independent Contrarian, User Advocate, Intelligence Architect and Council with product-specific instructions. The Council synthesizes overlooked opportunities, alternative designs and measurable experiments; shared source-of-truth is `michels-lab/Michel-Software-Standards/standards/PERSPECTIVE_COUNCIL_STANDARD.md`.
- Applies to OpenFOAM import, 3D/2D Fields, Analysis, scientific provenance, CAD, mesh, time series and visible navigation controls; never invent physics or datasets. Product-specific reviews are proposals, not implemented features or established test evidence. No live agent execution, CI validation, installed QA, production code changes or release claimed in this change.

## 2026-10-20 — GRANADA ambiciosa: macro-bloques multi-entregable (regla adoptada)

**Orden del propietario:** evitar correcciones mínimas encadenadas; elegir campañas de desarrollo con aproximadamente **3–6 paquetes sustanciales relacionados y no interferentes**, cuando el backlog lo permita. Cada paquete debe entregar código/experiencia tangible, recuperar estados y bordes, añadir pruebas de regresión y documentar las verificaciones reales. El tamaño no justifica pisar ramas/claims, mezclar cuentas, omitir QA ni dar por concluida una aceptación física pendiente. Si algún paquete está bloqueado por login, hardware, CI o release, aparcarlo con issue/PR/SHA y continuar con otro trabajo seguro. El objetivo es hacer más, **no aparentarlo**. [Estándar maestro](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/OPERACION_GRANADA_STANDARD.md).

**Objetivo de producto para próximas Granadas:** Actual CAD/STL import, Field/3D/Analysis UI across tabs, CFD data integrity, region selection, time-series comparisons, Developer Twin evidence and installed Windows QA. Do not assert scientific results without source.

**Estado de esta entrada:** adopción del protocolo únicamente; no afirma nueva funcionalidad, tests completados, integración de código ni publicación. Todo release/producción exige autorización expresa. Conservar los PRs y pendientes previamente registrados.

# FoamLens Git Audit Log

## 2026-10-27 — Granada #152 after #151 MAIN scientific merge (UNRELEASED)

- #166 energy owner module is now merged on authoritative original main `0f36653ff7b441ab0a4c7fa457e12c69d7e92785` (source-only, no public release). The isolated original #167 thermocouple implementation and regression work was first reconciled on pre-energy main, then source case parser CI failed on a real nonzero case 31 because a JS regex was inadvertently double escaped. The failing scientific Windows and Ubuntu runs correctly rejected a false green claim.
- Owner module source fix `6fa4cdea450af11fe3fe7b4d301c963f81f2b0fe` restores valid nonzero safe integer case ID, retains rejects for null/empty/incorrect source case identity; a direct source preflight confirms case 31, case 0 and falsified source region/path/XYZ rejection. Scientific Windows and Ubuntu exact SHA CI and native installed/Portable are separate validation gates.
- Reconcile using exact #151 main tree so #166 energy code, existing security protections, original native CAD/Field and master bitácoras remain fully intact; only original #167 scientific frontend/tests/workflow and doc metadata are added. Do not close #152 until real experimental sensor placement, mesh, source, physical-time and published UX are verified; no automatic recalescence interpretation and no stable release.

## 2026-10-27 — GRANADA #152: source-binding correction + reconciled current main (PR #167, not released)

- In prior original scientific core the field history comparison wrongly accepted a probe whose original source key named **another case/region**, whose derived source path named a different probe, or whose original key's 3D XYZ did not agree with the actual sampled coordinates. Additionally, null target case IDs were coerced to the valid case zero by Number(null).
- Same owning #167 branch source now rejects those ambiguities using strict case IDs and `tcProbeSourceConsistent`, invoked in BOTH the picker and metric evaluator. Legitimate exact field-derived probe histories and case zero remain accepted. Adversarial fixtures added for all original misbindings and valid control.
- Loader regression now requires actual G35 trusted embedded AppBundle extension manifest and disallows old arbitrary AppRoot wildcard (source contract). Does not independently certify native runtime or actual user measurements.
- The integration reconciles this original owner branch against original main snapshot `5e4882e8c4c8f6cd92794545b97446b32451e67f` in a TWO-PARENT merge, preserving updated native G35 security, CAD/Field, other science, all current log sections; no direct `main` source/release alteration.
- Remaining: freshly run Windows+Ubuntu owner tests on reconciled exact SHA, full Windows Setup/Portable, real thermocouple fixture and mesh containment, user acceptance, #230/#238 release blockers. This log records a candidate, not successful installed QA.

## 2026-10-19 — Operación Granada #152: thermocouple XYZ mapping candidate

- Fresh branch `feat/granada-152-thermocouple-xyz-validation-20261019` based on `cbf384b81948334b71f1fc67096b026e65b79583`. **Skipped existing open, unfinished** Field #162, CAD #164, 2D/3D #165 and Energy #166 PRs; no edits to those branches or their owning modules, original Windows build or Program.cs.
- Audited preexisting `v14-experimental-validation.js` CSV/time-temperature validation and source-backed `v14-zz-field-workspace.js` 3D Probe field-history creation, plus actual `fvCellContainsPoint` mesh-face containment logic. The standalone `v24-thermocouple-xyz-mapping.js` connects them in Analysis without falsely presenting a nearest center as proof of containment.
- Experimental thermocouple XYZ unit + coordinates, case, material region and measured temperature/time columns must be explicit. Both sensor and simulated 3D probe positions independently require a containing OpenFOAM polyhedral cell in the current loaded case/region. Missing topology, wrong source, non-overlapping time, unconfirmed units, repeated/missing experimental values, or spatial offset greater than user tolerance block evaluation.
- Only real imported/field-derived temperature series are compared; Kelvin conversions, time interpolation only within overlap, n/RMSE/MAE/bias/max error, plot and original physical source/cell metadata exported locally as JSON or paired CSV. Displacement sensitivity requires **other** independently generated probe histories in the same case/region/field family, with separately confirmed cell membership; unavailable is explicit, not fabricated.
- Isolated `desktop/tests/thermocouple-xyz-mapping.spec.cjs`, loader regression and `granada-thermocouple-xyz.yml` test existing probe/experiment contracts on Ubuntu/Windows. First CI loader failure was test-only `module` shadowing CommonJS built-in; corrected. Exact-head fast CI, full Windows setup/portable and real-owner experimental acceptance remain distinct gates; see `docs/GRANADA_152_THERMOCOUPLE_XYZ_2026-10-19.md`.
- Still open: actual thermocouple material-contact/calibration proof, concave cell containment, source case coordinate verification with owner files, target real-world positional perturbation validation, packaged WebView2 visual/functional test and publication. No release authorized; issue #152 remains open.


> Living engineering log for the FoamLens repository.  
> Repository: `michels-lab/FoamLens`  
> Primary branch: `main` · latest verified stable at candidate start: `v1.6.1`  
> Generated from GitHub history on 2026-09-28. Times below are UTC unless noted otherwise.


> Living engineering log for the FoamLens repository.  
> Repository: `michels-lab/FoamLens`  
> Primary branch: `main` · latest verified stable at candidate start: `v1.6.1`  
> Generated from GitHub history on 2026-09-28. Times below are UTC unless noted otherwise.


## 2026-10-27 — GRANADA #151 reconciled on current main for native integration (source QA only)

- Scientific energy PR #166 original source was 202 commits behind current original main. This reconciliation uses a two-parent merge commit from the exact main snapshot `5e4882e8c4c8f6cd92794545b97446b32451e67f` and the exact original PR owner head `134af9cda7721929af2736c80bb3dea5419cd0a8` rather than reverting any updated native Field, CAD, G35 trusted-extension security, Developer, build or scientific modules.
- Only four originally NEW owner paths are carried over: v24 multiregion energy module, its positive/negative scientific tests, and dedicated dual-OS test workflow. Additive original owner descriptions are merged into current main CHANGELOG and scientific roadmap. Original #151 audit history and corrected negative cases are kept below intact, without overwriting any newer main audit entries.
- Verification still required on the NEW reconciled SHA: exact current source Ubuntu/Windows #151 gates, complete native Windows build + scientific fixture + installed/portable startup, compatibility with G35 trust module, and source ownership. Never infer conservation from test synthetic observations, nor publish without #230/#238 hardware/ signing/update gates. No release or version bump.

## 2026-10-27 — GRANADA #151 follow-up: physical-time integration cannot silently downsample

- Reproduced an actual calculation defect on the original same-branch scientific function: a real 40 W peak sampled at t=0.5 s was erased by `maxPoints=2`; the UI-facing balance incorrectly showed interface integrated mismatch `0 J`, whereas the complete six-knot original measurements produce `9 J`. No private research data was needed for this deterministic negative fixture.
- Repaired existing module `mecTimeGrid`: exact measured physical-time knot union or **BLOCKED** if its configured budget is exceeded; no lossy decimation before trapezoid integration. Explicit UI label and increased default/max budgets (20,000 / 100,000 time knots). If exceeding cap the user must increase the bound; no purported conserved result is emitted.
- Regression `desktop/tests/multiregion-energy-conservation.spec.cjs` verifies blocked two-point under-sampling, full six-time result `9 J`, and exact knot preservation. Product source commit `edf74b6d885d7931b6f3e9dce95b8ce356f08885`; fixture commit `65380d68247bf0b77a907de7c4b49de20d03fed0`.
- Scientific JavaScript core direct preflight PASS; dual-OS focused CI: previous source SHA `84019d8d89d40e3f82ea2eb3d63d064ca11910b3` **Ubuntu + Windows PASS**. Latest source+fixture `65380d6` Ubuntu **PASS**, Windows **in-progress at log authoring**; check final exact HEAD before integration. This remains original PR #166, currently conflicted with newer main, no native Setup/Portable acceptance, no final release, no solver data modification.

## 2026-10-27 — GRANADA #151 science provenance repair (PR #166; NOT integrated/released)

- Existing scientific module `v24-multiregion-energy.js` was executed directly at previous branch source: a missing `caseId=null` was accepted as source case 0, and two incompatible W readings at duplicate physical time were silently deduplicated. Original observed status for both negative reproductions: `valid=true` (defects).
- Same owning branch repaired with `mecCaseId` strict nonempty safe-integer identity, including UI case selector/source catalog; missing/unproven case identity now fails closed while real case 0 remains accepted.
- A separate source validation rejects conflicting repeated/indistinguishable physical times instead of silently picking one reading. Identical duplicate observations remain eligible for non-destructive deduplication. No automatically inferred interface area, calorimetry, recalescence, boundary source, or solver mutation introduced.
- Negative/positive same-failure regression fixtures added to `desktop/tests/multiregion-energy-conservation.spec.cjs`. Existing loader test no longer **requires unsafe AppRoot disk wildcard module injection**, to avoid preventing separate G32 security fix (#252). This removes a bad test dependency, not the native G32 vulnerability.
- Committed original PR #166 branch: source `5fefe681cb7a6a06f2e3875c3e8676fc4413e8dc`, regression `ddac8484f7a0266fd7bac1be9574590b8d8e303b`, loader `84019d8d89d40e3f82ea2eb3d63d064ca11910b3`. JS-core in-memory preflight **PASS** for valid balance, missing case rejection, contradictory times rejection and repeated-equal allowed. Fresh GitHub Actions on last commit were **queued at audit time**; no Windows installed/portable, scientific user-case acceptance or current-main compatibility claimed.
- State: **implemented in original OPEN PR, CI/runtime pending, not merged/not released**. Current main and stable v1.8.10 untouched. Next: review current exact-SHA checks and any branch conflicts, reconcile to latest main without overriding other owners, validate native current Windows/OpenFOAM and merge only when all applicable gates pass.


## 2026-10-19 — Operación Granada #151: energy interfaces (unreleased candidate)

- Branch `feat/granada-151-interface-energy-accounting-20261019` starts from main, isolating changes from pending Field #162, CAD #164 and 2D/3D #165.
- Existing `v14-energy-audit.js` already validates the decomposition of energy flux and inventories. A companion `v24-multiregion-energy.js` uses the same discovered measured case series but analyzes signed regional storage and interface reciprocity instead of duplicating the original audit.
- Regions A and B require measured total stored energy [J], same-interface power [W] with explicit outward signs, optional external boundary and source power, and user-confirmed normal/area, storage coverage and all other terms. Computes per-region energy residual and interface mismatch using common physical timestamps with no extrapolation; result is always conditional, never physically certified.
- Unknown/missing units, inconsistent available OpenFOAM dimensions, wrong source region, missing evidence, reused source columns, out-of-range time, and invalid data block calculation. Export is explicit local JSON/CSV, with original source path/column and warnings. No simulations modified or uploaded.
- Independent Ubuntu/Windows spec CI leaves shared Program.cs and original Windows build workflow untouched, preventing collisions with other Granada branches.
- Still pending: actual OpenFOAM owner fixture/physical area and normal verification, multiple external terms, true energy inventory completeness, installed Setup/Portable/WebView2 validation. No version or release change.



> Living engineering log for the FoamLens repository.  
> Repository: `michels-lab/FoamLens`  
> Primary branch: `main` · latest verified stable at candidate start: `v1.6.1`  
> Generated from GitHub history on 2026-09-28. Times below are UTC unless noted otherwise.

## 2026-10-19 — Developer section annotations with persistent location/comment and IA handoff (#158)

- Owner requested direct pinpointing of specific FoamLENS Developer sections, with a remembered comment for each that **survives closing/reopening Developer**, and all comments auto-included in subsequent exported IA debugging context.
- Implemented **Point to section** (click interception), per-element CSS anchor/route/section label/viewport position, user-authored text, created/edited timestamps, editable/deletable note list, Locate/highlight and explicit Save. Stored under dedicated Developer WebView2 localStorage key, up to 100 notes, 2,000 characters per note.
- `Developer/Audit.js` now includes the structured `sectionAnnotations` in local JSON snapshot and annotated IA prompt, with best-effort path/secret redaction at export. Existing Run Audit checks/errors remain a distinct source of evidence and never substitute a human annotation. Annotation text is not captured from other app forms.
- Regression `desktop/tests/developer-twin-audit.test.cjs` verifies saving, app reload persistence, edit/delete, exact section and full note in exported prompt, plus no accidental credential/path inclusion. Native packaged Developer WebView2 smoke now saves a real annotation via UI and validates prompt identity.
- Candidate branch/PR #159, not yet published. This is developer-only software QA; public FoamLENS and scientific Mesh Auditor #150 must stay separate.

## 2026-10-19 — Developer-only twin and AI-exportable software audit candidate (#158)

- User corrected prior interpretation: **not** a Developer button inside the public app. FoamLens Developer must be a separately compiled Windows twin for programmer-only distribution. Share core scientific/UI frontend with normal FoamLENS but isolate binary, installer AppId, program folder, WebView2 profile, cache and host logs.
- Developer variant is built by `-p:FoamLensDeveloper=true`, resulting in `FoamLensDeveloper.exe`; developer Audit.js is embedded only when the developer compile constant is active. Regular `FoamLens.exe` / AppBundle do not contain developer audit tools. Developer Setup has its own AppId and uninstaller. Automatic/public updater disabled on Developer.
- Developer audit captures actually observed JavaScript/window/promise/WebView2 failures and runs bounded, explicit UI checks for missing controls, duplicate IDs, clipping/overlap, device scaling and limited performance data. Includes local actions and source context without recording input field values. Locally exports sanitized JSON or AI troubleshooting prompt with evidence and honest coverage limitations; no automatic uploads.
- Privacy: best-effort redaction of paths, query credentials and Bearer secrets; manual review before sharing a report is mandatory. This is **not** exhaustive source auditing, silent monitoring of all computers, authentication, an AI model embedded into FoamLens, or a guarantee of scientific correctness.
- Build & evidence: local script `desktop/developer/build-developer.ps1`, `desktop/installer/FoamLensDeveloper.iss`, WebView2 real-audit smoke and `desktop/tests/developer-twin-audit.test.cjs`. **Candidate / unmerged at entry**, exact CI and installed acceptance pending; neither edition's public release bumped. Technical documentation `docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md`. Scientific Mesh Auditor #150 remains separate.

## 2026-10-19 — Scientific Mesh & Geometry checkMesh report candidate (#150), clean-main branch

- Recovered source-only Mesh report inspector from stale candidate PR #160 **without rebasing in its unintended duplicate Developer/Time Series commits**. Fresh branch `feat/mesh-quality-source-report-clean-20261019` starts from current `main`, retains merged FoamLENS Developer and Time Series unchanged.
- New `v20-mesh-quality-audit.js` locally imports a selected `.log/.txt` from `checkMesh`; bounds input size; parses OpenFOAM topology, geometry, bounds, cell counts, volume, skewness, aspect ratio, non-orthogonality, warnings/failures. Separates multiple named regions and labels all missing data null/not-reported. Export JSON retains provenance and caution flags; no CFD solver, cloud upload or case mutation.
- Fast scientific regression plus full Windows suite and **real packaged WebView2 inspector assertion**, ensuring the module is truly loaded by the versioned extension injector.
- Still not native polyMesh analysis, automatic `checkMesh`, source defect location visualizations, cross-CAD quality certification, measured owner-case benchmark or release. Candidate only; gates pending.

## 2026-10-19 — Full FoamLENS pending work inventory from other conversations added to main roadmap (documentation-only)

- Owner required permanently preserving **both** newer CAD/STEP/IGES/STL, independent A/B/C/D physical regions and XYZ dimension overlays, Time Series `Variable 0` fixes **and** all previously identified scientific features in other chats. This work adds a canonical plan without claiming completion or shipping new executables.
- **Canonical plan:** `docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md`; tracked features: [#145](https://github.com/michels-lab/FoamLens/issues/145) A–D region/dimensions, [#146](https://github.com/michels-lab/FoamLens/issues/146) Time Series catalog/generation, [#147](https://github.com/michels-lab/FoamLens/issues/147) CAD viewer STEP/IGES/STL/OBJ/BREP, [#148](https://github.com/michels-lab/FoamLens/issues/148) edition-aware STL/OpenFOAM surface export and later meshing, [#149](https://github.com/michels-lab/FoamLens/issues/149) resizable unobstructed viewports/DPI.
- **Additional scientific pending work recovered from other chats and issued:** [#150](https://github.com/michels-lab/FoamLens/issues/150) checkMesh Mesh & Geometry Auditor, [#151](https://github.com/michels-lab/FoamLens/issues/151) multiregion energy and interface conservation, [#152](https://github.com/michels-lab/FoamLens/issues/152) physical-coordinate Thermocouple Mapping with experimental CSV/TXT, [#153](https://github.com/michels-lab/FoamLens/issues/153) real 3D solidification front/phase volumes, [#154](https://github.com/michels-lab/FoamLens/issues/154) comparable observables between 2D and 3D meshes, [#155](https://github.com/michels-lab/FoamLens/issues/155) Scientific Case Health, [#156](https://github.com/michels-lab/FoamLens/issues/156) Phase Change / Momentum, configurable Field Mapping and derived-field checks.
- Existing [#117](https://github.com/michels-lab/FoamLens/issues/117) original 3,008-file cold/warm workload, and [#131](https://github.com/michels-lab/FoamLens/issues/131) owner/device Windows acceptance remain independently open. Follow-up of `v1.8.10` must not conflate green fixture CI with those real-case measurements.
- **Product constraints:** remain generic read-only scientific OpenFOAM analysis. QuickCup C14/B14/B15/B16/C15/C16 can be test fixtures but not production constants/labels; no CFD solver execution in CI. Audit existing scientific modules before implementing extensions. Source-backed measurements, dimensional consistency, physical mesh provenance, experimental coordinates and no implicit falsification.
- Code in branch `feat/field-per-view-regions-dimensions-20261019` is **unmerged experimental work**, not completed/validated. New scope is documentation only on a separate branch/PR; no version bump, no release and no claims of new features being operative in v1.8.10. Future tasks update plan + bitácora with source SHA/CI and Windows Setup + Portable evidence.

## 2026-10-19 — Time Series field discoverability and Variable 0 fix candidate (#146)

- Root cause confirmed: `v14-dual-timeseries.js` hid the entire Time Series focus panel when `timeSeriesOptionsBase()` was empty. That hid its child `fwDataFieldHistories` builder even though actual OpenFOAM 3D fields were present in `fvFieldGroups`.
- Implemented **separate read-only source inventory** from `fwFieldTsReadyCases`, `fvReadyRegions` and `fvFieldGroups`, keeping same-named properties distinct by case and region; preserve vector X/Y/Z/magnitude as relevant. New Time Series hint distinguishes existing measured series counts from available source 3D fields.
- **Zero existing curves now keeps the panel and generation path visible**, and expands the existing Build field histories control when a real 3D field is available. No fabricated time history and no automatic reading of every time-directory on selector entry. Actual `fwBuildFieldTimeSeries` remains the explicit calculated-data path.
- Executable regression `desktop/tests/timeseries-source-catalog.test.cjs` passed with multiple real-identity cases/regions and vector fields; connected to fast and Windows CI. **Candidate only**, version/release not changed. Remaining #146: header-bearing multi-column postProcessing parser correctness, scientific real-case generation verification and user-specific Time Series acceptance.

## Maintenance rule

This file is the durable project bitácora. After any meaningful Git operation—commit, branch change, pull request action, release/prerelease, CI failure or recovery, packaging change, or important prerelease finding—append/update the relevant section here. Do not rely only on chat history.

## 2026-10-18 — Windows installer taskbar-help consent reconciliation (candidate; unreleased)

- Tracked finding: issue #137; master cross-app installer validator requires an explicit **unchecked final-page** `[Run]` action for the bilingual TaskbarPinning guide, not solely an unchecked `[Tasks]` checkbox.
- On development branch `fix/installer-final-page-taskbar-consent-20261018`, remove the extra Tasks-page `taskbarhelp` entry and expose the existing Notepad guide in `[Run]` using `nowait postinstall skipifsilent unchecked`. Preserve the existing optional unchecked desktop shortcut and shipped bilingual guide. Do not invoke unsupported automatic taskbar pinning.
- Update `tools/test_installer_shortcuts.ps1` to require the exact final-page consent flags, reject old task-based wiring, and continue verifying installed shortcuts, guide contents, silent opt-in/opt-out installation and uninstall.
- Local source-pattern assertion: passed for the changed `.iss` script; packaged Windows CI, interactive wizard screenshot and master validator recheck remain **pending** at this entry. No tag, version increment or public release authorized for this candidate.

## 2026-10-18 — Desktop v1.8.9 release candidate (owner explicitly authorized)

- The owner authorized completing the outstanding FoamLens tasks and publishing a release. Candidate PR #143 includes the corrected Inno `[Run]` unchecked taskbar instructions and updated packaging/installer tests; see issue #137.
- Align Windows `AssemblyVersion`, `FileVersion`, `Version`, Inno Setup fallback, frontend/Desktop About fallback and README with `1.8.9`; add matching changelog notes to ensure immutable versioned release artifacts.
- Scope is an installer consent bugfix, not new scientific algorithms or a claim of real owner-case speedup. Issue #117 remains explicitly open for cold/warm 3,008-file measurements; #131 should be reconciled only against verified exact binary acceptance evidence.
- **Validation / release status at candidate creation:** Windows CI and master governance recheck pending. Do not state published Setup/Portable, SHA-256 integrity, or Windows interactive wizard passes until the exact v1.8.9 main run verifies them.

## 2026-10-18 — Desktop v1.8.9 publicly released and checksum verified

- Owner explicitly authorized the release. PR [#143](https://github.com/michels-lab/FoamLens/pull/143) merged with release-triggering main commit `ca3f1e6e804cc33c84ff76a6f27f066a6f985ff5` after exact candidate head `26a60f5c4fa6a83515436759e93b63ba3fc946a3` passed the four candidate workflows.
- Public immutable normal release: https://github.com/michels-lab/FoamLens/releases/tag/v1.8.9, published 2026-10-18 08:38:21 UTC; draft=false, prerelease=false.
- Exact main Windows CI [#39111599721](https://github.com/michels-lab/FoamLens/actions/runs/39111599721) **SUCCESS**: QuickCup/VTK, Windows release build, actual Portable/Setup, real installed launch/uninstall, bilingual Setup/EULA controls, desktop icon/taskbar optional-help contract, packaged scientific runtime smoke and rendered Home/About/Data/Field at two sizes.
- Main scientific fast-import, loaded-case comparison and published release audit workflows also succeeded for the release commit. Main publish job **SUCCESS** through `Verify actual newly published Windows Setup and Portable checksums` after GitHub redownload.
- Published binaries: `FoamLens-Portable-v1.8.9.exe` (73,870,471 bytes), `FoamLens-Setup-v1.8.9.exe` (68,525,781 bytes), with a separate `.sha256` file for each. These are the real published assets, not candidate build artifacts.
- Source compatibility: optional desktop shortcut remains unchecked; taskbar help is a separate, explicitly unchecked final-page choice (`postinstall skipifsilent unchecked`). No unsupported silent taskbar pinning. The initial candidate failed because two historical tests asserted the old Tasks-page behavior and the native shortcut test had a brittle line-matching expression; tests were corrected, then all exact candidate and main checks passed. Release contains no changes to measured OpenFOAM numerical inputs.
- Remaining manual scientific evidence: owner's real 3,008-file cold/warm case benchmark, memory and interactive-plot timing (#117). Owner-specific screenshots and review (#131) remain separate; neither is claimed completed by generic CI.

## 2026-10-18 — Field viewport controls and Ribbon collision repair (PR #144, candidate)

- Owner's v1.8.9 Windows screenshot exposed a real UI discoverability regression: Field's `+ Add 3D View` was inside an intentionally hidden header, B/C/D case+field selectors were buried in the inspector, and the quick Camera/Compare/Cache/physical-time ribbon painted over neighboring controls at compact width.
- **Implemented in PR #144:** visible `+ Add view` on the permanent 3D card header, supporting up to four views of the **same or different already-imported OpenFOAM cases**. Each viewport now has directly accessible independent source-backed case, property, region and component selectors. No duplication or fabrication of field values or geometry.
- Added view-header drag/drop reordering, with keyboard arrow fallback, retaining the existing DOM WebGL renderer/canvas/probe/time metadata; per-view +/- camera zoom, independent by default, with an explicit shared-camera toggle.
- Corrected Field Ribbon intrinsic group sizing and measured wrap rows so the 7 camera presets, playback, cache, Compare and Camera buttons do not overlap. Existing data-only Profiles / Time Series ownership, true-aspect ratio, physical units and scientific OpenFOAM parsers remain unchanged.
- Executable regression `desktop/tests/field-multiview-ux.test.cjs` covers independent/linked camera zoom, binding identity, pane reordering and toolbar constraints; added to Windows full CI and Field fast CI.
- Candidate branch `feat/field-multiview-drag-zoom-20261018`. **No release or version bump** authorized by this screenshot. Exact packaged Windows screenshots, high-DPI viewport interaction and owner real-case review remain pending until verified; issue #117 real 3,008-file measured performance remains open.

## 2026-10-19 — FoamLens Desktop v1.8.10 release authorized; exact version candidate

- Owner explicitly requested finishing the formerly unmerged PR #144 **and actually publishing a new release**. Previous release v1.8.9 did not include the screenshot-driven 3D controls and Ribbon corrections.
- PR #144 base commit `3c01dbe43d8f44055be6c80f0589030cd5016fb7` completed QuickCup/VTK, full Windows Setup/Portable installed-source tests and field playback/camera/native scientific cache CI successfully. Earlier candidate failed the outdated single-row native smoke gate; the corrected exact WebView2 gate rejects real panel overlap/clipping and verifies Add/Import/Property/Zoom controls.
- Release candidate metadata updated coherently to **1.8.10**: .NET `Version`, `AssemblyVersion`, `FileVersion`, Inno fallback `MyAppVersion`, frontend/About fallback, README and changelog. These are the *same* tested UI/physics code paths; no OpenFOAM numerics, geometry units or proprietary dataset changed.
- Required remaining acceptance at candidate creation: the exact version-bumped PR SHA must pass quick Field/camera, QuickCup/VTK and complete Windows installed + portable smoke. Merge squash commit must start with `release:`; only the resulting `main` workflow may publish new v1.8.10 Setup/Portable and validate public SHA-256 redownload.
- Benchmarks on owner's original 3,008-file case (#117) and owner-specific visual review (#131) remain distinct and cannot be claimed as completed by fixture testing.

## 2026-10-19 — Desktop v1.8.10 public release completed, installed and SHA-256 verified

- Owner explicitly required **merging and actually publishing** all screenshot-driven Field fixes. PR [#144](https://github.com/michels-lab/FoamLens/pull/144) was merged by squash as release-triggering `main` commit `768413b1f5ba7c6c77be0ddad98fbd741d210f48`. Prior branch candidate `b35b0a4f726dbcd5035020d2d4d7836f5459a3e4` passed all six matching workflows, including native scientific cache, Data comparison, quick Field playback and full Windows Setup/Portable tests.
- **Release verified live:** https://github.com/michels-lab/FoamLens/releases/tag/v1.8.10 — published 2026-10-19 12:33:26 UTC, draft=false, prerelease=false.
- [Exact published-main build](https://github.com/michels-lab/FoamLens/actions/runs/39251777721): QuickCup/VTK **success**; full Windows build and real installer/portable scientific/visual acceptance **success**; `Publish after automated candidate validation` **success**, including the public Setup/Portable redownload checksum verification step.
- Published assets: `FoamLens-Portable-v1.8.10.exe` (73,876,105 bytes), `FoamLens-Setup-v1.8.10.exe` (68,526,622 bytes), plus independent `.sha256` files for both.
- User-visible fixes: permanent **+ Add view** and **Import case** on the 3D card, independently selectable imported case/region/field/component per A–D view; same-case comparisons; pan/drag reorder viewport headings; per-view +/− zoom with optional linked cameras; Field Ribbon wrapping without Cache/Compare/Camera/physical-time overlap.
- The earlier single-row Ribbon smoke restriction was removed **only** in favor of stronger real WebView2 checks of bounding-box non-overlap, no clipping, visible Add/Import and per-view controls. Physical mesh aspect ratio, scientific sample values and playback clocks remain source-backed.
- Outstanding unrelated owner-specific proof: run a measured cold/warm benchmark on the original 3,008-file case (#117), and verify original desktop screenshots/on-device review (#131). Neither blocks the now-published v1.8.10 and neither is falsely marked done.

## Current repository state

| Item | State |
|---|---|
| Current public release at candidate start | `v1.6.1` — FoamLens v1.6.1, normal release |
| Latest stable v1.6.1 merge head | `45d18c43b845fafb45c9497aaa011d92c64d5b8c` — v1.6.1 PR #19 |
| Validated v1.6.1 main head at candidate start | `4c408b3d5d0b75982a1d98504cabeeb47fd4e048` — Windows CI #922 SUCCESS / Store CI #6 SUCCESS |
| Stable v1.6.1 assets | Portable and Setup `v1.6.1.exe`, each with SHA-256 |
| Real regression fixture | `realmichelduarte/QuickCup-Solidification@foamlens-real-fixture-b13` |
| Latest prerelease | `v1.3.0-rc.1` — legacy prerelease retained for history |

## Important project milestones

- **2026-09-24** — repository history begins with `Initial release: OpenFOAM PostPlotter v20`.
- **2026-09-27** — Windows packaging/release line progressed through v1.0.0, v1.0.1, v1.0.2, v1.1.0, v1.2.0, and a published v1.3.0 release on `main`.
- **2026-09-28** — development continued on `development/v1.3.0-general-discovery` for the broader general OpenFOAM v1.3.0 work, with PR #1 opened as a draft against `main`.
- **2026-09-28** — master-spec audit/regression hardening added physical-time playback cache/prefetch, solver corrector + termination parsing, and stronger Windows visual smoke tests.
- **2026-09-28** — `v1.3.0-rc.1` prerelease was published from the development branch with portable EXE, SHA-256, and installer assets.
- **2026-09-28** — prerelease testing exposed UI defects: hidden sidebar lacked an obvious restore affordance and the Cases popover could be covered by navigation. Commit `3ddc9b6` fixed both; Actions run #189 passed.
- **2026-09-28** — prerelease testing exposed a background-execution defect: scanner yields depended on `requestAnimationFrame`, so scientific work could stall when the WebView stopped producing render frames. The pipeline was changed to a render-independent task scheduler and guarded by regression tests; Windows minimized-window smoke validation passed in run #191.
- **2026-09-28** — prerelease review found Watch Run technically functional but too browser-oriented and too sparse for the desktop product. It was upgraded to a read-only live OpenFOAM run monitor with explicit RUNNING/COMPLETED/FAILED state, physical-time progress, deltaT, Courant, latest residual, coupling/corrector state, execution/clock time, five-second refresh, manual refresh/stop, and a Numerical Performance handoff. Actions run #192 passed.
- **2026-09-28** — Review/Case Auditor identity was hardened after prerelease screenshots showed mixed case selector/health/root state. Commit `fafce7e97fa8d561fe6ba73e8e6b9da8aaf8b600`; Actions run #193 passed.
- **2026-09-28** — native Windows branding was added to the EXE, form/taskbar, installer and shortcuts. Commit `5e1d00de11dce70c34d94959c4bc2c402d058b9b`; Actions run #194 passed.

## Releases

| Published | Tag | Name | Type | Target | Assets |
|---|---|---|---|---|---|
| 2026-09-27 02:44:44 UTC | `v1.0.0` | FoamLens v1.0.0 | Release | `main` | `FoamLens-Portable-v1.0.0.exe`, `FoamLens-Portable-v1.0.0.exe.sha256`, `FoamLens-Setup-v1.0.0.exe` |
| 2026-09-27 03:01:21 UTC | `v1.0.1` | FoamLens v1.0.1 | Release | `main` | `FoamLens-Portable-v1.0.1.exe`, `FoamLens-Portable-v1.0.1.exe.sha256`, `FoamLens-Setup-v1.0.1.exe` |
| 2026-09-27 03:22:51 UTC | `v1.0.2` | FoamLens v1.0.2 | Release | `main` | `FoamLens-Portable-v1.0.2.exe`, `FoamLens-Portable-v1.0.2.exe.sha256`, `FoamLens-Setup-v1.0.2.exe` |
| 2026-09-27 04:04:32 UTC | `v1.1.0` | FoamLens v1.1.0 | Release | `main` | `FoamLens-Portable-v1.1.0.exe`, `FoamLens-Portable-v1.1.0.exe.sha256`, `FoamLens-Setup-v1.1.0.exe` |
| 2026-09-27 22:37:10 UTC | `v1.2.0` | FoamLens v1.2.0 | Release | `main` | `FoamLens-Portable-v1.2.0.exe`, `FoamLens-Portable-v1.2.0.exe.sha256`, `FoamLens-Setup-v1.2.0.exe` |
| 2026-09-27 23:25:42 UTC | `v1.3.0` | FoamLens v1.3.0 | Release | `main` | `FoamLens-Portable-v1.3.0.exe`, `FoamLens-Portable-v1.3.0.exe.sha256`, `FoamLens-Setup-v1.3.0.exe` |
| 2026-09-28 18:18:03 UTC | `v1.3.0-rc.1` | FoamLens Desktop v1.3.0-rc.1 | Pre-release | `development/v1.3.0-general-discovery` | `FoamLens-Portable-v1.3.0-rc.1.exe`, `FoamLens-Portable-v1.3.0-rc.1.exe.sha256`, `FoamLens-Setup-v1.3.0-rc.1.exe` |
| 2026-09-28 20:04:27 UTC | `v1.3.1` | FoamLens v1.3.1 | Release | `main` | `FoamLens-Portable-v1.3.1.exe`, `FoamLens-Portable-v1.3.1.exe.sha256`, `FoamLens-Setup-v1.3.1.exe` |
| 2026-09-29 17:28:32 UTC | `v1.3.2` | FoamLens v1.3.2 | Release | `main` | `FoamLens-Portable-v1.3.2.exe`, `FoamLens-Portable-v1.3.2.exe.sha256`, `FoamLens-Setup-v1.3.2.exe` |
| 2026-09-29 19:59:43 UTC | `v1.4.0` | FoamLens v1.4.0 | Release | `main` | Windows portable, SHA-256 and installer assets |
| 2026-09-30 06:42:45 UTC | `v1.4.1` | FoamLens v1.4.1 | Release | `main` | Windows portable, SHA-256 and installer assets |
| 2026-09-30 09:25:48 UTC | `v1.4.2` | FoamLens v1.4.2 | Release | `main` | `FoamLens-Portable-v1.4.2.exe`, `FoamLens-Portable-v1.4.2.exe.sha256`, `FoamLens-Setup-v1.4.2.exe` |

## Pull requests

| # | Created | State | Draft | Head → Base | Current head SHA | Title |
|---:|---|---|---|---|---|---|
| 1 | 2026-09-28 09:16:04 UTC | merged | no | `development/v1.3.0-general-discovery` → `main` | `d5a94b527ae6` | Release FoamLens Desktop v1.3.1 |
| 2 | 2026-09-29 17:25:23 UTC | merged | no | `release/v1.3.2` → `main` | `f5e6ab835da5` | Release FoamLens Desktop v1.3.2 |

## Complete commit history visible from the development branch

This table records every commit currently reachable from `development/v1.3.0-general-discovery`, oldest first.

| # | Date | SHA | Commit |
|---:|---|---|---|
| 1 | 2026-09-24 21:39:42 UTC | `1c12b7a480b6` | Initial release: OpenFOAM PostPlotter v20 |
| 2 | 2026-09-24 23:20:03 UTC | `849bc8f78d08` | Release OpenFOAM PostPlotter v22 |
| 3 | 2026-09-24 23:20:06 UTC | `a7ddd943ee76` | Document v22 smart case import and case visibility |
| 4 | 2026-09-24 23:20:08 UTC | `372a424803da` | Update changelog for v22 |
| 5 | 2026-09-25 20:50:19 UTC | `d8551a3d0c77` | Release OpenFOAM PostPlotter v29 |
| 6 | 2026-09-25 20:50:23 UTC | `4baca068e69e` | Update README for v29 |
| 7 | 2026-09-25 20:50:26 UTC | `eb1b20d00d27` | Document v23-v29 changes |
| 8 | 2026-09-27 02:08:34 UTC | `d38d69e4bff3` | Add FoamLens Desktop v1 Windows build |
| 9 | 2026-09-27 02:10:14 UTC | `b11ffdfd62af` | Fix Windows path separator in FoamLens Desktop host |
| 10 | 2026-09-27 02:12:58 UTC | `9af4e44fc0db` | Include FoamLens installer in Windows artifact |
| 11 | 2026-09-27 02:34:28 UTC | `87d37175dd3d` | Build and publish FoamLens Windows installer |
| 12 | 2026-09-27 02:35:23 UTC | `f46f58ad363d` | Rename project branding to FoamLens |
| 13 | 2026-09-27 02:35:25 UTC | `ebc960dd49eb` | Document FoamLens Windows installer workflow |
| 14 | 2026-09-27 02:35:52 UTC | `4010114eaadc` | Fix FoamLens Windows build expression escaping |
| 15 | 2026-09-27 02:42:37 UTC | `16bac95fd403` | Publish FoamLens installer to GitHub Releases |
| 16 | 2026-09-27 02:48:09 UTC | `d75261a6fb05` | Rename FoamLens portable Windows build |
| 17 | 2026-09-27 02:48:17 UTC | `8afe751612f2` | Document FoamLens portable build naming |
| 18 | 2026-09-27 02:48:19 UTC | `a39886c220ea` | Document FoamLens portable build naming |
| 19 | 2026-09-27 02:58:00 UTC | `b6e2b348ca4c` | Fix FoamLens Desktop controls and native bridge |
| 20 | 2026-09-27 02:59:39 UTC | `951b86a891cb` | Release FoamLens Desktop v1.0.1 control fix |
| 21 | 2026-09-27 03:21:18 UTC | `0a25bf5daa0b` | Detect raw OpenFOAM solver logs in FoamLens v1.0.2 |
| 22 | 2026-09-27 04:02:55 UTC | `84d8c6debd82` | Synchronize Spatial Profiles by physical time in v1.1.0 |
| 23 | 2026-09-27 22:29:01 UTC | `c84ba3c4cbbd` | Add capability-driven Phase Change and Momentum analysis in v1.2.0 |
| 24 | 2026-09-27 22:30:43 UTC | `cfa8878ae761` | Fix Phase Change Momentum regression test syntax |
| 25 | 2026-09-27 22:32:34 UTC | `d4c485d66af9` | Harden Phase Change Momentum test harness |
| 26 | 2026-09-27 22:35:21 UTC | `bd16cf052713` | Use real multiline OpenFOAM metadata fixture |
| 27 | 2026-09-27 23:24:02 UTC | `3519bab807f6` | Build general OpenFOAM discovery model in v1.3.0 |
| 28 | 2026-09-27 23:32:58 UTC | `07a3de7c0ab3` | Start v1.3.0 general discovery from v1.2.0 baseline |
| 29 | 2026-09-27 23:39:11 UTC | `08fa233d55f8` | Add general temporal alignment and difference core |
| 30 | 2026-09-27 23:39:43 UTC | `42bf382967ae` | Add temporal alignment regression suite |
| 31 | 2026-09-27 23:39:59 UTC | `b5996406231a` | Inject v1.3 temporal analysis into Desktop frontend |
| 32 | 2026-09-27 23:40:08 UTC | `f960cabf2850` | Run v1.3 temporal alignment checks in CI |
| 33 | 2026-09-27 23:42:00 UTC | `9b3fdb0bc950` | Add general numerical performance and run-log analysis |
| 34 | 2026-09-27 23:42:23 UTC | `064ad9b4bdc0` | Add numerical performance regression suite |
| 35 | 2026-09-27 23:42:35 UTC | `94531fba57bd` | Load modular v1.3 Desktop analysis extensions |
| 36 | 2026-09-27 23:42:43 UTC | `643fa3a053c5` | Bundle and test modular v1.3 numerical analysis |
| 37 | 2026-09-27 23:43:33 UTC | `8a197ba8f25f` | Add reproducible temporal comparison exports |
| 38 | 2026-09-27 23:43:40 UTC | `3a4e4a6d745b` | Test reproducible comparison export metadata |
| 39 | 2026-09-27 23:44:08 UTC | `a624b46315be` | Fix adaptive deltaT association with next physical time |
| 40 | 2026-09-27 23:44:30 UTC | `479a4df14b06` | Clarify published v1.2.0 versus v1.3 development |
| 41 | 2026-09-27 23:44:39 UTC | `c69a074c93ba` | Mark Desktop v1.3.0 as development |
| 42 | 2026-09-27 23:46:26 UTC | `03beaaea3999` | Add general derived physical analysis |
| 43 | 2026-09-27 23:46:41 UTC | `f82a33b6b2f3` | Add general physical analysis regression suite |
| 44 | 2026-09-27 23:46:49 UTC | `5c573eb739af` | Run general physical analysis regressions in CI |
| 45 | 2026-09-27 23:48:00 UTC | `fd8ce3d98f93` | Expand general Field Mapping roles |
| 46 | 2026-09-27 23:48:16 UTC | `9126ba838f8b` | Add expanded Field Mapping regression suite |
| 47 | 2026-09-27 23:48:23 UTC | `8d33b2d63ce0` | Run expanded Field Mapping regressions in CI |
| 48 | 2026-09-27 23:49:28 UTC | `cd219a3db2ab` | Add generic vector magnitude derivation |
| 49 | 2026-09-27 23:49:43 UTC | `5a4a542fbc6a` | Add generic vector-field regression suite |
| 50 | 2026-09-27 23:49:49 UTC | `6fcd001e5c3a` | Run generic vector-field regressions in CI |
| 51 | 2026-09-27 23:50:36 UTC | `43388856e809` | Add native progress and cancellation controls |
| 52 | 2026-09-27 23:52:31 UTC | `1a44a89aabb9` | Add cancellable native folder and foamLog operations |
| 53 | 2026-09-27 23:52:44 UTC | `c512d00d72aa` | Add native cancellation and background regressions |
| 54 | 2026-09-27 23:52:54 UTC | `3faf291880cb` | Run native cancellation regressions in CI |
| 55 | 2026-09-27 23:53:34 UTC | `db078a414e19` | Test malformed and missing OpenFOAM data handling |
| 56 | 2026-09-27 23:54:41 UTC | `66bb588ddb0a` | Extend raw solver logs with deltaT and outer-iteration series |
| 57 | 2026-09-27 23:54:49 UTC | `bee07c4556ec` | Test deltaT and coupling extensions to legacy solver logs |
| 58 | 2026-09-27 23:55:19 UTC | `61a3a41eb715` | Hide temporal comparison controls without compatible data |
| 59 | 2026-09-27 23:55:22 UTC | `f2fd803d13ed` | Hide numerical controls without solver-log data |
| 60 | 2026-09-27 23:55:23 UTC | `810c0b3d68f9` | Hide physical analysis controls without temporal data |
| 61 | 2026-09-27 23:55:26 UTC | `f622409e0b05` | Hide vector controls without compatible XYZ fields |
| 62 | 2026-09-27 23:55:34 UTC | `21a06257aabb` | Add capability-driven UI regression |
| 63 | 2026-09-27 23:55:42 UTC | `c939ec90c312` | Run capability-driven UI regression in CI |
| 64 | 2026-09-27 23:56:00 UTC | `9b0b0b437142` | Decouple vector tools from physical-analysis visibility |
| 65 | 2026-09-27 23:56:08 UTC | `e70e888b223f` | Guard independent capability panel visibility |
| 66 | 2026-09-27 23:56:30 UTC | `0cdbe9acbd29` | Fix outer-iteration regression assertion |
| 67 | 2026-09-27 23:56:51 UTC | `41ee1a87ceb2` | Make Native temporal alignment the default view |
| 68 | 2026-09-27 23:56:57 UTC | `8f6c0b6d2016` | Test Native as default temporal alignment |
| 69 | 2026-09-27 23:57:32 UTC | `75570492d5b7` | Validate complete v1.3 extension syntax in CI |
| 70 | 2026-09-28 00:00:36 UTC | `dc682987a12f` | Add quantitative spatial profile comparison |
| 71 | 2026-09-28 00:00:55 UTC | `4ed1fcf6a206` | Add spatial quantitative comparison regressions |
| 72 | 2026-09-28 00:01:04 UTC | `89ab8109d1ba` | Run spatial quantitative regressions in CI |
| 73 | 2026-09-28 00:01:52 UTC | `9a7ce114a9c7` | Propagate physical units and dimensions through derived analysis |
| 74 | 2026-09-28 00:02:06 UTC | `4a4ce76444e4` | Test derived units and dimension safety |
| 75 | 2026-09-28 00:02:19 UTC | `60ce3e36826f` | Correct units for temporal difference curves |
| 76 | 2026-09-28 00:02:27 UTC | `38c6fa35bcea` | Test temporal difference curve units |
| 77 | 2026-09-28 00:04:07 UTC | `f57642c8ef61` | Add physical-time versus timestep-index numerical plots |
| 78 | 2026-09-28 00:04:18 UTC | `c98c81fa09f1` | Test physical-time and timestep-index solver plots |
| 79 | 2026-09-28 00:16:45 UTC | `8a3b75fb0492` | Respect active case and region in temporal analysis |
| 80 | 2026-09-28 00:16:48 UTC | `2146041449a2` | Respect active case and region in physical analysis |
| 81 | 2026-09-28 00:16:50 UTC | `fdcd3092f630` | Respect active case and region in numerical analysis |
| 82 | 2026-09-28 00:16:52 UTC | `7b5979e30acc` | Respect active case and region in vector analysis |
| 83 | 2026-09-28 00:17:30 UTC | `de523fa823fc` | Strengthen multi-region analysis context |
| 84 | 2026-09-28 00:17:47 UTC | `af96715ac35a` | Add multi-region analysis regression suite |
| 85 | 2026-09-28 00:18:00 UTC | `b7d53466dc52` | Run multi-region analysis regressions in CI |
| 86 | 2026-09-28 00:20:03 UTC | `27d18eb0db84` | Scope Field Mapping by case and region |
| 87 | 2026-09-28 00:20:30 UTC | `9efb0d0d2836` | Separate mapping-edit region from analysis region |
| 88 | 2026-09-28 00:20:43 UTC | `274f867c1425` | Test region-scoped Field Mapping |
| 89 | 2026-09-28 00:21:15 UTC | `bcc995f9a328` | Update Field Mapping regression for regional signature |
| 90 | 2026-09-28 00:21:53 UTC | `14bfb1bb6f9e` | Make Field Mapping capabilities region-aware |
| 91 | 2026-09-28 00:22:05 UTC | `1a90e75a6a3d` | Test regional capability and workspace persistence |
| 92 | 2026-09-28 00:27:24 UTC | `3359e7699c39` | Remove case-name family and variant inference |
| 93 | 2026-09-28 00:27:42 UTC | `df03a6487e60` | Add no-case-name-inference regression suite |
| 94 | 2026-09-28 00:29:23 UTC | `37d6534e09ee` | Remove inferred case families and variants from product logic |
| 95 | 2026-09-28 00:29:36 UTC | `395d729e061e` | Remove redundant case-identity override module |
| 96 | 2026-09-28 00:30:38 UTC | `abf1d967e66d` | Test base product against case-name inference |
| 97 | 2026-09-28 00:31:18 UTC | `9e4c33561b21` | Run case-name neutrality regression in CI |
| 98 | 2026-09-28 00:31:52 UTC | `5c311c63e4e9` | Expand real fixed and adaptive OpenFOAM integration coverage |
| 99 | 2026-09-28 00:32:50 UTC | `d9b4d139edcc` | Fix case-name neutrality test syntax |
| 100 | 2026-09-28 00:33:24 UTC | `3c232da2336d` | Guard product code from fixture-specific names |
| 101 | 2026-09-28 00:33:50 UTC | `754e85d3bd86` | Mark v51 workspace and About as development |
| 102 | 2026-09-28 00:34:36 UTC | `91bb2c27be6c` | Add development version consistency regression |
| 103 | 2026-09-28 00:34:49 UTC | `a795ad20ebc6` | Run development version consistency regression |
| 104 | 2026-09-28 00:36:21 UTC | `a85504e4c919` | Expand OpenFOAM dimension and SI unit interpretation |
| 105 | 2026-09-28 00:37:57 UTC | `42678b82be1a` | Translate Data Catalog SI-unit header |
| 106 | 2026-09-28 00:38:15 UTC | `fe13347f91b8` | Add OpenFOAM dimensions and SI-unit regressions |
| 107 | 2026-09-28 00:38:33 UTC | `e0a8d206b813` | Run dimensions and SI-unit regressions in CI |
| 108 | 2026-09-28 00:39:52 UTC | `b83a0f15ef5b` | Catalog FoamLens derived data with provenance |
| 109 | 2026-09-28 00:40:20 UTC | `6abe57e7cbcb` | Add derived Data Catalog provenance regressions |
| 110 | 2026-09-28 00:40:39 UTC | `69b3f44821b6` | Run derived Data Catalog provenance regressions |
| 111 | 2026-09-28 00:41:23 UTC | `71197abc139f` | Fix isolated dimensions test harness |
| 112 | 2026-09-28 00:42:28 UTC | `495c73a66749` | Align UI copy with neutral case identity and derived catalog |
| 113 | 2026-09-28 00:43:37 UTC | `3e3ba84068a3` | Add reproducible selected-series exports |
| 114 | 2026-09-28 00:43:59 UTC | `1f7fd50357fe` | Add reproducible series export regressions |
| 115 | 2026-09-28 00:44:15 UTC | `b607013ce14c` | Run reproducible export regressions in CI |
| 116 | 2026-09-28 00:45:03 UTC | `fe953b7d5aa2` | Update dimensions regression for explicit derived units |
| 117 | 2026-09-28 00:46:25 UTC | `0ce8ff883134` | Add explicit descriptive case tags |
| 118 | 2026-09-28 00:46:46 UTC | `0d6d01f31e05` | Include descriptive case tags in reproducible exports |
| 119 | 2026-09-28 00:47:07 UTC | `b94535415daf` | Add descriptive case-tag regression suite |
| 120 | 2026-09-28 00:47:33 UTC | `0a61dad28e98` | Make case-tag neutrality regression behavior-based |
| 121 | 2026-09-28 00:48:13 UTC | `3ed1a10fef68` | Run descriptive case-tag regressions in CI |
| 122 | 2026-09-28 00:48:20 UTC | `e6ee52662e3b` | Test case tags in reproducible exports |
| 123 | 2026-09-28 00:50:10 UTC | `9a8522274c3d` | Add physical-coordinate spatial gradient analysis |
| 124 | 2026-09-28 00:50:49 UTC | `007ac1cfa3f2` | Test nonuniform physical-coordinate gradients |
| 125 | 2026-09-28 00:51:06 UTC | `e7255c623da3` | Allow Physical Analysis from spatial-profile capability |
| 126 | 2026-09-28 00:52:43 UTC | `f478bb171755` | Add general flow-signal analysis |
| 127 | 2026-09-28 00:53:14 UTC | `10c203cbbd03` | Add provenance to flow analysis summaries |
| 128 | 2026-09-28 05:27:57 UTC | `fd6f4b7e5849` | Add general flow-analysis regression suite |
| 129 | 2026-09-28 05:28:14 UTC | `29cb19e94c28` | Run general Flow Analysis regressions in CI |
| 130 | 2026-09-28 05:29:47 UTC | `1a7387c1a170` | Add explicit solidification and remelting analysis |
| 131 | 2026-09-28 05:30:13 UTC | `cdbab12e175f` | Add solidification/remelting regression suite |
| 132 | 2026-09-28 05:30:31 UTC | `d9e141405f21` | Run solidification/remelting regressions in CI |
| 133 | 2026-09-28 05:31:53 UTC | `529194d91e71` | Add explicit general Thermal Analysis |
| 134 | 2026-09-28 05:32:18 UTC | `365ea581ad73` | Add general Thermal Analysis regressions |
| 135 | 2026-09-28 05:32:51 UTC | `2bada2b2b6d0` | Gate new physical modules by available data |
| 136 | 2026-09-28 05:33:06 UTC | `315918698867` | Run Thermal Analysis regressions in CI |
| 137 | 2026-09-28 05:35:02 UTC | `d0720b9a2787` | Separate General Analysis from Difference UI |
| 138 | 2026-09-28 05:36:07 UTC | `c7fbed778aa2` | Place v13-temporal-alignment in General Analysis |
| 139 | 2026-09-28 05:36:21 UTC | `5e6e4398b2fb` | Place v13-numerical-performance in General Analysis |
| 140 | 2026-09-28 05:36:34 UTC | `14e9c74e8911` | Place v13-physical-analysis in General Analysis |
| 141 | 2026-09-28 05:36:43 UTC | `2a2e3befb6dc` | Place v13-vector-fields in General Analysis |
| 142 | 2026-09-28 05:36:56 UTC | `2d3684638614` | Place v13-flow-analysis in General Analysis |
| 143 | 2026-09-28 05:37:09 UTC | `b0bd873b2d4c` | Place v13-solidification-analysis in General Analysis |
| 144 | 2026-09-28 05:37:18 UTC | `469f69f2fbd3` | Place v13-thermal-analysis in General Analysis |
| 145 | 2026-09-28 05:37:50 UTC | `52364cab270d` | Add General Analysis UI organization regression |
| 146 | 2026-09-28 05:38:11 UTC | `badef2e31ba4` | Run Analysis UI organization regression in CI |
| 147 | 2026-09-28 05:38:51 UTC | `2181b60d4691` | Use unequivocal heating interval in Thermal regression |
| 148 | 2026-09-28 05:40:21 UTC | `42857ae1346d` | Preserve postProcessing provenance on temporal series |
| 149 | 2026-09-28 05:40:54 UTC | `e10f3385862d` | Preserve volume and surface provenance in Energy Balance |
| 150 | 2026-09-28 05:41:31 UTC | `767a44e1539c` | Export postProcessing provenance with selected series |
| 151 | 2026-09-28 05:41:49 UTC | `743ea3e1f244` | Show Energy Balance source types in Data Catalog provenance |
| 152 | 2026-09-28 05:43:31 UTC | `ecb1f9a2dcc4` | Test volume and surface Energy Balance provenance |
| 153 | 2026-09-28 05:43:41 UTC | `7f858c785698` | Test postProcessing provenance in reproducible exports |
| 154 | 2026-09-28 05:43:54 UTC | `747bf1169b6b` | Test Energy Balance source types in Data Catalog |
| 155 | 2026-09-28 05:47:26 UTC | `5e87f6f71e8d` | Complete general Flow Analysis regressions |
| 156 | 2026-09-28 05:47:44 UTC | `7749a69b2f0e` | Run general Flow Analysis regressions in CI |
| 157 | 2026-09-28 05:47:53 UTC | `ff594d2f32d9` | Parse large Desktop temporal files incrementally |
| 158 | 2026-09-28 05:48:32 UTC | `25c1721c362f` | Add incremental temporal parser regressions |
| 159 | 2026-09-28 05:49:19 UTC | `e8ddf7f9fc63` | Run incremental temporal parser regressions in CI |
| 160 | 2026-09-28 05:51:36 UTC | `946d0292b0db` | Add cancellable native temporal-file parser |
| 161 | 2026-09-28 05:51:41 UTC | `beae43e5b5c0` | Parse large Desktop OpenFOAM fields incrementally |
| 162 | 2026-09-28 05:52:18 UTC | `fcdbefb1643c` | Add incremental OpenFOAM field parser regressions |
| 163 | 2026-09-28 05:52:26 UTC | `008f4da8569a` | Use cancellable native streaming for large temporal files |
| 164 | 2026-09-28 05:52:41 UTC | `ee28a78e9189` | Run incremental field parser regressions in CI |
| 165 | 2026-09-28 05:53:07 UTC | `8e90d29e49df` | Keep concurrent temporal operations isolated |
| 166 | 2026-09-28 05:53:31 UTC | `dff78dbef8eb` | Test native temporal streaming progress and cancellation |
| 167 | 2026-09-28 05:54:13 UTC | `2e8e77d8fc51` | Test native streaming temporal parser |
| 168 | 2026-09-28 05:55:34 UTC | `697ec0d10b1f` | Add cancellable native OpenFOAM field streaming parser |
| 169 | 2026-09-28 05:56:17 UTC | `79f4fe5e92b8` | Expand neutral general case comparison table |
| 170 | 2026-09-28 05:56:42 UTC | `9f44cb5308d5` | Add neutral general case-comparison regressions |
| 171 | 2026-09-28 05:57:06 UTC | `df49a99bc0a4` | Run neutral general case-comparison regressions in CI |
| 172 | 2026-09-28 05:57:14 UTC | `af327050d3c1` | Use cancellable native streaming for large OpenFOAM fields |
| 173 | 2026-09-28 05:57:46 UTC | `335b9e656427` | Add native OpenFOAM field streaming regressions |
| 174 | 2026-09-28 05:58:12 UTC | `a5804a833716` | Run native field streaming regressions in CI |
| 175 | 2026-09-28 05:58:28 UTC | `52e5dca514cd` | Fix native temporal metadata regression assertion |
| 176 | 2026-09-28 05:59:57 UTC | `a97b15bf144d` | Update Phase Momentum regression for streaming field parser |
| 177 | 2026-09-28 06:02:09 UTC | `04c6274b92d3` | Update temporal cancellation regression for unified data reads |
| 178 | 2026-09-28 06:04:36 UTC | `3c6dcc86f794` | Fix OpenFOAM field parser factory naming collision |
| 179 | 2026-09-28 06:05:02 UTC | `6cf21a77fc5d` | Update native field streaming factory regressions |
| 180 | 2026-09-28 06:26:55 UTC | `4669d0cb2dc7` | Support ASCII tensor field payloads |
| 181 | 2026-09-28 06:28:28 UTC | `1538beafa6fb` | Keep field parser core self-contained |
| 182 | 2026-09-28 06:30:35 UTC | `de560a8747ea` | Cover tensor fields in incremental parser |
| 183 | 2026-09-28 06:34:56 UTC | `0aac3e63e835` | Stress-test large incremental datasets |
| 184 | 2026-09-28 08:01:01 UTC | `26a2f0fc2be6` | Harden bilingual UI and Review presentation |
| 185 | 2026-09-28 08:08:19 UTC | `3cca331710f8` | Update regressions for bilingual UI markup |
| 186 | 2026-09-28 08:12:59 UTC | `a500ba7ab5ef` | Update case-tag regression for corrected Spanish copy |
| 187 | 2026-09-28 08:36:03 UTC | `31220b7e2be2` | Run QuickCup regression on Linux |
| 188 | 2026-09-28 08:59:28 UTC | `11501db3225a` | Complete bilingual UI audit and overflow hardening |
| 189 | 2026-09-28 09:10:39 UTC | `78501c8b4838` | Add Windows executable startup smoke test |
| 190 | 2026-09-28 09:10:58 UTC | `18e447632526` | Run packaged EXE smoke test in Windows CI |
| 191 | 2026-09-28 09:13:47 UTC | `bea07b55cf02` | Smoke-test installed Windows build |
| 192 | 2026-09-28 09:17:08 UTC | `80af3128c2c3` | Reconcile main history into v1.3.0 development |
| 193 | 2026-09-28 09:46:38 UTC | `94a59ed87a04` | Expand real OpenFOAM master-spec regression coverage |
| 194 | 2026-09-28 09:47:00 UTC | `851332602ce3` | Cover playback performance and write-interval regressions |
| 195 | 2026-09-28 09:48:04 UTC | `fada2ce22ca1` | Add runtime visual smoke validation |
| 196 | 2026-09-28 09:48:19 UTC | `562336e18ba3` | Capture runtime visual smoke artifacts |
| 197 | 2026-09-28 09:50:31 UTC | `fe2c93af63d3` | Cover complete temporal difference metrics |
| 198 | 2026-09-28 09:54:23 UTC | `ab75602eaaaf` | Document v1.3.0 master-spec regression audit |
| 199 | 2026-09-28 18:03:16 UTC | `892875618214` | Cache and prefetch Spatial Profile playback frames |
| 200 | 2026-09-28 18:04:31 UTC | `88e788746490` | Track solver correctors and run termination |
| 201 | 2026-09-28 18:05:28 UTC | `eeb2d744b346` | Test solver correctors and termination status |
| 202 | 2026-09-28 18:06:02 UTC | `900035267071` | Harden runtime visual smoke checks |
| 203 | 2026-09-28 18:08:16 UTC | `94e5629b642b` | Refine visual smoke clipping check |
| 204 | 2026-09-28 18:10:27 UTC | `f053e2727c36` | Update v1.3.0 audit after final regression hardening |
| 205 | 2026-09-28 18:40:01 UTC | `3ddc9b6795b7` | Fix sidebar restore handle and Cases panel stacking |

## GitHub Actions history

Every workflow run currently returned by the repository Actions history, oldest first.

| Run | Date | Event | Ref | SHA | Result |
|---:|---|---|---|---|---|
| #1 | 2026-09-27 02:08:48 UTC | push | `main` | `d38d69e4bff3` | failure |
| #2 | 2026-09-27 02:10:16 UTC | push | `main` | `b11ffdfd62af` | success |
| #3 | 2026-09-27 02:13:00 UTC | push | `main` | `9af4e44fc0db` | success |
| #4 | 2026-09-27 02:34:30 UTC | push | `main` | `87d37175dd3d` | failure |
| #5 | 2026-09-27 02:35:27 UTC | push | `main` | `ebc960dd49eb` | failure |
| #6 | 2026-09-27 02:35:54 UTC | push | `main` | `4010114eaadc` | success |
| #7 | 2026-09-27 02:42:39 UTC | push | `main` | `16bac95fd403` | success |
| #8 | 2026-09-27 02:48:11 UTC | push | `main` | `d75261a6fb05` | success |
| #9 | 2026-09-27 02:48:21 UTC | push | `main` | `a39886c220ea` | success |
| #10 | 2026-09-27 02:58:02 UTC | push | `main` | `b6e2b348ca4c` | success |
| #11 | 2026-09-27 02:59:43 UTC | push | `main` | `951b86a891cb` | success |
| #12 | 2026-09-27 03:21:23 UTC | push | `main` | `0a25bf5daa0b` | success |
| #13 | 2026-09-27 04:03:01 UTC | push | `main` | `84d8c6debd82` | success |
| #14 | 2026-09-27 22:29:08 UTC | push | `main` | `c84ba3c4cbbd` | failure |
| #15 | 2026-09-27 22:30:50 UTC | push | `main` | `cfa8878ae761` | failure |
| #16 | 2026-09-27 22:32:42 UTC | push | `main` | `d4c485d66af9` | failure |
| #17 | 2026-09-27 22:35:30 UTC | push | `main` | `bd16cf052713` | success |
| #18 | 2026-09-27 23:24:09 UTC | push | `main` | `3519bab807f6` | success |
| #19 | 2026-09-27 23:40:10 UTC | push | `development/v1.3.0-general-discovery` | `f960cabf2850` | success |
| #20 | 2026-09-27 23:42:02 UTC | push | `development/v1.3.0-general-discovery` | `9b3fdb0bc950` | success |
| #21 | 2026-09-27 23:42:25 UTC | push | `development/v1.3.0-general-discovery` | `064ad9b4bdc0` | success |
| #22 | 2026-09-27 23:42:37 UTC | push | `development/v1.3.0-general-discovery` | `94531fba57bd` | success |
| #23 | 2026-09-27 23:42:45 UTC | push | `development/v1.3.0-general-discovery` | `643fa3a053c5` | failure |
| #24 | 2026-09-27 23:43:35 UTC | push | `development/v1.3.0-general-discovery` | `8a197ba8f25f` | failure |
| #25 | 2026-09-27 23:43:42 UTC | push | `development/v1.3.0-general-discovery` | `3a4e4a6d745b` | failure |
| #26 | 2026-09-27 23:44:11 UTC | push | `development/v1.3.0-general-discovery` | `a624b46315be` | success |
| #27 | 2026-09-27 23:44:45 UTC | push | `development/v1.3.0-general-discovery` | `c69a074c93ba` | success |
| #28 | 2026-09-27 23:46:28 UTC | push | `development/v1.3.0-general-discovery` | `03beaaea3999` | success |
| #29 | 2026-09-27 23:46:43 UTC | push | `development/v1.3.0-general-discovery` | `f82a33b6b2f3` | success |
| #30 | 2026-09-27 23:46:51 UTC | push | `development/v1.3.0-general-discovery` | `5c573eb739af` | success |
| #31 | 2026-09-27 23:48:02 UTC | push | `development/v1.3.0-general-discovery` | `fd8ce3d98f93` | success |
| #32 | 2026-09-27 23:48:18 UTC | push | `development/v1.3.0-general-discovery` | `9126ba838f8b` | success |
| #33 | 2026-09-27 23:48:24 UTC | push | `development/v1.3.0-general-discovery` | `8d33b2d63ce0` | success |
| #34 | 2026-09-27 23:49:31 UTC | push | `development/v1.3.0-general-discovery` | `cd219a3db2ab` | success |
| #35 | 2026-09-27 23:49:45 UTC | push | `development/v1.3.0-general-discovery` | `5a4a542fbc6a` | success |
| #36 | 2026-09-27 23:49:51 UTC | push | `development/v1.3.0-general-discovery` | `6fcd001e5c3a` | success |
| #37 | 2026-09-27 23:50:39 UTC | push | `development/v1.3.0-general-discovery` | `43388856e809` | success |
| #38 | 2026-09-27 23:52:33 UTC | push | `development/v1.3.0-general-discovery` | `1a44a89aabb9` | success |
| #39 | 2026-09-27 23:52:46 UTC | push | `development/v1.3.0-general-discovery` | `c512d00d72aa` | success |
| #40 | 2026-09-27 23:52:56 UTC | push | `development/v1.3.0-general-discovery` | `3faf291880cb` | success |
| #41 | 2026-09-27 23:53:36 UTC | push | `development/v1.3.0-general-discovery` | `db078a414e19` | success |
| #42 | 2026-09-27 23:54:43 UTC | push | `development/v1.3.0-general-discovery` | `66bb588ddb0a` | success |
| #43 | 2026-09-27 23:54:51 UTC | push | `development/v1.3.0-general-discovery` | `bee07c4556ec` | failure |
| #44 | 2026-09-27 23:55:21 UTC | push | `development/v1.3.0-general-discovery` | `61a3a41eb715` | failure |
| #45 | 2026-09-27 23:55:23 UTC | push | `development/v1.3.0-general-discovery` | `f2fd803d13ed` | failure |
| #46 | 2026-09-27 23:55:26 UTC | push | `development/v1.3.0-general-discovery` | `810c0b3d68f9` | failure |
| #47 | 2026-09-27 23:55:28 UTC | push | `development/v1.3.0-general-discovery` | `f622409e0b05` | failure |
| #48 | 2026-09-27 23:55:37 UTC | push | `development/v1.3.0-general-discovery` | `21a06257aabb` | failure |
| #49 | 2026-09-27 23:55:44 UTC | push | `development/v1.3.0-general-discovery` | `c939ec90c312` | failure |
| #50 | 2026-09-27 23:56:02 UTC | push | `development/v1.3.0-general-discovery` | `9b0b0b437142` | failure |
| #51 | 2026-09-27 23:56:10 UTC | push | `development/v1.3.0-general-discovery` | `e70e888b223f` | failure |
| #52 | 2026-09-27 23:56:32 UTC | push | `development/v1.3.0-general-discovery` | `0cdbe9acbd29` | success |
| #53 | 2026-09-27 23:56:53 UTC | push | `development/v1.3.0-general-discovery` | `41ee1a87ceb2` | success |
| #54 | 2026-09-27 23:56:59 UTC | push | `development/v1.3.0-general-discovery` | `8f6c0b6d2016` | success |
| #55 | 2026-09-27 23:57:34 UTC | push | `development/v1.3.0-general-discovery` | `75570492d5b7` | success |
| #56 | 2026-09-28 00:00:38 UTC | push | `development/v1.3.0-general-discovery` | `dc682987a12f` | success |
| #57 | 2026-09-28 00:00:57 UTC | push | `development/v1.3.0-general-discovery` | `4ed1fcf6a206` | success |
| #58 | 2026-09-28 00:01:06 UTC | push | `development/v1.3.0-general-discovery` | `89ab8109d1ba` | success |
| #59 | 2026-09-28 00:01:55 UTC | push | `development/v1.3.0-general-discovery` | `9a7ce114a9c7` | success |
| #60 | 2026-09-28 00:02:08 UTC | push | `development/v1.3.0-general-discovery` | `4a4ce76444e4` | success |
| #61 | 2026-09-28 00:02:21 UTC | push | `development/v1.3.0-general-discovery` | `60ce3e36826f` | success |
| #62 | 2026-09-28 00:02:29 UTC | push | `development/v1.3.0-general-discovery` | `38c6fa35bcea` | success |
| #63 | 2026-09-28 00:04:09 UTC | push | `development/v1.3.0-general-discovery` | `f57642c8ef61` | success |
| #64 | 2026-09-28 00:04:20 UTC | push | `development/v1.3.0-general-discovery` | `c98c81fa09f1` | success |
| #65 | 2026-09-28 00:16:47 UTC | push | `development/v1.3.0-general-discovery` | `8a3b75fb0492` | success |
| #66 | 2026-09-28 00:16:50 UTC | push | `development/v1.3.0-general-discovery` | `2146041449a2` | success |
| #67 | 2026-09-28 00:16:52 UTC | push | `development/v1.3.0-general-discovery` | `fdcd3092f630` | success |
| #68 | 2026-09-28 00:16:54 UTC | push | `development/v1.3.0-general-discovery` | `7b5979e30acc` | success |
| #69 | 2026-09-28 00:17:32 UTC | push | `development/v1.3.0-general-discovery` | `de523fa823fc` | success |
| #70 | 2026-09-28 00:17:49 UTC | push | `development/v1.3.0-general-discovery` | `af96715ac35a` | success |
| #71 | 2026-09-28 00:18:01 UTC | push | `development/v1.3.0-general-discovery` | `b7d53466dc52` | success |
| #72 | 2026-09-28 00:20:05 UTC | push | `development/v1.3.0-general-discovery` | `27d18eb0db84` | failure |
| #73 | 2026-09-28 00:20:33 UTC | push | `development/v1.3.0-general-discovery` | `9efb0d0d2836` | failure |
| #74 | 2026-09-28 00:20:45 UTC | push | `development/v1.3.0-general-discovery` | `274f867c1425` | failure |
| #75 | 2026-09-28 00:21:17 UTC | push | `development/v1.3.0-general-discovery` | `bcc995f9a328` | success |
| #76 | 2026-09-28 00:21:55 UTC | push | `development/v1.3.0-general-discovery` | `14bfb1bb6f9e` | success |
| #77 | 2026-09-28 00:22:07 UTC | push | `development/v1.3.0-general-discovery` | `1a90e75a6a3d` | success |
| #78 | 2026-09-28 00:27:26 UTC | push | `development/v1.3.0-general-discovery` | `3359e7699c39` | success |
| #79 | 2026-09-28 00:27:45 UTC | push | `development/v1.3.0-general-discovery` | `df03a6487e60` | success |
| #80 | 2026-09-28 00:29:26 UTC | push | `development/v1.3.0-general-discovery` | `37d6534e09ee` | success |
| #81 | 2026-09-28 00:29:38 UTC | push | `development/v1.3.0-general-discovery` | `395d729e061e` | success |
| #82 | 2026-09-28 00:30:40 UTC | push | `development/v1.3.0-general-discovery` | `abf1d967e66d` | success |
| #83 | 2026-09-28 00:31:21 UTC | push | `development/v1.3.0-general-discovery` | `9e4c33561b21` | failure |
| #84 | 2026-09-28 00:31:54 UTC | push | `development/v1.3.0-general-discovery` | `5c311c63e4e9` | failure |
| #85 | 2026-09-28 00:32:52 UTC | push | `development/v1.3.0-general-discovery` | `d9b4d139edcc` | success |
| #86 | 2026-09-28 00:33:25 UTC | push | `development/v1.3.0-general-discovery` | `3c232da2336d` | success |
| #87 | 2026-09-28 00:33:53 UTC | push | `development/v1.3.0-general-discovery` | `754e85d3bd86` | success |
| #88 | 2026-09-28 00:34:38 UTC | push | `development/v1.3.0-general-discovery` | `91bb2c27be6c` | success |
| #89 | 2026-09-28 00:34:51 UTC | push | `development/v1.3.0-general-discovery` | `a795ad20ebc6` | success |
| #90 | 2026-09-28 00:36:24 UTC | push | `development/v1.3.0-general-discovery` | `a85504e4c919` | success |
| #91 | 2026-09-28 00:37:59 UTC | push | `development/v1.3.0-general-discovery` | `42678b82be1a` | success |
| #92 | 2026-09-28 00:38:17 UTC | push | `development/v1.3.0-general-discovery` | `fe13347f91b8` | success |
| #93 | 2026-09-28 00:38:35 UTC | push | `development/v1.3.0-general-discovery` | `e0a8d206b813` | failure |
| #94 | 2026-09-28 00:39:54 UTC | push | `development/v1.3.0-general-discovery` | `b83a0f15ef5b` | failure |
| #95 | 2026-09-28 00:40:23 UTC | push | `development/v1.3.0-general-discovery` | `6abe57e7cbcb` | failure |
| #96 | 2026-09-28 00:40:42 UTC | push | `development/v1.3.0-general-discovery` | `69b3f44821b6` | failure |
| #97 | 2026-09-28 00:41:25 UTC | push | `development/v1.3.0-general-discovery` | `71197abc139f` | failure |
| #98 | 2026-09-28 00:42:31 UTC | push | `development/v1.3.0-general-discovery` | `495c73a66749` | failure |
| #99 | 2026-09-28 00:43:40 UTC | push | `development/v1.3.0-general-discovery` | `3e3ba84068a3` | failure |
| #100 | 2026-09-28 00:44:01 UTC | push | `development/v1.3.0-general-discovery` | `1f7fd50357fe` | failure |
| #101 | 2026-09-28 00:44:17 UTC | push | `development/v1.3.0-general-discovery` | `b607013ce14c` | failure |
| #102 | 2026-09-28 00:45:05 UTC | push | `development/v1.3.0-general-discovery` | `fe953b7d5aa2` | success |
| #103 | 2026-09-28 00:46:27 UTC | push | `development/v1.3.0-general-discovery` | `0ce8ff883134` | success |
| #104 | 2026-09-28 00:46:47 UTC | push | `development/v1.3.0-general-discovery` | `0d6d01f31e05` | success |
| #105 | 2026-09-28 00:47:09 UTC | push | `development/v1.3.0-general-discovery` | `b94535415daf` | success |
| #106 | 2026-09-28 00:47:35 UTC | push | `development/v1.3.0-general-discovery` | `0a61dad28e98` | success |
| #107 | 2026-09-28 00:48:15 UTC | push | `development/v1.3.0-general-discovery` | `3ed1a10fef68` | success |
| #108 | 2026-09-28 00:48:22 UTC | push | `development/v1.3.0-general-discovery` | `e6ee52662e3b` | success |
| #109 | 2026-09-28 00:50:13 UTC | push | `development/v1.3.0-general-discovery` | `9a8522274c3d` | failure |
| #110 | 2026-09-28 00:50:51 UTC | push | `development/v1.3.0-general-discovery` | `007ac1cfa3f2` | failure |
| #111 | 2026-09-28 00:51:08 UTC | push | `development/v1.3.0-general-discovery` | `e7255c623da3` | success |
| #112 | 2026-09-28 00:52:45 UTC | push | `development/v1.3.0-general-discovery` | `f478bb171755` | success |
| #113 | 2026-09-28 00:53:16 UTC | push | `development/v1.3.0-general-discovery` | `10c203cbbd03` | success |
| #114 | 2026-09-28 05:27:59 UTC | push | `development/v1.3.0-general-discovery` | `fd6f4b7e5849` | success |
| #115 | 2026-09-28 05:28:16 UTC | push | `development/v1.3.0-general-discovery` | `29cb19e94c28` | success |
| #116 | 2026-09-28 05:29:49 UTC | push | `development/v1.3.0-general-discovery` | `1a7387c1a170` | success |
| #117 | 2026-09-28 05:30:15 UTC | push | `development/v1.3.0-general-discovery` | `cdbab12e175f` | success |
| #118 | 2026-09-28 05:30:33 UTC | push | `development/v1.3.0-general-discovery` | `d9e141405f21` | success |
| #119 | 2026-09-28 05:31:55 UTC | push | `development/v1.3.0-general-discovery` | `529194d91e71` | success |
| #120 | 2026-09-28 05:32:20 UTC | push | `development/v1.3.0-general-discovery` | `365ea581ad73` | success |
| #121 | 2026-09-28 05:32:53 UTC | push | `development/v1.3.0-general-discovery` | `2bada2b2b6d0` | success |
| #122 | 2026-09-28 05:33:07 UTC | push | `development/v1.3.0-general-discovery` | `315918698867` | failure |
| #123 | 2026-09-28 05:35:04 UTC | push | `development/v1.3.0-general-discovery` | `d0720b9a2787` | failure |
| #124 | 2026-09-28 05:36:09 UTC | push | `development/v1.3.0-general-discovery` | `c7fbed778aa2` | failure |
| #125 | 2026-09-28 05:36:23 UTC | push | `development/v1.3.0-general-discovery` | `5e6e4398b2fb` | failure |
| #126 | 2026-09-28 05:36:36 UTC | push | `development/v1.3.0-general-discovery` | `14e9c74e8911` | failure |
| #127 | 2026-09-28 05:36:45 UTC | push | `development/v1.3.0-general-discovery` | `2a2e3befb6dc` | failure |
| #128 | 2026-09-28 05:36:57 UTC | push | `development/v1.3.0-general-discovery` | `2d3684638614` | failure |
| #129 | 2026-09-28 05:37:12 UTC | push | `development/v1.3.0-general-discovery` | `b0bd873b2d4c` | failure |
| #130 | 2026-09-28 05:37:21 UTC | push | `development/v1.3.0-general-discovery` | `469f69f2fbd3` | failure |
| #131 | 2026-09-28 05:37:52 UTC | push | `development/v1.3.0-general-discovery` | `52364cab270d` | failure |
| #132 | 2026-09-28 05:38:13 UTC | push | `development/v1.3.0-general-discovery` | `badef2e31ba4` | failure |
| #133 | 2026-09-28 05:38:54 UTC | push | `development/v1.3.0-general-discovery` | `2181b60d4691` | success |
| #134 | 2026-09-28 05:40:23 UTC | push | `development/v1.3.0-general-discovery` | `42857ae1346d` | success |
| #135 | 2026-09-28 05:40:56 UTC | push | `development/v1.3.0-general-discovery` | `e10f3385862d` | success |
| #136 | 2026-09-28 05:41:35 UTC | push | `development/v1.3.0-general-discovery` | `767a44e1539c` | success |
| #137 | 2026-09-28 05:41:51 UTC | push | `development/v1.3.0-general-discovery` | `743ea3e1f244` | success |
| #138 | 2026-09-28 05:43:33 UTC | push | `development/v1.3.0-general-discovery` | `ecb1f9a2dcc4` | success |
| #139 | 2026-09-28 05:43:43 UTC | push | `development/v1.3.0-general-discovery` | `7f858c785698` | success |
| #140 | 2026-09-28 05:43:56 UTC | push | `development/v1.3.0-general-discovery` | `747bf1169b6b` | success |
| #141 | 2026-09-28 05:47:28 UTC | push | `development/v1.3.0-general-discovery` | `5e87f6f71e8d` | success |
| #142 | 2026-09-28 05:47:47 UTC | push | `development/v1.3.0-general-discovery` | `7749a69b2f0e` | success |
| #143 | 2026-09-28 05:47:56 UTC | push | `development/v1.3.0-general-discovery` | `ff594d2f32d9` | success |
| #144 | 2026-09-28 05:48:34 UTC | push | `development/v1.3.0-general-discovery` | `25c1721c362f` | success |
| #145 | 2026-09-28 05:49:21 UTC | push | `development/v1.3.0-general-discovery` | `e8ddf7f9fc63` | success |
| #146 | 2026-09-28 05:51:38 UTC | push | `development/v1.3.0-general-discovery` | `946d0292b0db` | success |
| #147 | 2026-09-28 05:51:43 UTC | push | `development/v1.3.0-general-discovery` | `beae43e5b5c0` | success |
| #148 | 2026-09-28 05:52:20 UTC | push | `development/v1.3.0-general-discovery` | `fcdbefb1643c` | success |
| #149 | 2026-09-28 05:52:29 UTC | push | `development/v1.3.0-general-discovery` | `008f4da8569a` | success |
| #150 | 2026-09-28 05:52:43 UTC | push | `development/v1.3.0-general-discovery` | `ee28a78e9189` | success |
| #151 | 2026-09-28 05:53:09 UTC | push | `development/v1.3.0-general-discovery` | `8e90d29e49df` | success |
| #152 | 2026-09-28 05:53:33 UTC | push | `development/v1.3.0-general-discovery` | `dff78dbef8eb` | success |
| #153 | 2026-09-28 05:54:15 UTC | push | `development/v1.3.0-general-discovery` | `2e8e77d8fc51` | failure |
| #154 | 2026-09-28 05:55:36 UTC | push | `development/v1.3.0-general-discovery` | `697ec0d10b1f` | failure |
| #155 | 2026-09-28 05:56:19 UTC | push | `development/v1.3.0-general-discovery` | `79f4fe5e92b8` | failure |
| #156 | 2026-09-28 05:56:44 UTC | push | `development/v1.3.0-general-discovery` | `9f44cb5308d5` | failure |
| #157 | 2026-09-28 05:57:08 UTC | push | `development/v1.3.0-general-discovery` | `df49a99bc0a4` | failure |
| #158 | 2026-09-28 05:57:16 UTC | push | `development/v1.3.0-general-discovery` | `af327050d3c1` | failure |
| #159 | 2026-09-28 05:57:48 UTC | push | `development/v1.3.0-general-discovery` | `335b9e656427` | failure |
| #160 | 2026-09-28 05:58:14 UTC | push | `development/v1.3.0-general-discovery` | `a5804a833716` | failure |
| #161 | 2026-09-28 05:58:30 UTC | push | `development/v1.3.0-general-discovery` | `52e5dca514cd` | failure |
| #162 | 2026-09-28 05:59:59 UTC | push | `development/v1.3.0-general-discovery` | `a97b15bf144d` | failure |
| #163 | 2026-09-28 06:02:12 UTC | push | `development/v1.3.0-general-discovery` | `04c6274b92d3` | failure |
| #164 | 2026-09-28 06:04:38 UTC | push | `development/v1.3.0-general-discovery` | `3c6dcc86f794` | failure |
| #165 | 2026-09-28 06:05:04 UTC | push | `development/v1.3.0-general-discovery` | `6cf21a77fc5d` | success |
| #166 | 2026-09-28 06:26:58 UTC | push | `development/v1.3.0-general-discovery` | `4669d0cb2dc7` | failure |
| #167 | 2026-09-28 06:28:32 UTC | push | `development/v1.3.0-general-discovery` | `1538beafa6fb` | failure |
| #168 | 2026-09-28 06:30:39 UTC | push | `development/v1.3.0-general-discovery` | `de560a8747ea` | success |
| #169 | 2026-09-28 06:35:00 UTC | push | `development/v1.3.0-general-discovery` | `0aac3e63e835` | success |
| #170 | 2026-09-28 08:01:17 UTC | push | `development/v1.3.0-general-discovery` | `26a2f0fc2be6` | failure |
| #171 | 2026-09-28 08:08:31 UTC | push | `development/v1.3.0-general-discovery` | `3cca331710f8` | failure |
| #172 | 2026-09-28 08:13:02 UTC | push | `development/v1.3.0-general-discovery` | `a500ba7ab5ef` | failure |
| #173 | 2026-09-28 08:36:12 UTC | push | `development/v1.3.0-general-discovery` | `31220b7e2be2` | success |
| #174 | 2026-09-28 08:59:44 UTC | push | `development/v1.3.0-general-discovery` | `11501db3225a` | success |
| #175 | 2026-09-28 09:10:42 UTC | push | `development/v1.3.0-general-discovery` | `78501c8b4838` | success |
| #176 | 2026-09-28 09:11:00 UTC | push | `development/v1.3.0-general-discovery` | `18e447632526` | success |
| #177 | 2026-09-28 09:13:50 UTC | push | `development/v1.3.0-general-discovery` | `bea07b55cf02` | success |
| #178 | 2026-09-28 09:46:40 UTC | push | `development/v1.3.0-general-discovery` | `94a59ed87a04` | success |
| #179 | 2026-09-28 09:47:02 UTC | push | `development/v1.3.0-general-discovery` | `851332602ce3` | success |
| #180 | 2026-09-28 09:48:06 UTC | push | `development/v1.3.0-general-discovery` | `fada2ce22ca1` | success |
| #181 | 2026-09-28 09:48:21 UTC | push | `development/v1.3.0-general-discovery` | `562336e18ba3` | success |
| #182 | 2026-09-28 09:50:34 UTC | push | `development/v1.3.0-general-discovery` | `fe2c93af63d3` | success |
| #183 | 2026-09-28 18:03:22 UTC | push | `development/v1.3.0-general-discovery` | `892875618214` | success |
| #184 | 2026-09-28 18:04:35 UTC | push | `development/v1.3.0-general-discovery` | `88e788746490` | success |
| #185 | 2026-09-28 18:05:32 UTC | push | `development/v1.3.0-general-discovery` | `eeb2d744b346` | success |
| #186 | 2026-09-28 18:06:06 UTC | push | `development/v1.3.0-general-discovery` | `900035267071` | failure |
| #187 | 2026-09-28 18:08:20 UTC | push | `development/v1.3.0-general-discovery` | `94e5629b642b` | success |
| #188 | 2026-09-28 18:18:05 UTC | push | `v1.3.0-rc.1` | `f053e2727c36` | success |
| #189 | 2026-09-28 18:40:05 UTC | push | `development/v1.3.0-general-discovery` | `3ddc9b6795b7` | success |

## Current open prerelease QA items

- **Review / Case Auditor context consistency:** resolved in commit `fafce7e97fa8d561fe6ba73e8e6b9da8aaf8b600`; Actions run #193 passed.
- **Native Windows icon:** resolved in commit `5e1d00de11dce70c34d94959c4bc2c402d058b9b`; Actions run #194 passed packaging, portable smoke, installer build and installed-app smoke.
- **Background execution:** resolved in commit `4a3701bb400a51cb907afbdc6de42de125c6418c`; Actions run #191 passed the real minimized-window runtime smoke.
- **Watch Run desktop UX:** implementation upgraded in commit `128e68e022a4a82fe4f9a2ea7384503fa93a4c04`; Actions run #192 passed.
- **Review / Case Auditor context consistency:** Smart Import now binds detected cases by stable source/root identity and carries the resolved `caseId` through the load pipeline instead of re-looking up mutable display names. Review uses a shared case-context binder and stamps all audit output with that same `caseId`. Run #193 passed.
- **Native Windows branding:** native FoamLens icon is embedded in the EXE, assigned to the window/taskbar and used by installer/shortcuts. Run #194 passed.


## Subsequent changes after the baseline history snapshot

| Date | SHA | Change | Validation |
|---|---|---|---|
| 2026-09-28 | `ac013cc25bea` | Add complete Git development audit log | Documentation baseline |
| 2026-09-28 | `43b62231af6f` | Keep scientific work running outside render frames | Run #190 success |
| 2026-09-28 | `4a3701bb400a` | Smoke-test minimized background execution | Run #191 success |
| 2026-09-28 | `128e68e022a4` | Upgrade Watch Run for desktop monitoring | Run #192 success |
| 2026-09-28 | `fafce7e97fa8` | Keep Review data bound to the selected case | Run #193 success |
| 2026-09-28 | `5e1d00de11dc` | Add native FoamLens Windows icon | Run #194 success |

### GitHub Actions after the baseline snapshot

| Run | Ref | SHA | Result |
|---:|---|---|---|
| #190 | `development/v1.3.0-general-discovery` | `43b62231af6f` | success |
| #191 | `development/v1.3.0-general-discovery` | `4a3701bb400a` | success |
| #192 | `development/v1.3.0-general-discovery` | `128e68e022a4` | success |
| #193 | `development/v1.3.0-general-discovery` | `fafce7e97fa8` | success |
| #194 | `development/v1.3.0-general-discovery` | `5e1d00de11dc` | success |

## How to update this log

When a new change is made, record the actual commit SHA and CI result after the operation completes. When a prerelease bug is found, add it as an open QA item first; move it into the milestone/commit history only after the fix is committed and validated. Releases should record the exact tag, target and generated binary assets.


## 2026-09-28 — v1.3.1 release preparation

- Desktop semantic version bumped from `1.3.0` to `1.3.1` before merging PR #1.
- Reason: the `main` workflow publishes the GitHub Release from the desktop project version; keeping `1.3.0` would overwrite/reuse the existing `v1.3.0` release instead of creating a new patch release.
- Target release after CI + merge: `v1.3.1`.


## 2026-09-28 — FoamLens Desktop v1.3.1 released

- PR #1 (`Release FoamLens Desktop v1.3.1`) was marked ready and merged into `main`.
- Merge commit: `97060108c7cbed8d06310644195a7c2ee0989562`.
- Development head merged: `d5a94b527ae6eec76a8ce1cef9ca5b61dd0a2d57`.
- Final development validation: GitHub Actions run #195 — success.
- Main/release validation: GitHub Actions run #196 — success.
- Real QuickCup regression: success.
- Portable EXE smoke: success.
- Installed-app smoke: success.
- Native Windows icon packaging: success.
- Watch Run desktop monitoring test: success.
- Review case identity binding test: success.
- Tag `v1.3.1` points to the merge commit above.
- Published GitHub Release: `FoamLens v1.3.1`.
- Release assets:
  - `FoamLens-Portable-v1.3.1.exe`
  - `FoamLens-Portable-v1.3.1.exe.sha256`
  - `FoamLens-Setup-v1.3.1.exe`
- Release published at 2026-09-28 20:04:27 UTC.

## 2026-09-29 — v1.3.2 release correction

- GitHub already published normal release `v1.3.1` from merge commit `97060108c7cbed8d06310644195a7c2ee0989562`; Actions run #196 passed.
- Post-release inspection found that the binary still carried internal `development / release candidate` wording even though the functional prerelease QA fixes were included.
- The existing `v1.3.1` artifacts are intentionally not being silently replaced from a different commit. A clean patch release is being prepared instead.
- Branch `release/v1.3.2` was created directly from `main` commit `3735424af6f6413b72fbfe7e101a97040448fa40`.
- v1.3.2 removes development/RC wording, reports frontend `v51` and Desktop `v1.3.2`, stores new workspace payloads as `productVersion: v51`, and updates README/version regressions accordingly.
- CI on release branches is enabled through the `release/**` workflow branch pattern. Actions run #198 completed successfully: real QuickCup regression, complete scientific/UI suites, portable EXE smoke, native icon checks, minimized background execution, installer build and installed-app smoke all passed.

| #198 | 2026-09-29 | `release/v1.3.2` | `ada3a9168610` | success | v1.3.2 release correction; full Windows + QuickCup validation passed. |


## 2026-09-29 — FoamLens Desktop v1.3.2 released

- Release branch: `release/v1.3.2`.
- Release preparation commit: `ada3a9168610ddec3bf56973e4dc1aef85568db8`.
- Release validation record commit: `f5e6ab835da5f2767df657b40d1f85a816b8e27b`.
- PR #2 (`Release FoamLens Desktop v1.3.2`) merged into `main`.
- Merge commit: `368655e5b4f9aaddb4f528d530318612f7cb6b19`.
- Release-branch validation: GitHub Actions run #198 — success.
- Main/release validation: GitHub Actions run #199 — success.
- Real QuickCup regression: success.
- Portable EXE smoke: success.
- Installed-app smoke: success.
- Native Windows icon packaging: success.
- Minimized/background execution smoke: success.
- Watch Run desktop monitoring test: success.
- Review case identity binding test: success.
- Published GitHub Release: `FoamLens v1.3.2`.
- Release type: normal release, not prerelease.
- Release assets:
  - `FoamLens-Portable-v1.3.2.exe`
  - `FoamLens-Portable-v1.3.2.exe.sha256`
  - `FoamLens-Setup-v1.3.2.exe`
- Release published at 2026-09-29 17:28:32 UTC.
- `v1.3.1` was left intact; its assets were not silently replaced.


## 2026-09-29 — v1.4.0 Field View development started

- Development branch: `development/v1.4.0-field-view`, created directly from released `main` v1.3.2 commit `2ab17037bcc6922f25ed2f28d9e2a493a33fa327`.
- Native Desktop bridge extended with read-only, cancellable ASCII OpenFOAM `polyMesh` parsing for `points`, `faces`, `owner`, and `neighbour`.
- Frontend extension loading generalized from `v13-*.js` to `v*-*.js`; the new viewer lives in isolated module `v14-field-view.js` rather than modifying the monolithic v51 frontend.
- Added the **Field View** data tab with WebGL mesh rendering, boundary-surface scalar coloring, mesh edges, camera orbit/zoom, color maps, locked color ranges and physical-time playback.
- Added vector-field visualization with magnitude/component selection, velocity glyphs and configurable streamlines derived from the actual instantaneous cell-centred OpenFOAM vector field.
- Streamlines use local inverse-distance vector interpolation with midpoint integration; this is an explicit FoamLens approximation and is not claimed to reproduce ParaView/VTK interpolation bit-for-bit.
- Added default-region and named-region `constant/polyMesh` discovery.
- Fixed multi-region eligibility so cases such as `metal` / `mold` are visualizable when a meshed named region has compatible volume fields.
- Decomposed processor fields are not silently mapped onto a reconstructed mesh; Field View requests reconstruction when topology/count alignment cannot be established.
- Initial fallback QA exposed and fixed an over-escaped ASCII `points` parser regex (`point-count-mismatch` on a valid cube).
- Initial WebGL QA exposed and fixed a renderer-factory naming typo before release.
- Dedicated regression: `desktop/tests/field-view.test.cjs` validates a synthetic OpenFOAM cube, region discovery, multi-region availability, physical-time navigation, colormaps, streamline integration, native bridge wiring, vector/streamline product wiring and generic versioned module loading.
- Real QuickCup regression remains green, but the QuickCup fixture repository does not version `polyMesh`; therefore mesh geometry itself is currently regression-tested with the synthetic OpenFOAM fixture. QuickCup's `controlDict` uses `writeFormat ascii`, matching the supported mesh format.
- Validation progression:
  - Run #200: failed only in the new Field View cube parser.
  - Run #201: failed on the same fallback parser after the separate renderer typo was fixed.
  - Run #202: success after fixing ASCII point parsing.
  - Runs #203 and #204: success with vector glyphs and their regression coverage.
  - Run #206: **success** after the multi-region fix and dedicated multi-region test; real QuickCup regression, all legacy suites, Field View suite, portable EXE smoke, installer build and installed-app smoke all passed.
- Final validated code SHA for run #206: `919131e08b4edaa65e458bcbf955b73f06c62847`.
- Documentation-only scope record added afterward in `docs/v1.4.0-field-view-spec.md`; no release was published and `main` remains v1.3.2.


### 2026-09-29 — v1.4.0 development packaging and final Field View validation

- Branch-only Desktop version advanced to `1.4.0` so development artifacts are not mislabeled as the stable v1.3.2 release.
- v1.4 uses an isolated local app-bundle root (`FoamLens/Desktop/1.4.0/app`); the public `main` release remains v1.3.2.
- The version overlay identifies this branch as `Desktop v1.4.0 development` while the retained v51 base remains release-clean.
- Added vector glyphs derived from the actual cell-centred vector field, alongside streamlines.
- Fixed Field View availability for named multi-regions such as `metal` / `mold`.
- Fixed colormap legend synchronization so Viridis, Turbo and cool–warm legends match the colors actually rendered on the mesh.
- Run #211 validated the complete v1.4.0 development build identity, full scientific/UI suites, real QuickCup regression, portable EXE smoke, installer and installed-app smoke.
- Runs #212/#213 validated the colormap legend correction.
- **Final validation: GitHub Actions run #213 — success.**
- Final tested head: `c3cd5651e99211a4af4168fb8ecac063bcbf0f41`.
- Run #213 artifact: `FoamLens-Windows-v1.4.0` (artifact id `11058631160`).
- No GitHub Release was published and `main` was not modified.


## 2026-09-29 — FoamLens Desktop v1.4.0 released

- Development branch: `development/v1.4.0-field-view`.
- PR #3 (`Release FoamLens Desktop v1.4.0`) merged into `main`.
- Merge commit: `361821e98ee77bb7bf39ec250a50d71f97566e52`.
- Main/release validation: GitHub Actions run #214 — **success**.
- Real QuickCup regression: success.
- 3D OpenFOAM Field View regression: success.
- Portable EXE smoke: success.
- Installer build: success.
- Installed-app smoke: success.
- Published GitHub Release: `FoamLens v1.4.0`.
- Release type: normal release, not prerelease.
- Tag: `v1.4.0`.
- Release target: `main`.
- Release published at 2026-09-29 19:59:43 UTC.
- Release assets:
  - `FoamLens-Portable-v1.4.0.exe` — 72,864,903 bytes.
  - `FoamLens-Portable-v1.4.0.exe.sha256` — 96 bytes.
  - `FoamLens-Setup-v1.4.0.exe` — 67,776,500 bytes.
- v1.4.0 introduces the OpenFOAM Field View with transient mesh coloring, physical-time playback, vector glyphs, streamlines, multi-region support, and synchronized colormap legends.


## 2026-09-29 — v1.4.1 post-release hotfix + thesis-analysis expansion

Branch: `fix/v1.4.1-field-view-discovery` (created from released `main` v1.4.0).

### Field View hotfix
- Fixed versioned frontend extension injection so v14 modules are inserted inside the main FoamLens frontend IIFE rather than an unrelated inner/later IIFE.
- Field View remains discoverable even when no compatible 3D dataset is available and reports the missing requirement instead of disappearing.
- Added Overview quick access to 3D Field View.
- Added packaged-executable smoke validation for the actual mounted Field View UI.
- Final Field View smoke path validated in the portable and installed Desktop build.

### Sidebar UX
- Added persistent collapsible/expandable sidebar sections.
- Section state is stored locally and restored across sessions.
- Case-management-heavy content is compactable so it no longer dominates the working sidebar.

### Smart Import version grouping
- Detected case/version groups are exposed in Smart Import.
- Users can select/deselect a detected version group in one action while preserving per-case selection.

### Dual-variable Time-Series Focus
- Added optional second simultaneous variable for time-series comparison.
- Supports independent left/right Y axes for quantities with different units (for example temperature and liquid fraction).
- Existing single-variable workflow remains valid.

### Formal convergence audit
- Added explicit linear-solver and PIMPLE/nonlinear coupling evidence.
- Keeps same-solve initial→final residual convergence separate from cross-outer coupling convergence.
- Adds formal coupling-ratio metrics and regression coverage.

### Automatic momentum mechanism audit
- Detects mapped Darcy, buoyancy and pressure-gradient acceleration fields generically.
- Calculates per-cell magnitude statistics and local mechanism ratios.
- Reports median/P95/fraction > 1 and excluded near-zero denominators.
- Can create physical-time evolution curves without temporal extrapolation.
- Does not convert ratios into causal/mechanism verdicts.

### postProcessing provenance correction
- Multi-column OpenFOAM reductions now preserve per-column identity instead of assigning every column the field inferred from the filename.
- `sum(energyFlux)`, `sum(heatFlux)`, `volIntegrate(h)`, etc. preserve operation + field metadata.
- Parsed function-object metadata now includes `operation`, `weightField`, `patch`, `patches` and `cellZone`.

### Automatic Energy Audit
- Added automatic detection of OpenFOAM energy-flux decomposition.
- Checks the OpenFOAM v14 identity `energyFlux = energyAdvectiveFlux + heatFlux` over common physical times.
- Reports absolute and relative closure residuals plus integrated advective/diffusive/total/residual energies.
- Detects sensible-energy inventory only when provenance supports a rho-weighted volume integral of specific energy.
- Detects integrated latent-heat power when compatible volume-reduction provenance is present.
- Does not impose an unverified conservation sign convention across boundary/sensible/latent terms.
- Can create derived closure-residual and cumulative-boundary-energy curves.

### Validation
- Run #241: success after per-column postProcessing provenance regression.
- Runs #236–#239: success for automatic momentum mechanism audit and CI wiring.
- Runs #233–#235: success for formal convergence audit and CI wiring.
- Runs #230–#232: success for dual-variable Time-Series Focus and CI wiring.
- Runs #227–#229: success for Smart Import version grouping and CI wiring.
- Runs #224–#226: success for persistent collapsible sidebar sections and CI wiring.
- **Run #244: SUCCESS** at head `64a13fff1b018b986a0e0581b59c9692644d3e1b`.
  - Real QuickCup regression: success.
  - Automatic Energy Audit regression: success.
  - Portable EXE smoke: success.
  - Installer build: success.
  - Installed-app smoke: success.
  - Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11063691879`).
- No GitHub Release was published from the hotfix branch; `main` remains the released v1.4.0 until the branch is intentionally promoted.


## 2026-09-29 — Experimental validation workflow

### Evidence boundary from the thesis project
- The QuickCup project audit explicitly states that the repository **does not currently contain a numeric experimental Quick-Cup thermocouple time series** (CSV/XLSX/raw points).
- Therefore FoamLens does not report experimental RMSE/MAE or event errors from repository data and no synthetic values are treated as thesis results.
- The validation workflow is prepared for a future raw or digitized experimental curve.

### Simulation vs experiment module
- Added `v14-experimental-validation.js`.
- Imports experimental `.csv`, `.txt`, `.dat` and `.tsv` time-temperature tables.
- Supports comma, semicolon, tab and whitespace delimiters.
- Semicolon-delimited files with decimal commas are parsed without confusing decimal commas for separators.
- Time and temperature columns are auto-detected but remain explicitly selectable.
- Experimental temperature units can be declared as K or °C.
- Experimental time alignment uses an explicit user-defined time shift; no hidden automatic shift is applied.
- Comparison is restricted to the shared physical-time interval and never extrapolates.
- Reports:
  - RMSE of T(t);
  - MAE of T(t);
  - mean bias (simulation − experiment);
  - maximum absolute temperature difference;
  - Tmin and its time;
  - thermal-rebound candidate amplitude, peak time and maximum positive dT/dt.
- An optional liquid-fraction series provides independent phase evidence:
  - alphaL onset/completion threshold-crossing times;
  - phase-defined solidification duration;
  - liquid-fraction trend during the simulated thermal-rebound candidate.
- A positive dT/dt interval is **not** automatically labelled recalescence. Phase evidence is displayed separately as solidifying, remelting, approximately stationary or unavailable.
- Can add the aligned experimental temperature curve and ΔT(sim−exp) residual to the standard Time-Series plot.

### Regression and packaging
- Run #247 exposed an actual delimiter-detection bug: decimal commas in semicolon CSV files biased the first implementation toward comma separation.
- Fixed delimiter detection to prefer a consistent tabular column count across sampled rows.
- **Run #248: SUCCESS** at code head `5854f4dcc5cbcd3b32e600ef772aa3c773bc2dd2`.
  - Simulation-vs-experiment regression: success.
  - Real QuickCup regression: success.
  - All previous Field View/sidebar/import/convergence/momentum/energy regressions: success.
  - Portable EXE smoke: success.
  - Installer build: success.
  - Installed-app smoke: success.
  - Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11063823771`).
- No GitHub Release was published; this remains on the v1.4.1 hotfix/development branch.


## 2026-09-29 — Field View interior slice reconstruction

### Mesh topology
- Extended the native OpenFOAM ASCII `polyMesh` result with full volumetric connectivity:
  - flattened face-point indices;
  - face offsets;
  - owner labels;
  - neighbour labels.
- The browser fallback parser exposes the same connectivity, so native and web paths share the same slice algorithm.

### Interior Slice
- Added a real interior slice reconstruction to Field View rather than a near-plane cell-centre point filter.
- Reconstructs point values from adjacent cell-centred values using inverse-distance weighting.
- Decomposes each polyhedral cell into tetrahedra formed by the reconstructed cell centre and triangulated cell faces.
- Intersects those tetrahedra with an arbitrary X/Y/Z plane and interpolates the selected scalar/vector-component values at the intersection vertices.
- Controls added:
  - Show slice;
  - plane normal X/Y/Z;
  - normalized plane position;
  - slice opacity.
- Slice updates with the physical-time playback, selected field/component and current colormap/range.
- When a slice is active the boundary surface is rendered as translucent contextual geometry without depth-writing over the interior cut.
- The UI explicitly states that the cell-to-point reconstruction/tetrahedralization is not claimed to be bit-identical to ParaView/VTK.

### Validation
- Synthetic unit-cube regression checks a plane at `x=0.37`:
  - every slice vertex lies on the requested plane;
  - a uniform cell value remains uniform on the slice;
  - reconstructed cross-sectional area is 1.0.
- Native parser regression verifies full face/owner/neighbour connectivity is exported.
- Field View regression verifies slice controls and WebGL buffers remain wired.
- **Run #253: SUCCESS** at code head `ef6506953af2bd9484542ffa99e71ec87bcdb5a4`.
  - Field View/slice regression: success.
  - Real QuickCup regression: success (QuickCup repository still does not track a polyMesh fixture, so the actual thesis mesh is not represented by this fixture).
  - Portable EXE smoke: success.
  - Installer build: success.
  - Installed-app smoke: success.
  - Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11063484823`).
- No GitHub Release was published from this branch.


## 2026-09-29 — Field View iso-surface / contour reconstruction

### Iso-surface
- Added a reconstructed 3D iso-surface / contour layer to Field View for the currently selected scalar or vector component.
- Uses the same volumetric reconstruction basis as interior slices:
  - cell-centred values;
  - inverse-distance cell-to-point reconstruction;
  - polyhedral cell tetrahedralization.
- Extracts the constant-value surface with marching tetrahedra.
- Removes duplicate reconstructed triangles by tolerance-based geometric keys and rejects degenerate triangles.
- User controls:
  - Show iso-surface;
  - explicit iso value (default `0.5`);
  - opacity;
  - use-current-midrange helper.
- For liquid fraction, `alphaL = 0.5` can be viewed directly as a mid-front contour; temperature can use an explicitly selected isotherm.
- Iso-surfaces update with:
  - physical-time playback;
  - selected field/component;
  - color map;
  - locked/unlocked display range.
- When an interior slice or iso-surface is active, the external boundary surface is rendered as translucent context rather than depth-occluding the interior geometry.
- FoamLens explicitly describes the reconstruction as marching tetrahedra on reconstructed cell-centred data and does not claim bit-identical ParaView/VTK output.

### Regression
- Dedicated test: `desktop/tests/isosurface.test.cjs`.
- Analytic tetrahedron regression verifies a linear scalar field produces the expected `phi = 0.5` plane and triangle area.
- Four-edge tetrahedron intersections are triangulated into finite non-degenerate triangles.
- Out-of-range iso values produce no geometry.
- Product wiring regression verifies controls, WebGL iso buffers and physical-time update hooks.

### Validation
- **GitHub Actions run #260: SUCCESS**.
- Validated head: `1b0acb91076a55bd7bca9dde2b450c83c5c51619`.
- Real QuickCup regression: success.
- Field View + iso-surface regression: success.
- All previous sidebar/import/dual-series/convergence/momentum/energy/experimental-validation suites: success.
- Portable EXE smoke: success.
- Installer build: success.
- Installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11068679330`).
- No GitHub Release was published from the hotfix branch.


## 2026-09-29 — 3D Field View probe / picking

### Probe interaction
- Added a dedicated 3D probe mode to Field View.
- Clicking rendered geometry performs a true 3D ray cast against the triangles currently represented by FoamLens rather than selecting the nearest screen pixel.
- Supported pick targets:
  - boundary surface;
  - interior slice;
  - iso-surface.
- Boundary-surface picks resolve the exact owner cell and report that cell-centred field value.
- Slice picks use barycentric interpolation of the reconstructed slice vertex values.
- Iso-surface picks report the selected constant iso value.
- For reconstructed interior geometry, FoamLens also reports the nearest cell explicitly as an approximation; it is labelled as nearest rather than presented as an exact containing-cell lookup.
- Probe readout reports:
  - source geometry;
  - selected field;
  - value and inferred unit;
  - physical time;
  - X/Y/Z;
  - cell / nearest-cell identity when available.
- A 3-axis marker is rendered at the picked 3D location.
- Pointer-drag motion is separated from clicking so orbiting the camera does not accidentally create a probe.
- Probe state is cleared whenever the displayed physical-time frame/field changes so FoamLens never leaves a stale value from a previous timestep on screen.

### Numerical implementation
- Canvas coordinates are unprojected through the inverse current model-view-projection matrix.
- Ray / triangle intersection uses Möller–Trumbore geometry.
- Slice scalar values are interpolated with barycentric coordinates.
- When several triangles lie along the ray, the nearest positive intersection is selected.

### Regression
- Dedicated test: `desktop/tests/field-probe.test.cjs`.
- Validates:
  - 4×4 matrix inversion on identity;
  - a known ray/triangle intersection;
  - barycentric interpolation;
  - nearest-hit selection;
  - iso constant-value picking;
  - rejection of parallel/outside rays;
  - UI controls and WebGL marker-buffer wiring;
  - fixture-name neutrality.

### Validation
- **GitHub Actions run #264: SUCCESS**.
- Validated head: `4d481d8a4c33a4783e2b677d4937ced121990472`.
- Real QuickCup regression: success.
- 3D Field View, slice, iso-surface and probe regressions: success.
- All previous scientific/UI regressions: success.
- Portable EXE smoke: success.
- Installer build: success.
- Installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11069760533`).
- No GitHub Release was published from the hotfix branch.


## 2026-09-30 — Field View iso-surfaces / contours

### 3D iso-surface reconstruction
- Added reconstructed constant-value surfaces to Field View through `v14-isosurface.js`.
- Uses marching tetrahedra over the same volumetric reconstruction used by Interior Slice:
  - cell-centred field values;
  - adjacent-cell inverse-distance point reconstruction;
  - cell-centre tetrahedralization;
  - edge interpolation at the requested iso value.
- Does not approximate an iso-surface by merely selecting nearby cell centres.
- Controls added:
  - Show iso-surface;
  - numeric iso value;
  - opacity;
  - Use current midrange.
- Typical thesis use:
  - liquid fraction `alphaL = 0.5` to inspect a mid solidification front;
  - an explicitly selected temperature to inspect an isotherm.
- Iso-surfaces update during physical-time playback and use the current field, component, colormap and locked/display range.
- Surface geometry becomes translucent when an interior slice or iso-surface is active so the interior visualization remains visible.
- Implementation remains explicit that reconstruction is not claimed to be bit-identical to ParaView/VTK.

### Regression
- Added a marching-tetrahedra linear-field regression:
  - tetrahedron vertices with scalar values `[0,1,1,1]`;
  - requested iso `0.5`;
  - reconstructed triangle lies exactly on `x+y+z=0.5`;
  - expected triangle area is `sqrt(3)/8`.
- Run #266 exposed a test-harness error only (`near` helper missing); the geometry implementation itself was not the failing assertion.
- Fixed the regression helper without changing the iso algorithm.
- **Run #267: SUCCESS** at head `3efeeb81617b42ba7bf7e8a47f4b9c0f3ead1f6c`.
  - Real QuickCup regression: success.
  - Field View regression: success.
  - Iso-surface regression: success.
  - 3D probe-picking regression: success.
  - Portable EXE smoke: success.
  - Installer build: success.
  - Installed-app smoke: success.
  - Windows artifact upload: success.
- No GitHub Release was published from the development/hotfix branch.


## 2026-09-30 — Strict 3D difference field comparison

### Difference view
- Extended synchronized side-by-side 3D case comparison with an optional third viewport for a signed difference field.
- Difference definition is explicit: `Δ = Primary − Comparison`.
- Difference visualization uses a symmetric cool–warm range around zero.
- The same resolved physical-time synchronization used by side-by-side comparison is preserved.
- FoamLens refuses to calculate a 3D difference unless meshes are topologically and geometrically equivalent.
- Compatibility checks include:
  - point count;
  - face count;
  - cell count;
  - internal/boundary face count;
  - point coordinates within a geometry-scaled tolerance;
  - face offsets;
  - face-point connectivity;
  - owner labels;
  - neighbour labels.
- FoamLens does not subtract unrelated meshes merely because they happen to have the same number of cells.
- If compatibility fails, the UI reports the mismatch reason rather than displaying a false difference.

### Regression
- Added `desktop/tests/field-compare.test.cjs`.
- Regression checks:
  - identical meshes accepted;
  - moved geometry rejected;
  - changed connectivity rejected;
  - signed difference follows Primary − Comparison;
  - absolute-difference helper remains numerically correct;
  - color range remains symmetric around zero;
  - third viewport and compatibility wiring remain present.
- Added dedicated CI step: `Test strict 3D difference field comparison`.
- **Run #270: SUCCESS** at head `efd8ca7669d819f689f0ca96b00950911a94ce61`.
  - Real QuickCup regression: success.
  - 3D Field View regression: success.
  - Iso-surface regression: success.
  - 3D probe-picking regression: success.
  - Strict 3D difference regression: success.
  - Portable EXE smoke: success.
  - Installer build: success.
  - Installed-app smoke: success.
  - Windows artifact upload: success.
- No GitHub Release was published from the hotfix/development branch.


## 2026-09-30 — Volume-weighted polyhedral cell centroids

### Geometry precision
- Replaced the previous mean-of-face-centres cell location approximation in both the native Desktop polyMesh parser and the JavaScript fallback.
- Cell centres are now calculated as volume-weighted polyhedral centroids using signed tetrahedral integration.
- OpenFOAM face orientation is respected:
  - stored internal-face orientation is outward for the owner cell and reversed for the neighbour cell;
  - boundary faces retain their stored outward orientation.
- A local mean-face-centre reference is used only for numerical stability; it does not define the final centroid.
- Degenerate cells fall back explicitly to the previous mean-face-centre reference rather than returning invalid coordinates.
- `CellCenterMethod` now reports:
  - `volume-weighted-polyhedral`; or
  - `volume-weighted-polyhedral-with-mean-face-fallback:N` when a fallback was required.
- This improves the geometric basis used by vector glyph placement, streamline interpolation, interior slices, iso-surfaces and 3D picking.

### Regression
- Added an asymmetric square-pyramid regression whose exact centroid is `(0, 0, 0.75)`.
- The former mean-face-centres method would place the same cell at `z = 0.8`, so the test distinguishes the new method from the old approximation.
- Unit-cube mesh parsing and all existing Field View regressions remain green.
- **Run #273: SUCCESS** at head `ba28cdb7af0669dcfe97bda5ef03683676b1ab78`.
  - Real QuickCup regression: success.
  - 3D Field View regression: success.
  - Iso-surface regression: success.
  - 3D probe-picking regression: success.
  - Strict 3D difference regression: success.
  - Portable EXE smoke: success.
  - Installer build: success.
  - Installed-app smoke: success.
  - Windows artifact upload: success.
- No GitHub Release was published from the hotfix/development branch.


## 2026-09-30 — Native binary OpenFOAM polyMesh support

### Binary mesh parser
- Extended the Desktop-native `parseOpenFOAMMesh` path from ASCII-only text reads to byte-oriented mesh parsing.
- ASCII and binary now converge into one common topology/geometry builder so validation, volume-weighted centroids, boundary triangulation and edge extraction cannot diverge by file format.
- Supported native binary layouts:
  - contiguous point/vector lists;
  - contiguous `owner` / `neighbour` label lists;
  - OpenFOAM `faceCompactList` binary faces represented by offsets + flattened labels.
- Reads optional OpenFOAM `arch` metadata for:
  - LSB / MSB endianness;
  - 32/64-bit labels;
  - 32/64-bit scalars.
- A 64-bit label that cannot fit FoamLens' current in-memory integer indexing is rejected explicitly instead of truncating.
- For binary headers without `arch`, FoamLens uses the common LSB / label32 / scalar64 ABI and reports the format as `binary-lsb-label32-scalar64-assumed` rather than hiding the assumption.
- Unsupported/unknown binary face layouts are rejected with an explicit reason.
- Browser/JavaScript fallback intentionally remains ASCII-only; binary support is a Desktop-native capability.

### Native smoke regression
- Added an in-process binary polyMesh self-test executed on every Desktop smoke run.
- The fixture is a real byte-level one-cell cube using:
  - `format binary`;
  - `arch "LSB;label=32;scalar=64"`;
  - `vectorField` points;
  - `faceCompactList` faces;
  - binary `labelList` owner/neighbour.
- The production parser must recover 8 points, 6 faces, 1 cell and centroid `(0.5, 0.5, 0.5)`.
- Because the self-test runs inside `--smoke-test`, it validates both the portable EXE and the installed EXE.
- **Run #277: SUCCESS** at head `83e1146baba23eb3bdf4a29d0f57e9a9d58c435b`.
  - Real QuickCup regression: success.
  - Full Field View suite: success.
  - Native binary mesh self-test in portable EXE: success.
  - Portable EXE smoke: success.
  - Installer build: success.
  - Native binary mesh self-test in installed EXE: success.
  - Installed-app smoke: success.
  - Windows artifact upload: success.
- No GitHub Release was published from the hotfix/development branch.


## 2026-09-30 — Time-varying / dynamic OpenFOAM mesh playback

### Dynamic mesh discovery
- Extended Field View mesh discovery beyond `constant/[region/]polyMesh` to recognize `<time>/[region/]polyMesh` snapshots.
- Supports the common moving-mesh case where a timestep writes only `points` while `faces`, `owner` and `neighbour` remain inherited from the previous valid topology.
- Supports topology-changing snapshots when a later physical time writes replacement topology components.
- Mesh state resolution is causal in physical time: FoamLens selects the most recent valid mesh state with `t_mesh <= t_field`; it never borrows a future mesh state.
- If no complete `constant/polyMesh` exists, FoamLens requires a complete same-time dynamic snapshot before inheritance begins. Partial files from unrelated earlier times are not combined to fabricate a mesh basis.
- Legacy v1.4.0 static mesh inventories remain compatible and are interpreted as static constant meshes.

### Playback and geometry synchronization
- Field playback now resolves mesh geometry before loading each transient field frame.
- When the resolved mesh snapshot changes, FoamLens rebuilds:
  - boundary surface geometry;
  - mesh edges;
  - volume-weighted cell centroids;
  - spatial hash used by vector interpolation;
  - slice / iso-surface geometry state;
  - 3D probe state;
  - streamline/vector geometry on the refreshed mesh.
- User camera orientation/zoom is preserved across dynamic-mesh playback rather than reset on every geometry change.
- The time readout/status explicitly reports the active mesh state (`constant` or mesh physical time).
- Native ASCII/binary polyMesh parsing is reused for dynamic snapshots; browser fallback remains ASCII-only as documented.

### Regression
- Added `desktop/tests/dynamic-mesh.test.cjs`.
- Coverage verifies:
  - constant and time-directory polyMesh discovery;
  - points-only moving meshes inheriting constant topology;
  - topology replacement at the correct physical time;
  - strict rejection of future mesh geometry;
  - complete-basis requirement when constant mesh is absent;
  - 3D readiness only when at least one field time has a valid mesh state;
  - playback wiring preserves camera while geometry changes.
- Run #284 exposed a backward-compatibility regression in the existing synthetic/static mesh inventory test.
- Fixed legacy `complete:true` inventories to resolve as static constant meshes.

### Validation
- **GitHub Actions run #285: SUCCESS** at head `64257bb97da6faef29345ac6da548b5899d1725b`.
- Real QuickCup regression: success.
- Existing Field View regression: success.
- Dynamic mesh regression: success.
- Iso-surface / 3D probe / strict 3D difference regressions: success.
- Sidebar/import/dual-series/convergence/momentum/energy/experimental-validation regressions: success.
- Portable EXE build and smoke: success.
- Installer build and installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11075183630`).
- No GitHub Release was published from the hotfix/development branch.


## 2026-09-30 — v1.4.1 candidate final reconciliation

### Requested UX/features closed
- Smart Import groups detected cases by version and supports group select/deselect while preserving per-case control.
- Large case-management block is moved to the end of the sidebar at runtime and is collapsed by default.
- Sidebar sections are individually collapsible/expandable with persistent state.
- Time-Series Focus supports an optional second simultaneous variable with independent left/right Y axes.
- Field View is always discoverable, has an Overview quick action and reports missing 3D prerequisites instead of disappearing.

### Thesis/scientific-analysis gaps closed
- Formal linear-solver vs PIMPLE/nonlinear convergence audit.
- Automatic momentum-mechanism audit.
- Automatic OpenFOAM energy audit with provenance and closure checks.
- Simulation-vs-experiment validation with RMSE/MAE/bias and independent phase evidence.
- Dual temperature/liquid-fraction plotting for coupled solidification inspection.
- 3D slices, iso-surfaces, probe picking, synchronized case comparison and strict signed difference fields.
- Volume-weighted polyhedral cell centroids.
- Native ASCII/binary polyMesh support.
- Time-varying/dynamic mesh playback synchronized causally in physical time.

### Remaining explicit non-blocking boundaries
- 3D Field View renders cell-, internal-face-, and point-associated scalar/vector fields with explicit association semantics. `surface*Field` boundary-patch values remain unrendered until explicit `polyMesh/boundary` patch topology and per-patch values are preserved; FoamLens does not fabricate them.
- Browser fallback remains ASCII-only for polyMesh; native Desktop supports binary.
- FoamLens streamline and reconstructed slice/iso algorithms are documented approximations and are not claimed bit-identical to ParaView/VTK.
- The QuickCup repository does not version its actual polyMesh, so real thesis-mesh rendering cannot be CI-regressed from that repository; real QuickCup fields/postProcessing are still regression-tested.

### Documentation reconciliation
- Updated Field View specification from the obsolete first-v1.4 slice to the actual v1.4.1 candidate capability set.
- Desktop README now distinguishes the public v1.4.0 release from the v1.4.1 candidate.
- Root README corrected from stale Desktop v1.3.2 to public v1.4.0 and documents the validated v1.4.1 candidate features.

### Final candidate validation
- **GitHub Actions run #288: SUCCESS** at tested code head `7e478c3df54d1f97bbf41846374d6c94adccffcb`.
- Real QuickCup regression: success.
- All scientific/UI regressions: success.
- Dynamic mesh regression: success.
- Field View / slice / iso / probe / strict 3D difference regressions: success.
- Version/release-label consistency regression: success.
- Portable EXE build + smoke: success.
- Installer build + installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11075137890`).
- Root README was updated afterward as documentation only; no product code changed after the tested head.
- v1.4.1 has **not** been published as a GitHub Release yet.


## 2026-09-30 — Field View point / internal-face field associations

### Association-aware 3D rendering
- Extended Field View beyond cell-centred `vol*Field` data without converting other associations into fake cell values.
- The field selector now exposes the association explicitly:
  - **Cell** for `vol*Field`;
  - **Face (internalField)** for `surface*Field`;
  - **Point** for `point*Field`.
- `point*Field` values are rendered directly on the actual mesh vertices used by each boundary triangle.
- `surface*Field internalField` values are rendered on the actual internal mesh faces. Internal polygonal faces are triangulated for WebGL while retaining the exact source face identity.
- At run #297, the external boundary still remained neutral/translucent because explicit `boundaryField` patch values were not yet mapped. This limitation was subsequently closed and validated in run #310 (see the later surfaceField boundary-patch section); FoamLens never substituted owner-cell values or fabricated boundary-face data.
- Association-specific size checks are enforced against:
  - cell count for volume fields;
  - internal-face count for surface fields;
  - point count for point fields.
- A mismatch produces an explicit field/mesh association-count error.

### Interior analysis and vectors
- Interior Slice and Iso-surface remain explicitly cell-centred-volume operations.
- Selecting a Face or Point field disables/clears those controls rather than silently coercing the data to cells.
- Iso-surface code contains its own independent volume-association guard so programmatic calls cannot bypass the UI restriction.
- Vector glyphs and streamlines remain based on a `volVectorField`; Face/Point vector fields are available for direct coloring/components but are not silently used as cell-centred streamline input.

### Association-aware 3D Probe
- Volume-field boundary picks retain exact owner-cell semantics.
- Point-field boundary picks interpolate the actual point values barycentrically on the hit triangle.
- Surface-field picks ray-cast against the rendered internal-face triangles and return the exact internal face id/value.
- Probe readout reports the field association and the appropriate element identity instead of always presenting every hit as a cell.

### Regression and validation
- Extended the existing Field View and 3D Probe regression suites rather than creating redundant parallel test harnesses.
- Added checks for:
  - direct point-vertex coloring;
  - internal-face triangulation and preserved face identity;
  - Cell / Face / Point selector wiring;
  - association-specific element counts;
  - exact internal-face probe ids;
  - explicit prevention of Face/Point → Cell coercion.
- Run #294 exposed only an overly strict test tolerance on `Float32Array` values (`0.10000000149` vs `0.1`); production rendering was not the failing logic.
- Run #296 exposed only a stale test token from an intermediate helper signature; the final architecture intentionally preserves `fvFieldGroups(..., storage='volume')` as the default contract and requests `'any'` only where the main Field View selector needs all associations.
- **GitHub Actions run #297: SUCCESS** at head `3eb42874d6d3e45c8101024c038e69db0f0bf617`.
  - Real QuickCup regression: success.
  - Field View association regression: success.
  - Dynamic mesh regression: success.
  - Iso-surface regression: success.
  - Association-aware 3D Probe regression: success.
  - Strict 3D difference regression: success.
  - All existing scientific/UI suites: success.
  - Portable EXE build + smoke: success.
  - Installer build + installed-app smoke: success.
  - Windows artifact upload: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11077332065`, 135,204,904 bytes).
- No GitHub Release was published from the hotfix/development branch.


## 2026-09-30 — Explicit surfaceField boundary-patch rendering

### Boundary topology and values
- Added native and fallback parsing of `polyMesh/boundary` patch topology.
- Mesh results now preserve patch name/type plus exact `startFace` / `nFaces` ranges and boundary-triangle face identities.
- Native ASCII OpenFOAM field parsing now preserves explicit `boundaryField` patch values after parsing `internalField`.
- Supported explicit patch payloads:
  - uniform scalar/vector values;
  - nonuniform scalar/vector lists with strict count validation.
- Patches without an explicit numeric `value` remain unavailable; FoamLens does not substitute owner-cell values or invent patch data.

### Field View
- `surface*Field` now renders:
  - real `internalField` values on internal faces; and
  - explicit patch values on the exact boundary faces defined by `polyMesh/boundary`.
- Missing/symbolic patch values remain neutral context.
- Display range includes explicit boundary values when present.
- Field association readout reports boundary coverage as explicit faces / total boundary faces.
- 3D Probe can resolve an explicitly rendered boundary face and preserve its global face identity / patch association.
- Native Desktop payloads are preferred; ASCII text parsing remains available as fallback.

### Validation
- Dedicated regression: `desktop/tests/surface-boundary.test.cjs`.
- Tests cover exact patch ranges, uniform/nonuniform scalar/vector values, magnitude/components, strict list-count rejection, symbolic/missing values, native payload preservation, fallback parsing and probe/render wiring.
- **GitHub Actions run #310: SUCCESS** at head `ecb5f124ad42071752b1e0bf767193cb89297248`.
- Real QuickCup regression: success.
- All Field View / dynamic mesh / slice / iso / probe / difference / association regressions: success.
- All scientific/UI regressions: success.
- Portable EXE build + smoke: success.
- Installer build + installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11077418978`, 135,226,247 bytes).
- No GitHub Release was published from the candidate branch.


## 2026-09-30 — pointField interior Slice / Iso reconstruction

### Association semantics
- Interior Slice and Iso-surface now support both:
  - cell-centred `vol*Field` data; and
  - point-associated `point*Field` data.
- Point-associated reconstruction preserves the actual OpenFOAM point values at mesh vertices.
- Each cell receives only an auxiliary centre value needed for the existing cell-centre tetrahedralization:
  - primary method: 3D affine least-squares reconstruction from the cell's real point values;
  - fallback: inverse-distance weighting only when the local point geometry is rank-deficient / cannot support the affine solve.
- Face-associated `surface*Field` data remains excluded from Interior Slice / Iso; FoamLens does not silently reconstruct face data into a volumetric field.

### Analytic regression
- Added `desktop/tests/point-interior.test.cjs`.
- Synthetic tetrahedron with exact linear point field `phi = x` verifies:
  - reconstructed cell-centre value = 0.25;
  - Slice at `x = 0.5` lies exactly on that plane and interpolates `phi = 0.5`;
  - Slice cross-sectional area = 0.125;
  - Iso-surface `phi = 0.5` reconstructs the same cross-section with area = 0.125.
- Updated the older Field View association contract so Point is explicitly supported for interior reconstruction while Face remains distinct.

### Validation
- **GitHub Actions run #315: SUCCESS** at head `8326ccf3c45d4c0762e6ff9eaaec5b62e7ce9302`.
- Point-interior regression: success.
- Field View / dynamic mesh / slice / iso / probe / explicit boundary / strict 3D difference regressions: success.
- Real QuickCup regression: success.
- All scientific/UI regressions: success.
- Portable EXE build + smoke: success.
- Installer build + installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (artifact id `11077801222`, 135,228,265 bytes).
- No GitHub Release was published from the candidate branch.


## 2026-09-30 — Decomposed surfaceField rendering

- Extended decomposed Field View to surface*Field internal faces and explicit physical boundary patches.
- Internal values are aligned by explicit processor internal-face ranges; missing/extra partitions and count mismatches remain rejected.
- Processor-local physical boundary faces are translated to exact global composite face ids.
- Artificial processor interface patches remain topology-only and are excluded from physical rendering/coverage.
- Run #330 reached the new product checks but failed on a test-only source-file assertion.
- The assertion was corrected without changing product logic.
- **Run #331: SUCCESS** at head `0c86da6b5a7ef0ff125c0d14bcd13aabf720fb09`.
- Real QuickCup regression, decomposed Field View, surface-boundary, dynamic mesh, Slice, Iso, 3D Probe, strict 3D difference, all scientific/UI suites, portable smoke, installer and installed-app smoke: success.
- Artifact: `FoamLens-Windows-v1.4.1` (id `11079714552`, 135239220 bytes).
- No GitHub Release was published from this branch.


## 2026-09-30 — v1.4.1 candidate freeze after decomposed Field View completion

### Requested workflow/UX closure
- Smart Import groups detected cases by version and supports group select/deselect while preserving individual case selection.
- The large case-management card is moved to the end of the sidebar at runtime and defaults collapsed.
- Sidebar cards are individually collapsible/expandable with persistent state.
- Time-Series Focus supports two simultaneous variables with independent left/right Y axes.
- Field View remains discoverable even when 3D prerequisites are missing and is directly accessible from Overview.

### Thesis/post-processing closure
- Formal linear-solver vs PIMPLE/nonlinear convergence audit.
- Automatic momentum-mechanism audit.
- Automatic OpenFOAM energy audit with source provenance and closure checks.
- Simulation-vs-experiment validation with RMSE/MAE/bias and separate phase evidence.
- Association-aware Cell / Face / Point Field View.
- Interior Slice and Iso reconstruction for volume and point fields.
- Vector glyphs, streamlines, 3D probe/picking, synchronized comparison and strict signed difference fields.
- ASCII + native binary polyMesh.
- Dynamic/time-varying mesh playback.
- Processor-decomposed volume, point and surface fields with explicit matching processor mesh states.
- Physical surfaceField boundary patches are mapped to composite global faces; artificial processor-interface patches are excluded from physical rendering and coverage.

### Final product-code validation
- Latest product-code validation: **GitHub Actions run #331 — SUCCESS**.
- Tested product-code head: `0c86da6b5a7ef0ff125c0d14bcd13aabf720fb09`.
- Run #331 artifact: `FoamLens-Windows-v1.4.1`.
- Artifact id: `11079714552`.
- Artifact size: 135,239,220 bytes.
- Real QuickCup regression: success.
- Decomposed Field View + surface-boundary regression: success.
- Dynamic mesh / Slice / Iso / 3D Probe / strict 3D difference regressions: success.
- All scientific/UI regressions: success.
- Portable EXE smoke: success.
- Installer build + installed-app smoke: success.

### Candidate state
- Commits after the tested product-code head through the current documentation reconciliation are documentation-only.
- No v1.4.1 GitHub Release has been published from this candidate branch.
- Remaining boundaries are explicit/non-blocking rather than missing requested features:
  - browser fallback polyMesh remains ASCII-only while Desktop native supports binary;
  - streamlines and reconstructed Slice/Iso algorithms are documented FoamLens approximations and are not claimed bit-identical to ParaView/VTK;
  - face-associated surfaceField data is not silently converted into a volumetric field for Slice/Iso;
  - the QuickCup repository still does not version its actual thesis polyMesh, so the exact thesis mesh cannot be CI-regressed from that repository.


## 2026-09-30 — Real B13 Solver Logs ingestion defect isolated and fixed

### Real-case evidence
- Full reference case branch: `realmichelduarte/QuickCup-Solidification@foamlens-real-fixture-b13`.
- B13 contains 89 log-like files, including `log.foamMultiRun` and native `foamLog` members such as `logs/p_rgh_0`, `logs/h_0`, and `logs/CourantMax_0`.
- Real `foamLog` time tokens are written with a unit suffix, for example `0.001s` and `0.002s`.

### Root cause
- The JavaScript parser already accepted a leading numeric prefix from tokens such as `0.001s`.
- The Windows native batch parser used `double.TryParse(...)` on the complete token, so `0.001s` was rejected.
- Native parsing therefore returned empty time/value arrays; `solverLogSeriesFromParsed` correctly refused to create zero-length series, leaving the Solver Logs UI at 0 despite the files being present.

### Structural fix
- Branch: `fix/v1.4.2-real-case-ingestion`.
- Commit: `46de7e60b27c410e6c49b9f411fdce5e95b1d049`.
- Native `ParseFoamLogAsync` now uses the same leading-number grammar as the browser parser.
- Added a native executable smoke regression that parses a temporary real-format sample:
  - `0.001s\t0.0062232`
  - `0.002s\t0.0207126`
- The regression validates both parsed time and value arrays and fails the Windows smoke test if suffix handling regresses.

### Validation
- GitHub Actions run #333: **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Portable Windows executable smoke: **SUCCESS**.
- Installer build and installed-app smoke: **SUCCESS**.
- GitHub Release publication: **SKIPPED** on the fix branch; no release was duplicated.


## 2026-09-30 — Complete B13 real-case ingestion and UX closure

### Real B13 3D Field View
- Full fixture: `realmichelduarte/QuickCup-Solidification@foamlens-real-fixture-b13`.
- B13 exposes a default/root `constant/polyMesh` plus complete named-region meshes for `metal` and `mold`.
- Its transient scalar/vector fields are associated with named regions, especially `metal` and `mold`.
- Root cause of `3D data unavailable`: Field View previously populated the region selector from every complete mesh and selected the first one. The empty/default mesh region sorted before `metal`/`mold`, so Field View selected a mesh-only region even though the case was globally 3D-capable.
- Structural fix: `fvReadyRegions(caseObj)` is now the shared source of truth for 3D-ready regions. Region selection prefers regions with a complete mesh and compatible scalar/vector field association at a valid mesh time.
- B13 therefore exposes `metal` and `mold` as ready regions instead of opening on the mesh-only default region.
- Product commit: `7062d783a1908bf6c5d274df7d1a1ebc93a033c7`.
- Regression commit: `d815ca59288522e7b3e283103f8908fc6fb082ad`.

### Complete B13 regression fixture
- CI QuickCup fixture checkout now uses branch `foamlens-real-fixture-b13` instead of the older repository `main` fixture state.
- The real integration test explicitly validates complete `metal`/`mold` meshes, `metal/T`, `metal/U`, `mold/T`, and Field View readiness.
- CI fixture commit: `68714a15646346592288507ec122b75d194fa0fe`.
- Real B13 regression passed in runs #335 and #343.

### Time-Series Focus variable-selection regression
- Root cause: the dual-variable extension inserted an empty `All variables` option into Variable 1 and reused the original autoinit/empty-state semantics. Refresh/reset/show-all actions could therefore leave the primary selector empty and disable Variable 2.
- Structural fix:
  - Variable 1 now contains only real detected variables.
  - `tsdPrimaryChoice` preserves an available selection or selects the first real variable.
  - Variable 2 remains optional and excludes the selected primary variable.
  - `Show all variables` is now an explicit button mode rather than an empty primary selection.
  - The button visibly reports the show-all state, and selecting a real primary/secondary variable exits that mode.
- Product commits:
  - `c506df4d45dc25f3f5425f5fd4c3ddf7b004f5f3`
  - `a5e6e3c13146a2aebb6182d65d84ba3dea81f862`
- Regression commits:
  - `b8a66722858f3ff90e8cbeea45e424fe61262a74`
  - `a404e45f4cc427ea7c125cab20dedad16a8082e7`

### Global sidebar toggle / scrollbar collision
- Root cause: the expanded-state toggle was centered directly on the sidebar boundary with `left: calc(var(--sidebar-w) - 17px)`, overlapping the scroll/resize rail.
- Structural fix:
  - Expanded toggle moved into the sidebar header area with a fixed gap from the right boundary.
  - Brand area reserves space for the control.
  - Collapsed-state fixed reopen control remains reachable at the left edge.
- Product commit: `13b02bb1ad7d467bece21e4b8b1204af13a7a8d0`.
- Regression commit: `d4595d92da7f835e9e1369eef95faa06ead21d31`.

### Final validation
- GitHub Actions run #343: **SUCCESS**.
- Complete B13 real OpenFOAM integration regression: **SUCCESS**.
- 3D Field View regression: **SUCCESS**.
- Collapsible/global sidebar regression: **SUCCESS**.
- Dual-variable Time-Series Focus regression: **SUCCESS**.
- Portable Windows executable smoke: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed application smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**. No release was created or replaced.


## 2026-09-30 — FoamLens Desktop v1.4.2 development build validated

### Version identity
- Current published Desktop release remains **v1.4.1**.
- Fix branch build identity advanced to **v1.4.2** without creating a release.
- Desktop project, assembly/file versions, isolated runtime bundle path, Field View visible build identity, root README, Desktop README and version-consistency regression were aligned.
- Version bump commit: `d10fa4485c1215d266c88e4f3c54e5209896fb73`.
- Desktop README alignment: `2043bf78164db3fe60d00d932b0629b4253bd3f1`.
- Version-test alignment: `3be75c9dc02760e1de77c9706491502425011626`.

### Final validation
- GitHub Actions run #346: **SUCCESS**.
- Complete B13 real OpenFOAM integration regression: **SUCCESS**.
- Native Solver Logs suffix parsing regression: **SUCCESS**.
- 3D Field View + ready-region selection regression: **SUCCESS**.
- Dual-variable Time-Series Focus regression: **SUCCESS**.
- Sidebar/scrollbar regression: **SUCCESS**.
- Portable Windows executable smoke: **SUCCESS**.
- Installer build and installed-app smoke: **SUCCESS**.
- Artifact upload: **SUCCESS**.
- Artifact: `FoamLens-Windows-v1.4.2`.
- Artifact id: `11084015589`.
- GitHub Release publication: **SKIPPED**. No v1.4.2 release or tag was created.


## 2026-09-30 — Global actionable diagnostics + full test-suite audit (v1.4.2 development)

### User-facing diagnostic contract
- FoamLens now treats error/incompatibility reporting as an application-wide contract rather than a per-panel convenience.
- Interactive failures are routed through the shared `flIssueDescriptor / flSetIssue / flClearIssue` system where applicable.
- Actionable diagnostics expose:
  - **Problem** — what operation/input is invalid or unavailable.
  - **Cause** — the detected technical reason/evidence.
  - **Try / Qué cambiar** — the next concrete corrective action.
  - Context when known: analysis/view, field, region, physical time, component, source path and expected input.
- `flSetIssue` also exposes structured metadata on the rendered status element:
  - `data-issue-code`
  - `data-issue-problem`
  - `data-issue-cause`
  - `data-issue-action`
  - corrective action in the element title.
- The diagnostic regression now executes `flSetIssue` / `flClearIssue` against a DOM-like element instead of only checking source strings.

### Analysis/capability visibility
- Flow Analysis, Thermal Analysis, Solidification / Remelting and Physical Analysis no longer disappear merely because their required source data are missing.
- They remain visible and report `analysis-source-missing` with the required input.
- Existing global capability tools (Temporal Alignment, Numerical Performance, Generic Vector Fields) remain visible and diagnostic when unavailable.
- This prevents “missing capability” from being mistaken for “feature does not exist”.

### Silent user actions removed
Previously silent/no-op paths were replaced with actionable diagnostics for:
- Difference Plot selection / missing comparable pair / missing temporal or spatial overlap.
- Smart Import with no selected cases.
- Watch Run read/monitor failures.
- Solver-log playback with insufficient times or sub-iterations.
- Phase Front calculation/export without compatible profiles/results.
- PNG, SVG and CSV export with no visible compatible data.
- Missing Flow/Thermal/Solidification analysis result before export.
- Coupling Audit without case/residual evidence or without enough samples.
- Generic Vector Magnitude refresh failures.
- Iso-surface invalid association, invalid numeric iso value and out-of-range iso value.

### Real B13 Phase/Momentum regression
- Reference fixture: `realmichelduarte/QuickCup-Solidification@foamlens-real-fixture-b13`.
- Real file `B13_prghPressure_airGapOF14/0/metal/alphat` is an ASCII `volScalarField` with `internalField uniform 0;`.
- The real-case regression now verifies:
  - B13 `alphat` remains in the volume-field inventory.
  - Its source-file reference is preserved.
  - The parser accepts it as a supported uniform scalar.
  - `Scalar value` resolves to a finite zero value instead of “No compatible values”.
  - statistics remain finite and report min/max/mean/std = 0.
- Uniform fields with no expanded mesh-cell count no longer pretend that the single stored uniform value means “one physical cell”; the UI explicitly reports that the mesh cell count was not expanded.

### Native field-routing finding
- Desktop now routes every native-backed OpenFOAM field through the native field parser first, regardless of file size; small fields are no longer excluded by the former >4 MB routing threshold.
- Browser/JS fallback remains available when native parsing itself fails.

### Binary field limitation corrected
- **Binary OpenFOAM field payloads remain explicitly unsupported by the field-analysis parser at this stage.**
- Binary `polyMesh` support does not imply binary field-value support.
- An earlier diagnostic incorrectly suggested that using the Desktop/native reader would solve `binary-format`; this was corrected.
- The actionable remedy now accurately tells the user to use/produce an ASCII field for that field/time (and reload it) until binary field-value decoding is implemented.
- Regression prevents reintroducing the false “native routing failed” instruction.

### Iso-surface / pointField diagnostic reconciliation
- Face-associated surface fields remain intentionally excluded from volumetric iso-surface reconstruction.
- Iso-surface now reports `iso-surface-association-incompatible` and directs the user to a volume/cell or point scalar field.
- Invalid and out-of-range iso values receive dedicated corrective guidance.
- pointField interior Slice/Iso reconstruction remains covered numerically.
- Two regressions still expected the old explanatory sentence after the product moved to structured diagnostics; both tests were updated to assert the stronger actionable contract instead of restoring obsolete wording.

### Coupling Audit / Vector Fields
- Coupling Audit now explains when no case/root residual evidence exists and when the loaded evidence is insufficient.
- Generic Vector Fields exposes missing X/Y/Z groups, invalid selection/alignment and post-creation refresh failures to the user instead of relying only on console warnings.

### Test-suite audit findings
- Current suite: **50 `desktop/tests/*.test.cjs` files**.
- A new suite-manifest regression enumerates every test file and every workflow test command and requires:
  - every test file to execute exactly once,
  - no test file to be omitted,
  - no duplicate workflow execution,
  - no workflow reference to a nonexistent test.
- This closes the previously observed duplicated Flow Analysis execution and guards against future hidden/unexecuted test files.
- Audit found that several older UI/wiring tests relied heavily on `source.includes(...)`. Those checks remain useful for structural contracts, but critical runtime behavior is now additionally covered by:
  - real B13 integration,
  - executed parser/analysis functions,
  - executed global diagnostic rendering,
  - native portable smoke,
  - installed-app smoke.
- Intermediate CI failures during this audit exposed stale test expectations rather than product regressions; the stale expectations were reconciled only after verifying the newer behavior.

### Final validation
- Tested product head: `4046e498627b5e6d14cc4160f056ee35d6fa7515`.
- GitHub Actions run **#385 — SUCCESS**.
- Complete B13 real OpenFOAM regression: **SUCCESS**.
- Real B13 `alphat` Phase/Momentum parsing/statistics regression: **SUCCESS**.
- 3D Field View regression: **SUCCESS**.
- pointField interior Slice/Iso regression: **SUCCESS**.
- Global actionable diagnostics regression: **SUCCESS**.
- CI suite manifest (50 tests, exactly once each): **SUCCESS**.
- Portable Windows executable smoke: **SUCCESS**.
- Installer build + installed-app smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**. No release/tag was created or replaced.


## 2026-09-30 — FoamLens Desktop v1.4.2 published

### Publication
- GitHub Release: **FoamLens v1.4.2**.
- Tag: `v1.4.2`.
- Type: **normal release** (not draft, not prerelease).
- Published: **2026-09-30 09:25:48 UTC**.
- Release/tag commit: `7d4a14c1b4238d0c87dd4276219357d9bff6ebdc`.
- The release commit's parent is the fully tested product head `4046e498627b5e6d14cc4160f056ee35d6fa7515`; the child commit is documentation-only.

### Published Windows assets
- `FoamLens-Portable-v1.4.2.exe` — 72,975,495 bytes.
- `FoamLens-Portable-v1.4.2.exe.sha256` — 96 bytes.
- `FoamLens-Setup-v1.4.2.exe` — 67,864,788 bytes.

### Release validation basis
- GitHub Actions run **#385 — SUCCESS** on the tested product head.
- Complete real B13 OpenFOAM regression: **SUCCESS**.
- Real B13 `alphat` Phase/Momentum parsing/statistics: **SUCCESS**.
- Global actionable diagnostics contract: **SUCCESS**.
- 50-test CI manifest, each test exactly once: **SUCCESS**.
- 3D Field View, pointField Slice/Iso, Solver Logs, portable EXE smoke, installer build and installed-app smoke: **SUCCESS**.

### Post-publication rule
- The `v1.4.2` tag is immutable for this release and is not moved by later documentation-only commits.
- Future product changes must advance to a new version rather than replacing the published v1.4.2 binary assets.


## 2026-09-30 — FoamLens Desktop v1.4.3 Field View / performance development candidate

### User-observed defects and requirements
- Real v1.4.2 Field View testing exposed several usability and visualization issues:
  - thin rectangular/vertical/horizontal lines could cross the application UI;
  - 3D navigation lacked explicit orbit/pan/zoom and standard-view controls;
  - no interactive XYZ orientation gizmo was available;
  - the temperature legend could display visually indistinguishable values such as `1500 / 1500 / 1500` even when the underlying range was nonzero;
  - changing physical time could make visual controls feel blocked while a native field was being parsed;
  - temporal navigation needed cache/prefetch rather than repeated cold reads;
  - synchronized 3D analysis needed independent case/region/field/component selections and more than two simultaneous views;
  - the synchronized 3D layout needed video export.

### Cross-application canvas overlay root cause
- The base frontend applied `canvas{position:absolute;inset:0;width:100%;height:100%}` globally.
- Any analysis or 3D canvas that did not explicitly override that rule could therefore be positioned against the wrong containing block and visually cross unrelated UI, including the sidebar.
- The misleading `Physical time [s]` text seen in the overlay came from a 2D plot canvas, not from a Field View control.
- Structural fix: absolute full-area positioning is now scoped only to the primary 2D chart canvas:
  - `.chartwrap > canvas#canvas{position:absolute;inset:0;width:100%;height:100%}`
- Product commit: `e42ddcf112be2409a4ea75a6ab3a152a7be939b6`.

### Non-blocking native OpenFOAM field parsing
- Async file reads alone did not keep Field View responsive because CPU-heavy parsing resumed on the WinForms/WebView UI synchronization context.
- `HandleOpenFoamFieldAsync` now dispatches parsing and ASCII boundary decoding through a cancellable `Task.Run` worker and uses `ConfigureAwait(false)` inside that worker.
- Camera, opacity and other visual controls can therefore continue receiving UI events while a new field timestep is parsed.
- Regression explicitly requires the worker dispatch and cancellation token.
- Product commit: `5e9a50325372b1223ad6d754fbde269e53323061`.

### 3D navigation and orientation
- Field View now exposes explicit:
  - Orbit;
  - Pan;
  - Zoom;
  - Fit;
  - Reset;
  - Front / Back / Left / Right / Top / Bottom / Isometric views.
- An interactive XYZ gizmo is rendered inside the viewport, follows camera orientation and allows X/Y/Z click-to-view navigation.
- Middle/right drag remains a pan fallback; wheel zoom and double-click Fit are supported.
- Product commit: `be886d64c0bd4a2eb213f5651841660d2d160228`.
- Navigation regression: `feb046533ab9e21f16bacf5ffc4a34e60b67813b`.

### Intelligent scientific color ranges
- The former single `Lock color range` control was replaced by explicit modes:
  - Smart / current frame;
  - Global / all physical times;
  - Manual.
- Legend/statistics now expose Min, Max, mean and Δ.
- Numeric formatting increases precision automatically when a small field span sits on top of a large absolute value.
- Numerically uniform fields are represented explicitly as a uniform field rather than a misleading full gradient.
- Slice and iso-surface rendering use the same selected scientific range contract as the main surface.
- Product commits:
  - `b745377468b2fe97046dc8e248ae6924dc086036`
  - `b4a33c1f2b21bcc1c4f1083be37e2389bab9390f`
  - `bef20ee832df22311e8b8a87d974e8d3e4cb5292`.

### One bounded field cache + temporal prefetch
- Audit found that the base frontend already retained parsed fields in `pmFieldCache`, but that cache had no memory bound.
- A second Field View-only retention cache would have made a visible 512 MB budget misleading, so the architecture was consolidated instead.
- The shared OpenFOAM field cache is now bounded and LRU-evicted with:
  - tracked retained bytes;
  - configurable limit (256 MB / 512 MB / 1 GB / 2 GB from Field View);
  - recency touch on reads;
  - explicit trim/stat/clear helpers.
- Field View keeps only in-flight request deduplication and prefetches neighboring frames in the order next, next+1, previous.
- A transient implementation error that made the cache clear helper recursive was detected during the same audit and corrected before the final candidate.
- Product commits:
  - `ff367366ece31fff818c6568cdea56656d6e3e80`
  - correction `aa3ad831d3de6e64bf4aa3720b58514a28bae15f`
  - shared-cache Field View integration `684b18571b41693bc357df607bf54d260708058e`.

### Independent and multi-view 3D analysis
- Synchronized comparison no longer assumes “same field in a second case”.
- View 2 can independently select case, region, field and component; the same case may be selected to compare two different variables.
- Additional synchronized Views 3 and 4 can be added, for up to four simultaneous 3D viewports.
- Physical time and camera orientation remain synchronized; each viewport may represent a different quantity.
- Shared color ranges and strict signed 3D differences are only applied when the two relevant views represent the same field/component/association/dimensions.
- View 2 now uses the same generic field loader as Field View so cell-, point- and internal-face-associated fields are handled according to their real association instead of exposing options that silently required a volume field.
- Strict 3D difference remains deliberately limited to compatible cell-associated volume fields.
- Product commits:
  - independent View 2: `58efbe93db56bfbd571e74b4249f23a81c2d8145`
  - Views 3/4: `0d4eecc16d32d8625a6dd726a68bbc0fcdb04c76`
  - association-aware View 2: `18d476dec12dd41aea944c5640b1848ef358738e`.

### Multi-view animation / video export
- New module: `v14-animation-export.js`.
- Export controls include:
  - start/end physical time;
  - frame step;
  - 24/30/60 FPS;
  - 720p / 1080p / 1440p / 4K;
  - Auto (MP4 when supported), MP4 or WebM.
- Export preloads the requested physical-time frames and calculates an independent global color range for every visible 3D viewport before recording.
- Visible synchronized viewports are composited into one output video with view labels, physical time and range information.
- Video export uses the browser/WebView `MediaRecorder` + canvas `captureStream` capability and falls back to a supported encoded MIME type.
- Product commits:
  - animation export: `84376d18dbf4f00113dde7f8fc954c2a460e73ad`
  - fixed per-view video-range plumbing: `80d378d7b041b6833f1e19b59e2567ec0099fff8`
  - comparison descriptors/ranges: `3fe4410506c0e2dbf632e2fe6fae4d6af6ff4e1f`.
- Boundary: CI validates syntax/wiring and application packaging, but actual user-side codec availability still depends on the installed WebView2 runtime; the exporter reports when the requested encoding is unavailable.

### v1.4.3 development identity / CI
- Desktop project, assembly/file versions, runtime-bundle isolation, Field View identity, frontend export provenance and documentation were aligned to `v1.4.3`.
- Public release remains `v1.4.2`; no `v1.4.3` tag or GitHub Release was created.
- CI branch matching was generalized to `development/**` so current and future development branches receive the full Windows build without publishing.
- Intermediate CI findings were corrected rather than ignored:
  - run #387 exposed stale v1.4.2 version-test expectations;
  - runs #393/#394 exposed the old Field View cache-test expectation after cache consolidation.
- Those were stale regression expectations, not reasons to restore the obsolete implementation.

### Final development-candidate validation
- Tested product head: `f3afd81a31abf02544f334c1179acf5accf0573c`.
- GitHub Actions run **#397 — SUCCESS**.
- Real OpenFOAM QuickCup/B13 regression: **SUCCESS**.
- Frontend JavaScript validation: **SUCCESS**.
- Version consistency: **SUCCESS**.
- Native OpenFOAM field streaming / off-UI-thread regression: **SUCCESS**.
- 3D Field View regression: **SUCCESS**.
- Decomposed Field View regression: **SUCCESS**.
- Iso-surface and 3D probe regressions: **SUCCESS**.
- Strict 3D difference / multi-view regression: **SUCCESS**.
- CI suite manifest: **SUCCESS**.
- Bilingual/overflow audits: **SUCCESS**.
- Portable Windows executable build + smoke: **SUCCESS**.
- Installer build + installed-application smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- Artifact: `FoamLens-Windows-v1.4.3`.
- Artifact id: `11091020217`.
- Artifact size: 135,282,594 bytes.
- Artifact digest: `sha256:4e59fbed846d4ef38a367463b460e8a8d4cb67a9addc57ca25c93412ee41d1a6`.
- GitHub Release publication: **SKIPPED**. v1.4.3 remains a development candidate for real user-side visual/video testing.

### Candidate rule
- The validated product head above must remain identifiable even if documentation-only commits follow it.
- Any product-code change after `f3afd81a31abf02544f334c1179acf5accf0573c` requires a new full CI candidate before it is treated as the v1.4.3 test build.


## 2026-09-30 — v1.4.3 packaged-runtime smoke strengthened

### Why the runtime smoke was expanded
- The earlier v1.4.3 candidate (#397) proved product regressions, B13 integration, packaging and installer startup, but the Windows smoke only verified that Field View mounted.
- New runtime checks now execute inside the packaged WebView2 application rather than only inspecting source strings.

### Runtime 3D UI checks
- The packaged EXE now verifies at runtime that these controls/APIs actually mount:
  - Orbit / Pan / Zoom / Fit / Reset;
  - XYZ orientation gizmo;
  - Current / Global / Manual color-range modes;
  - comparison controls;
  - animation/video panel.
- The smoke programmatically presses `+ Add 3D view` twice and verifies synchronized Views 3 and 4 create their viewport, canvas and controls without duplicate DOM IDs.
- It verifies the original 2D chart canvas remains `position:absolute`, while the Field View canvas is not globally forced absolute. This directly guards the cross-application canvas-overlay defect.
- It invokes standard camera/pan/orbit UI controls inside the real WebView2 runtime.
- Run #399 confirmed this complete 3D runtime UI block passed in the packaged EXE.

### Real WebView2 video primitive smoke
- Initial run #399 failed after the 3D checks because the test harness returned an unresolved JavaScript Promise directly through `ExecuteScriptAsync`; WebView2 serialized the Promise object as `{}`.
- This was a smoke-harness defect, not evidence that video encoding failed.
- The harness was corrected to:
  - launch the async recorder inside WebView2;
  - store the resolved result in `window.__foamLensVideoSmokeResult`;
  - have C# poll that result with an explicit 8-second deadline;
  - require a non-empty encoded Blob.
- The smoke exercises the same browser primitives used by FoamLens export: `HTMLCanvasElement.captureStream` + `MediaRecorder`, with MP4/WebM capability negotiation.
- Product behavior was not weakened to make the test pass.

### New validated candidate
- Tested head: `c56e5e951f512b696f5a73cd8920be742bca33f4`.
- GitHub Actions run **#401 — SUCCESS**.
- Real QuickCup/B13 regression job: **SUCCESS**.
- Full Windows regression suite: **SUCCESS**.
- Packaged portable EXE runtime smoke: **SUCCESS**, including:
  - v1.4.3 3D controls/APIs;
  - View 3 + View 4 runtime creation;
  - canvas layout isolation;
  - scientific color-range modes;
  - actual WebView2 canvas-video encoding producing a non-empty Blob.
- Installer build: **SUCCESS**.
- Installed-app runtime smoke: **SUCCESS**.
- Artifact upload: **SUCCESS**.
- Artifact: `FoamLens-Windows-v1.4.3`.
- Artifact id: `11091436790`.
- Artifact size: 135,289,646 bytes.
- Artifact digest: `sha256:dc64e7ae95b975f651f5efac2df062b56d16cfd36a4d00696f4cfe7300d95582`.
- GitHub Release publication remains **SKIPPED**; v1.4.2 is still the public stable release.

### Important limitation still being closed
- B13 is currently validated through the dedicated real OpenFOAM integration job, while the packaged Windows smoke uses mounted UI plus a synthetic recording canvas.
- The next CI hardening target is loading the private B13 fixture into the packaged WebView2 application during smoke, if this can be done through a smoke-only bridge without introducing fixture-specific behavior into the product UI or scientific logic.


## 2026-09-30 — B13 rendered inside packaged Windows FoamLens

### Why a second real-case path was needed
- The existing QuickCup integration job already validated the real B13 files on Linux, but it did not prove that the packaged Windows application could traverse the same Smart Import -> case metadata -> Field View -> native field/mesh bridge -> WebGL path.
- A smoke-only, fixture-agnostic runtime helper was therefore injected only when the executable starts with `--smoke-test`.
- Normal FoamLens runs do not expose this helper and contain no B13-specific scientific logic.

### Smoke-only packaged real-case path
- The runtime helper receives native file references for any OpenFOAM case and uses the real FoamLens functions:
  - `runProjectScan(files)`;
  - Smart Import candidate creation;
  - `importSelectedAsCases()`;
  - Data / Field View navigation;
  - normal region/field selectors;
  - `fvLoadSelection()`;
  - normal native mesh/field parsing and WebGL rendering.
- C# then requires the rendered frame to report:
  - a 3D-ready case;
  - nonzero mesh cells;
  - nonzero field values;
  - a finite field range;
  - nonzero rendered surface vertices;
  - an active WebGL context;
  - `gl.getError() == 0`;
  - the requested region/field when the smoke environment specifies them.
- CI requests `region=metal` and `field=T`; those names exist only in workflow fixture configuration, not in FoamLens product selection logic.
- Product/runtime-helper commit: `b60948f8bdae626bb77cca38c2e6c9d11189c880`.

### Windows path incompatibility discovered
- A direct Windows checkout of QuickCup failed before FoamLens could start because OpenFOAM output contains filenames legal on Linux but impossible on NTFS, notably `phaseChangeSource:alpha1`.
- This is not confined to an unrelated case: B13 itself contains `phaseChangeSource:alpha1` at many physical times.
- QuickCup/thesis files were not renamed or modified.

### Windows-safe real fixture staging
- The Linux real-fixture job now creates a temporary Windows-safe B13 runtime copy.
- It omits only path components that Windows cannot represent (invalid NTFS characters, trailing dot/space, reserved device names) and rejects case-insensitive path collisions.
- Required inputs are asserted after staging, including:
  - `constant/metal/polyMesh/points`;
  - `constant/metal/polyMesh/faces`;
  - `constant/metal/polyMesh/owner`;
  - `0/metal/T`.
- Run #407 staging result:
  - **4,584 files copied byte-for-byte**;
  - **101 NTFS-impossible paths omitted**;
  - omitted examples are the `phaseChangeSource:alpha1` field at successive physical times.
- The staged B13 artifact is uploaded from Linux and downloaded by Windows; Windows no longer git-checks out the private QuickCup repository.
- CI staging commit: `487395afecceeea6962afcd5a1cf329d242f1b0b`.
- Final extracted-path correction for portable and installed smoke: `a407131baa9a8b837a55fccb0c1fec8bfb434f52`.

### Fully validated v1.4.3 candidate
- Tested product/CI head: `a407131baa9a8b837a55fccb0c1fec8bfb434f52`.
- GitHub Actions run **#407 — SUCCESS**.
- Linux real QuickCup/B13 integration: **SUCCESS**.
- Windows-safe B13 fixture preparation/upload/download: **SUCCESS**.
- Full Windows scientific/UI regression suite: **SUCCESS**.
- Portable EXE build: **SUCCESS**.
- Portable packaged-runtime smoke: **SUCCESS**, including:
  - runtime multi-view controls;
  - View 3/4 creation;
  - canvas isolation;
  - WebView2 video encoding;
  - real Smart Import of staged B13;
  - real `metal/T` Field View load;
  - nonzero mesh/field/render geometry;
  - finite field range;
  - WebGL context with zero GL error.
- Installer build: **SUCCESS**.
- Installed-app smoke: **SUCCESS**, repeating the same real B13 packaged-runtime path.
- Final Windows artifact: `FoamLens-Windows-v1.4.3`.
- Artifact id: `11092386284`.
- Artifact size: 135,252,937 bytes.
- Artifact digest: `sha256:92463f2d32b49db87d36a6f1d86e1cf71dadf118db70646edcbb6b3ceafa72f8`.
- Temporary staged fixture artifact: `QuickCup-B13-Windows-runtime`, artifact id `11091897433`, one-day retention.
- GitHub Release publication remains **SKIPPED**. Public stable remains v1.4.2.

### Candidate rule
- `a407131baa9a8b837a55fccb0c1fec8bfb434f52` is now the strongest validated v1.4.3 product candidate.
- Any product-code or workflow behavior change after that head requires a new full validation run before replacing it as the candidate.


## 2026-09-30 — v1.4.3 late-time thermal visualization closed on real B13 packaged runtime

### Why this check was added
- User testing of v1.4.2 showed a Field View legend of `1500 / 1500 / 1500` even around `t = 9.8 s`, although the real simulation was known to have thermal evolution.
- Direct inspection of the B13 OpenFOAM fixture established:
  - `t = 0 s`: `internalField uniform 1500`;
  - `t = 9.8 s`: 6400 cell values, min `1417.57 K`, max `1481.90 K`, span `64.33 K`;
  - `t = 9.9 s`: min `1417.56 K`, max `1481.56 K`, span `64.00 K`.
- Therefore a `1500 / 1500 / 1500` legend is correct only for the initial uniform frame and incorrect for the late-time B13 field.

### Smoke contract strengthened
- The smoke-only OpenFOAM import helper can now request a specific physical time.
- The packaged runtime reports:
  - selected physical time;
  - field min/max;
  - field span;
  - rendered legend text;
  - cells/points/value count;
  - WebGL status/error;
  - active 3D plot title/info.
- CI now requests:
  - region: `metal`;
  - field: `T`;
  - physical time: `9.8 s`;
  - minimum acceptable field span: `1 K`.
- Portable and installed application smokes fail if the late B13 frame collapses back to an effectively uniform field.

### Final validation
- Tested head: `dd3348ce268db23ad330573b34aa62e06a035d40`.
- GitHub Actions run **#416 — SUCCESS**.
- Real QuickCup/B13 regression: **SUCCESS**.
- Full Windows regression suite: **SUCCESS**.
- Portable packaged runtime smoke: **SUCCESS**.
- Installed-application runtime smoke: **SUCCESS**.
- WebView2 video primitive smoke:
  - MIME: `video/mp4;codecs=avc1`;
  - encoded blob non-empty.
- Portable B13 runtime evidence at `t = 9.8 s`:
  - case: `B13_prghPressure_airGapOF14`;
  - region: `metal`;
  - field: `T`;
  - association/storage: cell / volume;
  - cells: `6400`;
  - points: `13122`;
  - values: `6400`;
  - min: `1417.57 K`;
  - max: `1481.90 K`;
  - span: `64.33 K`;
  - WebGL error: `0`;
  - surface vertices: `78720`;
  - legend: `T [K] · 1,418 · 1,450 · 1,482 · current · Δ 64`;
  - active header: `3D OpenFOAM Field View · Mesh + transient fields`.
- Installed runtime returned the same numerical and rendering evidence.
- Visual screenshots confirm a visible late-time thermal gradient and no cross-application canvas overlay lines.

### Candidate artifact
- Artifact: `FoamLens-Windows-v1.4.3`.
- Artifact id: `11112882822`.
- Artifact size: `135,326,030 bytes`.
- Artifact digest: `sha256:0c913f1afb2f5e1c970feb6ded50b94acb5e6aa336518de0847a410aded39bb6`.
- Artifact contains:
  - portable EXE;
  - portable SHA-256 file;
  - installer EXE;
  - portable B13 smoke screenshot;
  - installed B13 smoke screenshot;
  - portable runtime evidence log;
  - installed runtime evidence log.
- GitHub Release publication remains **SKIPPED**. Public stable remains v1.4.2 until explicit promotion of v1.4.3.

### Candidate rule
- Any product-code change after `dd3348ce268db23ad330573b34aa62e06a035d40` requires a new full candidate run before promotion.


## 2026-09-30 — FoamLens Desktop v1.4.4 Field Workspace candidate

### Scope closed in this candidate
- Field View is promoted from the Data sub-tabs to a first-class top-level application mode alongside Overview, Data, Analysis, Review and Live.
- The legacy Data `Field View` tab remains hidden in the new workflow; existing routes to `field3d` redirect into the top-level Field workspace.
- Field Workspace supports simultaneous 3D + 2D diagnostics instead of forcing the user to choose one or the other.
- Companion plot options include Spatial Profile, Time Series, Solver Logs or None.
- Spatial Profile can follow the 3D physical time while the 3D renderer remains mounted.
- `+ Add 3D View` is visible in the Field Workspace header.
- Up to four synchronized 3D viewports remain supported.
- Each 3D viewport retains independent case / region / field / component selectors.
- Visible synchronized 3D views remain eligible for the same animation/video export.

### Real 3D Case selector defect
- User testing showed the Case selector could visually change while the renderer stayed bound to the previous case.
- Root cause: the Case `onchange` path called `fvRefreshSelectors(false)`, which discarded the explicit user selection and reselected the active context case.
- The Case selector now routes through `fvHandleCaseChange()`.
- Case switching now invalidates stale frame, prefetch, global-range, mesh, field, vector, streamline, slice and Probe state before rebuilding the selected case.
- The handler preserves the explicitly selected case and verifies that both `fvState.caseId` and `fvCase().id` remain bound to it after loading.

### End-to-end multi-case selector smoke
- The QuickCup fixture branch contains one complete transient 3D runtime fixture (B13); the sibling V12/V13 directories do not contain the full generated 3D payload.
- CI therefore creates distinct smoke case identities backed by the same complete B13 payload. This tests selector/state mechanics without pretending that the incomplete sibling fixtures are complete CFD results.
- Portable and installed runtime smoke both import four 3D-ready case identities.
- The smoke changes the real `#fvCase` select value and dispatches a real bubbling `change` event.
- It waits for `fvState.caseId` and `fvCase().name` to change before continuing.
- Validated transition: `SmokeCase_A -> B13_prghPressure_airGapOF14`.
- Runtime evidence confirms:
  - `caseCount = 4`;
  - `readyCaseCount = 4`;
  - `caseSwitchChanged = true`;
  - switched case ID differs from initial case ID;
  - renderer case ID equals switched case ID;
  - final rendered case is `B13_prghPressure_airGapOF14`.

### Field Workspace runtime evidence
- Portable and installed smoke both confirm:
  - top-level `Field View` navigation is visible;
  - `Field Workspace` is the active application mode;
  - the 3D panel is mounted under `fw3DHost`;
  - Spatial Profile is mounted simultaneously under `fw2DHost`;
  - companion mode is `profile`;
  - `+ Add 3D View` is visible;
  - View 3 and View 4 can mount without duplicate DOM IDs;
  - the main 3D canvas is not affected by the old global absolute-canvas defect.
- Final smoke screenshot visually confirms the split workspace with 3D and Spatial Profile shown at the same time.

### Probe visibility
- Probe now exposes explicit ON/OFF state.
- Disabling Probe clears the WebGL marker rather than only changing the control label/cursor.
- A high-contrast overlay marker/reticle follows the picked point.
- Probe marker size is configurable: S / M / L.
- Runtime rendering updates the overlay position after camera redraws.

### Vector and streamline resolution
- Vectors and Streamlines now have independent collapsible control blocks beneath their ON/OFF toggles.
- Vector resolution options:
  - Adaptive;
  - 150;
  - 300;
  - 600;
  - 1200;
  - 2400 glyphs.
- Glyph size is independently adjustable.
- Vector sampling no longer relies only on a raw every-N-cells stride; it uses the spatial hash to distribute glyph samples across the domain and reports the actual glyph count.
- Synchronized View 2 uses the same vector-resolution and glyph-size controls instead of a hard-coded 280 glyphs.
- Streamline seed density can be raised up to 400 seeds and is independent from vector glyph density.
- Streamline controls remain separated from vector controls.

### Navigation cleanup
- Field View is now part of the base navigation model (`workspace/data/field/analysis/review/live`).
- The Workspace fallback only creates a Field navigation button if the base button is absent.
- Fallback click wiring is added only when that fallback button was actually created, preventing duplicate Field navigation listeners.

### Scientific regression retained
- B13 `metal/T` at `t = 9.8 s` remains the late-time thermal runtime reference.
- Portable and installed smoke both report:
  - 6400 cell values;
  - 13122 mesh points;
  - min `1417.57 K`;
  - max `1481.90 K`;
  - span `64.33 K`;
  - legend `1,418 / 1,450 / 1,482 · current · Δ 64`;
  - WebGL error `0`.
- The video primitive smoke again produced a non-empty MP4/H.264-compatible blob in WebView2.

### Final v1.4.4 candidate validation
- Tested head: `71ce31ed83b50b0c76896b8a5ef7abe7b445f5b0`.
- GitHub Actions run **#452 — SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Full Windows regression suite: **SUCCESS**.
- Field View regression: **SUCCESS**.
- Probe regression: **SUCCESS**.
- 3D comparison/multi-view regression: **SUCCESS**.
- Portable packaged runtime smoke: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed-application runtime smoke: **SUCCESS**.
- Artifact upload: **SUCCESS**.
- Artifact: `FoamLens-Windows-v1.4.4`.
- Artifact id: `11122496658`.
- Artifact size: `135,161,390 bytes`.
- Artifact digest: `sha256:ea4c7a2d0f8453b0e94b6c931c8f90fd7bd893f49a85599897d71a8a1f631654`.
- GitHub Release publication remains **not performed** for v1.4.4 in this development branch.

### Candidate rule
- Any product-code change after `71ce31ed83b50b0c76896b8a5ef7abe7b445f5b0` requires a new full candidate run before promotion.


## 2026-09-30 — FoamLens Desktop v1.4.5 multi-view legend / Probe patch line

### Why v1.4.5 exists
- Public v1.4.4 was already tagged and published from commit `93b04a4c5cac5e591519eb0f49e1939ab85a437c`.
- Subsequent real-user testing of that release exposed two visible multi-view defects:
  - an added 3D viewport could render its field but show no local color scale/legend;
  - Probe could be enabled while the added viewport gave insufficient visual feedback, making it look as if Probe did nothing.
- The v1.4.4 tag/assets are not moved or replaced. These post-release fixes are promoted as v1.4.5.

### Per-viewport scientific legend
- View 2 and dynamically added Views 3/4 now own an independent `fcLegend` element inside their viewport.
- Legend rendering uses the field/component actually selected for that viewport, its dimensions/unit and its active display range.
- Non-uniform fields show min / midpoint / max plus Δ.
- Numerically uniform fields are explicitly labelled uniform instead of drawing a misleading gradient.
- Extra-view upload refreshes the local legend on every field/frame change.
- Comparison View 2 refreshes its legend on synchronized frame loads and visual-range changes.
- The legend is anchored to the viewport itself, so different variables/cases may display different scientifically meaningful scales simultaneously.

### Probe in synchronized / added 3D views
- Probe state is shared with the Field View Probe ON/OFF control, but every comparison viewport now installs its own click picking path.
- View 2 and Views 3/4 perform picking against their own mesh, association and field values rather than reusing the primary view's data.
- Each additional viewport owns a high-contrast `fcProbeMarker` overlay.
- Clicking geometry while Probe is ON stores a viewport-specific probe result, redraws its marker and updates the per-view statistics grid.
- Changing case / region / field / component clears the stale probe for that viewport.
- Probe OFF prevents comparison-view picking and keeps probe markers from being presented as active selections.

### Multi-view continuity retained from v1.4.4 development work
- Field View remains a first-class top-level application mode.
- 3D + Spatial Profile can remain mounted simultaneously.
- `+ Add 3D View` remains visible in Field Workspace.
- Up to four synchronized 3D viewports are supported with independent case / region / field / component.
- Visible synchronized views remain included in the same video export.
- Vector resolution / glyph size and streamline seed density remain independently adjustable.
- Safe 3D case switching continues to invalidate stale case work before binding the renderer to the newly selected case.

### Release discipline
- v1.4.4 remains the immutable historical release containing the behavior seen in the user's screenshot.
- v1.4.5 is the patch release line for the post-v1.4.4 multi-view legend / Probe fixes.
- Public release before promotion: v1.4.4.
- Development identity: v1.4.5 / frontend v51.


### Final v1.4.5 candidate validation
- Tested product head: `6bd6ed194ea5da284a9b14f39a5a67ce112415ee`.
- GitHub Actions run **#485 — SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Windows-safe multi-case runtime fixture preparation/upload/download: **SUCCESS**.
- Full Windows scientific/UI regression suite: **SUCCESS**.
- Field View regression: **SUCCESS**.
- 3D Probe regression: **SUCCESS**.
- 3D comparison / multi-view regression: **SUCCESS**.
- Portable EXE build: **SUCCESS**.
- Portable packaged-runtime smoke: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed-application smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- Development-branch Release publication: **SKIPPED**, as expected.

### Packaged-runtime evidence for the reported v1.4.4 defects
- The packaged WebView2 smoke enables synchronized View 2 through the public UI/runtime API.
- It selects a distinct comparison case and verifies that the selection persists in the actual rendered View 2 descriptor.
- It optionally switches View 2 to a field distinct from the primary viewport.
- It requires the secondary viewport's `#fcLegend` to:
  - be present;
  - not carry the hidden class;
  - have nonzero rendered width/height;
  - contain non-empty scientific legend text.
- It enables the shared Probe control, clicks multiple real positions in the View 2 canvas and requires:
  - a View 2 probe descriptor;
  - a finite selected value;
  - a visible `#fcProbeMarker` with nonzero dimensions;
  - updated selected-value statistics.
- A failure in either the local View 2 legend or the secondary Probe marker makes the packaged smoke fail.

### Candidate artifact
- Artifact: `FoamLens-Windows-v1.4.5`.
- Artifact id: `11130930049`.
- Artifact size: `135,195,504 bytes`.
- Artifact digest: `sha256:8b427192f8e21b9b1118b698880daf8cc54077dd6eeaaae9413a97ff51348ccc`.
- Multi-case runtime fixture artifact: `QuickCup-MultiCase-Windows-runtime`.
- Runtime fixture artifact id: `11129997074`.
- v1.4.4 remains unchanged and historical; promotion target is v1.4.5.


## 2026-10-02 — FoamLens post-v1.4.5 pending roadmap

### Roadmap policy
- This section intentionally records **pending / proposed work**, not completed product behavior.
- An item remains pending until product code, regressions and packaged-runtime evidence exist.
- Completed items should be moved into a dated validation section rather than silently removed from this roadmap.
- Current public release at the time this roadmap was written: **v1.4.5**.

### P0 — Scientific visualization / trust
- **Streamline seeding and integration controls**
  - add explicit seed modes: Plane / Line / Box-Volume / Patch;
  - expose seed density independently from vector glyph density;
  - add Forward / Backward / Both integration direction;
  - expose max integration length, max steps and integration step controls;
  - report actual streamline count and integration-point count;
  - support coloring streamlines by velocity magnitude or another compatible scalar field;
  - validate representative streamline paths against ParaView/VTK before calling the feature thesis-grade.
- **Vector glyph analysis controls**
  - keep Adaptive / fixed glyph-count resolution and glyph-size controls;
  - add normalized-length vs magnitude-proportional arrow modes;
  - allow region/ROI-based glyph sampling;
  - report requested vs actually rendered glyph count;
  - validate spatial sampling against the underlying vector field rather than only visual density.
- **Per-viewport visual independence**
  - allow every 3D viewport to own its own colormap, color-range mode, opacity, vector/streamline visibility, Slice/Iso settings and Probe state when desired;
  - add an explicit Sync visual settings toggle rather than implicitly sharing all visualization controls;
  - retain independent scientific legends for every viewport.
- **Scientific provenance in the viewport**
  - make field association, dimensions/units, physical time, region, case and parser/source provenance visible without opening the catalog;
  - expose when a frame is Exact / Nearest / Interpolated in multi-case synchronized views.

### P0 — Multi-view / case comparison
- **Camera synchronization groups**
  - add Link cameras ON/OFF;
  - allow one viewport to be rotated independently without breaking the others;
  - provide Re-sync camera and Fit all actions.
- **Time synchronization modes per comparison**
  - Exact / Nearest / Interpolated physical-time synchronization;
  - explicit per-view Δt badges when times are not exact;
  - prevent silent index-based equivalence.
- **Generalized 3D difference**
  - choose any two compatible visible views as A and B;
  - support signed difference, absolute difference and percent difference where scientifically valid;
  - keep strict association / dimensions / mesh-compatibility checks.
- **Multi-case matrix workflow**
  - quicker Case A / B / C / D assignment;
  - copy visual settings from one viewport to another;
  - swap views without rebuilding the workspace.

### P1 — 3D + 2D linked analysis
- **Interactive profile definition from the 3D view**
  - draw a line in 3D and immediately generate a Spatial Profile along it;
  - support axis-aligned and arbitrary lines;
  - show the sampled line/plane visibly inside the 3D viewport.
- **Probe-to-profile linking**
  - selecting a 3D Probe should optionally move a cursor/marker on the Spatial Profile;
  - selecting a point on a Spatial Profile should optionally highlight the corresponding 3D location.
- **Synchronized companion plots**
  - keep Spatial Profile / Time Series / Solver Logs simultaneously available beside 3D;
  - make the physical-time link explicit and reversible;
  - allow more than one 2D companion panel when screen space permits.
- **Cross-case profile comparison**
  - overlay profiles from multiple selected 3D cases/fields at the same physical time;
  - display difference / relative difference without extrapolating beyond common support.

### P1 — Animation / video
- **Camera-path / keyframe animation**
  - save camera keyframes and interpolate orbit / pan / zoom through the exported animation.
- **Scientific video overlays**
  - configurable case / field / region / time / legend / Δt labels;
  - optional watermark/provenance and thesis-safe title block.
- **Multi-view video layouts**
  - 1-up / 2-up / 2×2 templates;
  - optional 3D + Spatial Profile composition in the same video;
  - preserve an independent fixed global color range for each viewport across the full recording.
- **Export quality controls**
  - bitrate/quality presets;
  - frame-step and playback-speed controls;
  - explicit codec/fallback reporting for MP4/WebM.

### P1 — Performance / responsiveness
- **Progressive frame rendering**
  - update the visible viewport as soon as its required field is ready instead of waiting for hidden or secondary views.
- **Viewport-aware loading**
  - prioritize active/visible viewports;
  - lazy-load hidden secondary views;
  - cancel stale case/time/field requests aggressively.
- **GPU/resource reuse**
  - reuse mesh and WebGL buffers when only field values change;
  - avoid rebuilding equivalent geometry across synchronized views.
- **Cache telemetry**
  - show hit/miss/prefetch counts in addition to retained MB;
  - expose a clear-cache action;
  - distinguish mesh cache from field cache.
- **Playback prefetch policy**
  - adaptive prefetch depth based on current playback speed and measured parse time.

### P1 — Export / thesis workflow
- **Multi-panel thesis figure export**
  - export 3D + Spatial Profile / comparison views as one high-resolution figure;
  - consistent margins, labels, legends and physical-time caption.
- **Per-view export**
  - export an individual viewport without hiding the others first.
- **Reusable figure presets**
  - save camera, field, range, legend and layout presets for repeatable thesis figures.

### P2 — Workspace / usability
- **Persistent Field Workspace layouts**
  - save and restore viewport count, case/field assignments, companion plots, splitter positions and synchronization settings.
- **Per-view rename / labels**
  - user labels such as Baseline / Pressure BC / Fixed Value for presentations and exports.
- **Visual comparison status bar**
  - compact always-visible summary of linked camera, linked time, active Probe, vector glyph count and streamline count.
- **Keyboard/mouse discoverability**
  - viewport help overlay for orbit / pan / zoom / Probe shortcuts.
- **Resizable multi-view panels**
  - drag splitters between 3D viewports and companion plots instead of fixed equal columns.

### Recommended next implementation order
1. Streamline seeding/integration controls + ParaView validation.
2. Per-viewport visual settings and camera-link toggle.
3. Interactive 3D-defined Spatial Profile.
4. Generalized A/B 3D difference and explicit time-sync modes.
5. Multi-panel thesis/video export.
6. Performance pass with viewport-aware loading and GPU-buffer reuse.

### Already closed before this roadmap
- top-level Field Workspace;
- simultaneous 3D + Spatial Profile workflow;
- visible Add 3D View and up to four synchronized views;
- safe 3D case switching;
- independent added-view legends;
- Probe marker/picking in added 3D views;
- adjustable vector glyph resolution / size;
- adjustable streamline seed density;
- synchronized multi-view video export;
- late-time B13 thermal-range validation;
- packaged portable + installed runtime evidence for v1.4.5.

## 2026-10-03 — v1.4.6 visible-version validation repaired and completed

- Development branch: `development/v1.4.6-visible-version`.
- Product change already present on the branch: persistent visible FoamLens Desktop v1.4.6 identity across the desktop UI/runtime.
- Previous Windows builds on 2026-10-02 failed after the real QuickCup regression had already passed because `desktop/tests/native-performance.test.cjs` still expected the historical runtime-smoke text `FoamLens v1.4.5 3D runtime UI smoke passed` while `Program.cs` correctly emitted the v1.4.6 identity.
- Fix commit: `a80ffd51d7a13c3dfc12e28df863aea6df917d09` — `test: align native runtime smoke with v1.4.6`.
- The fix changed only the stale regression expectation/name/error text; production runtime behavior was not altered.
- GitHub Actions run **#494** (`37104141077`) completed **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Native background progress/cancellation regression: **SUCCESS**; this was the step that had blocked the previous v1.4.6 builds.
- 3D Field View, point-field reconstruction, decomposed meshes, dynamic mesh, iso-surfaces, 3D Probe, explicit surface fields, strict 3D difference, Smart Import, dual Time-Series Focus, convergence, momentum, energy, experimental validation, contextual UI, diagnostics and bilingual/overflow regressions: **SUCCESS**.
- Portable Windows executable build: **SUCCESS**.
- Packaged portable runtime smoke with real OpenFOAM fixture: **SUCCESS**.
- Windows installer build: **SUCCESS**.
- Installed-application runtime smoke: **SUCCESS**.
- Windows build artifact upload: **SUCCESS**.
- Release publication: **SKIPPED**, expected for a development-branch push.
- Artifact: `FoamLens-Windows-v1.4.6`, id `11267431426`, size `135,196,674 bytes`, digest `sha256:63089cb91f640ca78ea7cb7c19217947bb2500251d1c97b547c84a8ed652d015`.
- Multi-case runtime fixture artifact: `QuickCup-MultiCase-Windows-runtime`, id `11267780761`, size `326,073,834 bytes`, digest `sha256:32d37d99429fa308cdfc410d08866d6419fbe5f6ccbe152a84039d6fabffdaa7`.
- Public release remains **v1.4.5**; v1.4.6 is validated and ready for promotion when explicitly requested.


## 2026-10-03 — Compact Word-style ribbon navigation validated

- Development branch: \`development/v1.4.7-ribbon-navigation\`.
- Validated product head: \`36bc401b0a130776cc8629ae5e479406992b5893\`.
- Base product identity remains FoamLens Desktop v1.4.6 / frontend v51 on this development branch; no release-version promotion was performed.

### UI organization
- Added \`desktop/src/FoamLensDesktop/frontend/v15-ribbon-ui.js\`.
- Replaced the visible legacy top mode bar/tool cluster with a compact Word-style ribbon only after the ribbon mounts successfully.
- Ribbon tabs:
  - Home;
  - Data;
  - 3D / Field;
  - Plots;
  - Analysis;
  - Compare;
  - Export;
  - View.
- Major actions are icon-first with small text labels beneath the icons rather than text-heavy buttons.
- The implementation exposes 54 ribbon actions while preserving the existing scientific/runtime handlers instead of duplicating their logic.
- Project / Case / Region context and workspace save/open controls remain visible in the ribbon context strip.
- Ribbon tabs navigate directly to their corresponding workspace where appropriate.
- Legacy \`modeNavBar\` and the old top tool row are hidden only after successful ribbon installation.

### Existing controls reused rather than replaced
- Data import: Add files / Add folder.
- Data views: Time Series / Spatial Profiles / Solver Logs / Catalog.
- Field Workspace: Add 3D View / Configure views / Split / 3D focus / Plot focus.
- Scientific inspection: Probe / Slice / Vectors / Streamlines.
- Camera: Fit / Reset.
- Analysis: General / Coupling / Front tracking / Difference / Field Mapping / Phase Change-Momentum.
- 3D comparison: Compare 3D / Add view / Configure / Difference.
- Export: PNG / SVG / CSV / Thesis Figure / Video.
- View: sidebar / fit / theme / language.

### Cases menu integration
- The existing Case visibility panel is re-homed under the ribbon instead of being left inside the now-hidden legacy toolbar.
- Ribbon action click propagation is contained so the legacy document-level outside-click handler does not immediately close the Case menu.
- Packaged runtime smoke verified:
  - \`casePanelOpen = true\`;
  - \`casePanelParent = flRibbon\`.

### Regression / smoke issues found during validation
- Run #499 exposed a stale source-audit assumption: the test searched for fully materialized ribbon tab IDs even though the module generates them dynamically. The test was corrected to audit the stable tab definitions / ID builders.
- Run #501 reached packaged runtime and proved the ribbon runtime smoke itself passed, but a historical Field View smoke still required the legacy \`modeField\` navigation button to be visible.
- Runs #504/#505 confirmed:
  - ribbon runtime smoke passed;
  - Cases menu mounted/opened correctly;
  - \`fieldRibbonVisible = true\`;
  - the remaining failure was only the historical legacy-navigation assertion.
- The final smoke now validates the visible ribbon Field tab and checks the hidden state on the legacy navigation container (\`modeNavBar\`) instead of querying the hidden child button's own computed \`display\`.

### Automated coverage
- Added \`desktop/tests/ribbon-ui.test.cjs\`.
- Added the ribbon audit to \`.github/workflows/build-foamlens-desktop.yml\`.
- Source audit result: 8 ribbon tabs / 54 actions, with all required existing-control targets present.
- WebView2 startup smoke verifies:
  - ribbon mounted;
  - all expected tabs/actions exist;
  - icon / small-label hierarchy exists;
  - Field tab activates the Field workspace;
  - legacy top navigation/tool row is hidden;
  - Project / Case / Region context is preserved;
  - Cases menu is re-homed and opens from the ribbon.

### Final validation
- GitHub Actions run **#506** (\`37106117480\`): **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Full scientific/UI regression suite: **SUCCESS**.
- 3D Field View, pointField reconstruction, decomposed meshes, dynamic mesh, iso-surfaces, Probe, explicit surface fields and strict 3D difference: **SUCCESS**.
- Ribbon source audit: **SUCCESS**.
- Bilingual / overflow audits: **SUCCESS**.
- Portable Windows executable build: **SUCCESS**.
- Packaged portable runtime smoke: **SUCCESS**.
- The packaged smoke reports the new \`3D / Field\` ribbon navigation visible while Field Workspace, B13 multi-case switching, local legends and synchronized View 2 Probe remain functional.
- Portable checksum creation: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed-application runtime smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**, expected for a development branch.

### Candidate artifacts
- Windows build artifact: \`FoamLens-Windows-v1.4.6\`.
- Artifact id: \`11267549547\`.
- Size: \`135,241,030 bytes\`.
- Digest: \`sha256:3bfda8cfaebe01e6808861cbf675b5d8f069cf8f2fde81e5bf514154d505d975\`.
- Multi-case runtime fixture: \`QuickCup-MultiCase-Windows-runtime\`.
- Fixture artifact id: \`11268047374\`.
- Size: \`326,073,834 bytes\`.
- Digest: \`sha256:b7e56eb16b0c5138894c9ae12ec02055be4be02d0ebaaa2bfcffe2389ba5bc6c\`.

### Promotion state
- No merge to \`main\`.
- No public release created.
- Public release remains **v1.4.5**.
- Ribbon branch is validated and ready for user review / later promotion.

## 2026-10-03 — v1.4.8 scientific workspace: advanced streamlines, independent views and 3D-defined profiles

- Development branch: `development/v1.4.8-scientific-workspace`.
- Validated product head: `aee2581127c3771b93b4c7fda3177009dd25c652`.
- Base executable/version identity remains FoamLens Desktop v1.4.6 / frontend v51 on this development branch; no release-version promotion was performed.
- This line implements the next three prioritized scientific-workspace improvements after the ribbon validation.

### 1. Advanced streamline controls

#### Density bug resolved
- The UI had advertised up to 400 streamline seeds, but `fvSeedPlane()` internally clamped the request to 64.
- The seed-count contract is now 1–400 and the requested Plane/Line/Box count is honored exactly.
- Regression evidence:
  - Plane request 100 -> 100 seeds;
  - Plane request 400 -> 400 seeds;
  - Line request 73 -> 73 seeds;
  - Box request 125 -> 125 seeds.
- The packaged real-case smoke also reports `streamlineSeed400 = 400`.

#### New seeding modes
- Plane.
- Line.
- Box / Volume.
- Boundary patch.
- Boundary-patch mode seeds from actual OpenFOAM boundary faces, ignores processor patches and nudges the seed toward the owner-cell center to avoid immediate integration outside the domain.

#### Integration controls
- Forward / Backward / Both direction.
- Integration step expressed as a percentage of domain diagonal.
- Maximum integration steps per direction.
- Maximum physical path length expressed as a percentage of domain diagonal.
- Streamline metadata now reports actual seed count, generated streamline count and integration-point count.

#### Integration regression
- Uniform-field regression verifies forward and backward propagation.
- Maximum path length is enforced from accumulated geometric distance.
- Both-direction integration produces the combined two-sided path rather than silently behaving as a forward-only trace.
- Synchronized View 2 now uses the same advanced streamline settings rather than the previous Plane-only defaults.

### 2. Independent multi-view cameras and visual settings

#### Camera control
- Added `Link cameras` ON/OFF.
- Added `Re-sync`.
- Added `Fit all`.
- When cameras are linked, View 2 / additional views continue to derive camera orientation and relative distance from the primary view.
- When cameras are unlinked, each comparison viewport owns its own camera state and supports independent orbit, pan, wheel zoom and fit.

#### Visual synchronization
- Added `Sync visual settings` ON/OFF.
- With sync enabled, comparison views retain the shared visual behavior.
- With sync disabled, View 2 can independently control:
  - colormap;
  - opacity;
  - surface visibility;
  - mesh edges;
  - Slice;
  - Iso;
  - Vectors;
  - Streamlines.
- Views 3/4 can independently control:
  - colormap;
  - opacity;
  - surface visibility;
  - mesh edges;
  - Slice;
  - Iso.
- Independent visual mode also prevents the comparison view from forcing a shared display range onto the primary viewport.

#### Runtime evidence
- The packaged WebView2 smoke disables camera linking, zooms View 2 and verifies:
  - `independentCameraChanged = true`;
  - `primaryCameraUnaffected = true`.
- The same smoke disables visual synchronization, applies View 2 opacity independently and verifies:
  - `independentVisualApplied = true`;
  - `linkedCameras = false`;
  - `syncedVisuals = false`.
- Existing View 2 local legend and Probe-marker runtime checks continue to pass.

### 3. Spatial Profile defined directly from the 3D geometry

#### Interactive workflow
- Added `Draw profile` to Field Workspace and the 3D/Field ribbon.
- The user selects point A and point B directly on rendered 3D geometry.
- Picking reuses the same rendered-geometry ray-casting path as the existing Probe tool rather than estimating coordinates from screen position.
- A high-contrast A→B overlay is rendered on the 3D viewport and follows camera redraws.
- Line sampling is configurable from 20 to 500 samples; default is 160.
- Added `Clear line`.

#### Native Spatial Profile integration
- The A→B result is inserted into FoamLens as a normal Spatial Profile series rather than a separate ad-hoc plot.
- Generated series metadata includes:
  - `datasetType = profile`;
  - `profileAxis = s`;
  - `profileLine = 3D A→B`;
  - `profileCoordUnit = m`;
  - `derivedKind = field3d_line_profile`;
  - saved point A / point B / sample count.
- Sampling reuses `fwSampleFieldAtPoint()` and the currently loaded 3D field.
- The same derived profile is refreshed when the active 3D frame changes.

#### Real QuickCup runtime evidence
- B13 real-case smoke at the established late-time reference generated:
  - 160 requested profile samples;
  - 160 finite samples;
  - `profile3DDerivedKind = field3d_line_profile`;
  - `profile3DError = ""`;
  - A→B length = `0.05586143571373727 m`.
- The companion remains the normal Spatial Profile workflow.

### Ribbon integration
- 3D / Field ribbon now exposes:
  - Profile line;
  - Link cameras;
  - Re-sync;
  - Visual sync;
  - Fit all.
- Active state is reflected for Profile line, Link cameras and Visual sync.

### Regression history
- Run #507 validated the advanced-streamline implementation independently: **SUCCESS**.
- Runs #508–#513 exposed stale exact-source assertions in the historical comparison test after camera/legend signatures changed; real QuickCup regression continued to pass. Those tests were updated to validate linked-or-independent camera behavior and palette-aware per-viewport legends.
- Run #514 then completed the full scientific/UI suite, portable smoke, installer smoke and artifact upload successfully.
- Run #518 intentionally strengthened the packaged smoke for independent camera/visual behavior and initially failed because the smoke attempted to access encapsulated `fvState` from global WebView2 scope. Product behavior was not the failing condition.
- The comparison runtime API now exposes primary and comparison view state through `getViewStates()`, and the smoke validates through that public API instead of breaking module encapsulation.

### Final validation
- GitHub Actions run **#520** (`37108477817`): **SUCCESS**.
- Tested product head: `aee2581127c3771b93b4c7fda3177009dd25c652`.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Full scientific/UI regression suite: **SUCCESS**.
- 3D Difference regression after independent-view changes: **SUCCESS**.
- Field View / pointField / decomposed mesh / dynamic mesh / iso-surface / Probe / surface-field regressions: **SUCCESS**.
- Advanced streamline regression: **SUCCESS**.
- A→B Spatial Profile regression: **SUCCESS**.
- Ribbon / bilingual / overflow regressions: **SUCCESS**.
- Portable Windows build: **SUCCESS**.
- Packaged portable runtime smoke: **SUCCESS**.
- Portable checksum: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed-application runtime smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**, expected for a development branch.

### Run #520 packaged evidence
- Real B13 reference remained:
  - 6400 cells;
  - 13122 points;
  - `T` at `t = 9.8 s`;
  - min `1417.57 K`;
  - max `1481.90 K`;
  - span `64.33 K`;
  - WebGL error `0`.
- Advanced streamline controls mounted: true.
- 400 requested Plane seeds -> 400 actual seeds.
- 3D A→B profile: 160 points / 160 finite values / `0.05586143571373727 m`.
- Independent View 2 camera changed while primary camera remained unchanged.
- Independent View 2 visual settings applied successfully.
- View 2 local legend remained visible and Probe marker remained functional.

### Candidate artifacts
- Windows build artifact: `FoamLens-Windows-v1.4.6`.
- Artifact id: `11268294037`.
- Size: `135,247,453 bytes`.
- Digest: `sha256:6680f3d074c517faf2d05fff304c4afda69f22bd3cebb4aab2aef5e6cb1dba22`.
- Multi-case runtime fixture: `QuickCup-MultiCase-Windows-runtime`.
- Fixture artifact id: `11269275359`.
- Size: `326,073,834 bytes`.
- Digest: `sha256:24f48cfa5abb90851ba7b9bc3c241fb025a988d6d3078e4cbf7dcd31bda2e442`.

### Scientific validation boundary
- The streamline implementation is covered by analytical/unit regressions, full application regressions and real QuickCup packaged-runtime smoke.
- Direct path-by-path comparison of representative FoamLens streamlines against ParaView/VTK has **not yet been performed**.
- Therefore this work should not yet be described as ParaView-validated or thesis-grade streamline equivalence until that cross-tool validation is completed.

### Promotion state
- No merge to `main`.
- No public release created.
- Public release remains **v1.4.5**.
- The `development/v1.4.8-scientific-workspace` product head is validated and ready for user review / later promotion.

## 2026-10-03 — v1.4.9 scientific compare, thesis export and progressive performance validated

- Development branch: \`development/v1.4.9-compare-export-performance\`.
- Validated product head: \`dd20752a957bf196728dce0922921b37f48655e8\`.
- Base executable/version identity remains FoamLens Desktop v1.4.6 / frontend v51 on this development branch; no public version bump or release promotion was performed.
- This line implements the next three prioritized blocks after the v1.4.8 scientific workspace: advanced 3D comparison, thesis/paper multi-panel export, and progressive performance/cache behavior.

### 1. Scientific 3D comparison

#### Physical-time synchronization
- View 2 / comparison views now support:
  - \`Exact\`;
  - \`Nearest\`;
  - \`Interpolated\`.
- Added \`fcTimeBracket()\`, \`fcResolveTime()\`, \`fcInterpolateValues()\` and synchronized scalar/vector loaders.
- Interpolated frames retain the requested physical target time and report the two source times plus interpolation weight.
- Per-viewport time badges are now visible for:
  - A / primary;
  - B / View 2;
  - C / View 3;
  - D / View 4;
  - Difference.
- Nearest mode displays \`Δt\`; Interpolated mode displays its lower↔upper source times.

#### Interpolation safety
- FoamLens refuses temporal interpolation instead of fabricating a result when the two bracketing frames are not scientifically compatible.
- Interpolation is rejected if:
  - field association/storage changes;
  - field dimensions change;
  - field array sizes differ;
  - meshes are not equivalent under the existing strict mesh-equivalence check.
- Vector fields use the same synchronization model. Bracketing vector frames are loaded against compatible meshes and each vector component is interpolated independently.
- Decomposed OpenFOAM vector fields continue to use the existing partition reconstruction path before interpolation.

#### Generalized 3D Difference
- Added Difference modes:
  - Signed: \`A − B\`;
  - Absolute: \`|A − B|\`;
  - Percent of primary A: \`100·(A − B)/max(|A|, ε)\`.
- Added configurable percent epsilon \`ε\` to protect near-zero denominators.
- Signed and Percent use a symmetric difference range; Absolute uses a nonnegative range.
- Difference labels now explicitly identify Signed / Absolute / Percent instead of always describing the viewport as signed.
- Difference colormap is mode-aware:
  - Signed / Percent: diverging cool-warm;
  - Absolute: sequential Turbo.

#### Comparison workflow
- Added \`Swap A/B\`.
- Added \`Copy A → B settings\`.
- Copy A→B transfers compatible region / field / component selections and, when visual sync is disabled, primary visual settings into View 2.
- Swap A/B preserves the physical-time reference, changes the primary and comparison cases deterministically, and avoids the former asynchronous component-selection race.
- Ribbon Compare now exposes both workflows directly.

#### Runtime evidence
- WebView2 startup smoke verified:
  - \`syncModes = ["nearest","exact","interpolate"]\`;
  - \`differenceModes = ["signed","absolute","percent"]\`;
  - interpolation smoke at target \`0.25\` between times \`0\` and \`1\` returned \`weight = 0.25\`, \`interpolated = true\`, \`Δt = 0\`;
  - percent-difference smoke for A=10 / B=8 returned \`20\`;
  - View 3 / View 4 time badges mounted.
- Real multi-case packaged smoke executed the public comparison workflows and verified:
  - \`copySettingsApplied = true\`;
  - \`swapApplied = true\`;
  - \`swapRestored = true\`.
- Existing independent-camera, independent-visual, local-legend and Probe-marker smokes continue to pass.

### 2. Thesis / paper multi-panel export

- Added \`desktop/src/FoamLensDesktop/frontend/v16-multipanel-export.js\`.
- Public runtime API: \`window.FoamLensMultiPanelExport\`.
- Automatically discovers available scientific panels from:
  - primary 3D Field View;
  - View 2 / View 3 / View 4;
  - 3D Difference;
  - current 2D plot / Spatial Profile.
- Supports up to four panels in one composition.
- Layout presets:
  - Auto;
  - 1-up;
  - 2-up;
  - 2×2;
  - 3D + Profile.
- Output presets:
  - Thesis \`2400×1600\`;
  - Thesis Hi-Res \`3200×2000\`;
  - Paper \`2400×1800\`;
  - Presentation \`1920×1080\`.
- Multi-panel figures include:
  - A/B/C/D panel labels;
  - case / field / component / time annotations;
  - per-panel scientific range bar and min/max where applicable;
  - optional custom figure title.
- The current plot / Spatial Profile reuses the existing high-resolution export-composition path when available.
- Separate-panel export now uses the same annotated scientific-composition path rather than exporting an unlabeled raw canvas.
- Export is available from the Ribbon \`Export → Multi-panel\`.

#### Runtime evidence
- Packaged and installed WebView2 smoke composed a real two-panel figure from Primary + View 2.
- Verified:
  - \`multiPanelSourceCount = 2\`;
  - width \`2400\`;
  - height \`1600\`;
  - total \`3,840,000\` output pixels.

#### Export boundary
- The final composition canvas is high-resolution.
- 2D plots can be re-rendered through FoamLens's high-resolution plot export path.
- 3D panels are currently sampled from the viewport's existing WebGL canvas. This work does **not** yet provide an arbitrary-resolution offscreen 3D rerender, so the source raster resolution of each 3D panel remains bounded by its rendered viewport.

### 3. Progressive performance, cache telemetry and viewport-aware loading

#### Progressive frame presentation
- Field View now presents the main surface, statistics, legend and time/status first.
- FoamLens then yields through \`requestAnimationFrame\` so the browser can paint before constructing heavier derived geometry.
- Slice / Iso are built after that paint opportunity.
- Streamlines and prefetch continue after the main frame presentation.
- The existing frame sequence guard is re-checked after the yield, so stale frame work is still cancelled.

#### Adaptive prefetch
- Added \`desktop/src/FoamLensDesktop/frontend/v16-progressive-performance.js\`.
- Prefetch detects navigation direction instead of always loading a fixed neighboring pattern.
- Prefetch depth adapts to observed frame latency:
  - slower frame history → more frames ahead;
  - faster frame history → smaller look-ahead.
- One frame behind the current navigation direction remains eligible for quick reversal.
- Prefetch uses the existing field cache (\`fvLoadFieldSetCached\`) rather than maintaining a duplicate cache.
- Idle scheduling uses \`requestIdleCallback\` where available, with a non-blocking fallback.
- Prefetch is cancelled when Field Workspace is hidden or when the document becomes hidden.

#### Viewport-aware loading
- Visible additional 3D comparison viewports are refreshed concurrently.
- Off-screen additional views are deferred to idle work.
- Video export deliberately bypasses that optimization and uses the exhaustive original refresh path so exported frames are complete.

#### Telemetry
- Added a \`Performance / cache\` panel and Ribbon \`View → Performance\`.
- Telemetry includes:
  - last frame time;
  - average frame time;
  - prefetch hit rate;
  - mesh reuse / mesh build counts;
  - field-cache entries / memory;
  - deferred viewport count.
- Existing GPU/mesh buffers continue to be reused when the mesh remains unchanged; the new work exposes and measures that reuse rather than claiming a separate GPU architecture.

#### Real-case runtime evidence
- Run #539 packaged smoke on the B13-derived runtime fixture reported:
  - \`performancePanelMounted = true\`;
  - \`performanceLoads = 6\`;
  - \`performanceCacheEntries = 4\`;
  - portable \`performanceLastMs ≈ 507.7 ms\`;
  - portable \`performanceAvgMs ≈ 2085.35 ms\`.
- Installed smoke reported approximately:
  - \`performanceLoads = 6\`;
  - \`performanceCacheEntries = 4\`;
  - \`performanceLastMs ≈ 520.9 ms\`;
  - \`performanceAvgMs ≈ 2017.45 ms\`.
- These numbers are runtime telemetry from the smoke sequence, **not** a controlled before/after benchmark and must not be presented as a measured percentage speedup.

### Ribbon integration
- Compare:
  - Swap A/B;
  - Copy A→B.
- Export:
  - Multi-panel.
- View:
  - Performance.

### Automated coverage
- Updated \`desktop/tests/field-compare.test.cjs\` to cover:
  - exact / nearest / interpolated physical-time resolution;
  - interpolation bracketing and weights;
  - rejection outside the available time range;
  - safe scalar and vector interpolation guards;
  - signed / absolute / percent differences;
  - epsilon protection;
  - mode-specific ranges / palettes;
  - per-viewport time badges;
  - Swap A/B and Copy A→B workflow exposure.
- Added \`desktop/tests/multipanel-performance.test.cjs\` covering:
  - multipanel source discovery and composition;
  - Thesis / Paper / Presentation presets;
  - 1-up / 2-up / 2×2 / 3D+Profile layouts;
  - scientific labels / ranges;
  - annotated individual-panel export;
  - progressive rendering yield ordering;
  - stale-frame cancellation;
  - direction-aware adaptive prefetch;
  - cache telemetry;
  - viewport-aware loading;
  - exhaustive video-export exception;
  - ribbon discoverability.
- Workflow now runs **60** scientific/UI regression steps before packaging.

### Regression / validation history
- Early runs #522–#529 were development checkpoints while implementation and exact-source tests were changing.
- Run #529 reached the strict 3D Difference test; the remaining failure was a stale assertion requiring \`coolwarm\` for every Difference mode. The product had intentionally become mode-aware, using Turbo for Absolute and cool-warm for Signed/Percent.
- The regression was updated to require the mode-aware behavior rather than the obsolete fixed palette.
- Run #532 then completed the full 60-test suite, portable smoke, installer smoke and artifact upload successfully with interpolation, multipanel and performance runtime checks.
- Run #538 completed successfully after final comparison-label and annotated-export refinements.
- Run #539 strengthened the packaged runtime smoke again by actually executing Copy A→B, Swap A/B, and Swap back to the original state. All three operations passed in the portable and installed application.

### Final validation
- GitHub Actions run **#539** (\`37110806229\`): **SUCCESS**.
- Validated product head: \`dd20752a957bf196728dce0922921b37f48655e8\`.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Full 60-test scientific/UI suite: **SUCCESS**.
- Strict 3D Difference: **SUCCESS**.
- Interpolation / percent-difference runtime math: **SUCCESS**.
- Multi-panel composition runtime smoke: **SUCCESS**.
- Progressive-performance telemetry runtime smoke: **SUCCESS**.
- Copy A→B runtime smoke: **SUCCESS**.
- Swap A/B + restore runtime smoke: **SUCCESS**.
- Existing Field View / Probe / multi-view / streamlines / 3D-profile regressions: **SUCCESS**.
- Portable Windows executable build: **SUCCESS**.
- Packaged portable runtime smoke: **SUCCESS**.
- Portable checksum: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed-application runtime smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**, expected for a development branch.

### Candidate artifacts
- Windows build artifact: \`FoamLens-Windows-v1.4.6\`.
- Artifact id: \`11270101823\`.
- Size: \`135,272,548 bytes\`.
- Digest: \`sha256:7d6d7ef5d793a335f805f53939251fe3a4a2c88cc5d425b9785a72e04ec490ef\`.
- Multi-case runtime fixture: \`QuickCup-MultiCase-Windows-runtime\`.
- Fixture artifact id: \`11269927034\`.
- Size: \`326,073,834 bytes\`.
- Digest: \`sha256:b1cc5153349936ba6fb65d9a189637d7f1dc1ab1e8bd73e1cc1ca61a53ea22ed\`.

### Remaining scientific / performance boundaries
- Streamline path-by-path comparison against ParaView/VTK remains pending; the streamline module should not yet be described as ParaView-equivalent.
- Progressive-performance mechanisms are active and instrumented, but no controlled before/after benchmark has been run, so no quantitative speedup claim is warranted.
- High-resolution multipanel composition does not yet rerender WebGL 3D scenes offscreen at arbitrary export resolution.

### Promotion state
- No merge to \`main\`.
- No public release created.
- Public release remains **v1.4.5**.
- \`development/v1.4.9-compare-export-performance\` is validated and ready for user review / later promotion.

## 2026-10-03 — FoamLens Desktop v1.4.9 public release published

- Release tag: `v1.4.9`.
- Release name: **FoamLens v1.4.9**.
- GitHub release id: `402430264`.
- Published at: `2026-10-03T09:15:07Z`.
- Release commit / tag source: `597d8d2a9d6fa35a1745e1ee713fb72f7faddf47`.
- Promotion method: clean non-forced fast-forward of `main` after rebuilding the release commit on top of the previous `main` head so the main-only roadmap/audit history was preserved.
- Pull request #6 is closed as merged at the same release commit.
- GitHub Actions run **#542** (`37112111383`): **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Full 60-test scientific/UI regression suite: **SUCCESS**.
- Portable Windows executable build and packaged runtime smoke: **SUCCESS**.
- Installer build and installed-application runtime smoke: **SUCCESS**.
- Publish GitHub Release step: **SUCCESS**.

### Public release assets
- `FoamLens-Portable-v1.4.9.exe`
  - asset id: `607513824`
  - size: `73,101,447 bytes`
  - digest: `sha256:b81626968d6c9a4e9868c7cd9621c99e90ba82a9ca3ab381cccf5ba4d7c6bb8e`
- `FoamLens-Portable-v1.4.9.exe.sha256`
  - asset id: `607513823`
  - size: `96 bytes`
  - digest: `sha256:60351c726c897136f7b6df2b870f30a508f4dfd50a9a5c8f69aacc9f9667aaef`
- `FoamLens-Setup-v1.4.9.exe`
  - asset id: `607513821`
  - size: `67,928,528 bytes`
  - digest: `sha256:444c6d616bafe5a87b3efc21ee62de9945881b3f9ebda06b4ad8df0fd89ca80c`

### Actions artifact
- `FoamLens-Windows-v1.4.9`
  - artifact id: `11270470033`
  - size: `135,272,702 bytes`
  - digest: `sha256:80cca9523ef6c3f1208766e276b618b1bcde1c9bb122cf54c35e658913de9b22`

### State
- **v1.4.9 is now the current public FoamLens Desktop release.**
- Release is not marked draft or prerelease.

## 2026-10-05 — v1.5.0 validation/export/performance boundaries closed

- Development branch: \`development/v1.5.0-validation-export-benchmark\`.
- Validated product head: \`01845b0bce089c910dfd054c380724ab1638f6cf\`.
- Public release remains **FoamLens Desktop v1.4.9**. No version bump, merge to \`main\`, or public release was performed.
- This development line closes the three scientific / export / performance boundaries left explicitly open after v1.4.9:
  1. independent streamline geometry validation against VTK;
  2. true high-resolution WebGL 3D rerendering for multipanel export;
  3. controlled baseline-vs-optimized performance benchmarking.

### 1. Independent streamline validation against VTK

#### Reference implementation
- Added \`desktop/tests/streamline-vtk-reference-input.cjs\` to generate deterministic B13 streamline inputs directly from the real OpenFOAM mesh and \`U\` field.
- Added \`desktop/tests/vtk_streamline_reference.py\` using:
  - VTK 9.7.1;
  - \`vtkOpenFOAMReader\`;
  - \`vtkCellDataToPointData\`;
  - \`vtkStreamTracer\`;
  - Runge-Kutta 2;
  - the same fixed integration step and directional propagation budget used by FoamLens.
- The workflow installs VTK independently and produces a retained \`FoamLens-VTK-streamline-validation\` artifact.

#### FoamLens sampling refinement
- Field View now exposes mesh-aware vector interpolation for streamline integration:
  - cell→point vector reconstruction;
  - tetrahedral local interpolation;
  - explicit containing-cell lookup;
  - reusable mesh vector sampler.
- Streamline integration keeps the existing RK2 trajectory integration but can now consume the mesh-aware sampler instead of the older nearest/IDW-only path.

#### VTK Both-direction topology correction
- Diagnostic runs #614–#623 showed that VTK \`IntegrationDirection=Both\` returns **two output polyline cells per seed** (forward and backward), while FoamLens exposes one combined bidirectional polyline.
- The initial validator was therefore comparing one FoamLens combined path against one VTK directional branch and produced misleading Hausdorff errors despite near-identical path lengths.
- Run #624 corrects the comparison without relaxing thresholds:
  - raw VTK output: 16 lines for 8 seeds;
  - VTK forward/backward branches are paired by seed and combined into 8 bidirectional paths;
  - VTK maximum propagation uses the same effective per-direction fixed-step budget as FoamLens;
  - FoamLens path i is compared directly against the reconstructed VTK path for the same seed.

#### B13 validation result
- Case: real B13-derived OpenFOAM fixture.
- Region: \`metal\`.
- Field: \`U\`.
- Physical time: \`9.8 s\`.
- Compared deterministic seed paths: **8**.
- Effective propagation per direction: \`0.022748468080290594 m\`.
- VTK raw lines: **16**.
- Reconstructed VTK bidirectional lines: **8**.
- Metrics normalized by domain diagonal:
  - mean RMS distance: \`0.001079412105434675\`;
  - worst RMS distance: \`0.005370900274556226\`;
  - worst Hausdorff distance: \`0.012707557766339842\`;
  - mean relative path-length difference: \`1.4196553839305338e-08\`.
- Validation thresholds remained:
  - mean RMS / diagonal ≤ \`0.06\`;
  - worst RMS / diagonal ≤ \`0.10\`;
  - worst Hausdorff / diagonal ≤ \`0.16\`;
  - mean relative length difference ≤ \`0.35\`.
- Result: **PASS**.
- This closes the previous “not independently VTK-validated” boundary for the representative B13 validation configuration. It should still not be generalized to every possible ParaView integration/interpolation setting without matching those settings explicitly.

### 2. True high-resolution 3D multipanel rendering

- Primary Field View renderer now accepts an explicit render size.
- View 2, Difference, and extra comparison views also accept explicit render sizes.
- Public runtime APIs:
  - \`FoamLensFieldView.renderAtSize(width,height)\`;
  - \`FoamLensFieldCompare.renderAtSize(key,width,height)\`.
- \`v16-multipanel-export.js\` now rerenders WebGL 3D sources at the target panel pixel dimensions before composition instead of scaling the existing low-resolution viewport raster.
- After each export render, the original viewport pixel dimensions are restored in a \`finally\` path.

#### Runtime evidence
- Portable packaged smoke requested a primary 3D rerender at **1800×1200**.
- Installed-app smoke repeated the same operation.
- Both reported:
  - \`hiRes3DWidth = 1800\`;
  - \`hiRes3DHeight = 1200\`;
  - \`highResRerendered = true\`;
  - \`primaryRestored = true\`.
- The resulting two-panel scientific composition remained **2400×1600 = 3,840,000 pixels**.
- Existing case/field labels, legend, Probe and independent-view behavior continued to pass after the high-resolution render/restore cycle.

### 3. Controlled performance A/B benchmark

#### Benchmark method
- Added explicit runtime modes:
  - \`baseline\`;
  - \`optimized\`.
- Baseline disables the optimizations being measured:
  - progressive browser-paint yield;
  - adaptive field prefetch;
  - viewport-aware deferred comparison-view loading.
- Optimized mode enables those behaviors.
- Each pass:
  - uses the same stored field-frame sequence;
  - clears FoamLens field cache / inflight state;
  - resets pass telemetry.
- Two rounds alternate execution order:
  - round 1: baseline → optimized;
  - round 2: optimized → baseline.
- Packaged smoke uses 3 frames × 2 rounds = **6 baseline samples + 6 optimized samples**.
- Report schema: \`foamlens-performance-ab-v1\`.
- The smoke requires finite metrics but does **not** require a positive speedup; measured results are reported as observed.

#### Portable Windows smoke result
- Baseline mean: \`725.5666666667288 ms\`.
- Optimized mean: \`671.3166666666511 ms\`.
- Baseline median: \`673.5000000001164 ms\`.
- Optimized median: \`652.1999999999534 ms\`.
- Baseline p95: \`911.5 ms\`.
- Optimized p95: \`744.6999999999534 ms\`.
- Speedup factor: \`1.0808113408973592×\`.
- Mean-time reduction: **7.476914595498646%**.

#### Installed-app smoke result
- Baseline mean: \`740.4166666666279 ms\`.
- Optimized mean: \`677.75 ms\`.
- Baseline median: \`725.75 ms\`.
- Optimized median: \`671.8999999999069 ms\`.
- Baseline p95: \`1005 ms\`.
- Optimized p95: \`776.3000000000466 ms\`.
- Speedup factor: \`1.0924628058526415×\`.
- Mean-time reduction: **8.46370287000083%**.

#### Interpretation boundary
- The benchmark demonstrates a repeatable improvement under the B13 smoke workload on GitHub-hosted Windows runners.
- These percentages are **not** claimed as universal application speedups; different hardware, cases, fields, viewport layouts and cache states may produce different results.

### Automated / runtime validation
- GitHub Actions run **#624** (\`37296824298\`): **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline comparison: **SUCCESS**.
- Full 60-test scientific/UI regression suite: **SUCCESS**.
- Multi-panel / progressive-performance regression: **SUCCESS**.
- Portable Windows executable build: **SUCCESS**.
- Packaged portable smoke including benchmark and high-resolution WebGL rerender: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installed-application smoke including benchmark and high-resolution WebGL rerender: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**, expected for a development branch.

### Validation artifacts
- \`FoamLens-VTK-streamline-validation\`
  - artifact id: \`11340285640\`;
  - size: \`30,899 bytes\`;
  - digest: \`sha256:4701a1c0944fa53b63cbdaadb5a53ae2d447ab54f2acd745dd949fc10d334342\`.
- \`QuickCup-MultiCase-Windows-runtime\`
  - artifact id: \`11340725615\`;
  - size: \`326,074,466 bytes\`;
  - digest: \`sha256:cebe5547d1b2bf4664505180915c7b67fe496d21a726a4accf5107fe3a19cc2e\`.
- \`FoamLens-Windows-v1.4.9\`
  - artifact id: \`11340051662\`;
  - size: \`135,280,604 bytes\`;
  - digest: \`sha256:739c8fcfef7dfe3efd349fb24c827a21c73ddb73f3c91bc5244661e8187364a0\`.

### State
- The three previously explicit boundaries are now closed on this development branch:
  - representative B13 streamline geometry independently validated against VTK;
  - 3D WebGL export rerendered at requested high-resolution pixel dimensions;
  - controlled before/after performance benchmark executed and measured.
- No merge to \`main\`.
- No new public release.
- Public FoamLens release remains **v1.4.9**.

## 2026-10-05 — persistent workspace UX validated

- Development branch: `development/v1.5.0-validation-export-benchmark`.
- Validated product head: `a97d26f33c01c34eafba2d4ab3c6f931798452df`.
- Public release remains **FoamLens Desktop v1.4.9**. No merge to `main` and no public release were performed.

### Persistent Field Workspace
- Added `v17-workspace-ux.js`.
- FoamLens now stores/restores locally:
  - Split / 3D focus / Plot focus layout;
  - companion plot selection;
  - physical-time follow toggle;
  - comparison enabled state and visible comparison-view count;
  - Difference enabled state and time-sync mode;
  - linked/independent camera state;
  - linked/independent visual-settings state;
  - per-view display names A–D;
  - draggable panel sizes.
- Added Reset layout, which restores the predictable Split + Spatial Profile + linked-camera/visual defaults without modifying OpenFOAM data.

### Per-view names / provenance preservation
- Views A–D may be renamed for presentation use.
- Presentation labels are prepended to, rather than substituted for, the scientific case / field / time labels.
- The implementation keeps the original scientific label in dedicated dataset attributes before applying an alias, preventing repeated refreshes from progressively stripping provenance.

### Comparison status strip
- Added an always-visible comparison summary while Compare 3D is active.
- It reports:
  - A and B case/time context;
  - Exact / Nearest / Interpolated time state and Δt where relevant;
  - same/different physical quantity compatibility;
  - linked/independent cameras;
  - linked/independent visual settings;
  - Difference mode;
  - selected synchronization mode.

### Contextual help / discoverability
- Added `v18-context-help-resize.js`.
- Added Ribbon **View → Help** plus the `?` keyboard shortcut.
- Contextual help covers:
  - Field Workspace;
  - 3D Compare;
  - Scientific Export;
  - View & Layout.
- Escape closes the overlay.
- Help explicitly documents Exact / Nearest / Interpolated sync, comparison status, high-resolution 3D export, view-name semantics and splitter behavior.

### Resizable workspace panels
- Added two draggable vertical splitters:
  - 3D ↔ companion plot;
  - companion plot ↔ controls.
- Minimum widths protect scientific readability:
  - 3D: 280 px;
  - companion plot: 280 px;
  - controls: 260 px.
- Splitter sizes persist in the same Field Workspace state.
- At responsive widths ≤1100 px, splitters are disabled and the workspace stacks vertically instead of forcing desktop dimensions.

### Ribbon integration
- View tab now exposes:
  - View names;
  - Reset layout;
  - Help.
- Existing Performance / Fit / Sidebar / appearance controls remain intact.

### Automated/runtime validation
- Added `desktop/tests/workspace-ux.test.cjs`.
- Added `desktop/tests/context-help-resize.test.cjs`.
- CI suite increased from 60 to **62** tests and the manifest verifies each test runs exactly once.
- Packaged WebView2 runtime smoke now requires:
  - `uxViewNamesPanel`;
  - `uxComparisonStatus`;
  - `uxSplitterA`;
  - `uxSplitterB`;
  - `hrHelpOverlay`;
  - live `FoamLensWorkspaceUx`, `FoamLensWorkspaceResize` and `FoamLensContextHelp` APIs;
  - exactly two workspace splitters.
- GitHub Actions run **#651** (`37303650253`): **SUCCESS**.
- Real QuickCup/B13 regression: **SUCCESS**.
- Independent VTK streamline validation: **SUCCESS**.
- Full 62-test scientific/UI suite: **SUCCESS**.
- Portable build and packaged WebView2 smoke: **SUCCESS**.
- Installer build and installed-app smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**, expected for a development branch.

### Validation artifacts
- `FoamLens-VTK-streamline-validation`
  - artifact id: `11343186219`;
  - size: `30,899 bytes`;
  - digest: `sha256:725152631b566d559106d48e687148fb8603f1b0287b64d208db06da510bc8f8`.
- `QuickCup-MultiCase-Windows-runtime`
  - artifact id: `11342128295`;
  - size: `326,074,466 bytes`;
  - digest: `sha256:9a0dfe979e3c9d615b09868762c28e037b80157f715bc9819ed20f7f5ca414af`.
- `FoamLens-Windows-v1.4.9`
  - artifact id: `11342907254`;
  - size: `135,286,428 bytes`;
  - digest: `sha256:42e8184b4e26cc7ddff820415d104c24cb5bf46c6524158d49921f3d50e1ef0c`.

### State
- The P2 Workspace / usability items recorded in the original post-v1.4.5 roadmap are now materially closed:
  - persistent layout;
  - per-view naming;
  - compact comparison status;
  - interaction/help discoverability;
  - resizable Field Workspace panels.
- The next incomplete P0 block is vector-glyph analysis: normalized/proportional length, ROI sampling and quantitative sampling validation.

## 2026-10-05 — Infrastructure / cloud audit

Added `docs/INFRASTRUCTURE_AUDIT.md`.

FoamLens remains intentionally local-first for scientific case data. No Google/Supabase backend is required for core analysis. Current infrastructure priorities are automatic updates, version/license reconciliation, shared About migration and preservation of current-HEAD CI validation. Any future cloud feature must be opt-in and must not silently upload OpenFOAM case data.

## 2026-10-05 — Michel's Lab parent/child governance contract

Added the repository-level Michel's Lab governance declaration:

- `.michelslab/project.yml` identifies `realmichelduarte/Michel-Software-Standards` as the shared standards authority.
- `MICHELS_LAB_PROJECT.md` documents the human-readable reporting contract.
- App-specific implementation evidence remains in this repository.
- Reusable/cross-app decisions are promoted to the master standards repository.
- The master repository polls child status centrally; this repository receives no credential that can write to the master.
- Secret values remain prohibited from both repositories.

## 2026-10-05 — v1.5.0 vector analysis + scientific provenance development

- Development branch: `development/v1.5.0-vector-provenance`.
- Base: current public `main` after FoamLens Desktop v1.4.9 publication.
- This block addresses remaining roadmap items under **Vector glyph analysis controls** and **Scientific provenance in the viewport**.

### Implemented
- Added isolated frontend module: `desktop/src/FoamLensDesktop/frontend/v17-vector-analysis.js`.
- Added vector arrow-length semantics:
  - `Magnitude-proportional`;
  - `Normalized / equal length`.
- Added normalized ROI-box sampling controls for X/Y/Z.
- ROI sampling filters candidate cell centers before glyph selection; cells outside the ROI are not eligible.
- Vector metadata now reports:
  - actual glyph count;
  - requested glyph count;
  - eligible ROI-cell count;
  - length mode;
  - ROI bounds;
  - sampled mean magnitude / ROI-field mean magnitude;
  - sampled magnitude-range coverage.
- Added scientific provenance overlay to the primary 3D viewport.
- Added provenance overlays to synchronized View 2 / View 3 / View 4.
- Provenance exposes case, region, field, association, unit when available, physical time, dimensions, synchronization context for comparison views, parser/reconstruction context and source identity.
- Existing v1.4.9 Field View engine remains intact; v17 extends the already-validated module rather than rewriting v14.

### Regression coverage
- Added `desktop/tests/vector-analysis.test.cjs`.
- Workflow now executes the vector-analysis regression exactly once.
- The existing CI manifest will require the new test to remain wired because it checks every `.test.cjs` file against the workflow.

### Direct validation on repository content
- v17 JavaScript syntax validation: **PASS**.
- ROI test with normalized X bounds `0.5–1.0`: selected only cells inside the requested ROI.
- Normalized-length test: two different vector magnitudes produced equal glyph shaft lengths.
- Magnitude-proportional test: the larger vector produced a longer glyph shaft.
- Comparison provenance tokens for A/B/C/D are present.
- Workflow reference count for `vector-analysis.test.cjs`: exactly **1**.

### Validation status
- Latest full CI head: `b6bc2a5e0b10c0df057b0b6a23e4462e8b67e4ae`.
- GitHub Actions run **#664** (`37371845965`) was queued at the time of this log entry.
- This block is **implemented but not yet marked fully validated** until the complete QuickCup + Windows packaging workflow passes.
- No merge to `main`.
- No release created.

## 2026-10-05 — v1.5.0 unified integration candidate

- Integration branch: `integration/v1.5.0-unified`.
- Base block: validated VTK streamline / high-resolution export / controlled performance benchmark / workspace UX branch.
- Integrated block: vector glyph ROI + normalized/proportional length semantics + quantitative sampling metrics + scientific provenance overlays + Michel's Lab governance/infrastructure declarations.
- CI workflow now retains independent VTK validation and also runs `vector-analysis.test.cjs` exactly once.
- No merge to `main` and no public release at this stage; full unified CI validation is required first.

## 2026-10-05 — v1.5.0 CI version-transition incident

The Michel's Lab master governance audit surfaced FoamLens CI as red during the Desktop v1.5.0 release transition.

Evidence:
- failed Windows build runs stopped at `desktop/tests/version-consistency.test.cjs`;
- the failing assertion still expected Desktop `1.4.9` while release work had already advanced the project to `1.5.0`;
- the current default-branch version-consistency test now expects Desktop `1.5.0` and the README identifies Desktop v1.5.0 / frontend v51;
- a newer v1.5.0 workflow run completed successfully;
- the final main-branch publication workflow was still running at the time of this audit note.

Impact:
- the earlier red runs represent an intermediate release-transition mismatch, not evidence that the scientific regression suite itself failed;
- no additional conflicting code patch was applied while the v1.5.0 publication pipeline was active.

Status: **fix present / final main publication validation pending**.



## 2026-10-05 — FoamLens Desktop v1.5.0 public release closed

- Public tag: `v1.5.0`.
- Release name: **FoamLens v1.5.0**.
- GitHub release id: `404110768`.
- Published at: `2026-10-05T21:39:43Z`.
- Main release commit: `d0dcee996b7d0b9068a0475824a243256b103f8d`.
- Promotion PR: **#10**, merged successfully.
- Final publication workflow: GitHub Actions run **#674** (`37376581634`): **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline validation: **SUCCESS**.
- Full scientific/UI regression suite including vector ROI/provenance, Field Workspace, Probe, synchronized multi-view, strict 3D differences, export and bilingual UI: **SUCCESS**.
- Portable Windows build and packaged smoke test: **SUCCESS**.
- Installer build and installed-application smoke test: **SUCCESS**.
- GitHub Release publication: **SUCCESS**.

### Public release assets
- `FoamLens-Portable-v1.5.0.exe`
  - asset id: `613670549`;
  - size: `73,129,095 bytes`;
  - digest: `sha256:206b583411204a51aa06d291a1ab4583d6846d01966c29c05dc9d8f7d33bd844`.
- `FoamLens-Portable-v1.5.0.exe.sha256`
  - asset id: `613670551`;
  - size: `96 bytes`;
  - digest: `sha256:f0992a3e0b6a90afe7edb2e3dd66b3ade072195d8258aea8f9886344e6686731`.
- `FoamLens-Setup-v1.5.0.exe`
  - asset id: `613670548`;
  - size: `67,953,164 bytes`;
  - digest: `sha256:8d201b50859533e851c78c14df2c29616c194dbf09a1989c0a4d385af0525ca7`.

### Final Actions evidence
- Windows artifact: `FoamLens-Windows-v1.5.0`.
  - artifact id: `11371754114`;
  - size: `135,303,440 bytes`;
  - digest: `sha256:4feb96d752e6464c1385900218ad979dcf04cf84357592958453daa7c79ad076`.
- VTK evidence artifact id: `11371333301`.
- Multi-case runtime fixture artifact id: `11371283366`.

### State
- **FoamLens Desktop v1.5.0 is the current public release.**
- The earlier release-transition note that said final publication validation was pending is superseded by run #674.
- There are no open GitHub issues at release closure.


## 2026-10-05 — v1.5.1 verified automatic updater candidate

- Development branch: `development/v1.5.1-auto-update`.
- Public release at candidate creation: **FoamLens Desktop v1.5.0**.
- Candidate Desktop version: **v1.5.1**.
- Purpose: close the infrastructure audit item for an in-app update path without introducing a cloud backend for scientific case data.

### Implemented
- Normal Desktop startup performs a non-blocking query to the official `realmichelduarte/FoamLens` latest GitHub Release endpoint.
- Semantic version comparison suppresses prompts unless the public release is newer than the installed Desktop build.
- Added a manual **Updates / Actualizaciones** Ribbon action.
- The native updater requires both:
  - `FoamLens-Setup-vX.Y.Z.exe`;
  - `FoamLens-Setup-vX.Y.Z.exe.sha256`.
- The installer is downloaded to the user-local FoamLens update cache and verified with SHA-256 before launch.
- A checksum mismatch fails closed; the installer is not launched.
- After a verified installer is started, FoamLens closes so the installer can replace the application cleanly.
- Automatic network checking is disabled during packaged smoke tests.
- Update traffic is limited to public GitHub Release metadata/assets; no OpenFOAM project or simulation data are uploaded.

### Release-pipeline hardening
- CI now creates a SHA-256 file for the installer **after optional Authenticode signing**, so the checksum represents the final distributed binary.
- The installer checksum is included in both the Windows Actions artifact and GitHub Release assets.
- Added `desktop/tests/auto-update.test.cjs` and wired it exactly once into the CI suite manifest.
- Packaged WebView2 smoke now requires the updater Ribbon action and `FoamLensAutoUpdate` frontend API to be mounted.

### Validation state
- Final versioned candidate workflow: GitHub Actions run **#684** (`37378777465`) was running at the time of this entry.
- No merge to `main` and no v1.5.1 public release should occur until the full QuickCup + VTK + Windows portable/installer pipeline is green.


## 2026-10-05 — v1.5.1 automatic updater candidate validated

- Functional candidate head: `ad68941e28cc4a41776cb8058185ab4a675decee`.
- GitHub Actions run **#686** (`37379049218`): **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline validation: **SUCCESS**.
- Version consistency for Desktop v1.5.1: **SUCCESS**.
- Native automatic-update regression: **SUCCESS**.
- CI suite manifest: **SUCCESS**.
- Portable Windows executable build: **SUCCESS**.
- Packaged portable WebView2 smoke, including updater Ribbon action/API: **SUCCESS**.
- Portable SHA-256 generation: **SUCCESS**.
- Installer build: **SUCCESS**.
- Installer SHA-256 generation: **SUCCESS**.
- Installed-application smoke: **SUCCESS**.
- Windows artifact upload: **SUCCESS**.
- GitHub Release publication: **SKIPPED**, expected for a development branch.

### Candidate validation artifacts
- `FoamLens-Windows-v1.5.1`
  - artifact id: `11373651153`;
  - size: `135,316,277 bytes`;
  - digest: `sha256:c18632ca9353a3c5c27cae66624dca33272aeb2ca969ec3df7913b43b120a4ec`.
- `FoamLens-VTK-streamline-validation`
  - artifact id: `11373117042`;
  - size: `30,899 bytes`;
  - digest: `sha256:b34b120e9964bee2300ce0f2d18bd0952fdf0e7d4fddf485bf6b6260f93fbc57`.
- `QuickCup-MultiCase-Windows-runtime`
  - artifact id: `11372449964`;
  - size: `326,074,466 bytes`;
  - digest: `sha256:67cf819af33e4a9dcd3bef9b363579e4d4f6f6d2c1198595166c6f504854c20b`.

### Integration correction evidence
- Run #675 was an intermediate integration run: the native smoke test correctly rejected the build because the updater Ribbon module had not yet been added (`flRaCheckUpdates` / `FoamLensAutoUpdate` missing).
- The missing frontend updater module was added immediately afterward; subsequent packaged smoke validation passed.
- Runs during the 1.5.0 → 1.5.1 version-file transition that failed version-consistency checks are superseded by final run #686.

### Promotion state
- PR #11 is the promotion path to `main`.
- The functional candidate is validated and ready for promotion.
- Public v1.5.1 release remains pending the final main-branch publication workflow.


## 2026-10-05 — FoamLens Desktop v1.5.1 public release published

- Release tag: `v1.5.1`.
- Release name: **FoamLens v1.5.1**.
- GitHub release id: `404130001`.
- Published at: `2026-10-05T22:10:41Z`.
- Main release commit: `e2cb2708b5978f58d61450b7772b3dbd970aee8c`.
- Promotion PR: **#11**, merged successfully.
- Final main-branch publication workflow: GitHub Actions run **#687** (`37379871647`): **SUCCESS**.
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline validation: **SUCCESS**.
- Version consistency for Desktop v1.5.1: **SUCCESS**.
- Verified automatic-update regression: **SUCCESS**.
- Portable Windows executable build and packaged runtime smoke: **SUCCESS**.
- Portable SHA-256 generation: **SUCCESS**.
- Installer build and installed-application smoke: **SUCCESS**.
- Installer SHA-256 generation: **SUCCESS**.
- GitHub Release publication: **SUCCESS**.

### Public release assets
- `FoamLens-Portable-v1.5.1.exe`
  - asset id: `613733137`;
  - size: `73,143,943 bytes`;
  - digest: `sha256:75ff7d62fa55f8255692f8aba19e795d8ba048f7a820062f9ad204f1e35d96e5`.
- `FoamLens-Portable-v1.5.1.exe.sha256`
  - asset id: `613733135`;
  - size: `96 bytes`;
  - digest: `sha256:72d1f82dd47e0b13473001a19183a05897550d4ef05e5dc0f039188c38bf8c46`.
- `FoamLens-Setup-v1.5.1.exe`
  - asset id: `613733134`;
  - size: `67,956,240 bytes`;
  - digest: `sha256:5a27c76fa37b01e8289fc297c17f8bf27bf26ff8f70ab0fc2767f4c1bf12b2ff`.
- `FoamLens-Setup-v1.5.1.exe.sha256`
  - asset id: `613733136`;
  - size: `93 bytes`;
  - digest: `sha256:cedac8ef1d96a663c75ed1f092da21d7034d2e2600fb1f4c44fc093fef64da94`.

### Final Actions evidence
- `FoamLens-Windows-v1.5.1`
  - artifact id: `11373184296`;
  - size: `135,315,333 bytes`;
  - digest: `sha256:d139eba3a5a50a8ca8f2dfcc9523ab45952bbfedb005e149d4f0c0c66e6e125b`.
- `FoamLens-VTK-streamline-validation`
  - artifact id: `11374025292`;
  - size: `30,899 bytes`;
  - digest: `sha256:7280635824f444e1de085a2d1c9ea34ba25273a941fa6a7aebcb9fed840b82f1`.
- `QuickCup-MultiCase-Windows-runtime`
  - artifact id: `11373865984`;
  - size: `326,074,466 bytes`;
  - digest: `sha256:cb088362634d6cad9abb472366d566c998efaf20f0d96c6a06b975a96080ea2f`.

### Automatic-update state
- **FoamLens Desktop v1.5.1 is now the current public release.**
- v1.5.1 checks the official FoamLens GitHub Releases endpoint in the background and also exposes a manual **Updates / Actualizaciones** action.
- Newer installers are offered only after semantic-version comparison and explicit user approval.
- The updater downloads the matching installer checksum and verifies SHA-256 before launching the installer; checksum mismatch fails closed.
- Update checks do not upload OpenFOAM project or simulation data.
- v1.5.0 predates the updater, so moving from v1.5.0 to v1.5.1 is the one-time manual bridge; future releases can be discovered from inside FoamLens.


## 2026-10-05 — UX / information-architecture coherence audit

- Audit branch: `audit/ux-coherence-2026-10-05`.
- Audited baseline: FoamLens Desktop **v1.5.1**, main commit `275427b61ad848c98e351dfb4c6df5a310f5a964`.
- Full report: `docs/UX_COHERENCE_AUDIT_2026-10-05.md`.

### Runtime issues reported and included
- overlapping progress/activity cards during folder/background operations;
- persistent PROJECT / CASE / REGION strip appears ineffective in Field Workspace and wastes vertical space;
- 3D Focus does not reclaim the full content area;
- separate 3D and Spatial Profile playback controls conflict with the desired single global physical-time controller;
- Field Workspace defaults to simultaneous 3D + companion panels instead of one central tabbed view with explicit Split;
- 3D comparison configuration appears in Data even though it belongs to Field/Compare.

### Source-level root causes confirmed
- Field View still contains its legacy identity as a Data dataset tab.
- Field Workspace reparents legacy Data DOM nodes with `fwMove` / `fwRestore` rather than owning independent section UI.
- 3D Compare is injected into generic `fieldViewControls`.
- 3D Focus CSS deliberately keeps a ~340 px controls column.
- Profile and 3D use independent playback engines/timers, with an additional Field synchronization layer.
- Data and Plots Ribbon actions route to the same underlying legacy dataset tabs.
- Compare Ribbon routes through Field rather than owning a separate surface.
- the original monolithic sidebar contains controls for many unrelated modes.
- Data and Analysis share the same core `#workspace`.
- several analysis modules can fall back to generic `.analysisTools` or `document.body` mount points.
- multi-region context is directly coupled to the persistent global Case/Region DOM controls.

### Regression conflicts found
- `ribbon-ui.test.cjs` requires the rejected `globalContextBar`.
- `workspace-ux.test.cjs` requires Reset Layout to restore `split + profile`.
- `context-help-resize.test.cjs` requires the permanent 3D / plot / controls splitter model.
- packaged runtime smoke in `Program.cs` requires 3D + Spatial Profile to remain mounted together.

### Audit conclusion
- **Status: NEEDS STRUCTURAL UX REFACTOR.**
- A CSS-only patch is explicitly rejected as insufficient because tests and ownership rules encode the old architecture.
- Scientific parsing, VTK validation, field reconstruction and numerical-analysis logic were not identified as the cause of these UX issues.
- Recommended development target: **v1.6.0** because the correction changes the information architecture and interaction model.
- No functional code was changed as part of this audit.


## 2026-10-05 — Whole-app cross-scope UX audit extension

- Branch: `development/v1.6.0-ux-coherence`.
- The audit was expanded from the reported Field/Data defects to the complete Desktop frontend module set and the primary UX regression tests.
- Important correction: Project / Case / Region is **not obsolete**. It is useful for Profiles/Data/Logs and analysis context, but its persistent presentation in pure 3D / Field and unrelated modes is incorrect.

### Additional cross-scope findings
- Data Catalog still shares sidebar cards intended for plot editing (Figure, Selected curve, Phase-change, Reference lines).
- Reference Lines combines controls whose applicability depends on the active data view.
- Analysis and Data share the same core workspace/sidebar, so Analysis inherits unrelated Data/plot presentation controls.
- Several analysis modules create derived results by silently switching the hidden underlying Data view to Time Series or Profile.
- Profile playback, legacy `playbackGlobal` and 3D playback are separate presentation engines for the same physical-time concept.
- Field extensions such as Compare, Animation/Video and performance tooling are valid, but are structurally children of legacy Data-owned `fieldViewControls`, allowing leakage if reparent/hide state becomes inconsistent.
- Ribbon Plots is currently a second doorway into Data rather than a distinct workspace.
- Ribbon Compare is currently a second doorway into Field rather than a distinct workspace.
- Legacy Data/Field navigation shims remain active under the newer Ribbon/Field Workspace model.
- Several analysis modules can fall back to generic `.analysisTools` or `document.body` if the intended host is unavailable.

### Updated refactor rule
- Do not remove useful controls merely because they are irrelevant in one tab.
- Preserve shared scientific/application state.
- Scope the presentation to the views that actually consume that state.
- Remove only genuinely duplicate/legacy navigation after equivalent owned surfaces are validated.

### Documentation
- Extended `docs/UX_COHERENCE_AUDIT_2026-10-05.md` with findings UX-18 through UX-29 and the updated scope rule.


## 2026-10-05 — v1.6.0 UX coherence implementation

- Branch: `development/v1.6.0-ux-coherence`.
- Baseline: public FoamLens Desktop v1.5.1.
- Scope: resolve the UX ownership defects documented in `docs/UX_COHERENCE_AUDIT_2026-10-05.md` without changing OpenFOAM parsing or scientific kernels.

### Implemented so far
- Field Workspace default changed from permanent 3D + companion Split to a single **3D** central view.
- Added internal Field tabs: **3D / Spatial Profile / Time Series / Solver Logs / Split**.
- Split is now explicit and owns only one 3D/plot divider.
- 3D Focus no longer reserves a permanent controls column.
- Detailed Field controls moved to a floating Inspector drawer.
- Inspector content is scoped: pure 3D shows 3D controls, plot/log views show companion controls, Split can show both.
- Added one visible physical-time transport in Field; legacy 3D/Profile/Log engines remain internal.
- The global Field transport now selects the physical-time source from the active view (3D, Spatial Profile or Solver Logs).
- PROJECT / CASE / REGION state is preserved, but its Ribbon presentation is contextual:
  - visible for Data and Analysis;
  - visible for Field Profile / Time Series / Solver Logs / Split;
  - hidden for pure 3D and unrelated surfaces.
- Removed top-level Ribbon alias tabs **Plots** and **Compare**.
- Compare tools remain available contextually inside Field.
- Preserved **Copy A→B** after CI identified it as a valid comparison action.
- Data now opens the Data Catalog instead of silently reusing a legacy plot view.
- Legacy dataset tabs are hidden under the v1.6 Ribbon so they no longer compete with Field's internal view tabs.
- Sidebar sections are scoped to their actual workflow:
  - Catalog does not show Figure / Selected Curve / Phase-change / Reference Lines;
  - Analysis does not inherit legacy Data/plot cards;
  - Phase-change / Reference Lines appear only in compatible Time Series / Profile contexts.
- Flow, Numerical Performance, Physical Analysis, Solidification, Spatial Difference, Temporal Alignment, Thermal Analysis and Vector Derived Fields no longer fall back to `document.body`; they mount only in their owned analysis hosts.
- Added a unified activity presentation policy: compact activity toast is suppressed while a detailed modal/scan overlay owns progress.
- Field Ribbon 3D-only actions (Probe, Slice, Vectors, Streamlines, 3D Compare, Camera tools) are hidden while Profile / Time Series / Solver Logs is the active internal view and return in 3D / Split.

- Findings review now supports a portable evidence handoff:
  - **Assistant bundle (.md)** with review instructions, findings table and per-case configuration/run evidence.
  - **Raw evidence (.json)** with structured findings, measured/reference values, targets, case metadata, output completeness, dataset provenance and related evidence.
  - **Copy for ChatGPT** copies the assistant-ready review prompt/bundle and opens ChatGPT in the default browser.
  - **Create GitHub issue** opens a prefilled FoamLens issue containing workspace health counts and highest-priority findings.
- The Windows host now exposes a minimal `openExternal` bridge restricted to `http/https`; FoamLens stores no ChatGPT or GitHub credentials for these handoffs.

### Regression contract changes
- Packaged smoke no longer requires permanent 3D + Spatial Profile mounting.
- Packaged smoke now requires:
  - six real top-level Ribbon tabs;
  - internal Field view tabs;
  - single-view 3D default;
  - hidden companion in 3D focus;
  - hidden Inspector in default 3D focus;
  - PROJECT / CASE / REGION hidden in 3D and visible in Profile.
- Workspace, Ribbon, Field View, playback, resize/help and sidebar regression tests were updated to enforce the v1.6 interaction model.

### Validation state
- Intermediate CI caught and corrected:
  - removal of valid Copy A→B comparison workflow;
  - asynchronous context refresh causing Profile context to appear one tick late;
  - stale packaged-smoke expectations for the removed second workspace splitter.
- Final functional candidate commit: `2bbfdcd200bcb44c411b530e403bb5e241434b41`.
- GitHub Actions run **#743** (`37392625734`) completed **SUCCESS**.
- Real OpenFOAM QuickCup regression: PASS.
- Independent VTK B13 streamline validation: PASS.
- Full regression suite, including Review/Findings export, Analysis UI organization, Ribbon/workspace scope, scientific field handling and bilingual/overflow checks: PASS.
- Portable Windows executable smoke: PASS.
- Installer build + install smoke: PASS.
- Windows artifact: `FoamLens-Windows-v1.5.1`, artifact id `11381219665`, digest `sha256:ed8b3f4ea23b60ac6955b0a1815ff006e5ff7efde6afb11e7a0aa438267b1542`.
- VTK evidence artifact: id `11381947195`, digest `sha256:8f52adc944a6e676852f19bb7dfa5d4472d7767ee61113364d0dfa1a0b2e4d55`.
- QuickCup runtime artifact: id `11381712511`, digest `sha256:dfa2bd9ddf021d4244bbcca9ceada76c40824c60be396d41d0c8d38b9b676aca`.
- GitHub Release publication was correctly skipped because this is a development branch.
- **No merge to main and no v1.6.0 public release yet.**

## 2026-10-05 — v1.6.0 permanent Field ownership phase validated

- Branch: `development/v1.6.0-ux-coherence`.
- Validated product head: `84fb85ca3f28591ec4ad59e786997131bcb4eb65`.
- GitHub Actions run **#747** (`37396621308`): **SUCCESS**.
- Structural correction: the core 3D Field View panel and its controls are now adopted by the Field Workspace once and remain Field-owned across top-level section changes.
- `fwLeave()` no longer restores `fieldViewPanel` or `fieldViewControls` into the legacy Data tree.
- Added `fwAdoptFieldNode()` plus regression coverage that forbids restoring the 3D panel/control tree back into Data.
- Historical Field View regressions were updated from the obsolete `fwMove(...)` contract to the new permanent-ownership contract.
- Scope deliberately kept surgical: the shared 2D chart plus Profile / Time Series / Solver Log control trees still use compatibility reparenting because Analysis and legacy plot rendering currently share that chart path. Their separation is the next structural block and was not mixed into this change.

### Validation evidence
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline validation: **SUCCESS**.
- 3D OpenFOAM Field View regression: **SUCCESS**.
- Persistent Field Workspace UX regression: **SUCCESS**.
- Contextual help / Split resizing regression: **SUCCESS**.
- Ribbon/context/activity scope regression: **SUCCESS**.
- Analysis UI organization regression: **SUCCESS**.
- Bilingual / overflow hardening: **SUCCESS**.
- Portable Windows executable build + packaged runtime smoke: **SUCCESS**.
- Installer build + installed-application smoke: **SUCCESS**.
- Windows artifact: `FoamLens-Windows-v1.5.1`, id `11384410036`, digest `sha256:2d0e506546b5fd161b4fc2f3638df3d34f0651d08deb92e1cc573e0d76d05f6d`.
- VTK validation artifact: id `11382939909`, digest `sha256:7aae37d5bf0c2b80a79ff33973ad7216b01848ba7b5d284bf362b6c836d11f00`.
- QuickCup Windows runtime fixture: id `11383540206`, digest `sha256:551759b034181b5fc58781afd50276887b3388d27eefd70546e8d4eb43dbeb58`.
- No merge to `main` and no v1.6.0 release were performed.



## 2026-10-05 — v1.6.0 Field ownership / navigation coherence phase validated

- Development branch: `development/v1.6.0-ux-coherence`.
- Validated product head: `2b0e54c31e3dc0a6fa48b2b33a5c90fa1ee9bca2`.
- GitHub Actions run **#782** (`37409195436`): **SUCCESS**.
- No merge to `main` and no v1.6.0 public release were performed.

### Structural ownership closed
- Core 3D UI is now permanently Field-owned:
  - `fieldViewPanel` stays under `fw3DHost`;
  - `fieldViewControls` stays under `fw3DControlsHost`;
  - leaving Field no longer restores either tree into Data.
- Profile / Time Series / Solver Log control trees are also permanently Field-owned.
- The only remaining compatibility reparenting is the singleton 2D `.chartwrap`, because Data/Analysis/Field still share the legacy interactive 2D renderer.
- A cross-section ownership regression now fails if 3D/Compare/control trees leak back into Data, if Analysis modules fall back to `document.body`, or if fake top-level Plots/Compare tabs return.

### Legacy Field navigation retired
- Field View no longer creates a legacy Data `fieldViewTab`.
- The hidden legacy `modeField` button is removed after Ribbon installation.
- Ribbon Field no longer falls back to clicking `modeField`.
- The old `setDataView('field3d')` path and its Data-view wrappers were removed.
- Official Field entry points are now:
  - the `3D / Field` Ribbon tab;
  - the Overview `Open 3D Field View` action.
- Packaged smoke explicitly requires the Ribbon/Field surface and requires legacy Field button/dataset-tab navigation to be absent.

### Context and Analysis ownership
- Added `window.FoamLensContextStore` so Case/Region state is independent of `globalCaseSelect/globalRegionSelect`.
- Shared context selectors are now a presentation of the store; series filtering reads the context state rather than selector DOM.
- Analysis-derived curve creation is navigation-neutral: analysis modules no longer call `setDataView('timeseries')` or `setDataView('profile')`.
- Analysis Ribbon now exposes explicit **Open Time Series** and **Open Spatial Profile** result handoffs.
- Difference wording is explicit:
  - **2D Curve Δ** / **2D Curve Difference** for curve analysis;
  - **Strict 3D Δ** for field comparison.

### Validation evidence
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline validation: **SUCCESS**.
- Full 57-test manifest: **SUCCESS**, each test executed exactly once.
- Field View / permanent ownership / Ribbon navigation regressions: **SUCCESS**.
- Section ownership / anti-leak regression: **SUCCESS**.
- Multi-region context-store regression: **SUCCESS**.
- Analysis UI organization + navigation-neutral result regression: **SUCCESS**.
- Bilingual / overflow regressions: **SUCCESS**.
- Portable Windows executable build + packaged runtime smoke: **SUCCESS**.
- Installer build + installed-application smoke: **SUCCESS**.

### Run #782 artifacts
- `FoamLens-Windows-v1.5.1`
  - artifact id: `11388442160`;
  - size: `135,262,559 bytes`;
  - digest: `sha256:6de06d22abb3c7df180c3c5e23935fc763b818734197691d343b19a9d92a9f69`.
- `FoamLens-VTK-streamline-validation`
  - artifact id: `11388911110`;
  - size: `30,899 bytes`;
  - digest: `sha256:d7e3fab2b3f5931f91df4c291bb3d1db173088fa6317c59bc46ca445e648fb86`.
- `QuickCup-MultiCase-Windows-runtime`
  - artifact id: `11387858833`;
  - size: `326,074,466 bytes`;
  - digest: `sha256:c86f68a410f791890a0c2f842258fa08414d281f91449631f2b126ccce374831`.

### Remaining structural boundary
- The singleton interactive 2D chart remains shared by Data / Analysis / Field. Separating it requires preserving the existing hover, pins, legend drag/resize, export and plot interaction semantics; this is intentionally left as the next isolated architecture block rather than replacing safe ownership work with a fragile overlay.


## 2026-10-06 — v1.6.0 stable 2D Plot Surface architecture validated

- Development branch: `development/v1.6.0-ux-coherence`.
- Validated product head: `48599763a1c8bdbe9b6445f5ee361c88f9c91e7b`.
- GitHub Actions run **#792** (`37424239577`): **SUCCESS**.
- No merge to `main` and no v1.6.0 public release were performed.

### Final shared-renderer bridge removed
- Added `v14-zy-plot-surfaces.js` with a single `FoamLensPlotSurfaces` controller.
- Data, Analysis and Field now own three persistent `.chartwrap` surfaces:
  - Data → `#chartViewport`;
  - Analysis → `#chartViewport`;
  - Field → `#fw2DHost`.
- Surface changes no longer move a chart node between workspaces.
- The existing scientific renderer remains single-source: `draw()`, `renderExportComposition()`, plot-state calculations and export code are reused rather than copied.
- Legacy compatibility is maintained by switching the canonical internal IDs (`canvas`, `tooltip`, `canvasSelection`, `previewBadge`, etc.) to the active stable surface. Inactive surfaces keep scoped IDs.
- `bindPlotCanvasInteractions(canvas)` now binds the same hover, pins, figure selection, legend drag/resize and pointer behavior to every stable surface.
- Data / Analysis / Field preserve per-surface 2D view state, pinned points and active-series identity when switching workspaces.
- The controller intentionally does **not** use fixed/absolute overlay portals.

### Field cleanup
- Removed the final 2D `appendChild(chart)` path.
- Removed `fwRestoreCompanionNodes()`.
- Removed dead `fwRemember()`, `fwRestore()` and `fwMove()` origin/reparenting helpers.
- `fw2DHost` now receives a Field-owned plot surface once and keeps it permanently.

### Runtime proof
The packaged smoke now performs an actual workspace cycle:
1. starts in Field and verifies the canonical canvas belongs to Field;
2. enters Data and selects Data Catalog;
3. enters Analysis and verifies the canonical canvas belongs to Analysis;
4. returns to Data and verifies Data Catalog state is restored;
5. returns to Field and verifies the canonical canvas belongs to Field again;
6. verifies Data / Analysis / Field parent elements are unchanged throughout.

### Regression prevention
- Added `desktop/tests/plot-surfaces.test.cjs`.
- CI now fails if:
  - the Field workspace reintroduces chart reparenting/restoration;
  - stable Data / Analysis / Field surfaces disappear;
  - canvas interactions stop being reusable;
  - the controller introduces an overlay portal;
  - surface state preservation is removed;
  - packaged runtime surface cycling is no longer asserted.
- CI manifest now contains **58** test files, each executed exactly once.

### Validation evidence
- Real OpenFOAM QuickCup regression: **SUCCESS**.
- Independent B13 VTK streamline validation: **SUCCESS**.
- Stable 2D Plot Surface regression: **SUCCESS**.
- Section ownership / anti-leak regression: **SUCCESS**.
- Persistent Field Workspace UX regression: **SUCCESS**.
- Analysis UI organization regression: **SUCCESS**.
- Full 58-test manifest: **SUCCESS**.
- Portable Windows executable + Data/Analysis/Field surface-cycle smoke: **SUCCESS**.
- Installer build + installed-application surface-cycle smoke: **SUCCESS**.

### Run #792 artifacts
- `FoamLens-Windows-v1.5.1`
  - artifact id: `11395065711`;
  - size: `135,266,803 bytes`;
  - digest: `sha256:cdc7dcee35bda84db3e615272ac9e97e33be232e8959a2db3b64c05567ef4051`.
- `FoamLens-VTK-streamline-validation`
  - artifact id: `11393949416`;
  - size: `30,899 bytes`;
  - digest: `sha256:5dfe071908498cca06a83b9400e8da1f31b323966e607039726c3471dbccf9f1`.
- `QuickCup-MultiCase-Windows-runtime`
  - artifact id: `11394231176`;
  - size: `326,074,466 bytes`;
  - digest: `sha256:9b075833ad5c1e00b5396fc6d544881d6f362b819cb1c906415d380535f2cb0d`.

### Architecture status
- The previous UX-07 / UX-12 singleton-chart compatibility boundary is **closed**.
- There is no remaining intentional chart reparenting bridge between Data, Analysis and Field.

## 2026-10-06 — GitHub Copilot agent delegation

Added repository-level Copilot instructions and custom App Maintainer, QA Regression and Release Manager agents. The contracts make scientific provenance, workspace ownership, 3D/Profile/Time-Series/Solver-Log separation, current-commit regression evidence, Windows build/smoke validation and updater integrity mandatory agent constraints.

Purpose: move bounded implementation, regression inspection and release preparation to repository agents while keeping cross-project ChatGPT focused on architecture and coordination.

No FoamLens scientific behavior, UI behavior, version or release artifact changed in this infrastructure-only update.

## 2026-10-06 — ChatGPT-ready task intake

Added `.github/ISSUE_TEMPLATE/chatgpt-task.yml` so new implementation/audit tasks can capture the desired outcome, evidence, scope, acceptance criteria, required validation and release permission up front.

Purpose: reduce repeated context reconstruction in future ChatGPT sessions and make repository work resumable from a bounded GitHub Issue without changing product behavior.
\n

## 2026-10-06 — Deterministic real-case packaged smoke selection

**Finding:** Windows build run `37434467481` passed the scientific/unit suite and packaged executable launch, but the real OpenFOAM packaged smoke failed after switching to `B13_prghPressure_airGapOF14`: the requested `metal / T / t=9.8` selection ended on `CoCell`.

**Evidence:** the QuickCup/VTK regression in the same workflow confirmed `T` exists in the `metal` region. The smoke helper used `dispatchEvent('change')` for an async case-change handler and only polled for the case ID/name; that condition could become true before `fvHandleCaseChange()` finished its awaited frame load. The still-running case load could then overwrite the smoke's requested field.

**Action:** the smoke-only helper now invokes and awaits `fvHandleCaseChange()` directly before applying region/field/time selection. Requested regions/fields now also fail immediately with an explicit list of available choices instead of silently retaining a default field.

**Scope:** smoke-test synchronization only; normal FoamLens user interaction and scientific field-selection behavior are unchanged.

**Validation status:** replacement `fix/deterministic-real-case-smoke` Windows CI is required before closing the finding.

### Follow-up validation correction

Replacement run `37437700568` reached the regression suite but stopped at `native-performance.test.cjs` because that source-level guard still required the obsolete polling implementation token `while(performance.now()-started<30000)`. This was test drift caused by the synchronization fix, not a product failure.

The guard now requires the new deterministic contract (`await fvHandleCaseChange()`) plus explicit unavailable-region/field diagnostics. A fresh Windows CI run is required.

### Validation complete

Replacement Windows CI run `37438147013` completed **SUCCESS** on commit `ed113c9637af9e0d98514eec77b775cd290f18e4`.

Validated in the successful run:
- real QuickCup/OpenFOAM regression;
- full frontend/scientific regression suite;
- native-performance guard updated for the awaited case-switch contract;
- portable Windows publish;
- packaged executable real-case smoke, including requested `metal / T / t=9.8`;
- installer build;
- installed-application smoke test.

Conclusion: the prior `CoCell` result was a smoke synchronization race, not missing `T` data. The deterministic smoke fix is validated and ready to merge. Merging is intentionally kept separate because a `main` desktop change invokes the repository's current main-branch release workflow.

### Release publication guard

During P0 reconciliation, the FoamLens workflow was found to publish a GitHub Release automatically for every qualifying `main` desktop push. That conflicts with the repository agent/release contract requiring explicit publication authorization and makes safe maintenance merges capable of producing unintended releases.

The workflow now keeps full CI/build/portable/installer validation on `main`, but `Publish GitHub Release` runs only for:
- an explicit `v*` tag; or
- manual `workflow_dispatch` with `publish=true`.

`auto-update.test.cjs` now guards this separation so future CI changes cannot silently restore implicit main-branch publication.

### Final branch validation after release-policy guard

Windows CI run `37439205812` completed **SUCCESS** on functional/workflow commit `47c9d75eb6e9866cff0dd14abef51092c17a072b`.

The successful run validates the combined change set:
- deterministic awaited real-case smoke switching;
- updated source-level smoke regression guard;
- full QuickCup/OpenFOAM and scientific/UI regression suite;
- portable packaged real-case smoke;
- installer build and installed-app smoke;
- explicit release-publication policy regression, with ordinary `main` pushes no longer sufficient to publish a GitHub Release.

The only later branch changes are documentation entries recording this evidence.

## 2026-10-06 — Official FoamLens identity adopted across active product surfaces

**Source of truth:** `realmichelduarte/Michel-Software-Standards/shared-assets/product-logos/foamlens` (approved concept: 3D field/focus surface).

**Migration:**
- vendored the canonical `official-app-icon.svg`, `official-mark.svg` and `official-lockup.svg` under `desktop/src/FoamLensDesktop/frontend/assets/branding`;
- replaced the legacy inline launch/sidebar/About marks and data-URI favicon with the canonical assets;
- replaced `Assets/FoamLens.ico` with a seven-size (16/24/32/48/64/128/256) Windows derivative of the approved app icon, preserving the existing EXE/taskbar/shortcut/installer wiring;
- embedded the canonical SVGs in the .NET assembly and materialized them into the local WebView app directory so packaged FoamLens remains self-contained;
- updated the bundle workflow to vendor the assets and added `official-branding.test.cjs` plus stronger ICO-size validation;
- extended the packaged smoke to require successful rendering of launch, sidebar and About official assets and to reject the former competing inline mark.

**Scope:** product identity only. Scientific analysis, OpenFOAM parsing, workspace behavior and release version are unchanged.

**Validation required:** Windows CI must pass the complete regression/build/portable/installer smoke path before Issue #14 is closed.

### Branding branch validation complete

Windows CI run `37442846439` completed **SUCCESS** on functional head `fbf5e38c1ffe1dcee8ed42b38c46682778a0cec6`.

Validated in the successful run:
- real QuickCup/OpenFOAM regression;
- complete scientific/UI regression suite;
- canonical FoamLens SVG blob identity;
- official Windows multi-resolution ICO packaging;
- portable EXE build and packaged smoke with launch/sidebar/About brand rendering;
- installer build and installed-application smoke;
- GitHub Release publication correctly skipped on the branding branch.

The branch is ready to merge without a version bump or release publication.

### Main-branch branding validation complete

Merged PR #18 as `1b8213af89a2539e7da77cd532e389f001831c89`.

Main-branch Windows CI run `37443720415` completed **SUCCESS** and independently revalidated:
- canonical FoamLens SVG identity and local packaging;
- official multi-resolution Windows icon;
- complete scientific/UI regression suite;
- portable executable smoke;
- installer build and installed-app smoke.

`Publish GitHub Release` was **skipped**, confirming that the branding migration did not publish a new FoamLens version.

**Status:** official FoamLens logo adoption is complete across the active Windows/startup/About/in-app surfaces covered by Issue #14.
## 2026-10-06 — Chat-driven release publication enabled

- Release workflow policy changed so a push to `main` whose head commit message starts with `release:` publishes the validated GitHub Release automatically after all CI gates pass.
- Ordinary `main` pushes remain validation-only and do not publish releases.
- Manual `workflow_dispatch publish=true` and tag-triggered publication remain supported as fallback paths, but are no longer required for releases initiated from ChatGPT/GitHub tooling.
- Updated release-policy regressions in `version-consistency.test.cjs` and `auto-update.test.cjs` to enforce the new explicit `release:` intent gate.
- Validation: workflow run #853 passed QuickCup/OpenFOAM + VTK, full desktop regression suite, portable Windows smoke, installed-app smoke, checksums, artifact upload, and `Publish GitHub Release`.
- Published public release: `FoamLens v1.6.0` with portable EXE, installer EXE, and both SHA-256 checksum assets.
- State: COMPLETE. Future FoamLens releases can be initiated directly from chat by committing an explicit `release:` change to `main`; no manual tag creation or Actions UI step is required.



## 2026-10-06 — v1.6.1 Field command-surface continuation

**Branch:** `development/v1.6.1-field-command-surface`.

### Findings
- Field's contextual controls already had correct permanent ownership, but were rendered as a fixed floating Inspector instead of using the application's sidebar.
- The canonical frame-cache selector (`256 MB / 512 MB / 1 GB / 2 GB`) remained buried inside 3D controls while the canonical physical-time transport had already moved to the Ribbon.
- The Field Ribbon still allowed horizontal overflow despite the command surface containing enough groups to require wrapping.
- Field view/layout transitions could request both the 3D renderer and 2D plot renderer even when only one surface was visible.

### Actions
- Reused the existing canonical Field control trees and moved `fwControlsDrawer` into the real application sidebar; no mirror selectors were introduced.
- The sidebar remains contextual: 3D/Split shows 3D controls, while Spatial Profile / Time Series / Solver Logs show their existing owned 2D controls.
- Kept `fvCase / fvRegion / fvField / fvComponent` as the authoritative selectors inside the Field sidebar.
- Moved the existing `fvCacheLimit` and `fvCacheReadout` beside the existing `fwTimeTransport` in the Field Ribbon.
- Moved the existing Split companion chooser into the Ribbon and hid the now-redundant internal Field workspace bar while the Ribbon is active.
- Field Ribbon groups now wrap instead of requiring horizontal scrolling.
- Added requestAnimationFrame render coalescing so hidden 2D/3D surfaces are not redrawn simply because the layout changed.
- Removed a second multi-view render cascade: `fcUpdateLayout()` previously called the primary `fvRender()` and then rendered View B / difference / Views C-D again even though the patched primary renderer already cascades to those views.
- Verified Views C and D retain independent `Case / Region / Field / Component` selectors and added an explicit regression contract for them.

### Regression contract
Updated Field workspace, Ribbon, Field View and final UX audit tests to require the contextual sidebar, canonical cache placement, wrapped Ribbon command surface and render coalescing.

### Validation status
Branch CI is required on the final head before promotion to `main`. No release publication is authorized by this entry.

### 2026-10-06 Windows packaged-smoke follow-up
- Branch workflow run `37529035320` passed the scientific/UI regression suite and portable publish step, then failed specifically in `Smoke-test packaged FoamLens executable`.
- The packaged runtime evidence showed the app, Ribbon, 3D runtime and WebView2 video smoke all started successfully. The failing assertion was `highResRerendered=false` during the 1800×1200 primary 3D export smoke.
- Root cause: `fcUpdateLayout()` could leave a coalesced `requestAnimationFrame` pending. If high-resolution export started before that frame executed, the deferred normal-layout render could resize the primary canvas back to viewport dimensions before the export capture verified the requested pixel size.
- Fix: multi-view layout rendering now preserves the unpatched primary renderer as `fvRender.__fcBase`, renders the primary and comparison views exactly once per coalesced layout pass, and exposes `fcFlushLayoutRender()` to cancel/flush a pending layout render. Multi-panel export flushes that work before explicit high-resolution rendering.
- Regression coverage now requires the flush/cancel path and the high-resolution export integration. The intentionally independent visual-settings smoke state (`fcSyncVisuals=false`) was confirmed not to be a failure criterion.
- Replacement Windows CI on the final branch head remains required before merge/release promotion.


### 2026-10-06 — v1.6.1 About / identity reconciliation
- Replaced the legacy embedded About portrait with the canonical 2026-10-06 Michel Duarte portrait from `Michel-Software-Standards` (blob `be4d18572bec28d53783cd4db05cb6cd289a7916`) and vendored it locally so packaged FoamLens remains self-contained.
- Added the official Michel's Lab parent-brand lockup from the canonical master asset (blob `7819ef5c7d1a5c338c67c9bbd517e5448724a5cf`) inside the author/studio block, preserving the required Product → Author → Michel's Lab → Social hierarchy.
- Kept the existing social controls but reconciled their targets to the canonical URLs in `brand/developer-profile.json`.
- Removed stale About literals `FoamLens · v39` and `Desktop v1.3.2`; About now exposes frontend v51 plus the shared Desktop-version label.
- Removed the packaged-host dependency on the historical `1.4.9 → 1.6.0` HTML replacement. The Windows host now injects its assembly version as isolated `data-foamlens-desktop-version` state on the root element, while visible version labels keep using `data-desktop-version`; the standalone frontend uses the current public Desktop version as fallback.
- Field View's version dialog now reads the shared `flDesktopVersion()` helper instead of hard-coding `Desktop v1.6.0`.
- Extended branding/version regressions and packaged smoke to require the canonical portrait and Michel's Lab lockup to render successfully.
- Added `desktop/tests/findings-export.test.cjs` and wired it exactly once into Windows CI. The regression parses v22 and protects provenance fields, heavy-array exclusion, evidence-vs-inference guidance, Markdown/JSON exports, Copy for ChatGPT, GitHub issue handoff, and both Workspace/Review attachment points.
- Current-head Windows CI is required before this block is considered validated. No version bump or release publication is authorized by this entry.

## 2026-10-06 — Intelligent Michel's Lab brand-adoption guidance

Repository instructions now explicitly route logo, launcher, splash/startup and About work through the Michel-Software-Standards Product Identity Standard and Brand Adoption Playbook.

The required interpretation is structural integration rather than sticker placement: replace active legacy identity, adapt canonical geometry to the existing product design language, preserve unrelated behavior, validate the build, and keep release publication separate unless explicitly authorized.


### 2026-10-06 — Packaged launch-readiness smoke hardening
- Windows runs `37537064322` (#870) and `37537319500` (#872) both reached successful navigation and `document.readyState=complete`, then failed the immediate `document.body.innerText.includes('FoamLens')` assertion before any scientific/runtime smoke work.
- Source and bundle inspection confirmed that the launch surface, `#launchTitle`, app shell, closing body and inline JavaScript remained present and that the workflow rebuilt `AppBundle.zip` from the current frontend before publishing.
- **Superseded diagnosis:** the initial hypothesis blamed faster navigation after removing the embedded portrait. Later DOM evidence disproved that: the smoke was correctly observing a document whose root content had been replaced.
- The packaged smoke now waits up to 10 seconds for the actual `#launchTitle` to contain `FoamLens`, be displayed/visible, and have non-zero rendered dimensions. Failure retains diagnostic evidence for title text/display/visibility/size, body display/visibility/classes/text length, ready state and URL.
- This is a stronger visual-readiness gate than the former one-shot body-text assertion; it does not accept a hidden or zero-size launch surface.
- `desktop/tests/official-branding.test.cjs` protects both the bounded wait and its blank-screen diagnostics. Replacement current-head Windows CI remains required.


### 2026-10-06 — Root cause of packaged blank document
- Runs #870–#891 progressively proved the bundle, materialized `index.html`, requested navigation and HTTP response were all present. Run #891 finally captured `document.documentElement.outerHTML` as `<html lang="en" data-desktop-version="1.6.0">Desktop v1.6.0</html>`.
- Root cause: the v1.6.1 version cleanup stored assembly version on the root `<html>` element using the same `data-desktop-version` attribute used by visible labels. `flSyncVersionLabels()` intentionally updates every `[data-desktop-version]` element via `textContent`; because the root element matched, it erased the complete `<head>` and `<body>`.
- Fix: runtime version state now uses the isolated `data-foamlens-desktop-version` key and `flDesktopVersion()` reads `document.documentElement.dataset.foamLensDesktopVersion`. Visible launch/sidebar/footer/About labels retain `data-desktop-version`.
- Removed the temporary `WebResourceRequested` local-origin serving experiments and restored the previously validated `SetVirtualHostNameToFolderMapping` architecture. The stronger smoke diagnostics, NavigationId binding, materialized-frontend validation and AppBundle integrity gate remain.
- Added regression assertions that forbid `data-desktop-version` on the root `<html>` element and require the isolated runtime-version key. Current-head Windows CI is required before promotion.


### 2026-10-06 — Packaged branding readiness follow-up
- Windows run #896 confirmed the blank-document root cause was fixed: `#launchTitle` rendered visibly, the full DOM remained present, and the document title reported `FoamLens v51 · Desktop v1.6.0 — by Michel Duarte`.
- The next smoke failure moved forward to the official-branding gate. The previous gate checked five images immediately after launch and could fail before hidden About assets completed image decode.
- The host now validates that the materialized official FoamLens lockup/mark plus canonical Michel Duarte portrait and Michel's Lab lockup exist and are non-empty before WebView initialization.
- Packaged branding smoke now waits up to 10 seconds for each required image to exist, be an `HTMLImageElement`, complete decoding, and report non-zero natural dimensions; failures preserve per-image `src`, `complete`, `naturalWidth`, and `naturalHeight`.
- Current-head Windows CI remains required before merge/release promotion.


### 2026-10-07 — immutable portrait and restored parent-brand authority
- Master authority changed after the earlier v1.6.1 About work. The exact user-provided canonical Michel Duarte portrait is now `shared-assets/michel_duarte_avatar.jpg`, Git blob `18fe1a68722850c3d8f918dc0799f46ffeb6dbaf`, 1440×1920, and is immutable. Interim portrait blobs `be4d1857…` and `9454e22e…` are rejected.
- Michel's Lab restored the physical production lockup source. FoamLens now vendors `shared-assets/michels-lab/official-lockup.png` byte-for-byte as `assets/branding/michels-lab/official-lockup.png`, Git blob `7fd48093968b31ddacd3098f5b15d962de580652`, 2172×724.
- Removed the temporary/local repaired lockup derivative and all runtime data-URI/base64 rewriting of About raster assets. Presentation sizing/cropping remains render-time only.
- Removed the Windows CI raster re-export/recompression diagnostic because it violated the immutable portrait contract.
- Synced the managed Michel's Lab child-agent contract to `2026-10-06.3`.
- About retains Product → Author → Michel's Lab → Social ordering and now exposes the QA-recognized parent-brand path.
- Current-head Windows CI remains required before this work can be marked verified. No release publication is authorized by this entry.
### 2026-10-07 — v1.6.1 current-head branding gate and Windows validation
- Windows run #909 (commit `340341a9b791158a10be8800163e49aa5d568b30`) passed the real OpenFOAM / VTK job and reached the Desktop regression suite, then failed only at `desktop/tests/official-branding.test.cjs` with `Materialized frontend validation does not require michels-lab/official-lockup.png`.
- The product host was already correct: `Program.cs` requires the canonical parent-brand asset through `Path.Combine("assets", "branding", "michels-lab", "official-lockup.png")`. The regression test incorrectly required the slash-separated path to appear as one literal source string, producing a false negative.
- Commit `51f5517a9852327164929cc209cb580211c31791` changes only the branding regression contract so it accepts either a literal asset path or the equivalent C# `Path.Combine` expression. About layout, canonical portrait bytes, Michel's Lab lockup bytes and runtime asset handling were not changed.
- Windows run #910 on `51f5517a9852327164929cc209cb580211c31791` completed successfully. Evidence includes real QuickCup integration, independent VTK streamline validation, Windows-safe multi-case 3D fixture generation, embedded bundle integrity, official branding, Field View / strict 3D difference coverage, Findings handoff, multi-panel performance/export, persistent Field Workspace and cross-session state, Ribbon/anti-leak/final UX gates, portable executable smoke, SHA-256 generation, installer build, installer SHA-256 generation, and actual install + installed-app smoke.
- Optional Authenticode steps were skipped because no signing certificate is configured. GitHub Release publication was also skipped, as intended for an unpromoted development branch.
- The older `development/v1.6.1-ui-polish` branch was reviewed before promotion. Its two unique commits only move the canonical frame-cache selector beside playback and guard that placement; the active v1.6.1 branch already contains a stronger implementation that moves the real cache selector plus cache readout beside the shared playback transport, wraps the Field Ribbon and prevents horizontal Ribbon scrolling. No redundant cherry-pick is required.
- No version bump, merge, tag or release publication is authorized by this entry.
### 2026-10-06 — FoamLens Desktop v1.6.1 stable release
- User explicitly authorized the stable v1.6.1 promotion.
- Release-preparation commit `f41fc44c76ffdfd2bc03e33754070cfdc85adf0c` bumped Desktop, assembly/file, frontend fallback, installer fallback, README and release-contract expectations to v1.6.1 and dated the v1.6.1 changelog.
- Candidate Windows CI run #911 (`37558931918`) completed successfully at the exact v1.6.1 candidate head, including QuickCup/VTK, the complete scientific/UI regression suite, portable smoke, installer build, checksums, actual installation and installed-app smoke.
- PR #19 merged to `main` as release commit `45d18c43b845fafb45c9497aaa011d92c64d5b8c`.
- Main release run #912 (`37559553035`) completed successfully and passed the `Publish GitHub Release` gate after re-running the full validation suite on the merged tree.
- GitHub Release `v1.6.1` is stable (`draft=false`, `prerelease=false`) and is the repository's latest release.
- Published assets: `FoamLens-Portable-v1.6.1.exe`, `FoamLens-Portable-v1.6.1.exe.sha256`, `FoamLens-Setup-v1.6.1.exe`, and `FoamLens-Setup-v1.6.1.exe.sha256`.
- Optional Authenticode signing remains unavailable because no Windows publisher certificate is configured; this does not affect the completed checksum, packaging, install or runtime smoke gates.

### 2026-10-06 — Microsoft Store MSIX channel started from live Partner Center identity
- The user created/reserved the live FoamLens Microsoft Store product and supplied the actual Product Identity values from Partner Center.
- Canonical Store identity is `MichelDuarte.FoamLens` / `CN=D2024BFC-8238-4063-A8DD-A91208327224` / publisher display name `Michel Duarte`, Store ID `9P0PTHSQ89LL`.
- Added a separate `distribution/microsoft-store-msix` implementation path modeled on the proven Michel's Life Store packaging pattern without changing the public FoamLens v1.6.1 direct-release channel.
- The Store build uses a compile-time `FOAMLENS_STORE` channel: automatic GitHub release checks are skipped, the GitHub update Ribbon action is not mounted, and a manual bridge call is guarded with a Microsoft Store update message.
- Added a Partner Center identity source, MSIX manifest template, Store assets generator, manifest renderer, Store source smoke checks, a dedicated Store MSIX workflow, and the Store contract regression in the normal Desktop suite.
- The dedicated Store workflow builds the same self-contained FoamLens Desktop code, smoke-tests the Store executable before packaging, creates/unpacks/verifies the x64 MSIX, validates the live Partner Center identity, creates SHA-256 evidence, and uploads the unsigned MSIX only as a CI artifact.
- Store signing/certification/publication are intentionally not claimed here; Microsoft Store provider evidence remains pending until Partner Center accepts the package.
- Windows CI #913 reached the new Store contract after all preceding version/updater/scientific checks passed, then exposed a portability defect in the new test: it matched one exact LF + indentation sequence. The implementation itself was correct and the dedicated Store workflow had already compiled/smoke-tested/packed it successfully. The contract was hardened to a whitespace/CRLF-tolerant regex; no Store runtime behavior changed.
- CI #914 exposed that the CRLF-tolerant test fix itself contained a literal `\\n` token outside a JavaScript string, causing a syntax error before the assertion could run. The test source was corrected to contain a real newline and both Store validation paths now run `node --check desktop/tests/store-msix.test.cjs` before executing the contract. No product/runtime/MSIX behavior changed.
- Full Windows CI #915 passed the Store contract, all scientific/UI regressions and portable smoke, then exposed a real direct-installer packaging regression: the second MSBuild PropertyGroup made the PowerShell XML version read produce a trailing-space value. Inno Setup created `FoamLens-Setup-v1.6.1.exe`, while Copy-Item searched for `FoamLens-Setup-v1.6.1 .exe`. The Store constant is now conditional inside the existing primary PropertyGroup and both direct/Store version resolvers trim the XML value. Product version remains 1.6.1.

### 2026-10-07 — Post-v1.6.1 hardening from master multi-channel audit
- Removed the stale DesktopVersion fallback `1.6.0`; missing assembly version metadata now fails explicitly instead of silently impersonating an older release.
- Replaced two v1.6.0 runtime-smoke diagnostic labels with `DesktopVersionText` and removed the stale versioned Field View source header.
- Extended `version-consistency.test.cjs` to reject any real semantic-version literal used as a null-coalescing runtime fallback.
- Microsoft Store MSIX workflow now validates pushes to `main` as well as `distribution/**`, preventing future shared-source changes from bypassing the Store channel.
- No release/tag/publication action is part of this hardening change.
- CI #918 exposed one remaining test-only version pin: `native-performance.test.cjs` still required the historical literal `FoamLens v1.6.0 3D runtime UI smoke passed`. The product implementation had correctly moved to `DesktopVersionText`; the regression assertion was updated to protect the version-derived behavior rather than a historical release string.


## 2026-10-07 — Repository transferred to Michel's Lab organization

**Change:** GitHub ownership moved from `realmichelduarte/FoamLens` to `michels-lab/FoamLens`.

**Active references updated:**
- `.michelslab/project.yml` now identifies `michels-lab/FoamLens` and `michels-lab/Michel-Software-Standards` as the current project and shared authority.
- `MICHELS_LAB_PROJECT.md`, `AGENTS.md`, and `.github/copilot-instructions.md` now point to the organization-owned standards repository.
- Desktop updater release discovery and fallback release URLs now target `michels-lab/FoamLens` directly instead of relying on GitHub's old-owner redirect.
- Updater contract test updated to the canonical organization endpoint.

**Preserved intentionally:** personal developer/social links remain under `realmichelduarte`; the QuickCup research fixture remains `realmichelduarte/QuickCup-Solidification`.

**Validation state:** repository transfer and admin/push access verified. Branch CI/build validation is required before merge; historical log references are preserved as historical evidence.

### 2026-10-07 — Field Mapping physical-dimension guard (pending CI)
- Audit found that `fmSuggestMappingsWithMetadata` could select a name-matched field despite conflicting explicit SI dimensions, incorrectly attributing physical meaning to the data.
- Known-dimension roles (temperature, velocity, density, vorticity, thermal/density gradients) now reject contradictory metadata before scoring candidates. If metadata is absent, name-based suggestions remain available.
- Added regressions for swapped names, rejected incompatible mapping, and missing-dimension fallback.
- Scientific comparison and UI ownership are intentionally unchanged. Validation: PR CI pending; no release or `main` promotion authorized.

### 2026-10-08 — Candidate closure v1.6.2 (release validation required)
- Combined post-v1.6.1 Field Mapping dimension safety with corrected About iconography and canonical Michel's Lab slogan, keeping immutable identity assets unchanged.
- Synchronized C# Desktop, installer, frontend fallback, README and version-contract test to candidate 1.6.2.
- Windows CI #923–#926 passed for intermediate source commits. The new candidate commit, final merge, direct install and Store MSIX remain unverified until current-SHA CI completes.
- No claim of Store certification, signing or release publication before actual evidence.

### 2026-10-08 — Temporal comparison dimensional guard (pending final candidate CI)
- Audited dimensional comparison paths: strict 3D delta already refuses differing field/component/association/dimensions; temporal 2D quantitative comparison did not.
- Candidate now refuses A−B, RMSE, percent, export and derived-curve generation when source SI dimensions or explicit units contradict. Native alignment remains allowed for independent-series visualization.
- Added regression coverage for incompatible temperature/pressure dimensions, same-dimension differently scaled/displayed units, absent metadata, and gate wiring.
- Missing metadata remains explicitly not proof of compatibility; do not manufacture dimensions. Final Windows and Store validation still required before release.

### 2026-10-08 — FoamLens launch visual-regression incident and cross-app prevention
- User screenshot of stable v1.6.2 revealed visually incorrect startup identity despite green packaged CI. Root causes: competing `.launchMark` rules including an older `248px!important` forced a tiny lockup, canonical lockup SVG contains dark wordmark text on a dark surface, and a second oversized `FoamLens` h1 duplicated the product name.
- Candidate branch `fix/launch-brand-visual-gate` replaces startup lockup with canonical mark + one readable semantic h1 and themed, contour-derived hero layout; does not modify canonical SVG/portrait/logo bytes or analysis logic.
- Added actual WebView2 rendered dark/light contrast, mark size and hierarchy checks; portable and installed launcher screenshots are now mandatory CI artifacts for **human review**, not automatically treated as visually approved.
- Main `michels-lab/Michel-Software-Standards` has versioned cross-app rendered-brand acceptance rules and QA/Agent/Release Governor gates; child agent contract is synchronized on the FoamLens fix branch.
- Current stable v1.6.2 is unchanged; no new release is authorized. Validation/evidence of candidate screenshot review remains pending until CI completes and output is inspected.

### 2026-10-08 — Brand/visual release gate hardening after v1.6.2
- Found a live localized About regression: `syncLanguage()` overwrote the canonical `TOOLS WITH IDENTITY.` with the obsolete studio slogan in EN and ES. Fixed both dictionaries and replaced the dark-text product lockup on About with the untouched canonical mark, visibly preserved in compact layouts.
- Added actual packaged WebView2 Home/About screenshot and measured identity checks at wide + compact viewport emulations, including canonical portrait/studio, readable social network names/icons, scrolling and Close.
- Vendored the master's fail-closed UI evidence validator and added immutable screenshot manifests bound to the exact source SHA and installer/MSIX artifact SHA-256. The Store visual capture is from the running unpacked Store executable and does **not** establish installed/signed Store-package verification.
- Removed direct GitHub Release publication from Windows `build` and moved it behind a separate `publish` job using `visual-release-approval`; this job refuses to publish without an independent real GitHub environment approval record and same-SHA/installer screenshot evidence. Configuring at least one human required reviewer for that GitHub Environment is an external prerequisite. Until configured, automatic publication is intentionally blocked.
- No new release was authorized; latest stable stays v1.6.2. Preserve the canonical product mark and Michel's Lab asset bytes.

### 2026-10-08 — Unified FoamLens UX redesign (candidate, visual QA pending)
- Root issue: accepted brand SVG files were placed into unrelated, oversized launch/About/sidebar cards while Data/3D/Analysis owned inconsistent toolbar, state and panel semantics. User requested a single product-native UI based on FoamLens's layered field geometry and retained usability under panel collapse.
- Consolidated compact About product→author+studio→contacts composition, with five social icons/names above fold at normal desktop sizes and real WebView2 bounds gate, preserving official portraits/logos byte-for-byte.
- Added fixed application identity/name and permanent About/Updates global actions; legacy collapsible sidebar branding is hidden when Ribbon shell is active; Store-channel Updates explains Microsoft Store ownership.
- Field ribbon now uses compact primary command row and one-at-a-time Inspect/Compare/Camera subbars, with optional cache controls; all 3D navigation buttons moved to a docked toolbar outside scientific viewport; camera directions collapsed.
- Data hides 3D case comparison sidebar settings; default startup uses single Field 3D view, explicit imported Workspace compare remains opt-in; Compare 3D reveals view-B inspector controls.
- Native OpenFOAM large-field progress now owns a push/pop lifecycle, displays non-fabricated stalled/waiting feedback and clears its timer and toast in finally.
- Added static regression guards, but runtime screenshots of actual Windows Data/Field/Analysis/regular About still require inspection and acceptance. This is not a new release and does not change canonical assets.

## 2026-10-08 — PR #32 integration on current main (candidate, not a release)

- Rebased the cohesive Field/Data design changes from `design/foamlens-cohesive-ui-20261008` onto main `ef400dcee2c221a807f889b32b17dcf1da5c9524` by constructing a two-parent reconciliation commit.
- Retained the newer About changes from PR #34 (paired product/studio design, five named socials visible in the initial viewport) instead of restoring superseded About CSS/markup.
- Moved About/Updates to persistent chrome, added a one-at-a-time 3D contextual ribbon, default single 3D viewport, Data sidebar scoping, OpenFOAM load feedback and global design tokens.
- Corrected the packaged Windows runtime smoke to expect persistent `flGlobalUpdates` instead of deleted `flRaCheckUpdates`. Earlier failed Windows #37749410491 due solely to `missingActions:["flRaCheckUpdates"]` in its runtime Ribbon assertion; the real OpenFOAM fixture passed.
- Preserved PR #33 policy: automated visual evidence and artifact integrity remain mandatory; owner visual review occurs after publication, not as a manual pre-release blocking gate.
- Same-SHA Windows and Store CI are **pending** for the resulting integration commit. Do not declare a new release from this log entry.

## 2026-10-08 — Authorized FoamLens Desktop v1.7.0 release

- User explicitly requested `dale release` after FoamLens PR #32 was merged into `main` at `b7def31cffbe3044e6663ae5964c11bd9661d343`.
- Exact-HEAD Windows CI #37757447075 and Microsoft Store MSIX CI #37757447024 were both SUCCESS before the release version bump.
- Prepared Desktop, installer, frontend fallback, README and version-contract tests for v1.7.0; v51 remains the embedded frontend version.
- Reconciled a stale GitHub release `publish` job that still required a pre-release human approval although the owner explicitly chooses to inspect rendered visuals after release. Kept automated runtime screenshot, checksum, provenance and exact-artifact release gates mandatory.
- Release authorization triggers a `release:` commit on main and full same-SHA Windows / QuickCup / Store workflows. **At commit time, publication is pending current release SHA checks, not yet verified.**
- No assertion of signed binaries, Microsoft Store certification or Partner Center publication.

### 2026-10-08 — v1.7.0 publication verified (post-release audit)

- Authorized release commit: `2f8ec4af09e679af889f6b5d8ca4936a9ae519bc` (`release: FoamLens Desktop v1.7.0`).
- Exact release-SHA Windows Actions run `37807950228` completed **SUCCESS**: real QuickCup regression, frontend/scientific tests, portable execution, installer installation/launch, and exact-artifact Home/About screenshot integrity validation. Separate `publish` job completed **SUCCESS**.
- Exact release-SHA Microsoft Store MSIX Actions run `37807949937` completed **SUCCESS**; artifact `FoamLens-Store-v1.7.0` produced. Store acceptance/Partner Center publication remains **not verified**; package is unsigned for Store submission and is not a direct-download installer.
- GitHub stable release `v1.7.0` published at `2026-10-08T16:27:17Z`: https://github.com/michels-lab/FoamLens/releases/tag/v1.7.0 . Assets: `FoamLens-Portable-v1.7.0.exe` + `.sha256` and `FoamLens-Setup-v1.7.0.exe` + `.sha256`.
- Owner's visual review is post-release; CI screenshot-based gating remained mandatory. No Authenticode signature or Microsoft Store certification is implied.

## 2026-10-08 — Next-version FoamLens visual regression candidate (not released)

- User screenshots from v1.7.0 show a small launch logo, unapproved circular arcs/ticks in the purported canonical mark, uncentered launch composition, stacked/crowded Field Ribbon, hidden camera direction presets, two 3D viewports perceived as default, and inaccessible per-view case selectors in the sidebar.
- Master Michel's Lab draft PR #28 removes rejected arcs/ticks from three FoamLens SVGs; the wave/field concept remains. **Not approved or merged to master.** The Windows ICO derivative still needs regeneration and visual validation before any next release.
- FoamLens branch `design/foamlens-next-centered-launch-20261008` contains a candidate: large centered launch mark, centered content, arc-free brand source SVGs, compact single-row Field Ribbon, exclusive Inspect/Compare/Camera subbars, visible Front/Back/Left/Right/Top/Bottom/Isometric commands, and reparented orbit/pan/zoom tools so the canvas is not covered by a second toolbar.
- Field inspector exposes Case/Region choices for View A and optionally View B at the top; B remains hidden until explicit Compare. 3D comparison must not open on first Field entry due to implicit saved flags; scientific comparison and user's deliberate multi-view control remain available.
- Static visual checks and native geometry checks strengthened. **Candidate validation pending exact-head Windows / Store CI, owner review and Windows icon update.** Keep v1.7.0 unchanged; no new public release authorized.

### 2026-10-08 — Next UI candidate: exact-code CI verification

- Source candidate commit `c6489d741987d457b38d47b6bca4ce6397f1d63f` in draft FoamLens PR #35 passed the Windows CI run [#37813484567](https://github.com/michels-lab/FoamLens/actions/runs/37813484567): real QuickCup/VTK, scientific and JavaScript regression tests, packaged portable runtime smoke, actual Windows installation/runtime smoke, native Home/About screenshot evidence and artifact validation. The publication job correctly skipped because this is a design branch, not an authorized release.
- Same source candidate commit passed unsigned Microsoft Store MSIX build/smoke/evidence in CI [#37813484605](https://github.com/michels-lab/FoamLens/actions/runs/37813484605). Neither Microsoft Store publication nor signing is implied.
- Runtime visual checks measured a single-line Field Ribbon at 50px high with no primary-row overflow, mutually exclusive Inspect/Compare/Camera subbars, visible front/isometric camera presets, independent sidebar case/region selectors per view, a single 3D view by default, and the secondary canvas/selector hidden when comparison is off. Centered splash/launch dimensions and dark/light text contrast were validated with native WebView2.
- Earlier candidate CI failures were investigated and fixed: a missing generated CSS-array comma prevented Ribbon mounting; native smoke initially accessed an unexposed lexical variable instead of the official comparison API; and one existing Field View regression asserted a fragile adjacent source string rather than render order.
- **Next-release blockers:** Windows ICO is a stale raster derivative still potentially showing the owner-rejected arcs and must be regenerated from the corrected design, and Michel's Lab canonical branding PR #28 remains draft pending owner visual feedback. PR #35 remains draft; do not merge or release without resolving these items and explicit release authorization.

### 2026-10-08 — Regenerate rejected Windows/Store icon from the canonical source

- Resolved the remaining derivative drift: `tools/generate_windows_icon.py` now rasterizes the arc-free `official-app-icon.svg` using pinned `resvg_py==0.5.0` into seven lossless PNG-encoded Windows ICO sizes (16,24,32,48,64,128,256). Generated icon has neither circular-orbit brackets nor cardinal tick marks.
- Windows and Store packaging CI regenerate the ICO **before** compiling and run `--check` to ensure exact source parity. `windows-icon.test.cjs` validates all seven embedded PNG frames, dimensions, offsets and installer/desktop icon wiring; obsolete opaque `>100 KB` size assumption removed.
- Added candidate-only `sync-foamlens-icon.yml` to commit the generated ICO binary back into the FoamLens branch, then dispatch exact-current-head Windows and MSIX validation after the binary commit; a release never triggers from this design branch.
- Master Michel's Lab branding PR #28 is still under integration at the time of writing. Actual icon-sync workflow results and fresh CI remain **pending** until GitHub completes them; do not claim signed executables, Store approval or a new release.

### 2026-10-08 — ICO sync orchestration correction

- Initial stand-alone `sync-foamlens-icon.yml` run #37815926542 ended in a no-job workflow failure, so it is not a proven synchronization path and is removed to prevent false-green branding claims.
- The existing, already functional Store MSIX workflow now regenerates and validates the arc-free Windows ICO with the packaged executable, then (on `design/**` only) commits that exact generated binary to its source branch and dispatches Windows/Store checks against the resulting commit.
- Both Windows/Store build workflows generate/verify the source-bound icon before their actual .NET packaging. This prevents both stale binaries and false claims of a corrected icon when the Git tree still includes the old one.
- The generated binary commit, successful subsequent CI and canonical master PR merger remain **to be verified**; do not publish a new release from the design branch.

## 2026-10-08 — Owner indefinitely pauses Microsoft Store builds

- **Owner instruction:** stop generating FoamLens Microsoft Store versions and spending GitHub Actions resources on MSIX packages for **all future FoamLens releases** until the owner explicitly authorizes a restart. This pause includes auto-CI, manual jobs, uploads, submission and certification. Direct Windows releases continue normally.
- Disabled `.github/workflows/build-store-msix.yml` on `main` in commit `d91b3a2df06b4d8f517c94e016727db91ffc2623`: removed push triggers, left `workflow_dispatch` for archival visibility and added an unconditionally false owner-resumption job guard, so no Store runner is allocated even if a person manually clicks Run Workflow.
- Disabled the same Store workflow on development PR #35 (`design/foamlens-next-centered-launch-20261008`) at commit `92d59464c621f4c4f18df8dbb581bf1026410af1`. Windows CI now owns on-demand icon synchronization and only dispatches the Windows workflow, never Store.
- Microsoft Store workflows that started **before** this explicit pause completed already; no active Store runs needed cancellation at the time of inspection. The last Store run for the arc-free ICO candidate was `37816516921`, successful on commit `8ff70d1`. This does not indicate Store submission or publication.
- Added a durable owner-specific pause exception to master Michel's Lab policies `standards/PRIVACY_AND_STORE_STANDARD.md` and `standards/CI_CD_STANDARD.md` in `Michel-Software-Standards` commits `bf6d826`/`22473ea`. No resumption date was requested; only a **new explicit user instruction** reactivates MSIX builds.

## 2026-10-08 — PR #35 branch/main integration

- Reconciled the GitHub main Store pause and project audit with design branch changes without replacing the newer Windows UX fixes or canonical arc-free app icon. MSIX workflow on merged branch is the paused main version, with no `push` trigger and an unconditionally false job gate. Owner explicitly authorized integrating changes and releasing Windows, **not** Microsoft Store.
- Windows icon source/master and on-disk ICO are synchronized; PR #35 latest pre-integration Windows CI #37816512451 and MSIX CI #37816516921 succeeded on icon-sync SHA `8ff70d1`. The next release requires *fresh* current-head Windows validation; no new Store CI is requested.

## 2026-10-08 — Authorized FoamLens Desktop v1.8.0 Windows release

- User explicitly authorized merging all PR #35 changes and publishing the next FoamLens release. PR #35 successfully merged into `main` in commit `dbd3a23b8071d248f2168a2b8ed8a10c5eba0cb8`.
- Bumped assembly, installer, README, fallback version and version-consistency contract to **1.8.0**, retaining frontend v51. Wrote user-visible release notes for the corrected brand, centered Home launch, compact Field Ribbon, camera presets and case-per-view selectors.
- Release is dispatched by a `release: FoamLens Desktop v1.8.0` commit on `main`; actual binary publication is **pending exact-release-SHA QuickCup, packaged portable/installed Windows and screenshot-to-artifact integrity gates at commit time**. Do not claim the public release exists until GitHub release API confirms tag/assets.
- Microsoft Store MSIX auto-build, manual job, upload, signing and submission remain indefinitely **PAUSED** by explicit owner instruction. No MSIX run is required or authorized as part of v1.8.0.

### 2026-10-08 — Corrected inactive Microsoft Store gate before v1.8.0 publication

- Release candidate commit `d3a94b3d6d51feb727a784885ff658c9990c733b` triggered exact-SHA Windows run [#37819274733](https://github.com/michels-lab/FoamLens/actions/runs/37819274733). Real QuickCup regression **SUCCESS** and Windows icon generation/compilation succeeded, but the build **FAILED** in `desktop/tests/windows-icon.test.cjs` because an old cross-channel assertion demanded an active icon parity step inside the now-paused Microsoft Store workflow; the publish job correctly skipped. No public v1.8.0 existed after this failure.
- Updated the test to require exact-source icon parity in active Windows CI and only require parity inside MSIX CI when that channel is active. Paused Store status is checked via absence of `push` and the explicit false owner-resumption job guard, avoiding any Store build or weakening native icon validation.
- A fresh `release:` commit retriggers v1.8.0 Windows tests and publication; **new exact-head release status pending** until GitHub release API proves tag/assets. Microsoft Store still paused.

## 2026-10-08 — FoamLens Desktop v1.8.0 published and verified

- Release commit and exact Git tag: `235e230405b489b39bace7172a4082bb594557bb` (`v1.8.0`). GitHub release API confirms **published**, non-draft, non-prerelease at 2026-10-08T17:59:14Z: https://github.com/michels-lab/FoamLens/releases/tag/v1.8.0.
- Exact release-SHA GitHub Actions [Windows run #37819926553](https://github.com/michels-lab/FoamLens/actions/runs/37819926553) completed **SUCCESS** in all three jobs: real OpenFOAM QuickCup regression; Windows build with native source-derived arc-free icon, frontend scientific and visual regression suite, packaged portable and installed executable smoke; and automated verified-artifact release publication.
- Published asset inventory verified via GitHub release API: `FoamLens-Portable-v1.8.0.exe` (73,656,455 bytes), `FoamLens-Portable-v1.8.0.exe.sha256`, `FoamLens-Setup-v1.8.0.exe` (68,447,199 bytes), `FoamLens-Setup-v1.8.0.exe.sha256`.
- Tag ref `refs/tags/v1.8.0` points to the **same exact** commit as CI head and verified `main` at publication. Public binaries contain the previously merged PR #35 centered/arc-free launch, compact Field Ribbon, camera presets and per-view case selectors.
- **Microsoft Store remains paused indefinitely**: no MSIX build was triggered by the v1.8.0 release commit, and no Partner Center upload/submission/certification is claimed. Windows signing credentials were unavailable/unused; release does not imply Authenticode signature.
- Owner visually reviews the downloaded v1.8.0 after publication; CI cannot guarantee subjective design acceptance beyond runtime screenshots and geometry checks. Any follow-up refinements belong to a later version, not a silent overwrite of v1.8.0 artifacts.

## 2026-10-08 — Root-cause fix: Data 2D vs Field 3D ownership (next version, unreleased)

- User screenshot of desktop v1.8.0 exposed `Synchronized 3D case comparison` inside `Data → Load Data` below catalog filters, burying the legitimate Data plot choices. Owner explicitly requires architecture correction, not CSS masking.
- Root cause: `fvInstallUi()` created `fieldViewControls` *after* Data `catalogControls` inside Load Data and appended `fieldViewPanel` directly into the Data chart viewport, hoping a later first Field visit would reparent them. The 3D compare extension then mounted under those misplaced controls.
- Replaced the cross-module ownership with a dedicated hidden `flFieldBootstrapHost` under `document.body` marked `foamlensOwner=field`; all Field 3D controls/canvas and extensions originate there, then move only to the Field workspace's `fw3DControlsHost` and `fw3DHost`. They never originate or return to Data.
- Established explicit Data-owned `flDataComparisonCard` / `flDataComparisonHost` for 2D curve differences; advanced Analysis retains its independent scientific modules. Moved `differenceTools` out of the Analysis owner instead of duplicating its controls, preserving source/event bindings.
- Restored primary Data Ribbon choices **Time series, Spatial profiles, Solver logs, Catalog** plus **Compare 2D**. Profile horizontal/vertical line, time selection, multiple-height comparison and log solver controls are preserved. Analysis 2D Δ entry points now navigate to the same Data-owned comparison card.
- Added regression tests for DOM origin/ownership, sidebar state and Data Ribbon navigation; native WebView2 smoke checks the entire Data → Field → Data lifecycle, including that no Field controls/canvas ever become descendants of Data's Load Data/chart containers.
- **Pending:** exact-head Windows scientific/portable/installed CI and real UI review. No new public release authorized. Microsoft Store remains indefinitely paused.

## 2026-10-08 — v1.8.0 field comparison metadata and full-width desktop shell regression

- Owner's v1.8.0 screenshot still shows the second 3D viewport's verbose case/field/path text **drawn over the WebGL canvas**, clashing with the in-canvas legend; two statistical readout cards force values and units into 4 miniature columns, truncating scientific values.
- Root cause: `v14-z-field-compare.js` appended `.fcViewLabel` directly to each `.fvViewport` and gave it `position:absolute` / `bottom:12px`; the shared seven-value `.fcStatsCells` grid used four fixed columns with `overflow:hidden;text-overflow:ellipsis`.
- Structural fix: `fcComposeViewport` consistently separates a stable `.fcViewportScene` (WebGL canvas, time badge, legend, probe) from a flow-layout `.fcViewportCaption` (case/field/path, diagnostics) for primary, second, difference and extra 3D views; scientific stats now use responsive two-column values that wrap and retain units; legend ticks use bounded 3-column layout.
- New complaint: opening/resizing the settings sidebar shrinks/reflows the Field ribbon and changes font sizes; isometric and directional presets are not discoverable. Root cause: top header and Ribbon belong to the `.main` sidebar-dependent track, all tabs/actions use assorted `7/8/9/10px` typography and preset commands are buried in the Camera subbar.
- Reorganized shared `v15-ribbon-ui.js`: full-viewport fixed header and Ribbon measured via `ResizeObserver`, sidebar and workspace both start below this immutable global chrome; compact single-row action surface with consistent 10px labels, always-visible Isometric/Front/Top/Right shortcuts and remaining camera directions in Camera context, without reducing label sizes when the sidebar opens.
- Also repaired the initial ownership regression that exposed 3D comparison and animation blocks in Data before opening Field: `fwInstall` now mounts both Field controls and its viewport into the Field-owned DOM immediately. Data gained actual Catalog/Profiles/Time Series/Solver Logs/Compare Ribbon actions, restoring access to existing data views.
- Added source and native WebView2 geometry checks for long labels, no overlay, 2-column statistics, global chrome width before/after toggling settings, sidebar starting under Ribbon, uniform action typography, and live camera shortcuts.
- **Release status:** these are next-version **candidates**, not silent changes to published v1.8.0. Follow exact-head Windows CI; keep Microsoft Store indefinitely paused per owner instruction. Data-scientific enhancements and multi-region simultaneous geometry still require independent validation.


### Integration reconciliation — 2026-10-08
- Combined PR #37 Data-owned 2D / Field-owned 3D root-cause fix with PR #38 full-width Ribbon and non-overlapping 3D comparison captions in `integration/foamlens-data-field-viewport-20261008`. Ribbon retains #38 compact camera actions, #37 comparison panel ownership and routes both 2D Compare entrypoints to that Data-owned card.
- Windows/WebView2 and private QuickCup scientific validations for this integration HEAD remain **pending** until CI confirms. Actual desktop screenshots and installed UX must not be presumed successful. Microsoft Store stays paused; no release triggered.

- FoamLens `AGENTS.md` and Copilot instructions no longer demand a protected pre-release human screenshot approval. Automated rendered UI checks stay mandatory; owner review remains **post-release**, per the current master `RENDERED_UI_RELEASE_GATE.md`.
- Connector-side syntax parsing of 10 affected JS/test modules and 9 focused integration invariants passed on the integration branch. These are structural checks only, **not** a substitute for actual Windows/QuickCup/native screenshots or installed-app functionality.


## 2026-10-08 — 1024px Field Ribbon clipping & failed-build visual evidence
- Packaged Windows smoke passed real Data↔Field ownership and Ribbon navigation, then caught Field toolbar overflow at 1024px: scrollWidth=1352 against clientWidth=1024. UI fault, not a testing false positive.
- Field main Ribbon uses accessible, bounded icon-only actions under 1460px; labels remain in DOM and on hover/accessibility metadata. At <=760px redundant quick-camera icons yield to the Camera subbar. Full controls remain reachable; scientific scene is not resized or obscured by a second toolbar row.
- CI now uploads visual screenshots and native smoke logs even on failure, without uploading duplicate binaries. Await real Windows 1024px geometry validation; do not merge/release until exact-head full checks succeed.

## 2026-10-08 — Multi-region FieldScene prototype (issue #40, development only)

- **Architecture:** added actual physical-region scene layers to the existing Field WebGL canvas. Every discovered complete physical mesh region is listed and enabled by default, with per-region visibility, field selectors, opacity, Show all / Only primary buttons; primary region retains existing probe/vector/slice controls. Regions are **not** conflated with OpenFOAM processor partitions.
- **Data integrity:** each secondary region loads its own mesh and field through the existing OpenFOAM association/time parser. Only explicitly matching physical frame times are colored; an unavailable secondary field renders a visibly labeled neutral geometry-only shell if a single reconstructed mesh exists. Unreconstructed processor-only fallback does not fabricate a surface and reports the gap. Surface-face data deliberately use neutral shells pending separate boundary-aware material support rather than falsely coloring by cells.
- **Rendering:** each region allocates independent position/color/edge WebGL buffers in the SAME canvas and depth buffer; GPU buffers are released on scene changes. Camera fit computes the union of visible physical meshes. Transparency currently follows the existing WebGL alpha/depth behavior and is **not** order-independent transparency; true translucent interface compositing remains a separate validation item.
- **Unit/integration scope:** checked JS syntax, six pure-model invariants for deduplicated physical regions, exact physical times, missing time, camera union and invalid bounds. Added three Node regression tests exercising scene identity, exact time and union fit. These are **not** native Windows screenshots, scientific OpenFOAM case validation or proof of installed-app usability.
- **Integration:** this development branch is stacked on PR #39. Do not merge it directly into main until #39 is incorporated and native CI checks this exact multi-region HEAD. No Store build or release requested.
- **Remaining:** build/launch/functional and actual multiregion OpenFOAM fixture tests; robust internal face coloring for surface associations; occlusion/transparency and probe selection across all regions; export/video exact-frame and per-region controls; large case memory/performance and cancellation. No assertion that all issue #40 acceptance criteria are satisfied.

- **Subsequent hardening:** limit asynchronous region parsers to two at a time, publish independent region layers progressively, and cancel stale uploads by case/frame generation checks. GPU allocation now fails explicitly; user-visible per-region readouts survive UI/language refresh.
- **Within-region processor fallback:** a missing field at a physical frame may show neutral geometry composed from processor partitions belonging to **that same physical region only**; duplicate reconstructed meshes, absent partition snapshots and invalid topology are reported rather than guessed.
- **Additional executed checks:** mock WebGL rendered two separate region layers in one GL context (four draw calls) and released all eight GPU buffers; a partition-only geometry mock reconstructed exactly the two `solid` processors without including a `fluid` processor. Source syntax rechecked after each change. These are model/mock checks, not native/physical-fixture acceptance.
- The stacked PR remains draft until exact-head Windows install/launch/Field smoke and realistic multi-region OpenFOAM tests pass. No release triggered.

- **Animation integrity hardening:** video exporter now waits for all physical-region layers of each frame; an unavailable visible region aborts export instead of silently delivering an incomplete image. Frame preload scans and fixes **independent per-region, per-field, per-component and per-dimension** color ranges across time, restoring interactive per-frame ranges afterward; failure cleanup resets scan state.
- **Verification:** six new, isolated multiregion regression tests were actually executed through a JS source/test harness and passed; frontend, animation module and test syntax compiled successfully. Additional mock WebGL and processor-region isolation checks passed. Full Node suite, real OpenFOAM data, packaged WebView2 visual pixel checks, installed Windows smoke, memory/occlusion and real video playback remain unverified; do not promote this PR from draft or claim the feature finished from these tests alone.


## 2026-10-08 — Owner's full unresolved UI/UX bug batch reopened and audited

- **Tracking:** issue #30 now lists ten acceptance conditions D01/D02/F01/F02/F03/R01/S01/A01/U01/Q01 for Data 2D/time profiles/probes/logs, physical 3D regions, second comparison view, toolbar/chrome, logo, About, social links and visual consistency.
- **Owner's screenshots override stale closure notes:** implementation or isolated JS tests do not prove a visible regression is fixed. PR #39 is unmerged; PR #41 is a draft stacked on #39.
- **Actual CI root causes:** the integration Windows job failed ribbon-ui.test.cjs due to outdated legacy Data click expectations; the Field branch failed isosurface.test.cjs due to a stale condition that ignored region visibility; section-ownership.test.cjs subsequently failed by matching whitespace/formatting instead of the real Data difference navigation behavior.
- **Corrections:** both PR branches now use the canonical Data action ID flRaDataTimeSeries in native ownership smoke and robust section ownership assertions; Ribbon checks the new canonical Data view navigation; the iso suite honors primary region visibility. All three complete regression suites were executed against fetched GitHub source with JS module mocks and passed (Ribbon, six iso checks, eight ownership checks).
- **Native acceptance expanded:** WebView2 smoke now checks persistent FoamLens product mark/name, About and Updates inside the full-width global header even after sidebar collapse; Probe/Clear must be docked in tools outside scientific viewport. Canonical branding unchanged.
- **Limits:** exact-head Windows Actions are still processing; no packaged native screenshot/real scientific fixture/large dataset usability may be claimed on the basis of JS checks. Microsoft Store remains paused; no release; Michel's human review is post-release, not a manual pre-release gate.


## 2026-10-08 — Multiregion visibility and frame resource ownership

- Corrected visible-only camera fit (hidden primary no longer expands bounds); targeted regression passed.
- All visible-region controls now go through one owned visibility manager. Hiding a physical region frees its own GPU buffers and invalidates pending loads. Showing it again requests its actual missing frame. Hidden secondary regions are not parsed or allocated at each timestep.
- Starting a new physical frame releases old secondary layers before the new primary field arrives, preventing silent cross-time composites during asynchronous updates.
- Added regression with mock GL allocations/deletions, checked union bounds of visible meshes only. Real packaged WebView2/QuickCup acceptance remains pending; no release.


## 2026-10-08 — Secondary physical-region face field mapping
- Region compositor now triangulates actual OpenFOAM internal faces when association=surface and exact face counts match. Colors use the actual indexed `internalField` face values and region-specific video range; never color unknown boundary patches as if they were measured.
- Neutral shell rendered translucently around colored internal faces; GPU face buffers freed on region hide, case change, timestep change or error. Invalid counts fall back to explicit neutral geometry, not synthetic data.
- Added dynamic V8 regression for 2-face fixture, real face index mapping, draw opacity, 6 GPU buffer allocations/releases. Runtime packaged Windows and a physical multiRegion fixture still required before release.

## 2026-10-08 — Sync to validated main and unified scientific opacity
- PR #39 merged into main after exact-head QuickCup and packaged/installed Windows CI passed. PR #41 preserved independent physical-region WebGL scene, exact-time/association field mapping, independent native smoke checks and all additional scientific regressions.
- Opaque surfaces still write depth; translucent outer shells and fields with interior/face rendering no longer block depth for other regions in the same scene. This is standard alpha blending, NOT order-independent transparency; a future rendered multiregion fixture must still validate occlusion and exact frame consistency.
- The integration commit has both branch head and main as parents; no release or Store publication.


## 2026-10-09 — Real packaged scientific multiregion acceptance
- Verified the private B13 QuickCup OpenFOAM fixture has BOTH `constant/metal/polyMesh` and `constant/mold/polyMesh` with complete points/faces/owner/neighbour, plus genuine `9.8/mold/T`; not synthetic meshes, not duplicated case identities.
- Windows portable and installed smoke now require `metal;mold` physical regions in the SAME case and single WebGL context. The smoke-only helper awaits all secondary real fields at the primary physical time, checks the T field, exact time, finite range, mesh ownership, positive cell/triangle counts, distinct meshes and shared GL context, failing closed if an imported region is missing or drawn as geometry-only. Actual composited pixels are saved as `visual/{portable,installed}/field-real-multiregion.png` for visual review.
- Added permanent regression to ensure this runtime fixture requirement cannot silently be removed. Full exact-head Windows CI pending; PR #41 remains draft; no release.


## 2026-10-09 — Unsplitted parent mesh is not an extra physical region
- Verified the real private B13 QuickCup case contains `constant/polyMesh` of its unsplit source and `constant/metal/polyMesh`, `constant/mold/polyMesh`. Only metal/mold have `0/` and `9.8/` physical fields; the unsplit parent is NOT a third simultaneous physical region.
- Region inventory now omits that root mesh only if named real regions exist AND root has no independent field-bearing time-series. It preserves genuinely field-bearing default regions. Added dynamic discovery test for both scenarios.
- Native installed-runtime multiregion acceptance checks both WebGL2 and WebGL context types, rather than rejecting an otherwise valid WebGL2 renderer. Re-run exact-head Windows fixture smoke; no release.


## 2026-10-09 — Visible outer mold and native test contract
- Fixed a stale regression assertion: Windows unit test expected a different native multiregion success-log string from the actual C# emission. The smoke itself had NOT run at that failed revision; no false scientific PASS claimed.
- Physical secondary layers now start visible but translucent (opacity 0.48) so a surrounding mold does not by default occlude the selected primary metal region. Primary opacity remains 1 and every user-edited region opacity remains independent. A dynamic V8 regression verifies both initially visible and correct alpha selection.
- Re-run installed portable + installer smoke requiring real B13 metal/mold fields, shared GL and captured composition. CI pending, PR #41 draft and unreleased.

## 2026-10-09 — Explicit Windows CI coverage for multiregion contract
- Added the new `desktop/tests/multiregion-release-contract.test.cjs` as an explicit `build` job step in `.github/workflows/build-foamlens-desktop.yml` (commit `2b00756`). Previously the test was committed but not executed by the workflow.
- Static readback confirmed the step exists immediately before the existing 3D Field View suite. Actual exact-head Windows run has **not** been observed or validated in this session.
- Connector `fetch_commit_workflow_runs` reports only pull-request-triggered runs; this workflow uses push and manual dispatch. An empty connector result must **not** be treated as proof that no push CI ran. Check Actions UI/API with unrestricted workflow run listing before claiming a CI block or PASS.
- `main` received separate shared-agent policy PR #42 after this branch's base; reconcile before merge. No merge or release performed.

## 2026-10-10 — Data Time Series Ribbon regression guard
- Issue #30 review found `desktop/tests/ribbon-ui.test.cjs` asserted retired identifier `flRaDataTime` using `source.includes`. That assertion passed accidentally because the real `flRaDataTimeSeries` contains the old string as a prefix.
- Updated the test to check the canonical `flRaDataTimeSeries` command, its actual Data Ribbon HTML creation and the `flRibbonOpenDataView('timeseries')` navigation binding. Also explicitly reject rebinding the retired command.
- Scope is regression-test hardening only; no UI or science implementation has changed. Exact-head Windows/QuickCup CI and native interactions remain pending. No release.

## 2026-10-10 — Data/Field plot-view restoration root fix (issue #30)
- Found a lifecycle ordering bug: `fwLeave()` overwrote `currentDataView` with `dataViewBeforeField` before `FoamLensPlotSurfaces.activate()` captured the outgoing Field surface. This could persist the Data tab as the Field plot view, losing Field's own profile/time-series/log selection when navigating back.
- Keep the Field view intact for the independent surface manager's capture, and retain the previous Data view fallback only when no Field plot surface is active. Do not move controls or change the approved UI.
- A focused executed JavaScript mock verified the old function incorrectly changed Field's `profile` to Data's `timeseries`; the corrected function preserves `profile` for active Field surfaces and restores `timeseries` in legacy fallback. The permanent Node `section-ownership.test.cjs` suite now includes this regression.
- Pending: exact-head Windows Actions + real Data → Field (profile/time series/log) → Data → Field native interaction, packaging and screenshots. No version bump or release.

## 2026-10-10 — Native Compare A/B swap failure traced to Field selector remount (issue #30)
- CI Windows installed-app smoke failed twice on original PR #44 HEAD, despite a passing portable smoke. Both executions reported `swapApplied=false` and `swapRestored=false` while real multi-region QuickCup passed.
- A third diagnostic run preserved exact UI selector evidence: before swap `fvCase=1`, `fcCase=2`; `swapPrimaryCompare()` returned true twice, but after both swaps the UI selectors were `fvCase=1`, `fcCase=1`. This is a genuine case-selection regression, not a failing synthetic assertion.
- Root cause candidate identified in `fvInstallIntegration`: recurring metadata and `refreshDatasetControls` callbacks invoked `mount()`, which unconditionally called `fvRefreshSelectors(false)` and reset the primary selected case to context/default. Redundant follow-up refreshes amplified the race.
- Fix: initialization now performs non-preserving selection only if the primary case selector is empty; later metadata/dataset refreshes preserve the current valid selection and do not repeat the refresh. Added executable Node regression checking both selector states, plus existing native true A/B swap contract remains a mandatory release gate.
- Pending a new exact-head Windows run (QuickCup, portable and installed runtime) to confirm both the Data/Field state fix and A/B swap. No merge or release until validated.

## 2026-10-10 — Data: scientific 2D case/probe comparison correctness (issue #30)
- Root cause: Difference Plot listed probe indices from any loaded time-series case, rather than those present in **both** selected cases with the chosen canonical variable. This exposed non-comparable selections and produced the misleading "missing pair" error. A blank `differenceProbe` was also converted with `Number('')===0`, silently selecting physical probe 0.
- Changed the canonical Data code to derive the sorted **intersection** of source-case probe IDs, offer only variables sharing a real probe, preserve an existing valid probe across refresh, and disable delta creation if no compatible A/B probe pair exists. A missing selector now fails closed and cannot silently create a probe-0 difference.
- Added a dynamic regression in `desktop/tests/section-ownership.test.cjs` that exercises actual Data functions and simulated case/probe selectors: common probe 5, disjoint probe 0/9, blank probe 0 coercion, compatibility changes A/B and preserved selection. Existing underlying OpenFOAM time-array interpolation remains unchanged; no values are fabricated.
- Pending exact-head Windows QuickCup, packed portable and installed WebView2 regression and real Data/Probe screenshot acceptance. No release authorized in this patch.

## 2026-10-10 — Time Series Variable 2 restored in Data (issue #30)
- Confirmed a missing rendered control: Field-generated independent time-series histories attempted to select `timeSeriesVariable2`, but no such DOM element existed in the Data UI. The primary-only `timeSeriesMatchesSelection` filter consequently hid the second scientific variable.
- Added an optional Data Time Series **Variable 2** selector alongside Cases. It supports one additional independently measured OpenFOAM variable, keeps the primary variable selected, excludes duplicates, retains compatible choices during refresh, respects explicitly chosen case/probe filters, and includes both source curves in the actual plot set. 'All variables' remains a separate mode.
- Field's two-history builder now leaves the shared probe filter on 'All probes' when its two curves may originate from different physical probes or viewports; it no longer automatically hides one after generation.
- Added dynamic JS behavioral regression for T + alpha1 simultaneous display, hidden U, manual probe matching, clear second variable and 'All variables' fallback. Native packaged WebView2 Data ownership checks require the additional selector. All measured values remain original imported data.
- Pending exact-head QuickCup, Windows portable and installed UI smoke, narrow layout screenshots and owner post-release acceptance. No release in this change.

## 2026-10-10 — Data: Solver Logs, profile history and real probe-sample guards (issue #30)
- **Solver Logs playback root cause:** `startLogPlayback` enabled evolution mode before validating that at least two distinct physical times/subiterations exist. An insufficient dataset left `logEvolutionActive=true` and filtered away the original loaded solver residual curves. Now validates first and restores the raw log view with actionable insufficient-samples feedback; valid time/member playback remains available.
- **Physical attribution:** `logAvailableMembers` no longer turns null/empty subiteration metadata into fabricated subiteration 0 via `Number(null)` / `Number('')`.
- **Spatial-profile histories:** empty coordinates no longer become real 0-unit positions; legitimate numeric zero remains supported. Profiles with absent/blank/nonfinite physical time are omitted rather than interpreted as t=0. The history builder explicitly flags invalid coordinates instead of silently producing an empty graph and refuses nonfinite time-axis samples.
- **Regression:** three executed-function JavaScript tests cover rejected/valid Solver Logs animation, absent solver subiterations, valid/blank probe-profile coordinates, missing physical time, and finite cell/point temperature-at-probe samples with out-of-bounds rejection on a representative two-cell geometry.
- **Limitations:** these are dynamic deterministic fixture checks and source fixes; not independent proof of every user-supplied OpenFOAM log/profile format or a full installed-app plot screenshot. Exact-head Windows QuickCup, portable, installer and UI smoke must pass before merge. No release.

## 2026-10-10 — Field multiregion: strict physical-time metadata provenance (issue #40)
- Reviewed `fvRegionExactTime`: raw `(times||[]).map(Number)` could turn null, empty strings and booleans into a fabricated numeric `t=0`. In scientific FieldScene this could mislabel a region field as physically available even when OpenFOAM discovery had no valid timestamp.
- Introduced `fvRegionPhysicalTime` to accept only actual finite numbers or nonempty numeric strings, rejecting null/undefined/empty/boolean/nonfinite values. Both physical target time and per-region available times now use the same strict check before displaying a colored field.
- `fvRegionNames` applies the same metadata validation to whether an unsplit root mesh contains independently timed physical fields. It no longer treats a placeholder `[null]` or `['']` as a real third region, but preserves a genuinely field-bearing default region at numeric t=0.
- Added and executed the real scene-function regression in `desktop/tests/field-view.test.cjs`: missing vs genuine t=0, actual 9.8 s, invalid target time and phantom root-region rejection. Rendering, WebGL GPU ownership, optical transparency and raw OpenFOAM values unchanged.
- Required before merge: exact-head Windows QuickCup fixture plus packaged/installed OpenFOAM WebView2 smoke. This does NOT yet validate cross-region probing, order-independent translucent surfaces, all asynchronous-time export cases or performance on huge meshes. No release.

## 2026-10-10 — Consolidated FoamLENS acceptance batch: real multiregion probes and rendered workspace evidence (#29, #30, #40)
- **Physical science/probe root cause:** the original primary probe looked only at `fvState.mesh`/`fvState.fieldValues`, even when metal+mold rendered in the same WebGL viewport. It could not inspect secondary physical regions and had no independent source case/region/unit attribution.
- **Implementation:** `v14-field-view.js` now preserves a reference to each rendered region layer's own real CPU field array (no duplicate value copy), and its transparent secondary layers are sorted back-to-front with a non-destructive GL depth policy. The actual pinned probe marker renders after the region layers so translucent material never obscures its selection.
- **Independent region probe:** `v14-probe-picking.js` now provides Auto / explicit region choice, raycasts each visible layer's *actual triangles*, maps cell-associated T using surface-owner IDs, point fields by barycentric triangle interpolation and internal-face fields by original face IDs. Geometry-only layers return an explicit missing value; hidden regions are not pickable. Readout displays the selected physical region, real field, storage association, unit and physical time, not implicit primary values.
- **Physical time histories:** pinned probes carry their measured case/region provenance into Field Workspace. `fwBuildProbeFieldHistory` forbids sampling an XYZ probe in an unrelated OpenFOAM case/region even if physical coordinates overlap. The user must select the matching case and region.
- **Tests:** executed actual region raycast source against synthetic front translucent mold/inner metal, point-vs-cell-vs-internal-face associations, explicit Auto/region selection, hidden shell, geometry-only missing values; checked case/region ownership of time histories. Exact candidate Windows smoke now measures secondary-region QuickCup values against source mesh cell/face values and requires a visible region selector.
- **P0 evidence:** the real packaged native Windows runtime now captures **Data and Field wide/compact screenshots** in addition to Home and About; asserts the Field toolbar does not geometrically overlap the canvas and that Data retains 2D controls without a 3D panel. `make_visual_evidence.py` binds all four workspaces to exact source SHA plus both Setup/Portable SHA-256 values; `visual_release_gate.py` requires wide and compact coverage for every mandatory surface; publisher verifies both binary digests before shipping.
- **Validation boundaries:** tests against actual installed QuickCup, screenshot hashes and app geometry will be decisive; targeted source/fixture tests alone are not proof of complex translucency at all angles, real user approval or performance at arbitrarily large meshes. Do not close #30/#40 or ship unless current-head Windows jobs pass; owner reviews screenshots **after** the release, not before.
- **Status:** branch implementation prepared; full exact-head Windows CI and packaged screenshot evidence pending. No version bump or release yet.

- **Immutable release safety:** closing issue #29 also uncovered a publisher branch that used `gh release upload --clobber` / `gh release edit` for an already-published version. The release job now fails closed if the tag already has a GitHub Release and requires a new versioned candidate. This preserves prior installer SHA-256, screenshots and owner post-release feedback without silent overwrites.

### CI troubleshooting — real QuickCup secondary-region Probe
- Windows Actions #1112 passed full QuickCup and scientific JS/C# build, but its first portable WebView2 smoke returned null in the newly introduced secondary-region probe script. Actions #1113 added fail-closed JavaScript diagnostics; the actual error was `ReferenceError: fvBuildSurfaceBuffers is not defined` from native ExecuteScriptAsync (the bundler deliberately scopes that helper privately), **not** bad metal/mold field data.
- Root correction: `fvRegionBuildLayer` now keeps a reference to the exact `shape.surfacePositions` already triangulated and sent to WebGL as `probePositions`. CPU raycasting and native probe smoke consume those same real triangles directly, eliminating an out-of-scope private-function reference and avoiding duplicate large-mesh triangulation. The dynamic regression now fails if the picker tries to regenerate geometry.
- Both failed native runs are preserved, not treated as validation. New exact-HEAD Windows QuickCup / portable / installed gate is required before merge.

- CI #1118 confirmed another private-bundler boundary: `fvTimeEqual` was not accessible from WebView2's external script context. The native smoke now uses explicit finite numeric time comparison on the already-validated physical layer, rather than calling private internals. For the same reason, Data/Field screenshot checks now read the **public** `window.FoamLensFieldView.getVideoDescriptor()` instead of private `fvState`. The real scientific raster and data APIs remain unchanged. Exact-head CI must confirm both interfaces before any merge.

## 2026-10-11 UTC — PR #49 native Windows probe-region selector regression

- **Evidence:** Exact-head Windows Action #1121 (run 38113972062, SHA `4c70764827729ca7fa92c3e44c28938aec9c93da`) compiled and passed real QuickCup and all 76 preceding build checks; composite metal/mold WebGL scene and real mold cell temperature at physical t=9.8 s passed. Packaged smoke failed when `selectorPresent=false` for the measured `mold` region, despite correct 303.063 K source/picked values. Installer and rendered-evidence steps were skipped; no release.
- **Root cause:** `fvRegionRefreshList` called nonexistent optional `window.FoamLensFieldProbe.refreshRegions`, while the actual probe module exports `fpRefreshRegions`. Optional chaining silently skipped option reconstruction after OpenFOAM case discovery.
- **Action:** Connect to the real exported refresh API, preserve valid selected probe regions and remove stale choices when changing cases; add executed-function regression for metal+mold discovery, selection persistence and stale-region removal.
- **Validation:** Local JS function-execution check passed against the corrected code and mock DOM (3 refresh cycles); full exact-head Windows QuickCup, packaged Probe, installer and rendered workspace evidence still **pending** at commit time. No PR merge, version bump, release or Store work authorized by this fix.

## 2026-10-11 UTC — PR #49 Windows screenshot gate follows real Camera shelf

- **Evidence:** exact-head Windows Action #1122 (run `38116249131`, SHA `16b676cf764556874f84590b572e3eed8fe89e0a`) passed QuickCup, JS suites, executable scientific metal/mold same-WebGL scene and real mold Probe value 303.063 K. It failed later during the new `CaptureScientificWorkspaceEvidenceAsync` wide screenshot check: `toolbarCanvasOverlap:null`, because missing toolbar bounds were represented as Infinity and JSON serialized Infinity to null.
- **Root cause:** screenshot gate queried `#fieldViewPanel .fvViewTools`, a stale pre-Ribbon parent. The actual `flRibbonFieldSubbars` reparents `.fvViewTools` into `#flFieldContextShelf` and intentionally hides it until Camera is selected. This was a **false visual test location**, not evidence the toolbar covered geometry.
- **Correction:** native evidence opens the actual Camera subbar, reads the Ribbon-owned toolbar, asserts it contains the Probe region selector and is visible/on-screen, and calculates non-overlap from actual canvas/tool bounds at both wide and compact window widths; keep original scientific checks strict. Guard this workflow ownership contract in the Ribbon regression suite.
- **Validation at commit time:** source contract and JS test syntax checked; packaged Windows real screenshot at the new exact commit is **pending**. No build green, merge, release, Store packaging or owner visual acceptance claimed prematurely.

## 2026-10-11 UTC — PR #49 compact Ribbon Camera accessibility

- **Evidence:** Run #1123 (SHA `bbf14c5ac75d462c5332767a25410a08b5878397`) passed true QuickCup metal/mold multiregion Field Probe and wide 1140px native Data/Field screenshot geometry; at 640px, Camera remained correctly Ribbon-docked (`cameraDocked:true`) with `toolbarCanvasOverlap:0` and working 3D physical field but failed visible toolbar geometry. The expanded Camera controls are appended after Ribbon context groups in a horizontally scrollable shelf.
- **Action:** Address the actual compact interaction: opening the Camera subbar scrolls its own Ribbon shelf to reveal the docked controls, without moving controls over scientific geometry. Preserve accessible horizontal scrolling and all camera/probe actions. Add executed source-function regression for compact, wide and missing-control scenarios.
- **Diagnostics:** Native screenshot gate now captures Camera toolbar left/right/width plus shelf scroll position/extent when a viewport still fails. It **retains** required on-screen bounds and overlap assertions, including 640px.
- **Validation at commit time:** JavaScript syntax and executed helper regression prepared; exact-head packaged Windows QuickCup, wide+compact screenshots and installed-app evidence are pending. No human pre-release approval, no merge, no release.

## 2026-10-11 UTC — responsive Camera remains reachable across live resize

- **Finding:** opening Camera scrolls to the horizontal toolbar on a compact WebView2, but an already-open Camera tab can remain active while Windows switches widths; in that case a click-only scroll handler does not run.
- **Correction:** refine Ribbon scroll to leave fully visible wide controls alone, left-align controls that run off either side of the shelf and register a viewport resize handler for the already-open Camera tab. Keep existing horizontal scroll and no-canvas-overlap structure.
- **Validation:** real helper-source execution checked offscreen right, offscreen left, and already-visible cases. The exact-head packaged Windows evidence must still verify Camera bounds at both widths, QuickCup science, portable and installed behaviors. No release.

## 2026-10-11 UTC — Physical-region video provenance and asynchronous scientific frame auditing

- **Problem:** real Field video could render both metal and mold but did not export a per-frame record distinguishing exact measured secondary-region fields from neutral geometry-only fallback at mismatched times. That makes an otherwise accurate visualization difficult to audit.
- **Root-level candidate:** each WebGL secondary layer records actual OpenFOAM `sourceTime` only if an exact field was read, null for geometry. The video encoder validates primary physical time and every visible layer, rejects missing/stale/mismatched frames, and retains per-frame states `field`, `geometry-only`, or `hidden`, region identity, exact source time, scalar dimensions, and opacity. Geometry-only has **no fabricated field/temperature/time**.
- **Export:** after successful recording, a separately clickable **Download frame provenance JSON** button produces a sidecar identified by the video filename and physical frame indices. This explicit user interaction avoids browsers silently blocking two automatic downloads.
- **Regressions:** actual exported function tested with measured metal+mold at 9.8 s, field missing at that time, hidden mold, absent visible layer, stale mold time, stale primary time, missing requested time. Existing native QuickCup and packaged Windows smoke still required.
- **Status:** exact SHA Windows CI and final installed/executable tests pending; no release or Store submission. #29/#30/#40 remain open for broader acceptance.

## 2026-10-11 UTC — Primary/video physical timestamp normalization

- **Root scientific finding:** some primary 3D Field and video timeline paths still used `map(Number)`, which turns `null`, empty strings, or booleans into a false physical `t=0`. Secondary-region exact-time lookup already rejected those values.
- **Correction:** Field mesh+field readiness and frame navigation now use `fvRegionPhysicalTime` and reject a field with no valid times. Expose this physical-time resolver to the animation UI, which also validates safely if the region API is absent. Preserve valid strings `"0"` and `"9.8"` exactly, without nearest-time scientific fabrication.
- **Automated regression candidate:** executed-function video timestamp test distinguishes null, empty, boolean, NaN and invalid text from 0 and 9.8 seconds, including missing runtime API. Full PR exact-head Windows CI **pending**.
- **Scope:** PR #50, separate from the earlier certified PR #49/main. No release publication, Store work, or human pre-release wait condition.

## 2026-10-11 UTC — QuickCup isolated parser scope regression fixed (PR #50)

- **Failed exact-HEAD evidence:** PR #50 workflow 38118456443 aborted at Linux QuickCup `Test real OpenFOAM fixture integration` with `ReferenceError: fvRegionPhysicalTime is not defined` inside the `FOAMLENS_FIELD_VIEW_CORE_START/END` test-extracted subset. The new ready-region guard referenced a helper declared outside that intentionally isolated core segment. Build, installer and native UI tests did not run on this SHA.
- **Root fix:** the readiness predicate performs the same strict numeric/string, nonempty, finite OpenFOAM physical time validation directly inside the isolated core, without reaching into the non-core renderer API. Video and primary-frame paths still use the shared exported field-time resolver where the full Field runtime is present. Regression assertions now protect this extraction boundary.
- **Status:** after fix, new exact-head QuickCup plus packaged Windows acceptance must rerun; no merge, release or manual approval before actual results.

## 2026-10-11 UTC — Single-region video provenance compatibility

- **Edge case caught before merge:** the new video evidence iterator initially required a populated multi-region choice map. For a legitimate single-physical-region case, that map can be empty because the multiregion chooser is intentionally hidden. The video must still record the primary measured field.
- **Correction:** provenance builds the set union of the current primary region and explicitly known physical region choices, without inventing extra regions or fields. The primary is directly sourced from its actual video descriptor. Two-region behavior and missing-layer rejection remain unchanged.
- **Regression:** execute the real frame evidence function with empty region-choice/layer maps and a single primary field, plus the existing measured metal/mold, missing-time, hidden, stale and absent-region cases. Current-head CI pending.

## 2026-10-11 UTC — PR #50 exact-head Windows regression diagnostic case

- **Evidence:** Windows Action 38118648201 passed real QuickCup, Linux VTK and 44 preceding Windows checks, but the new Field View frame-provenance test failed. Runtime correctly threw `Visible OpenFOAM region missing from scientific video frame: mold` for a visible region with no loaded physical mesh. The assertion used a lowercase `/visible OpenFOAM region missing/` expression and thus rejected its own expected fail-closed result.
- **Correction:** preserve the actual strict missing-region exception, adjust assertion to exact capitalized error text; no scientific check relaxed, no production logic changed. Re-run exact-head CI, portable, installed and visual gates before merge.

## 2026-10-11 UTC — Deterministic WebView2 recording lifecycle on failed OpenFOAM frames

- **Context:** PR #50 merged exact per-region video provenance on main as `eba925283dd4e0233b810c893cf7ac7ea8bea8ae`; exact-head packaged Windows/QuickCup CI was green. No new release was published.
- **Defect:** if `vaFrameEvidence`, a real Field frame load, canvas composition or `MediaRecorder` itself throws after capture starts, `vaExport` catches the exception but the media recorder and canvas capture stream never stop; they were previously released only on the successful path. This can leave WebView2 video capture and CPU/GPU resources alive after scientific export failure.
- **Root fix:** own stream/recorder across the entire export attempt, including constructor/initialization failure. Release an active recorder and every live media track in `finally`, before restoring color ranges/old physical frame; tolerate an individual failed cleanup without leaking the remaining tracks. Releasing an already inactive session is idempotent. Attach a stop-promise rejection handler so an asynchronous recorder failure cannot become unhandled when a separate scientific rejection aborts the loop.
- **Automated verification candidate:** execute the real `vaReleaseRecordingSession` function with a recording+two-track session, repeat cleanup, null session, and separately throwing recorder/track shutdown paths; assert the actual export owns and releases the live stream. JS syntax and extracted helper execution passed at authoring; native Windows QuickCup, packed portable, installed WebView2 and visual gate pending exact-head CI. No release, no Store work, no owner approval gate.

## 2026-10-11 UTC — Independent physical-region colormaps and provenance-backed 3D legends (#40 / #30)

- **Actual deficiency:** multi-region OpenFOAM field layers were rendered together and independently visible/selected, but secondary metal/mold regions inherited the primary Field View palette and lacked their own measurable colorbar in the inspector. This made two physically distinct fields hard to interpret and could conflate incomparable value ranges or dimensions visually.
- **Root-level change:** keep a whitelisted per-region `palette` choice in the existing scientific FieldScene. Secondary volume, point and face-associated field layers color their *actual parsed* field arrays with that choice (no processor-region flattening). Region colormap changes rewrite just that region's GPU color buffers using its retained field values, correct cell/point/face association, existing exact-time range, and shared WebGL context; **do not reimport all OpenFOAM data or mutate the primary colormap**. Each region has a compact docked inspector gradient with its real min/max, field name, association, exact physical timestamp and units from parsed dimensions. It is not an overlay on the 3D canvas.
- **Safety:** geometry-only/hidden/invalid-range/unmeasured cases have no numeric legend; no guessed temperature, time mapping or fabricated color. Old legend is cleared during async frame loading and on failed reads. Palette choices persist across real frame and global primary palette changes, within the same imported case.
- **Validation:** real-source executed GPU recolor/legend logic exercised for volume and gray geometry-only at authoring; full node suite now covers per-region volume, point and face GPU buffer updates, independent gradients, missing/hidden/not-finite ranges and malformed palette. Native packaged Windows scientific screenshot validator opens real Field inspector at wide/compact viewports and physically changes a secondary region palette on imported QuickCup, verifies its measured scale and stable primary color map, then restores original palette; installer and screenshot capture remain required.
- **Remaining:** depth-correct adjacent/encasing material interfaces, actual multi-time missing-field fixture with visible screenshots, mass/VRAM stress, Data 2D probe/time-profile/log evidence, owner post-release visual review and Store submission remain OPEN. PR HEAD QuickCup, portable+installed Windows gate pending. No release or owner pre-release approval requirement.

## 2026-10-11 UTC — PR #52 isolated Probe selector harness dependency

- **Failed CI evidence:** PR #52 Windows run 38120318858 passed all 12 QuickCup physics/VTK/fixture checks and over 50 compiled Windows regression steps. The `Test Field View 3D probe picking` job failed at `ReferenceError: fvRegionPalette is not defined` in the test's intentionally extracted `fvRegionRefreshList()` function. This was a missing symbol in the isolated test fixture (which extracted the selector without surrounding helpers), not evidence of a broken OpenFOAM field or GUI at runtime. Portable/installer gates were not reached.
- **Root correction:** execute the actual adjacent FieldScene color/legend helper declarations alongside the actual Field selector refresh in the existing Probe test harness. The regression continues to assert metal/mold options, preservation of a selected region and stale-region removal when changing cases, and now verifies each region row has its real palette selector. Do not stub away the scientific selector call or relax the check.
- **Validation at commit:** source syntax passed, exact-head Windows QuickCup/portable/installed screenshots still pending. No merge, release or Store publishing.

## 2026-10-11 UTC — Data/Field physical-time integrity for Probe and profile curves (#30 D02/Q01)

- **Finding:** even after primary Field/video time metadata was normalized, the real 2D **3D Probe history**, **global 3D field statistics history**, and **spatial-profile fixed-coordinate history** paths in `v14-zz-field-workspace.js` used `map(Number)` or `Number(profileTime)`. Native JavaScript maps null, empty text and false to a numerical zero. Those are **not** an OpenFOAM sample at t=0, and could add misleading x-axis points or a fake profile endpoint.
- **Root correction:** one strict `fwPhysicalTime` parser consumes the public `FoamLensRegionScene.physicalTime` API when initialized and has a complete primitive/finite fallback before the Field scene is ready. `fwPhysicalTimes` filters and deduplicates real numeric times for 3D probe and field history generators. Fixed-coordinate profile histories exclude rows lacking genuine metadata and sort by real time. A field with no valid time produces an explicit actionable error. Explicit numeric 0 and numeric-string "0" remain valid. This does not fabricate field values or force interpolation across misaligned time grids.
- **Regression:** executed-source tests cover invalid null/empty/boolean/NaN/text; genuine t=0 and t=9.8 s, duplicate timestamps and alternate runtime resolver, and assert all three 2D history producer paths use strict physical metadata. Existing probe location/cell sampling tests remain intact.
- **Status at commit:** JS syntax and standalone executed validator passed; full real QuickCup scientific import and Windows portable/installed Data/Field screenshot/installer CI pending on exact PR SHA. No new release, Store change or manual pre-release visual approval gate. D02 remains open for fuller actual plot interaction at different window widths.

## 2026-10-11 UTC — Atomic real OpenFOAM 2D Probe/history chart commit (D02, #30)

- **Confirmed root issue:** `fwBuildFieldTimeSeries` hid every previously valid derived 2D history before opening or reading new OpenFOAM field frames. Each of its Probe, global-field-statistics and spatial-profile producers immediately pushed or mutated series as it completed. If the second region/frame failed, the request was superseded, or one history was unavailable, Data could display an empty or half-updated plot despite valid previous measurements. The result contradicted the requirement that Time Series/Probe/profile data remain visible.
- **Implementation:** all three async producers now return **read-only drafts** with actual sampled times/values and physical metadata; neither pushes into `series`, changes `nextId` nor invalidates existing curves. `fwBuildFieldTimeSeries` collects both drafts, verifies current request sequence, and only then commits them in one synchronous `fwCommitFieldHistoryDrafts` operation. Existing curve identity, custom label and color are preserved; unrelated imported curves are never touched, and duplicate source keys yield one persisted curve. New curve identifiers/colors are staged before changing plot visibility. Empty, failed or superseded builds leave the last valid plot untouched.
- **Regressions:** executable test extracts the actual commit function and async history orchestration and runs in a child Node process. Simulates a failed mold field in second history, a cancelled/superseded request, a successful two-curve update, and a single valid source. Asserts previous data/visibility/IDs unchanged on failure, no newly allocated IDs on cancellation, retained colors and unrelated datasets after success, no extra duplicate streams, and no early mutations inside any of the three physical history producers.
- **Acceptance status:** frontend and regression source syntax checked; exact PR HEAD QuickCup OpenFOAM and Windows portable/installed WebView2/rendered Data gate still pending. No published release or Store change. #30 D02 broader user-facing interactions and owner post-release visual acceptance remain open.

## 2026-10-11 UTC — Physical-clock integrity in Data/Field navigation and 3D A→B profiles (#30 D02)

- **Defect:** the Field companion plot's displayed physical-time badge still used `Number(profileTime...)` and `Number(logCurrentTime)`. The Field→Data synchronization used `Number(time)`, and 3D A→B line profiles recorded `Number(fvState.time)`. In JavaScript, null/blank/false are coerced to zero even when no OpenFOAM physical frame or solver-log timestamp was selected, resulting in a misleading `t = 0 s` indicator, spurious synchronized seek or false physical timestamp for a sampled profile.
- **Root correction:** consume the canonical `fwPhysicalTime`/strict `fwPhysicalTimes` resolver for the profile/log time badge, cross-workspace physical-time navigation and solver-log nearest-time choices. Blank profile-time text falls back to a **real** selected profile time; both blank inputs display an em dash rather than fake zero. Legitimate `0`, `"0"` and `9.8` remain accepted. The real 3D A→B builder refuses to add a derived scientific profile without a valid physical OpenFOAM timestamp, reporting the reason in the existing status UI and preserving series and curve-ID state.
- **Validation plan:** executed-source tests isolate the true badge/synchronization methods and 3D line-profile function; assert invalid null/empty/boolean/NaN and valid zero/nonuniform time, legitimate profile-time fallback, no fake log nearest-time selection, no 3D profile or ID consumed without real time. Run full current-head QuickCup OpenFOAM + Windows native JS suites, packaged portable and installed WebView2 screenshot manifest. No source-unsupported physical measurements are synthesized.
- **Status:** fixes and regression tests authored; exact-head CI pending. Issues #30/#40 stay open for full functional Data 2D real-series and 3D adjacent region testing. No release or Microsoft Store action.

## 2026-10-11 — Windows portable versus installed rendered-evidence provenance

- **Baseline (verified):** exact main HEAD `1851927ef09b6166e6d412fcab5730a6943bf8c6`, Windows run [38123645990](https://github.com/michels-lab/FoamLens/actions/runs/38123645990) passed real QuickCup OpenFOAM/VTK, Windows portable and installed WebView2 runtime, all compiled regression checks, and the release screenshot integrity gate. The prior manifest recorded 8 installed captures only despite portable smoke screenshots being present.
- **Finding:** an installed-app screenshot record carried the Setup digest while portable screenshot data lacked independent manifest coverage. Portable and installer hashes were checked, but the gate did not verify that both runtime variants supplied their own Home/About/Data/Field wide+compact screenshots. This is a release-evidence completeness gap, not evidence that either executable rendered incorrectly.
- **Fix on branch `fix/portable-installed-visual-evidence-20261011`:** `tools/make_visual_evidence.py` now records separate installed and portable screenshot provenance and maps each image to its own executable SHA-256. The existing master schema is retained with the additional per-image `runtime_variant` field. `tools/visual_release_gate.py --require-portable` fails closed when either variant lacks a surface/viewport or carries stale/invalid runtime or digest provenance; old nonportable consumers preserve default behavior. Candidate and publisher jobs both require the stronger check.
- **Regression added:** `tools/test_visual_evidence.py` executes the real manifest producer and validator against synthetic TEST-ONLY fixtures, including missing portable captures, bad binary digest, missing portable binary hash, invalid runtime label, reused screenshot paths and post-capture tampering. Synthetic PNGs are never represented as packaged-app evidence.
- **Current status:** implementation committed on feature branch; exact-HEAD Windows PR run, native screenshot inspection and merge validation pending. No version bump, GitHub Release, or Microsoft Store submission authorized. Michel's human visual review remains post-release and distinct from automated validation. Issue #29 may be reevaluated only after successful candidate+publisher-path evidence checks; issues #30/#40 remain open for Data and multi-region science acceptance.

## 2026-10-11 — Scientific Field 3D shared-depth masking for translucent regions (#40)

- **Baseline:** main `362afd4f1738242ddc1203bd8566a9dc227cde86` successfully passed exact-merge Windows CI [38126189533](https://github.com/michels-lab/FoamLens/actions/runs/38126189533): actual QuickCup OpenFOAM/VTK, portable and installed WebView2, and distinct 16-shot visual release evidence. No new public release.
- **Scientific finding:** `fvRegionRenderLayers` kept the shared WebGL depth mask enabled for both translucent measured internal-face triangles and mesh-edge annotations after drawing a transparent region shell. Thus non-opaque faces and even wireframe lines could populate the depth buffer, incorrectly concealing another OpenFOAM region. In `fvRender`, translucent primary slices and isosurfaces as well as decorative lines similarly retained depth-write permission.
- **Source correction:** keep near/far `LEQUAL` depth testing but write depth for scientifically opaque surfaces only. Secondary face-associated measured geometry writes depth only when opaque; neutral boundaries never claim unmeasured face values; all wireframe edges remain non-occluding. Primary 3D slice/iso depth writes follow effective alpha; vectors, streamlines and edges cannot create occluding depths. Restore the GL mask after each pass and preserve the fully opaque primary geometry/depth behavior.
- **Executed-source regression added:** two tests in `desktop/tests/field-view.test.cjs` run the production region-render function with a recording GL facade for transparent and opaque measured internal faces and region edges, plus the real primary `fvRender` function for translucent slices, isosurfaces, vectors, streamlines and probe. Assertions check mask state **at each actual draw call**, not just static source substrings.
- **Validation at time of note:** Windows exact-head feature CI pending; screenshot/mesh interface acceptance and device owner post-release review remain pending. This addresses a specific scientifically false-occlusion path, **not complete order-independent transparency or triangle-level depth sorting**; adjacent-interface z-fighting and large-scene/performance remain open in issue #40. No version bump, release or Microsoft Store submission.

## 2026-10-11 — Strict physical timestamp at FieldScene load/visibility entry (#40)

- **Base evidence:** FoamLens main `84c5cd522e9bc56b46110f569cf4c1390f0703f0`, after merged PR #57. Latest stable GitHub release remains `v1.8.0`; no release authorization in this task.
- **Root cause:** although `fvRegionExactTime` already used strict OpenFOAM time validation, `fvRegionLoadFrame` and `fvRegionApplyVisibility` used `Number.isFinite(Number(time))`. JavaScript's `Number(null)`, `Number('')`, and `Number(false)` are zero: a missing or boolean time could pass the region reload gate as if it were a physical time-zero frame. The loader then invalidated the current valid GPU region layers before performing any field reads, potentially replacing a measured scene with misleading gray fallback geometry.
- **Correction:** require `fvRegionPhysicalTime` at both public region-frame loading and visibility-induced reload entry points. Normalize the valid timestamp once and reject an invalid request **before** changing region sequence, case, WebGL buffers, legend or status. Preserve legitimate numeric and numeric-string zero.
- **Executed-production regression:** `desktop/tests/field-view.test.cjs` invokes the actual async region loader and strict parser from the application module using a recording GPU/scene facade. Invalid null/undefined/blank/boolean/NaN/infinite/nonnumeric values may not release a valid prior layer, modify its sequence or initiate draw; valid 0/'0'/9.8/'9.8' frames still replace the prior GPU layer. Visibility reload's strict parser wiring is explicitly asserted.
- **Acceptance status:** source change and regression committed to branch `fix/field-region-invalid-time-20261011`; exact-HEAD real QuickCup+VTK, Windows portable+installed WebView2 and both-runtime rendered gate still required before merge. This fixes false time-zero reloads only; full region-interface transparency, missing-field UI acceptance and VRAM stress remain open in #40. No release or Store submission.

## 2026-10-11 — Block 1 Field 3D: physical opaque-first metal/mold composite (issue #40)

- **Baseline:** `main` `a3540feeb42cfb98e9cab93bf0383ea103e5c634` successfully passed exact SHA Windows CI [38128287335](https://github.com/michels-lab/FoamLens/actions/runs/38128287335) (real QuickCup/VTK, Windows portable+installed and required visual evidence). Stable release still v1.8.0.
- **Scientific/visual defect:** prior renderer always drew the selected *primary* region (opaque or translucent) before any secondary. Secondary shells were individually sorted by mesh-center distance, but **not** with the primary. An opaque mold could be rendered after already-blended translucent metal, violating front/back alpha composition; for two transparent physical regions, screen appearance depended on which region the user selected as primary instead of camera ordering.
- **Source correction:** `fvRender` establishes real fully opaque physical surfaces and measured face fields in the shared WebGL depth buffer first; `fvRegionRenderLayers` draws secondary opaque geometry, then composites **both primary and secondary translucent physical regions** in camera back-to-front order using **projected view-axis depth**, never Euclidean distance from the viewer (incorrect for lateral geometry). Depth writes remain disabled for translucent scientific surfaces, mesh wires, vectors and streamlines; probe marker remains last. Transparent shells around internal-face-associated fields remain neutral, with exact field and boundary values retaining their own buffers and provenance.
- **Regression:** the test suite executes actual `fvRender` + `fvRegionRenderLayers` with a GL draw trace, verifying opaque mold before translucent metal, primary/secondary transparent reversal when camera-relative depth flips, opaque metal before transparent mold, hidden-region exclusion and per-draw depth-mask state. Existing source-executed regressions were adapted to explicit opaque/transparency phases.
- **Actual-geometry missing-field negative:** the packaged WebView2 multi-region smoke reuses the actual imported QuickCup geometry, temporarily excludes the currently selected timestamp from one region's existing discovered `T` times (no fabricated value/time), then re-renders. It must show real geometry without a measured numeric legend, with explicit "Geometry only" status; after restoring the original discovered metadata and frame it must recover the measured field in the same GL renderer. This is a *native real-geometry plus controlled metadata-unavailability scenario*, not a separately supplied on-disk asynchronous case.
- **Preflight regression found and corrected:** the old `multiregion-release-contract.test.cjs` and one Field source assertion still required the obsolete zero-argument rendering signature. Updated them to validate dual opaque/translucent passes, while retaining actual GL state/order tests.
- **Scope boundary:** this makes alpha compositing physically better under object-center sorting, **not true order-independent per-triangle transparency** for meshes with interpenetrating depth ranges. Real interface pixels, coplanar z-fighting, asynchronous missing field UI and large-case VRAM limits require additional evidence to close B1.2–B1.5. The four-block acceptance plan lives at `docs/REMAINING_WORK_BLOCKS_2026-10-11.md`.
- **State when authored:** branch feature work committed; exact PR-head CI, native screenshots, Windows portable/install and merge verification pending. No release or Store publication.

## 2026-10-11 — Block 1 B1.5: secondary WebGL upload failure resource safety and measurable payload scope

- **Verified baseline:** PR #59's exact merge SHA `9e1961d5215cb392214c28da81e432391fcd4c03` passed [main Windows run 38130300691](https://github.com/michels-lab/FoamLens/actions/runs/38130300691). The preceding PR and main tests validated QuickCup/VTK, Windows portable/installed WebView2, multiregion metal/mold and rendered Home/About/Data/Field evidence. Latest public release remains v1.8.0.
- **Root defect:** `fvRegionMakeBuffer` allocated a WebGL buffer, then uploaded typed-array data *before* assigning its handle into the owning `layer`. If `bindBuffer` or `bufferData` threw, the outer `fvRegionBuildLayer` catch could delete earlier assigned buffers but could not see the newly allocated failing handle: orphan GPU allocation. Repeated failures under memory pressure could accumulate leaked WebGL buffer objects.
- **Correction:** `fvRegionMakeBuffer` now explicitly deletes its unassigned handle if binding/upload throws, rethrowing the original error. Normal layer release nulls each handle and zeroes its accounted bytes to be idempotent. Exact successful typed-array `byteLength` is tracked per *secondary* physical-region layer; `FoamLensRegionScene.gpuPayloadStats()` exposes live buffer upload payload bytes and region count. The API **must not** be described as actual VRAM, driver allocations, primary-scene memory or total app RAM.
- **Source-executed regressions:** stress 40 measured allocations with 90k-component geometry vectors (four real layer buffers each), ensuring bounded live upload bytes, no double deletion, and 100% buffer creation/deletion balance; inject a failure on the 4th WebGL buffer upload and assert that *both* the unassigned buffer and all assigned buffers are released exactly once. The real Windows OpenFOAM metal/mold smoke now reports secondary uploaded payload bytes, validates one physical secondary region and nonzero data, and requires identical payload after a measured→missing-field→measured frame cycle on the exact imported mesh.
- **Limitations and acceptance:** JS instrumented WebGL tests validate upload/accounting and injected exceptions; Windows QuickCup tests validate packaged WebView2 live objects. They do not measure physical GPU memory consumption, its texture/depth-buffer overhead, browser process RAM, or stress a multi-million-cell case on the owner's GPU. No arbitrary numerical VRAM thresholds or real-case measurements were invented. Exact-HEAD PR run pending; no release, tag, Store or change to visual identity.


## 2026-10-11 — Block 1 B1.5: exact physical-frame visibility preserves valid GPU region layers

- **Verified base:** main `c89e7042109bfa4e65ff243686ddee67d4cfaee9` from PR #60; [exact merge CI 38133803740](https://github.com/michels-lab/FoamLens/actions/runs/38133803740) **SUCCESS** (QuickCup/VTK, scientific tests, Windows portable+installed, screenshot evidence).
- **Root cause:** `fvRegionApplyVisibility` called the full `fvRegionLoadFrame` whenever a previously hidden secondary region was shown. The full path deleted ALL still-visible correctly loaded GPU buffers and reread ALL secondary OpenFOAM fields, regardless of whether their own region/physical frame had changed. Repeated show/hide of one mold or fluid region caused unnecessary file parsing, allocations and view flicker, and could increase memory pressure with large cases.
- **Correction:** `fvRegionLoadFrame(c,time,{preserveLoaded:true})` is requested only from visibility changes. The scene reuses all currently visible secondary layers if and only if every retained layer belongs to the active WebGL context, is marked visible and has the **exact selected OpenFOAM physical time**. Only missing regions are loaded, and the camera fits the union after activation. Ordinary case/field/time changes keep the default full reload. Incompatible/stale layers prevent preservation altogether.
- **Executed-code regression:** runs the actual asynchronous physical-region loader in an isolated Node process: showing fluid retains the same measured mold GPU object, parses only fluid, releases zero mold buffers and fits the union; a no-op second reload does no parsing or GPU disposal; default playback reloads both; a stale mold time forces explicit full replacement instead of fabricating alignment.
- **Scope/limits:** the existing time-grid exact-lookup and missing-field geometry-only rules are unchanged. This optimizes region visibility, **not** a large-dataset VRAM benchmark, GPU performance claim or on-disk different-time-grid fixture. PR-head QuickCup/VTK, Windows native install and rendered-gate evidence remain required before merge. No version bump, release or Store submission.


## 2026-10-11 — Block 1 B1.3: real on-disk OpenFOAM asymmetric metal/mold physical-time fixture

- **Motivation:** previous PR #59/#60 native smoke tested missing measured field by temporarily filtering `discoveryModel.fields[].times` after import; correct parser behavior was exercised, but it did **not** demonstrate that case discovery/import and the installed native renderer handle truly different region time grids sourced from files on disk.
- **Source evidence:** private B13 QuickCup fixture branch `foamlens-real-fixture-b13` genuinely contains `0/mold/T`, `9.8/mold/T` and `9.8/metal/T`. These directory/file names were confirmed before authoring the fixture. No research file is modified upstream.
- **Windows fixture creation:** copy the original real B13 case into the existing independent smoke-case set and a new `SmokeCase_Asymmetric` isolated copy. Remove **only** `9.8/mold/T` from the new copied case after confirming other real values exist. Keep `0/mold/T`, `9.8/metal/T`, mesh, all other fields and all source-file bytes untouched. Reject missing source inputs instead of faking data.
- **Native packaged acceptance:** WebView2 imports the actual on-disk changed case; check that real discovered metal T includes t=9.8, mold T has at least one earlier measured time but **not** 9.8; select metal T at 9.8; assert mold region is real geometry-only layer without source time or numerical scale and with explicit Geometry-only text, sharing the real GL canvas; then restore the full original B13 case and its exact selected frame for downstream probes and evidence.
- **Scope:** no interpolation or assignment of mold's t=0 measurement to t=9.8; this scenario verifies field availability and safe rendering, not generalized physically asynchronous transient interpolation. CI / packaged screenshots / exact-head test remain pending; no version bump, release or Store change.


## 2026-10-11 — Block 1 B1.2: reproducible opaque metal–mold coplanar depth tie mitigation

- **Baseline:** exact current main `7c7d77b5065814f3cc088066166fcc891fdf007c`, CI [38136514225](https://github.com/michels-lab/FoamLens/actions/runs/38136514225) **SUCCESS** (QuickCup, VTK, scientific test suite, Windows portable + installed, visual gates). No release has been authorized; public v1.8.0 unchanged.
- **Root finding:** one shared WebGL scene renders opaque *primary* first and opaque *secondary* regions next, both with `depthFunc(LEQUAL)`. When actual OpenFOAM adjacent metal/mold interface triangles share raster depth (equal depth is permitted by LEQUAL), a later opaque secondary triangle can overwrite the selected primary's measured color. Equal-depth overwrite can depend on triangle geometry, field selection or import order. This is independent from the already fixed object-center translucent layer ordering.
- **Scoped code correction:** apply `POLYGON_OFFSET_FILL` only while drawing opaque secondary *triangle* surfaces and internal measured face triangles; a minimal positive slope/depth-units offset pushes coincident secondary fragments away from the selected primary, preserving the user's primary-field color at exact ties. Stable sorted physical region names choose deterministic small priority units. Restore `polygonOffset(0,0)` and disable the offset in `finally` after each draw. Transparent surfaces, wireframes and probe markers never receive this depth bias; unsupported GL contexts draw without it.
- **Direct source-executed tests:** render two distinct opaque regions inserted in reversed lexical order and assert deterministic tie bias; switch one to alpha .48 and confirm no bias; unsupported WebGL fallback renders without failure; injected draw failure restores previous frame's offset state. Additional packaged Windows WebView2 native smoke toggles real loaded B13 metal and mold to fully opaque, calls actual `fvRender`, asserts no `POLYGON_OFFSET_FILL` enabled at frame end, zero restored offset factor/units, no WebGL error and restores actual opacities for downstream screenshot/probe QA.
- **Limitation:** this is **an opaque exact-depth tie mitigation**, not order-independent transparency, per-triangle sorting for overlapping translucent geometry, automatic proof of true depth/pixel ordering under all cameras, or an owner-device GPU screenshot acceptance. No quantitative VRAM/RAM measurements are added. Issue #40 remains OPEN until those distinct B1.2/B1.5 gates have evidence. PR-head Windows CI still required before merge; no version bump/release/Store.

## 2026-10-11 — Block 1 B1.2/B1.5: bounded per-triangle alpha sorting and measured RAM scope

- **Baseline:** PR #63 main 36030ae, exact main Windows CI 38138027905 SUCCESS. No release authorized.
- **Root visual defect:** transparencies of separate metal/mold physical regions were globally ordered by region-center depth, not the depths of their own constituent polygons, leading to incorrect blending when their triangles interleave.
- **New bounded implementation:** sorts individual measured transparent triangles from primary and secondary regions by camera-axis centroid, including exact colors and alpha, using one GPU draw with three reused WebGL scratch buffers. Caches CPU arrays only for <=65536 triangles; larger/incomplete/capability-limited scenes use previously validated region-center fallback. Measured GPU buffer payload byte counts explicitly exclude physical graphics-driver VRAM.
- **Correctness guard:** primary GPU buffer is not destroyed and its corresponding CPU measurement buffer is not replaced until the new upload succeeds. Shader/attribute/depth state are restored even after draw errors; failure disables the new path for the renderer.
- **Source tests:** near/far cross-region triangles and camera reversal, deterministic coplanar ties, numeric typed-array alpha, one GPU draw and three bounded buffers, fallback on 1 million synthetic triangles; reports actual resident Node RSS before/after allocating 72,000,000 bytes of *synthetic geometry*, not OpenFOAM measurements.
- **Windows native evidence:** real QuickCup metal/mold scene and installed/portable smoke plus an offscreen WebGL 32x32 GPU overlap pixel test. The known far-blue/near-red alpha .5 scene must return red ~128 and blue ~64 in gl.readPixels. True Windows FoamLENS host-process WorkingSet, PeakWorkingSet and private bytes before/after real QuickCup import are logged.
- **Limits:** triangle-centroid order is not mathematically exact order-independent transparency for crossing/coplanar triangles; hardware-owner visual acceptance still pending. Windows host-only working set excludes WebView2 subprocesses and graphics driver, and GPU upload bytes are NOT total video RAM. A measured huge real OpenFOAM device RAM/VRAM benchmark remains required. Do not close issue #40 or claim full block completion. Exact PR head CI required; no release/version bump.

## 2026-10-11 — Block 1 B1.5: include actual WebView2 renderer processes in real QuickCup RAM baseline

- **Baseline:** PR #64 was merged into main at `cb78a2eb79c015ad684ae2aed447d22ae6bc3a9b` after exact-head [CI 38175353943](https://github.com/michels-lab/FoamLens/actions/runs/38175353943) SUCCESS: real QuickCup+VTK, numeric scientific regressions, real WebView2 RGB overlap pixel checks, Windows portable/installed and screenshot evidence. Its one-million-triangle synthetic RSS test is not a real large OpenFOAM case memory claim.
- **Gap:** prior native performance log sampled only `Process.GetCurrentProcess().WorkingSet64`, which excludes the actual `msedgewebview2` renderer processes carrying the 3D WebGL buffers and CPU parser. It therefore understated the desktop app's resident process-memory scope.
- **Scoped instrumentation:** from the actual FoamLENS `CoreWebView2.Environment.GetProcessInfos()` API, deduplicate process IDs associated with that WebView2 user-data folder, open live Windows processes and sum their measured WorkingSet64 and PrivateMemorySize64. Take before/after snapshots around the existing real imported B13 metal/mold smoke; add host working set/private bytes; log per-scope totals, deltas, WebView2 process counts and unreadable PIDs as explicit JSON. Fail the native smoke if no WebView2 process is measurable. The official SDK API returns environment-wide processes excluding Crashpad; exited/inaccessible processes can be omitted and their count disclosed.
- **Boundaries:** aggregate host + environment WebView2 process working sets count resident process memory, not unique physical page ownership, graphics-card VRAM, OS GPU residency, full application process-tree coverage, peak over the load, or a production multi-million-cell OpenFOAM workload. Do not claim these values or invent capacity thresholds. Exact-head Windows CI and real logs are mandatory evidence before merge. No release/version bump/Store work.

## 2026-10-11 — Block 2 B2.1: reject false physical zero in Data temporal alignment and 3D Compare

- **Reproduced scientific defect on source functions before patch:** JavaScript `Number(null)`, `Number('')` and `Number(false)` converted missing physical samples and timestamps to `0`. Example: `taFinitePairs({t:[0,null,2,'',4,false],y:[10,20,30,40,null,6]})` produced invalid rows, overwrote real t=0 after deduplication and admitted a missing measurement as measured zero. `taDifferenceValues([null,10],[5,3])` returned `[-5,7]`; `fcResolveTime([0,9.8],false,'exact')` could treat false as actual t=0.
- **Fix:** strict numeric or decimal/scientific-notation text conversion in source-executed temporal alignment and 3D compare; preserve genuine zero and numeric OpenFOAM timestamps, reject blank/boolean/missing values, guard spatial comparison and interpolation; Pearson is evaluated only on the exact valid physical-time pairs used by metrics. No invented or interpolated missing field data.
- **Tests:** add production-core regression cases to `desktop/tests/temporal-alignment.test.cjs` and `desktop/tests/field-compare.test.cjs`. Local V8 production-function spot checks passed for 13 targeted cases; full current-commit Node suite, real OpenFOAM Windows QuickCup and installed/portable UI evidence **not yet run at time of this entry**. Require exact PR-head green CI before merge. B2 remains **IN PROGRESS**.
- **Release:** not authorized; do not publish or change version. Scope issue #30; #40 stays open for hardware/transparent-interface acceptance.

## 2026-10-11 — Windows installer acceptance and shortcut choices (shared Michel's Lab owner request)
- Native Inno Setup candidate gains explicit Welcome and full existing `desktop/LICENSE.txt` acceptance page; never shorten/replace existing FoamLens proprietary rights.
- Existing unchecked desktop shortcut remains optional. Adds unchecked post-install Notepad helper with bilingual taskbar pinning steps; not a silent pin or claim of completed OS action (Microsoft requires app/user interaction).
- Adds actual installer-source regression test to `desktop/tests/windows-icon.test.cjs`. Source/CI candidate pending exact-head Windows compile + real interactive wizard visual proof. No version bump or release.

## 2026-10-11 — Block 2 B2.2/B2.3: missing physical timestamps and cross-view probe values
- Following PR #66, further source audit found `fwTimeTimes`/`fwTimeCurrent` converting blank/false OpenFOAM physical times to 0 and Field point/cell/face samples treating missing values as 0. An isolated patch plus source-executed regression was submitted as FoamLens PR #68; **Windows exact-head CI still pending**, so no claim of validated merge.
- Also reproduced 3D Compare `fcProbeDescriptors` converting null/false probe measurements or missing coordinates to measured zero across View A, View B and extra views, which can contaminate derived Time Series. New source fix rejects unmeasured or geometry-only probe descriptors, preserving valid numeric zero and numeric-string '0'; source-executed V8 spot cases passed. `field-compare.test.cjs` now exercises the exact production source under real mock descriptor variations.
- Both changes are independent of Windows installer PR #67 (validated and merged); native OpenFOAM integration and current Windows UI smoke must pass before closure. Issue #30 remains open, no release authorized.

## 2026-10-11 — B2.4: stale synchronized 3D data and false primary physical t=0
- Found after green B2.2/B2.3 PRs #68/#69 merged: 3D View B and View 3/4 still called `Number(fvState.time)`; null/blank/false could silently select t=0. Compare A/B swap also used that unsafe timestamp and `map(Number)` on frame-time metadata.
- Scoped fix: strict `fcPrimaryPhysicalTime` source, no swap on unmeasured primary time, no fabricated t=0 in swap lists. Additional viewport invalidation clears stale CPU field, mesh, probe and renderer draw counts and advances sequence token on absent/incompatible time/field or caught error, preventing old data appearing in 3D video export.
- Added direct production-function regression to `desktop/tests/field-compare.test.cjs` preserving authentic t=0. Exact-head Windows/QuickCup and installed UI CI is pending. Issue #30 remains open; no release authorized.

## 2026-10-12 — Physical mesh bounds correctness in single-scene multiregion camera fit
- Found false-zero risk in `fvRegionUnionBounds`: incomplete mesh bounding boxes and null/blank/boolean XYZ values were coerced to physical zero by JavaScript. This could contaminate the framing union of genuine metal/mold geometry.
- Corrected validation to accept only finite number/numeric-string XYZ triples with nonreversed min/max. Bad mesh bounds are skipped without inventing coordinates, preserving union bounds for remaining valid OpenFOAM regions.
- Added actual production-kernel regressions in `desktop/tests/field-view.test.cjs`; manual direct V8 check and exact-head Windows QuickCup CI required before merging. No release and no GPU-memory-performance claims from these tests.

## 2026-10-12 — Exact binary provenance for automated Windows UI evidence
- Release evidence audit found that the source/manifest/image hashes are checked, while validation of the actual candidate binary SHA-256 was delegated to a separate publication snippet. Added direct optional real-file digest verification to the visual gate itself, made candidate Setup+Portable paths mandatory when `--require-portable` is enabled, and required this at both Windows build/QA and release verification.
- Added executed negative fixture scenarios: mutate Setup or portable after screenshot capture and require the validator to reject otherwise-correct image evidence. No user pre-release visual blocker, Store change or release authorized. Exact-head CI still required.

## 2026-10-12 — Scientific Block 3: missing measurements in phase and energy post-processing
- Source-executed audit reproduced `Number(null/false/'') -> 0` in `saPairs`, `saContiguousIntervals`, `eaFinitePairs`, `eaClosureMetrics` and `eaQuantile`. This risked fabricated solidification/remelting events, energy integrations and closure metrics from samples OpenFOAM did not measure.
- Both scientific modules now use local strict physical-number parsing for numeric/string measurements while retaining genuine `0` and scientific notation; UI formatters also avoid presenting an absent value as zero. Production-source V8 cases pass, with regression tests expanded for phase progression and energy audit.
- This is a source correctness fix only. Exact-head Windows + real OpenFOAM CI pending; phase thermophysical inference and case-specific conservation/sign conventions remain intentionally out of scope.

## 2026-10-12 — Thermal Analysis: missing physical samples and false temperature zero
- Confirmed `thPairs`, `thIntervals` and thermal display formatting used `Number(null/false/'')`, treating missing OpenFOAM measurements/time as zero. This risks fake cooling/heating rates and thermal statistics.
- Added strict numeric/string physical sample parsing, kept genuine zero and numeric time, and expanded executed core regressions to exercise missing timestamps, temperatures, integrals and intervals. UI representation now uses an em dash for missing thermal readings rather than zero.
- This is a validated source smoke candidate only; exact-head Windows/real OpenFOAM CI pending. Temperature rates still derive from measured endpoints; no recalescence/latent-heat inference or release claimed.

## 2026-10-12 — Energy closure integration must preserve the original physical-time grid
- Reproduced with the actual `eaAnalyzeFluxGroup` production function: aligned times `[0,1,4]` and a missing t=1 reading yielded two compact residuals `[1,5]`, then `eaTrapezoid` mistakenly combined them against the first two timestamps to report an apparently valid 3 J integral.
- Fail-closed correction: if not every aligned physical timestamp has a finite advective, diffusive and total power triple, mark the group's integrated closure unavailable, without generating a fictitious energy value. Preserve full exact-grid integration and existing closure metrics for genuinely complete datasets.
- Added executed direct production-function negative and positive regressions; combined PR #76 requires a new exact-head QuickCup/Windows validation after this scientifically material correction. No new version or release.

## 2026-10-12 — Shared agent contract synchronization

Synchronized only the managed blocks in AGENTS.md and .github/copilot-instructions.md to Michel-Software-Standards child-agent-core 2026-10-12.1. Local product instructions remain byte-for-byte unchanged outside those blocks. Carries current installer EULA/shortcut, standalone HTML (where applicable), and independent work during CI policies; does not modify app code, workflows, versions or releases. Validation: one managed block per target, exact canonical body and preserved local prefix/suffix. Product/runtime acceptance is not inferred from this documentation change.

## 2026-10-12 — Capture real physical multiregion WebView2 evidence in exact-artifact manifest
- Discovered that both packaged native runs already capture `field-real-multiregion.png` after actual QuickCup metal+mold load, but `make_visual_evidence.py` included only generic Home/About/Data/Field screenshots. The physical two-region evidence was outside the integrity manifest and optional for publication.
- New strict opt-in `--require-multiregion` captures separate installed and portable real-field screenshots as `field-multiregion` bound to exact Setup/Portable SHA-256, validates viewport/content/checksum/variant, fails if missing or tampered; fixture-backed Windows CI enables the flag and publishing now requires it. Does not mislabel synthetic offscreen alpha graphics as OpenFOAM field evidence.
- Added explicit synthetic *test-only* screenshot fixtures to negative regression: missing portable real-case image, bad digest. This extends issue #29/#40 automated evidence, but is **not** proof of correct intersecting translucent surfaces or full owner-hardware VRAM measurements; both remain open. Exact-head Windows/QuickCup CI pending; no release authorized.

## 2026-10-12 — Physical multiregion color and export ranges cannot invent measured zero
- Code audit found `fvRegionObserveRange` accepted `range.valid === true` with `Number(null/false/'') === 0`, while `fvRegionBuildLayer` painted region volume/point/internal-face data without independently verifying its range minima and maxima. A bad frame or fixed-video range could color metal/mold against a fictitious thermal scale.
- Added strict `fvRegionMeasuredRange` for real physical minimum/maximum, non-reversed ranges and explicit `valid:true`. Region video scans omit invalid frames, while the layer GPU coloring now requires *both* the measured source frame and the fixed video scale to be valid; otherwise the geometry remains neutral. Real 0 and numeric-string/scientific bounds remain supported.
- Extended actual production-region regression in `desktop/tests/field-view.test.cjs`, with direct source-slice checks guarding all three field associations. Real-case Windows CI pending; no inference of real GPU VRAM and no release.

## 2026-10-12 — Field 3D alpha sorter rejects fabricated camera coordinates and invalid buffers (candidate)

- **Diagnosis:** the small-scene global alpha triangle sort used `Number(camera.target[i])`, yaw/pitch/distance conversion and color buffer uploads without rejecting `null`, `false`, blank strings or finite-but-overflowed view-axis depth. JavaScript silently interprets several missing values as measured camera zero; plain array buffers throw on `subarray`, and invalid measured color values can propagate to WebGL.
- **Correction:** fail closed to the existing bounded physical-region fallback when camera target/distance/yaw/pitch are not explicit finite numeric metadata, when distance is zero, when position/color buffers lack `subarray`, when vertices/colors are nonfinite or when projected depth is nonfinite. Actual numeric or numeric-string zero remains valid.
- **Evidence:** direct V8 execution of the production `fvTransparentTriangleSort` candidate passed 60 focused input checks across real two-region sorting, numeric-string physical zero, null/boolean/blank/nonfinite camera components, nonfinite GPU colors, unsupported position arrays and an intentionally overflowing finite camera projection. Source-level `desktop/tests/field-view.test.cjs` regression added. This is JavaScript validation, **not** yet packaged Windows/WebView2 or physical GPU acceptance.
- **State:** candidate pending exact-head GitHub Actions Windows build, installer, native UI and QuickCup tests. No release; issue #40's arbitrary intersecting transparency and real VRAM evidence remain open.

## 2026-10-12 — Field multi-region fit refuses nonfinite camera distance (candidate)

- **Reproduced:** executing the actual `main` `fvRegionFitCamera` with legitimate individually finite, opposite-sign bounds `[-1e308, 1e308]` produced `diagonal=Infinity`, returned `true` and overwrote a previously valid camera `distance=5` with `Infinity`. Such a camera cannot render the physical scene. A still-finite union diagonal of `1.4e308` also overflows after the standard `×1.65` camera margin.
- **Bounded correction:** reject the fit before changing view state unless the union center and final fitted distance are finite and distance is positive. Preserve the previous view, do not call the renderer for an invalid fit. Do not synthesize or clamp an enormous scientific coordinate.
- **Local proof:** the same production-harness inputs on the candidate reject the invalid fit (`false`, preserved target `[2,3,4]`, preserved distance `5`, no render) and still accept normal `[0,0,0] … [2,2,2]` bounds with the original distance and exactly one render. Source-executed regression added to `desktop/tests/field-view.test.cjs`.
- **State:** current candidate must pass exact-head native Windows, installer, QuickCup and UI evidence CI. No release. Real high-dynamic-range physical meshes and large GPU VRAM remain outside demonstrated acceptance.

## 2026-10-12 — Single-region camera fallback obeys finite physical bounds

- **Reproduction:** after guarded multi-region fit rejects a measured mesh with finite endpoints but unrepresentable extent, `fvCameraFitCurrent()` could still overwrite a good single-region camera with `Infinity` via its independent `(min+max)/2` and `diag*1.65` code path.
- **Fix:** reuse the audited `fvRegionUnionBounds([mesh])` finite measured-geometry contract; validate the final distance and center before mutating the camera and before rendering. Preserve the previously valid view when physical bounds are unrepresentable; never fabricate a clipped scientific extent.
- **Source-executed evidence:** mixed-sign `[-1e308,1e308]` and fit-margin overflow `[0,1.4e308]` retain the previous `[4,5,6]` target and distance 8. Ordinary `[0,2]^3` still fits to target `[1,1,1]`, distance `sqrt(12)*1.65`, exactly one renderer draw.
- **Status:** targeted production source execution PASS, Node/Windows QuickCup and installed-package CI pending exact PR SHA. No release and no claim of real GPU VRAM measurements.

## 2026-10-12 — Field transparency/static-frame optimization and GPU evidence infrastructure

- **Merged #96** (`f1043cbd007e95bec45e9b0778dad404c7d45148`): when scientific positions/colors, opacity and camera are unchanged, reuse the existing three WebGL transparent attribute buffers without re-sorting or re-uploading. 23,112-triangle *generated* regression measures three initial uploads totaling 1,941,408 bytes and zero additional uploads over four unmodified draws. Source-executed timing is diagnostic only, not FPS or driver VRAM. PR exact-head Windows, QuickCup, installer, and UI smoke PASS; main push CI `#38284882537` PASS.
- **Merged #97** (`f823d3405de13cf25b129bb499b6b45926e85707`): Windows `tools/measure_gpu_process_memory.ps1` samples valid GPU Process Memory dedicated/shared counters only for verified WebView2 descendants of a real FoamLens.exe PID. Synthetic attribution/no-extraneous-process and unavailable/invalid-counter tests PASS; PR Windows/QuickCup smoke and main push CI `#38286766333` PASS. **Counter values are not automatically exact total graphics-driver VRAM**; known Windows KB4490156 counter inaccuracy noted.
- **Merged #99** (`94a36ce877d76e27d969ca5c978b80e1a16f92f5`): bounded UTC timestamped GPU counter series to capture real loaded/scrubbed/unloaded large OpenFOAM case observations. A missing/invalid reading invalidates reported delta rather than inventing 0 MB. Synthetic series regressions, source QuickCup, Windows packaged installer/portable and real UI checks PASS in PR run `#38287110785`. Real owner hardware captures and WPR/WPA corroboration are **not** yet collected.
- **Pending #98**: capability-gated, approximate per-fragment weighted-blended WebGL2 transparency for all-translucent intersecting physical regions, limited to devices with float buffer/blend support. Windows CI is ongoing. This is **not** exact OIT; do not mark as merged or hardware accepted before CI. The existing sorted/fallback path is retained.
- **Remaining issue #40**: real physical-GPU crossed-triangle evidence, documented adapter/driver/OS and actual OpenFOAM large-case VRAM/counter cross-check; verify process memory and responsiveness over load/playback/unload. No automatic release, tag, or updater publication.


## 2026-10-12 — Weighted WebGL2 OIT activated with real OpenFOAM; crossed-polygon pixel check pending

- **Merged #98** (source commit `6905b0668d247cf8d913a1a3fdd8a0286f673fbc`): bounded, capability-gated WebGL2 weighted blended **approximate per-fragment** transparency. Exact-head PR CI `#38287191059` passed Windows/QuickCup, real native OpenFOAM metal+mold single-canvas loading, Setup/EULA, shortcuts and two-viewport render validation. The actual native smoke logged `weightedOit.active=true`, both `EXT_color_buffer_float` and `EXT_float_blend` support, estimated 1,723,599 scratch bytes and no OIT activation errors. No claim of physical exact OIT or driver VRAM.
- **New targeted native check:** controlled synthetic triangles with *opposite physical Z gradient across the same projected XY*, rendered in forward and reversed source order through the **real production WebGL2 OIT function** on an offscreen canvas. Compare two nonblank RGBA pixel locations, bounded color differences and GL errors; restore actual imported OpenFOAM camera/field/layers in `finally`.
- **Status:** new crossed-triangle check requires its own exact-head Windows/QuickCup and native smoke CI. Until that result, classify this validation as implemented but **unverified**. Hardware adapter-level VRAM/WPR evidence for large cases still outstanding under issue #40. No release or update feed changed.

## 2026-10-12 — GPU memory provenance, process topology and verified native crossing transparency

- **Merged #101** (`14e0fcabad4dc5faf1f5bb148fec51bda8a190b0`): after exact-head Windows CI `#38289073171` passed real OpenFOAM QuickCup, packaged Portable/Setup, EULA and real two-viewport screenshots, the native WebGL2 pixel proof checks two synthetic polygons whose relative depth reverses across the image. The test runs the actual weighted transparency code, compares forward/reversed source order and checks GL errors; the renderer is a **weighted approximation**, not mathematically exact order-independent transparency. Real OpenFOAM metal/mold context restoration is tested.
- **Merged #103** (`655d38b37182cea8184e66df011d5698adc1fec6`): exact-head Windows CI `#38290101820` PASS, including GPU snapshot provenance regression, QuickCup, Portable and installed smoke tests, EULA, shortcuts, and native Home/About/Data/Field captures. The protected build now uploads `foam-gpu-portable.json` and `foam-gpu-installed.json` from **actual just-launched executables**, recording source checkout SHA, PID, UTC timestamp, runtime variant, counter values or explicit `unavailable` and null. Initial launch readings are **not** a large case's loaded-frame VRAM peak.
- **Merged #102** (`97eacc651c420d4bab3abc3f84c79ab1bda18537`): exact-head Windows CI `#38290222740` PASS after correcting the synthetic capture fixture to match the actual sampler's `processes` field. GPU counter time-series deltas are no longer reported if the WebView2 PID set changes or descendant counter coverage is incomplete, preventing false leak/growth claims. Measured snapshots/peaks remain separate from defensible start/end delta.
- **Pending #104**: add Windows OS-build + detected graphics-adapter/driver inventory with no invented selected-device identification or driver-memory estimate. Exact-head CI must complete before merge; no assertion of success from pending status.
- **Remaining issue #40, NOT closed**: physical large-scale OpenFOAM throughput/VRAM measurements under a known GPU and driver, corroboration with WPR/WPA or suitable vendor telemetry where Windows GPU counters are inaccurate, and cross-device visual evaluation of approximate OIT on intersecting real geometries. No new installer release, tag or updater feed published.


## 2026-10-12 — grouped Field OIT, loaded GPU telemetry and Setup task follow-through

- **Superseded branches:** closed temporary draft PRs [#106](https://github.com/michels-lab/FoamLens/pull/106) and [#107](https://github.com/michels-lab/FoamLens/pull/107) after verifying the original WebGL2 OIT, crossed-surface regression and GPU inventory work was already integrated into main through earlier reviewed PRs. Avoided replacing newer main implementations with stale branch heads.
- **Field OIT lifecycle — merged:** [#109](https://github.com/michels-lab/FoamLens/pull/109) completed exact PR-head Windows workflow [#38296894314](https://github.com/michels-lab/FoamLens/actions/runs/38296894314) **SUCCESS** including real QuickCup/VTK, Node regressions, Portable smoke, installed Windows Setup, licensing/shortcuts and visual evidence. Squash merge `c8ca96ab4efc81bc1b0d0470e043aeede3c05d0f`. The patch releases temporary RGBA16F/R8 textures on inactive/opaque scenes and failed draws, clears enabled vertex attributes on GPU exceptions, prevents stale simultaneous OIT/sorted-path evidence and enforces the real packaged Field diagnostic invariant. Production weighted shader regressions also executed directly in V8 on the PR source and passed.
- **Loaded-case GPU process counters — candidate:** [#110](https://github.com/michels-lab/FoamLens/pull/110) adds a bounded atomic readiness/acknowledgment handshake between the *real rendered OpenFOAM* native Windows application and a three-sample GPU process counter collector, separately for Portable and Setup. Exact PID, checkout SHA, physical-case provenance and no-fabricated-VRAM semantics are checked. The first CI build [#38297713268](https://github.com/michels-lab/FoamLens/actions/runs/38297713268) exposed a concrete pre-existing bug: `capture_gpu_memory_series.ps1` dot-sourced a module with its own default `RootProcessId=0`, overwriting the real PID. PR candidate now passes the actual PID into the nested dot-source and tests preservation; **new exact-head CI remains necessary**. Hosted Windows QuickCup cannot establish an owner's multi-million-cell hardware VRAM peak.
- **Installer user choice — candidate:** [#111](https://github.com/michels-lab/FoamLens/pull/111) adds distinct unchecked desktop-shortcut and taskbar-guidance options on the installer Tasks page, with truthful user-owned Windows pin instructions rather than an unsupported forced taskbar pin. Real install/uninstall opt-in and opt-out checks were expanded. First CI [#38298021838](https://github.com/michels-lab/FoamLens/actions/runs/38298021838) identified a stale `windows-icon.test.cjs` assertion still expecting the old post-install unchecked checkbox; candidate updates the test for new explicit `Tasks: taskbarhelp` behavior. **New exact-head CI remains necessary.**
- **Boundaries:** no Microsoft Store work, no tag/release publication, no owner hardware certification, and no claim that post-release human visual acceptance has occurred. Issues #29, #30 and #40 retain their evidence-based completion requirements.

### 2026-10-12 — independently verified loaded-case GPU evidence merged

- [PR #110](https://github.com/michels-lab/FoamLens/pull/110) integrated to `main` at squash commit `52c91e4b8f2095b2a42238a5e16e191c1f727061`, after full exact-head [Windows run #38299366963](https://github.com/michels-lab/FoamLens/actions/runs/38299366963) **SUCCESS** (real QuickCup/VTK, portable+installed actual scientific UI, installer EULA/shortcuts, screenshots and SHA-256). Measured portable loaded-case process GPU counters were explicitly seen as `counter-sampled` on a prior CI attempt; subsequent complete CI verifies the corrected runtime handshake, sampler, installed/portable evidence and release contract. The initial source-PID regression and minimized WebView2 false five-timer-tick threshold were fixed and backed by executable regression checks. Do not claim adapter-total VRAM or owner device performance; maintain #40 pending real large-case owner hardware and post-release visual acceptance. No public release/tag was published.

### 2026-10-12 — grouped Windows installer choice accepted and merged

- [PR #111](https://github.com/michels-lab/FoamLens/pull/111), exact PR-head `9976cfc4f805870e08f9517bf854a0fed9aaafc7`, [Actions run #38299736136](https://github.com/michels-lab/FoamLens/actions/runs/38299736136) **SUCCESS** for real QuickCup/VTK, Windows source regressions, portable execution, installed Inno Setup smoke, actual desktop shortcut opt-in/opt-out and uninstallation, interactive Welcome/EULA, and rendered Home/About/Data/Field evidence. Squash merged to main at `c3db2c0c33fbdde08c1e8f3312eb89dd372605c8`.
- Interactive Setup exposes separate unchecked desktop-shortcut and taskbar-*instructions* options. Windows pinning remains user-controlled; no unsupported automatic taskbar modification is claimed.
- During CI, repaired a source-test expectation that still asserted the old Finish-page help checkbox, then rebuilt the PowerShell installer-choice test from a pristine source after a malformed duplicate-block edit. A clean exact-head CI pass is required and was obtained.
- All three focused independent blocks #109 (OIT GPU lifecycle), #110 (real-loaded OpenFOAM GPU-counter evidence) and #111 (Setup user choices) are now merged to main. Their individual exact-head Windows CI runs passed; a new aggregate same-`main` validation/build has **not** yet been demonstrated in this note. No new version, release or updater feed publication was performed. Real owner hardware VRAM/performance certification and post-release owner visual review remain separate.

### 2026-10-12 — FoamLens Desktop v1.8.1 candidate prepared (publication conditional)

- Owner authorized execution of the combined validation, new Windows Setup/Portable version and GitHub release, **only after exact candidate-scoped automated gates pass**. Source branch `release/desktop-v1.8.1-20261012` is based on `main` with the fully merged #109/#110/#111 changes.
- Coordinated `desktop/src/FoamLensDesktop/FoamLensDesktop.csproj` `Version`, `AssemblyVersion`, `FileVersion`, Inno Setup version fallback, and embedded frontend default `Desktop v1.8.1`. `CHANGELOG.md` describes physically scoped GPU memory instrumentation, OIT cleanup, and optional shortcut/taskbar help. A Windows regression checks all four version sources and changelog equality.
- Candidate PR Windows CI must validate private real QuickCup and VTK, .NET 8 WinForms and WebView2 portable/installed native smoke, real two-region Field and Data layouts at two sizes, EULA screenshot, actual Inno tasks opt-in/opt-out/uninstall, updater security contract and exact artifact screenshots/checksums.
- Do not publish or report a valid release until a **new merged main HEAD** passes the same CI and the built-in `release:` workflow actually uploads `FoamLens-Setup-v1.8.1.exe`, `FoamLens-Portable-v1.8.1.exe` and corresponding SHA-256 files. Do not bypass the workflow with raw assets. No Microsoft Store packaging is authorized. Owner's post-release visual review and owner GPU large-scene/VRAM validation are not claimed complete.

### 2026-10-12 — Desktop v1.8.1 public release and downloadable Windows binary verification

- **PUBLICATION COMPLETE:** [FoamLens Desktop v1.8.1](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.1), published `2026-10-12T23:49:58Z` through the protected `release:` main workflow after source QuickCup/VTK, portable + installed real OpenFOAM smoke, installer/EULA/shortcuts and exact binary-bound rendered UI gates.
- **POST-PUBLICATION VERIFICATION:** [PR #113](https://github.com/michels-lab/FoamLens/pull/113), independently verified by [GitHub Actions run #38324972466](https://github.com/michels-lab/FoamLens/actions/runs/38324972466) (**SUCCESS**). Downloaded the *actual GitHub Release* binaries and checksum files, not the PR artifacts. Checked stable published metadata, matching source tag + project version, real Windows PE headers, GitHub asset-size metadata and cryptographic SHA-256 against downloaded `.sha256`.
- Public **Setup** `FoamLens-Setup-v1.8.1.exe`: `68,493,039` bytes; SHA-256 `508d10e32a693ff59543bed7af458ffb42472d6ef23172959d66409c900a4a1e`.
- Public **Portable** `FoamLens-Portable-v1.8.1.exe`: `73,794,183` bytes; SHA-256 `c11e9aa0202439c46d97a9f8c322d9ecf40b748db40d47ff4a1204b82cedc017`.
- A permanent, separately gated audit workflow and negative regressions were added to detect missing, renamed, corrupted, truncated, draft or wrong-version releases. The post-release audit report is preserved as a separate workflow artifact. The release artifacts themselves are **immutable**; this work does not edit or silently replace the existing v1.8.1 public binaries.
- Microsoft Store packaging remains paused; no Authenticode certificate/signature or personal GPU device/peak-VRAM certification is implied. User's visual review occurs **after** release; it is not falsely recorded as complete.

### 2026-10-12 — 2D OpenFOAM large-case response + v1.8.2 distribution candidate

- Owner evidence: v1.8.1 imported **3,008 / 3,008** files, then reported **95%**, **184.8 s elapsed**, and `Updating analyses` on a 2D case. Earlier steps incorrectly said `Waiting`. This is an owner-observed product latency and evidence of a slow full-case workflow, not a measured parsing time or proof of any one algorithmic bottleneck.
- **Performance fix already merged to `main`** in `299fa8f2d6142252c4df255581f600bf407dc1ea` following source-executed 3,008-series tests [#38333782098](https://github.com/michels-lab/FoamLens/actions/runs/38333782098) and full Windows/QuickCup suite [#38333782068](https://github.com/michels-lab/FoamLens/actions/runs/38333782068), both SUCCESS. See `docs/SCIENTIFIC_2D_FAST_IMPORT_AUDIT_2026-10-12.md`. Large imports open usable views first, defer solver coupling/phase-front/findings to the explicit full audit/appropriate workspace; never report not-yet-evaluated data as Healthy. Probe comparisons now index by case+field+physical probe in linear passes and file panels render 80 rows initially.
- **v1.8.2 release candidate:** `release/desktop-v1.8.2-2d-import-20261012` matches .NET AssemblyVersion/FileVersion, Inno Setup, frontend About fallback, both README and changelog. This candidate is **not** the public release until exact-head Windows portable and installed binaries pass real QuickCup/VTK, screenshots, EULA and signed-asset-integrity (SHA-256) gates and the subsequent `release:` main workflow creates the actual tag and assets. Existing v1.8.1 binaries remain immutable.
- **Distribution audit change:** release-integrity regression always runs for new source candidates but downloading from a release requires an actual published tag. Upon publishing from the protected main workflow, separately re-download the GitHub public Setup, Portable and their checksum files and verify physical PE signatures, asset lengths and SHA-256. This ensures future releases are not blocked by a tag that by design cannot exist prior to publication.
- Scientific caveats: the user has not benchmarked v1.8.2 on their real 3,008-file 2D case; synthetic JS finalization times are **not** cold-load speed results. Native persistent disk cache, end-to-end profiler of file types/bytes, worker parallelism and a large-case benchmark remain open. Owner allows a large installer to deliver robust scientific dependencies. No Microsoft Store, unverified personal GPU or Authenticode claim.

### 2026-10-14 — Native OpenFOAM cache merged; v1.8.3 candidate rebased safely

- [PR #123](https://github.com/michels-lab/FoamLens/pull/123) integrated to `main` as `7eb46dfc65f9d8c4d1077ae2319bb946dc05fd7e` after exact PR-head [Windows CI #38496527074](https://github.com/michels-lab/FoamLens/actions/runs/38496527074) **SUCCESS** (private QuickCup OpenFOAM integration and VTK reference success, actual .NET8 cache self-test, portable + installed Windows UI, Inno EULA/shortcut checks) and [native cache integrity #38496527112](https://github.com/michels-lab/FoamLens/actions/runs/38496527112) **SUCCESS**. Native temporal/probe and supported complete ASCII field caches are source-content SHA-256 checked, payload integrity checked, fail-safe and non-decimating.
- Reconciled existing [release candidate PR #124](https://github.com/michels-lab/FoamLens/pull/124) with the merged latest scientific `main` tree while preserving only v1.8.3 version/changelog/doc deltas from the earlier candidate, to avoid silently losing the last scientific cache correction. New candidate-head Windows + native cache + QuickCup/VTK validation MUST pass before any `release:` merge/publishing.
- **Unverified outside CI:** owner's real 3,008-file 2D model cold/warm import, first interactive time, memory peak and comparison to v1.8.1's 184.8 s screenshot. Do not invent a speedup or close [issue #117](https://github.com/michels-lab/FoamLens/issues/117). Public v1.8.2 remains available until an independently validated new release and SHA-256 public-asset audit.

### 2026-10-14 — Optional second field for Spatial Profiles (candidate)

- User requirement: compare two real OpenFOAM Spatial Profile variables at once, e.g. T and liquid fraction alpha1 / available phase-change field, using the **same original case/region, postProcessing profile set, line and physical-time selection** as one variable. Never invent the missing field or its samples.
- Implemented an always-discoverable optional second variable, compatible with all available fields in the selected profile set. Underlying plot and case-visibility predicates select the two exact variables; the profile playback engine builds distinct provenance-preserving field/case groups, and a single case with unequal field snapshots uses the shared measured physical-time range or reports absence when no overlap exists.
- Automatic axis mapping places unlike scientific dimensions/units on independent left and right Y scales, while like units may share an axis. Locked animation ranges are computed independently for both Y axes. Preserve the original one-field workflow with secondary set to None and never fabricate percentage/phase metadata.
- Candidate validation: dual-profile runtime/contract regression test registered in Windows workflow, old profile playback and Windows native OpenFOAM smoke pending. **No release or version bump authorized**.

- Two-field figure titles and the per-case/per-variable native/interpolated playback statuses now name each real field distinctly. Same-case dual-variable playback displays its common physical-time range instead of misleading native-only text.

### 2026-10-14 — Public v1.8.3 documentation CI reconciliation

- Public v1.8.3 publication and exact downloaded Setup/Portable checksum evidence recorded independently. Repaired README's exact-version native regression contract by retaining standalone bold Desktop v1.8.3 / frontend v51 release identity while placing real GitHub release download links separately. No false v1.8.3 release candidate language.
- Corrected user-facing outdated claim that embedded Spatial Profile/Time Series/Solver Logs controls must remain simultaneously visible inside Field: Data already owns these datasets; a separate, still-validated Field UX PR retires their legacy companion tabs. Updated docs do not assert unpublished UI changes are shipped. No release or updater change.

### 2026-10-14 — Native temporal parsing off the UI dispatcher (PR #126 reconciliation)

- Reused the previously Windows/QuickCup-validated source delta of PR #126: native temporal file checksum, persistent cache and streaming parser execute through cancellable Task.Run outside WinForms/WebView2's UI synchronization context. Source hash/cache payload integrity, exact scientific data and UI-thread marshaling remain unchanged.
- Reconciled onto current v1.8.3 public documentation / dual-variable profile main without restoring an old full tree or published version. Fresh exact-head Windows, real QuickCup/VTK and installed/portable tests required. Responsiveness improvement has no claimed measured owner's real large-case speedup; issue #117 stays open.

### 2026-10-14 — Privacy-safe import diagnostics carried through native temporal-worker integration

- After #126 was independently validated on Windows and merged into main, #125 is reconciled without reverting that real off-dispatcher parser. Retains the feature's exact input-report source and regression canaries, dual-variable profiles and publicly verified v1.8.3 README. Full current-head 3,008-series and installed/portable Windows/OpenFOAM tests required before integration. Owner cold/warm and memory benchmark remain open; no release authorized.

Field UI PR #128 CI regression triage and main reconciliation

- Previous Windows failure came from scientific section-ownership test fixture lacking activeAppMode/currentDataView. Updated Data + Time Series fixture and tested Field-mode no-side-effects, preserving staged atomic scientific history behavior.
- A 3,008-curve fast import runner exceeded its existing 2,000 ms wall-clock threshold; the fast-import source was not modified by this UI branch. Retain benchmark bound and retest on exact reconciled head.
- Reconciled approved Field UI fix onto main including integrated dual-variable Spatial Profiles #129 and its Windows tests. Exact installed/portable Windows OpenFOAM and screenshot validation required before merge. No release or version bump.

### 2026-10-14 — Field packaged smoke failure: preserve render-level evidence, fail closed

- PR #128 exact-head Windows run #38655966974 passed real QuickCup and source scientific suites but installed/portable smoke ended before GPU-loaded readiness marker. Initial evidence ZIP contained real Home/About launch pixels but omitted the native failure log, so failure origin could not be diagnosed reliably. Another exact-head run exceeded an existing CPU-congested synthetic import wall clock, which is independently tracked.
- Added a real WebView2 Field screenshot on failed measured 3D/toolbar contract before throwing, and made the GPU readiness helper print a short redacted set of relevant native smoke exception lines when the host dies early. This is diagnostic only: all scientific/physical render failure gates still fail closed. New exact-head CI is required; do not report Field fixed or merged from this step.

### 2026-10-14 — Fixed packaged native Ribbon expectation uncovered by GPU diagnostic

- Exact PR #128 Windows run #38656872770 exposed the actual regression previously masked by an early GPU readiness failure: native smoke expected four legacy Field actions (Profile, Time Series, Logs, Split) and insisted that the old Profile subbar become visible. The production UI correctly removed those 2D-only actions and retained only the 3D tab; native smoke failed on obsolete assertions before any OpenFOAM GPU marker could be written.
- Updated the *real packaged WebView2* validation to require Data-specific plot actions plus all seven 3D camera shortcuts, to reject a legacy Field-profile view request, to keep Data context hidden in Field, and to assert exactly one 3D internal tab. Rendering/scientific provenance gates remain enforced; both portable and installed candidate tests need fresh full CI. No public release authorized.

### 2026-10-14 — Seven-camera Ribbon: bounded laptop width and named-camera fallbacks

- Found an additional compact-screen risk during native-contract review: a CSS !important override kept all seven quick-camera *text labels* expanded despite the existing 1460px button-width cap; this could violate the nonclipping one-row Ribbon contract. Corrected breakpoints to retain full text labels at wide widths, use seven direction-specific 29px accessible/tooltip-labeled quick icons between 760px and 1460px, and defer to the fully named Camera shelf under 760px. Other Field actions use icons below 1800px to avoid hiding the physical-time playback control.
- Actual native render contract checks physical width and accessible name at laptop sizes and visible names at wide size; it must still fail if essential toolbar or canvas geometry is clipped. No new scientific interpolations, camera geometry or field reading logic.

### 2026-10-14 — 3,008-series CI timing regression gate repair

- Identical synthetic fast-import elapsed wall-time > 2 s failures occurred on unmodified main and the 3D UX branch despite real QuickCup passing. Since this test simulates filesystem/UI I/O with immediate mock promises, Windows runner descheduling is not scientific CPU work. The test now measures real CPU consumption via process.cpuUsage() against the original 2,000 ms budget, logs wall time separately, and retains every no-eager-audit, truthful pending state, small-case correctness and visible-plot assertion. This does not establish a cold/warm benchmark on the owner's real 3,008-file case.
- Candidate also reconciles actual Field UI source with the latest main native Task.Run temporal parsing and dual-variable Spatial Profiles. Windows QuickCup, installed/portable, visual geometry and exact-head CI still required before integration; no new release.

### 2026-10-14 — Exact main/PR native temporal worker regression fixed

- Current-commit Windows native-performance tests failed on both verified QuickCup candidates: the PR #128 `Program.cs` assembly had preserved an old direct `await NativeTemporalCache.GetOrParseAsync(...)` inside `HandleTemporalFileAsync`, despite the newer `main` using cancellable `await Task.Run(() => NativeTemporalCache.GetOrParseAsync(...), operation.Token)`. This is an actual UI-thread responsiveness regression caused by manual tree reconciliation, not a stale assertion. Restored the exact current-main handler into the UI candidate, preserving scientific source hashes, cache, reply marshaling and cancellation. Updated exact-head .NET 8 installed/portable CI + OpenFOAM required; no release authorization.

### 2026-10-14 — Real Field sidebar overlap: synchronize Ribbon chrome geometry

- Native packaged Windows smoke showed header 58 px, Ribbon 83 px, and sidebar beginning at 131 px (10 px overlap). The CSS already positions the sidebar using measured header + Ribbon variables; however, measurement ran before synchronous tab/mode height changes, leaving stale values until ResizeObserver executes. Expose the existing measure callback and synchronously recompute on Ribbon panel activation and mode changes, retaining observer updates for subsequent layout/resize. No arbitrary padding or fake visual acceptance. Re-run real Windows portable+installed smoke before merging.

### 2026-10-15 — Verified compact Ribbon physics-clock clipping and fixed row collision

- Two independent real Windows portable smoke runs (#38663779506, #38663774566) passed camera labels, all seven unique icons, cache popover, active physics field, region legends/palette and Play button. Compact clock reported exactly 9.8 s in both the rendered readout and actual loaded frame but failed its combined verification. The inherited `@media(max-width:900px)` workspace CSS forced `#fwTimeReadout` and `#fwTimeSpeed` onto CSS grid row 2 even though the Ribbon uses a six-column, one-row time transport whose first three columns are only 28 px. Restored these two controls to normal grid auto-placement within the Ribbon with an explicit max-content minimum so the measured physical-time text cannot silently clip. No time values, solver data, interpolation, provenance or tolerance changed.
- Native rendered validator continues requiring actual frame time equality, displayed time, correct slider aria-valuetext and physical clock bounds; now logs each subcondition and measured clock geometry separately on failure. Added source regression to the exact-head Windows candidate. Rebuild/retest current PR before merge. No version bump or public release.

### 2026-10-15 — Real installed Windows session Data-view corruption (PR #128)

- Exact-head Windows candidate #38768331755 passed QuickCup/VTK and packed Portable 3D/compact camera/cache clock validation, but installed smoke exposed a separate real cross-session ownership bug: saved Data surface `catalog` came back as `profile` after restoring a Field session. Region, case, time, physical scene, and Field state were all valid; no reason to weaken the session invariant.
- Root cause was `fwSetCompanion` invoking `fwPrevSetDataView('profile')` unconditionally during Field 3D workspace state restoration, leaking a hidden legacy companion selection into the shared Data state. Guarded legacy companion plot activation behind an actually active non-3D view; removed auto-triggered native OpenFOAM field-history parsing from invisible companion changes. Data Time Series retains its existing explicit Build action.
- Added an executed production-function test that calls companion selection while the Field view is 3D and verifies no Data plot hijack, history parse, 3D control reparent or plot-surface activation. Re-run exact-head real Windows Portable/Setup session round-trip and source CI before merge. No release.

### 2026-10-15 — Native case structural checkpoint (issue #117; PR candidate)

- Native folder walker on a cancellable background worker records relative file paths, lengths, modification ticks, structural categories and directory timestamps. On a *complete* walk it atomically stores a per-user, root-hash-keyed inventory with SHA-256 verified JSON payload; incomplete/unreadable scans cannot replace a complete checkpoint. Bad/oversized/unwritable caches fail safely and cannot block OpenFOAM imports.
- Fresh directory/file listing is still REQUIRED before treating metadata as identical. The inventory never substitutes for physical source parsing or SHA-256 field/temporal caches, and does not yet cache field header dimensions or claim speedup. No private source path/filename is added to the external import diagnostic payload.
- Production .NET native-cache smoke and standalone test harness exercise cold/warm, corruption, source size change, incomplete scan, cancellation and synthetic 10,000-entry catalog. Full Windows real-case CI and actual owner cold/warm dataset measurement still required.


### 2026-10-15 — Keep scientific folder import responsive while caching metadata (issue #117)

- Corrected an import handoff bottleneck: the real Windows native folder scanner now emits the final file chunk and `folderComplete` **before** running the optional SHA-256-verified native structural catalog write. Desktop JS can start loading/plotting physical data as soon as enumeration finishes rather than awaiting catalog serialization and disk I/O.
- Collected file size and timestamp once from each file snapshot, tracked saturation-safe known source bytes and actual enumeration milliseconds, and retained partial/cancelled scan safety. The eventual checkpoint still runs with the existing cancellation token; cancellation after delivered completion cannot falsely invalidate the already-enumerated files. Catalog status reports `deferred`, not a fabricated completed cache result.
- Added a source-order CI contract to the native scientific cache job, and it continues running the production .NET numerical/cache integrity regressions. Follow up with real QuickCup/VTK and exact packed Portable/Setup tests.
- This is a *latency dependency improvement*, not a verified speedup. Owner's 3,008-file cold/warm import, CPU/RAM measurements and time to first interactive plot are still required. No release or version bump solely on source checks.

### 2026-10-15 — Indexed spatial-profile physical-time labels (3k+ source datasets)

- The existing `refreshProfileTimes` resolved a sample for every time value by scanning every selected profile with `profiles.find(profileTimeEqual)`, causing O(profiles × times) comparisons when 2D experiments contain thousands of physical-time folders.
- Added a sorted numerical time index plus bounded neighborhood scan using the exact existing `profileTimeEqual` scientific tolerance. Ties preserve **the earliest source profile**, so subtle near-equal timestamps retain the same display labels as before; negative and nonfinite time inputs are handled explicitly.
- Bypass sample lookup altogether for a common multi-case/two-variable physical-time clock because those labels are generated from the authoritative common clock. No physical times, interpolation, scientific values or comparison axes are modified.
- Integrated a production-source Node regression comparing the new index against the original scan for 3,008 unique times, near-equal and high-magnitude times, missing/nonfinite values, and shared-clock mode into the Windows build gate.
- Requires packed Windows validation and owner case measurement. This removes one identified quadratic UI path; no whole-import benchmark speedup is claimed yet.

### 2026-10-15 — Comparable privacy-safe owner import timing evidence

- Added a local Node.js report comparison utility and executable regression tests for two FoamLens Ready-screen `foamlens-scientific-import-performance-v1` exports. Rejects version/mode/file/series/case/source-volume and file-kind mismatches, preserves missing audit timings as null and never fabricates speedups from absent or zero elapsed times.
- Output contains only bounded scientific import stage timing statistics and explicitly warns that privacy-safe reports cannot verify exact input identity or physical values. No private names, paths, mesh values or field arrays are exported.
- Added `docs/OWNER_IMPORT_TIMINGS.md` with correct same-dataset first/repeated methodology. This comparison is a reproducibility aid, **not** a measured improvement of the owner's original 184.8 s / 3,008-file case. Full cold/warm owner benchmark, peak memory and exact Windows binary validation remain #117/#131 gates.


### 2026-10-15 — Desktop v1.8.4 release candidate and scientific acceptance gate

- Grouped merged changes #132, #133, #134 and #135 with Field workspace UX fixes, two-variable synchronized profiles, native structural inventory and profile time-index performance. Candidate aligns C# AssemblyVersion/FileVersion, Inno installer, frontend version, root and Desktop README and Changelog at 1.8.4 without altering Web frontend v51.
- Publication must be triggered only by exact `release:` commit on `main` following candidate QuickCup/VTK, native cache, profile-time, real installed/portable and rendered UI checks. The same main commit must pass publication integrity and SHA-256 redownload checks. Do not claim v1.8.4 is publicly downloadable until GitHub Release verification.
- Owner real 3,008-file cold/warm timing remains an explicit open performance requirement; no invented speedup or fabricated physical values.


### 2026-10-15 — Physical 3D Field scale, dimensions, camera fit, measurement and region legends (candidate)

- Replaced the diagonal-only 3D fit heuristic with a dimensionally faithful eight-corner mesh-bounds fit accounting for the current camera right/up directions, viewport aspect and 14% view margin. No mesh vertices, OpenFOAM internal fields or phase-change values are numerically modified; invalid/infinite source bounds reject fit without corrupting a working camera.
- Added a true-aspect **orthographic** dimensional-inspection mode as Field default; perspective remains explicitly selectable. Both views use uniform X/Y/Z world units; no implicit Z/thickness exaggeration or silent axis rescaling. Fit Model respects all visible physical regions and source bounds, with existing seven directional presets preserved.
- Overlay now renders physical mesh bounding-box edges, X/Y/Z graduated axes and actual minimum/maximum/extent with units selected from SI meters (m/mm/µm). It is optional via Dimensions and recalculates with camera/navigation/frame changes; values originate from source `polyMesh` bounds and are not arbitrary pixels or modeled dataset estimates.
- Added on-demand **Measure** interaction: select two actual OpenFOAM exterior mesh vertices by screen proximity; display Euclidean source-mesh distance, never an invented continuous point. Measurements remain in physical mesh coordinates across camera rotations; Clear measurement releases selected points.
- Multi-region render now shows a separate Field viewport legend for every visible loaded region, with its own field name, time, color scale and SI unit. Flat fields show **Uniform field: value**, not a visually fabricated color gradient; geometry-only/missing data never become fake measured values. The pre-existing full per-region sidebar legends remain.
- Added a production-functions regression for aspect changes, exact source mesh point XYZ, metric vertex selection, distance and uniform secondary scale. Windows full workflow will compile and execute these together with QuickCup/VTK, user interface, installer and scientific gates before integration. Owner physical bounds and ruler visuals still require actual packed WebView2 smoke review; no claimed owner-case benchmark speedup.


### 2026-10-15 — Desktop v1.8.5 physical-scale release candidate

- Align .NET assembly, Inno Setup, frontend version, root/Desktop README and changelog to the grouped new Field features on PR #138. No changes to Web v51 or scientific input values.
- Exact-head real QuickCup/VTK, numeric dimension, packaged Setup/Portable camera/view UI and source/asset integrity must pass before explicit `release:` promotion on main. The publish workflow must verify the actual re-downloaded public binaries; owner's real-case 2D cold/warm speedup remains unmeasured.


### 2026-10-15 — Data Profiles: reuse imported cases and compare real profiles without reimporting (candidate)

- User screenshot shows Data → Profiles still foregrounding `Add files`/`Add folder` after importing an OpenFOAM project with 20 time datasets, 81 solver-log files and **0 parsed spatial profile outputs**. A single global `Case` chooser (B15) was excluding all other cases before profile graphing, and the legacy case comparison manager was offscreen. Do not mistake time directories/solver logs for real spatial profile curves.
- Data Profiles/Time series now foreground a scrollable, **previously imported** multi-case checklist. Every imported case lists its exact parsed profile-curve count, indexed/pending profile-file count, time-series count and log count. Importing additional data remains possible through a collapsed `Import additional data` section and retains the original native import hooks; no duplication or forced rescanning.
- `Compare profiles` and `Compare time series` require two selected cases with actual compatible data types. Selections override the single-case global filter only inside those Data chart views, preserve independent source-case names/styles and restore the previous global Case/Region choice on `Single case`. The Data Ribbon `Compare curves` action opens this in-context case chooser. Case visibility manually selected for comparison does not spill into Field/Log.
- Profile comparison can include all selected real profile sets and lines by default without carrying over a source-case-specific output-folder filter. Existing dual-variable axes, source coordinates, physical-time alignment and no-fabricated-measurement behavior stay in force. Previously indexed profiles can be materialized only on demand for selected cases.
- Profiles remains navigable with zero actual profile outputs and explicitly explains the difference between imported cases, time series, logs and spatial profiles rather than silently switching views; a usable time-series comparison remains available when those curves exist.
- New `desktop/tests/data-loaded-case-comparison.test.cjs` executes production selection/filter functions with real-vs-indexed vs time-only/log-only cases, verifies case restoration and prevents duplicate import controls, and is included in Windows release gates and lightweight Data CI.
- Status: candidate changes and tests committed on feature branch, integration/public release **not yet claimed**. Unresolved owner real-case profile provenance requires actual OpenFOAM postProcessing/spatial sampling output if count remains 0.

### 2026-10-15 — Desktop v1.8.6 Field transport looping and named camera controls

- Screenshot-driven UI defect: Field Ribbon visible playback used `fwTimePlay` rather than the independent `fvSchedulePlayback` 3D engine. `fwTimePlay` stopped at the last physical snapshot despite the 3D engine's existing wraparound. Repaired the Field-owned timer to loop on actual selected available timestamps, serially awaiting each verified frame and respecting pause/async cancellation and speed; changes to the Field time state never invent missing data.
- The Ribbon compact CSS compressed the entire Play label into a 28px grid column and hid seven direction names at laptop widths. Increased the one-row transport width and tested actual label visibility. Camera buttons now show semantic names and source-axis directions with selection feedback; context Camera menu exposes all seven on smaller viewports.
- Added `desktop/tests/field-loop-playback.test.cjs`, updated existing Ribbon/camera acceptance assertions and native Windows smoke; new lightweight CI runs tests on source changes, Windows release job gates the same playback regression. Candidate Desktop v1.8.6 aligns native/installer/frontend versions, root and Desktop README and changelog. Must pass real QuickCup, scientific cache and packed Portable/Setup before release. Historical 3,008-file cold/warm import performance remains unmeasured; no fabricated numerical claims.


### 2026-10-15 — Exact installed-UI narrow Ribbon release blocker and repair (v1.8.6)

- Actual Windows Portable smoke on 1024px (run #38813160913) blocked publication, reporting `noClippedPrimaryRow=false` and Ribbon scroll width 1350px for a 1024px viewport. This proved that making seven quick cameras permanently labeled in the primary row was insufficient despite passing the new Node unit suite and QuickCup scientific tests.
- Corrected the responsive ownership of seven full view controls: keep **fully readable** named direct shortcuts at larger laptop widths, but at <=1200px remove only their redundant main Ribbon quick group. The visible **Camera** contextual shelf retains a named seven-direction menu (from +X/−X/+Y/−Y/+Z/−Z and Isometric); full Play/Pause keeps its own 106px grid track without overflow. Do not fake UI success by relaxing the `noClippedPrimaryRow` assertion.
- Strengthened the exact packaged WebView2 smoke to open the real Camera list and assert all seven physically labeled direction buttons are visible, and strengthened the Ribbon regression to require this 1024px fallback. Re-run full Windows installed/portable and on-screen checks before public version promotion.


### 2026-10-15 — Long-label native smoke checks compact Camera fallback

- Exact Windows Setup/Portable run #38814314089 advanced past the original compact Ribbon `noClippedPrimaryRow` check but failed a *different* geometry assertion requiring the four direct camera shortcuts to be visible even at narrow widths (`directCameraViews=false`). This contradicted the new responsive ownership design, not any OpenFOAM data/camera calculation.
- Replaced that assertion with a physically useful two-mode acceptance: for wide views, require readable direct camera labels; for screens <=1200px, open the **actual Camera shelf** and require all seven labeled physical-axis direction buttons to be visible and accessible at usable widths, then restore the shelf's original state. Keep the no-overflow/uncut Play acceptance intact and repeat the full installed/Portable verification; no skipped tests or fabricated success.

### 2026-10-15 — Unified Data and Field v1.8.6 candidate

- Reconciled the already merged loaded-case Profiles/Time series comparison with looping Field playback and camera controls. Preserve the per-view Data case selector, Data Ribbon routing and both separate Windows regression gates on the exact source candidate. Original case filtering, real profile provenance and source data are unchanged.


### 2026-10-15 — FoamLENS Desktop v1.8.6 public release verified

- Merged integrated Data loaded-case comparison and Field continuous-loop playback / readable seven-view camera controls as `f2077e115dca1a41f494d664083838059fba3bbc` (PR #139), retaining the exact previous release v1.8.5 data and its scientific source values.
- Exact main publication workflow run #38824955976 completed successfully: real QuickCup/VTK, full Windows Setup/Portable build, installed visual smoke, loop/camera and loaded-case regressions. Publish job #116733259130 confirmed both public Setup and Portable assets and verified actual newly published file SHA-256 checksums.
- Release: https://github.com/michels-lab/FoamLens/releases/tag/v1.8.6 with `FoamLens-Setup-v1.8.6.exe` and `FoamLens-Portable-v1.8.6.exe`. Released case comparison lists all imported cases, hides redundant import until asked, and enables spatial-profile or time-series comparison **only** when two real suitable cases are available; imported 3D fields or solver logs alone do not imply existing spatial probe profiles.
- Owner's exact 3,008-file cold/warm import benchmark remains unresolved; screenshot showing `0 profiles` cannot be reinterpreted as measured profile data. No scientifically fabricated profiles, fields or speedups are advertised.


### 2026-10-17 — Live Data comparison selection after v1.8.6 shipped

- Verified public v1.8.6 Setup/Portable includes direct selection of **previously imported OpenFOAM cases** and moves redundant "Add files / Add folder" under the collapsed import action. Correctly distinguishes actual imported spatial-profile outputs from 3D fields, time series and 81+ solver logs; `0 profiles` in owner screenshot cannot be magically treated as actual profile measurement data.
- Additional observed UX defect: while a loaded-case multi-case comparison was already active, changing, selecting all or clearing case checkboxes refreshed the list only; plotted curves did not update until the user pressed Compare again.
- Fixed the actual Data checkbox/list handlers to update plotted Profiles/Time series, playback cache and selection-aware selectors immediately. Existing case data are reused, not reimported; indexed spatial-profile files are hydrated only when really needed. An epoch guard discards late redraws from previous checkboxes/comparison modes.
- New native-source JavaScript regression covers live chart updates, no data reload in time-series mode, lazy indexed-profile loading, out-of-order asynchronous completion, and live select-all/clear wiring. Fast and full Windows CI gates run this without removing earlier scientific checks. Public v1.8.6 unchanged until a separately verified new release.


### 2026-10-17 — Desktop v1.8.7 live loaded-case comparison release candidate

- Version aligned across .NET assembly, Inno Setup, native frontend fallback, root/desktop README and changelog with production Data case-selection fix and its green fast-source scientific regression. Preserve public v1.8.6 as last verified distribution until exact-head v1.8.7 Windows Setup/Portable, real QuickCup/VTK, native screenshots, and public SHA-256 checks all pass.
- Follow-up CI exposed a missing asynchronous case-selection race: selecting another case while a shared indexed-profile hydration was still underway could skip repainting the newest selection. Fixed by attaching the latest render epoch to in-flight hydration; the revised test mimics the actual shared pending promise and passes. No previously loaded scientific values are fabricated or changed.


### 2026-10-17 — FoamLENS Desktop v1.8.7 public release verified

- Merged the live comparison selection update to main as `07c81833ea8be9f8e62d59b1a7d9d293dc44e7aa`. The previously verified v1.8.6 contained imported-case checkboxes and collapsed redundant import actions; v1.8.7 additionally refreshes real Data/Profiles and Time series curves immediately when users check/uncheck, select all or clear cases in an active comparison.
- Exact main Windows release workflow [#39086770150](https://github.com/michels-lab/FoamLens/actions/runs/39086770150) succeeded: QuickCup/VTK, 3,008-series scientific regression, actual Windows Setup/Portable packages, installed UI and camera/loop controls. Publication step [#117556388296](https://github.com/michels-lab/FoamLens/actions/runs/39086770150) passed both `Publish verified GitHub Release` and `Verify actual newly published Windows Setup and Portable checksums`.
- Public v1.8.7: https://github.com/michels-lab/FoamLens/releases/tag/v1.8.7. Exact published assets: `FoamLens-Setup-v1.8.7.exe`, `FoamLens-Portable-v1.8.7.exe`, and their respective SHA-256 checksums. Not a draft or prerelease.
- Scientific boundary: the owner's screenshot showing 20 source time values but **0 spatial profiles** does not prove `postProcessing` spatial profile files exist. Multi-case Profiles activates only with at least two cases containing genuine sampled profiles; Time series comparison similarly requires real curves. No profiles or speedups are fabricated. Owner's 3,008-file cold/warm 2D benchmark (#117) remains open.


### 2026-10-18 — Retryable per-file OpenFOAM profiles in loaded-case comparisons

- Audit found that `hydrateLazyProfilesForContext` unconditionally removed an entire case's indexed spatial-profile bucket after batch parsing, even if `loadFiles` had rejected files or returned no valid measured profiles. This could make an already loaded case show missing curves, with no indexed file reference left to retry; an aggregate `failed` counter alone could not distinguish the surviving sources.
- Added opt-in `onFileResult(file,valid)` provenance in the existing loader: success requires at least one parsed source series, not merely absence of an exception. A lightweight finalizer removes only exact original successfully processed file objects; failures, empty outputs and newly reindexed replacements remain available for retries. Per-case `lazyProfileFileCount` reflects remaining work instead of fabricated completion.
- Partial status explicitly reports retriable pending files; scientific measured curves remain authoritative, no pseudo-curves or guessed input fields are introduced. Existing multi-case selection and physical-time alignment are retained.
- Added a production-helper regression for success/failure, empty files, stale in-flight file replacement, cross-case isolation, and second-attempt completion. Both the loaded-case fast CI and complete Windows release CI gate the test. No public version bump or release until packed Windows passes.

- Exposed **Retry pending profiles** in the active Profiles multi-case comparison. Enabled only when selected cases still have real indexed, unparsed files; waits for any in-flight load, retries the remaining source references, updates loaded plots, and never reimports successfully hydrated profiles. A source that still fails remains pending for another manual attempt.


### 2026-10-18 — Windows Desktop v1.8.8 candidate

- Prepared native .NET, Inno Setup, frontend Desktop fallback, root/Desktop READMEs and changelog with one consistent 1.8.8 identity; Web frontend remains v51. Candidate groups PR #142's retryable real OpenFOAM per-file import and direct selected-case retry UX.
- Full Windows QuickCup/VTK + Setup/Portable and asset integrity on exact PR head remain release gates. Publish only via the guarded `release:` merge commit to main after candidate approval; verify actual public assets by independent re-download and SHA-256. Never imply measured owner's machine import speedup from synthetic 3,008-series regression.


## 2026-10-20 — Orden permanente GRANADA GRANDE (gobernanza; no release)

- El propietario exige bloques **más grandes y ambiciosos**, con entregables relacionados y funcionamiento de extremo a extremo. Vigente el protocolo maestro en `michels-lab/Michel-Software-Standards/standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md` y la copia local `.michelslab/GRANADA.md`.
- Para el siguiente comando GRANADA: leer HEAD, issues, PR abiertos, claims y este log; escoger un paquete de **tres o más entregables sustanciales relacionados cuando haya alcance real**, incluyendo implementación, prueba del flujo principal, errores/reintentos y validación. Un solo P0 indivisible puede ser suficiente; no inventar trabajo artificial.
- Si cualquier parte está ocupada por otra rama, requiere equipo físico, una cuenta de proveedor, resultados científicos que solo existen en el portátil o autorización del propietario, **aparcar con evidencia y pasar a otra subparte independiente**. Conservar identidad visual, datos, credenciales y estándares de publicación.
- Registro obligatorio: A/B/C con estados separados, ruta/PR/sha, QA **ejecutado** (no simplemente escrito), bloqueos, recuperación, reentrada. Esta actualización de política **no significa ninguna funcionalidad del producto implementada, probada ni publicada**.
- Repositorio: `michels-lab/FoamLens`. En los siguientes bloques aplicar este alcance sin modificar los PR activos o trabajos no relacionados.

## 2026-10-21 — FoamLens Granada: cross-product source isolation + genuine G8 review

- **A / integrado en `main`:** PR [#211](https://github.com/michels-lab/FoamLens/pull/211) merged as `2237b5250b1c69dccd3172d72c7817f2f418893d`. Managed shared agent contract v2026-10-21.1 now forbids copying scientific app requirements into unrelated products; both managed instruction blocks were verified identical and product instructions stayed local. No cross-repository OpenFOAM application changes were made.
- **A / código y pruebas fusionados:** PR [#213](https://github.com/michels-lab/FoamLens/pull/213) merged as `ec9d98d3728b9320becafbd18f189a13e5b0b374`. Expanded actual tracked-source isolation scanner for extensionless quoted foreign app paths/templates, package namespaces and app identity keys; eight positive/negative regression cases added. Exact PR source SHA `7c1d61b5349b041e10f5c8095068191dad2f699e` had Ubuntu+Windows checks SUCCESS in [run 39670344559](https://github.com/michels-lab/FoamLens/actions/runs/39670344559). **Merged-main rerun must be checked separately**; never transfer old SHA evidence to newer commits.
- **B / exact CI acceptance evidence, not released:** source-isolated G8 Windows [run 39666219171](https://github.com/michels-lab/FoamLens/actions/runs/39666219171), test branch commit `8538c95d1d06cc947c7e536dfaed9283b6d0885d`, has four successful jobs, measured original QuickCup B13 source, Setup+Portable physical Windows execution, 36/36 screenshot slots and 598px chart span at 640x900 in both variants (`Granada-field-cad-observable-native-evidence`, artifact 12377892065). The prior failed 39666162518 is an older source revision, not the latest result.
- **C / visible defects remain open:** inspected actual PNGs. Time Series shows `Variable 1 = 0` / `0 vs Time` with 4 loaded curves (scientific source/label provenance unresolved), export buttons overlap the plot, Analysis uses only part of the chart pane, and Field compact requires horizontal camera toolbar scrolling while the model continues below the fold. Exact observations recorded in [PR #210](https://github.com/michels-lab/FoamLens/pull/210), [issue #146](https://github.com/michels-lab/FoamLens/issues/146) and [issue #176](https://github.com/michels-lab/FoamLens/issues/176); #149/#177 retain remaining Field/global UX acceptance. Images' pixel-width PASS is not a full UX or scientific acceptance claim.
- **Release status:** public v1.8.10 remains last verified; G8 source and 16-owner composites are test-only/unmerged and cannot be described as present in v1.8.10. No tag or stable release was created. Granada standing conditional release authority remains valid **only after all exact integrated final gates pass**; no release candidate.
- **Next entry:** check the merged `main` ownership-scanner regression result; continue T1 physical-data semantic variable discovery and G8 overlay/canvas/keyboard interactions **in their own existing source-owner PRs**, not by overwriting #205/#209. Review real installed Windows DPI 125–200% and official end-to-end final release gates when the final integrated tree exists.


## 2026-10-21 — Operación Granada G9: Time Series source identity and authentic Windows cross-module QA

- **A / fuente integrada en main:** [PR #216](https://github.com/michels-lab/FoamLens/pull/216) merged as `e889415f382371ab272b700c76b5c266a418ee49`; original `desktop/src/FoamLensDesktop/frontend/v14-dual-timeseries.js` now labels *unverified* numeric-only raw field values as `Column 0 (unidentified)` instead of inventing physical field names. No raw field canonical/value/unit or physical measurement is rewritten; explicit valid labels survive.
- **A / dos capacidades científicas reales:** expandable original-source evidence inspector displays imported source files, original postProcessing field tags, reported units/dimensions for the selected variables; deterministic unit, dimension and quantity disagreement warnings are scoped to actual selected case/probe, with separate notices for missing units, identifiers and missing source. DOM source text uses `textContent`, never trusted HTML; changing filters removes stale warnings.
- **B / pruebas ejecutadas al SHA correcto:** PR source head `24cc7e58a60d20cd79eb6936d3155d5da5255c34` passed dedicated Time Series catalog + dual axes + new 10-case provenance/DOM security regression suite in [run 39673087365](https://github.com/michels-lab/FoamLens/actions/runs/39673087365), plus cross-product boundary tests in [run 39673087217](https://github.com/michels-lab/FoamLens/actions/runs/39673087217), both Windows and Ubuntu. Merged source `e889415...` passed corresponding CI runs [39673223968](https://github.com/michels-lab/FoamLens/actions/runs/39673223968) and [39673223865](https://github.com/michels-lab/FoamLens/actions/runs/39673223865); full main native Windows build [39673223940](https://github.com/michels-lab/FoamLens/actions/runs/39673223940) must be checked separately for final verdict.
- **C / native G8 integration isolated:** new [PR #217](https://github.com/michels-lab/FoamLens/pull/217) stacked as test-only on original G8 #210 head `8538c95...`, preserves all original 16 science/CAD/Field/UX owner source pins, original B13 physical metal/mold cases, Setup+Portable, 36 genuine native screenshots and G8 test gates. It pins the exact merged T1 original source commit SHA and blob `d49c6c8479ca4e3f3f53e5ccc9ab9afe1150cf87`, reruns original Time Series + evidence tests and proves real Windows `AppBundle.zip` actually contains T1 before executing native tests. New G9 CI [run 39673826932](https://github.com/michels-lab/FoamLens/actions/runs/39673826932) was in progress at registration: no green, native screenshot, or release claim until exact finished result is verified.
- **Unresolved / reentry:** original field identity behind numeric `0` still cannot be inferred physically; investigate original input headers, #146. Native G8 UX #176/#177 and #149 requires actual visual evidence, physical DPI and unmerged source-owner integration; G9 is not a public merge to G8. Official v1.8.10 still latest verified stable, no tag/release, no RC. Next Granada: review exact G9 finished jobs and original Windows evidence, fix any failures in isolated G9 QA without touching owners; integrate only scientifically defensible source after full release gates.


### 2026-10-21 — Granada G9 continuation: complete Windows manifest repaired

- Full merged T1 Windows validation [run 39673223940](https://github.com/michels-lab/FoamLens/actions/runs/39673223940) **FAILED** at mandatory `desktop/tests/test-suite-manifest.test.cjs`: new `timeseries-provenance.test.cjs` was absent from the canonical release workflow. The original real QuickCup case job passed; the failure was **test suite registration**, not a demonstrated physical-science computation defect. A fast scientific test green did **not** authorize release.
- Fixed in [PR #218](https://github.com/michels-lab/FoamLens/pull/218), merged `acd0c57d95c232b380f2d9b4b26cbbd912a9ac35`: one additional original Windows release workflow command runs the T1 provenance regression exactly once. Verified the exact PR tree has **82** `desktop/tests/*.test.cjs` files and **82** test commands, zero missing/duplicates/unknown; original Windows PR build passed the actual `Test CI suite manifest` step and Ubuntu/Windows app-boundary checks. Full merged-main native validation [run 39675136159](https://github.com/michels-lab/FoamLens/actions/runs/39675136159) remained in progress at log entry; status must not be promoted to PASS without checking final verdict.
- Native G9 [PR #217](https://github.com/michels-lab/FoamLens/pull/217) exact SHA `96602bd904555a9ab038b5821017dc3dcbc648ae`: original source fixture, Ubuntu/Windows 16-owner science CI, source pin, T1 original 3-suite tests, AppBundle content assertion, compiled WebView2 native host and real B13 Field F1 metal/mold/XYZ smoke reported **success** in [run 39673826932](https://github.com/michels-lab/FoamLens/actions/runs/39673826932). The additional installed+portable G9 B13 36-screenshot step was still running, not reported as passed or released. All original owners and the G8 branch remain untouched; no RC/tag/distribution.

### 2026-10-21 — G9 native original B13 installed+portable verified; actual screenshots examined

- G9 test-only [PR #217](https://github.com/michels-lab/FoamLens/pull/217), exact SHA `96602bd904555a9ab038b5821017dc3dcbc648ae`: [CI run 39673826932](https://github.com/michels-lab/FoamLens/actions/runs/39673826932) **SUCCESS** including original QuickCup physical fixture with SHA, 16-owner original scientific/CAD suites on Windows and Ubuntu, pin and test merged T1 source, real Windows WinForms/WebView2/AppBundle launch, B13 Field B metal/mold/XYZ smoke, actually installed Setup and Portable both with original science source, 36 screenshot integrity and G8 plot-geometry gates.
- Downloaded source-bound Windows artifact `Granada-field-cad-observable-native-evidence` ID `12382515530`. Original `evidence/granada-g8-chart-footprint.json`: 640×900, **598 px plot span** in installed and Portable, 10/19 sample rows qualify, minimum 480px PASS. `evidence/granada-g5-review.json`: 36/36 original slots; user `human_approved=false`; `REQUIRES_HUMAN_REVIEW`. The authentic PNGs were inspected: numeric `0` now renders `Column 0 (unidentified)` in original selector and `Column 0 (unidentified) vs Time` plot title in **both** variants; the original data have not been modified or renamed physically.
- **Visible remaining UX:** floating Export Preview and Clear pinned points overlay the top right of physical Time Series chart; sidebar has its own scroll, evidence inspector expanded state not demonstrated within first compact 640×900 viewport, owner DPI 125–200% and visual acceptance still pending. Recorded in issues #146 and #176 and PR #217 comments; do not equate 598px PASS with design/physics acceptance.
- G9 validation is an **isolated test-only branch**, *not* publicly integrated compact G8 release. The main CI manifest fix PR #218 merged `acd0c57d95c232b380f2d9b4b26cbbd912a9ac35`; its full merged-main native CI status must be read separately before any release-readiness claim. Latest official release remains v1.8.10, no RC/beta or tag created.


## 2026-10-21 — FoamLens GRANADA G10 — original chart export controls outside plot, no CFD data mutation

- **A / source integrated:** original functional [PR #219](https://github.com/michels-lab/FoamLens/pull/219) merged `ab9faa151e8afa3b3379b4758d80aa7c12fd615e`; isolated `desktop/src/FoamLensDesktop/frontend/v29-granada-plot-toolbar.js` mounted through existing native `v*-*.js` packager. Exactly one original `#previewTools` node and its original `#previewBadge`, `#clearPins`, event handlers and keyboard focus relocate into an accessible independent row above `chartViewport` **only in G8 compact Data → Time Series**. Wide/other tabs restore exact original source owner; absent G8 source causes no app UI mutation. Scope avoids #205/#209/Field/CAD scientific owners, no fake plotted values, localStorage, permissions or export render edits.
- **B / executed regression:** 9 original source/DOM/negative/focus tests and 3 preexisting scientific Time Series suites passed in both Ubuntu and Windows at PR head `56a0789568197cdecdff80bd61838d2b4bbd8f8c`, [run 39679075292](https://github.com/michels-lab/FoamLens/actions/runs/39679075292); merged-main same suites PASS [39679163477](https://github.com/michels-lab/FoamLens/actions/runs/39679163477). Original separate source/app boundary tests PASS on merged-main [39679163491](https://github.com/michels-lab/FoamLens/actions/runs/39679163491). Original full Windows release CI [39679163481](https://github.com/michels-lab/FoamLens/actions/runs/39679163481) must be checked for exact verdict before reporting fully tested release.
- **C / native original-case recapture pending:** isolated stacked [PR #220](https://github.com/michels-lab/FoamLens/pull/220), branch `test/granada-g10-b13-no-canvas-overlays-20261021`, exact CI source head `03e60614323dc52ded29e070d6982ea5f85b1d5a`. Real QuickCup B13 measured metal/mold and 16-owner science Windows/Ubuntu work retained; original merged v29 source pinned by SHA `ab9faa...`, blob `7bc5a1288de579739fc0656d0c0599e6948a2052`, with real AppBundle content assertion and installed/portable 36 native screenshots. [CI 39679474490](https://github.com/michels-lab/FoamLens/actions/runs/39679474490) **in progress** as recorded: the native screenshot and QA verdict must be checked, not assumed. No installed owner 125–200% physical DPI review or original full multi-PR integration into public main is proven.
- **Release gate:** official FoamLens `v1.8.10` remains last verified published final stable. G8 compact PR #209 remains open and unmerged, so new G10 is inert in released product. This Granada retains permission to publish a **final stable only** after real release-source integration, full scientific QA, signing/update/digest and installed Windows acceptance. Never publish a Release Candidate/beta or leak the private B13 case data.
- **Reentry:** inspect exact completed G10 native CI and genuine installed+portable screenshots; verify the preview badge and pin button are visibly separate from the actual chart without loss of axes or plot area, inspect metadata and controls. Log actual screenshot findings in #176/#177 and G10 PR before source composite/release decision.


### 2026-10-21 — G10 actual installed+portable physical evidence completed; no canvas overlay

- **C → B / independent composite proved on actual Windows:** test-only [PR #220](https://github.com/michels-lab/FoamLens/pull/220), commit `03e60614323dc52ded29e070d6982ea5f85b1d5a`, [CI 39679474490](https://github.com/michels-lab/FoamLens/actions/runs/39679474490) **SUCCESS**. All original QuickCup B13 metal/mold input files revalidated by SHA, 16-owner scientific/Field/CAD regression on Windows and Ubuntu green, pinned merged G10/T1 source present in native AppBundle, compiled WinForms/WebView2, physical case B13 Field B smoke, real Windows Setup installed + Portable both PASS. No new public installer, RC, beta, tag or physical OpenFOAM data leak.
- Downloaded and inspected original GitHub artifact `Granada-field-cad-observable-native-evidence` ID **12384640611**. At actual 640×900 installed and portable G10 screenshot `visual/{installed,portable}/time-series-compact.png`, original `EXPORT PREVIEW · 1600×1000 · WHITE` and `Clear pinned points` controls are now in a **distinct dark toolbar above the actual white scientific plot**, no longer floating over the measured curve. Original B13 four curves, honest `Column 0 (unidentified)` and same Data selectors visible. The wide installed screenshot preserves the normal layout.
- Actual `granada-g8-chart-footprint.json`: 598px horizontal chart span in both native distributions, 12 of 19 qualifying sampled rows, min 480px, both **PASS**. `granada-g5-review.json`: **36/36** original installed+portable workspace screenshots, `human_approved=false`, status `REQUIRES_HUMAN_REVIEW`. `installed-portable-parity.json`: `BOTH_PHYSICAL_INSTALL_AND_PORTABLE_REAL_B13_PASS`, `release_candidate_created=false`, `published=false`. Source main full Windows QA [39679163481](https://github.com/michels-lab/FoamLens/actions/runs/39679163481) **SUCCESS** at G10 merge `ab9faa151e8afa3b3379b4758d80aa7c12fd615e`.
- **Residual visual issue (not claimed fixed):** white compact chart height at 640×900 is limited; it has horizontal and vertical scrollbars and the bottom X axis/full plot requires scrolling. The series list consumes a separate lower row. Complete vertical density, keyboard interactions, display scaling 125–200%, plot units/axis validity and owner aesthetics remain to be addressed in #176 and global #177; comments and source evidence recorded in these issues. G8 #209, G7 #205, G9/G10 original composite source still in separate branches; do NOT call complete visual integration or a public release. Latest release remains **v1.8.10**.
- **Next Granada:** tackle compact vertical plot usability without obscuring real time-series controls or overriding saved list preference, with authentic two-distribution screenshot QA. Integrate owner-source branches only when their exact source revisions, visual/physics and official final stable distribution gates pass; publish no Release Candidate.


## 2026-10-21 — FoamLens Granada G11: compact Time Series viewport-first + original list preference

- **A / source merged:** [PR #221](https://github.com/michels-lab/FoamLens/pull/221) merged as `1cd0bc1a7d14e16e85acf4ec5cf1e24e344790ea`, new isolated native `desktop/src/FoamLensDesktop/frontend/v30-granada-chart-focus.js` Git blob `882bc133738040e4cc8012c57706501a45828c1d`. It activates only with the original **unmerged** G8 compact Data→Time Series source and at narrow/short 720×920 CSS px: reclaim the lower original series-panel row temporarily to expand the same scientific chart, keep a reversible visible EN/ES **Show series / Focus chart** action and accessible original list. Never delete, archive or alter curves, series membership, imported OpenFOAM values, original G10 preview controls, field dimensions, original user-saved `seriesPanelHidden` preference or persist any mode setting. The real original Fit control remains independent, never clicked automatically; normal/wide/other workspaces untouched.
- **B / exact fast and isolation gates:** original source 11 source-level responsive/accessibility/negative tests, original G10 toolbar tests and existing T1 provenance/dual Time Series regression passed in **Windows+Ubuntu** [39684488101](https://github.com/michels-lab/FoamLens/actions/runs/39684488101); source-bound cross-product repository isolation similarly passed [39684488109](https://github.com/michels-lab/FoamLens/actions/runs/39684488109). Merged-main dedicated G11 tests [39684640763](https://github.com/michels-lab/FoamLens/actions/runs/39684640763) and source boundary [39684641060](https://github.com/michels-lab/FoamLens/actions/runs/39684641060) **SUCCESS**. Original full native Windows main build [39684641105](https://github.com/michels-lab/FoamLens/actions/runs/39684641105) was **in progress** at writing and must be checked independently.
- **C / staged authentic native validation:** stacked test-only [PR #222](https://github.com/michels-lab/FoamLens/pull/222), head `2a6b173fbdaa9b0a353c0bd7cce9e2aa20f46963` on exact G10 proven original B13 native composite, preserving pins of 16-owner Field/CAD scientific source, G7/G8, merged T1/G10. [Native CI 39684846418](https://github.com/michels-lab/FoamLens/actions/runs/39684846418) source fixture, SHA and original scientific Field/CAD Windows+Ubuntu phases were passing while original five B13 case files were being transferred; Windows Setup+Portable launch and actual real 640×900 G11 screenshots were NOT yet verified at time of this entry. Critical acceptance: compare G10 and G11 X-axis/full chart height, confirm all selector choices still accessible, and preserve ability to show source series instantly. **Do not infer visual acceptance from source-code tests.**
- **Release** remains public `v1.8.10`. Neither G8 original compact owner PR #209 nor original 16-owner composite is integrated in main, so G11 source alone is not a fully available public feature. No RC/beta/release or physical 125–200% OS DPI/user signoff claim; original source/physically measured B13 stays private.


### 2026-10-21 — G11 actual Windows screenshot discovered lost secondary selectors; source correction merged

- **B / actual original native G11:** [run 39684846418](https://github.com/michels-lab/FoamLens/actions/runs/39684846418) **SUCCESS**, test-only [PR #222](https://github.com/michels-lab/FoamLens/pull/222), exact `2a6b173fbdaa9b0a353c0bd7cce9e2aa20f46963`; 16-owner original Windows+Ubuntu science/CAD, original QuickCup B13 metal/mold SHA, WebView2 compiled host, physically real Setup installed + Portable, 36 source-bound screenshot slots. Downloaded original screenshot evidence artifact **12385692795**, inspected actual `granada-installed-portable/evidence/visual/{installed,portable}/time-series-compact.png`. G11 focus recovered the lower series-list area and greatly enlarged original chart; Preview toolbar remained outside plotted canvas, original 4 B13 curves and honest raw `Column 0 (unidentified)` present. **New actual visual defect**: G11 142px source selector container clipped `Variable 2` and `Cases` behind a separate inner scroll at 640×900, although main first row was visible. Original 100% zoom still hides bottom X-axis without scroll; original Fit available. Source CI green ≠ full UX acceptance.
- **A / corrective source merged:** [PR #223](https://github.com/michels-lab/FoamLens/pull/223) merged `dfe1735e3ec503728e3459a4a63fcaafe34e7445`, original G11 `v30-granada-chart-focus.js` blob `dcb6ca9514ab1672ceda7e2d784e91102a6c57d0`. Raise original four-filter control pane max-height from 142px to **225px** (original proven G8 limit); add a source regression requiring >=210px. Do not trade visible original variable/case source selectors for extra chart space, delete their values, change physical zoom or save a new series-list preference. Cross-platform dedicated G11 and app-boundary suites [39686361106](https://github.com/michels-lab/FoamLens/actions/runs/39686361106) / [39686361037](https://github.com/michels-lab/FoamLens/actions/runs/39686361037) PASS.
- **C / exact physical recheck pending:** stacked test-only [PR #224](https://github.com/michels-lab/FoamLens/pull/224) validates the corrected original G11 source in same G10/G9/G8/G7/B13 original 36-slot native Windows Setup+Portable host via [CI 39686562534](https://github.com/michels-lab/FoamLens/actions/runs/39686562534). At registration, original Ubuntu+Windows science owner jobs green, measured original B13 case preparation still in progress; **no claim about updated screenshot** until actual PNGs are downloaded and inspected. Same release blockers, v1.8.10 current public official, no RC/tag or physical DPI 125–200% signoff.


## 2026-10-22 — GRANADA G7/G8 merged original-source integration; Ctrl+K and final-stable proof

- **G11 B13 screenshot gate closed as engineering evidence, not owner aesthetics:** original corrected G11 native source [run 39686562534](https://github.com/michels-lab/FoamLens/actions/runs/39686562534), exact original test-only head \`ae65958be52c08883971024af9911844fd8d03e7\`, **SUCCESS** with source-bound five QuickCup B13 real metal+mold scientific cases, original 16-owner scientific CAD/Field two-OS jobs, original WebView2 Windows Setup + Portable, 36/36 all-surface capture slots. Evidence artifact **12386558994** was downloaded and both genuine installed/portable \`640×900\` Time Series PNGs inspected. Four original scientific selectors **Variable 1/Probe/Variable 2/Cases** are all immediately visible; original G10 \`Export Preview\` and \`Clear pinned points\` appear in a separate strip outside the chart; G11 \`Show series\`, original \`Fit\` remain accessible. **Still missing:** full X-axis at original 100% zoom without scrolling; Windows physical OS DPI 125–200%, keyboard/user aesthetic signoff, source-correctness certification. \`granada-g8-chart-footprint.json\`: 598px chart span, 16/19 qualifying rows for both variants, PASS. \`granada-g5-review.json\` **REQUIRES_HUMAN_REVIEW** with \`human_approved=false\`; \`installed-portable-parity.json\` records 16 original physically verified source-bound slots and 20 other tab slots captured but **not** independently visually certified.
- **G7 actual source integrated:** owner [PR #205](https://github.com/michels-lab/FoamLens/pull/205), exact source head \`fa864aac7c92b39dff6801e9ef1067008f6b986c\`, original dual-OS scientific Field/Analysis source regressions and real Windows native source tests PASS [39651753271](https://github.com/michels-lab/FoamLens/actions/runs/39651753271); source squash **\`1e62e3fe18bbbf4d928e4de2980b6de6a8466eee\`** merged into main. No source branches from other products touched.
- **Original G8 source integrated without audit conflict:** historical owner [PR #209](https://github.com/michels-lab/FoamLens/pull/209) was **dirty** due to constantly appended \`docs/GIT_AUDIT_LOG.md\`, not proof of source issue. Created clean [PR #225](https://github.com/michels-lab/FoamLens/pull/225) on current main with exact original v28 \`desktop/src/FoamLensDesktop/frontend/v28-granada-compact-timeseries.js\` Git blob \`6efaf4044ff2b4a9b24c96a1aaae295aeb1fb910\`, original G8 source test blob \`9a3d82b4d364d23ac23d4d953dfebbbfd0e5b4be\`, original G8 two-OS workflow blob \`b0f638995e20787c980486d33799be09d6685290\`, historical design docs exact blob \`c37e67dc49b80bd18ea1262d4c59fc8d9d0a894e\`. All read from owner exact head \`a2fa8ac52815949652c89f37b0f95d86d9b15719\`; no original source rewrites or canonical bitácora truncation. Added dedicated **G7+G8+G10+G11+T1** two-OS parity gate [run 39856410753](https://github.com/michels-lab/FoamLens/actions/runs/39856410753) **SUCCESS**, G8 owner source [39856410534](https://github.com/michels-lab/FoamLens/actions/runs/39856410534) **SUCCESS**, foreign-app boundaries [39856410677](https://github.com/michels-lab/FoamLens/actions/runs/39856410677) **SUCCESS**, original QuickCup scientific real-case job **SUCCESS** before merge. Clean #225 main squash **\`57dc02d34c3957de78a0d4b802f226c8519adc4c\`**; historical #209 closed as exact-source superseded with explanatory comment (not falsely marked merged). Original G7/G8/G10/G11 now coexist as source files in main; G8-dependent compact flow is finally source-enabled, **not yet a new stable release**.
- **New product capability also integrated:** original source-owning [PR #201](https://github.com/michels-lab/FoamLens/pull/201) non-destructive EN/ES \`Ctrl+K\` search limited to existing Ribbon navigations/handlers, no arbitrary file/simulation action, original source commit \`25f64e3340eceae4ae26bd5482e5d2ec1d4f5c49\`; prior original Windows/WebView2 + Ubuntu+Windows keyboard regression [39615995366](https://github.com/michels-lab/FoamLens/actions/runs/39615995366) **SUCCESS**. Existing Ribbon owner source remains intact.
- **Final-stable release proof integrated:** [PR #199](https://github.com/michels-lab/FoamLens/pull/199) merged into main as \`00f42b107136fc817b0df40262e5836091cdba48\`. Standalone read-only fail-closed proof engine: exact main commit, nine required original merged scientific owner PRs, version newer than published stable, real Windows Setup+Portable SHA256/source, B13 metal/mold A–D original cases, dedicated developer, 36 unique multi-DPI installed captures, updater, signing and public asset attestation. Original 2-OS negative tests & live intentionally BLOCKED report PASS [39612530225](https://github.com/michels-lab/FoamLens/actions/runs/39612530225). **As of this audit, all nine original required-release source PRs #162, #175, #179, #180, #181, #183, #184, #194, #195 are OPEN and not merged; no readiness override.**
- **Release/truthful main status:** last official stable GitHub release **v1.8.10** (2026-10-19); no RC, beta, tag, signing claim, release artifact, private B13 input leak or false display-DPI approval created by this Granada. New merged exact G8 source SHA \`57dc02d34c3957de78a0d4b802f226c8519adc4c\`; full native Windows main source build [39856923498](https://github.com/michels-lab/FoamLens/actions/runs/39856923498) and newly integrated source parity [39856923511](https://github.com/michels-lab/FoamLens/actions/runs/39856923511) were **in progress** when this log entry was authored; check exact final verdict before claiming merged-native PASS. Autonomous file-steward may append docs-only commits after source merge; preserve source-bearing SHA and verify source file blob, do not treat audit-only commits as independent software tested.
- **Next GRANADA:** inspect final combined-main Windows CI and original installed screenshots at 640/1140 and physical DPI 125–200%; resolve axis/zoom and non-hiding four source selectors; integrate remaining original Field/G0/G2–G6 scientific owners through conflict-safe source pinned QA; evaluate fail-closed release proof on real final release assets only. Keep #176/#177 and release blocked while original owner/provenance gates remain pending.


### 2026-10-22 — release-blocker owner #194 progressed without changing G0 source

- Independently integrated original audit schema / regression differentiation owner [PR #194](https://github.com/michels-lab/FoamLens/pull/194), source head \`e60225630dc95d8a277c9090e110fbc874e75dfd\`, as main squash **\`5fcb4f68766bb9839bbbfc9dcec99b116994366a\`**. Original G0-schema + visual UI audit regression suite had **SUCCESS** on Windows and Ubuntu at owner head; [original CI 396...](https://github.com/michels-lab/FoamLens/pull/194/checks) retains exact result links. This was 4 separate source/tool/docs files only; no original G0 Ribbon/Field/Time Series source changed and no auto release.
- The fail-closed stable proof tool originally requires nine PRs: #162, #175, #179, #180, #181, #183, #184, #194, #195. After #194, **eight original required release-bearing PRs remain unmerged:** #162, #175, #179, #180, #181, #183, #184, #195. Source/CI main integrations of G7/G8/G10/G11 and Ctrl+K are valuable but do not bypass the explicit other-owner gate. Original B13 Setup/Portable screenshot parity and physical 125–200% Windows DPI/owner-review remain additional blockers; no release candidate or stable release issued.
- Keep source-bearing G8 merge commit \`57dc02d34c3957de78a0d4b802f226c8519adc4c\` matched to G7–G11 dual-OS integrated CI [39856923511](https://github.com/michels-lab/FoamLens/actions/runs/39856923511) **SUCCESS** and repository separation [39856923594](https://github.com/michels-lab/FoamLens/actions/runs/39856923594) **SUCCESS**. Its full native Windows build [39856923498](https://github.com/michels-lab/FoamLens/actions/runs/39856923498) remained **in progress at this entry**. Do not conflate a docs-only audit commit with a separately tested built artifact.


## 2026-11-24 — Granada CAD 3B: métricas geométricas y Threshold
- PR #381: código `ecae9ac585e5cb9cdfbb74f1e3479807dbbb1998`, regresiones `badf1b47fda497ebaac42291461a10443164ea77`. Volumen/centroide poliédrico por triangulación orientada, magnitud vector área de cara, ángulo de no ortogonalidad en caras internas; celdas abiertas/orientación inconsistente rechazadas; IDs inválidos y cobertura explícitos. Umbral inclusivo, marcadores de IDs en proyección, export CSV/JSON con unidades y procedencia. No son métricas nativas checkMesh; aproximación por triangulación, sin certificación geométrica completa.
- V8 directo sobre el código original: sintaxis, cubo volumen/centroide/áreas, celda abierta, rango inclusivo y dos cubos con cara ortogonal PASS. CI/Windows y casos C3D04/C3D05 no verificados. No merge ni release CAD; registro maestro confirma v1.8.23 estable (audit run 45455714749), 8/15 hitos de aceptación (53%); no avance formal adicional por este cambio. Siguiente: Gmsh 4.1, CAD nativo STEP y ejecución OpenFOAM aislada.

## 2026-11-24 — Granada CAD 3C: Gmsh 4.1 y contacto HEX8
- PR #381: fuente `07f6823f528e83ae32a9c8cb1718db41099f590b`, regresiones `530963c6292a35e6b7a305800c290c2506479402`, selección visual `0f3654d43dbf905f0be26b632ce616761fda8964`. MSH 2.2 y 4.1 ASCII: bloques de entidad, etiquetas dispersas, grupos físicos múltiples, unidades explícitas, nodos paramétricos conservados, IDs originales; grupos ausentes no inferidos; mallas binarias/particionadas y tipos no soportados rechazados. Contacto QUAD4/HEX8 por nodos compartidos, magnitud de vector de área, cobertura sobre caras con área válida, normal según orden fuente, media de vértices (no centroide de área), CSV/JSON; filtros y marcadores de caras emparejadas/sin pareja/ambiguas/área inválida con proyección y selección por ID. Sin conversión, mallado nativo ni certificación de contacto térmico.
- 83 aserciones de la suite Mesh Studio ejecutadas directamente en V8 sobre fuente exacta, PASS; interfaz DOM no ejecutada, Windows/CI/casos originales pendientes. 8/15 (53%) formal sin cambio; v1.8.23 estable registrada. Siguiente: STEP/OCCT, WSL aislado y validación C3D04/C3D05. Referencia formato: https://gmsh.info/doc/texinfo/gmsh.html#MSH-file-format.

## 2026-11-24 — Granada CAD 3G: ejecución nativa cartesiana WSL
- PR #381: nuevo `NativeCartesianMesh.cs` (91ac7bf, e41eaa5), host Program.cs/runner (01c67d4, 0860d03, dadb274), UI e5055e7, pruebas dc1c8bb y workflow b45cd91. Selección explícita Foundation 13/14, detección del entorno, caso temporal nuevo, `blockMesh` y luego `checkMesh`, códigos de salida separados, logs acotados, ZIP de archivos polyMesh ASCII originales con zonas cuando existen, no solver ni escritura en caso fuente. Host reconstruye diccionario exclusivamente desde ejes/zonas/parches estructurados y limitados; no recibe diccionarios arbitrarios, paths ni scripts. Límite inicial 200000 celdas y 24 MiB de malla; límites de tiempo Linux y cancelación host, terminación Linux inmediata no verificada. STEP/IGES/BREP ya tiene puente FreeCAD/OpenCASCADE existente; no se duplicó ni se afirmó probado aquí.
- 116 aserciones directas V8 (33 diseñador, 83 Mesh Studio) PASS; sintaxis JS comprobada. Se añadió job de compilación .NET y self-test del host; aún no hay resultado exacto del job en esta sesión. No .NET/OpenFOAM/Windows/WSL local disponible, no se generó malla real ni se validó checkMesh. Pendientes: ejecución Foundation 13/14 real, UI/Windows, snappyHexMesh, splitMeshRegions, importación nativa Gmsh y C3D04/C3D05. 8/15 (53%) formal sin cambio, v1.8.23 estable registrada, no merge ni release nuevo.

## 2026-11-24 — Granada CAD 3G.2: Gmsh nativo y retorno a Mesh Studio
- PR #381: corregido bloqueo real de los 3 workflows del HEAD anterior (manifest exigía CAD tests una vez en build Windows, estaban ausentes; fix 0c36fd1). CAD fast anterior run 45490005691 SUCCESS, incluyó compilación .NET y self-test cartesiano; Windows run 45490005623 falló en manifest, no instalador. No extrapolar a nuevo HEAD.
- Motor `30f3d94`, host `75b4784`, retorno Mesh Studio `ac12574`, conversión UI `58eae8d` y `4c327ae`: conversión opcional `gmshToFoam` + `checkMesh` Foundation 13/14, normalización MSH 2.2/4.1 a MSH2.2 canónico en metros, alias y mapa de grupos físicos con IDs originales, un grupo por QUAD4/HEX8 (múltiples se siguen inspeccionando pero se rechazan al convertir), elementos de menor dimensión omitidos explícitamente. Host valida conectividad/IDs/formato y ejecuta en caso temporal. Límites provisionales 350000 HEX8, 32 MiB entrada y 48 MiB salida; C3D05 aún no probado. Export JSON/ZIP y logs; ninguna equivalencia de IDs Gmsh/OpenFOAM inferida. Fuente independiente Generated mesh reusa inspector nativo, preserva A/B y rechaza discrepancia de conteo/malla incompleta.
- 104 aserciones directas V8 suite Mesh Studio PASS (`bea254f`); self-test C# ampliado (`52b3901`) sin resultado exacto actual. CI/Windows, WSL y mallas originales pendientes. No merge/release CAD; 8/15 (53%) formal, v1.8.23 estable registrada. Próximos snappyHexMesh y splitMeshRegions, captura de sets y validación real.

## 2026-11-24 — Granada CAD 3G.3: separación de regiones y snappyHexMesh inicial
- Baseline anterior exacto 853e073: 13 workflows consultados SUCCESS, Windows build y QuickCup regression 45494954258 SUCCESS; publicación omitida (PR), no release. CAD fast 45494953846 SUCCESS. No extrapolar a nuevo HEAD.
- PR #381: `182e973` / `bfe4bbe` habilitan splitMeshRegions -cellZonesOnly en Foundation 13/14 desde planes cartesianos o Gmsh canónico, cobertura completa de 2–12 zonas explícitas, expected cell counts, checkMesh por región, ZIP separado y addressing cuando existe; 64 MiB de salida regional provisional. `dc3c558`: selección, inspección y comparación exacta de parches de regiones generadas sin sustituir A/B. No certifica CHT ni mapeos de campos. Referencia https://cpp.openfoam.org/v13/splitMeshRegions_8C_source.html.
- `960b5fc`, `894d944`, `250cd75`, `3be5003`, `e2e8c8e`, `45cead0`: snappyHexMesh inicial con fondo cartesiano sin zonas, superficie CAD visible seleccionada STL SI <=4 MiB, contorno estrictamente dentro del dominio, insidePoint explícito, refinamiento 0–4, tope solicitado <=350000 celdas (objetivo de refinamiento, no garantía de conteo), surfaceCheck previo, snap/castellated, checkMesh posterior, logs/ZIP con diccionario y STL exacto. Sin capas, múltiples superficies, región CHT o heurística interior, ni certificación de superficie por exit code. Referencia Foundation 13 https://github.com/OpenFOAM/OpenFOAM-13/blob/master/tutorials/incompressibleFluid/propeller/system/snappyHexMeshDict. No se toca MasterProject ni caso fuente.
- 152 aserciones JS directas V8 (41 diseñador y 111 Mesh Studio) PASS, sintaxis última UI verificada; regresiones 868888f/2e89985 y host self-test 772cda8. Compilación nueva y ejecución real WSL/13–14 pendientes, cancelación Linux inmediata no verificada; no merge ni release. 8/15 (53%) formal sin cambio, v1.8.23 estable. Próximo: ejecutar casos sintéticos reales, ampliar a múltiples superficies/capas/CHT y comprobar límites de transferencia de C3D05, sets de checkMesh y pipeline espacial.

## 2026-11-24 — Granada CAD 3G.4: defect sets, multiple CAD surfaces and real-engine matrix
- Exact previous HEAD d0a9775: 13 inspected PR workflows SUCCESS (Windows build 45496934758; CAD 45496934437). This is previous code only; no new release or actual CLI validation inferred.
- Native capture 4b08130, Mesh Studio 77b29fd: Foundation checkMesh -allTopology -allGeometry -writeSets -writeSurfaces, original ASCII faceSet/cellSet/pointSet captured when present, region-qualified IDs validated against snapshot, omitted/invalid sets warned, marker selection and ZIP per region. No defects inferred from missing sets. Source https://cpp.openfoam.org/v13/applications_2utilities_2mesh_2manipulation_2checkMesh_2checkMesh_8C_source.html.
- Multi-surface native 0155447, UI 774c630, harness ebe8750: optional selected CAD or all visible CAD parts, 1–8 distinct source surfaces total <=4 MiB, shared explicit min/max refinement and retained point, independent source STL and geometry aliases, per-surface precheck, snapshot/units provenance, no automatic CHT zoning, local refinement boxes or layers. This is a bounded first implementation, not actual acceptance.
- Real CLI CI matrix 96310d4 and fixture tools/cad_native_openfoam_smoke.cs f5286cc/d5ae730: ephemeral Ubuntu installs official Foundation packages 13/14, invokes same C# dictionary builders and production shell runner, validates synthetic Cartesian/Gmsh split cell counts, single/multi-surface snappy meshes, Mesh OK logs and evidence artifacts. Windows WSL transport remains separate. Official install reference https://openfoam.org/download/13-ubuntu/. No completed run for latest commit retrieved; actual CLI not executed locally (no installed OpenFOAM/.NET/Docker). 161 direct V8 assertions (44 designer, 117 Mesh Studio) PASS, a31a058/d1676c0. Latest C# compile/actual CLI/UI pending. 8/15 (53%) formal, stable v1.8.23, no merge/release. Next: read actual CI diagnostics and correct native options/quality, then layer/local refinement and spatial pipeline, real C3D04/C3D05. Original research cases untouched.

## 2026-11-24 — Granada CAD 3G.5: refinamiento local y capas por superficie
- PR #381: motor 6f8f5cf, UI b17f946, fuente CAD confirmada f3f209a, vista previa física 56217ff. Hasta 12 cajas XYZ en metros, level 1–4, Foundation `type box; mode inside; level N;`; overrides por ID de superficie min/max 0–4 y capas 0–8; no overrides = niveles globales y cero capas. Expansión relativa 1–2, espesor final relativo >0–0.9, mínimo positivo <= final. Revalidación de IDs, modelo, parte y unidad antes del Run; las cajas se proyectan solo si intersectan la capa cartesiana seleccionada (no son celdas generadas). No se infiere y+ ni cobertura de capas. Sintaxis Foundation 13 verificada contra https://cpp.openfoam.org/v13/layerParameters_8C_source.html y https://openfoam.org/release/13/.
- 58 aserciones directas del diseñador PASS (330bc7e/3027177), sintaxis última UI verificada; ampliado self-test C# 4084677, caso real avanzado e37089f. La matriz Foundation 13/14 anterior run 45499571113 seguía queued, sin resultado de compilación ni ejecución para los nuevos cambios; tampoco WSL Windows, C3D04/C3D05 o aceptación de capas. No release ni merge. v1.8.23 estable y 8/15 (53%) formal sin cambio. Próximo: resolver resultados reales y cierre de CAD; priorizar 3D/3E/3F/3H pipeline científico espacial, selecciones e integración. No cambios al caso fuente.

## 2026-11-24 — Granada 3E/3F/3H.1: spatial ROI and weighted integration
- Previous exact HEAD a49ff1e: Windows build 45500561104 SUCCESS, 12/13 inspected workflows success. CAD fast 45500561370 failed ONLY actual Foundation 13/14 jobs: official packages installed, process exit 127 `Requested Foundation OpenFOAM environment unavailable` before meshing. Host compile and JS jobs succeeded. Fix 68ac5fd sources official bashrc in zero-argument function (avoids passing runner case/version/utility as config), preserves setup diagnostics and requested version, no assumption root cause verified until rerun. No native CLI acceptance yet.
- PR #381: spatial core 5941203, UI c4cf9db, scope fingerprint e07c98a, scalar digest f5d2136. Native Mesh Studio selection by whole cell centroid, face triangulation centroid or point XYZ; box, finite cylinder, arbitrary signed slab, inclusive scalar threshold, chained AND stages, comments disable filters, reorder text rows. Scope native patch or matching face/cell/point set. Scalar id,value CSV associated manually by region/case/time/units and association; no row-index or cross-mesh interpolation. Volume/area-vector weighted integral, weighted mean, sample mean, extrema, signed intensive vs pre-integrated per-entity sum, count and measure coverage, missing threshold and invalid geometry counts; no physical point integral absent weights. Markers reuse Mesh Studio (sampled 3000). Export named selection CSV, pipeline JSON, integration JSON, SHA256 topology+scope fingerprint and raw scalar CSV fingerprint; restore only matching mesh source and scope, explicit field reload. No auto linkage to existing Field A-D or time series; not true geometry clip or VTK pipeline, no inferred physical certification. Limits 16 filters and bounded CSV.
- 148 direct V8 assertions Mesh Studio PASS, 3c1e5d5; latest JS syntax checked, CI and actual Windows interaction pending. No merge/release, 8/15 formal (53%), stable v1.8.23. Next generic XYZ input/face flux source associations, shared physical ROI with Field, temporal weighted integration, native engine retest. Original MasterProject untouched.

## 2026-11-24 — Granada 3D/3F/3H.2: XYZ tables, observed time integration and two-sided heat flux
- Prior exact HEAD 2a343f8: Windows build 45505293629 SUCCESS, 12/13 inspected workflows success; CAD fast 45505293680 failed in actual Foundation only, host and frontend jobs succeeded. OF13 passed Cartesian split and reached Gmsh region owner parsing (job 138838815879 line 104); OF14 progressed past environment setup but failed Cartesian runner exit 1 (138838815160). Fix 3172073/4c4c455 supports compact uniform labelList (N{label}) in host smoke and Mesh Studio, prints last 100 lines of each exact command log on native failure. OF14 cause not yet known; new actual CLI not verified.
- Spatial Data core 86bcde2, UI b53c80a, metric gates be048b3, chart 63e249e: numeric CSV id,x,y,z,value plus optional weight,time; explicit case/region/patch, association, scalar field and units, SI conversion m/mm/cm and area/volume, distinct IDs per observed time, missing values/weights retained, no invented topology or measure. Reuses box/cylinder/slab/threshold pipeline, point projection sampled 4000, ID inspection, per-time summary and gaps-aware plot. Trapezoidal integration only consecutive complete samples <= explicit gap, sample mean distinct from time-weighted mean, coverage and units. A/B face matching exact centroid SI and common time, explicit sign to outward, same field/unit/convention, measured area tolerance, duplicates/unmatched/missing excluded, paired power and residual + absolute local residual; no conformity or normal certification. Export CSV/JSON with source digest, stage counts, pairs. No Field A-D native linkage or direct automatic source field ingestion yet. 350000 rows / 2000 times per table; numeric canonical header only.
- 186 direct V8 Mesh Studio assertions PASS (58554ee); latest chart JS syntax checked, not browser or native UI runtime; no release/merge. 8/15 (53%) global formal unchanged, v1.8.23 stable. Next direct Field source integration, native validation and local real C3D04/C3D05 acceptance. Research cases untouched.

## 2026-11-24 — Granada 3D/3E/3F/3H.3: direct Field A–D source and bounded native history
- Prior exact HEAD e586704: CAD fast 45508122416, host/JS jobs SUCCESS, actual Foundation 14 job 138848517719 fails `Invalid option: -cellZonesOnly` (confirmed actual CLI); Foundation 13 job 138848518110 passes compact owner parsing and reaches Gmsh region quality gate `checkMesh.fl_3_101.log` without Mesh OK. Fix a921688 uses Foundation 14 `splitMeshRegions -cellZones all -noFields`, preserves 13 `-cellZonesOnly`; upstream exact source https://github.com/OpenFOAM/OpenFOAM-14/blob/master/applications/utilities/mesh/manipulation/splitMeshRegions/splitMeshRegions.C. Smoke ac31455 prints full failed quality report without weakening gate. Actual retest pending.
- Direct Field adapter 9d89de2, source loader 599fd32, shared panel 97ea086/4dd5358: use existing fwCurrent3DProfileField(A/B/C/D) and fvLoadFrameData on exact original observed time, original case/region/field/component/storage, dimension-derived unit, no interpolated display frames, explicit intensive/perEntity convention. Volume cells with triangulated positive volumes and centroid; point XYZ with no physical weights; surface internal or explicitly named patch, missing boundary values preserved; reconstructed only, no processor-local ID mapping. Independent data slots A/B, no changes to Field cameras/time/solver. Open same Spatial Data panel from Field profile workspace via dialog, no duplicate state. Original field reader association verified; computed geometry not native OpenFOAM V/Sf certification.
- 4e094ce/b538091 bounded history mode: selected observed range, evaluate shared filters per time, retain summaries only (not per-entity rows), immutable filter key, max 350000 eligible entities/frame and 2000 times, native loader cache unchanged; retained row mode max 350000 across all frames. Explicit cancellation stops committing further data; active IO may finish. Summary mode excludes face-pair matching and per-entity CSV, supports history and gap-aware time integration. No actual Field overlay highlight or automatic field/time updates; source read is explicit snapshot. 210 direct V8 assertions PASS, 41d95b8/4048168, last UI syntax checked; Windows actual modal/loaded source, large-case memory/performance and native CLI pending. No release or merge; v1.8.23 stable, 8/15 (53%) global formal unchanged. No research case writes. Next: verify exact native logs, actual C3D04/05 source/Windows UI, physical Field overlays and release gate.

## 2026-11-24 — Granada 3E/3H.4: source-bound Field overlays and real quality receipt
- Exact prior HEAD 35426c8: Windows build 45508874010 success, 13/14 inspected workflows success; CAD fast 45508873981 host and JS success. Actual OF13 138851101337 and OF14 138851101619 BOTH passed Cartesian generation/split and regional quality checks, then Gmsh split/count; both failed quality check for a synthetic one-cell region: zero determinant and `underdeterminedCells`, despite correct volumes and topology. OF14 `-cellZones all -noFields` verified by reaching Gmsh. No snappy runs reached. Fixture 265a010 replaces 1-cell/region with conformal 2x2x2 per region (8/8 cells and 4 shared quads), preserves Mesh OK and exact count gates; not a fix to research meshes, actual retest pending.
- Field ROI overlay c31d304, render hooks 31c9ba3/9b94399, clear guards f194720: pin native retained frame selection from Spatial Data, exact view, case object, mesh object, region, field, component, association, physical time and noninterpolated state. Projects actual selected centroid/point positions through each original A/B/C/D MVP; sampled up to 1500, x-ray SVG crosses, labels count/time, clips to camera frustum, hide on source/region/time/visibility mismatch; explicit clear. Independent view pins, no changes to camera/mesh/field/solver; not true clipping, no occlusion/depth or video export. Single-frame analysis no temporal gap input needed 4548d46. 227 direct V8 assertions Mesh Studio PASS 085a037, syntax checked. Windows GUI runtime still unverified.
- Native quality receipt 834b6ad and UI 328c21c: distinguish checkMesh exit from exact reported Mesh OK / failed checks / undetermined / command-failed / not-run; per-region quality status in ZIP metadata and UI, no certification. Full native C# retest pending. Stable v1.8.23, formal 8/15 (53%), no release or merge. Next actual Foundation rerun, snappy diagnostics, local real case and UI acceptance; preserve source cases.

## 2026-11-24 — Granada CAD closure: actual research dictionary and independent native scenarios
- PR #381 previous HEAD 2a3314f: latest 16 workflows (including Windows 45516314905 and CAD 45516314837) queued/pending when checked, no new completed results; prior real Cartesian 13/14 evidence retained, Gmsh replacement fixture unverified. 491bca6 makes Cartesian, Gmsh, snappy single, multi and advanced scenarios independently execute and aggregate evidence, fail if any gate fails. 8d2f304 derives quality from complete bounded logs (16 MiB) rather than preview, preserves failed-check precedence and rejects truncated positive evidence. Native compile/engine rerun pending.
- Direct read-only actual MasterProject C3D04 `system/blockMeshDict`, blob 219c8a5bb290e80b607d93bd1167095807df6ece, parsed by existing branch Mesh Studio core in V8: 280 vertices, 180 blocks, 144 arcs, 21312 planned cells, metal 8960 / mold 12352, 6 named patches, 93 cross-zone block faces, scale .001. Source dictionary compatibility verified; generated polyMesh/full CFD not validated. Original C14 A archive README confirms generated mesh and calculated volume times stay local. B source provenance 92200 + 178588 cells, 12636 contact faces per side, 1826 severe nonorth faces; no new B acceptance. Compact 200s campaign read-only planning context: 201 expected volume states, summary-only Field mode intended, not executed. No MasterProject changes.
- PR metadata consolidated with exact manual acceptance and release gates; 119 commits/15 changed files, no divergence from current base at checkpoint (8d2f304). No merge/release, latest CI queued, stable v1.8.23 and formal 8/15 (53%) unchanged. No extra features added while closing. Windows/local case runtime and real Gmsh/snappy acceptance remain blockers.

## 2026-11-24 — Granada closure: real Gmsh passed, isolate snappy quality defects
- Exact previous HEAD dff0a9c: 15/16 workflows SUCCESS, Windows 45516872538 SUCCESS, CAD 45516872572 host/JS SUCCESS. BOTH actual Foundation 13 (138878446531) and 14 (138878446114) PASS Cartesian and Gmsh scenarios (exact regional counts and Mesh OK); all three snappy variants executed generation and checkMesh but quality FAILED. OF13 single 1512 cells, 144 concave; multi 1273 cells, 132 concave; advanced 7079 cells, 585 concave + 24 lowWeightFaces. OF14 same failure categories. Native generation works; no solver-ready claim, no weakening or removal of strict positive gates.
- de6e989 / 5b97771: explicit snapEnabled default true, transitionLayers nCellsBetweenLevels 1–6 (default 2), disabling snap rejects layers, user-visible castellated-only diagnostic and failed-quality warning. Same original strict mesh-quality thresholds. 9f7b0d1 adds independent aligned level-0 castellated positive control (expected 448 external cells and Mesh OK) and level-1 castellated diagnostic (buffer 3, determinate quality and defect set if rejected); prior three snapped strict cases unchanged. Diagnostic stage not claimed as quality acceptance. 0c07d26 direct designer 67/67 assertions PASS, 8e5937b C# self-test added; native/Windows latest retest pending. Stable v1.8.23, global 8/15 (53%); no merge/release. Next verify actual positive control and isolate whether concavity arises during refinement or snapping; no MasterProject changes.

## Granada extensa 2026-12-08 — convergencia y exportación científica
- Inventario inicial: 18 issues (sin PR), 4 PR abiertos, 1 draft, ninguno apilado, estable pública v1.8.26 (da7141383a485910f64f52cfa3c610b2d35cf867). Claims activos del master: ninguno para FoamLens. #402 fusionado en main como 946f281008084c8744bfb783ca5b63b13af2cb07 tras verificar CI exacta (front 48166532982, TC 48166533061, Windows/QuickCup 48166533270) y delta main sin colisión. Cuatro paquetes: frente 3D/conectividad, llegada/residencia por celda y slab CSV, termopares/intervalos/métricas, importación UTF-8. Aceptación experimental física pendiente.
- #404 candidato 9e0846f3952d004a956813c9145003fcdae4a69c: exportación multipanel sin truncar selección, Auto hasta A–D/Delta/gráfica, diseños insuficientes rechazan, captura GPU exacta y restauración, escalas regionales/tiempo/ejes XYZ independientes, identidad de caso/región/asociación/frame previa a async, controles bloqueados durante exportación y errores de codificación/descargas parciales explícitos. 481 aserciones del suite ejecutadas con adaptador V8; no Node ni WebView2. Windows 48171115407 en cola al corte. Identidad de plot basada en metadata, no digest de valores.
- #400 Windows 48168070041 FAIL por ancla antigua de firma pmLoadRecord(record); reparación 3a41deffb00ef5cea667a786eeb9b613d7654c1e preserva todas las guardas, 138 aserciones de suites native/incremental mediante adaptador V8 PASS, nuevo Windows 48170963397 en cola al corte. No afirmar nuevo runtime aceptado.
- #403 exact fac4bccdd776e5dc1ae8d527511163aca32e3f0d Foundation 13/14 48168537696 PASS y Windows 48168537755 PASS; Granada global 48168537818 pendiente al corte. #386 sigue draft con fallo estricto snappy 48154544233; no retirar checks ni certificar malla. #252 mitigación técnica en releases anteriores verificada en comentarios originales (upgrade y rechazo de residuos, Windows hospedado), aceptación propietario pendiente.
- Formal 8/15 (53%) → 8/15 (53%); V2 N/D. 1 PR fusionado, 1 nuevo, 0 cierres sin fusión; 4 PR abiertos al corte, 18 issues, 1 draft. No release nueva ni aceptación del propietario; sin cambios en casos OpenFOAM, hardware, o MasterProject.

## Granada extensa 2026-12-08 — integración de Case Builder y recuperación conforme CAD
- Inicio: 18 issues sin PR, 4 PR abiertos, 1 draft, 0 apilados; release v1.8.26 exacto da7141383a485910f64f52cfa3c610b2d35cf867. Sin claims activos FoamLens en Main Repo. #403 exact fac4bccdd776e5dc1ae8d527511163aca32e3f0d: Foundation 13/14 48168537696, Windows 48168537755 y Granada global 48168537818 PASS, sin conflicto con main; integrado a1711c8ab9aec3593719c81e11ca024f82363599. Case Builder y logs A/B fuente integrados; CFD real no certificado.
- #386: logs reales 48154544233 Foundation 13/14 confirman concavidad local y determinante bajo de banda delgada, sin capa extruida en controles de capas. Implementación 1f6068c9867101f87dccef1e3df76e93d12fbef0: recuperar fondo conforme desde límites STL reales, proyección de niveles máximos y cajas, preservar planos originales y capas/snap, protección de separaciones de una celda, presupuesto y punto retenido, preview, export ZIP reproducible y aplicar explícitamente. 283 aserciones suite CAD + 28 del generador de fixtures vía V8 adapter PASS. Dos casos previstos por producción: 1728/1216 y 2744/2616 celdas fondo/retenidas; no medición nativa nueva. Originales strict snappy no modificados. Reconciliación 1c7f2b79f50ef229364c17fae8bf7e2cfc86720a con main #402/#403: 43→28 paths, 27 blobs únicos exactos y nota auditada; ambos padres intactos. Nuevo CI CAD 48173122641 pendiente. Issue #148 actualizado, abierto.
- #404 exact 9e0846f3952d004a956813c9145003fcdae4a69c: Windows/QuickCup/setup 48171130353 PASS; global 48171130217 pendiente. #400 exact 3a41deffb00ef5cea667a786eeb9b613d7654c1e: QuickCup y suites rápidas PASS, Windows 48170963397 en curso y global 48170963365 pendiente. No fusión antes de completar gates.
- Formal 8/15 (53%) → 8/15 (53%); V2 N/D. 1 PR fusionado, 0 nuevos PR, 0 cierres sin merge; 3 PR abiertos (1 draft), 18 issues. No nueva publicación, sin cambios a casos privados ni aceptación física inventada. Próximo corte: integrar #400/#404 si exact CI completo, aislar resultado de #386 y conservar evidencia negativa.

## Granada extensa 2026-12-08 — scientific integration and v1.8.27 protected release intent
- Main started d8644e581aaa003e93fd94ba9b12b8539e7f6a68. #404 exact 9e0846f3952d004a956813c9145003fcdae4a69c Windows/QuickCup 48171130353, global 48171130217, ownership 48171130371 PASS; disjoint, integrated f7c3949f5339b4f925bb55be6102ca7b751a0369. #400 exact 3a41deffb00ef5cea667a786eeb9b613d7654c1e all seven PR workflows PASS including Windows 48170963397, global 48170963365; disjoint, integrated ede28c13efb09c0bc3047cef05bea239b033e075. Steward-only paths advanced main to 01042ad7524f04baa5009bc021bf90f6b672e371.
- #405 exact fcc654b88b72f2067b341e1363d71d82d10667ab: selected Foundation environment preflight before staging, exact distribution routing, SHA-256 manifest and exported originals, strict terminal checkMesh receipt and LF shell normalization. 70 Cartesian + 300 Mesh Studio + 66 surfaceCheck UI assertions via V8 adapters PASS. Actual native CI pending; original strict CAD scenarios untouched. Same CAD work line; #386 draft. Both excluded from release.
- Version 1.8.27 coordinated csproj/assembly/file, Inno Setup, frontend fallback, READMEs and changelog. Protected publisher (no manual tag) verifies exact source, Windows Setup/Portable, QuickCup, G5 36-slot screenshot provenance, matching SHA-256 sidecars and published downloads; no publication claim before success. Existing verified v1.8.26. Owner physical/experimental acceptance remains pending independently.
- Before 18 issues / 3 PR (1 draft), after 18 issues / 2 PR (1 draft), 2 merged, 1 new scoped extraction. Formal 8/15 (53%)→8/15 (53%), V2 N/D. No private case mutation or relaxed thresholds.

## Granada extensa 2026-12-08 — balanced CAD recovery and baseline evidence
- #386 parent 1c7f2b79f50ef229364c17fae8bf7e2cfc86720a native run 48173122641: both Foundation 13/14 core, production single/multi recovery and original diagnostic controls pass; four strict original scenarios fail. New commit 11752747298c932ec30f19abb1790aba96317f1a on same draft: optional adjacent cell-size ratio 1.25–4, monotonic refinement preserving planes/target spacing/clearances, explicit convergence and budget, invalidation and before/after preview/export. Added two production-generated fixture plans (2197→1685 and 12696→5476 cells, predictions only). 319 CAD + 26 generator direct V8 adapter assertions pass. Native CI 48177087666 pending. Smoke runner exports status, exit, exact failure count, final cell count, measured metrics and bounded failure markers for every scenario; original strict gate unchanged, diagnostic PASS distinguished from Mesh OK. Main action gate foamlens-snappy-failed-check-detail implemented in candidate only, native validation pending.
- #405 fcc654b88b72f2067b341e1363d71d82d10667ab CAD native run 48175081260: host, CAD JS and both core jobs pass; strict snappy FAIL 13/14. Exact versioned main 8114f8786109e3954f64524fa180d993b908597d run 48175729576 repeats identical three failures, 144/132/585 concave cells on both versions; classified inherited baseline, not a demonstrated new WSL regression. No merge, no suppression. Other #405 CI still incomplete/cancelled.
- Protected v1.8.27 run 48175729561 pending; no public tag or release claim, verified stable v1.8.26. No release code altered. Main steward advanced documentation only to 0905112d8755fd163faf808a72cb73fffaa8a08f. #406 docs Sources archive appeared concurrently; left untouched. 18 issues, 2→3 PR (one unrelated concurrent docs), 1 draft, no new PR or merge by this operation. Claims checked, no active FoamLens claim observed; no coordinator lease acquired; exact expected-SHA writes used. Formal 8/15 (53%) unchanged; V2 N/D. No private case modification, scientific or owner acceptance claim. Central master sync to follow via current report CAS.

### Same Granada — final functional continuation and actual native results
- #386 exact 11752747298c932ec30f19abb1790aba96317f1a: native Foundation 13/14 jobs 147869886650/147869886624 in run 48177087666 each PASS production single (1216), multi (2616), offset (1685), balanced (5476). Balanced actual maxAspectRatio 1.47368421053, maxNonOrthogonality 0, minDeterminant 1, concaveCells 0, failedChecks 0. Structured summary reports four original strict failures with actual counts 144/132/489 concave, 96 underdetermined cells at determinant 0, exit 0 but check failure. Strict gates remain FAIL; no general CAD/layer/solver certification. Action-gate diagnostic detail proved in candidate, not merged.
- #407 exact c1d5d415e5d62aa30e4488a1bdb39862d5531411 independent export package: opt-in HD Photo/multipanel/separate PNG ZIP with capture-time source metadata and exact SHA-256 sidecar, original PNG default, shared bounded ZIP, absolute-path/path-like-ID omission, malformed PNG/size/digest rejection. 481 original and 39 new V8 assertions PASS (fixture SHA from independent actual 79-byte PNG hash, adapter not real Node/WebCrypto). Native Windows 48178570072 and global 48178570180 queued. Not included in current publisher. No private numerical arrays or uploads.
- #405 exact fcc654b: Windows/QuickCup 48175081202 and global 48175081227 PASS; CAD baseline FAIL retained; G25 48175081335 cancelled. No merge. Protected v1.8.27 48175729561 queued, last verified stable v1.8.26. 18 issues; 2→4 PR (1 concurrent docs #406, 1 new independent #407), 1 draft. No merge this campaign. 865 total direct adapter assertions, four new native fixture passes across two versions, structured diagnostics proved. 8/15 (53%)→8/15 (53%). No solver run on private cases. Master initial sync 6fff5c0ecbf90d8793ae949c2e5a75baea728671 succeeded; final sync required. No coordinator claim acquired; checked live claims and disjoint paths; exact expected-SHA writes. Main source unchanged beyond versioned publisher and docs/steward.

## Granada extensa 2026-12-08 — stable v1.8.27, exact cuboid material regions and rank-aware case health
- Initial main 8d050c840ff865809b1ee98d168aa8c2629aae83, 18 issues / 4 PR (1 draft), no active FoamLens claim observed. Official v1.8.27 publisher 48175729561 SUCCESS (QuickCup, Windows installed/Portable, G5 exact evidence and publish job 147882475269). Public stable non-draft/non-prerelease tag points exactly to 8114f8786109e3954f64524fa180d993b908597d. Four official assets, Setup 69063410 bytes SHA-256 140591c789bd8230f42fe773e4b49f46c9627e7fce06d1932594b73457a9bf2e; Portable 74625808 bytes SHA-256 ce79d427bc6cc33118fb7dafec82998268ed47c15b535b4f0ff5a83adde07e5a. Actual public downloads verified by publisher. Separate independent audit 48180865750 queued. Unsigned (SmartScreen possible), no Store/Developer/owner certification. #400/#402/#403/#404 included; subsequent candidates excluded.
- #406 exact Sources v2.0 archive: all 8 local original SHA-256 and git blob IDs matched manifest and remote tree; both exact-head workflows 48176843988/48176843990 PASS, disjoint. Merged 91fa37757b6cef6065b935a7a3f4ff0dab109d37, docs only. #407 exact c1d5d415e5d62aa30e4488a1bdb39862d5531411 4/4 workflows PASS including actual Node PNG SHA-256/ZIP regression, native Windows/QuickCup 48178570072 and global 48178570180. Disjoint, merged 144ea77858908977a4aee4222f3ec18e42da3668. Not included in current public version.
- #386 exact 52d798d694ee353b93fc26e6d3bad69c9b20256b: new restricted exact cuboid material region workflow checks 12 outward corner triangles, six faces and shared diagonals, no overlaps/touch, unique explicit region names, finite geometry, preserved planes/target spacing, optional adjacent ratio, positive background partition, analytic volumes/areas, preview, ZIP with source STL, explicit apply to native blockMesh/split (no automatic run). 354 CAD + 92 fixture direct adapter assertions PASS; expected single 448+64 and multi 1184+8+8 cells. Native Foundation 13/14 core gates check actual region cell counts, native summed volumes and both interface patch counts; pending at 48180111015. Original strict snappy gates untouched. #405 still red inherited baseline, no merge.
- #408 independent 87c777d8e14900daacf52dde70fd47fb15caddf4: reproduced old false completed after startup, rank-prefixed unknown fatal, and RangeError on 250001 original array observations. Existing Case Health now segments restarts, only unprefixed/rank-0 time/End authoritative, all-rank fatal retained, endTime contextual mismatch, structured receipts, one-pass finite typed/normal series reductions, negative Courant/residual rejected, missing BC/regions not green. 173 original+new direct assertions PASS, Node/Windows/postrun gates pending 48180934095/48180934186/48180934070. No data mutation or CFD run.
- 18 issues, 4→3 PR (1 draft), two merged, one new independent #408, 619 direct V8 assertions in this campaign. Main at c15c36080c987039f653209124a1c6110b1f86a0 before this documentation checkpoint; steward-only changes retained. Formal 8/15 (53%)→8/15 (53%), V2 N/D. No active claim observed; no coordinator lease acquired; expected-SHA writes and path overlap checks used. Owner physical, real B14/C14 and experimental acceptance remain pending. Master final report sync to follow.

## GRANADA — 2026-12-09 — WSL staging integrity and native QA convergence

8/15 unchanged (53% rounded; 53.3% exact; V2 N/D). #405 commits 070e451 and 7a0a565: selected WSL exact input set and SHA-256 before native operation, nonce-bound host receipt and rehash after operation, reject unsafe paths/links/duplicates, probe required tools; independent frontend STL/MSH/dictionary/control/region-input digest and manifest coverage, reject unverified receipts and suppress late success after cancellation (also during frontend hashing). Packaged native helper entries remain host-attested. Exact Bash verifier 14 real local scenarios PASS; 26 direct V8 assertions with injected mock digest PASS, syntax PASS; Node CI uses real WebCrypto, C# and actual WSL/native gates pending. #405 exact 3/13 PR workflows PASS, 1 cancelled, 9 queued at snapshot. #425 exact 18/19 PR workflows PASS, CAD failed; Windows PR 48311990904 and push 48311982473 SUCCESS; job 148333610166 actual portable-to-installed metadata recovery after profile removal and checksum corruption PASS. #417 exact 11/13 PR workflows PASS, CAD failed, G25 cancelled; rerun only cancelled job 148330618517 requested successfully; Windows PR 48311280626 and push 48311265285 SUCCESS; job 148330298710 native portable and installed smoke PASS, decoded 4K/8K/custom PNG evidence and physical-video regression PASS. #386 remains draft unchanged: strict Foundation 13/14 original failures remain; no mesh thresholds relaxed, no arbitrary reruns of failed CAD strategy, no claim native mesh quality fixed. Four existing PRs (one draft), no new PR, no merge, no release; stable v1.8.27, Store paused, no original data or separate agents. Local git DNS unavailable; no local .NET/OpenFOAM, connector and remote CI used. Reserved exclusive master claim via CAS a2bf709; release and structured handoff at master sync.

**Next:** Check exact #405 real Node/.NET, Foundation 13/14 and Windows installer gates; resolve strict native snappy quality in #386/#405 with reconciliation of shared files, no weakened gates. Check #417 G25 retry. Owner physical B14/C14, DPI, original data and final acceptance pending; no merge/release with red or incomplete gates.

**Evidence:** [070e451e498b3a5d976a11bc8ba21898a03a1815](https://github.com/michels-lab/FoamLens/commit/070e451e498b3a5d976a11bc8ba21898a03a1815) · [7a0a5655400e4ea7f44a59daf34278460d70c603](https://github.com/michels-lab/FoamLens/commit/7a0a5655400e4ea7f44a59daf34278460d70c603) · [405](https://github.com/michels-lab/FoamLens/pull/405) · [48315146238](https://github.com/michels-lab/FoamLens/actions/runs/48315146238) · [48315146198](https://github.com/michels-lab/FoamLens/actions/runs/48315146198) · [48315146315](https://github.com/michels-lab/FoamLens/actions/runs/48315146315) · [48315146129](https://github.com/michels-lab/FoamLens/actions/runs/48315146129) · [48315146180](https://github.com/michels-lab/FoamLens/actions/runs/48315146180) · [48311990904](https://github.com/michels-lab/FoamLens/actions/runs/48311990904) · [48311982473](https://github.com/michels-lab/FoamLens/actions/runs/48311982473) · [48311990877](https://github.com/michels-lab/FoamLens/actions/runs/48311990877) · [48311280626](https://github.com/michels-lab/FoamLens/actions/runs/48311280626) · [48311265285](https://github.com/michels-lab/FoamLens/actions/runs/48311265285) · [48311280608](https://github.com/michels-lab/FoamLens/actions/runs/48311280608) · [48311280845](https://github.com/michels-lab/FoamLens/actions/runs/48311280845) · [148333610166](https://github.com/michels-lab/FoamLens/actions/runs/48311990904/job/148333610166) · [148330298710](https://github.com/michels-lab/FoamLens/actions/runs/48311280626/job/148330298710)

## GRANADA — 2026-12-09 — Native snappy stage isolation and same-input recovery

8/15 unchanged (53% rounded, 53.3% exact; V2 N/D). Existing #386 advanced by 11 commits since 06472ec, 9 changed code/test/CI files; no new PR. Functional: selectable native stage prefixes with identical dictionary controls except snap/addLayers, explicit stage receipts/A-B comparisons; exact native defect sets joined to cellLevel and owner/neighbour with level/transition distribution and exports; native Foundation cellDeterminant and internal/coupled support-face metrics mapped by exact cell IDs, zero retained; explicit refinement-only retained-point plane avoidance (same original coordinates and planes; advanced plan 17576 blocked -> 19683 planned eligible within 20000, not final mesh count). Native Foundation 13/14 at 235adee: all original blockMesh backgrounds passed, castellated prefix defects 216/132/708, all at level transitions; final original strict snappy 144/132/489 concave, all at transition, advanced snapped prefix 489; conformal bands 96 underdetermined cells, min determinant zero, no transitions, background min determinant 0.702331961591. At f35049a, actual native determinant CSV matched checkMesh IDs/minima in 8 scenarios on each version; all 96 defective cells have 4 internal/coupled faces (count alone does not prove rank); Foundation implementation uses internal/coupled face area tensor. At 790cd3a native actual same-source conformal recovery simple 1216 and multi 2616 cells passed strict Mesh OK (zero concave), exact original STL bytes, retained point, budgets, requested snap, quality controls, analytic retained volumes 0.875/0.96875 m3 and CAD areas 1.5 / 0.375+0.375 m2; Foundation 13/14 minimum determinant ~0.75737/0.66610. Advanced same-source recovery passed strict checkMesh and analytic geometry checks but failed actual retained-layer gate; not a successful full recovery. Final 2319fa4 adds separate angle=100 experiment with exact same recovered background/STL and all other controls; preserves original 60-degree scenario; measured evidence retained even on zero extrusion. No result yet for angle alternative at checkpoint. Exact full CAD/Mesh Studio test files 431+359=790 V8-adapter assertions PASS at ff7e88c (same frontend/tests at final); actual cad-surface job 148378968411 PASS; fixture generator at final 46 adapter assertions PASS. Earlier test fixture had empty cell face arrays and source-token order mismatch, fixed without weakening production guards; first same-source nonadvanced layer defaults .25 vs .3 mismatched, corrected and actual rerun PASS. Final exact candidate PR workflow snapshot {"queued":8,"success":2,"in_progress":2}, CAD [[48325914867,"push","queued",null]], Windows [[48325927679,"pull_request","in_progress",null]]. #425 18/19 PR pass with Windows pass; #417 12/13 pass incl. reactivated security; #405 11/13 prior, Windows and core Foundation both pass, strict CAD remains red; security rerun accepted for Ubuntu, Ubuntu success, Windows cancelled and host skipped. Four PRs remain (one draft, zero stacked), 19 issues; zero merges/releases, no original owner data modified, no independent agent invoked; no audit BITACORA_CLAUDE_ES requested (owner cancelled). Local checkout unavailable previously; connector writes, V8 adapters, actual GitHub CI only. Strict tests not weakened, no solver-ready claim. Owner physical acceptance/real cases/signing gates remain pending. Stable v1.8.27 unchanged.

**Next:** Finish exact #386 2319fa4 actual Foundation 13/14 same-input and 100-degree angle experiment; preserve original strict gates and distinguish positive layer evidence from full coverage. Verify Windows exact candidate; complete #405 cancelled security jobs without conflicting reruns; reconcile #386/#405 shared files only with exact QA. Confirm original strict snappy failures and resolve general meshing strategy; owner physical B14/C14, DPI and final acceptance pending. No release with red or incomplete gates.

**Evidence:** [c00c5248072754eaed1803a5d78c5c02ccf8b0b8](https://github.com/michels-lab/FoamLens/commit/c00c5248072754eaed1803a5d78c5c02ccf8b0b8) · [ab198e6162b90b3c8e7b23bf3060b025d3e32c42](https://github.com/michels-lab/FoamLens/commit/ab198e6162b90b3c8e7b23bf3060b025d3e32c42) · [6fbb234c7f51dd92d796c523074a3f1ce8f18fa3](https://github.com/michels-lab/FoamLens/commit/6fbb234c7f51dd92d796c523074a3f1ce8f18fa3) · [dbb6844e967aa9eb7e7ada314a8e3d6210c6ceba](https://github.com/michels-lab/FoamLens/commit/dbb6844e967aa9eb7e7ada314a8e3d6210c6ceba) · [235adeee859b3c7d30e0009de10e6aee9574fbe3](https://github.com/michels-lab/FoamLens/commit/235adeee859b3c7d30e0009de10e6aee9574fbe3) · [f35049aab1e6489aea3b3734dba17e449b9faa63](https://github.com/michels-lab/FoamLens/commit/f35049aab1e6489aea3b3734dba17e449b9faa63) · [46a53f5c3707a455dd835d22e83a7fcb20c2c3a5](https://github.com/michels-lab/FoamLens/commit/46a53f5c3707a455dd835d22e83a7fcb20c2c3a5) · [ad983a124e05004264a231f37bdea90c751a0815](https://github.com/michels-lab/FoamLens/commit/ad983a124e05004264a231f37bdea90c751a0815) · [790cd3aa226a2d64a33e558824b5fa62d6eac422](https://github.com/michels-lab/FoamLens/commit/790cd3aa226a2d64a33e558824b5fa62d6eac422) · [ff7e88c0722b17f03b775c6edde00acfc605cbc0](https://github.com/michels-lab/FoamLens/commit/ff7e88c0722b17f03b775c6edde00acfc605cbc0) · [2319fa487316684beaa129289a4e61ff802760c4](https://github.com/michels-lab/FoamLens/commit/2319fa487316684beaa129289a4e61ff802760c4) · [386](https://github.com/michels-lab/FoamLens/pull/386) · [148367074074](https://github.com/michels-lab/FoamLens/actions/runs/48322087260/job/148367074074) · [148367074549](https://github.com/michels-lab/FoamLens/actions/runs/48322087260/job/148367074549) · [148373564140](https://github.com/michels-lab/FoamLens/actions/runs/48323890435/job/148373564140) · [148373564425](https://github.com/michels-lab/FoamLens/actions/runs/48323890435/job/148373564425) · [148377594897](https://github.com/michels-lab/FoamLens/actions/runs/48325010138/job/148377594897) · [148377595085](https://github.com/michels-lab/FoamLens/actions/runs/48325010138/job/148377595085) · [148378968411](https://github.com/michels-lab/FoamLens/actions/runs/48325394851/job/148378968411) · [48311280608](https://github.com/michels-lab/FoamLens/actions/runs/48311280608) · [48315146238](https://github.com/michels-lab/FoamLens/actions/runs/48315146238) · [48315146198](https://github.com/michels-lab/FoamLens/actions/runs/48315146198) · [48315146263](https://github.com/michels-lab/FoamLens/actions/runs/48315146263) · [48325914867](https://github.com/michels-lab/FoamLens/actions/runs/48325914867) · [48325927679](https://github.com/michels-lab/FoamLens/actions/runs/48325927679)
## 2026-12-18 — PR #490 exact-head AVI verification and checkMesh guard

- Exact PR HEAD is `7e2afdf3c0e5b8412bbe9ec02989e67ff4d183ee`, open and mergeable. The live video workflow [50258428693](https://github.com/michels-lab/FoamLens/actions/runs/50258428693) passed Windows and Ubuntu. Local exact-source AVI tests passed 35/36; `ffprobe` was unavailable on this runner, so its independent decode case was skipped and remains covered by the Windows/Ubuntu workflow.
- The exact AVI suite found no new codec, cancellation, provenance or save-regression defect. The additional exact-head check found and removed an unintended `minFaceWeight` threshold drift from `0.02` to `0.05` in `NativeCartesianMesh.cs`; this is not an intentional CFD/checkMesh change. A negative source guard in `tools/cad_conformal_request.test.cjs` now rejects that drift.
- Foundation 13/14 snappy checks for this exact HEAD are `success` in the [CAD workflow 50258413182](https://github.com/michels-lab/FoamLens/actions/runs/50258413182) and [50258423765](https://github.com/michels-lab/FoamLens/actions/runs/50258423765); they are separate from #386 history and do not modify scientific results or thresholds. No merge or release was performed.


### 2026-12-29 — Granada fixed-clock background video (v1.8.40 internal)

- Owner C14-3DA export: 201 requested at 30 fps = 6.70 s; supplied MP4 202 packets, 148.7003 s, max PTS gap 18.0518 s. Private video not committed. Real cause: MediaRecorder wall time plus Field requestAnimationFrame wait. Earlier gate accepted extra MP4 samples and lacked a duration check.
- Replace runtime recorder with offline WebCodecs timestamped samples; exact MP4/WebM mux, source JPEG/AVI fallback, preserve annotations and save receipts. Fixed viewport projection dimensions; explicit render size; no foreground paint wait for scientific loads. Native smoke now minimizes the actual WinForms window during export.
- Local Node regression 84/84, including independent FFmpeg/ffprobe decode/frame hashes for 201 synthetic AVC/VP8 samples and PNG/figure/UX checks. Actual installed Windows and full protected CI remain pending. No physical review precondition. Stable v1.8.39: 51709838019 and 51709837962 successful.
- Global route 8/15 = 53% unchanged. Existing CAD drafts #386/#496 preserved; no CFD source data changed. Two open PRs before this operation, 18 real issues. Internal workspace changes still source-guarded; no claim that user can freely change sources while exporting.


#### PR #498 follow-through
- First hosted Field physical-scale run 52471108469 failed only on removed real-time recorder test anchors; ported those legacy tests to the actual fixed clock, exact MP4 count (reject both missing and extra samples), header/decoder, cleanup and cancellation without removing source geometry assertions. Full Field suite now locally PASS.
- Added global background job with progress, cancel, reopen and dismiss. Field source controls are inert while hidden; ordinary navigation is allowed, source drift fails closed. Native test exercises actual AVI export while in Data workspace as well as the actual WinForms minimize handshake. 87/87 local cases/suites, including independent real ffprobe/ffmpeg. Pending exact hosted rerun, no release yet.

#### CLAUDE-2026-12-29 — PR #498 recovery harness (test only)
- Observed on `95549bc`: `node desktop/tests/workspace-recovery.test.cjs` fails with `ReferenceError: vaHideVideoDialog is not defined`. Cause: the harness evaluates `vaInstallUi` without the new background-job functions and its fake `body.appendChild` accepts only the `DIALOG`, not the new `fvVideoJob` aside. The earlier local 87/87 line above did not reproduce for this file.
- Change: inject stubs for the four job functions and register the aside ids. No product code changed.
- Local Linux, Node 22: 110/111 `desktop/tests/*.test.cjs` pass; `openfoam-integration.test.cjs` needs a case-folder argument and was not run. Hosted CI, Windows and OpenFOAM not verified. Master task claims not readable from this session. No version bump or release.

#### CLAUDE-2026-12-29 — PR #498 native video smoke bridge (--smoke-test only)
- Observed on `95549bc` and `5b6b8c9`: Windows WebView2 smoke fails with `ReferenceError: vaOfflineEncoderAvailable is not defined`. Likely cause: the smoke script calls frontend IIFE-private functions; the smoke bridge only exposed the AVI finalizer.
- Change: expose the four fixed-clock encoder functions inside the existing `if (_smokeTest)` bridge and read them in the smoke script. Regular sessions unchanged.
- Not verified locally on Windows; hosted rerun is the gate. Note: this smoke still accepts AVI fallback after an offline encoder error, so check the reported mode.

#### CLAUDE-2026-12-29 — PR #498 expose native video smoke mode in CI
- The smoke passed on `f7928bb` but also passes through AVI fallback. The Windows job now prints the app's `video runtime smoke passed` line. No change to app or pass criteria.

#### CLAUDE-2026-12-29 — PR #498 native background-job smoke navigation
- `build` on `f7928bb` / `eb3b9da` failed with `ReferenceError: setAppMode is not defined`: the new smoke steps called an IIFE-private function.
- Change (smoke script only): click the Ribbon Data / Field tabs, as other smoke steps already do. Hosted rerun is the gate.

#### CLAUDE-2026-12-29 — PR #498 native smoke keeps View 2 across the background step
- `build` on `3ac8d09`: video steps pass; View 2 assertions then fail with `view2Enabled:false`. Cause (from source): the smoke enables View 2 with untrusted events, so `fwEnter` drops it after the Data -> Field round trip. Trusted user clicks keep it.
- Change (smoke script only): call `FoamLensFieldWorkspace.requestCompare()` before leaving Field. Hosted rerun is the gate.
