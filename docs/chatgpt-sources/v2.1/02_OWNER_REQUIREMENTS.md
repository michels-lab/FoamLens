# FoamLens — Requisitos del propietario y diseño

**Source 02/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Prioridades de Michel
La aplicación debe permitir trabajar realmente en la tesis sin escribir un script separado para cada gráfico. La prioridad depende del pedido vigente: el 24-nov CAD/malla (bloque 3) se priorizó sobre Data/Analysis; después Michel pidió urgentemente las fotos HD para la tesis. No perpetuar una prioridad antigua sobre una solicitud nueva; no abrir funcionalidades secundarias cuando bloquean una entrega prioritaria. Preservar Field y diseño aprobado.

| Área | Requisito de uso (verificar implementación real) |
|---|---|
| Field A/B/C/D | Cada vista puede elegir cualquier caso cargado, campo, región, tiempo y cámara propios; indicar si no es renderizable, no esconder casos. |
| Comparación | Reordenar/mover paneles, maximizar y pantalla completa real, mezclar 3D y profiles, comparar dos o más casos o variables; vistas rápidas y controles de cámara alcanzables. |
| Sincronía | Vincular cámaras/tiempo explícitamente cuando se solicite; permitir independencia y no sincronizar sin intención. |
| Navegación | Play/Loop y controles de tiempo accesibles en workspace, sin opciones fuera de contexto; ejes XYZ y escala legibles, zoom/rotación/movimiento con ratón. |
| Gráficas | Time Series con variable seleccionada real, perfiles multivariable/multicaso y componentes Ux/Uy/Uz; elegir probes y coordenadas; unidades, ejes y leyendas correctas. |
| Figuras | PNG HD para tesis, tiempo físico (p. ej. 20 s), escala/leyenda de color y ejes XYZ, cada overlay opcional e independiente. |
| CAD | Importar geometría, seleccionar partes, ver dimensiones, planos, calidad y malla; sin prometer meshing o solver no ejecutados. |

Son criterios del dueño, no lista de funciones certificadas. Para fotos HD confirmar estado en `docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md` y release real. No recortar/estirar 3D al exportar, ni exportar el reloj de otra vista. Captura científica debe llevar unidades y rango de escala reales, nombre de campo y contexto del panel; si falta un dato, señalarlo. Export multipanel debe conservar asociación entre A/B/C/D y caso, no limitarse a la primera vista. Preview y PNG exportado se validan separadamente.

## Aplicación a la tesis sin convertir el producto en QuickCup-only
Contexto del dueño: hierro hipoeutéctico, solidificación, regiones metal/molde, análisis de T, U, fracción de fase, perfiles, probes, comparación de condiciones de ensayo. En casos QuickCup el dueño usa coordenadas y alturas como y=20/30 mm, T_AS, `phaseChangeSource:alpha1`, foamLog y termopares. Son ejemplos de datos reales a descubrir, no defaults universales ni valores que deban inventarse. Confirmar qué significa alpha1 (fase líquida/sólida según fuente), dirección de ejes, origen, unidades y referencias antes de interpretar. Comparar CE, S, alturas y propiedades solo cuando metadata real lo permita. Datos experimentales/CFD en su repo dueño, no incorporar información privada en fixtures públicos.

## Identidad y diseño
Logo aprobado de capas/topografía, conservar geometría esencial y diseño nativo; contornos, paneles, foco y overlays derivados de identidad, sin sacrificar lectura científica. About en header fijo, visible compacto/DPI; jerarquía producto, autor, Michel’s Lab y sociales icono+nombre. No rediseñar toda la app para arreglar una gráfica. El Developer Twin #158 es histórico cancelado; el Mesh Auditor científico y la QA normal siguen siendo independientes y permitidos. Priorizar usabilidad real y preservación de datos.

## Escala y entregas
Sin techo fijo arbitrario de celdas, caras, tiempos o filas; medir restricciones operativas y diseñar recuperación/cancelación. No vender soporte de millones de celdas por una fixture mínima. Releases solo finales verificadas, no RC; propietario revisa estable oficial, no sustituir evidencia científica por QA de software. Evitar dependencias pagadas sin permiso.

## Referencias de verificación — repo dueño

- [`AGENTS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/AGENTS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/AGENTS.md)
- [`docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md)
- [`docs/CAD_MESH_PRIORITY_2026-11-24.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/CAD_MESH_PRIORITY_2026-11-24.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/CAD_MESH_PRIORITY_2026-11-24.md)
- [`docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/GRANADA_PERMANENT_3D_HD_PHOTO_2026-11-27.md)
- [`docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md) · [histórico, cancelado](https://github.com/michels-lab/FoamLens/blob/main/docs/FOAMLENS_DEVELOPER_EDITION_2026-10-19.md)

## Referencias — Main Repo

- [`standards/PRODUCT_IDENTITY_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/PRODUCT_IDENTITY_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/PRODUCT_IDENTITY_STANDARD.md)
- [`standards/RELEASE_PROTOCOL.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/RELEASE_PROTOCOL.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/RELEASE_PROTOCOL.md)
