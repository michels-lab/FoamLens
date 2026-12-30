# Granada — scientific source integrity and unrestricted exact clocks

Date: 2026-12-30. Base: `8878445959fae1fc2299d491987be219682a51f6`.

## Scope
- Multiregion accounting (#151): the implicit 20,000-knot limit is replaced by an optional explicit integer operational budget. Blank/unset means every genuine common-time knot; it does not guarantee unlimited device memory. Explicit budget violations still reject, never decimate. The evidence records null if no budget was set.
- Equivalent observables (#154): dense source arrays are required before normalization. Nonfinite SI conversions anywhere in the original series, including outside the selected overlap, reject instead of certifying incomplete evidence.
- Both modules: overflow-safe temporal interpolation when finite endpoint times have an unrepresentable difference; no extrapolation or invented original samples.

## Regression evidence
New source regression blocks failed on the previous implementation (sparse measurement accepted; implicit point cap blocked the 20,001-source-knot fixture). Both complete suites now pass under Node 24.24.0, including full existing 120,001-knot comparator and large energy fixtures, explicit budget refusal, signed energy closure, source provenance, stale export guards and exact time union. The adjacent unmodified thermocouple suite passes with its original experimental-parser dependency.

Commands:
- `node desktop/tests/equivalent-observables.test.cjs`
- `node desktop/tests/multiregion-energy-conservation.spec.cjs`
- `node desktop/tests/thermocouple-xyz-mapping.spec.cjs`

These are synthetic/source tests, not new acceptance of real scientific cases. Full CI, exact native packaged Windows evidence and official release eligibility remain separate. No change to case files, CAD drafts, release version, or master progress. Current master sync remains blocked at Michel-Software-Standards PR #328. No project milestone claimed complete by this patch.
