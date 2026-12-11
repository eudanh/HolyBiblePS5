"""Fetch and verify pinned public build dependencies on PC/CI; never contacts a console."""
from pathlib import Path
import io
import subprocess
import sys
import tarfile
import zipfile
from framework_source import prepare_framework
from build_inputs import prepare_build_inputs

root = Path(__file__).resolve().parents[1]
framework = root / "vendor/ps5-react"
prepare_framework(root, framework)
prepare_build_inputs(root, framework)
sys.path.insert(0, str(framework / "tools"))
import common

deps = framework / ".deps"
for name in ("embeddedReact", "platform", "quickjsSource"):
    common.dependency(name, deps / name)
    revision = subprocess.check_output(["git", "-C", str(deps / name), "rev-parse", "HEAD"], text=True).strip()
    if revision != common.LOCK[name]["revision"]:
        raise RuntimeError(f"Unexpected dependency revision: {name}")

sdk = deps / "sdk/ps5-payload-sdk"
if not (sdk / "bin/prospero-lld").exists():
    archive = common.fetch(common.LOCK["sdk"]["url"], deps / "sdk.zip", common.LOCK["sdk"]["sha256"])
    with zipfile.ZipFile(archive) as z:
        z.extractall(deps / "sdk")
    for executable in (sdk / "bin").iterdir():
        executable.chmod(executable.stat().st_mode | 0o111)

gl = deps / "ps5-opengl-sdk-1.0.0/sdk"
if not gl.exists():
    archive = common.fetch(
        "https://github.com/blackbearreloaded/ps5-opengl/releases/download/v1.0.0/ps5-opengl-sdk-1.0.0.tar.gz",
        deps / "opengl.tar.gz",
        common.LOCK["ps5OpenGL"]["sha256"],
    )
    with tarfile.open(archive) as z:
        z.extractall(deps, filter="data")
common.verify(gl / "manifest.sha256", common.LOCK["ps5OpenGL"]["manifestSha256"])
for line in (gl / "manifest.sha256").read_text().splitlines():
    digest, fname = line.split(maxsplit=1)
    common.verify(gl / fname.lstrip("*"), digest)

if not (deps / "libclang_rt.builtins-x86_64.a").exists():
    pkg_name = common.LOCK["compilerRt"]["package"]
    archive = common.fetch(
        "https://apt.llvm.org/jammy/pool/main/l/llvm-toolchain-18/" + pkg_name,
        deps / "compiler-rt.deb",
        common.LOCK["compilerRt"]["sha256"],
    )
    names = subprocess.check_output(["ar", "t", str(archive)], text=True).splitlines()
    entry = next(n for n in names if n.startswith("data.tar"))
    raw = subprocess.check_output(["ar", "p", str(archive), entry])
    if entry.endswith(".zst"):
        raw = subprocess.check_output(["zstd", "-d", "-q", "-c"], input=raw)
    with tarfile.open(fileobj=io.BytesIO(raw)) as z:
        member = next(m for m in z.getmembers() if m.name.endswith("/libclang_rt.builtins-x86_64.a"))
        (deps / "libclang_rt.builtins-x86_64.a").write_bytes(z.extractfile(member).read())

print("Pinned PS5 framework, SDK, OpenGL, and compiler-rt dependencies verified.")
