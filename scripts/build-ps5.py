#!/usr/bin/env python3
"""Build BibliaPS5 standalone PS5 homebrew package (.exfat + PPSA09200 folder)."""
import argparse
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True

def default_llvm_dir() -> Path:
    for candidate in (Path("/usr/lib/llvm-18/bin"), Path("/usr/lib/llvm18/bin")):
        if (candidate / "clang++").exists():
            return candidate
    return Path("/usr/lib/llvm-18/bin")


parser = argparse.ArgumentParser()
parser.add_argument("--framework", type=Path, default=ROOT / "vendor/ps5-react")
parser.add_argument("--llvm", type=Path, default=default_llvm_dir())
parser.add_argument("--incremental", action="store_true")
args = parser.parse_args()

framework = args.framework.resolve()
llvm = args.llvm.resolve()
if not (llvm / "clang++").exists():
    raise RuntimeError(f"LLVM 18 not found at {llvm}")

sys.path.insert(0, str(framework / "tools"))
sys.path.insert(0, str(ROOT / "scripts"))
import common
from exfat_image import build_image

version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
config = json.loads((ROOT / "app/app.json").read_text(encoding="utf-8"))
db_path = ROOT / "data/biblia.sqlite"
if not db_path.is_file():
    raise RuntimeError("data/biblia.sqlite not found — run scripts/prepare-bibles.py first")

build = ROOT / "output/native-build"
build.mkdir(parents=True, exist_ok=True)
deps = framework / ".deps"
er = deps / "embeddedReact"
hui = deps / "platform"
sdk = deps / "sdk/ps5-payload-sdk"
gl = deps / "ps5-opengl-sdk-1.0.0/sdk"
cross = build / "renderer"

env = {
    **os.environ,
    "LLVM_CONFIG": str(llvm / "llvm-config"),
    "PS5_CLANG": str(llvm / "clang"),
    "PS5_PAYLOAD_SDK": str(sdk),
    "USE_CCACHE": "0",
}


def run(command, name, cwd=None):
    reusable = {"native-tool", "libc-tool", "libc", "libc-self", "renderer-config", "renderer"}
    if args.incremental and name in reusable:
        output = Path(command[-1]) if name not in ("renderer-config", "renderer") else cross / "liber-software.a"
        if output.exists() and (build / (name + ".log")).exists():
            return
    print("Building:", name, flush=True)
    with (build / (name + ".log")).open("w") as out:
        res = subprocess.run([str(x) for x in command], env=env, cwd=cwd, stdout=out, stderr=subprocess.STDOUT)
    if res.returncode:
        print((build / (name + ".log")).read_text()[-6000:])
        raise RuntimeError(f"{name} failed (rc={res.returncode})")


generated = build / "generated"
generated.mkdir(exist_ok=True)
common.generated_config(config, generated)

# Isolated Node bundler for embeddedReact + Tailwind
node_tools = build / "linux-tools"
node_tools.mkdir(exist_ok=True)
js_bridge = er / "bridges/quickjs/js"
for fname in ("package.json", "package-lock.json"):
    shutil.copy2(js_bridge / fname, node_tools / fname)
if not (node_tools / "node_modules/esbuild").exists():
    run(["npm", "ci", "--prefix", str(node_tools), "--omit=dev", "--no-audit", "--no-fund"], "node-dependencies", ROOT)
shutil.copytree(js_bridge / "assets", node_tools / "assets", dirs_exist_ok=True)
shutil.copytree(js_bridge / "src", node_tools / "src", dirs_exist_ok=True)
shutil.copytree(framework / "tools/tailwind", node_tools / "tailwind", dirs_exist_ok=True)
shutil.copy2(framework / "tools/wav.mjs", node_tools / "wav.mjs")

bundler = (framework / "tools/bundle.mjs").read_text(encoding="utf-8")
bundler = bundler.replace(
    "createRequire(resolve(here, 'package.json'))",
    "createRequire(resolve(process.env.BIBLIA_NODE_TOOLS, 'package.json'))",
)
bundler = bundler.replace(
    "resolve(here, 'assets/",
    "resolve(process.env.BIBLIA_NODE_TOOLS, 'assets/",
)
bundler = bundler.replace(
    "const nodeModules = resolve(here, 'node_modules');",
    "const nodeModules = resolve(process.env.BIBLIA_NODE_TOOLS, 'node_modules');",
)
bundler = bundler.replace(
    "resolve(dirname(fileURLToPath(import.meta.url)), '../runtime/js/index.js')",
    "resolve(process.env.BIBLIA_FRAMEWORK, 'runtime/js/index.js')",
)
(node_tools / "bundle.mjs").write_text(bundler, encoding="utf-8")
env.update(BIBLIA_NODE_TOOLS=str(node_tools), BIBLIA_FRAMEWORK=str(framework))

