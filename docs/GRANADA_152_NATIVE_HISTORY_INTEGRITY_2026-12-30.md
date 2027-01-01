# Granada #152 — current native Field history identity and evidence freshness

Date: 2026-12-30. Product base: merge `c28afb63dfb2cbd5fd5feca5df6b5e90cbdda1a1` (#512); the next main commit `7a949ee002c3ead558cecb96df4d1865ac0b7af1` changes only file-steward reports.

## Findings and fixes

- Current Field 3D Probe generator `fwBuildProbeFieldHistory` writes a canonical nested JSON key, exact XYZ, field storage association/kind and `fieldHistoryEvidence`. The older Thermocouple consumer only recognized pipe-delimited keys with rounded XYZ. It now validates current exact identity, original region/case, field association, physical dimensions, original frame coverage, and nearest-source-element method/distance. Missing/omitted source times block use rather than hiding gaps. Explicitly labeled legacy rounded keys remain readable; their family is distinct, and missing current native provenance is not invented.
- Spatial sensitivity groups histories by verified distinct source XYZ; the base position cannot be an alternative. Identical aliases count once; conflicting readings at an identical position are excluded and counted. The method remains independently sampled history with separate containment, not spatial interpolation. Each validated run reuses its spatial search index instead of building one per candidate.
- Exact compact numeric snapshots and source metadata bind original simulation histories in scope, experimental readings and controls to the result before any export. Edits, replacement, changed case/region/mesh object or relevant alternative catalog changes invalidate previous results. Unselected column/source indices never become zero. No case mutation, upload, or hidden subsampling. Snapshot memory scales with relevant samples; a resource failure blocks export. In-place mutation of the same mesh object is not independently certified.
- New regressions failed before implementation on duplicate/alias and current native identity cases. All four dedicated suites passed locally under Node 24.24.0 (mapping, native loader, existing experimental validation, Field probe); integration test executes actual Field identity/evidence helper functions with synthetic inputs. Existing equivalent-observable, multiregion conservation and version-consistency suites also passed.

## Boundaries

No new physical thermocouple measurements, concave-mesh acceptance, installed application acceptance for this exact change, or release is claimed. #152 stays open until required experimental/geometry acceptance. The product's official release remains v1.8.40; progress 8/15, unchanged. CAD #386/#496 and presentation #511 are untouched. New CI on this branch is required.
