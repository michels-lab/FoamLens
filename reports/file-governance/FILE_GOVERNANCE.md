# File steward: repository file audit

All tracked files classified; Markdown/text docs inspected with size cap. Binary/research-content validity and untracked files not assessed.
No file is auto-deleted or declared unused.

## Coverage

Tracked: 595; classified: 591; readable documents: 165; above read cap: 1; findings: 3.

## File roles

| Role | Count |
|---|---:|
| agent | 9 |
| asset | 6 |
| bitacora | 2 |
| build_script | 10 |
| config | 10 |
| document | 157 |
| index | 7 |
| installer_metadata | 1 |
| license | 1 |
| source | 161 |
| test | 152 |
| text_metadata | 1 |
| unknown | 2 |
| web_ui | 2 |
| workflow | 70 |

## Findings (human review required)

- **REVIEW / POTENTIAL_UNLOGGED_CHANGES** docs/GIT_AUDIT_LOG.md: 8 implementation/config paths changed since this log's last commit; examples: desktop/src/FoamLensDesktop/frontend/v13-reproducible-export.js, desktop/src/FoamLensDesktop/frontend/v14-animation-export.js, desktop/src/FoamLensDesktop/frontend/v16-multipanel-export.js, desktop/src/FoamLensDesktop/frontend/v24-scientific-case-health.js, desktop/tests/field-view.test.cjs, desktop/tests/multipanel-performance.test.cjs. Next: Inspect diffs and reconcile only meaningful decisions/results in the canonical log (ID caf08e7a19c70011)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/files: No reliable purpose category from path. Next: Declare role after reviewing usage (ID d9f5be2807d4a759)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/options: No reliable purpose category from path. Next: Declare role after reviewing usage (ID 80ac214ba57179dd)

Complete path → purpose/role/certainty list lives in FILE_GOVERNANCE.json. SUMMARY.json has counts only for master polling.
A dated file, duplicate, or suspicious name is an **investigation candidate**, not unwanted material.
No historical science cases, audit logs or evidence may be deleted automatically.
