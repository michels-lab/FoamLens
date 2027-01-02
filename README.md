<div align="center">

<h1>FoamLens</h1>
<p>Scientific analysis and post-processing for OpenFOAM — from raw case data to clear, reproducible engineering insight.</p>
<p><strong>Windows desktop · Local web · English / Español</strong></p>
<p><a href="https://github.com/michels-lab/FoamLens/releases/latest"><strong>Download latest release</strong></a> · <a href="docs/DOCUMENTATION_INDEX.md">Documentation</a> · <a href="docs/PROJECT_PROGRESS.md">Project status</a></p>
<p>A scientific tool by <strong>Michel's Lab</strong>.</p>
<p><img src="docs/assets/presentation/readme-hero.png" alt="Simulation to insight — official FoamLens mark and real MasterProject C14-3DA temperature samples at 9.9 seconds" width="1280"></p>

</div>

<!-- Repository presentation: keep this landing page current and concise.
     Put detailed release history in CHANGELOG.md and technical evidence in docs/GIT_AUDIT_LOG.md.
     Verify the stable version and asset URLs against GitHub Releases before changing them.
     Use only authentic, public-safe product media; never commit private QA captures. -->

---

FoamLens helps researchers and engineers discover, inspect, compare, analyze, and export OpenFOAM simulation data in a focused desktop workspace. It brings 3D field visualization, spatial profiles, time-series analysis, solver diagnostics, and scientific exports together without requiring a separate plotting script for every task.

## Download for Windows

**Latest stable release: [FoamLens Desktop v1.8.40](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.40) · Windows · 29 December 2026**

