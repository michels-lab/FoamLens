# File steward: repository file audit

All tracked files classified; Markdown/text docs inspected with size cap. Binary/research-content validity and untracked files not assessed.
No file is auto-deleted or declared unused.

## Coverage

Tracked: 640; classified: 636; readable documents: 179; above read cap: 2; findings: 3.

## File roles

| Role | Count |
|---|---:|
| agent | 9 |
| asset | 6 |
| bitacora | 2 |
| build_script | 10 |
| config | 10 |
| document | 172 |
| index | 7 |
| license | 1 |
| source | 174 |
| test | 168 |
| text_metadata | 1 |
| unknown | 2 |
| web_ui | 2 |
| workflow | 72 |

## Findings (human review required)

- **REVIEW / POTENTIAL_UNLOGGED_CHANGES** docs/GIT_AUDIT_LOG.md: 40 implementation/config paths changed since this log's last commit; examples: .github/workflows/build-foamlens-desktop.yml, .github/workflows/granada-g24-real-webview2-persistence.yml, .github/workflows/granada-g29-real-version-storage-migration.yml, .github/workflows/granada-g37-real-b13-play-stress.yml, .github/workflows/granada-solidification-front.yml, .github/workflows/granada-thermal-hotspot.yml. Next: Inspect diffs and reconcile only meaningful decisions/results in the canonical log (ID a735a503fe62c568)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/files: No reliable purpose category from path. Next: Declare role after reviewing usage (ID d9f5be2807d4a759)
- **REVIEW / UNKNOWN_PURPOSE** tools/native-quality/Make/options: No reliable purpose category from path. Next: Declare role after reviewing usage (ID 80ac214ba57179dd)

Complete path → purpose/role/certainty list lives in FILE_GOVERNANCE.json. SUMMARY.json has counts only for master polling.
A dated file, duplicate, or suspicious name is an **investigation candidate**, not unwanted material.
No historical science cases, audit logs or evidence may be deleted automatically.