run(["node", str(node_tools / "bundle.mjs"), str(er), str(ROOT / "app"), str(generated)], "bundle")

# Native PS5 packaging & signing tools
host_cxx = shutil.which("clang++") or str(llvm / "clang++")
native_tooling = hui / "tooling/native"
tool = build / "native-tool"
run(
    [
        host_cxx,
        "-std=c++20",
        "-O2",
        "-Wall",
        "-Wextra",
        "-Werror",
        *[native_tooling / (n + ".cpp") for n in ("native_app_builder", "self_container", "elf_object", "sce_module_writer")],
        "-lz",
        "-o",
        tool,
    ],
    "native-tool",
)

libc_tool = build / "libc-builder"
run([host_cxx, "-std=c++20", "-O2", "-Wall", "-Wextra", "-Werror", native_tooling / "libc_builder.cpp", "-o", libc_tool], "libc-tool")
raw_libc = build / "libc.raw.elf"
runtime_prx = build / "libc.prx"
run([libc_tool, native_tooling / "runtime/api-surface.txt", native_tooling / "runtime/imports.txt", raw_libc], "libc")
run([tool, "self", "--sign", "--in", raw_libc, "--out", runtime_prx], "libc-self")

# Cross-compile embeddedReact software renderer + QuickJS bridge
run(
    [
        sdk / "bin/prospero-cmake",
        "-S",
        framework / "native/ps5",
        "-B",
        cross,
        f"-DER_ROOT={er}",
        f"-DFETCHCONTENT_SOURCE_DIR_QUICKJS={deps / 'quickjsSource'}",
        "-DCMAKE_BUILD_TYPE=Release",
    ],
    "renderer-config",
)
run(["cmake", "--build", cross, "--target", "er-bridge-quickjs", "er-software", "-j", "4"], "renderer")

# Managed heap arena (256/192/128 MiB is plenty for a crisp text reader + SQLite)
heap = (hui / "src/runtime/app_heap.c").read_text(encoding="utf-8")
heap, n1 = re.subn(
    r"static const size_t hui_heap_sizes\[\] = \{.*?\};",
    "static const size_t hui_heap_sizes[] = {384 * HUI_MIB, 256 * HUI_MIB, 192 * HUI_MIB, 128 * HUI_MIB};",
    heap,
    flags=re.S,
)
heap, n2 = re.subn(
    r"#define HUI_HEAP_RESERVE\s+\(\d+\s*\*\s*HUI_MIB\)",
    "#define HUI_HEAP_RESERVE (64 * HUI_MIB)",
    heap,
)
if n1 != 1 or n2 != 1:
    raise RuntimeError("Unexpected app_heap.c structure")
(build / "app_heap.c").write_text(heap, encoding="utf-8")

# Embed JS bundle as C array
bundle_bytes = (generated / "app.bundle.js").read_bytes()
(build / "bundle.c").write_text(
    "const char proof_bundle[] = {" + ",".join(map(str, bundle_bytes)) + ",0};\n"
    f"const unsigned long proof_bundle_length = {len(bundle_bytes)};\n",
    encoding="utf-8",
)

shared = framework / "native/shared"
sources = [
    ROOT / "native/biblia_host.cpp",
    ROOT / "native/biblia_api.cpp",
    ROOT / "native/biblia_pad.cpp",
    ROOT / "native/biblia_db.cpp",
    ROOT / "native/biblia_audio.cpp",
    ROOT / "native/runtime_shims.c",
    ROOT / "third_party/sqlite3.c",
    framework / "native/ps5/time_compat.c",
    shared / "gl_presenter.cpp",
    shared / "js_heap.cpp",
    shared / "damage_tracker.cpp",
    generated / "assets.generated.c",
    build / "bundle.c",
    hui / "src/platform/ps5/display_egl.cpp",
    hui / "src/platform/ps5/system.cpp",
    hui / "src/platform/ps5/audio_out.cpp",
    hui / "src/audio/mixer.cpp",
    hui / "src/core/input.cpp",
    build / "app_heap.c",
    native_tooling / "app_crt.cpp",
    native_tooling / "app_cpp_runtime.cpp",
]

