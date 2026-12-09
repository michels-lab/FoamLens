# FoamLens — Arquitectura de software y datos

**Source 01/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Superficies reales
El repo contiene `index.html` web y `desktop/src/FoamLensDesktop/` (.NET 8/C#, WinForms, WebView2) con frontend empaquetado en `frontend/index.html` y módulos JS versionados. No asumir que el HTML raíz y el instalado son idénticos: rastrear proceso de build y bundle real. `Program.cs` integra host, frontend y puentes; `TrustedEmbeddedFrontendExtensions.cs` controla extensiones confiables; `ExternalNavigationPolicy.cs` delimita navegación. No arreglar solo la copia de UI equivocada. Las rutas listadas existen en el árbol de referencia; leer implementación activa y orden de carga para verificar dueño.

| Subsistema | Rutas relativas a desktop/src/FoamLensDesktop/ | Contrato |
|---|---|---|
| Catálogo | NativeCaseCatalog.cs; frontend/v14-smart-import-groups.js | Descubrimiento dinámico, múltiples casos y regiones sin nombres hardcoded. |
| Tiempo y cache | NativeTemporalCache.cs; v13-temporal-alignment.js; v13-numerical-performance.js | Clocks físicos, invalidación y cancelación, no índice disfrazado de tiempo. |
| Field | v14-field-view.js; v14-zz-field-workspace.js; v14-z-field-compare.js; v24-field-f2-viewport-layout.js | 3D por panel, regiones, campo, escala, cámara y estado contextual. |
| Vectores y perfiles | v13-vector-fields.js; v17-vector-analysis.js; v13-field-mapping.js; v14-probe-picking.js | Asociación, componentes, posición, soporte, unidades y origen. |
| Time Series y plots | v14-dual-timeseries.js; v24-granada-timeseries-t2.js; v14-zy-plot-surfaces.js; v28-granada-compact-timeseries.js | Fuente y caso independientes; controles visibles y alineación explícita. |
| Ciencia | v13-thermal-analysis.js; v13-solidification-analysis.js; v14-energy-audit.js; v14-momentum-mechanisms.js; v24-multiregion-energy.js; v24-equivalent-observables.js; v24-thermocouple-xyz-mapping.js | Métricas basadas en datos, soporte físico y procedencia. |
| CAD y malla | NativeCadOcctConverter.cs; NativeCadOcctFreecad.py; NativeCartesianMesh.cs; NativeCadSurfaceCheck.cs; OpenFoamBoundarySupport.cs; v24-z-cad-blockmesh-designer.js; v25-case-builder.js | Separar superficie/plan de malla real, asociación, IDs y evidencia nativa. |
| Export | v13-reproducible-export.js; v14-animation-export.js; v16-multipanel-export.js; v22-findings-export.js; v24-granada-g6-export-preflight.js | Exportar contexto y valores correctos; no truncar silenciosamente. |
| Estado/UX | v23-session-state.js; v15-ribbon-ui.js; v17-workspace-ux.js; v31-granada-wide-field-ribbon.js; v32-granada-field-cameras.js | Restauración protegida, navegación, modo y panel coherentes. |
| Update | UpdateAssetIntegrity.cs; v19-auto-update.js | Consentimiento, tag/asset/origen y checksum exactos. |

Rutas JS abreviadas en tabla bajo `frontend/`. Los sufijos v13/v24 no son la versión comercial. Confirmar qué extensiones carga el bundle y qué API se ejecuta; no añadir otra capa si ya hay propietario. `desktop/tests/` contiene suites JS, browser y CAD; `tools/` harnesses nativos, GPU, actualización, evidencia y auditoría. `.github/workflows/` contiene build Windows, publisher/auditor y gates de cada bloque; `store/` es canal aparte.

## Pipeline científico
Importación local → inventario de casos, fuentes y regiones → lectura de malla y campos por asociación → selección de tiempo nativo → alineación explícita si se solicita → visualización/derivación → export con metadatos. Descubrir OpenFOAM Foundation/otras ediciones y formatos; no asumir compatibilidad universal, ni confundir archivos processor con resultados reconstruidos. Geometría estática y dinámica requieren claves de cache diferentes; si bytes cambian aunque nombre/tamaño/mtime no lo hagan, invalidar según evidencia del parser. Las regiones pueden tener mallas y clocks distintos. No usar metal/mold como únicas opciones. Mostrar ausencia de cobertura como unknown o no disponible, no cero.

## Escalabilidad, seguridad y CAD
Mandato 27-nov: almacenamiento compacto, lectura incremental/chunks, caches acotadas, cancelación, progreso, spill local cuando necesario. Separar preview muestreado de resultado completo. No límites arbitrarios como restricción científica; presupuesto configurable documentado, sin truncar. No retirar guardas de memoria sin reemplazo. Para comparar 2D/3D conservar observable equivalente declarado, soporte y unidades; no imponer equivalencia de malla. CAD importado, superficie reparada, plan blockMesh, malla generada y `checkMesh` aprobado son estados separados. WSL/herramientas externas requieren detección de edición/versión, staging aislado y consentimiento; no modificar caso fuente, ni arrancar solver CFD por defecto. STEP/STL/OBJ y geometría de referencia no sustituyen malla volumétrica. Mantener datos privados locales, sin telemetría o subida no autorizada.

## Referencias de verificación — repo dueño

- [`README.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/README.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/README.md)
- [`AGENTS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/AGENTS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/AGENTS.md)
- [`docs/OPENFOAM_ECOSYSTEM.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/OPENFOAM_ECOSYSTEM.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/OPENFOAM_ECOSYSTEM.md)
- [`docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md)
- [`docs/CAD_MESH_PRIORITY_2026-11-24.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/CAD_MESH_PRIORITY_2026-11-24.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/CAD_MESH_PRIORITY_2026-11-24.md)
- [`desktop/src/FoamLensDesktop/NativeCaseCatalog.cs`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/desktop/src/FoamLensDesktop/NativeCaseCatalog.cs) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/desktop/src/FoamLensDesktop/NativeCaseCatalog.cs)
- [`desktop/src/FoamLensDesktop/NativeTemporalCache.cs`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/desktop/src/FoamLensDesktop/NativeTemporalCache.cs) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/desktop/src/FoamLensDesktop/NativeTemporalCache.cs)
- [`desktop/src/FoamLensDesktop/frontend/index.html`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/desktop/src/FoamLensDesktop/frontend/index.html) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/desktop/src/FoamLensDesktop/frontend/index.html)

## Referencias — Main Repo

- [`docs/GOVERNANCE_AND_REPORTING.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/docs/GOVERNANCE_AND_REPORTING.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/docs/GOVERNANCE_AND_REPORTING.md)
