# File steward: repository file audit

All tracked files classified; Markdown/text docs inspected with size cap. Binary/research-content validity and untracked files not assessed.
No file is auto-deleted or declared unused.

## Coverage

Tracked: 608; classified: 604; readable documents: 173; above read cap: 1; findings: 3.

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
| test | 153 |
| text_metadata | 1 |
| unknown | 2 |
| web_ui | 2 |
| workflow | 69 |

## Findings (human review required)

- **REVIEW / POTENTIAL_UNLOGGED_CHANGES** docs/GIT_AUDIT_LOG.md: 7 implementation/config paths changed since this log's last commit; examples: .github/workflows/granada-g23-windows-profile-lifecycle.yml, .github/workflows/granada-g37-real-b13-play-stress.yml, tools/granada_g23_windows_install_profile_lifecycle.test.cjs, tools/granada_g37_real_b13_play_stress.ps1, tools/granada_g37_real_b13_stress_guards.test.cjs, tools/granada_native_qa_lineage.cjs. Next: Inspect diffs and reconcile only meaningful decisions/results in the canonical log (ID afef9262981e5aec)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/files: No reliable purpose category from path. Next: Declare role after reviewing usage (ID d9f5be2807d4a759)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/options: No reliable purpose category from path. Next: Declare role after reviewing usage (ID 80ac214ba57179dd)

Complete path → purpose/role/certainty list lives in FILE_GOVERNANCE.json. SUMMARY.json has counts only for master polling.
A dated file, duplicate, or suspicious name is an **investigation candidate**, not unwanted material.
No historical science cases, audit logs or evidence may be deleted automatically.
