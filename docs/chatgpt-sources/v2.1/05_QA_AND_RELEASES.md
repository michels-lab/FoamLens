# FoamLens — QA científica, Windows y publicación

**Source 05/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Puertas no intercambiables
| Puerta | Evidencia exigida |
|---|---|
| SOURCE | Regresión de la lógica real, no solo búsqueda de strings. |
| BUILD | Artefacto producido, versión y arquitectura. |
| LAUNCH | Ejecutar exactamente el artefacto que se pretende distribuir. |
| RENDER | Capturas reales de Home/About y superficies afectadas, viewport, SHA y digest. |
| VISUAL REVIEW | Revisión explícita de las capturas; no inferir aprobación del dueño. |
| FUNCTIONAL/DEVICE | Comportamiento interactivo y equipo/proveedor real cuando aplique. |
| INTEGRATION | Merge y CI aplicable del SHA/base vigentes. |
| RELEASE | Tag final, assets, checksums, provenance, canal y descarga independiente. |

Causa raíz y brecha de detección obligatorias en fallos repetidos; añadir test negativo capaz de detectar defecto previo y conservar cobertura. No saltar checks ni rebajar umbrales sin justificación y autorización aplicable. CI verde de otra rama, screenshots antiguos y mocks no certifican ejecución nativa. Reportar restricciones de herramienta de forma honesta.

Solo release estable definitivo. Granada de esta app da autoridad condicional según mandato maestro del 21-oct-2026, si todos los gates aplicables y holds vigentes lo permiten. Una orden consumida o una reserva de versión no autoriza otra publicación. No RC, beta/prerelease ni previews públicos como sustituto. Artefactos internos no son releases. El dueño prueba la estable oficial después de publicar según su decisión; no pedir aprobación visual previa por rutina. Captura y revisión automatizada aplicable siguen obligatorias; aceptación del dueño y gates externos realmente exigidos permanecen distintos. Para Windows, Setup normal y Portable explícito, comprobar instalación/ejecución/desinstalación aislada y actualización sin perder datos; verificar SHA-256 vinculado a asset y origen oficial. Authenticode solo si existe certificado configurado y se verificó, checksum no equivale a firma. Después de publicar verificar tag, activos, versiones y canal real; si falta gate, no publicar y continuar trabajo seguro.

Los reportes File Steward distinguen existencia, antigüedad y SHA auditado por ejecución exitosa; no demuestran calidad funcional. Proteger secretos y datos en todos los fixtures, informes y logs. No mutar cuentas, producción o infraestructura externa sin autorización.

## Matriz específica de aceptación
| Cambio | Pruebas existentes a revisar | Caso negativo / evidencia |
|---|---|---|
| Caso/region/mesh | `desktop/tests/generic-case-identity.test.cjs`, `decomposed-field-view.test.cjs`, `dynamic-mesh.test.cjs` | caso incompleto, región arbitraria, asociación distinta, malla cambia; no falsos campos. |
| Field/perfiles | `field-multiregion-views.test.cjs`, `field-multiview-ux.test.cjs`, `field-multiview-profile-csv.test.cjs`, `field-single-case-view-a-only.test.cjs` | B/C/D independientes, selector incluye no listo, A inicial correcto; comprobar cámara/Play a escala real. |
| Tiempo | `temporal-alignment.test.cjs`, `timeseries-provenance.test.cjs`, `profile-time-index.test.cjs`, `native-field-streaming.test.cjs` | reloj cercano pero distinto, soporte fuera de rango, bytes stale, cancelación; nativo vs interpolado. |
| Energía/fase | `energy-audit.test.cjs`, `multiregion-energy-conservation.spec.cjs`, `solidification-front-3d.spec.cjs`, `solidification-front-role-window.spec.cjs` | signo, dimensiones, particiones, alpha desconocido, ausencia de soporte, no sumar interfaz sin coser. |
| CAD/malla | `cad-blockmesh-designer.test.cjs`, `cad-openfoam-staging.test.cjs`, `mesh-quality-audit.test.cjs`, `checkmesh-multipanel-collision.spec.cjs` | topología, unidades, interfaz, geometría degenerada; `checkMesh` real según edición. |
| Export | `reproducible-export.test.cjs`, `findings-export.test.cjs`, `granada-177-g6-export-preflight.spec.cjs` | null ≠ 0, escala/tiempo/ejes independientes, alta resolución, CSV y provenance, no truncar. |
| Restauración | `session-persistence.test.cjs` | respuesta async stale no sobrescribe nuevo estado. |
| Windows | `build-foamlens-desktop.yml`, `granada-official-windows-upgrade.yml`, `audit-published-foamlens.yml` | Setup/Portable real, perfil, actualización, versión y assets oficiales. |

