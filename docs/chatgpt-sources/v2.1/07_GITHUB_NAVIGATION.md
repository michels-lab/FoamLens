# FoamLens — Navegación viva y mantenimiento

**Source 07/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Mapa de consultas
| Necesidad | Ruta canónica en FoamLens |
|---|---|
| Instrucciones | AGENTS.md; .michelslab/project.yml; .michelslab/GRANADA.md |
| Estado e hitos | docs/PROJECT_PROGRESS.md; .michelslab/project-progress.json; docs/GIT_AUDIT_LOG.md |
| Arquitectura y roadmap | docs/DOCUMENTATION_INDEX.md; docs/OPENFOAM_ECOSYSTEM.md; docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md |
| CAD/malla | docs/CAD_MESH_PRIORITY_2026-11-24.md; docs/GRANADA_150*; desktop/src/FoamLensDesktop/Native* |
| Figuras tesis | docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md; frontend export; tests de Field y export |
| CI y fuente | .github/workflows/; desktop/tests/; tools/; frontend/index.html y host activo |
| Developer histórico, inactivo | docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md; desktop/developer/ |
| Infraestructura | docs/INFRASTRUCTURE_AUDIT.md; release y canales reales |

Consultas vivas: [PR](https://github.com/michels-lab/FoamLens/pulls), [issues](https://github.com/michels-lab/FoamLens/issues), [Actions](https://github.com/michels-lab/FoamLens/actions), [última estable](https://github.com/michels-lab/FoamLens/releases/latest). Usar conector autenticado: `/repos/michels-lab/FoamLens/git/trees/main?recursive=1`, `/pulls?state=open`, `/actions/runs`, `/releases/latest`; verificar paginación y truncamiento; consultar compare y SHA de jobs. No usar buscador público para fuentes privadas ni asumir acceso a los casos científicos.

## Snapshot fechado, no backlog fijo
El árbol consultado fue `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`. El log de ese SHA registra 53% (8/15), merge #210/#401, #400 en QA, #402/#403 independientes. Consulta viva posterior al árbol mostró PR abiertos #404 (export multipanel), #400 (Phase/Momentum) y #386 (CAD experimental). Eso demuestra que el inventario cambia mientras se consulta; revalidar estado de #402/#403 y no inferir su merge únicamente por ausencia de la lista. Latest oficial observado v1.8.26, 8-dic-2026, cuatro assets Setup/Portable y SHA-256. No confundir con Web v51 ni código en main. Owner acceptance no certificada por esta lectura.

## Reentrada y mantenimiento
Antes de cada tarea: leer regla vigente, revisar HEAD y estado del trabajo, localizar módulo propietario y tests/workflow, consultar contrato y cola maestra, comprobar release por separado. Para fotos, leer documento HD y export real; para CAD, plan y versión nativa; para física, soporte de caso y provenance. Si faltan permisos o una ruta no abre, registrar qué falta, consultar árbol actual y no afirmar lectura. Actualizar Sources solo cuando cambia una regla durable o arquitectura; las versiones, PR, porcentajes y checks se consultan vivos. Conservar SHA, fecha y referencias; no duplicar bitácora. No asumir sincronización automática de Sources. Este paquete es una síntesis de árboles, documentos y auditorías seleccionadas, no auditoría línea por línea ni certificación de ejecución de FoamLens.

## Referencias de verificación — repo dueño

- [`README.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/README.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/README.md)
- [`AGENTS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/AGENTS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/AGENTS.md)
- [`docs/DOCUMENTATION_INDEX.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/DOCUMENTATION_INDEX.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/DOCUMENTATION_INDEX.md)
- [`docs/GIT_AUDIT_LOG.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GIT_AUDIT_LOG.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GIT_AUDIT_LOG.md)
- [`docs/PROJECT_PROGRESS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/PROJECT_PROGRESS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/PROJECT_PROGRESS.md)
- [`.michelslab/project-progress.json`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/.michelslab/project-progress.json) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/.michelslab/project-progress.json)
- [`docs/INFRASTRUCTURE_AUDIT.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/INFRASTRUCTURE_AUDIT.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/INFRASTRUCTURE_AUDIT.md)
- [`docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md)

## Referencias — Main Repo

- [`reports/PROJECT_PROGRESS.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/reports/PROJECT_PROGRESS.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/reports/PROJECT_PROGRESS.md)
- [`reports/project-progress.json`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/reports/project-progress.json) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/reports/project-progress.json)
- [`reports/ACTION_QUEUE.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/reports/ACTION_QUEUE.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/reports/ACTION_QUEUE.md)
- [`AGENTS.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/AGENTS.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/AGENTS.md)

## Archivo versionado

La versión v2.0 se conserva intacta como historia; esta v2.1 corrige el mandato cancelado. Usar los ocho Markdown juntos. No mezclar versiones ni confundir Sources con releases de software. Consultar el índice y manifiesto en `docs/chatgpt-sources/` cuando existan. La ruta en GitHub se confirma por el PR o main real, no por el nombre de este archivo.
