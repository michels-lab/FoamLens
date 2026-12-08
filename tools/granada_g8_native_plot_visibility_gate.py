#!/usr/bin/env python3
"""Evidence-only G8 compact chart visibility gate on real Windows screenshot PNGs.

Not OCR, not a physics calibration and not visual sign-off. Checks that the
light chart content spans a substantial portion of the real compact workspace,
so G7's squeezed 220px Time Series plot cannot be silently accepted again.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import re
from pathlib import Path

from PIL import Image

SCHEMA = "foamlens/granada-g8-compact-canvas-geometry/1"


def longest_light_run(image: Image.Image, y: int) -> int:
    row = image.crop((0, y, image.width, y + 1))
    longest = 0
    current = 0
    for red, green, blue in row.getdata():
        if red >= 228 and green >= 228 and blue >= 228:
            current += 1
            longest = max(longest, current)
        else:
            current = 0
    return longest


def inspect(path: Path) -> dict:
    with Image.open(path) as source:
        source.verify()
    with Image.open(path) as source:
        image = source.convert("RGB")
    width, height = image.size
    if width != 640 or height != 900:
        raise ValueError(f"{path}: expected actual 640x900 WebView2 compact frame; got {width}x{height}")
    # Never use the top header or footer for a passing score. At least 5 rows
    # of the actual scientific content must have a wide, continuous graph area.
    rows = list(range(415, min(height - 180, 700), 15))
    runs = [longest_light_run(image, y) for y in rows]
    qualifying = [length for length in runs if length >= 480]
    return {"file": path.name, "viewport": [width, height],
            "min_required_chart_span_px": 480, "peak_chart_span_px": max(runs, default=0),
            "qualifying_content_rows": len(qualifying), "sample_rows": len(rows),
            "result": "PASS" if len(qualifying) >= 5 else "FAIL"}


def exact_images(manifest: Path, source_sha: str) -> list[tuple[str, Path]]:
    """Select ONLY the two source-bound, original compact Time Series PNGs.

    Full G5 receipt/installer/portable verification is mandatory in the caller
    workflow; this adds its own exact compact slot, path and SHA check.
    """
    if not re.fullmatch(r"[0-9a-f]{40}", source_sha):
        raise ValueError("Expected exact original source SHA")
    doc = json.loads(manifest.read_text(encoding="utf-8"))
    if (doc.get("schema") != "michelslab-rendered-ui-v1"
            or doc.get("source_commit") != source_sha):
        raise ValueError("Wrong G5 source commit or schema")
    root = manifest.parent.resolve()
    shots = doc.get("screenshots")
    if not isinstance(shots, list):
        raise ValueError("No original screenshot slots")
    records = []
    for variant in ("installed", "portable"):
        matches = [r for r in shots if isinstance(r, dict)
                   and r.get("platform") == "windows"
                   and r.get("runtime_variant") == variant
                   and r.get("surface") == "time-series"
                   and r.get("viewport") == "compact"]
        if len(matches) != 1:
            raise ValueError(f"{variant}: expected one compact Time Series slot")
        shot = matches[0]
        relative = f"{variant}/time-series-compact.png"
        if shot.get("path") != relative or (shot.get("width"), shot.get("height")) != (640, 900):
            raise ValueError(f"{variant}: wrong original compact screenshot identity")
        path = (root / relative).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError(f"{variant}: original screenshot missing or outside evidence root")
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest != shot.get("sha256"):
            raise ValueError(f"{variant}: actual original compact PNG SHA differs")
        records.append((variant, path))
    return records


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--source-sha", required=True)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    records = []
    error_text = None
    try:
        for variant, image in exact_images(args.manifest, args.source_sha):
            records.append({"variant": variant, **inspect(image)})
    except (ValueError, FileNotFoundError, OSError) as error:
        error_text = str(error)
    report = {"schema": SCHEMA, "source_commit": args.source_sha,
              "human_visual_approved": False, "records": records,
              "all_passed": error_text is None and len(records) == 2 and all(r["result"] == "PASS" for r in records),
              "error": error_text,
              "limits": "Original light-chart footprint only; not theme-independent, axis correctness, interaction, physical DPI or aesthetics."}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["all_passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
