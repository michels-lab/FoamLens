# Bitácora de análisis de Claude — FoamLens

- **Fecha:** 2026-12-07 (UTC-06:00)
- **Autor del análisis:** Claude Sonnet 5.5 (sesión de Claude Code)
- **Commit analizado:** `a81c411f49df06f9375e83bce9b3fbdadba938df` (`main`, clon superficial de 1 commit)
- **Versión en el csproj:** 1.8.25 (`desktop/src/FoamLensDesktop/FoamLensDesktop.csproj:13`)
- **Tipo de documento:** análisis estático de solo lectura. No se compiló, no se ejecutó ninguna prueba y no se abrió la aplicación.

> Esta bitácora **no** cierra pendientes ni prueba que algo funcione. Es una lista priorizada de mejoras con evidencia. Su lugar canónico para decisiones del producto sigue siendo `docs/GIT_AUDIT_LOG.md`; aquí se archiva únicamente el análisis de Claude para que otro asistente o el propietario pueda retomarlo.

## 1. Alcance y confianza

**Etiquetas:** `OBS` = observado directamente en el repo (comando o lectura); `INF` = inferido a partir de lo observado; `DESC` = desconocido, requiere verificación humana.

| Área | Cómo se revisó | Confianza |
|---|---|---|
| CI y workflows | Conteos con `grep`/`ls` re-ejecutados por mí (sección 7) y lectura de líneas concretas | Alta para los conteos, media para el diseño |
| Pruebas | Informe de un subagente con `grep`/`wc`; **no** re-verifiqué cada número | Media |
| Documentación y gobernanza | Informe de un subagente; verifiqué tamaños, `.gitignore`, ausencia de SECURITY.md y versión | Media-alta |
| Host C# (`Program.cs`, etc.) | Escaneos con `grep` y lectura de ~150 líneas (actualizador, puente WebView2, política de navegación). **No** leí los 6.415 líneas de `Program.cs` completos | Media-baja |
| Frontend JS/HTML | Escaneos con `grep` (innerHTML, workers, topes). **No** audité los parsers ni el renderizado 3D línea por línea | Baja |

Limitación real: el subagente de host C# y el de frontend se cortaron por el límite de uso de la cuenta (error 429, "5-hour limit") antes de entregar informe. Esas dos áreas quedan **parcialmente cubiertas** y se recomienda una segunda pasada (sección 9).

## 2. Resumen ejecutivo

FoamLens tiene una base técnica seria: el actualizador falla de forma cerrada, la política de navegación externa es estricta, hay más de 120 pruebas y una cadena de publicación con comprobaciones de integridad. Los problemas principales no están en la idea del producto sino en **tres cosas que lo frenan**:

1. **Seguridad de la cadena de publicación.** El actualizador verifica SHA-256 pero no la firma del instalador; el checksum viaja en el mismo release que el binario. Ninguna acción de GitHub Actions está fijada por SHA y 16 workflows no declaran `permissions`.
2. **Las pruebas prueban texto, no comportamiento, en puntos críticos.** Hay pruebas que solo buscan cadenas dentro de `Program.cs`, y no hay casos OpenFOAM reales (fixtures) para los parsers científicos.
3. **Exceso de proceso y monolitos.** 67 workflows, un `Program.cs` de 6.415 líneas, un `index.html` de ~10.000 líneas duplicado en dos copias, un README con cuatro versiones llamadas "latest" y un log de auditoría de 5.901 líneas.

Además hay una tensión explícita con el mandato del propietario del 2026-11-27 (procesamiento escalable sin topes fijos): el código C# aún tiene topes fijos de 200.000 celdas, 300.000 triángulos y 16–64 MiB (sección 4).

## 3. Mejoras priorizadas

Prioridad: **P0** = hacer primero (riesgo o contradicción con contrato propio), **P1** = alto valor, **P2** = valor medio / planificable. Esfuerzo: S (horas), M (1–3 días), L (semanas).

