"""Actual Bash staging verifier regression; no OpenFOAM execution or Windows claim."""
import hashlib
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
from textwrap import dedent

root = Path(__file__).resolve().parents[2]
native = (root / "desktop/src/FoamLensDesktop/NativeCartesianMesh.cs").read_text()
m = re.search(r'StagingVerifier = """\n(.*?)\n\s*"""', native, re.S)
assert m, "Production staging verifier not found"
verifier = dedent(m.group(1))
for scenario in ("valid", "wrong-bytes", "missing", "extra", "duplicate", "traversal",
                 "absolute", "bad-hash", "missing-newline", "symlink", "directory-link",
                 "fifo", "blank", "space-root"):
    with TemporaryDirectory(prefix="FoamLens stage ") as td:
        p = Path(td)
        (p / "system").mkdir()
        (p / "system/controlDict").write_bytes(b"FoamLens\n")
        (p / "source.msh").write_bytes(b"original\r\n")
        names = ("system/controlDict", "source.msh")
        manifest = "".join(f"{hashlib.sha256((p/name).read_bytes()).hexdigest()}  {name}\n" for name in names)
        if scenario == "wrong-bytes": (p/"source.msh").write_bytes(b"modified")
        if scenario == "missing": (p/"source.msh").unlink()
        if scenario == "extra": (p/"extra").write_bytes(b"a")
        if scenario == "duplicate": manifest += manifest.splitlines()[0] + "\n"
        if scenario == "traversal": manifest = manifest.replace("source.msh", "system/../source.msh")
        if scenario == "absolute": manifest = manifest.replace("source.msh", "/source.msh")
        if scenario == "bad-hash": manifest = "x" + manifest[1:]
        if scenario == "missing-newline": manifest = manifest.rstrip("\n")
        if scenario == "symlink":
            (p/"source.msh").unlink()
            (p/"source.msh").symlink_to(p/"system/controlDict")
        if scenario == "directory-link": (p/"extra-link").symlink_to(p/"system", target_is_directory=True)
        if scenario == "fifo": os.mkfifo(p/"pipe")
        if scenario == "blank": manifest = ""
        result = subprocess.run(["bash", "-c", verifier + '\nfl_verify_staging "$1"', "fixture", manifest],
                                cwd=p, capture_output=True, timeout=5)
        assert (result.returncode == 0) == (scenario in ("valid", "space-root")), (scenario, result.stderr)
        print(scenario, "PASS")
assert native.index('fl_verify_staging "${5:-}"') < native.index("timeout --kill-after=5s 90s gmshToFoam")
assert 'await VerifyStagingReceiptAsync(dir,stagingInputs,stagingNonce,token)' in native
print("14 actual Bash staging verifier scenarios passed (not native meshing).")
