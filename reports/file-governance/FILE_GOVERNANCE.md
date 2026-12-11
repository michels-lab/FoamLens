# File steward: repository file audit

All tracked files classified; Markdown/text docs inspected with size cap. Binary/research-content validity and untracked files not assessed.
No file is auto-deleted or declared unused.

## Coverage

Tracked: 616; classified: 612; readable documents: 173; above read cap: 1; findings: 3.

## File roles

| Role | Count |
|---|---:|
| agent | 9 |
| asset | 6 |
| bitacora | 2 |
| build_script | 10 |
| config | 10 |
| document | 165 |
| index | 7 |
| installer_metadata | 1 |
| license | 1 |
| source | 166 |
| test | 160 |
| text_metadata | 1 |
| unknown | 2 |
| web_ui | 2 |
| workflow | 70 |

## Findings (human review required)

- **REVIEW / POTENTIAL_UNLOGGED_CHANGES** docs/GIT_AUDIT_LOG.md: 6 implementation/config paths changed since this log's last commit; examples: .github/workflows/build-foamlens-desktop.yml, .github/workflows/scientific-video-source-annotations.yml, .michelslab/project-progress.json, desktop/src/FoamLensDesktop/frontend/v14-animation-export.js, desktop/tests/animation-scientific-annotations.test.cjs, desktop/tests/field-view.test.cjs. Next: Inspect diffs and reconcile only meaningful decisions/results in the canonical log (ID b2530d5f93f60fb1)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/files: No reliable purpose category from path. Next: Declare role after reviewing usage (ID d9f5be2807d4a759)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/options: No reliable purpose category from path. Next: Declare role after reviewing usage (ID 80ac214ba57179dd)

Complete path → purpose/role/certainty list lives in FILE_GOVERNANCE.json. SUMMARY.json has counts only for master polling.
A dated file, duplicate, or suspicious name is an **investigation candidate**, not unwanted material.
No historical science cases, audit logs or evidence may be deleted automatically.