includes = [
    ROOT / "native",
    ROOT / "third_party",
    hui / "src",
    shared,
    framework / "native/ps5",
    generated,
    gl / "include",
    er / "engine/include",
    er / "bridges/quickjs",
    er / "backends/software",
    er / "engine/text",
    deps / "quickjsSource",
]

definitions = next(
    line.split("=", 1)[1]
    for line in (cross / "bridge/engine/CMakeFiles/embedded-react.dir/flags.make").read_text().splitlines()
    if line.startswith("C_DEFINES =")
)

objects = []
for i, src in enumerate(sources):
    obj = build / f"{i}-{src.name}.o"
    is_cpp = src.suffix in (".cpp", ".cc")
    if args.incremental and obj.exists() and src.name == "sqlite3.c":
        objects.append(obj)
        continue
    cmd = [
        "sh",
        hui / "tooling/prospero-clang18",
        *(["-std=c++20", "-fno-exceptions", "-fno-rtti"] if is_cpp else ["-std=c11"]),
        "-O2",
        "-Wall",
        "-Wextra",
        "-Werror",
        "-DPROSPERO=1",
        "-DGL_GLEXT_PROTOTYPES=1",
        *shlex.split(definitions),
        *[flag for inc in includes for flag in ("-I", inc)],
        "-c",
        src,
        "-o",
        obj,
    ]
    if src.name == "sqlite3.c":
        cmd.remove("-Werror")
        cmd[3:3] = [
            "-DSQLITE_THREADSAFE=1",
            "-DSQLITE_TEMP_STORE=3",
            "-DSQLITE_OMIT_WAL",
            "-DSQLITE_OMIT_LOAD_EXTENSION",
            "-DSQLITE_DEFAULT_MEMSTATUS=0",
        ]
    run(cmd, f"compile-{i}-{src.stem}")
    objects.append(obj)

libs = sdk / "target/lib"
agc = [gl / "lib/libSceAgc.so", gl / "lib/libSceAgcDriver.so"]
pie = build / "biblia-pie.elf"
elf = build / "eboot.elf"

wraps = [
    "malloc",
    "calloc",
    "realloc",
    "free",
    "posix_memalign",
    "malloc_usable_size",
    "sceSystemServiceHideSplashScreen",
    "sceKernelDebugOutText",
    "getcwd",
    "getenv",
    "system",
    "fdopen",
]

run(
    [
        sdk / "bin/prospero-lld",
        "-L",
        libs,
        "-T",
        native_tooling / "ps5-pie.ld",
        "--eh-frame-hdr",
        "--version-script",
        native_tooling / "app-symbols.map",
        "-e",
        "_start",
        "-o",
        pie,
        *[f"--wrap={w}" for w in wraps],
        "--undefined=ps5_agc_gate2_run",
        *objects,
        "--start-group",
        cross / "liber-software.a",
        cross / "bridge/liber-bridge-quickjs.a",
        cross / "bridge/engine/libembedded-react.a",
        cross / "_deps/quickjs-build/libqjs.a",
        gl / "lib/libPS5OpenGL.a",
        libs / "libunwind.a",
        libs / "libc++abi.a",
        libs / "libc++.a",
        deps / "libclang_rt.builtins-x86_64.a",
        "--end-group",
        "--as-needed",
        *agc,
        *sorted(libs.glob("*.so")),
    ],
    "link",
)

run(
    [
        tool,
        "link",
        "--in",
        pie,
        "--out",
        elf,
        "--stub-dir",
        libs,
        *[flag for p in agc for flag in ("--stub", p)],
        "--module-sdk",
        "0x02000009",
        "--companion-sdk",
        "0x08050001",
        "--file-name",
        "eboot.elf",
    ],
    "sce-link",
)

package = ROOT / "dist/ps5" / config["titleId"]
(package / "sce_sys").mkdir(parents=True, exist_ok=True)
(package / "sce_module").mkdir(exist_ok=True)
(package / "traducoes").mkdir(exist_ok=True)

run([tool, "self", "--sign", "--in", elf, "--out", package / "eboot.bin", "--magic", "0x1D3D154F"], "eboot-self")
run([tool, "self", "--inspect", "--file", package / "eboot.bin"], "inspect-self")

