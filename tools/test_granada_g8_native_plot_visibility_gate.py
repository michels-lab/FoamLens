#!/usr/bin/env python3
"""Positive/negative regression for measurable original G8 compact plot footprint."""
import importlib.util
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image, ImageDraw

module_path=Path(__file__).with_name("granada_g8_native_plot_visibility_gate.py")
spec=importlib.util.spec_from_file_location("native_g8_plot", module_path)
gate=importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class G8NativePlotVisibilityTests(unittest.TestCase):
    def create_image(self, directory, left, right, top=425, bottom=675):
        path=Path(directory)/"native.png"
        image=Image.new("RGB",(640,900),(10,21,36))
        ImageDraw.Draw(image).rectangle((left,top,right,bottom),fill=(255,255,255))
        image.save(path)
        return path

    def test_wide_chart_passes(self):
        with tempfile.TemporaryDirectory() as temp:
            m=gate.inspect(self.create_image(temp,21,618))
            self.assertEqual(m["result"],"PASS")
            self.assertGreater(m["peak_chart_span_px"],580)

    def test_old_cramped_chart_fails(self):
        with tempfile.TemporaryDirectory() as temp:
            m=gate.inspect(self.create_image(temp,405,624))
            self.assertEqual(m["result"],"FAIL")
            self.assertLess(m["peak_chart_span_px"],230)

    def test_false_white_header_not_counted(self):
        with tempfile.TemporaryDirectory() as temp:
            m=gate.inspect(self.create_image(temp,5,635,top=20,bottom=90))
            self.assertEqual(m["result"],"FAIL")

    def test_short_white_flash_not_counted(self):
        with tempfile.TemporaryDirectory() as temp:
            m=gate.inspect(self.create_image(temp,10,630,top=450,bottom=465))
            self.assertEqual(m["result"],"FAIL")

    def make_manifest(self, directory):
        root = Path(directory)
        sha = "a" * 40
        shots = []
        for variant in ("installed", "portable"):
            folder = root / variant
            folder.mkdir()
            temp = self.create_image(folder, 21, 618)
            png = folder / "time-series-compact.png"
            temp.rename(png)
            shots.append({"platform": "windows", "runtime_variant": variant,
                          "surface": "time-series", "viewport": "compact",
                          "path": f"{variant}/time-series-compact.png",
                          "width": 640, "height": 900,
                          "sha256": hashlib.sha256(png.read_bytes()).hexdigest()})
        doc = {"schema": "michelslab-rendered-ui-v1", "source_commit": sha, "screenshots": shots}
        manifest = root / "manifest.json"
        manifest.write_text(json.dumps(doc), encoding="utf-8")
        return manifest, sha, doc

    def test_exact_original_manifest_slots(self):
        with tempfile.TemporaryDirectory() as temp:
            manifest, sha, doc = self.make_manifest(temp)
            self.assertEqual([r[0] for r in gate.exact_images(manifest, sha)], ["installed", "portable"])
            with self.assertRaises(ValueError):
                gate.exact_images(manifest, "b" * 40)

    def test_duplicate_missing_swapped_or_tampered_rejected(self):
        with tempfile.TemporaryDirectory() as temp:
            manifest, sha, doc = self.make_manifest(temp)
            originals = doc["screenshots"]
            variants = [
                originals + [originals[0]],
                originals[:1],
                [{**originals[0], "path": "../time-series-compact.png"}, originals[1]],
                [{**originals[0], "sha256": "0" * 64}, originals[1]],
                [originals[0], {**originals[1], "width": 1140}],
                [{**originals[0], "path": originals[1]["path"]}, originals[1]],
            ]
            for shots in variants:
                manifest.write_text(json.dumps({**doc, "screenshots": shots}), encoding="utf-8")
                with self.assertRaises(ValueError):
                    gate.exact_images(manifest, sha)
            manifest.write_text(json.dumps(doc), encoding="utf-8")
            (Path(temp) / "portable" / "time-series-compact.png").write_bytes(b"tampered")
            with self.assertRaises(ValueError):
                gate.exact_images(manifest, sha)

    def test_viewport_identity_fails_closed(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)/"native.png"
            Image.new("RGB",(1200,900),(255,255,255)).save(path)
            with self.assertRaises(ValueError):gate.inspect(path)


if __name__=="__main__":
    unittest.main()