| ID | Prioridad | Esfuerzo | Mejora |
|---|---|---|---|
| R1 | P0 | M | Verificar firma Authenticode del instalador antes de ejecutarlo |
| C2 | P0 | S | `permissions: contents: read` por defecto en los 67 workflows; escritura solo en el job de release |
| C1 | P0 | S | Fijar todas las acciones por SHA y activar Dependabot para `github-actions` |
| D1 | P0 | S | Corregir el README: una sola línea "Latest stable" |
| T1 | P1 | M | Reemplazar pruebas de texto sobre `Program.cs` por pruebas ejecutables |
| T2 | P1 | M | Añadir fixtures OpenFOAM pequeños con resultados dorados |
| S1 | P1 | M | Reducir los topes fijos del host C# (alineación con el mandato 2026-11-27) |
| G1 | P1 | M | Caso de muestra incluido + guía "primeros 10 minutos" |
| R2 | P1 | S | Endurecer el disparador de publicación (`release:` en mensaje de commit) |
| P1 | P1 | S | Dejar de commitear informes generados por el bot |
| P2 | P1 | L | Consolidar 67 workflows en ~15 con workflows reutilizables y matrices |
| H1 | P1 | M | Una sola fuente para `index.html` (raíz vs. desktop) |
| H5 | P1 | S | `SECURITY.md`, plantilla de bug para usuarios, `CONTRIBUTING.md` |
| G8 | P1 | S | Aclarar licencia de uso y añadir sección de privacidad |
| A1 | P1 | M | Partir `Program.cs` y convertir `OnWebMessageReceived` en un enrutador con validación |
| C3 | P2 | M | Acciones compuestas para el setup repetido; fijar versiones de choco/pip |
| C4 | P2 | S | Verificar huella de la clave GPG de OpenFOAM en CI |
| C5 | P2 | S | Un job `ci-gate` como único check requerido |
| T3 | P2 | M | Proyecto xUnit para el host C# |
| D3 | P2 | S | Archivar `GIT_AUDIT_LOG.md` por periodos; mantener un estado actual corto |
| H2 | P2 | S | Versión única (csproj) con check de CI contra README/CHANGELOG |
| H4 | P2 | S | `.gitignore` completo para .NET y Node |
| G2 | P2 | L | Benchmark de casos grandes publicado como artefacto |
| G3–G5 | P2 | M–L | Informe de importación, panel de salud, sesiones y export VTK |

## 4. Hallazgos detallados

### R1 — El actualizador no verifica la autenticidad del instalador (P0)

- **OBS:** `Program.cs:4204-4224` descarga el instalador y su `.sha256` desde el mismo release de GitHub, valida que el hash coincida y lanza el instalador con `Process.Start` (línea 4225).
- **OBS:** una búsqueda de `WinVerifyTrust|GetSignature|X509Certificate|Authenticode` en `desktop/src/FoamLensDesktop/*.cs` no devuelve nada.
- **OBS (positivo):** `UpdateAssetIntegrity.RequireOfficialReleaseAsset` y `RequireExactSha256` limitan el origen, el nombre y el tamaño (`Program.cs:4206-4217`); el checksum se limita a 64–4096 bytes (línea 4214).
- **Por qué importa:** quien pueda modificar el release modifica binario y checksum a la vez. Un hash junto al archivo protege contra corrupción, no contra manipulación.
- **Arreglo mínimo:** antes de `Process.Start`, comprobar con `WinVerifyTrust` (o comparar la huella del certificado con una constante fijada en el binario). Alternativa: firma separada (minisign/cosign) con clave pública embebida.
- **Aceptación:** el harness `tools/granada_g15_updater_harness` incluye un caso "hash válido pero instalador sin firma o con firma ajena" y el actualizador lo rechaza.
- **Nota:** AGENTS.md exige conservar "aprobación explícita y verificación SHA-256"; esta mejora **añade** una capa, no retira ninguna.

### C2 — Permisos de workflows (P0)

- **OBS:** 16 de 67 workflows no tienen bloque `permissions:` y caen al permiso por defecto del repositorio (`INF`: podría ser de escritura).
- **OBS:** `build-foamlens-desktop.yml:71-73` concede `contents: write` y `actions: write` a **todo** el workflow, aunque solo el job de release (alrededor de la línea 1169) necesita escribir.
- **Arreglo mínimo:** `permissions: contents: read` a nivel de workflow en todos; subir permisos únicamente en el job que publica. Añadir `actionlint` o `zizmor` en CI.
- **Aceptación:** `grep -L '^permissions:' .github/workflows/*.yml` no devuelve ningún archivo.

### C1 — Acciones sin fijar por SHA (P0)

