## Owner rule 2026-12-12 — physical/visual review is POST-release only

For FoamLens and **every** Michel's Lab application, Michel's physical, device, visual, or real-case personal approval **must never block an otherwise fully validated official stable release**. It takes place after publication and is tracked as `PENDING POST-RELEASE OWNER REVIEW`, not a pre-publication release gate. Perform and record all applicable **automated exact-artifact** CI, real Windows Setup/Portable installation/launch/render, reproducible OpenFOAM fixtures, source provenance, security, native/regression, checksums and distribution QA before publication; never substitute mocks for required automated native evidence, bypass CI failures, invent scientific PASS, or release without the applicable standing owner authorization. When private B14/C14 cases or Michel's own hardware are unavailable, record post-release owner validation separately instead of requiring him to intervene before release. Source: [Main Repo AGENTS.md](https://github.com/michels-lab/Michel-Software-Standards/blob/main/AGENTS.md) and [RELEASE_PROTOCOL.md](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/RELEASE_PROTOCOL.md).

## FoamLens — regla de convergencia GRANADA (2026-10-26)

**Prioridad inmediata: CERRAR/INTEGRAR antes de crear.** Se detectaron 65 PR abiertos (64 drafts) y 20 issues reales abiertos al inicio del saneamiento. Los PR históricos de tests/doc no son 65 arreglos distintos. Aplicar en cada nuevo `op granada` el protocolo maestro actualizado: [reconciliación de backlog](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md).

1. Consultar GitHub en vivo, contar issues **sin PR**, PR abiertos/draft/apilados, fallos CI y SHA. Revisar la prueba Windows de G39 #259 que falló `Test Review case identity binding` antes de integrar; no declarar verde usando su QuickCup exitoso.
2. **FREEZE para funciones nuevas mientras haya más de 12 PR abiertos** salvo P0 de seguridad, parche a un dueño existente o excepción explícita del propietario. Prioridad: corregir CI rojo; integración de ramas validadas; archivar PR QA puramente históricos con evidencia; limpiar estado de issues; reducir stacks sin perder implementaciones científicas únicas.
3. Máximo tres líneas de implementación activas y ocho PR de implementación como objetivo. No crear otra rama por etapa de test; consolidar QA en el **único** PR vigente de su familia. Nunca usar el límite como excusa para cerrar features valiosas no integradas.
4. Antes de cerrar un draft, verificar **su diff** y base: si solo contiene workflow/doc de prueba histórica, se permite cerrarlo con comentario que cita sucesor/CI y deja la rama intacta; si contiene código/fixture reusable único, mantener y planificar integración. No borrar branches ni marcar issue funcional solucionado porque cerró una prueba.
5. El propietario espera números **antes/después**, links a las fusiones/cierres, fallos exactos, bloqueos, y un próximo paso verificable. Ninguna versión nueva hasta que #238 y QA completa real pasen. La medición científica, recalescencia, geometría y rendimiento experimental no se infieren de CI sintético.

**Handoff de saneamiento:** Los 6 PR QA históricos #207, #217, #220, #222, #224, #227 se cerraron sin fusionar el 26-oct-2026 tras comprobar que sólo cambiaban el workflow G177 B13 y una bitácora histórica; se conservan ramas, commits y comentarios. El sucesor de pruebas nativas es #257 (QuickCup B13 seis intentos en Windows, run 40394191015 aprobado); #230 Play y #238 gate siguen ABIERTOS. No confundir el cierre de esos 6 con aceptación de release ni borrado de su historia. Recálcular estado en vivo en la próxima invocación.

## GRANADA AMBICIOSA — ampliación del propietario (2026-10-20)

**Obligatorio para este repo y sus Developer Twins:** cada invocación GRANADA debe perseguir un macro-bloque de alto impacto y **varios entregables funcionales y comprobables** (normalmente 3–6 paquetes sustanciales relacionados, si son compatibles), en vez de un micro-PR aislado. Cubrir comportamiento completo, errores/recuperación, persistencia, UI y pruebas de integración donde corresponda. Si un elemento está bloqueado/ocupado, apartarlo con issue/PR/SHA y continuar con el siguiente independiente sin invadir sus archivos. Aceptación física, CI, merge y publicación son hitos distintos. Nunca fabricar datos, hacer clics inseguros ni publicar un release implícitamente.

[Contrato vigente en el repositorio maestro](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/OPERACION_GRANADA_STANDARD.md). No eliminar otros pendientes ni cambiar las prioridades originales del propietario.

# GRANADA — continuidad sin interferencias

**Regla permanente de Michel's Lab.** Comando del propietario: **GRANADA**.

