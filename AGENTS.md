## 02-01-2027 — Mandato permanente: recomendaciones de FoamLens derivadas de la tesis

Mantener el [registro vivo de recomendaciones](docs/FOAMLENS_RECOMENDACIONES_TESIS_ES.md) sincronizado con el otro repositorio (MasterProject / FoamLens) al identificar oportunidades científicas durante cualquier investigación o Granada. Registrar con ID, evidencia, alcance, criterio de aceptación y estado. **Todas son propuestas sin autorización de implementación hasta instrucción expresa de Michel que identifique su alcance.** Esta regla prevalece para estas recomendaciones sobre cualquier permiso genérico de Granada, backlog o release. No implementar, abrir PR funcional ni publicar por el hecho de registrarlas. Continuar el trabajo científico ya autorizado sin introducir funcionalidad FoamLens por inferencia. Mantener independencia de producto y procedencia científica. La autorización de registrar no autoriza cambios de software.

## Owner rule 2026-12-12 — physical/visual review is POST-release only

For FoamLens and **every** Michel's Lab application, Michel's physical, device, visual, or real-case personal approval **must never block an otherwise fully validated official stable release**. It takes place after publication and is tracked as `PENDING POST-RELEASE OWNER REVIEW`, not a pre-publication release gate. Perform and record all applicable **automated exact-artifact** CI, real Windows Setup/Portable installation/launch/render, reproducible OpenFOAM fixtures, source provenance, security, native/regression, checksums and distribution QA before publication; never substitute mocks for required automated native evidence, bypass CI failures, invent scientific PASS, or release without the applicable standing owner authorization. When private B14/C14 cases or Michel's own hardware are unavailable, record post-release owner validation separately instead of requiring him to intervene before release. Source: [Main Repo AGENTS.md](https://github.com/michels-lab/Michel-Software-Standards/blob/main/AGENTS.md) and [RELEASE_PROTOCOL.md](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/RELEASE_PROTOCOL.md).

## Preventive agent contract — recurring-error guard (owner mandate 2026-10-21)

