# File steward: repository file audit

All tracked files classified; Markdown/text docs inspected with size cap. Binary/research-content validity and untracked files not assessed.
No file is auto-deleted or declared unused.

## Coverage

Tracked: 623; classified: 619; readable documents: 173; above read cap: 2; findings: 3.

## File roles

| Role | Count |
|---|---:|
| agent | 9 |
| asset | 6 |
| bitacora | 2 |
| build_script | 10 |
| config | 10 |
| document | 166 |
| index | 7 |
| installer_metadata | 1 |
| license | 1 |
| source | 168 |
| test | 163 |
| text_metadata | 1 |
| unknown | 2 |
| web_ui | 2 |
| workflow | 71 |

## Findings (human review required)

- **REVIEW / POTENTIAL_UNLOGGED_CHANGES** docs/GIT_AUDIT_LOG.md: 8 implementation/config paths changed since this log's last commit; examples: .github/workflows/scientific-time-png-sequence.yml, desktop/src/FoamLensDesktop/frontend/v14-animation-export.js, desktop/src/FoamLensDesktop/frontend/v15-ribbon-ui.js, desktop/src/FoamLensDesktop/frontend/v24-granada-g6-export-preflight.js, desktop/src/FoamLensDesktop/frontend/v35-scientific-frame-sequence.js, desktop/tests/animation-scientific-annotations.test.cjs. Next: Inspect diffs and reconcile only meaningful decisions/results in the canonical log (ID aa6772ee0d31dbfc)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/files: No reliable purpose category from path. Next: Declare role after reviewing usage (ID d9f5be2807d4a759)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/options: No reliable purpose category from path. Next: Declare role after reviewing usage (ID 80ac214ba57179dd)

Complete path → purpose/role/certainty list lives in FILE_GOVERNANCE.json. SUMMARY.json has counts only for master polling.
A dated file, duplicate, or suspicious name is an **investigation candidate**, not unwanted material.
No historical science cases, audit logs or evidence may be deleted automatically.