- **OBS:** 255 usos de `uses:`, 0 fijados por SHA de 40 caracteres (verificado). Son acciones oficiales (`actions/checkout@v4`, `setup-node`, `setup-dotnet`, `setup-python`, `upload/download-artifact`), lo que limita el riesgo, pero el job de release tiene el certificado de firma.
- **Arreglo mínimo:** fijar por SHA con el tag en comentario; `.github/dependabot.yml` con ecosistema `github-actions`.
- **Aceptación:** `grep -hE 'uses:.*@v[0-9]' .github/workflows/*.yml` no devuelve nada.

### R2 — Disparador y manejo de la firma en el release (P1)

- **OBS:** `build-foamlens-desktop.yml:1118` y `:1169` publican si el push a `main` tiene un mensaje de commit que empieza por `release:`.
- **OBS:** la firma usa `http://timestamp.digicert.com` (líneas 897 y 927) y escribe `artifacts/signing.pfx` en disco; no vi un paso de borrado (`INF`, no leí todo el workflow).
- **Por qué importa:** un mensaje de commit no es una puerta de seguridad; y un PFX en el disco del runner debería borrarse con `if: always()`.
- **Arreglo mínimo:** publicar solo con tag o `workflow_dispatch`, usar un Environment `release` con revisores para los secretos, `https` en el sello de tiempo, borrar el PFX al final. A medio plazo, clave gestionada (Azure Trusted Signing o HSM).
- **Aceptación:** un push a `main` con `release:` en el mensaje no produce publicación.
- **Compatibilidad con AGENTS.md:** el contrato dice que **no** debe haber una puerta de aprobación humana previa a la publicación bajo Granada autorizada. Un Environment con revisores obligatorios chocaría con eso. Alternativa compatible: Environment **sin** revisores, solo para limitar qué ramas/tags acceden a los secretos. Decisión del propietario.

### T1 — Pruebas que solo leen texto (P1)

- **OBS (subagente):** las 126 pruebas de `desktop/tests` usan `readFileSync`; 11 son escaneos de texto puros (por ejemplo `auto-update`, `store-msix`, `windows-icon`, `version-consistency`); alrededor de 2.276 aserciones son `includes(`/`assert.match`.
- **OBS (subagente):** `desktop/tests/auto-update.test.cjs:14-30` comprueba que `Program.cs` contiene la cadena `SHA256.HashDataAsync(installerStream)`. Eso no demuestra que la verificación funcione.
- **Matiz:** 114 de 126 pruebas sí ejecutan código real con `vm`/`new Function`; el problema se concentra en las 11 de texto y en ~34 archivos con muchas más coincidencias de texto que aserciones de valor.
- **Arreglo mínimo:** correr `tools/granada_g15_updater_harness` (que llama a `UpdateAssetIntegrity.RequireExactSha256` de verdad) como paso obligatorio de CI y retirar el escaneo de texto equivalente.
- **Aceptación:** invertir la comparación de hash en `Program.cs:4221` hace fallar CI.
- **Alineación con AGENTS.md:** su punto 2 ("Same-failure regression") pide pruebas negativas que fallen con el comportamiento roto; una prueba de cadena no lo cumple.

### T2 — Sin fixtures OpenFOAM reales (P1)

- **OBS (subagente):** `desktop/tests` no tiene directorio de fixtures; los parsers se prueban con cadenas en línea y extrayendo código del `index.html` entre marcadores (`incremental-field-parser.test.cjs:7-14`).
- **INF:** no hay prueba de topología owner/neighbour, asociación cara→celda ni comparación numérica contra referencia, salvo la comparación con VTK en el job de Linux.
- **Arreglo mínimo:** 3–5 casos pequeños commiteados (ASCII, binario, descompuesto, multirregión; <2 MB en total) con JSON dorado, más propiedades invariantes (conteo de caras, suma de áreas de frontera). Extraer los parsers a módulos con `module.exports` para sustituir el corte por marcadores.
- **Aceptación:** un cambio que lea mal `nonuniform List<scalar>` o el orden owner/neighbour hace fallar una prueba dorada.
- **Restricción:** AGENTS.md prohíbe commitear datos de investigación ajenos; los fixtures deben ser sintéticos.

### S1 — Topes fijos frente al mandato de escalabilidad (P1)

