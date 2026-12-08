# FoamLens — Lecciones históricas y regresiones

**Source 06/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

Los casos siguientes son evidencia histórica, no un inventario de bugs abiertos. Confirmar estado vigente y prueba de publicación antes de decir que reaparecen o están corregidos.

| Caso documentado | Causa/lección | Prevención y aceptación |
|---|---|---|
| Field Play G16 | CSS de modo compacto G7 podía ganar por orden de inserción en ancho laptop; dos Portable pasaron pero Installed falló. | Probar ancho, DPI, múltiples reinicios y versión instalada, especificidad/control real; no bajar criterio de tamaño. |
| Export G38 | `Number(null/''/false)` fabricaba ceros físicos; sumas/cuadrados extremos desbordaban; metadata CSV con newline podía crear filas. | Parser finito explícito, cero medido válido, estadísticas escaladas, metadata saneada y JSON provenance, faltante vacío. |
| G15 updater | Se aceptaba primer hash de 64 hex aunque correspondiera a otro filename. | Bind exacto asset, tag, nombre, host y digest; rechazar comentarios, rutas alternas y entradas extra. SHA no firma. |
| G63 sesión | Callback viejo de Field podía reponer Data de snapshot previo después de navegar. | Generación de restore y modo actual; tests de dos restores fuera de orden y navegación durante promesa. |
| Comparación #401 | Epsilon podía colapsar tiempos físicamente distintos, límite de 100000 y estadísticas frágiles. | Merge de clocks ordenados, soporte nativo/interpolado, 120001 knots de regresión, presupuesto explícito; no prometer disk spill ya implementado. |
| #400 cache/parser | Prueba literal antigua no contempló argumento opcional fresh; cache necesita distinguir contenido cambiado con mtime/tamaño igual. | Cambiar assertion solo con semántica equivalente y retener negativos de parser/invalidation/cancelación; mock no runtime nativo. |
| CAD #386 | Concavidad/determinante de refinamiento estricto no aprobados. | Mantener rama experimental; extraer solo delta independiente verificado, no rebajar umbrales, no inventar malla conforme. |
| #370 selección B/C/D | Caso importado podía desaparecer de selector si no listo para 3D. | Listar todos con razón de no disponibilidad y recuperar A renderizable sin modificar datos. |

## Método de investigación ante fallo del dueño
Capturar versión instalada oficial, plataforma, viewport/DPI, casos, panel, región, campo, tiempo y pasos; no pedir caso privado completo si basta metadata redacted. Identificar origen fuente vs host vs bundle vs estado persistido vs fixture. Reproducir con mínimo dataset válido y luego caso real autorizado cuando aplique; conservar datos originales. Añadir negativo que habría fallado antes, probar interacción completa, validar exact-head y artefacto instalado. Para científicas, reportar dato medido, derivación, unidad, cobertura y límites; no convertir falta de datos a 0. Si test falla por harness, demostrar que el criterio de producto se conserva. Si se necesita otro entorno, declarar gate pendiente. Documentar en log local y promover solo regla reusable al maestro.

No confundir hallazgo en un branch con reparación en estable. G16 mostró que Portable y Setup pueden divergir; G38 que una figura bonita puede esconder resultados inválidos. Estas lecciones son motivos para pruebas sustantivas, no para acumular auditorías repetidas. El test debe proteger el resultado que Michel necesita, especialmente la calidad de figuras y la capacidad de comparar casos.

## Referencias de verificación — repo dueño

- [`docs/GRANADA_G16_INSTALLED_PLAY_CASCADE_2026-10-22.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_G16_INSTALLED_PLAY_CASCADE_2026-10-22.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_G16_INSTALLED_PLAY_CASCADE_2026-10-22.md)
- [`docs/GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md)
- [`docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md)
- [`docs/GRANADA_G63_SESSION_STALE_REPLAY_2026-10-30.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_G63_SESSION_STALE_REPLAY_2026-10-30.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_G63_SESSION_STALE_REPLAY_2026-10-30.md)
- [`docs/GRANADA_EXACT_EQUIVALENT_OBSERVABLES_2026-12-08.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_EXACT_EQUIVALENT_OBSERVABLES_2026-12-08.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_EXACT_EQUIVALENT_OBSERVABLES_2026-12-08.md)
- [`docs/PROJECT_PROGRESS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/PROJECT_PROGRESS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/PROJECT_PROGRESS.md)
- [`README.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/README.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/README.md)

## Referencias — Main Repo

- [`standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md)

## Prevención de contradicciones de autoridad

**Corrección v2.1 (8-dic-2026):** regla 21 de GLOBAL_RULES.md, decisión del 12-nov-2026: todas las Developer Editions/Twins están canceladas. No planificar, implementar, construir, probar, publicar ni mantener una app/flavor Developer separado. No es gate de release ni tarea Granada. QA, diagnóstico y logging normales del producto siguen permitidos. Conservar código, datos e historia; no eliminar nada para imponer la cancelación. [Autoridad vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/GLOBAL_RULES.md). El requisito anterior no puede reaparecer por copiar AGENTS antiguo, referencias de CI o una ficha histórica. Verificar fecha, alcance y texto de la decisión más reciente antes de usar instrucciones.
