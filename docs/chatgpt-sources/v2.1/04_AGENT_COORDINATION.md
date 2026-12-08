# FoamLens — Agentes y trabajo científico concurrente

**Source 04/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Coordinación canónica
El Main Repo conserva `.michelslab/task-claims.json`, `.michelslab/task-handoffs.json`, `.michelslab/action-gates.json`, `reports/action-queue.json` y las herramientas `manage_task_claims.py`, `manage_task_handoffs.py`, `agent_orchestrator.py`, `parallel_agent_planner.py`, `granada_backlog_gate.py`. No inventar otra cola ni duplicar esos sistemas. Consultar metadata vigente antes de intervenir. Claim ajeno activo es stop de escritura en sus archivos y rama; claim stale no es permiso automático. Un claim puede sobrevivir a la desaparición de una señal de cola. El coordinador serializa escrituras centrales, reserva, mantiene heartbeat y completa o libera con evidencia. Si no hay permiso para reservar o no hay checkout, no fingir claim; registrar límite y evitar colisión.

Los perfiles locales app-maintainer, qa-regression y release-manager colaboran con governance-orchestrator, qa-auditor, identity-steward y release-governor del maestro. El consejo de perspectivas (contrarian, user-advocate, intelligence-architect, council, file-steward) sirve para evaluar decisiones. La existencia de un perfil o un prompt no prueba que se ejecutó un agente. Con Orca consultar `docs/ORCA.md`; con Granada Engine consultar su repo y estado real antes de usarlo; preferir recursos locales y gratuitos, verificar autenticación, cuotas, procesos, logs y artefactos. No inventar workers, supervisión o sesiones vivas.

Para trabajo simultáneo preferir repos distintos; dentro del mismo repo exigir paquetes `parallel_safe`, scopes distintos, contratos y archivos disjuntos. Separar código, QA y release sin convertirlos en ramas redundantes. Antes de merge, revisar base, diff, SHA y tests. No force-push, ni modificar trabajo activo ajeno. Si un agente se detiene, comprobar terminado, error, cuota, espera, claim, dependencia o proceso muerto por evidencia; no asumir causa. Mantener reentrada verificable para el siguiente chat.

Handoff mínimo: repo, task-id, owner, rama, base SHA, head SHA, archivos y contratos ocupados, entregables, pruebas/comandos reales, run/job/PR, resultados, gate faltante, bloqueo, siguiente paso y estado del claim. Excluir datos privados, tokens, credenciales, material de firma y archivos personales. No exigir que Michel recuerde el último commit: recuperar y contrastar handoff y GitHub.

Roles funcionales no implican agentes realmente lanzados: quien coordina responde por admisión e integración; quien mantiene modifica fuente propietaria; QA verifica defecto y exactitud; release-manager verifica artefactos y canal; identity-steward valida activos y aspecto. La bitácora permanece en la app, el maestro solo registra evidencia agregada y decisiones reutilizables.

## Fronteras de archivos de FoamLens
Asignar un dueño por Field/renderer, parser/cache, series/análisis, CAD/mesher, export, release y QA normal. Varios archivos JS pueden tocar el mismo DOM/evento; revisar contratos y orden de carga aunque los nombres difieran. El propietario de la ciencia conserva mallas, casos, resultados y decisiones físicas. Un agente FoamLens no ejecuta ni sobrescribe un estudio en MasterProject solo por tener acceso. Si se necesita caso real, seleccionar con autorización un conjunto local/read-only, registrar huella y soporte sin publicar paths/datos sensibles. No compartir credenciales privadas para fixtures de B13/QuickCup.

**Corrección v2.1 (8-dic-2026):** regla 21 de GLOBAL_RULES.md, decisión del 12-nov-2026: todas las Developer Editions/Twins están canceladas. No planificar, implementar, construir, probar, publicar ni mantener una app/flavor Developer separado. No es gate de release ni tarea Granada. QA, diagnóstico y logging normales del producto siguen permitidos. Conservar código, datos e historia; no eliminar nada para imponer la cancelación. [Autoridad vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/GLOBAL_RULES.md). El Mesh Auditor científico no es una edición Developer.

En CI prolongada, mantener SHA que se está probando y avanzar otra familia no solapada; no reescribir rama bajo el runner. El coordinador debe distinguir tests directos JavaScript, Node, browser, Windows real, OpenFOAM Foundation y aceptación de caso propietario. El handoff incluye caso/region/campo, asociación, time support, fixture vs real, versión del solver y artefacto, además de la metadata común. Si falta un runner nativo, declarar la brecha y continuar solo evidencia fuente permitida.

## Referencias de verificación — repo dueño

- [`AGENTS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/AGENTS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/AGENTS.md)
- [`docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md) · [histórico, cancelado](https://github.com/michels-lab/FoamLens/blob/main/docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md)
- [`docs/OPENFOAM_ECOSYSTEM.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/OPENFOAM_ECOSYSTEM.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/OPENFOAM_ECOSYSTEM.md)
- [`docs/PROJECT_PROGRESS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/PROJECT_PROGRESS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/PROJECT_PROGRESS.md)

## Referencias — Main Repo

- [`docs/AGENT_OPERATING_PROTOCOL.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/docs/AGENT_OPERATING_PROTOCOL.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/docs/AGENT_OPERATING_PROTOCOL.md)
- [`docs/ORCA.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/docs/ORCA.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/docs/ORCA.md)
- [`.michelslab/task-claims.json`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/.michelslab/task-claims.json) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/.michelslab/task-claims.json)
- [`.michelslab/task-handoffs.json`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/.michelslab/task-handoffs.json) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/.michelslab/task-handoffs.json)