# Strict sandbox & import audit (same discipline as Trofy / Prospero Store)
run([llvm / "llvm-readelf", "-d", "--dyn-syms", pie], "import-audit")
audit_text = (build / "import-audit.log").read_text(encoding="utf-8")
lang_imports = [
    line for line in audit_text.splitlines()
    if " UND " in line and line.strip().endswith("sceSystemServiceParamGetInt")
]
if len(lang_imports) != 1 or " WEAK " in lang_imports[0]:
    raise RuntimeError("System language must use a resolved non-weak sceSystemServiceParamGetInt import")
for forbidden_lib in ("libScePosixForWebKit.sprx", "libSceNet.sprx", "libSceNetCtl.sprx", "libSceHttp"):
    if forbidden_lib in audit_text:
        raise RuntimeError(f"Forbidden library imported: {forbidden_lib}")
for forbidden_sym in (
    "sceKernelOpen", "sceKernelUnlink", "sceKernelRename", "sceAppInstUtil",
    "sceNetBind", "sceNetListen", "sceKernelMprotect", "ptrace", "arc4random_buf",
):
    if forbidden_sym in audit_text:
        raise RuntimeError(f"Forbidden native capability imported: {forbidden_sym}")
for line in audit_text.splitlines():
    if " UND " in line and re.search(r"\b(system|popen|getenv|fdopen|mkstemp)\s*$", line):
        raise RuntimeError(f"Unguarded libc capability imported: {line}")

shutil.copy2(runtime_prx, package / "sce_module/libc.prx")
shutil.copy2(db_path, package / "biblia.sqlite")
shutil.copy2(ROOT / "app/sce_sys/icon0.png", package / "sce_sys/icon0.png")
for old_png in ("pic0.png", "pic1.png"):
    stale = package / "sce_sys" / old_png
    if stale.is_file():
        stale.unlink()
for art_name in ("pic0.dds", "pic1.dds"):
    art_src = ROOT / "app/sce_sys" / art_name
    if art_src.is_file():
        shutil.copy2(art_src, package / "sce_sys" / art_name)

notices = package / "notices"
notices.mkdir(exist_ok=True)
for fname in ("LICENSE", "NOTICE", "THIRD_PARTY_NOTICES.md"):
    src = ROOT / fname
    if src.is_file():
        shutil.copy2(src, notices / fname)

(package / "traducoes/README.txt").write_text(
    "Additional 66-book Bible translations\n"
    "Place compatible .sqlite modules in this folder or in /download0/traducoes/.\n"
    "Detected translations appear automatically under Settings > Translation.\n",
    encoding="utf-8",
)
old_readme = package / "traducoes/LEIA-ME.txt"
if old_readme.exists():
    old_readme.unlink()

param = json.loads((hui / "sce_sys/param.json").read_text(encoding="utf-8"))
param.update(
    titleId=config["titleId"],
    conceptId=config["titleId"][4:],
    contentId=config["contentId"],
    contentVersion=config["version"],
)
param["localizedParameters"]["defaultLanguage"] = "en-US"
param["localizedParameters"]["en-US"] = {"titleName": "Holy Bible"}
param["localizedParameters"]["pt-BR"] = {"titleName": "Bíblia Sagrada"}
param["localizedParameters"]["es-ES"] = {"titleName": "Santa Biblia"}
param["localizedParameters"]["es-419"] = {"titleName": "Santa Biblia"}
param["localizedParameters"]["fr-FR"] = {"titleName": "Sainte Bible"}
param["localizedParameters"]["de-DE"] = {"titleName": "Die Bibel"}
param["localizedParameters"]["it-IT"] = {"titleName": "Sacra Bibbia"}
(package / "sce_sys/param.json").write_text(json.dumps(param, indent=2, ensure_ascii=False), encoding="utf-8")

zip_out = package.parent / "HolyBible.zip"
with zipfile.ZipFile(zip_out, "w", zipfile.ZIP_DEFLATED) as zf:
    for p in sorted(package.rglob("*")):
        if p.is_file():
            zf.write(p, p.relative_to(package.parent))

exfat_out = package.parent / "HolyBible.exfat"
build_image(package, exfat_out)

sha_lines = [
    f"{common.digest(exfat_out)}  {exfat_out.name}",
    f"{common.digest(zip_out)}  {zip_out.name}",
]
(package.parent / "SHA256SUMS").write_text("\n".join(sha_lines) + "\n", encoding="utf-8")

print("Holy Bible PS5 package ready:")
print("  Folder:", package)
print("  exFAT :", exfat_out, f"({exfat_out.stat().st_size / (1024*1024):.2f} MiB)")
print("  ZIP   :", zip_out, f"({zip_out.stat().st_size / (1024*1024):.2f} MiB)")
