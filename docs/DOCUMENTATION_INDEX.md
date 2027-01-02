# FoamLens — índice de documentación y bitácoras

- [Registro vivo de recomendaciones FoamLens desde la tesis](FOAMLENS_RECOMENDACIONES_TESIS_ES.md) — propuestas; requieren autorización explícita antes de implementar.

Índice **aditivo**. Los documentos históricos mantienen sus rutas para no romper PRs, guías, capturas ni scripts. FoamLens es software genérico autónomo: **MasterProject (anteriormente QuickCup-Solidification) no es una dependencia del producto**.

## Producto, desarrollo y gobernanza
- [README principal](../README.md)
- [AGENTS](../AGENTS.md) — instrucciones de desarrollo, no robots residentes
- [Gobierno Michel's Lab](../MICHELS_LAB_PROJECT.md)
- [Registro de pertenencia/estándares](../.michelslab/project.yml)
- [Operación Granada](../.michelslab/GRANADA.md)
- [Granada — protección del código y pruebas entre apps (PR #208)](granada/FOAMLENS_REPOSITORY_BOUNDARY_20261021.md)
- [Granada G12 — Field Play original visible a 1140px, pruebas Windows B13 (PR #226)](GRANADA_G12_FIELD_RIBBON_LAPTOP_2026-10-22.md)
- [Granada G13 — siete cámaras originales Field, responsive y B13 nativo (PR #228)](GRANADA_G13_FIELD_CAMERAS_2026-10-22.md)
- [Granada G15 — protección de checksum y origen del actualizador (PR #233)](GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md)
- [Granada G16 — corregido Play de Field a 1140 px con verificación instalada y CSS forzado (PR #234)](GRANADA_G16_INSTALLED_PLAY_CASCADE_2026-10-22.md)
- [Granada G17 — regresiones conjuntas permanentes de actualizador G15 y Play G16](GRANADA_G17_COMBINED_RELEASE_SAFETY_2026-10-22.md)
- [Granada G14 — Play P0 instalado: diagnóstico y pruebas de repetición](https://github.com/michels-lab/FoamLens/blob/test/granada-g14-play-p0-installed-diagnostics-20261022/docs/GRANADA_G14_INSTALLED_PLAY_P0_2026-10-22.md)

## Manuales y especificaciones
- [Plan Field / regiones / CAD / auditorías](DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md)
- [Especificación Developer Twin](FOAMLENS_DEVELOPER_EDITION_2026-10-19.md)
- [Contrato de independencia OpenFOAM](OPENFOAM_ECOSYSTEM.md)

## Bitácoras y evidencias
- [Bitácora técnica principal](GIT_AUDIT_LOG.md)
- [Operación Granada completa — 2026-11-17, commits, pruebas, v1.8.15 oficial y preparación v1.8.16](GRANADA_FULL_EXECUTION_2026-11-17.md)
- [Auditoría de infraestructura](INFRASTRUCTURE_AUDIT.md)
- [Issues abiertos y requisitos vivos](https://github.com/michels-lab/FoamLens/issues)
- [PRs y pruebas pendientes](https://github.com/michels-lab/FoamLens/pulls)
- [GitHub Actions](https://github.com/michels-lab/FoamLens/actions)

## Normas
La documentación de código, interfaces, CAD, QA del software, Developer Twin y releases pertenece exclusivamente a FoamLens. Los resultados CFD, JMatPro, balances metalúrgicos y curvas experimentales pertenecen al proyecto científico productor, incluso cuando FoamLens los visualiza. Candidatos PR/CI ≠ funcionalidad integrada/publicada y pruebas de app ≠ validación física.
- [Granada: bitácora de acceso coordinador en modo lectura](granada/OPENFOAM_HUB_READ_ACCESS_20261021.md)