Si un bloque de desarrollo sigue incompleto, en pruebas, bloqueado por autenticación/hardware/release, o en manos de otra rama, PR o agente: **dejar constancia real** (issue/PR/SHA, áreas ocupadas, pruebas faltantes, responsable y punto de reentrada) y **pasar al siguiente bloque grande que sea independiente**. No rehacer el anterior, no borrar pendientes, no pisar cambios de otro equipo, no simular validaciones ni dejar procesos supuestamente trabajando en segundo plano.

Contrato maestro: [GRANADA Continuous Block Protocol](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md).

En **michels-lab/FoamLens**:
- Contexto: FoamLens; CAD/Field PRs active; do not touch their files.
- Bitácora/fuente local: `docs/GIT_AUDIT_LOG.md`; issues y PRs activos tienen prioridad sobre una descripción antigua.
- Antes de empezar, comprobar HEAD, estado, PRs, claims, riesgos P0, archivos de propiedad y CI. Un trabajo bloqueado NO se considera completo; solo se aparca de manera reversible y documentada.
- Elegir un bloque diferente ya identificado por usuario o backlog existente, con límites de archivos y pruebas claros. Si hay colisión, cambiar de bloque.
- Ejecutar código y pruebas aplicables, registrar commit/resultado exacto, actualizar bitácora y master cuando corresponda; conservar estado y datos históricos.
- **Orden del propietario (2026-10-21): GRANADA SÍ puede publicar el siguiente release DEFINITIVO y ESTABLE de la app objetivo, sin pedir nueva autorización, cuando pasen todos los gates del producto** (CI exacto, integración, instalación/runtime real, pruebas científicas/cuenta cuando aplique, firma, SHA-256, versión, updater y distribución multiplataforma). No RC/beta/prerelease, otro producto, merge sin QA, alteración de credenciales/datos ni acciones inciertas en Instagram.
- En repos de distribución GRANADA solo puede publicar el release final **del producto origen objetivo** después de validar sus gates y la procedencia de todos los assets. En repos de investigación sin software distribuible, GRANADA no debe inventar una app ni un release. Mantener QA/herramientas/manuales como tareas independientes.

**Estados diferentes:** pendiente → implementado → pruebas superadas → integrado → publicado → validado por el usuario. No presentar una fase como otra.

**Punto de reentrada:** cualquier bloque aparcado conserva en el issue/bitácora su último paso seguro, SHA, dependencias y comprobaciones necesarias. Al siguiente comando **granada**, volver a buscar el siguiente bloque disponible que no interfiera.

## Cambio del propietario — 2026-10-20: GRANADA GRANDE

**Este repositorio hereda inmediatamente la escala obligatoria** del estándar maestro [GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md#escala-obligatoria-desde-2026-10-20--granada-grande).

- Priorizar **un paquete amplio y funcional**, normalmente 3 entregables sustanciales relacionados (flujo completo, casos límite, persistencia o seguridad, pruebas de regresión y evidencia), no un mini-PR, una prueba suelta o solamente documentación. Un único P0 grande puede bastar; no inventar relleno.
- Revisar issues/PR/HEAD/claims antes de actuar; **la ambición no permite pisar trabajo de otros**, mezclar estados de usuario, arriesgar datos, reactivar plataformas pausadas ni publicar sin autorización (incluida la nueva autorización condicional GRANADA del producto objetivo tras aprobar todos los gates). Sustituir subpartes bloqueadas por otras independientes.
- Cada bloque debe dejar **código/capacidad real y QA ejecutada cuando sea posible**, con estado A/B/C, SHAs, resultados y próximos gates. Un plan o una bitácora **no es un bloque funcional completado**.
- En repositorios de distribución, GRANADA GRANDE se traduce a paquetes de controles de integridad/procedencia/documentación o pruebas no destructivas; solo publicar una versión/release final con GRANADA cuando se trate del producto objetivo, todos los gates pasen y la distribución oficial esté verificada; nunca RC ni publicación autónoma.
- Mantener las bitácoras locales, los límites de cada producto y su punto de reentrada; al siguiente “operación granada”, empezar con el paquete sustancial seguro de mayor impacto.


## Mandato permanente del propietario — escalabilidad (2026-11-27)

Aplicar en cada GRANADA el contrato de escalabilidad de [AGENTS.md](../AGENTS.md#owner-mandate--scalable-scientific-processing-2026-11-27): procesamiento por bloques y memoria/disco disponibles, sin límites arbitrarios como restricciones científicas. Los límites operativos temporales serán explícitos, configurables y con recuperación; nunca recortar silenciosamente datos/exportaciones. Priorizar esta arquitectura en toda implementación nueva sin declarar benchmarks o capacidades no verificadas.