| Windows distribution | Download | Integrity |
| --- | --- | --- |
| **Setup** — standard installation | [FoamLens-Setup-v1.8.40.exe](https://github.com/michels-lab/FoamLens/releases/download/v1.8.40/FoamLens-Setup-v1.8.40.exe) | [SHA-256](https://github.com/michels-lab/FoamLens/releases/download/v1.8.40/FoamLens-Setup-v1.8.40.exe.sha256) |
| **Portable** — run without installing | [FoamLens-Portable-v1.8.40.exe](https://github.com/michels-lab/FoamLens/releases/download/v1.8.40/FoamLens-Portable-v1.8.40.exe) | [SHA-256](https://github.com/michels-lab/FoamLens/releases/download/v1.8.40/FoamLens-Portable-v1.8.40.exe.sha256) |

Download both an executable and its matching checksum file. Verify the downloaded file before running it:

```powershell
Get-FileHash .\FoamLens-Setup-v1.8.40.exe -Algorithm SHA256
```

Compare the resulting hash with the value in the matching `.sha256` file. The [release page](https://github.com/michels-lab/FoamLens/releases/tag/v1.8.40) is the source of truth for published binaries; source changes and pull-request builds are not substitutes for an official release.

---

## Explore, analyze and export

- **Discover OpenFOAM data.** Import case folders and inspect regions, physical times, fields, dimensions, boundary patches, dictionaries, solver logs, and `postProcessing` outputs in the Data Catalog.
- **Explore 3D fields.** Inspect scalar and vector data associated with cells, internal faces, and points; navigate physical time; use slices, iso-surfaces, probes, glyphs, and streamlines.
- **Compare cases and views.** Work with up to four 3D viewports, independently selecting cases, regions, fields, components, and physical times. Link views when useful and compare only compatible quantities and meshes.
- **Analyze engineering results.** Work with time series, spatial profiles, solver logs, convergence and energy diagnostics, phase-change and momentum metrics, and simulation-versus-experiment comparisons.
- **Export scientific figures and media.** Create high-resolution figures and export PNG, SVG, CSV, and 3D animations/video with source and physical-time context.
- **Work in your language and preferred theme.** Use the English or Spanish interface, light or dark appearance, and locally persisted visual preferences.

FoamLens keeps distinct data types in their appropriate workspaces. It preserves source context and does not invent missing numeric boundary values or silently treat incompatible datasets as equivalent.

## Real engineering examples

FoamLens was developed for real OpenFOAM workflows. These portfolio figures use existing [MasterProject](https://github.com/michels-lab/MasterProject) research data. They are independently rendered from the identified public sources, not screenshots of FoamLens or claims of scientific acceptance.

![Case A C14-3DA: native sample positions in 3D and horizontal temperature profiles at 9.9 seconds](docs/assets/presentation/masterproject-case-a-temperature.png)

*Case A · C14-3DA · 9.9 s · 16 native sampling lines, 1,220 recorded points. Temperature in kelvin; no volumetric field reconstructed.*

![Case B C3D-05: actual QuickCup mold and metal domain STEP geometry](docs/assets/presentation/masterproject-case-b-cad.png)

*Case B · C3D-05 · original CAD geometry. Component colors identify mold and metal, not temperature. [Source and provenance](docs/audits/2026-12-30-repository-presentation.md).*

## A look inside FoamLens

![FoamLens native Windows QA Home screen, showing the local OpenFOAM analysis workspace and its three entry actions](docs/assets/presentation/home-v1.8.40.png)

*Authentic Home screen from the installed Windows v1.8.40 QA capture (December 29, 2026). The frontend identifies itself as v51; this screenshot is not a demonstration of scientific validation or of a particular published binary.*

## Choose your edition

### FoamLens Desktop for Windows

The desktop edition combines the FoamLens interface with a native **C# / .NET 8 / WinForms / WebView2** host for project-folder access and background processing.

- **Setup:** standard Windows installation.
- **Portable:** self-contained executable for portable use.
- **Updates:** checks official GitHub Releases; installation remains user-controlled and installer integrity is verified with SHA-256.

Use the [latest Windows release](https://github.com/michels-lab/FoamLens/releases/latest) for current downloads and release-specific information.

### FoamLens Web

The web edition runs in a modern desktop browser:

1. Download or clone this repository.
2. Open `index.html` in your browser.
3. Load OpenFOAM files or select a project or post-processing folder.

The web edition processes simulation data locally in the browser.

## Documentation and project status

- [Documentation index](docs/DOCUMENTATION_INDEX.md) — product guides, specifications, and engineering references.
- [Project progress](docs/PROJECT_PROGRESS.md) — current milestones and outstanding work.
- [Development audit](docs/GIT_AUDIT_LOG.md) — source changes, CI evidence, published binaries, and owner acceptance kept distinct.
- [Infrastructure audit](docs/INFRASTRUCTURE_AUDIT.md) — infrastructure and workflow findings.
- [Changelog](CHANGELOG.md) — detailed historical release and change record.
- [Repository presentation audit](docs/audits/2026-12-30-repository-presentation.md) — branding provenance and documentation-only change scope.
- [Issues](https://github.com/michels-lab/FoamLens/issues) · [Pull requests](https://github.com/michels-lab/FoamLens/pulls) · [GitHub Actions](https://github.com/michels-lab/FoamLens/actions)

A merged source change does not, by itself, mean that it is included in a published installer. Check the release page for distributed versions and the audit log for validation evidence.

## About FoamLens

Created by **Michel Armando Duarte Flores**, Materials Engineer working in metallurgical engineering research, as part of **Michel's Lab — TOOLS WITH IDENTITY.**

- GitHub: [@realmichelduarte](https://github.com/realmichelduarte)
- LinkedIn: [Michel A. Duarte Flores](https://www.linkedin.com/in/realmichelduart/)
- Instagram: [@realmichelduarte](https://instagram.com/realmichelduarte)

FoamLens is an independent third-party tool. It is not affiliated with or endorsed by the OpenFOAM project or its distributors.

## License

**Proprietary — All Rights Reserved.** This repository is public for viewing, demonstration, portfolio, and source review only. Public availability does not grant permission to copy, modify, redistribute, rebrand, sell, reuse, or incorporate this software into other projects.

See [LICENSE](LICENSE) for the complete terms.

© 2026 Michel Armando Duarte Flores. All Rights Reserved.

---

FoamLens is a standalone scientific tool. It does not require MasterProject or another coordination hub; scientific source data and physical validation remain with their producing projects.