**Mandatory for every maintainer, QA, release, audit and developer-twin agent, regardless of model/provider.** Read the authoritative [Michel's Lab prevention standard](https://github.com/michels-lab/Michel-Software-Standards/blob/main/standards/AGENT_RECURRENCE_PREVENTION_STANDARD.md) before any development, audit, README status edit or release claim. These are instructions and deterministic checks, **not proof a separate live agent executed**.

1. **root-cause first:** For a recurring bug or false status, reproduce the failure, identify the owning code/process and why its earlier regression coverage failed. A bitácora, reopened issue, CSS workaround, renamed check or another prompt alone is NOT remediation.
2. **Same-failure regression:** Add at least one negative fixture/test that fails on the previously broken behavior and passes on the repair. Preserve affected workflows and data; for hardware/accounts/manual-only checks keep that gate PENDING, never silently turn it green.
3. **exact-head evidence:** Fetch latest main HEAD, active PRs/claims, required workflow runs, release tag and provider state separately. Only the same exact source SHA plus actual applicable validation can close the gate. A workflow name, release existence, old screenshot or green unrelated job is not proof.
4. **owning repo truth:** Put detailed findings, prevention steps, status and owner-specific follow-up in this product's audit and bitácora. **README** must directly link the owning audit and show the correct latest stable release metadata from GitHub's authoritative tag/assets, not a candidate version. Shared standards stay in Michel-Software-Standards; cross-product references are links only, never imported implementation.
5. **Cost/privacy:** no extra subscription, paid plugin, host, token, external account, install, dataset upload or user relationship/audio/scientific action without specific approval. Check privacy and domain boundaries (OpenFOAM only in scientific products; never in unrelated apps); no secrets in logs.
6. **Fail closed and explain:** Missing/in-progress/red CI, absent permissions or conflicting repo/release docs must be recorded as BLOCKED. Do not merge/publish a functional claim on documentation-only checks. Preventive agent/README drift is checked by the master read-only recurring guard, but this does not replace runtime QA. Reply in the conversation with ONE consolidated table of actual changes, errors, validations and remaining work rather than forcing the owner to open each repo.

This section is a preventive contract; follow product-specific rules below. Distribution repos own binaries and manifests only; source products own behavior and regression tests.

# FoamLens — Agent Contract

## Owner's Granada release authority — 2026-10-21

When the owner invokes **Operación Granada for this specific product**, agents MAY complete release integration, final versioning and **publish the official final STABLE release** without asking for a second release command, **only after all product-specific current-SHA tests, installed/device/runtime/scientific/privacy gates, validated artifacts, signing/integrity and update/distribution requirements have passed**. It is conditional authority, NOT an instruction to ship unfinished code on every Granada. **No RC, beta, prerelease, preview release or publication for other products.** A distribution repository may receive only its own app's verified final assets, never initiate independent releases. Follow master `GLOBAL_RULES.md` and `standards/RELEASE_PROTOCOL.md`; record tag, provenance, published assets and exact result. If any gate is missing, do not release and continue another independent block.



## Desktop About placement (mandatory)

Every desktop application must display a clearly labeled, usable **About** action in its **fixed top application header** from initial launch and in every workspace. It must remain visible when the window is compact/high-DPI, the body is scrolled or a sidebar is collapsed; footer-only, Home-only, offscreen or hidden-overflow About is forbidden. Keep the header outside the scroll container and validate its actual rendered visibility and click bounds. Source of truth: `michels-lab/Michel-Software-Standards/standards/BRAND_NATIVE_INTERFACE_STANDARD.md`.

FoamLens is a scientific OpenFOAM analysis product with a Web frontend and a Windows C#/.NET 8/WinForms/WebView2 desktop host. Before editing, read `.michelslab/project.yml`, `MICHELS_LAB_PROJECT.md`, `docs/GIT_AUDIT_LOG.md`, `docs/INFRASTRUCTURE_AUDIT.md`, and the tests/workflows that own the affected behavior.

Current 2026-10-19 **canonical owner-requested backlog** in `docs/DEVELOPMENT_PLAN_FIELD_REGIONS_AND_CAD_2026-10-19.md` also covers Field multi-region/dimensions, Time Series, CAD/STEP/STL/OpenFOAM triSurface, mesh inspection, conservation, thermocouple mapping, solidification fronts, 2D/3D comparisons, case health and Phase Change/Momentum (#145–#156). Read the roadmap before implementing or claiming completion; unmerged WIP branches are NOT released features.

Shared Michel's Lab rules live in `michels-lab/Michel-Software-Standards`.

## Owner mandate — scalable scientific processing (2026-11-27)

Design every new or revised FoamLens scientific operation for large cases from the start. Do not impose arbitrary fixed cell, face, point, timestep, file or result-count ceilings as scientific restrictions. Prefer compact typed storage, streaming/chunked computation, bounded caches, cancellation/progress, and local temporary disk spill where necessary; separate interactive preview sampling from full scientific results. Resource limits must be explicitly identified as temporary/configurable operational safeguards, justified by measured memory/disk/runtime or platform constraints, and give actionable recovery guidance without silently truncating, extrapolating or inventing data. Preserve physical units, topology, provenance and numerical validity across chunks. Never remove a safety guard without a safe replacement or claim million-cell support from small synthetic tests. Aim for resource-adaptive processing rather than a fixed maximum; validate large-case capability before advertising it. This applies across Field, filters, derived fields, CAD/mesh, resampling, temporal analysis, integration and export. Large benchmark campaign G-H remains separately deferred unless explicitly reactivated; scalability is a design requirement now, not a claim that current limits are already removed.

## Product constraints

- Scientific correctness outranks cosmetic convenience.
- Do not fabricate OpenFOAM fields, boundary values, topology compatibility, physical interpretation or validation results.
- Preserve the current tab/workspace separation: controls must appear only where they are relevant.
- 3D, Profiles, Time Series and Solver Logs may share infrastructure but must not leak irrelevant UI into one another.
- Keep playback/navigation controls reachable in the workspace modes that require them.
- Do not perform unrelated visual redesign while fixing scientific or layout behavior.
- Findings/export/integration features must preserve enough provenance for a later expert or assistant to audit them.
- The current updater/release integrity path must retain explicit approval and SHA-256 verification.
- Never commit private fixture credentials or research data that belong outside this repository.


## Fundamental visual identity and About — mandatory

This is a **core FoamLens product contract**, not optional branding polish.

### Product-wide visual system

The approved layered-field/topographic logo geometry is the foundation of the app's visual system. Preserve the defining silhouette, proportions and spatial relationships. Color, monochrome/inverted treatment, glow, glass, outline, translucency, material and motion may adapt to theme/context.

Do not satisfy branding by pasting the source SVG into unrelated screens. Translate the mark's visual DNA into contours, depth, focus states, scientific overlays, panel layering, navigation emphasis, status states, separators, highlights and motion where appropriate, while scientific correctness, readability and workspace ownership remain higher-priority constraints.

### About hierarchy

About MUST be intentionally designed in this order:

1. **Product identity first** — approved FoamLens mark/lockup, product name, real current version and product-facing composition derived from the app identity.
2. **About the author** — current canonical Michel Duarte portrait, **Michel Duarte**, and appropriate developer copy.
3. **Michel's Lab parent brand** — official Michel's Lab mark/lockup shown as the studio/ecosystem identity without overpowering FoamLens.
4. **Social profiles** — each visible network link shows the recognizable network icon **and** the visible network name together, using canonical URLs from the master `brand/developer-profile.json`.

Do not finish About with text-only social links or icon-only social buttons. Accessibility labels/tooltips supplement the visible network name; they do not replace it.

Treat this hierarchy and the product-wide logo-derived design language as part of product completeness. Visual work must not regress it.

Follow `standards/PRODUCT_IDENTITY_STANDARD.md` and `standards/ABOUT_STANDARD.md` in `michels-lab/Michel-Software-Standards`.

## Validation

Inspect the current workflows and use the strongest relevant current-commit regression suite for the changed surface. Desktop changes must use the repository's Windows build/smoke path when applicable. Scientific changes require tests that exercise the actual affected parser, field association, geometry, metric or analysis behavior.

A green historical release is not evidence for current HEAD.

## Completion

Record meaningful findings, fixes, failed approaches, tests and release evidence in `docs/GIT_AUDIT_LOG.md`. Infrastructure changes also update `docs/INFRASTRUCTURE_AUDIT.md` when relevant.

Do not bump a version or publish a release without an explicit per-app order **or the standing owner-authorized targeted Granada with all release gates passing**.


## Intelligent brand adoption

When the user asks to update/adopt the app logo, icon, splash, startup or About:

- use the canonical product assets from `michels-lab/Michel-Software-Standards/shared-assets/product-logos/`;
- follow `standards/PRODUCT_IDENTITY_STANDARD.md` and `standards/BRAND_ADOPTION_PLAYBOOK.md` from the Michel-Software-Standards repository;
- inspect this app's current design system before placing assets;
- replace the real active platform identity references instead of layering the new logo over legacy/generic branding;
- use the app icon for launcher/executable/favicon derivatives, the mark for compact identity, and the lockup for larger splash/About surfaces when appropriate;
- treat the logo geometry as design language where useful, but do not repeat the literal logo across screens;
- build About in the hierarchy Product → Author → Michel's Lab → Social;
- use the canonical Michel Duarte portrait and Michel's Lab mark in About;
- preserve unrelated product behavior;
- update this repository's project/audit log and validate current build/CI;
- do not publish a release unless the user explicitly authorizes it.

A change that merely pastes the SVG/PNG into an arbitrary card or header is not a completed branding migration.

## Cross-chat claim guard

Michel's Lab uses the master `.michelslab/task-claims.json` / generated queue metadata to prevent multiple chats or agents from editing the same tracked task concurrently.

Before starting a delegated tracked task:
- inspect the claim metadata included in the handoff/current master queue when available;
- if a different owner has an active non-stale claim, **stop and report the collision instead of editing**;
- stale claims require a freshness check before work resumes;
- do not treat a claim as validation or release permission;
- return branch/commit/validation status in the handoff so the master owner can heartbeat, complete or release the claim.

## Structured handoff requirement

For any tracked Michel's Lab task, return enough machine-readable continuation context for the master handoff registry:

- task ID and repository;
- owner/role and branch;
- outcome;
- commits and areas changed;
- validations that **actually ran** and their real result;
- evidence status: `verified`, `inferred`, or `blocked`;
- remaining work;
- blockers/manual evidence still required;
- suggested next owner/role when useful.

Do not list planned tests/builds/device checks as completed validation. If required validation was not performed, the task must be released/handed back with that work pending rather than described as complete.

<!-- MICHELSLAB_SHARED_CONTRACT_BEGIN id=child-agent-core version=2026-12-09.4 -->
# Michel's Lab shared child-agent contract

This managed block is cross-project policy. Repository-specific instructions may add stricter local rules outside this block, but they must not weaken or contradict it.

## Universal owner mandate — 2026-12-09: Windows first, Android second

For every current and future Michel's Lab application with Windows and Android, **finish Windows before resuming Android feature development**. Prioritize committed Windows functionality, P0, installed startup, persistence/recovery, updates and applicable exact-head functional acceptance gates. A build or publication alone is not completion.

- Do not open new Android feature or redesign work while Windows remains unfinished. While blocked, choose another safe Windows/shared block or authorized Windows work in another app; retain claims and record blockers instead of automatically switching to Android.
- Preserve existing Android work. Allow only mandatory Android compatibility/regression tests, urgent security/privacy fixes, indispensable shared dependencies for Windows, or an explicit later owner exception. Do not invent Windows ports for Android-only products.
- Resume Android after committed Windows acceptance gates pass or an express owner phase change. Preserve mandatory Android QA, unified release policy, signing, holds, physical acceptance and the prohibition of Developer Editions. This priority is not release authorization.

## Every-Granada completion progress (mandatory 2026-11-19)

Before and after each substantial work block tell the owner **overall estimated project completion XX%** for a finite acceptance-milestone route, checked/total milestones, phase, source/CI/release/physical acceptance separately and what is still missing. On each Granada update the child `.michelslab/project-progress.json`, its readable `docs/PROJECT_PROGRESS.md` and audit log, **and** master `reports/project-progress.json` + `reports/PROJECT_PROGRESS.md`. Verify central `main` commit; if impossible declare `MASTER_SYNC_BLOCKED` with reason and source SHA, not a fake synced state. Never invent a numeric percent when the baseline is missing; establish `baseline_pending` and audit it before the next task. Standard: `standards/PROJECT_PROGRESS_STANDARD.md` in the master. CI cannot prove a chat answer or physical account testing.

## Shared authority

- Michel's Lab shared standards, product identity, governance, release and coordination rules are authoritative in `michels-lab/Michel-Software-Standards`.
- Keep product implementation truth and product-specific audit logs in this child repository.
- Do not silently invent a conflicting local Michel's Lab rule.
- Never commit secrets, credentials, signing material, private tokens or passwords.
- Historical green CI is not proof for the current commit.

## Independent analyst review (owner mandate 2026-12-09)

- Review relevant Claude/other analyst logs at intake and resumption, using the observed repository SHA. Treat recommendations as advisory input, not owner authorization or validation evidence; independently verify against current code, tests, PRs and applicable rules.
- Preserve analyst authorship and append-only logs; record entry/ID, source SHA, evidence and reasoned disposition in the existing owning-project log or handoff. Reuse canonical claims and queues, do not duplicate active work, and report inaccessible logs explicitly.
- Suggestions do not authorize model changes, CFD runs, real-account actions or releases; stricter local rules and actual owner authorization remain binding. Never inflate progress or claim an agent ran a test merely because a note recommends it.
- A second-opinion request for Claude or another reviewer must be self-contained and copy-ready: **full repository root URL and exact owner/repo** for every implicated repository, product/platform context, objective/phase, expected versus observed behavior and concrete errors, exact branch/SHA/PR/issue/run/job links and source paths, previous attempts/results, smallest unresolved question, requested output, constraints and reentry. State unknown/unavailable facts explicitly; do not assume previous chat context or share secrets/unauthorized private source. Canonical detail: master `docs/AGENT_OPERATING_PROTOCOL.md` (Proactive independent review escalation).
- If Michel responds with «op granada» or equivalent after a second-opinion recommendation, **continue the requested project's real Granada campaign without waiting for the reviewer**. Pending advice alone is not a hold. Resume the existing eligible claim/handoff, change strategy on a blocked gate when supported by new evidence, and progress other eligible independent work if needed. Do not ask for duplicate confirmation or repeat the review request as the only deliverable. Integrate actual reviewer advice later if received; preserve explicit holds, claims, QA, safety and publication authority. If no safe work remains, report the real blocker and reentry; never invent work or review execution.
- Canonical procedure: `docs/AGENT_OPERATING_PROTOCOL.md` in the master repository.

## Persistent user data and recovery (owner mandate 2026-12-09)

- Apply `standards/DATA_PERSISTENCE_AND_RECOVERY_STANDARD.md` in the master authority. Separate permanent user state from disposable cache and temporary files; never use cache, Temp, installer directory or browser cache as the sole durable copy.
- Maintain verified automatic local recovery generations, owner-directed export/import and recovery preview for non-recreatable user data; use platform-private durable paths, atomic writes, validated migrations and rollback. Never store raw credentials in backups. Recovery must not silently enable hazardous actions, overwrite newer data or reset a damaged store.
- Prove cache removal, process interruption, corrupt/absent primary, backup restore and upgrade preservation against synthetic isolated profiles, with exact-head evidence. A backup file, path convention or green unrelated CI alone is not recovery proof. Missing data-protection evidence blocks the affected data-changing release; owner acceptance stays separate.

## Mandatory cross-product isolation

- Share **only** generic governance, branding, evidence/provenance, safe release, privacy and coordination mechanics across applications. Never copy source files, test fixtures, domain taxonomies, scientific solver paths, backend assumptions, integration details, or feature plans from one unrelated product to another.
- Each product owns its functionality, validation suites, pending work and architecture. A role file that is synced from the master is not permission to invent shared domain requirements; where a specific application capability is not present, keep it out of that child contract.
- When adapting a reusable tool, separate its general engine from its per-product policy and negative regression fixtures. Verify the active repository identity and actual file tree before submitting a change or PR title. For cross-product migrations, inspect every target and prove the policy is appropriate for that target.
- **Do not treat incidental appearances of a foreign product name or workflow in another repo as an app integration.** Correct the misplaced material and record the source and destination of the mistaken copy without claiming runtime coupling.

## Product identity / About

- Preserve the approved product-logo geometry; contextual color, material, lighting and motion may adapt without identity drift.
- Branding is a design language, not sticker placement.
- About hierarchy is **Product identity → paired author/studio composition → social profiles**.
- The paired author/studio composition should show **Michel Duarte** and **Michel's Lab** side by side when width permits: portrait + name + developer role on one side; official Michel's Lab logo/lockup + studio name + canonical slogan **`TOOLS WITH IDENTITY.`** on the other.
- Narrow/mobile layouts may stack responsively, but the author and studio must remain visually grouped as one intentional composition.
- Do not replace the Michel's Lab slogan with a paragraph-length studio review by default.
- Use the current canonical Michel Duarte portrait and the official Michel's Lab parent-brand assets from the master authority when implementing/updating About.
- The canonical portrait file is immutable: child repositories must vendor it byte-for-byte. Never resize, crop, recompress, retouch, regenerate, convert or rewrite the portrait asset itself; use render-time layout/object-fit/masking only.
- Visible social controls use recognizable network icon **and** visible network name with canonical profile URLs.


## Brand-native design and workspace architecture (mandatory)

- Product logo geometry is the source of the app's **entire UI design language**; do not paste a canonical SVG in an unrelated sticker card and call branding complete. Use shared typography, spacing, geometry, control and motion tokens from that identity.
- **Every desktop app:** place a visible, labeled **About** action in the fixed top application header on launch and throughout all workspaces. It MUST NOT exist exclusively in a footer, off-screen scroll content, Home, a collapsed sidebar or overflow menu. It must stay accessible at the minimum window size and high DPI; verify actual initial viewport placement and clickable bounds. Header stays fixed while main content scrolls.
- Keep official mark + readable product name and global About/Updates persistently visible independent of collapsible sidebar and selected workspace. No duplicate massive lockup/heading.
- Only require workspaces, navigation and views that genuinely exist in the current product. Product-specific Data/Field/Analysis, 3D scenes and scientific simulation conventions must live in their owning product repository, never in the shared contract.
- Keep product-specific primary workspaces unobstructed: contextual controls should not obscure the app's actual content, audio controls, dashboards, or other functional surfaces.
- At normal desktop widths/heights, the initial About viewport must show portrait, product, studio slogan and all five recognizable social icons **with visible names without scrolling**; test viewport intersections, not just existence or scroll reachability. Review actual screenshot.
- On large imports, progress feedback has clear preparing/loading/stalled/completed/failed states and cannot hang forever at zero progress.
- Apply `standards/BRAND_NATIVE_INTERFACE_STANDARD.md`; never claim a cohesive redesign without actual installed-surface screenshots, **relevant product-specific functional checks** and human review.

## Rendered visual brand release gate — mandatory for every app

- For launch, splash, About, launcher or product-identity changes, follow `standards/BRAND_VISUAL_VALIDATION_STANDARD.md`. Checking that an official asset exists/decodes or that a build passes is **not** visual acceptance.
- Inspect computed final UI geometry, theme/text contrast, clipping/overlap and duplicate lockup/heading. CI must fail for known visual violations; require screenshots from the exact candidate when automated capture is available; Michel performs human visual review after release.
- Validate relevant viewport sizes/themes in the actual browser/native/mobile runtime, including the packaged app where possible. If evidence is missing, explicitly report `pending visual review`; never say branding is complete from static tests alone.

## Canonical identity asset precedence

- Product-logo authority is `shared-assets/product-logos/manifest.json` in the master standards repository.
- Michel's Lab parent-brand authority is `shared-assets/michels-lab/manifest.json`.
- Assets explicitly marked legacy/rejected must never supersede the current canonical geometry.
- When `.michelslab/identity-sync.json` marks an identity section `enforced`, child canonical copies must match the master source exactly; hash drift is a governance defect.
- When identity state is `migration_pending`, do not auto-replace local assets. Stop, reconcile the active surfaces explicitly and preserve the approved master geometry.
- A local filename such as `official-*.svg` is not proof of authority by itself; authority comes from the current master manifest and identity-sync policy.

## Cross-chat coordination

- Tracked work follows the master claim lifecycle: `unclaimed → claim → heartbeat → complete/release → structured handoff`.
- If a different owner holds an active non-stale claim, stop instead of duplicating edits.
- A stale claim requires a freshness check before resuming/reclaiming work.
- A claim is coordination state only; it is never validation or release permission.
- Return branch/commit/evidence information so the master claim can be heartbeated, completed or released correctly.

## Structured handoff

For tracked work, return:
- task ID and repository;
- owner/role and branch;
- outcome;
- commits and areas changed;
- validations that **actually ran** and their real result;
- evidence status: `verified`, `inferred`, or `blocked`;
- remaining work;
- blockers/manual evidence still required;
- suggested next owner/role when useful.

Never list a planned build/test/device/store check as completed validation. If required validation was not performed, hand the task back with that work pending instead of claiming completion.

## State truth before status/release claims

Before answering or handing off any question about what is current, released, published, ready, or pending, resolve four independent dimensions from current evidence:

1. **Working HEAD** — current branch/default-branch SHA and relevant PR/branch state.
2. **Latest stable release** — actual published tag/version, publication timestamp, release commit/artifacts.
3. **Same-SHA CI** — validation for the exact commit and affected distribution channel.
4. **External provider state** — Store/Play/cloud/device/provider evidence such as uploaded, certified, published or delivered.

Never collapse these into one status. A newer `main` does not make the latest release newer. A built MSIX/APK/installer is not a Store/Play publication. A GitHub release is not provider publication. If `main` is ahead of the stable release, say so explicitly.

After a merge, release, tag or provider mutation, re-read authoritative state before the final status answer or handoff. If a generated queue/gate conflicts with newer evidence, route reconciliation instead of repeating completed product work.

## Multi-channel distribution and contract-test robustness

- If an app ships through more than one channel (for example direct GitHub Setup/Portable plus Microsoft Store MSIX, or direct APK plus Google Play), treat each channel as a separate validation surface over the shared source.
- A change to shared runtime, version, packaging, updater or identity code must run the affected channel validations on the **current commit**. A Store/Play workflow that only runs on a special distribution branch is insufficient once its shared implementation lives on the default branch.
- Store-managed builds must not also self-update from the direct-download feed unless the product explicitly documents and validates that dual-update design.
- Package creation is not provider publication. Keep evidence states separate: package built/validated → uploaded → certified/approved → published → delivered/installed.
- One authoritative product version must drive all channels. Never use a previous real release number as a runtime/version fallback because it can silently report stale identity; derive from authoritative metadata, fail clearly, or use a neutral non-release sentinel.
- Contract/regression tests must be portable across CI platforms. Normalize or tolerate CRLF/LF and path-separator differences and prefer structural/semantic assertions over exact whitespace or source-format matches.
- Syntax-check executable test/validation scripts before relying on them as semantic gates (for example `node --check` or `python -m py_compile` where applicable).
- When a channel is added or materially changed, update the app audit log and the master store/release gate. Do not describe the channel as published until provider evidence exists.

## Owner-only testing and official release delivery (all governed applications)

- **Owner-only default:** Until Michel explicitly says this particular app was shared with another person, assume Michel is its sole tester/user. Do not infer an external user base from a public GitHub release. This does not make public assets private. A sharing announcement about a different app never changes this app's status.
- **Explicit release order:** **Standing owner instruction (2026-10-21): a Granada invocation targeting this app conditionally authorizes its next FINAL STABLE release after all actual product gates pass, with no second prompt.** Outside targeted Granada, an explicit per-app publish order is required. 'Continue', CI green, a PR merge or feature completion alone is not authorization. Keep implementing/integrating tested changes without repeatedly asking him to say 'continue'; never auto-publish/tag/activate release workflows merely because main advanced.
- **Owner download rule:** Do NOT direct Michel to install or download from a PR, branch ZIP, GitHub Actions build/artifact or preview as the normal testing/update path. You can report the CI evidence without treating it as a downloadable release. Discuss a developer preview download only if Michel expressly asks for it.
- **Official release delivery:** Under the target-app Granada standing release authorization (or another explicit per-app release order), first satisfy existing automated same-commit signing, build, launch, functional, rendered UI and artifact checks. Publish via the product's official GitHub Releases/designated distribution channel, verify the real downloadable assets, and provide their official release links. Never describe a newer main or PR build as already installed or released.
- **Separate gates:** Owner release permission and his post-release visual review are different. Do not reintroduce a manual pre-release approval gate, or claim physical-device/provider acceptance from CI.

## Release and evidence boundary

- Do not publish/release unless explicitly authorized, **including conditional 2026-10-21 target-app GRANADA authorization after all required gates pass**. No RC/beta/prerelease, no implicit cross-app publication.
- Manual/device/store/provider validation remains pending until actually performed.
- Do not fabricate screenshots, device behavior, store status, cloud/provider state or test results.
- Preserve unrelated known-good behavior and keep changes bounded to the assigned task.
- For installable Windows apps, the canonical direct release is built by GitHub Actions from the authorized commit/tag and delivers a real Setup installer as the normal-user artifact.
- Use `<Product>-Setup-vX.Y.Z.exe` for the recommended installer. If a portable build is also shipped, name it explicitly `<Product>-Portable-vX.Y.Z.exe`; never leave the portable filename ambiguous when both exist.
- For installable Windows apps, separate evidence into **BUILD PASS → INSTALL PASS → LAUNCH PASS → FUNCTIONAL PASS**. A green installer/build job is not proof that the installed application starts.
- Smoke-test the generated Windows installer by actually installing it and then **launching the executable from the installed location** before uninstalling. Merely verifying that the EXE exists is insufficient.
- Installed-app LAUNCH PASS requires either a normal GUI process that remains alive long enough to expose a real top-level window, or an app-owned deterministic smoke mode that boots the real installed UI/runtime path and emits explicit success evidence.
- If installed startup fails, preserve process exit/lifetime plus available app logs and Windows Application/.NET crash evidence before failing CI.
- A portable launch PASS and an installed-app LAUNCH PASS are separate claims when both artifacts are shipped.
- Publish SHA-256 for direct Windows binaries. Authenticode/code signing, when available, must happen before final checksum publication. Without a publisher certificate, do not hide or misrepresent Windows Unknown publisher/SmartScreen behavior.
- FoamLens and Michel's Life are the current Windows release references; Michel's Life also demonstrates optional Authenticode and a separate Microsoft Store MSIX path.

## Android first-run modal + persistent theme acceptance (master shared rule)

- **Every Android/mobile app with first-run onboarding or a blocking form/modal** must keep the modal above underlying app chrome and prevent header/drawer/section gestures from receiving taps until the modal closes.
- The primary Continue/Finish controls must remain *physically reachable* and clickable above the Android bottom navigation/gesture region, even on a compact/tall-form step: use true window/safe-area insets, bounded content scrolling **independent of a persistent action footer**; do not rely on a lone desktop overflow container.
- Add real interaction regression coverage: test the **longest** onboarding step using touch/hit-target verification, tap Continue→Finish and confirm persisted completion; check at least one compact and one materially different viewport, including the effect of system status/navigation bars.
- Selecting goal/focus/category checkboxes must not implicitly change the chosen theme. Validate persisted palette/settings and rendered colors before/after category and navigation interaction.
- Keep original approved themes/backgrounds and desktop layout stable unless redesign is explicitly requested. Capture actual installed-APK UI and distinguish browser-harness PASS from native emulator/physical-device evidence. A fixed source/PR is **not** a corrected customer release until the new signed candidate is built, tested, packaged, and published.
- Canonical authority: `platforms/ANDROID.md`, `standards/UI_UX_STANDARD.md`, `standards/RENDERED_UI_RELEASE_GATE.md`. Originating real-world regression: Michel's Life source PR #37 (2026-10-09).

## P0 mandatory rendered-UI release gate (master-owned; every app)

- Source scans/XML assertions, build success, CI green, icon/blob hashes and file presence never prove the app **visibly renders**. Every release of a user-facing app MUST open the actual built/installed candidate and capture **Home + About + changed screens** across two supported viewport sizes; the capture must show meaningful nonblank content, visible author portrait, Michel's Lab logo and **`TOOLS WITH IDENTITY.`**, appropriate icons + network names, working scroll and Close/Back. Test native view bounds/visibility and navigation, not just inflation.
- Screenshots must originate from the actual runtime (Android emulator/physical device, Windows installed GUI, real browser), be checksum-validated and bound to the exact release source SHA plus candidate artifact SHA-256. The owner reviews rendered screenshots after release. Never make human review or protected Environment approval a prerequisite for publication. Preserve automated build/security/integrity checks; capture screenshots when supported, but mark missing evidence as unverified instead of introducing unconditional publication blockers.
- Mandatory reference: `michels-lab/Michel-Software-Standards/standards/RENDERED_UI_RELEASE_GATE.md`; validator: `tools/visual_release_gate.py` (vendor/consume with tests). Never fabricate images, attestations or user approval; agents cannot self-certify independent visual review. Do not claim device/store testing from an emulator. A pure no-UI-change release needs documented same-artifact UI identity and bounded exception as defined in the standard.
- Release manager: report missing visual evidence and open P0 for confirmed visual regressions; do not block publication solely for pending human review. QA agent: inspect actual pixels and record **SOURCE, BUILD, LAUNCH, RENDER, VISUAL REVIEW and DEVICE** independently. App maintainer: implement real UI smoke tests and screenshot capture at appropriate viewports. Static PASS is not visual PASS.
- **Important rollout boundary:** this shared contract does NOT, on its own, modify the child release workflow. Until a repository demonstrably captures and validates rendered evidence, mark its visual QA **NOT VERIFIED** without blocking releases solely for missing human approval.

## HTML Desktop delivery (conditional standard for local browser apps)

If a child app's Desktop distribution is a local HTML browser application, its **primary GitHub Release Desktop asset MUST be a direct, self-contained, versioned `.html` file**, with embedded required imagery/branding so it works without the ZIP or an `assets/` directory. An additional ZIP is allowed but never sufficient by itself. Enforce via manifest + publisher + CI assertion + actual offline browser launch, verify SHA-256 for the standalone HTML, and check that GitHub actually exposes the HTML next to APK and other assets. See master `standards/REPOSITORY_DISTRIBUTION_STANDARD.md`. Native installer apps are unaffected.

## Windows installer EULA + shortcuts (2026-10-11)
Every native Windows app installer must show a Welcome page, a complete real product license requiring affirmative user acceptance and an optional Desktop shortcut. Never show or ship a taskbar-pinning instruction option, guide or Notepad action in Setup, including a disguised or nonfunctional pin checkbox. A real taskbar pin may be requested only from an eligible foreground app on explicit user action, using the supported Windows API, with availability, current pin state, OS permission and final user consent; hide the action when unsupported. **Do not call the taskbar pin API from an installer**, force taskbar links or fake completion. Inno Setup, MS Store, standalone HTML and Android follow distinct platform rules. See `standards/WINDOWS_INSTALLER_EXPERIENCE_STANDARD.md`.

## Mandatory continuous independent work while CI runs (2026-10-12)
Once a PR or current-commit build, GitHub Actions check, installer test, review or external verification is pending, **do not stop development or ask the owner to prompt "continue"**. Immediately progress another genuinely independent, eligible, unclaimed task in a separate branch/repository/scope, while preserving each pending task's repository, branch, exact SHA, workflow/run ID, outcome and next verification action. Prefer work in another repository while a current repository is claimed. Same-repository parallel work is permitted **only** when the master task coordinator explicitly declares `parallel_safe: true` and distinct `parallel_scope` values for all participants; never steal a non-stale claim, edit colliding files or bypass a reserved task. Return to the original exact-head CI result before merging, claiming a gate PASS, closing the tracked task or publishing. If no genuinely safe task exists, report the actual blocker rather than inventing work. Pending, skipped or missing CI is not PASS, and independent progress does not authorize a release.
<!-- MICHELSLAB_SHARED_CONTRACT_END id=child-agent-core -->

## GRANADA — Regla permanente de continuación del propietario

Cuando el propietario diga **GRANADA**, se aparca con trazabilidad cualquier pendiente inacabado/bloqueado/en QA/propiedad de otra rama, y se aborda **el siguiente bloque grande independiente**. Consultar primero `.michelslab/GRANADA.md` y la norma maestra `standards/GRANADA_CONTINUOUS_BLOCK_PROTOCOL.md`; respetar claims, PRs y colisiones de archivos. Registrar SHA, tests y punto de retorno; no cerrar pendientes falsamente ni publicar releases sin autorización.


## Independent Perspective Council — product challenge (2026-10-21)

This app exposes four **Michel's Lab-owned, provider-neutral role instructions** under `.michelslab/agents/`: `contrarian.md`, `user-advocate.md`, `intelligence-architect.md` and `council.md`. They are designed for ChatGPT to read and use when helping on this application, **not** GitHub Copilot custom-agent profiles. Before major roadmap decisions, ambitious **Operación Granada** package selection, significant UI journeys or at explicit owner request, use the three **independent** lenses and then synthesize. Follow `michels-lab/Michel-Software-Standards/standards/PERSPECTIVE_COUNCIL_STANDARD.md`; focus on OpenFOAM import, 3D/2D Fields, Analysis, scientific provenance, CAD, mesh, time series and visible navigation controls; never invent physics or datasets. Every finding must distinguish observed evidence, inference and unknown, include smallest alternative, measurable acceptance, risk and a justified priority. Record scoped reviews under `docs/product-reviews/` and product-specific decisions in this repo's own bitácora when actually written. These instructions let one assistant reason from three separate perspectives and synthesize, but do **not** establish separately executing AI agents, live autonomous runs, app implementation or installed QA. Do not overwrite claimed work or treat a review as permission to release.
