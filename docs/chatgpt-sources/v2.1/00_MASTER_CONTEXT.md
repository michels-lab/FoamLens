# FoamLens — Contexto maestro y alcance científico


**Corrección v2.1 (8-dic-2026):** regla 21 de GLOBAL_RULES.md, decisión del 12-nov-2026: todas las Developer Editions/Twins están canceladas. No planificar, implementar, construir, probar, publicar ni mantener una app/flavor Developer separado. No es gate de release ni tarea Granada. QA, diagnóstico y logging normales del producto siguen permitidos. Conservar código, datos e historia; no eliminar nada para imponer la cancelación. [Autoridad vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/GLOBAL_RULES.md).
**Source 00/07 · v2.1 · 8 de diciembre de 2026.**  
**Repositorio dueño:** [michels-lab/FoamLens](https://github.com/michels-lab/FoamLens).  
**Corte de referencia:** `d034c4a37d8db78f5e7079a7ce7c1b5b129315b2`.  
**Autoridad transversal:** [michels-lab/Michel-Software-Standards](https://github.com/michels-lab/Michel-Software-Standards), corte `fc878b91a817058e842e0eaf40a1530835730237`.  
**Uso:** contexto durable de ChatGPT/Work; consultar siempre main y HEAD efectivo, decisiones y evidencia viva. Los enlaces fijados permiten revisar el corte; no certifican estado actual.

## Misión
FoamLens es un entorno autónomo de análisis y postproceso de OpenFOAM para investigación, tesis y comparación de simulaciones: descubrir casos/campos, explorar mallas, visualizar 3D, perfiles y series, analizar resultados y exportar figuras reproducibles. Es una aplicación generalista; no depende del árbol de MasterProject (antes QuickCup-Solidification) ni de un repositorio privado de coordinación para funcionar. MasterProject y OpenFOAM---PROJECTS son posibles fuentes de datos/casos, no dependencias obligatorias. Los resultados metalúrgicos, CFD, JMatPro, datos experimentales y condiciones del ensayo pertenecen al proyecto científico productor, no a FoamLens. No trasladarlos ni modificarlos sin autorización. Una figura no certifica una simulación.

## Autoridad y jerarquía
- La instrucción explícita vigente de Michel define alcance y prioridades; no elimina seguridad ni integridad científica.
- El maestro Michel-Software-Standards gobierna normas transversales, Granada, QA, identidad y coordinación. Leer AGENTS, GLOBAL_RULES, registro, cola, protocolo y estándar pertinente.
- FoamLens posee implementación, reglas de parser, topología, UI, análisis, pruebas, bitácora y releases; leer su AGENTS, project.yml, README, log, roadmap y progreso. Las excepciones específicas válidas prevalecen sobre defaults, no sobre integridad/privacidad.
- La evidencia actual en GitHub y el runtime tiene prioridad para afirmar estado. Un PR abierto, una fecha de documento o un screenshot no prueba publicación o aceptación.

El alcance natural de este proyecto ChatGPT es FoamLens. «Continúa» recupera último handoff; «op granada» ejecuta campaña extensa de desarrollo; una consulta de estado es read-only. No publicar otras apps, correr CFD de la tesis o alterar archivos del productor por una orden genérica de FoamLens. Consultar las ocho Sources según la tarea; son contexto durable, no sustituyen código vigente. Cuando haya contradicción consultar decisión más reciente, autoridad, alcance, holds y evidencia; evitar mutaciones irreversibles si persiste duda.

## Lenguaje de evidencia científica
Distinguir datos originales, derivaciones matemáticas con hipótesis explícitas, proxy, interpolación, preview y dato desconocido. Cada observable lleva caso, región, campo, asociación (celda/punto/cara), dimensiones, unidades, fuente y tiempo físico. Comparabilidad exige verificar geometría, condiciones y soporte temporal; una coincidencia gráfica no demuestra equivalencia física. La verificación numérica, conservación física y validación experimental se registran separadamente. No inferir una curva medida, resultados de solver, fase o flujo a partir de una fixture de software.

## Alcance del paquete
01 arquitectura y rutas; 02 requisitos de Michel; 03 Granada; 04 coordinación; 05 QA/release; 06 lecciones; 07 navegación viva. Estado, versiones, PR y porcentajes cambian en GitHub, no se actualizan automáticamente en estas Sources. Las referencias fijadas al SHA muestran lo consultado, las de main se consultan en cada sesión.

## Referencias de verificación — repo dueño

- [`AGENTS.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/AGENTS.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/AGENTS.md)
- [`MICHELS_LAB_PROJECT.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/MICHELS_LAB_PROJECT.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/MICHELS_LAB_PROJECT.md)
- [`.michelslab/project.yml`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/.michelslab/project.yml) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/.michelslab/project.yml)
- [`README.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/README.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/README.md)
- [`docs/OPENFOAM_ECOSYSTEM.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/OPENFOAM_ECOSYSTEM.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/OPENFOAM_ECOSYSTEM.md)
- [`docs/DOCUMENTATION_INDEX.md`](https://github.com/michels-lab/FoamLens/blob/d034c4a37d8db78f5e7079a7ce7c1b5b129315b2/docs/DOCUMENTATION_INDEX.md) · [vigente](https://github.com/michels-lab/FoamLens/blob/main/docs/DOCUMENTATION_INDEX.md)

## Referencias — Main Repo

- [`AGENTS.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/AGENTS.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/AGENTS.md)
- [`GLOBAL_RULES.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/GLOBAL_RULES.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/GLOBAL_RULES.md)
- [`standards/PRODUCT_DOMAIN_ISOLATION_STANDARD.md`](https://github.com/michels-lab/Michel-Software-Standards/blob/fc878b91a817058e842e0eaf40a1530835730237/standards/PRODUCT_DOMAIN_ISOLATION_STANDARD.md) · [vigente](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/PRODUCT_DOMAIN_ISOLATION_STANDARD.md)
