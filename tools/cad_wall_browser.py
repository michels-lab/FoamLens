"""Exercise the actual CAD scripts and ZIP downloads on synthetic Foundation meshes.

Uses the hosted runner's Chrome + ChromeDriver. No package download, WSL,
simulated DOM, solver or user data. The only injected input is the mesh receipt.
"""
import csv
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile
from pathlib import Path
from urllib import request, error


def browser_test(root, driver, work):
    for line in driver.stdout:
        found = re.search(r"started successfully on port (\d+)", line)
        if found:
            break
    else:
        raise RuntimeError("ChromeDriver did not start")
    endpoint = "http://127.0.0.1:" + found[1] + "/session"

    def post(path, value):
        req = request.Request(endpoint + path, data=json.dumps(value).encode(),
                              headers={"Content-Type": "application/json"})
        try:
            with request.urlopen(req, timeout=45) as response:
                return json.load(response)["value"]
        except error.HTTPError as err:
            raise RuntimeError(err.read().decode()[:1600]) from err

    options = {"args": ["--headless", "--window-size=1440,900"],
               "prefs": {"download.default_directory": str(work),
                         "download.prompt_for_download": False,
                         "profile.default_content_setting_values.automatic_downloads": 1}}
    session = post("", {"capabilities": {"alwaysMatch": {
        "browserName": "chrome", "goog:chromeOptions": options}}})
    endpoint += "/" + session["sessionId"]

    def js(script, *args):
        return post("/execute/sync", {"script": script, "args": args})

    def download():
        dest = work / "FoamLens-mesh-geometry.zip"
        assert not dest.exists()
        js("document.getElementById('msMetricExport').click()")
        for _ in range(150):
            if dest.exists() and zipfile.is_zipfile(dest):
                break
            time.sleep(.1)
        else:
            raise RuntimeError("Missing actual ZIP download")
        with zipfile.ZipFile(dest) as archive:
            assert archive.testzip() is None
            def rows(name):
                return list(csv.DictReader(io.StringIO(archive.read(name).decode())))
            result = (json.loads(archive.read("provenance.json")),
                      rows("metric.csv"), rows("wall-columns.csv"))
        dest.unlink()
        return result

    frontend = Path(__file__).resolve().parents[1] / "desktop/src/FoamLensDesktop/frontend"
    html = work / "test.html"
    html.write_text("""<!doctype html><meta charset="utf-8"><div id="dataImportMore"></div>
        <script>window.errors=[];window.onerror=m=>errors.push(m);function flUi(a,b){return b}</script>
        <script src="v24-cad-surface-inspector.js"></script>
        <script src="v24-z-cad-blockmesh-designer.js"></script>""", encoding="utf-8")
    for name in ("v24-cad-surface-inspector.js", "v24-z-cad-blockmesh-designer.js"):
        shutil.copyfile(frontend / name, work / name)
    post("/url", {"url": html.as_uri()})
    print("Chrome", session["capabilities"]["browserVersion"], flush=True)
    errors = js("document.getElementById('cgLaunch').click();return window.errors")
    assert not errors, errors
    summary = json.loads((root / "summary.json").read_text())
    controls = json.loads((root / "cuboid-region-fixtures.json").read_text())[0]["structuredControls"]
    assert len(controls) == 2
    for plan in reversed(controls):
        folder = root / plan["name"]
        status = summary["scenarios"][plan["name"]]
        assert status["passed"]
        quality = next(v for v in status["quality"] if v["file"] == "checkMesh.log")
        files = {"constant/polyMesh/" + s: (folder / "constant/polyMesh" / s).read_text()
                 for s in ("points", "owner", "faces", "boundary", "neighbour")}
        receipt = dict(schema="foamlens/native-cartesian-mesh/1", originalCaseModified=False,
                       meshGenerated=True, generationExit=0, generationUtility="blockMesh",
                       version=summary["version"], files=files, plannedCells=plan["expectedCells"],
                       structuredWallPlan={**plan["payload"]["structuredWall"], "wallFaces": plan["wallFaces"]},
                       qualityStatus=quality["status"], checkMeshExit=quality["exitCode"])
        state = js("""
            const r=arguments[0], el=id=>document.getElementById(id);
            r.structuredWallEvidence=msCore.structuredWallEvidence(r);
            window.FoamLensLoadGeneratedMesh(r,'Foundation fixture');
            return [el('msWallControl').checkVisibility(),el('msWallLayer').options.length,
                    el('msLayerMapControl').checkVisibility(),el('msMetricExport').disabled]
        """, receipt)
        assert state == [True, len(plan["widthsM"]), False, True], state
        with (folder / "wall-widths.csv").open() as f:
            expected = list(csv.DictReader(f))
        for index, target in enumerate(plan["widthsM"]):
            result = js("""
                const el=id=>document.getElementById(id), s=el('msWallLayer');
                s.value=String(arguments[0]);s.dispatchEvent(new Event('change'));
                if(!el('msMetricExport').disabled)throw Error('Stale export available');
                el('msWallShow').click();el('msThreshold').click();
                return [el('msView').querySelectorAll('polygon').length,el('msComputedStatus').textContent,
                        el('msView').querySelector('svg')?.checkVisibility(),window.errors]
            """, index)
            assert result[0] == 1536 and result[2] and not result[3], result
            meta, values, rows = download()
            assert meta["threshold"] == [target, target] and meta["layer"] == index + 1, meta
            assert rows == expected and len(rows) == 1536 * len(plan["widthsM"])
            assert len(values) == meta["selectedCount"] == 1536
            assert {s["id"]: float(s["value"]) for s in values} == {
                s["face_id"]: target for s in rows if int(s["layer"]) == index + 1}
            js("""document.getElementById('msLow').value='10';
                  document.getElementById('msHigh').value='11';
                  document.getElementById('msThreshold').click()""")
            meta, values, rows = download()
            assert not rows and not values and meta["selectedCount"] == 0
            print("BROWSER_WALL_ZIP", summary["version"], plan["name"], index + 1, result, flush=True)
        state = js("""
            const el=id=>document.getElementById(id),m=el('msMode');
            m.value='a';m.dispatchEvent(new Event('change'));
            return [el('msWallControl').checkVisibility(),el('msMetricExport').disabled,window.errors]
        """)
        assert state == [False, True, []], state
    request.urlopen(request.Request(endpoint, method="DELETE"), timeout=10).close()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        with subprocess.Popen(["chromedriver", "--port=0"], stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT, text=True) as process:
            try:
                browser_test(Path(sys.argv[1]), process, Path(directory))
            finally:
                process.terminate()
