# FoamLens

**FoamLens Desktop v1.8.40** for Windows · [estable publicada](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.40) · [fuente exacta](https://github.com/michels-lab/FoamLens/commit/07c766a0e2fe20fdad724d2a92687c66fdddc08b) · [Windows Setup/Portable](https://github.com/michels-lab/FoamLens/actions/runs/52493975943) · [auditoría independiente de binarios y SHA-256](https://github.com/michels-lab/FoamLens/actions/runs/52495671050). Instaladores sin Authenticode; la release incluye ambos sidecars SHA-256. [Bitácora](docs/GIT_AUDIT_LOG.md).

**v1.8.40** incorpora codificación científica con reloj fijo por muestra, renderizado desacoplado de la presentación, exportación en segundo plano con progreso/cancelación y validación del conteo/duración decodificados. No cambia datos de simulación, mallas ni umbrales OpenFOAM.

**Grabación de simulaciones (desde v1.8.38)**. En Vista 3D abre **Exportar video** junto a **Foto HD**; también está disponible en la pestaña Exportar. Elige el intervalo físico, paso, FPS, resolución y formato. Si el paso omite el tiempo final, el resumen muestra el último instante que sí se incluirá. Los FPS cambian la velocidad de reproducción, no el tiempo físico anotado.

- **Auto** intenta MP4/WebM y puede recuperar la grabación en AVI cuando el navegador no puede codificar. Elegir MP4 o WebM explícitamente conserva ese formato o informa que no está disponible.
- **AVI (MJPEG)** guarda un fotograma por muestra seleccionada. Usa compresión JPEG con pérdida. Para conservar los píxeles de cada captura usa la secuencia PNG. El formato AVI clásico tiene un límite de 4 GiB. Para reducir el tamaño, selecciona un intervalo más corto o una resolución menor.
- El recibo JSON documenta tiempos, vistas, escalas y método de captura. Solo el aviso de guardado de Windows confirma la escritura. Disponible desde la v1.8.36.

## Historial de entregas

**FoamLens Desktop v1.8.34** for Windows — [estable anterior verificada](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.34), source/tag `2740d03ac70ea883e14460d48e2db5ee5a217531`, publicada con Windows Setup, Portable y dos SHA-256; [QuickCup, instalación/G5 real y publicador](https://github.com/michels-lab/FoamLens/actions/runs/49344749781) SUCCESS, [G23 instalación/reinstalación](https://github.com/michels-lab/FoamLens/actions/runs/49344749693) SUCCESS y [G37 seis ciclos nativos B13](https://github.com/michels-lab/FoamLens/actions/runs/49344749758) SUCCESS. Integra preferencias duraderas originales para Foto HD, PNG/ZIP y video de [#486](https://github.com/michels-lab/FoamLens/pull/486). Las correcciones científicas posteriores de #488 todavía NO están en estos ejecutables. #386 CAD `snappyHexMesh` experimental sigue científicamente fallando.

**FoamLens Desktop v1.8.33** for Windows — **estable anterior, publicada y auditada** el 14-dic-2026 desde el tag/commit exacto [`15bd9ab`](https://github.com/michels-lab/FoamLens/commit/15bd9abebad553e8602e23b2543e67f49d05b062). [Descargar Setup, Portable y SHA-256](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.33). [Publicador Windows real QuickCup, instalado y G5](https://github.com/michels-lab/FoamLens/actions/runs/49337671714) **SUCCESS**; [auditoría posterior independiente de binarios descargados y hashes](https://github.com/michels-lab/FoamLens/actions/runs/49340190693) **SUCCESS**. Incluye [#484](https://github.com/michels-lab/FoamLens/pull/484): verifica clocks y variables OpenFOAM originales, componente y escala medida, recibos físicos y dimensiones de foto/PNG/ZIP incluso ante archivos recalculados. El [PR #486](https://github.com/michels-lab/FoamLens/pull/486) de persistencia de preferencias HD/video/PNG está en pruebas y **no** está incluido en el instalador 1.8.33. CAD experimental snappy #386 todavía falla calidad estricta; revisión humana B14/C14/WSL pospublicación.

**FoamLens Desktop v1.8.32** for Windows — **estable anterior, publicada y auditada**. [Setup + Portable + SHA-256](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.32), tag/source `8e46d1f1c0b392a80d5a98aebfaf089cb88dc38b`; [QuickCup real, Windows instalado y G5](https://github.com/michels-lab/FoamLens/actions/runs/49327882160) **SUCCESS**, [auditoría independiente de descargas y SHA-256](https://github.com/michels-lab/FoamLens/actions/runs/49330514745) **SUCCESS**. El verificador ZIP científico está distribuido en estos binarios oficiales. Tras integrar el [PR #482](https://github.com/michels-lab/FoamLens/pull/482), el comando Exportar → Verificar ZIP científico reconoce fotos HD, figuras multipanel y secuencias PNG de tiempos físicos divididas en archivos ZIP, usando los verificadores originales, integridad SHA-256 y anotaciones de unidades/escala. La fuente está integrada en `main` como [`a81d777`](https://github.com/michels-lab/FoamLens/commit/a81d777d5fe2812c46d1288ebe2e8782a0d36197), pero estos controles todavía no están distribuidos en el instalador 1.8.31. **v1.8.32 ya superó** todos los gates nativos de publicación y la auditoría independiente; la v1.8.31 pasa a ser la estable anterior. CAD experimental `snappyHexMesh` #386 sigue sin pasar `checkMesh` y queda excluido de certificación; revisión personal B14/C14/WSL posterior al release.

**FoamLens Desktop v1.8.31** for Windows — **estable anterior oficial**, [Setup + Portable + SHA-256](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.31), publicada el 14-dic-2026 desde el [commit exacto `5b54a24`](https://github.com/michels-lab/FoamLens/commit/5b54a24d6080a127cc1ed33cc1d0bf33b1fde009). [QuickCup real, Windows Setup/Portable instalados, G5 y publicación](https://github.com/michels-lab/FoamLens/actions/runs/49276952430) y [auditoría independiente de binarios públicos](https://github.com/michels-lab/FoamLens/actions/runs/49278630834) **SUCCESS**. Corrige desde el exportador original la foto HD fiel a fuente, caso, escala, tiempo y ejes XYZ; aborta ante cambios de DPI o controles durante PNG/ZIP y bloquea operaciones científicas simultáneas. G37 B13 3 Portable + 3 instalados [6/6 PASS](https://github.com/michels-lab/FoamLens/actions/runs/49272942150). El CAD experimental `snappyHexMesh` #386 sigue sin pasar `checkMesh`; revisión personal B14/C14/WSL después de la publicación.

**FoamLens Desktop v1.8.30** for Windows — **estable anterior verificada** ([Setup, Portable y SHA-256](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.30)), publicada el 13-dic-2026 desde el commit exacto [`8bb41cb`](https://github.com/michels-lab/FoamLens/commit/8bb41cbccece9e3567d63919f4911c992ea6383c). [Publicador Windows/QuickCup/G5](https://github.com/michels-lab/FoamLens/actions/runs/49131870268) y [auditoría independiente de descargas](https://github.com/michels-lab/FoamLens/actions/runs/49132995643) **SUCCESS**. Incorpora acceso original a [PNG científico y verificación ZIP (#477)](https://github.com/michels-lab/FoamLens/pull/477), [tiempos físicos rigurosos (#478)](https://github.com/michels-lab/FoamLens/pull/478) y controles de Exportar sincronizados con trabajo real (#479). La revisión física B14/C14 del propietario es posterior al release; el CAD `snappyHexMesh` experimental #386 sigue fallando y no se declara solver-ready.

**Estable anterior verificada:** FoamLens Desktop **v1.8.29** publicado con Windows Setup, Portable y dos SHA-256 desde el [commit exacto `ba7dd66`](https://github.com/michels-lab/FoamLens/commit/ba7dd66f4c2c55137bf28b7e9ac2a4912d22cf69). [Publicador nativo QuickCup/Windows/G5](https://github.com/michels-lab/FoamLens/actions/runs/49025365308) y [auditoría independiente de descargas](https://github.com/michels-lab/FoamLens/actions/runs/49026494852) **SUCCESS**. Incluye selección WSL y malla multirregión verificable (#474). La revisión personal WSL y B14/C14 es posterior al release; `snappyHexMesh` experimental #386 continúa rojo, sin alterar `checkMesh`.


## Operación Granada — auditoría de aplicación y plugins (2026-10-21)

[Ver auditoría y bitácora propias de este producto](docs/GRANADA_APP_PLUGIN_AUDIT_2026-10-21.md): evidencia de GitHub Actions, conectores ChatGPT aplicables, servicios existentes, costo cero adicional por defecto, pendientes reales y separación estricta de los demás productos. La documentación no prueba QA físico ni publica una versión.

Scientific analysis and post-processing workspace for OpenFOAM simulation data, created by **Michel Armando Duarte Flores**.

FoamLens is designed for thesis and research workflows where simulation data need to be discovered, compared, inspected, styled, animated, and exported without building a separate plotting script for every case.

The [product development audit](docs/GIT_AUDIT_LOG.md) separates current source fixes, CI, published binaries and owner acceptance. A merged change is not proof that a previously published installer contains it.

## Release information

- **FoamLens Desktop v1.8.32** for Windows — source candidate under native release QA, **NOT PUBLISHED**. Contains [source feature #482](https://github.com/michels-lab/FoamLens/pull/482) for original scientific ZIP figure/panel/time-series archives; the latest independently verified public stable remains v1.8.31 until new exact-source Setup/Portable and independent SHA audit succeed.

- **FoamLens Desktop v1.8.31** for Windows — **latest verified stable**, [official Setup/Portable/SHA-256](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.31) at exact `5b54a24d6080a127cc1ed33cc1d0bf33b1fde009`; [protected Windows QuickCup + actual installed/Portable/G5](https://github.com/michels-lab/FoamLens/actions/runs/49276952430) SUCCESS, [independent public PE and SHA-256 download audit](https://github.com/michels-lab/FoamLens/actions/runs/49278630834) SUCCESS. Scientific HD photo and video/PNG/ZIP export source integrity (#481); original six B13 play cycles G37 [6/6 PASS](https://github.com/michels-lab/FoamLens/actions/runs/49272942150). Strict experimental CAD snappy #386 still FAIL, owner B14/C14 physical review remains separate.

- **FoamLens Desktop v1.8.30** for Windows — **previous verified stable**, [Setup + Portable + SHA-256 oficiales](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.30) en SHA [`8bb41cb`](https://github.com/michels-lab/FoamLens/commit/8bb41cbccece9e3567d63919f4911c992ea6383c); [Windows/QuickCup/G5](https://github.com/michels-lab/FoamLens/actions/runs/49131870268) y [auditoría independiente](https://github.com/michels-lab/FoamLens/actions/runs/49132995643) SUCCESS. Flujo PNG/ZIP científico y parser temporal originales; CAD snappy #386 aún no conforme; revisión humana B14/C14 posterior a publicación.

- **FoamLens Desktop v1.8.29** for Windows — **previous verified stable**, [official release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.29) Setup + Portable + exact SHA-256 sidecars, source [`ba7dd66`](https://github.com/michels-lab/FoamLens/commit/ba7dd66f4c2c55137bf28b7e9ac2a4912d22cf69); [protected original QuickCup/installed Windows/G5 publication](https://github.com/michels-lab/FoamLens/actions/runs/49025365308) PASS, [independent published binary audit](https://github.com/michels-lab/FoamLens/actions/runs/49026494852) PASS. Selected WSL Foundation 13/14 distro in UI and host, SHA-256+nonce-bound staging, actual Foundation polyMesh and region-interface provenance (#474). Experimental refined `snappyHexMesh` #386 remains failing and excluded from solver-ready status; owner physical WSL and B14/C14 acceptance post-release.

- **FoamLens Desktop v1.8.28** for Windows — [previous verified stable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.28), Setup/Portable with checksums, source `1c1d574`, [native Windows/QuickCup proof](https://github.com/michels-lab/FoamLens/actions/runs/49015494259) and [independent audit](https://github.com/michels-lab/FoamLens/actions/runs/49016633626) PASS. Original scientific 2D figures, physical Time Series, HD Photo, source PNG/ZIP sequence included.

- **FoamLens Web v51**.
- **FoamLens Desktop v1.8.27** for Windows — [previous verified stable Windows release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.27); [Setup](https://github.com/michels-lab/FoamLens/releases/download/v1.8.27/FoamLens-Setup-v1.8.27.exe), Portable and matching SHA-256 sidecars. Exact tagged source `8114f8786109e3954f64524fa180d993b908597d`; [protected native Windows/QuickCup, G5 and public download validation](https://github.com/michels-lab/FoamLens/actions/runs/48175729561) PASS. Includes #400/#402/#403/#404. Subsequent #407 optional scientific PNG provenance ZIP is integrated in source only, not this release. [Independent published audit](https://github.com/michels-lab/FoamLens/actions/runs/48180865750) PASS. #408/#411/#412/#413/#414/#415/#416/#418/#419/#420 are integrated in source only, not this release; #425 (including superseded #417) is now merged in source only at `f0b6f378`, not shipped; #386/#405 remain development and strict CAD gates are open. See [current project progress](docs/PROJECT_PROGRESS.md). No CFD/owner acceptance claim. Unsigned Windows binaries may show SmartScreen.
- **Latest published stable for Windows:** [GitHub Releases/latest](https://github.com/michels-lab/FoamLens/releases/latest). The release page, not the source branch or a PR artifact, determines which Setup and Portable binaries are publicly available.
- **FoamLens Desktop v1.8.21** for Windows — [**historical published Windows Setup + Portable**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.21) (2026-11-19 UTC). Exact original release source [`98f5a958`](https://github.com/michels-lab/FoamLens/commit/98f5a95895a402b9f52783c555b5dbbeebea3268), [protected QuickCup and 64-bit Windows Setup/Portable visual/runtime release run](https://github.com/michels-lab/FoamLens/actions/runs/44594122858) **SUCCESS**, and [independent downloaded public PE executable + SHA-256 integrity audit](https://github.com/michels-lab/FoamLens/actions/runs/44595471470) **SUCCESS**. B/C/D now show ALL imported original case choices, clearly label missing 3D readiness, and recover initial A from an actually renderable case when prior context is unready. Original numerical CFD data and source clocks are unchanged (PR #370). Physical owner screenshot approval, B14 import completeness and Windows DPI are separate from CI; unsigned GitHub binaries may show SmartScreen.
- **FoamLens Desktop v1.8.20** for Windows — [**historical published Windows Setup + Portable**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.20) (2026-11-18 UTC). Exact published commit [`d1d1d9bd`](https://github.com/michels-lab/FoamLens/commit/d1d1d9bd65a8d5cba3963ca155e6961dfdeb0d22); [original QuickCup, native installed/Portable, multi-DPI visual evidence and protected public binary release](https://github.com/michels-lab/FoamLens/actions/runs/44405665755) **SUCCESS**, then [independent actual Setup/Portable SHA-256 and public download audit](https://github.com/michels-lab/FoamLens/actions/runs/44407597973) **SUCCESS**. Corrects clipped source dropdowns and B case/dimensions overlap caused by the F2 Size grip plus invalid three-row subgrid, keeps A/B and C/D aligned without horizontal/toolbars scrollbars (PR #369). Physical owner display/DPI acceptance and CFD accuracy are separate from CI.
- **FoamLens Desktop v1.8.19** for Windows — [**historical published stable Setup + Portable**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.19) (November 18, 2026 UTC). Exact original release source [`16d3d323`](https://github.com/michels-lab/FoamLens/commit/16d3d3239b9b1baf1876eb493ffdf9025a38083d), [protected Windows QuickCup + installed/Portable + native screenshot and publication workflow SUCCESS](https://github.com/michels-lab/FoamLens/actions/runs/44393085250), [independent actual public executable + SHA-256 integrity audit SUCCESS](https://github.com/michels-lab/FoamLens/actions/runs/44395146854). Removes the unwanted horizontal and per-view toolbar scrolling of v1.8.18: matched two-column A/B/C/D canvases, directly editable per-view case pickers and compact optional metal/mold/source menus (PR #367). Automated evidence does not certify physical monitor DPI or owner's final aesthetic approval; GitHub Windows binaries are unsigned and may trigger SmartScreen.
- **FoamLens Desktop v1.8.18** for Windows — [**historical published stable Setup + Portable**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.18) (November 18, 2026 UTC). Exact released source commit [`e5b502e`](https://github.com/michels-lab/FoamLens/commit/e5b502e8356f964f117820e16a5cb5cda300083b); [native QuickCup, installed/Portable, 36-slot UI and public SHA-256 release gates](https://github.com/michels-lab/FoamLens/actions/runs/44381050449) **SUCCESS**, followed by [independent public executable/checksum audit](https://github.com/michels-lab/FoamLens/actions/runs/44382486071) **SUCCESS**. Addresses A/B/C/D viewport misalignment and forced single-column stacking, improves readability of original per-view controls, and includes atomic no-blank measured-time metal/mold frame updates ([PR #366](https://github.com/michels-lab/FoamLens/pull/366)). Both real Windows executables and SHA-256 sidecars are publicly available; direct GitHub executables are unsigned (SmartScreen may warn). Automated tests do not certify physical Windows monitor DPI or the owner's final aesthetic/scientific acceptance.
- **FoamLens Desktop v1.8.17** for Windows — [**historical published stable Setup + Portable**](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.17) (November 18, 2026 UTC / November 17 in Mexico). Exact release source commit [`c4be18e`](https://github.com/michels-lab/FoamLens/commit/c4be18ecca5e2fc0df454508b2bd6b88f5b27aa5); native Windows [release workflow](https://github.com/michels-lab/FoamLens/actions/runs/44234222264) **success** including public Setup/Portable download validation and both SHA-256 sidecars. Corrects the original 3D Difference failure on 300,000 cell values, disallows falsely truncated/invalid OpenFOAM A−B and streams O(N) comparison range calculations ([PR #361](https://github.com/michels-lab/FoamLens/pull/361)). The developer benchmark CLI additionally fingerprints empty physical-time directories and rejects false first/repeat dataset identities ([PR #362](https://github.com/michels-lab/FoamLens/pull/362)); this is **not a claim of a measured owner-case speedup**. Direct GitHub executables are unsigned; Windows SmartScreen may warn. Actual owner visual acceptance, physical 125–200% Windows DPI testing and independent CFD validation are not certified by native CI.
- **FoamLens Desktop v1.8.16** for Windows — [release source merged to `main`](https://github.com/michels-lab/FoamLens/commit/2b993913ffd036de6b5176ebd2bdafa86daefa8d) after Windows candidate tests succeeded. Field B original selectors no longer rebuild on every physical-time frame (#356); B/C/D invalidate stale source-backed physics and independent C/D frame reads run concurrently (#357). The protected [native Windows publication run](https://github.com/michels-lab/FoamLens/actions/runs/44228227055) **passed**, publishing the [stable v1.8.16 Setup + Portable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.16) with both verified SHA-256 sidecars on November 18, 2026 UTC (November 17 in Mexico) from exact source commit `2b993913ffd036de6b5176ebd2bdafa86daefa8d`. The [independent release audit](https://github.com/michels-lab/FoamLens/actions/runs/44230314224) passed. Executables are unsigned and Windows SmartScreen may warn; native viewport screenshots are not physical DPI or scientific-accuracy certification.
- **FoamLens Desktop v1.8.15** for Windows — [stable Setup + Portable / rollback](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.15), published November 18, 2026 (UTC; November 17 in Mexico), from exact source commit `0c51d58`. The original native Windows release build completed successfully and verified the *downloaded* public Setup and Portable PE files, sizes and SHA-256 sidecars. Independent OpenFOAM physical times are supported in 3D views; original 36-workspace native screenshot provenance is checked. **Direct GitHub executables are unsigned** and may prompt Windows SmartScreen. Automated CSS-viewport captures do not certify physical Windows DPI at 125–200%, final owner aesthetic approval, or independent simulation accuracy.
- **FoamLens Desktop v1.8.14** for Windows — [previous stable Setup + Portable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.14), published November 13, 2026 (UTC), retained for rollback with its SHA-256 sidecars.
- **FoamLens Desktop v1.8.13** for Windows — [previous stable Setup + Portable](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.13), November 12, 2026. Includes Field F2 responsive region controls and the T1 resilient real multi-case source-field catalog.
- The [v1.8.12 release](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.12) remains available for rollback.

## Features

- Load OpenFOAM probe files, spatial-profile `.xy` files, processed `foamLog` outputs, raw `log.<solver>` run logs, and `postProcessing` folders.
- Smart recursive folder import with automatic OpenFOAM case detection.
- Capability-driven **OpenFOAM discovery model** that inventories regions, physical-time directories, native fields, field classes, dimensions, boundary patches, dictionaries, logs, and recursively discovered `postProcessing` outputs without a project-specific field allowlist.
- **Data Catalog** view for explicit inspection of what FoamLens detected: case, region, data kind, scalar/vector/tensor class, dimensions, physical-time range, sample count, provenance, and source path. Catalog discovery never auto-plots every variable.
- Separate data views for **Time series**, **Spatial profiles**, and **Solver logs** so incompatible datasets are not mixed.
- **3D Field View** for OpenFOAM cell-, internal-face-, and point-associated scalar/vector fields with ASCII/native-binary `polyMesh`, physical-time playback, moving/dynamic meshes, cell- and point-field slices/iso-surfaces, association-aware 3D probes, vector glyphs and streamlines. `surface*Field` explicit numeric patch values are mapped to their exact boundary faces; patches without explicit numeric values remain neutral and are never fabricated.
- **Field Workspace** promotes 3D analysis to a top-level mode with visible multi-case controls. Spatial Profiles, Time Series and Solver Logs remain available in the Data workspace; internal companion tabs are being retired in a separately tested UI update.
- **Linked or independent multi-view 3D analysis** for up to four viewports. Each can select its own case, region, field, component and physical OpenFOAM time; camera, appearance and physical-time linking can be switched on or off. Independent B/C/D views have source-backed time selection and per-view playback. Compatible quantities can use shared color ranges and strict signed difference fields for topologically/geometrically equivalent meshes.
- **3D animation/video export** composites the visible synchronized views into one video after preloading frames and fixing an independent global color range for each viewport.
- Optional **dual-variable Time-Series Focus** with independent left/right Y axes for combinations such as temperature + liquid fraction.
- Automatic **linear/PIMPLE convergence audit**, **momentum-mechanism audit**, and **OpenFOAM energy audit** with explicit provenance and no hidden causal/sign assumptions.
- **Simulation vs experiment validation** for imported time-temperature tables with RMSE/MAE/bias, phase-event evidence and no temporal extrapolation.
- Detect horizontal/vertical spatial profiles from file structure and contents.
- Friendly OpenFOAM variable labels while retaining original field names in metadata/tooltips.
- Automatic derived velocity fields such as `Velocity magnitude |U|` and `Velocity XY`.
- Difference plots between compatible cases with maximum absolute difference and its X position.
- Compare multiple profile heights at the same variable and time.
- Spatial Profiles playback can synchronize multiple cases on a common physical-time clock with Nearest or temporal Interpolate alignment; single-case playback can still use native stored times.
- Capability-driven **Field Mapping** for stored OpenFOAM volume fields, with editable conceptual roles instead of project-specific field assumptions.
- **Phase Change / Momentum** analysis with configurable liquid/mushy/solid classification, per-cell statistics and percentiles, local mechanism ratios, scatter/correlation analysis, temporal evolution, and multi-case comparison.
- On-demand derived **Cooling Rate = −dT/dt** and **Solidification Rate = −dαL/dt** (or **dαS/dt**) when compatible physical-time fields are available.
- Generic OpenFOAM dictionary metadata inspection from `system/` and `constant/`, including region dictionaries, with source path and dimensions retained.
- **Derived Field Verification** against user-entered formulas with absolute/relative difference metrics and explicit near-zero handling.
- Evidence-only **Physics Summary** that separates observations and derived metrics from interpretation.
- Automatic scientific axis precision.
- Curve metrics including min/max, X locations, average, velocity RMS, Uy zero crossings, and difference metrics where applicable.
- Configurable physical reference lines.
- Resizable/collapsible settings panel, independently scrollable plot area, chart zoom and Fit controls.
- Thesis Figure mode with high-resolution PNG and SVG export.
- PNG, SVG, and CSV export.
- English and Spanish interface.
- Light and dark appearance.
- Local persistence of visual defaults.
- Built-in About / Developer section.
- Native GitHub Release update checks with user-controlled installation and SHA-256 installer verification.

## FoamLens Desktop

The Windows edition preserves the FoamLens interface while moving project-folder discovery and file access into a native **C# / .NET 8 / WinForms / WebView2** host.

This avoids depending on a browser tab for long analyses and provides native Windows folder access and background processing.

GitHub Actions builds:

- `FoamLens-Portable-vX.Y.Z.exe` — portable self-contained Windows executable.
- `FoamLens-Setup-vX.Y.Z.exe` — Windows installer generated with Inno Setup.
- `FoamLens-Portable-vX.Y.Z.exe.sha256` — portable SHA-256 checksum.
- `FoamLens-Setup-vX.Y.Z.exe.sha256` — installer SHA-256 checksum.

Tagged or explicitly published builds can also be attached directly to a GitHub Release.

The Windows build is gated by the full scientific/UI regression suite, including Field View geometry, dynamic mesh playback, phase/momentum analysis, convergence, energy, experimental validation, import, bilingual UI, portable smoke and installed-app smoke. A private real-project integration suite can also run against an external OpenFOAM fixture checkout when its read-only repository token is configured; fixture data are not copied into this public repository.

## Web edition

No installation or build process is required.

1. Download or clone the repository.
2. Open `index.html` in a modern desktop browser.
3. Load individual OpenFOAM files or select a project/post-processing folder.

Simulation data are processed locally.

> **Note:** FoamLens is an independent third-party tool and is not affiliated with or endorsed by the OpenFOAM project or its distributors.

## Author

**Michel Armando Duarte Flores**  
Materials Engineer · Metallurgical Engineering Research  
GitHub: [@realmichelduarte](https://github.com/realmichelduarte)  
LinkedIn: [Michel A. Duarte Flores](https://www.linkedin.com/in/realmichelduart/)  
Instagram: [@realmichelduarte](https://instagram.com/realmichelduarte)

## License

**Proprietary — All Rights Reserved.**

This repository is public for viewing, demonstration, portfolio, and source-review purposes only. Public availability does **not** grant permission to copy, modify, redistribute, rebrand, sell, reuse, or incorporate this software into other projects.

See [`LICENSE`](LICENSE) for the complete terms.

© 2026 Michel Armando Duarte Flores. All Rights Reserved.

## Documentation map and independent OpenFOAM ecosystem

- [Product documentation, engineering logs and audit index](docs/DOCUMENTATION_INDEX.md).
- [Generic OpenFOAM interoperability and independence from MasterProject](docs/OPENFOAM_ECOSYSTEM.md).

FoamLens does not require MasterProject or any coordination hub to function; scientific source data and physical validation remain with their producers.
