# FoamLens — Operación Granada aplicada a FoamLens

**Source 03/07 · v2.0 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Secuencia obligatoria para una Granada extensa
Una sola invocación activa normalmente 3–6 entregables sustanciales relacionados o un flujo completo de alto impacto. No son 3–6 PR obligatorios. No terminar por cumplir un número de minutos, una primera corrección o un diagnóstico. Priorizar P0, convergencia, código utilizable y aceptación. La amplitud no permite pisar trabajo ajeno ni inventar ejecución en segundo plano.

1. Antes de escribir, identificar el objetivo y ámbito autorizado; leer AGENTS y protocolo vigente del maestro, contrato hijo, bitácora, progreso y fuentes que poseen el comportamiento. Consultar HEAD, issues sin contar PR, PR abiertos/drafts/apilados, claims, checks y releases. Registrar base y gates. Explicar el cambio y anunciar avance global con hitos verificados; si falta denominador, `baseline_pending` y `null`.
2. Revisar cada PR por su diff y dependencias. Si hay más de 12 PR totales, más de 8 PR de implementación o más de 3 frentes funcionales, FREEZE de frentes nuevos no críticos. Priorizar fallos P0/CI, integración y saneamiento. No contar cierre administrativo como avance funcional. Excepciones justificadas: P0, reparación que desbloquea PR existente o mandato explícito imposible en frentes actuales.
3. Reservar paquetes independientes con claim y alcance de archivos. Reusar infraestructura y pruebas. Implementar, reproducir fallo y añadir regresión negativa. Mientras CI externo está en cola, avanzar otro paquete elegible no solapado; consultar resultados reales cuando estén disponibles en sesión. Si dos intentos equivalentes no producen progreso, cambiar estrategia, guardar evidencia y punto de reentrada, pasar a un frente seguro.
4. Integrar solo con checks aplicables del SHA exacto y base vigente. Si la base cambió, reconciliar sin sobrescribir trabajo ajeno y revalidar el delta. Para cerrar un histórico sin merge, demostrar ausencia de delta único o decisión del dueño, identificar sucesor, SHA, run y pendientes; preservar ramas, evidencia y comentarios. No cerrar issue por tener un documento o un test en cola.
5. Cerrar únicamente en corte natural, objetivo cumplido, trabajo seguro agotado o límite real de acceso/herramientas. Informar cuál. No ofrecer una nueva orden Granada como sustituto de ejecutar lo que ya se autorizó. No prometer actividad del chat tras el turno.

## Progreso y sincronización
Medir la ruta finita en hitos de aceptación verificables (no líneas ni esfuerzo); no reducir denominador ni subir porcentajes por CI en cola, merges sin evidencia requerida o documentos. Informar antes→después, X/Y, fase y pendientes. Cada Granada actualiza `.michelslab/project-progress.json`, `docs/PROJECT_PROGRESS.md`, bitácora propia, README cuando corresponda, y ambos `reports/project-progress.json` y `reports/PROJECT_PROGRESS.md` en el maestro. Verificar commit real del master main; si falla, `MASTER_SYNC_BLOCKED` con SHA, razón y reentrada. El maestro conserva resúmenes, el hijo evidencia detallada. No editar informes de otro producto ni pisar actualizaciones concurrentes.

## Decisión de cierre
| Estado | Acción |
|---|---|
| CI rojo | Leer job exacto, reparar causa, preservar cobertura y probar otra vez. |
| CI en curso | Continuar frente independiente autorizado; no presentar PASS. |
| Claim activo ajeno | No intervenir, escoger otra tarea; informar colisión. |
| Claim stale | Comprobar proceso, rama, diff y handoff antes de recuperar. |
| PR listo | Validar propietario, base, SHA y gates antes de integrar. |
| Gate físico/proveedor pendiente | Mantener pendiente; no simular aceptación ni ejecutar contra datos reales sin autorización. |
| No hay más trabajo seguro | Cerrar con evidencia, bloqueo y reentrada. |

Cierre de chat: paquetes funcionales, pruebas y SHAs, integración, publicación real o ninguna, aceptación física separada, inventario antes/después, claims, pendientes, progreso central comprobado o bloqueo y decisiones no solicitadas. Una respuesta clara con enlaces, no decenas de informes inconexos.

## Paquetes de convergencia propios
- Field/fotos: confirmar selección independiente por panel, controles visibles, snapshots HD de panel correcto, overlays opcionales y render real de Setup/Portable. Reusar export y renderer existentes, no duplicar motores. Si la tesis necesita imágenes primero, mantener alcance y no bloquear por ampliaciones científicas ajenas al export.
- Datos/tiempo: parser, cache, alineación, exactitud numérica, export y provenance como flujo completo. Probar clocks distintos, faltantes, cancelación, tiempos muy próximos, malla cambiante y gran volumen; no interpretar comparabilidad física sin evidencia.
- CAD/mesh: validar superficie, partes, unidades, topología, staging nativo y `checkMesh`; separar el trabajo experimental de snappy y mallas no conformes. No rebajar calidad para obtener verde. Si un subbloque nativo falla, extraer delta independiente solo con evidencia, preservar rama original y gates.
- Empaquetado: compilar original, revisar imágenes, actualizar, instalar/portable y release estable; no publicar CAD experimental solo porque export funciona.

Medición global de la app no equivale a avance de la tesis ni del V2. Al corte del log consultado el indicador era 8/15; revalidar JSON actual. La aceptación física del dueño, conservación de energía, equivalencia CFD/experimental y capacidad de carga grande solo se certifican con su evidencia. En cada sesión comprobar si las correcciones de PR ya fueron integradas; evitar rehacer #210 o #401 por un handoff viejo.

## Referencias de verificación — repo dueño

- [`AGENTS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/AGENTS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/AGENTS.md)
- [`.michelslab/GRANADA.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/.michelslab/GRANADA.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/.michelslab/GRANADA.md)
- [`docs/PROJECT_PROGRESS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/PROJECT_PROGRESS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/PROJECT_PROGRESS.md)
- [`docs/GIT_AUDIT_LOG.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GIT_AUDIT_LOG.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GIT_AUDIT_LOG.md)

## Referencias — Main Repo

- [`AGENTS.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/AGENTS.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/AGENTS.md)
- [`.michelslab/GRANADA.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/.michelslab/GRANADA.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/.michelslab/GRANADA.md)
- [`standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md)
- [`standards/OPERACION_GRANADA_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/OPERACION_GRANADA_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/OPERACION_GRANADA_STANDARD.md)
- [`standards/PROJECT_PROGRESS_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/PROJECT_PROGRESS_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/PROJECT_PROGRESS_STANDARD.md)
- [`decisions/2026-11-27_GRANADA_EXTENSA_UNIVERSAL.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/decisions/2026-11-27_GRANADA_EXTENSA_UNIVERSAL.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/decisions/2026-11-27_GRANADA_EXTENSA_UNIVERSAL.md)
