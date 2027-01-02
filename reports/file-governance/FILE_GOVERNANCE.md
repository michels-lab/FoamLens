# File steward: repository file audit

All tracked files classified; Markdown/text docs inspected with size cap. Binary/research-content validity and untracked files not assessed.
No file is auto-deleted or declared unused.

## Coverage

Tracked: 632; classified: 628; readable documents: 178; above read cap: 2; findings: 3.

## File roles

| Role | Count |
|---|---:|
| agent | 9 |
| asset | 6 |
| bitacora | 2 |
| build_script | 10 |
| config | 10 |
| document | 171 |
| index | 7 |
| license | 1 |
| source | 172 |
| test | 164 |
| text_metadata | 1 |
| unknown | 2 |
| web_ui | 2 |
| workflow | 71 |

## Findings (human review required)

- **REVIEW / POTENTIAL_UNLOGGED_CHANGES** docs/GIT_AUDIT_LOG.md: 8 implementation/config paths changed since this log's last commit; examples: .github/workflows/granada-g24-real-webview2-persistence.yml, .github/workflows/granada-g29-real-version-storage-migration.yml, desktop/src/FoamLensDesktop/frontend/v24-multiregion-energy.js, desktop/src/FoamLensDesktop/frontend/v24-solidification-front-proxy.js, desktop/tests/multiregion-energy-conservation.spec.cjs, desktop/tests/solidification-front-proxy.spec.cjs. Next: Inspect diffs and reconcile only meaningful decisions/results in the canonical log (ID 2fdea5c294121746)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/files: No reliable purpose category from path. Next: Declare role after reviewing usage (ID d9f5be2807d4a759)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/options: No reliable purpose category from path. Next: Declare role after reviewing usage (ID 80ac214ba57179dd)

Complete path → purpose/role/certainty list lives in FILE_GOVERNANCE.json. SUMMARY.json has counts only for master polling.
A dated file, duplicate, or suspicious name is an **investigation candidate**, not unwanted material.
No historical science cases, audit logs or evidence may be deleted automatically.
