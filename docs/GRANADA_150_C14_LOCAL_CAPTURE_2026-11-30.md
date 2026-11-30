# FoamLens #150 — QuickCup C14 local capture, 2026-11-30

OpenFOAM Foundation 14 ran checkMesh with allTopology and allGeometry on the metal and mold regions of a local C14 case under Ubuntu WSL2. Both processes returned zero and ended with Mesh OK. The capture manifest recorded unchanged SHA-256 fingerprints for the five source mesh files in each region after both runs.

| Region | Cells | Maximum non-orthogonality (degrees) | Maximum skewness |
| --- | ---: | ---: | ---: |
| metal | 8960 | 77.9304 | 2.04495 |
| mold | 12352 | 82.0581 | 2.84161 |

The production FoamLens JavaScript parser and multi-region audit from a81c411f processed the original bytes locally under Node. They identified both expected regions, rejected zero reports, and classified both as reported-ok-with-warnings. The production manifest verifier returned original-report-sha256-matches-local-manifest. The repository checkmesh-region-evidence regression suite passed.

The capture and analysis were invoked directly. Granada worker dispatch, Windows installed/portable UI acceptance, heat transfer and conservation remain unverified by this run. The scientific validity field remains not-certified. The original logs and manifest are stored locally.