- **OBS:** `NativeCartesianMesh.cs:11` `MaxCells = 200000` (línea 41 lanza error); `NativeCadOcctConverter.cs:17-20` `MaxCadBytes`/`MaxStlBytes` 16 MiB, `MaxTriangles = 300000`, `MaxRegions = 24`; `NativeCaseCatalog.cs:12` `MaxItems = 500_000`, `MaxBytes = 64 MiB`; `NativeTemporalCache.cs:18-20` 64 MiB de origen, 32 MiB de carga útil, 2 GiB de caché; `NativeCheckMeshFileHash.cs:11` 24 MiB.
- **OBS:** el frontend tiene submuestreos con tope (`taDownsampleGrid maxPoints=2000`, `vdAlignCoordinates maxPoints=3000`, `eoSampleGrid` y `mecTimeGrid` 20.000), que pueden ser vistas previas legítimas.
- **Contexto:** AGENTS.md (mandato 2026-11-27) pide no imponer topes fijos como restricción científica; permite límites si se identifican como salvaguardas **temporales y configurables**, justificadas por mediciones y con guía de recuperación. Además `docs/GRANADA_CELL_BUDGET_2026-11-27.md` existe y no lo analicé a fondo.
- **Arreglo mínimo:** (a) mover cada tope a una configuración con nombre y comentario "salvaguarda operativa, no límite científico", (b) el mensaje de error debe indicar cómo proceder (por ejemplo "muestreo", "trocear", "ampliar en Configuración"), (c) separar vista previa de resultado científico completo.
- **Aceptación:** ningún `const` numérico de tamaño sin etiqueta de salvaguarda; ningún truncamiento silencioso.
- **DESC:** no sé cuáles de estos topes son realmente bloqueantes para los casos del propietario; hay que medir con un caso grande (#117).

### A1 — Monolito `Program.cs` y puente WebView2 (P1)

- **OBS:** `Program.cs` tiene 6.415 líneas; el resto de archivos C# suman ~2.200. `OnWebMessageReceived` es `async void` (`Program.cs:4247`) y despacha por `switch` ~20 tipos de mensaje.
- **OBS (positivo):** el `try` del handler captura `requestId` para responder con error; `ExternalNavigationPolicy` solo permite https/http públicos y trata `foamlens.local` como interno (`ExternalNavigationPolicy.cs:16-53`); `OpenExternal` reaplica esa política como "última defensa" (`Program.cs:6257-6269`).
- **OBS:** 32 bloques `catch {}` vacíos en `Program.cs` (grep de `catch ... { }`), por ejemplo `:1052-1053`, `:6280`; algunos son legítimos (limpieza), otros pueden ocultar fallos reales.
- **OBS:** hay `.GetAwaiter().GetResult()` en `Program.cs:23-38` (autopruebas al inicio) y `:4478` (dentro del flujo de mensajes; no revisé el contexto).
- **INF:** no vi validación de esquema para cada tipo de mensaje; los handlers leen propiedades con `RequiredString`. No revisé que cada `readText`/`readSlice` restrinja la ruta a carpetas elegidas por el usuario.
- **Arreglo mínimo:** (1) extraer handlers a clases por dominio (`UpdateService`, `CadBridge`, `OpenFoamParsers`, `FolderService`), (2) tabla de mensajes → handler con validación de campos y de rutas, (3) registrar en el log cada `catch` que no sea de limpieza, (4) revisar el `GetAwaiter().GetResult()` de la línea 4478.
- **Aceptación:** ningún archivo C# mayor de ~1.500 líneas; prueba que envía un mensaje con ruta fuera de las carpetas permitidas y confirma el rechazo.
- **DESC:** requiere revisar `HandleReadTextAsync`, `HandleReadSliceAsync` y el resto de handlers, que no leí.

### H1 — Dos copias del frontend (P1)

- **OBS (subagente):** `index.html` raíz (1,36 MB) y `desktop/src/FoamLensDesktop/frontend/index.html` (774 KB) difieren desde la línea 7. Ambos sirven como "mismo producto".
- **INF:** riesgo de deriva; el README llama a la web "v51" y al escritorio "v1.8.25", con versionado independiente.
- **Arreglo mínimo:** generar el `index.html` web desde el del escritorio con un script, o un check de CI con lista permitida de diferencias.
- **Aceptación:** CI falla si las copias difieren fuera de la lista permitida.

### F1 — Frontend: monolito, `innerHTML` y orden por prefijo (P2, baja confianza)

- **OBS:** 64 módulos JS más `index.html` de 10.268 líneas; el orden de carga depende de prefijos en el nombre (`v14-z-…`, `v14-zz-…`, `v14-zy-…`). No hay empaquetado ni módulos ES.
- **OBS:** 99 usos de `innerHTML` en `index.html` y 46 módulos que lo usan; existe `esc()` (`index.html:7943`) con 89 usos. No hay `eval`; `new Function` solo aparece en pruebas. Hay un worker creado desde un `Blob` (`index.html:3318-3319`).
- **OBS:** mi búsqueda de interpolaciones con nombre/archivo/ruta sin `esc(` en plantillas `innerHTML` no devolvió coincidencias, pero el patrón era estrecho.
- **DESC:** no verifiqué si los nombres de archivo y de campos OpenFOAM se escapan en todos los 99 sitios. Es un riesgo real porque el contenido viene de carpetas de terceros.
- **Arreglo mínimo:** auditar los 99 `innerHTML` y sustituir los que reciban datos de archivos por `textContent` o `esc()`; añadir una prueba con un nombre de archivo `"><img src=x onerror=…>` que confirme que no se ejecuta nada.
- **Aceptación:** esa prueba pasa en web y escritorio.
- **Accesibilidad:** `lang="en"` en el `<html>` mientras la UI es bilingüe; 58 atributos `aria-` en un archivo de 10.000 líneas (`INF`: cobertura baja).

### C3 / C4 / C5 — Higiene de CI (P2)

- **C3 OBS:** 67 workflows, 5.902 líneas, 0 reutilizables, 52 sin `concurrency`, solo 6 mencionan `cache`; `choco install innosetup` y `pip install vtk`/`Pillow` sin versión fijada (subagente).
- **C4 OBS (subagente):** `cad-surface-fast.yml:114` instala la clave GPG de OpenFOAM con `curl | tee` sin comprobar huella.
- **C5 INF:** 58 workflows con filtros de rutas; con checks requeridos esto puede dejar PRs en "pendiente" o saltarse comprobaciones. No puedo ver la protección de ramas desde el repo.
- **Arreglo:** workflow reutilizable `_windows-build.yml` + matriz de sondas `granada-gNN`; acción compuesta para el setup; `concurrency` con `cancel-in-progress` en PRs; un job `ci-gate` como único check requerido.
- **Aceptación:** <~15 workflows y menos minutos de Windows por PR.
- **Cautela:** muchos workflows `granada-*` son evidencia histórica ligada a PRs; antes de borrar, comprobar cuáles referencia `docs/` o `tools/tests/test-suite-manifest`.

### D1 / D2 / D3 / D4 — Documentación (P0–P2)

- **D1 OBS (verificado):** `grep -c "latest published stable" README.md` devuelve **4** (líneas 19–22: v1.8.20, v1.8.19, v1.8.18, v1.8.17). La línea 16 dice que v1.8.25 es candidata y que la última estable verificada es v1.8.24; falta v1.8.22–v1.8.23. AGENTS.md (punto 4) exige que el README muestre la última estable correcta.
- **D2 OBS:** la primera línea del README es un banner de auditoría en español; las líneas 19–25 tienen ~1.000–1.200 caracteres cada una.
- **D3 OBS:** `docs/GIT_AUDIT_LOG.md` tiene 5.901 líneas; 121 archivos `.md` en `docs/`. El subagente informa que el auditor de gobernanza lo salta por tamaño (`large_docs_skipped: 1`).
- **D4 INF:** el estado de versión aparece duplicado en README, CHANGELOG, el log, `PROJECT_PROGRESS.md` y la hoja de ruta.
- **Arreglo mínimo:** README con descripción, descarga y guía rápida arriba, una línea "Última estable" que apunte a `releases/latest`, y el historial de versiones movido a CHANGELOG; archivar el log por mes; check de CI que compare README, CHANGELOG y csproj.
- **Aceptación:** `grep -c "latest published stable" README.md` ≤ 1; log activo ≤ 500 líneas.

### P1 / P3 — Informes generados y capa de agentes (P1–P2)

- **OBS (subagente):** `file-governance-audit.yml` hace commit y push de bots con `[skip ci]` en `main` (el único commit visible, `a81c411`, es de ese tipo) y mantiene `reports/file-governance/FILE_GOVERNANCE.json` (3.892 líneas) y `docs/audits/FILE_GOVERNANCE_LOG.md`.
- **INF:** historial ruidoso, carreras de push (el workflow reintenta 3 veces) y revisión humana más difícil.
- **Arreglo:** publicar el informe como artefacto o resumen del job; commitear solo si cambia algo relevante.
- **P3 OBS:** `AGENTS.md` tiene 297 líneas (~36 KB) y hay 5 archivos de rol en `.michelslab/agents/`, 3 en `.github/agents/`. **INF:** para un único propietario, el proceso se convierte en cuello de botella. Es una decisión de gobernanza del propietario; la señalo, no la cambio.

### H2 / H3 / H4 / H5 / H6 — Higiene del repo (P2)

- **H2 OBS:** la versión canónica está en el csproj (1.8.25) y `CHANGELOG.md` abre con v1.8.25; README y hoja de ruta se editan a mano. Falta un check automático.
- **H3 OBS (subagente):** `official-lockup.png` (526 KB) y `michel-duarte-avatar.jpg` (460 KB) en git. **Nota:** AGENTS.md declara el retrato **inmutable** ("no redimensionar, recomprimir ni reescribir"); **no** debe comprimirse. La recomendación del subagente de comprimirlos queda **descartada** por esa regla.
- **H4 OBS (verificado):** `.gitignore` tiene 5 líneas (`.DS_Store`, `Thumbs.db`, `*.swp`, `*.tmp`, `*.bak`); falta `bin/`, `obj/`, `node_modules/`, `dist/`, `*.log`.
- **H5 OBS (verificado):** no existen `SECURITY.md`, `CONTRIBUTING.md` ni `CODE_OF_CONDUCT.md`; la única plantilla de issues es `chatgpt-task.yml`. Una app que se autoactualiza y ejecuta instaladores debería tener canal privado de reporte de vulnerabilidades.
- **H6 OBS:** el README reconoce que los ejecutables directos no están firmados (SmartScreen); el canal MSIX (Store) existe. Indicar en la sección de instalación cuál es el recomendado.

### G1–G8 — Producto (INF, priorizado por mi criterio)

| ID | Prioridad | Idea | Evidencia | Aceptación medible |
|---|---|---|---|---|
| G1 | P1 | Caso de muestra sintético (<2 MB) y guía de 5 pasos con capturas | El README no tiene guía rápida ni capturas (subagente) | Un usuario nuevo ve un campo y una gráfica en ≤5 clics |
| G2 | P2 | Benchmark de casos grandes (#117) con p50/p95 y memoria como artefacto de CI | Hoja de ruta 10.1 y 10.2 marcadas como aplazadas (subagente); mandato 2026-11-27 | Umbral de regresión publicado por tamaño de caso |
| G3 | P2 | Informe de importación exportable (qué se detectó, qué se saltó y por qué) | Hoja de ruta 1.3 parcial; entradas del log sobre "stale replay" | Cada archivo omitido tiene motivo |
| G4 | P2 | Panel único de "salud del caso" (checkMesh + logs), marcando snappy como diagnóstico | #155/#380 parciales | Pasa/falla por comprobación en el caso de muestra |
| G5 | P2 | Guardar/restaurar sesión con huella de la fuente; un export VTK | Hoja de ruta 8.1–8.3 | La sesión reabre en la misma vista |
| G6 | P2 | Aplazar Case Builder, Gmsh y lanzamiento de solver hasta consolidar importación, salud y export | Excluidos de v1.8.25 según README | Decisión explícita del propietario |
| G7 | P2 | Paridad de filtros interactivos 3D y catálogo de series temporales | Hoja de ruta 5.1–5.5, #146 | Por definir |
| G8 | P1 | Texto de licencia para uso del binario y sección "Privacidad" (procesamiento local; el actualizador solo contacta GitHub) | LICENSE propietaria "solo visualización" frente al uso en tesis (subagente); `desktop/LICENSE.txt` existe | README con sección "Privacy" |

**Nota sobre G8:** es una observación, no una recomendación legal. La licencia y su redacción son decisión del propietario.

## 5. Lo que está bien (conservar)

- **OBS:** el actualizador es fail-closed con tamaño máximo, nombre exacto y origen oficial (`Program.cs:4204-4222`).
- **OBS:** `ExternalNavigationPolicy` es pequeño, sin red ni procesos, y testeable; `OpenExternal` lo reaplica.
- **OBS (subagente):** 0 usos de `continue-on-error`; 58 de 67 workflows con `timeout-minutes`; 0 `pull_request_target`; el job de release revalida que el artefacto coincida con el candidato validado.
- **OBS:** una publicación sin certificado queda bloqueada (`HAS_WINDOWS_CERT`, `build-foamlens-desktop.yml:1118`).
- **OBS:** `esc()` existe y se usa de forma extensa (89 usos); no hay `eval`.

## 6. Orden de ejecución sugerido

1. **Bloque seguridad de CI (S, 1 PR):** C2, C1, R2 (versión compatible con AGENTS.md), C4.
2. **Bloque README y versión (S, 1 PR):** D1, D2, H2 con check de CI, H4, H5.
3. **Bloque actualizador (M, 1 PR):** R1 con caso negativo en el harness y retirada del escaneo de texto (T1 parcial).
4. **Bloque pruebas científicas (M–L):** T2 con fixtures sintéticos; T3 después.
5. **Bloque consolidación (L):** P1, P2, C3, C5, D3.
6. **Bloque escalabilidad (L):** S1 con medición real (#117), luego G2.
7. **Bloque estructura (L):** A1, H1, F1.
8. **Bloque producto:** G1, G8 primero; luego G3–G5.

## 7. Comandos de verificación ejecutados por Claude

Todos de solo lectura sobre `a81c411`:

| Medida | Resultado |
|---|---|
| `ls .github/workflows \| wc -l` | 67 |
| Usos `uses:` / fijados por SHA | 255 / 0 |
| Workflows sin `permissions:` a nivel raíz | 16 |
| Workflows con `concurrency:` | 15 |
| Archivos `desktop/tests/*.cjs` | 126 |
| `README.md` / `AGENTS.md` / `docs/GIT_AUDIT_LOG.md` (líneas) | 119 / 297 / 5.901 |
| Archivos `docs/*.md` | 121 |
| `grep -c "latest published stable" README.md` | 4 |
| `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` | no existen |
| Authenticode/`WinVerifyTrust` en el host C# | sin coincidencias |
| `async void` en `Program.cs` | 1 (`:4247`) |
| Bloques `catch {}` vacíos en `Program.cs` | 32 |
| `innerHTML` en `frontend/index.html` / módulos que lo usan | 99 / 46 |

## 8. Registro estructurado de entrega

- **Repositorio:** `michels-lab/FoamLens`
- **Rama:** `claude/analisis-profundo-2026-12-07`
- **Rol:** analista de solo lectura (Claude)
- **Resultado:** documento de análisis añadido (`docs/CLAUDE_ANALYSIS_LOG.md`); no se modificó código, workflows ni versión.
- **Validaciones que realmente se ejecutaron:** lecturas y `grep`/`wc`/`ls` indicados en la sección 7; ninguna compilación, prueba ni CI.
- **Estado de evidencia:** `verified` para los conteos de la sección 7; `inferred` para lo marcado `INF`; `blocked` para el audit completo del host C# y del frontend (límite de uso de la cuenta).
- **Trabajo pendiente:** segunda pasada del host C# (handlers de lectura de archivos, `Program.cs:4478`, parsers `5048+`) y del frontend (parsers, WebGL, los 99 `innerHTML`); verificar los números del subagente de pruebas y CI que no re-ejecuté (126 pruebas con `readFileSync`, 11 de solo texto, 2.276 aserciones de texto).
- **Bloqueos:** ninguno para publicar este documento. Ninguna recomendación aquí autoriza versión, release ni publicación.
- **Siguiente rol sugerido:** mantenedor de CI para el bloque 1; QA para el bloque 4.

## 9. Descartado o con reservas

- **Comprimir `michel-duarte-avatar.jpg` y `official-lockup.png`:** descartado; AGENTS.md declara el retrato inmutable byte a byte.
- **Environment con revisores obligatorios para publicar:** con reservas; el contrato no admite una puerta de aprobación humana previa a la publicación. Solo se propone limitar ramas/tags con acceso a los secretos.
- **Cifras de los subagentes (pruebas, docs):** presentadas como informadas por ellos, salvo las marcadas como verificadas en la sección 7.