Las pruebas de tabla existen en el árbol de referencia; confirmar workflow actual y alcance de ejecución. G5 visual: usar captura real de versión exacta, múltiples workspaces y tamaños, no manipular imágenes ni mockear geometría para pasar. GPU: separar inventario de hardware, proceso, memoria, software renderer y carga real; no atribuir aceleración a nombre del adaptador. Probar Play repetido y ancho compacto/laptop/DPI reales; no validar solo HTML. Verificar origen del asset exacto con UpdateAssetIntegrity y hash asociado, no aceptar un digest cualquiera.

## Rigor científico
Antes de sumar energía o flujo, verificar dimensiones, unidades, signo, normal, volumen/área, tiempo de muestra, balance de regiones y límites de cobertura. Para frentes y residence/dwell distinguir proxy y cálculo real; centroides no certifican velocidad. Comparar 2D/3D mediante observables equivalentes definidos por el dueño, no declarar equivalencia geométrica. No extrapolar ni interpolar sin mostrar método/soporte. En curvas de termopar, validar coordenadas, tiempo físico, fuentes y derivación, preservar registros medidos. Criterios de calidad de snappy no se relajan para pasar CI; no certificar malla de plan visual. Fixtures y casos de prueba no son resultados experimentales nuevos. La publicación de software no sustituye validación científica de una tesis.

Canal oficial FoamLens GitHub Releases: `FoamLens-Setup-vX.Y.Z.exe`, `FoamLens-Portable-vX.Y.Z.exe` y sidecars. No modificar tag anterior ni usar Store/MSIX como prueba del instalador GitHub. No desarrollar ni publicar Developer Edition, cancelada globalmente. Si no existe firma Authenticode, reportar SmartScreen posible, no afirmar publisher firmado.

## Referencias de verificación — repo dueño

- [`docs/GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_G38_SCIENTIFIC_EXPORT_INTEGRITY_2026-10-26.md)
- [`docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_G15_UPDATER_RELEASE_ASSET_INTEGRITY_2026-10-22.md)
- [`docs/GRANADA_EXACT_EQUIVALENT_OBSERVABLES_2026-12-08.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_EXACT_EQUIVALENT_OBSERVABLES_2026-12-08.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_EXACT_EQUIVALENT_OBSERVABLES_2026-12-08.md)
- [`.github/workflows/build-foamlens-desktop.yml`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/.github/workflows/build-foamlens-desktop.yml) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/.github/workflows/build-foamlens-desktop.yml)
- [`.github/workflows/audit-published-foamlens.yml`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/.github/workflows/audit-published-foamlens.yml) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/.github/workflows/audit-published-foamlens.yml)
- [`docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md)

## Referencias — Main Repo

- [`standards/RELEASE_PROTOCOL.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/RELEASE_PROTOCOL.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/RELEASE_PROTOCOL.md)
- [`standards/RENDERED_UI_RELEASE_GATE.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/RENDERED_UI_RELEASE_GATE.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/RENDERED_UI_RELEASE_GATE.md)
- [`standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md)
- [`standards/RELEASE_INTEGRITY_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/RELEASE_INTEGRITY_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/RELEASE_INTEGRITY_STANDARD.md)
