"""hangar-rbuild, the build machine's side: which crates a change reaches (`rbuild check --affected`).

Pure functions, no I/O beyond reading the workspace's sources: remote.py runs `cargo metadata` and calls plan(). The
PC sends the files that differ from origin/main's merge-base (git is only there: the lanes have no .git).

A changed file is mapped to the workspace crates that
  - own it: the file is under the crate's folder (every crate whose folder contains it, for a crate nested in another);
  - read it from outside their own folder: an `include_str!`/`include_bytes!`/`include!`/`#[path]` that leaves the crate,
    or a test's `env!("CARGO_MANIFEST_DIR")` joined with a `../…` path (found by scanning the crates' .rs files).
The crates that depend on those, directly or not (any kind of dependency: normal, dev, build), come with them, and so do
those whose tests run cargo on another crate (`"-p", "<crate>"`, as hangar-kit-host's tests do on the example kits).

The lockfile and the manifests are read on both sides, not taken for a reason to check everything: the PC sends, with the
list, the earlier text of each Cargo.lock / Cargo.toml in it (`changed["old"]`: {path: text at the merge-base, None when
the file did not exist}), and the lane holds the new one.
  - Cargo.lock: the packages whose version, source or dependencies differ, and the workspace crates that reach one of them
    through the lockfile's dependency graph (either side's), are affected;
  - a workspace crate's Cargo.toml: that crate (and the crates that depend on it, as for any file of it); a change of a
    key of the root's [workspace.dependencies] reaches the crates that use it (`name.workspace = true`);
  - the build tooling (scripts/remote) is no reason to rebuild a crate: the check runs with the new tooling on the crates
    the other files reach, except for the files that set how cargo runs (TOOLING_FULL).

What it never takes a chance on, and answers with the full check: the lockfile's format version, a git source, [patch] or
[metadata] of the lockfile changed, a manifest's [workspace] (but its dependencies), [profile], [patch] or [replace], a
manifest it cannot compare (no earlier text sent, a new or deleted one, a Cargo.toml of no workspace crate), a toolchain
file, rustfmt's or clippy's settings, `.cargo/`, a build script, the build tooling's TOOLING_FULL files, a file no crate
reads and that is not plainly documentation, a change that touches every crate, no change at all, or anything this module
cannot read.

Python 3.10 (the box's ubuntu 22.04): no 3.11+ syntax here.
"""
import os
import posixpath
import re

# Their change can alter how any crate builds or is judged: the full check.
# (Cargo.toml and Cargo.lock are judged by reading both sides: lock_effect(), manifest_effect(). Those two names stay here
# for the ones that are not the workspace's: a nested lockfile, the manifest of a crate that is no member.)
FULL_NAMES = {
    "Cargo.toml": "manifest",
    "Cargo.lock": "lockfile",
    "build.rs": "build script",
    "rust-toolchain": "toolchain",
    "rust-toolchain.toml": "toolchain",
    "rustfmt.toml": "rustfmt settings",
    ".rustfmt.toml": "rustfmt settings",
    "clippy.toml": "clippy settings",
    ".clippy.toml": "clippy settings",
}
FULL_DIRS = {".cargo": "cargo configuration"}
# The build tooling: what decides where and what the box runs (the PC's driver hangar_rbuild.py, the rbuild/rcargo
# wrappers, vm/affected.py, vm/watchdog.sh, the tests) does not change what a crate compiles to, so a change there runs
# the check, with the new tooling, on the crates the other files reach. Only these files set how cargo runs, and a change
# to one of them is the full check; the one-line reason is what the plan says.
TOOLING_DIR = "scripts/remote"
TOOLING_FULL = {
    "scripts/remote/vm/remote.py": "builds the lane's cargo environment (RUSTFLAGS, CARGO_TARGET_DIR, the rustc in use, the steps' env)",
    "scripts/remote/vm/rustc-threads.sh": "compiles the workspace's crates",
    "scripts/remote/vm/provision.sh": "installs the box's toolchain (the Rust it pins, its components and targets) and its linker",
}
# A manifest's tables whose change is the full check: they hold what every crate of the workspace is built with.
# ([workspace.dependencies] is the exception: a change of one entry reaches the crates that use it.)
WORKSPACE_WIDE = {"workspace", "profile", "patch", "replace"}
# What no check of the Rust workspace reads (a crate that does is found by the scan, which comes first): the docs, the
# site, the phone app's sources (the CI builds the app with an empty dist-mobile/), the CI's workflows, the other
# scripts, the packaging files, a root file that is not Rust, and any .md no crate owns or reads (ignored()).
IGNORED_DIRS = {"docs", "site", "mobile", ".github", ".vscode", "nix", "scripts", "marketing", "audit"}
IGNORED_ROOT_FILES = {"LICENSE", ".gitignore", ".dockerignore", "Dockerfile", "flake.nix", "flake.lock", "package.json",
                      "pnpm-lock.yaml", "pnpm-workspace.yaml", "sws.toml"}
SKIP_DIRS = {"target", ".git", "node_modules", "dist-mobile"}

INCLUDE = re.compile(r'\binclude(?:_str|_bytes)?!\s*\(\s*"([^"\\\n]+)"')
PATH_ATTR = re.compile(r'#\[\s*path\s*=\s*"([^"\\\n]+)"\s*\]')
MANIFEST_DIR = re.compile(r"CARGO_MANIFEST_DIR")
# A path that climbs out of the crate and goes on: `"../../assets/x.glb"`, or `"/../../assets/x.png"` after a concat!. A bare
# `".."` is a step of a chain of joins that cannot be followed.
DOTS = re.compile(r'"/?((?:\.\./)+[^"\\\n]+)"')
CARGO_P = re.compile(r'"-p"\s*,\s*"([A-Za-z0-9_-]+)"')
WINDOW = 200


def load(meta):
    """The workspace's crates from `cargo metadata --no-deps --format-version 1`: ({name: {"dir": the folder relative
    to the workspace root ("" for a root package), "deps": names of the workspace crates it depends on, any kind}},
    the build scripts' paths)."""
    root = meta["workspace_root"]
    pkgs, build_scripts = {}, set()
    for p in meta["packages"]:
        rel = os.path.relpath(os.path.dirname(p["manifest_path"]), root).replace(os.sep, "/")
        pkgs[p["name"]] = {"dir": "" if rel == "." else rel, "deps": set()}
    for p in meta["packages"]:
        for d in p.get("dependencies") or []:
            if d["name"] in pkgs and d["name"] != p["name"] and d.get("path"):
                pkgs[p["name"]]["deps"].add(d["name"])
        for t in p.get("targets") or []:
            if "custom-build" in (t.get("kind") or []):
                build_scripts.add(os.path.relpath(t["src_path"], root).replace(os.sep, "/"))
    return pkgs, build_scripts


def inside(path, folder):
    return path == folder or path.startswith(folder + "/") or folder == ""


def owners(path, pkgs):
    """Every crate whose folder holds the file (the nested one and the one around it)."""
    return {n for n, p in pkgs.items() if inside(path, p["dir"])}


def innermost(path, pkgs):
    best = None
    for n, p in pkgs.items():
        if inside(path, p["dir"]) and (best is None or len(p["dir"]) > len(pkgs[best]["dir"])):
            best = n
    return best


def scan(root, pkgs):
    """What the crates' sources read outside their own folder, and the crates they run cargo on.
    -> (refs: [(path relative to the root, crate that reads it)], edges: {(crate, crate it runs cargo on)})"""
    refs, edges, seen = [], set(), set()
    for name, pkg in sorted(pkgs.items()):
        for folder, dirs, files in os.walk(os.path.join(root, pkg["dir"])):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for fname in files:
                if not fname.endswith(".rs"):
                    continue
                full = os.path.join(folder, fname)
                rel = os.path.relpath(full, root).replace(os.sep, "/")
                if rel in seen:
                    continue
                seen.add(rel)
                try:
                    with open(full, encoding="utf-8", errors="replace") as f:
                        text = f.read()
                except OSError:
                    continue
                owner = innermost(rel, pkgs)
                here = posixpath.dirname(rel)
                found = [posixpath.normpath(posixpath.join(here, m)) for rx in (INCLUDE, PATH_ATTR) for m in rx.findall(text)]
                for m in MANIFEST_DIR.finditer(text):
                    found += [posixpath.normpath(posixpath.join(pkgs[owner]["dir"], lit))
                              for lit in DOTS.findall(text[m.end():m.end() + WINDOW])]
                for path in found:
                    # the workspace's root itself (a test's cwd) says nothing about a file: only a file or folder in it does
                    if path in (".", "") or path.startswith("../") or path == ".." or inside(path, pkgs[owner]["dir"]):
                        continue
                    refs.append((path, owner))
                for target in CARGO_P.findall(text):
                    if target in pkgs and target != owner:
                        edges.add((owner, target))
    return refs, edges


def ref_owners(path, refs):
    return {owner for ref, owner in refs if inside(path, ref)}


def full_reason(path, build_scripts):
    """What makes this file change the whole workspace's build, or None."""
    name = posixpath.basename(path)
    if path in build_scripts:
        return "build script"
    # A module named `build` is a file like any other: cargo's own build.rs is never under `src/`, unless the metadata says so.
    if name in FULL_NAMES and not (name == "build.rs" and "src" in path.split("/")[:-1]):
        return FULL_NAMES[name]
    if path in TOOLING_FULL:
        return f"remote build script that {TOOLING_FULL[path]}"
    parts = path.split("/")
    for d, what in FULL_DIRS.items():
        if inside(path, d) or (len(d.split("/")) == 1 and d in parts):
            return what
    return None


def ignored(path):
    # A page of text is documentation wherever it is (public/README.md, brand/README.md).
    return path.endswith(".md") or (path in IGNORED_ROOT_FILES if "/" not in path else path.split("/")[0] in IGNORED_DIRS)


STR = re.compile(r'"((?:[^"\\]|\\.)*)"')
KEY = re.compile(r"""\s*("[^"]+"|'[^']+'|[A-Za-z0-9_-]+)""")


def code_of(raw, st):
    """A line of TOML without its comment; `st` ({"ml": the delimiter of a multi-line string we are in, "depth": the
    brackets and braces open}) carries what spans lines."""
    out, i, n, q = [], 0, len(raw), None
    while i < n:
        c = raw[i]
        if st["ml"]:
            j = raw.find(st["ml"], i)
            if j < 0:
                out.append(raw[i:])
                break
            out.append(raw[i:j + 3])
            i, st["ml"] = j + 3, None
            continue
        if q:
            out.append(c)
            if c == "\\" and q == '"' and i + 1 < n:
                out.append(raw[i + 1])
                i += 2
                continue
            if c == q:
                q = None
            i += 1
            continue
        if raw.startswith('"""', i) or raw.startswith("'''", i):
            st["ml"] = raw[i:i + 3]
            out.append(raw[i:i + 3])
            i += 3
            continue
        if c in "\"'":
            q = c
        elif c == "#":
            break
        elif c in "[{":
            st["depth"] += 1
        elif c in "]}":
            st["depth"] -= 1
        out.append(c)
        i += 1
    return "".join(out)


def sections(text):
    """A manifest as {table header: [its entries as (key, text)]}: comments, blank lines and the spacing are gone, so that
    only a change of meaning differs. An entry is a key and what it holds, over as many lines as its value takes.
    The header of an array of tables (`[[bin]]`) keeps its double brackets; entries before any header are under ""."""
    out, head, st, last = {"": []}, "", {"ml": None, "depth": 0}, None
    for raw in text.splitlines():
        top = st["ml"] is None and st["depth"] == 0
        code = code_of(raw, st).strip()
        if not code:
            continue
        # A balanced bracketed line at the top level is a header. Quoted target
        # predicates can contain '=' and brackets, already handled by code_of.
        if top and code.startswith("[") and code.endswith("]") and st["depth"] == 0:
            double = code.startswith("[[")
            head = re.sub(r"\s*\.\s*", ".", code.strip("[] "))
            head = f"[[{head}]]" if double else head
            out.setdefault(head, [])
            last = None
            continue
        code = " ".join(code.split())
        if top or last is None:
            m = KEY.match(code)
            last = [m.group(1).strip("\"'") if m else code, code]
            out[head].append(last)
        else:
            last[1] += " " + code
    return {h: [tuple(e) for e in entries] for h, entries in out.items() if entries or h}


def entry_diff(old, new):
    """The keys whose entries differ between two lists of (key, text)."""
    a, b = {}, {}
    for d, entries in ((a, old), (b, new)):
        for k, t in entries:
            d.setdefault(k, []).append(t)
    return sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k))


def uses_workspace_dep(text, name):
    """Does this manifest take `name` from the workspace (`name.workspace = true`, `name = { workspace = true, … }` or a
    `[dependencies.name]` table)? Over-reads rather than under-reads."""
    n = re.escape(name)
    return bool(re.search(rf"""(?m)^\s*["']?{n}["']?\s*\.\s*workspace\b|^\s*["']?{n}["']?\s*=\s*\{{[^}}\n]*\bworkspace\b"""
                          rf"""|^\s*\[[^\]\n]*\.\s*["']?{n}["']?\s*\]""", text))


def manifest_effect(path, old, new, pkgs, root, has_root_package):
    """What a change of this workspace manifest reaches, from its two texts.
    -> ("full", why) | ("ok", {crate: why it is reached} (crates reached from outside their own folder), what changed)"""
    a, b = sections(old), sections(new)
    changed = sorted(h for h in set(a) | set(b) if a.get(h) != b.get(h))
    reached = {}
    wide = []
    for h in changed:
        top = h.strip("[]").split(".")[0].strip("\"'")
        if h == "workspace.dependencies":
            keys = entry_diff(a.get(h, []), b.get(h, []))
            for n, p in sorted(pkgs.items()):
                try:
                    with open(os.path.join(root, p["dir"], "Cargo.toml"), encoding="utf-8", errors="replace") as f:
                        text = f.read()
                except OSError:
                    return "full", f"{path}: the manifest of {n} cannot be read"
                used = [k for k in keys if uses_workspace_dep(text, k)]
                if used:
                    reached[n] = f"{path} changed {few(used)} of [workspace.dependencies]"
        elif top in WORKSPACE_WIDE:
            wide.append(h)
        elif path == "Cargo.toml" and not has_root_package and h != "":
            wide.append(h)
    if wide:
        return "full", f"{path}: [{few(wide, 2)}] changed, and it is shared by every crate"
    if "" in changed:
        return "full", f"{path}: keys outside any table changed"
    return "ok", reached, [h for h in changed if h]


def parse_lock(text):
    """Cargo.lock -> {"version": its format's, "packages": [{name, version, source, checksum, dependencies}], "other":
    {section: text} for what is not a package ([[patch.unused]], [metadata]…)}. ValueError for what it cannot read."""
    out = {"version": None, "packages": [], "other": {}}
    cur, array, other, seen_section = None, None, out["other"].setdefault("", []), False
    for raw in text.splitlines():
        line = raw.strip()
        if array is not None:
            array.extend(STR.findall(line.split("]")[0]))
            if "]" in line:
                array = None
            continue
        if not line or line.startswith("#"):
            continue
        if line.startswith("["):
            seen_section = True
            if line == "[[package]]":
                cur = {"name": None, "version": None, "source": None, "checksum": None, "dependencies": []}
                out["packages"].append(cur)
            else:
                cur = None
                other = out["other"].setdefault(line, [])
            continue
        key, eq, value = line.partition("=")
        key, value = key.strip(), value.strip()
        if not eq:
            raise ValueError(f"line {line!r}")
        if cur is None:
            if key == "version" and not seen_section:
                out["version"] = value
            else:
                other.append(line)
            continue
        if key == "dependencies":
            cur["dependencies"] = array = STR.findall(value.partition("]")[0].partition("[")[2])
            if "]" in value:
                array = None
        elif key in ("name", "version", "source", "checksum"):
            m = STR.fullmatch(value)
            if not m:
                raise ValueError(f"line {line!r}")
            cur[key] = m.group(1)
    if array is not None:
        raise ValueError("an unfinished list")
    if out["version"] is None or any(not p["name"] for p in out["packages"]):
        raise ValueError("no format version or a package without a name")
    out["other"] = {k: "\n".join(v) for k, v in out["other"].items() if v or k}
    return out


def lock_graph(lock):
    """{package name: set of the names it depends on} (one node per name: every version of it together)."""
    graph = {}
    for p in lock["packages"]:
        graph.setdefault(p["name"], set()).update(d.split(" ")[0] for d in p["dependencies"])
    return graph


def reach(graph, start):
    seen, todo = set(), [start]
    while todo:
        for d in graph.get(todo.pop(), ()):
            if d not in seen:
                seen.add(d)
                todo.append(d)
    return seen


def lock_effect(old, new, crates):
    """What a change of Cargo.lock reaches: the packages whose version, source, checksum or dependencies differ, and the
    workspace crates (`crates`, names) that are one of them or reach one through the dependency graph of either lockfile.
    -> ("full", why) | ("ok", moved: [how each moved package changed], reached: {crate: [moved packages it reaches]})"""
    try:
        o, n = parse_lock(old), parse_lock(new)
    except ValueError as e:
        return "full", f"Cargo.lock cannot be read ({e})"
    if o["version"] != n["version"]:
        return "full", f"Cargo.lock's format version changed ({o['version']} -> {n['version']})"
    if o["other"] != n["other"]:
        return "full", "Cargo.lock's [patch] or [metadata] changed"

    def table(lock):
        t = {}
        for p in lock["packages"]:
            t.setdefault(p["name"], {})[(p["version"], p["source"], p["checksum"])] = sorted(p["dependencies"])
        return t
    a, b = table(o), table(n)
    moved = {}
    for name in sorted(set(a) | set(b)):
        x, y = a.get(name, {}), b.get(name, {})
        if x == y:
            continue
        changed_keys = set(x) ^ set(y)
        if any((k[1] or "").startswith("git+") for k in changed_keys):
            return "full", f"Cargo.lock: the git source of {name} changed"
        gone, came = sorted(k[0] or "" for k in x if k not in y), sorted(k[0] or "" for k in y if k not in x)
        if not x:
            moved[name] = f"{name} {', '.join(came)} (added)"
        elif not y:
            moved[name] = f"{name} {', '.join(gone)} (removed)"
        elif gone and came:
            moved[name] = f"{name} {', '.join(gone)} -> {', '.join(came)}"
        elif gone or came:
            moved[name] = f"{name} " + ", ".join([f"-{v}" for v in gone] + [f"+{v}" for v in came])
        else:
            moved[name] = f"{name} (its dependencies)"
    og, ng = lock_graph(o), lock_graph(n)
    reached = {}
    for c in sorted(crates):
        hit = sorted(({c} | reach(og, c) | reach(ng, c)) & set(moved))
        if hit:
            reached[c] = hit
    return "ok", [moved[k] for k in sorted(moved)], reached


def closure(direct, deps):
    """The crates in `direct` and every crate that depends on one of them, however far."""
    reverse = {}
    for n, ds in deps.items():
        for d in ds:
            reverse.setdefault(d, set()).add(n)
    out, todo = set(direct), list(direct)
    while todo:
        for n in reverse.get(todo.pop(), ()):
            if n not in out:
                out.add(n)
                todo.append(n)
    return out


def with_packages(argv, names):
    """`--workspace` in a step's command becomes `-p <crate>` for each name."""
    if "--workspace" not in argv:
        return list(argv)
    i = argv.index("--workspace")
    return argv[:i] + [x for n in sorted(names) for x in ("-p", n)] + argv[i + 1:]


def pick_steps(templates, names, files):
    """Filter by changed paths and affected crates. Without crates, skip workspace commands."""
    out = []
    for s in templates:
        if s.get("only_if_files") and not any(inside(f, path) for path in s["only_if_files"] for f in files):
            continue
        if not names and "--workspace" in s["argv"]:
            continue
        if s.get("only") and s["only"] not in names:
            continue
        out.append({**s, "argv": with_packages(s["argv"], names)})
    # This engine integration test reads its clients' sources by name. A reverse
    # cargo edge would pull in the engine and all its other clients as well.
    # It goes with the workspace's tests: a check in two parts runs it once.
    tests = any("--workspace" in s["argv"] and "test" in s["argv"] for s in templates)
    if tests and "hangar-engine" not in names and (
        names & {"hangar-core", "hangar-node", "hangar-discord"} or any(n.startswith("hangar-gpui-") for n in names)
    ):
        out.append(
            {"name": "agent kind rule", "argv": ["cargo", "test", "-p", "hangar-engine", "--test", "agent_kind_checks", "--locked"]}
        )
    return out


def few(items, n=3):
    items = list(items)
    return ", ".join(items[:n]) + (f" (+{len(items) - n} more)" if len(items) > n else "")


def plan(templates, changed, meta, root):
    """The steps to run, and why. `templates` is the full check's steps (`only`: run for that crate alone; `--workspace`:
    replaced by the affected crates); `changed` is {"base", "merge_base", "files", "error"} from the PC; `meta` the
    workspace's `cargo metadata --no-deps` (None when it could not be had); `root` its sources.
    -> {"mode": "full" | "affected" | "fmt", "steps", "packages": [...], "total": crates in the workspace, "why", "lines": [what to print]}"""
    files = sorted(set(changed.get("files") or []))
    base = changed.get("base") or "?"
    sha = (changed.get("merge_base") or "")[:8]
    lines = [f"affected: {len(files)} file{' differs' if len(files) == 1 else 's differ'} from {base}"
             + (f" (merge-base {sha})" if sha else "")]

    def result(mode, steps, names, why, total, extra=()):
        return {"mode": mode, "steps": steps, "packages": sorted(names), "total": total, "why": why,
                "lines": lines + list(extra)}

    def full(why, total=0):
        return result("full", templates, [], why, total, [f"full check: {why}"])

    if changed.get("error"):
        return full(changed["error"])
    if not files:
        return full("no file differs from the base: nothing to map")
    if meta is None:
        return full("cargo metadata could not be read")
    try:
        pkgs, build_scripts = load(meta)
    except (KeyError, TypeError, ValueError) as e:
        return full(f"cargo metadata unreadable ({e!r})")
    total = len(pkgs)
    # The lockfile and the workspace's manifests are read on both sides; every other file of the full-check list is a reason.
    has_root_package = any(p["dir"] == "" for p in pkgs.values())
    manifests = {"Cargo.toml"} | {(p["dir"] + "/" if p["dir"] else "") + "Cargo.toml" for p in pkgs.values()}
    judged = [f for f in files if f == "Cargo.lock" or f in manifests]
    triggers = [(f, full_reason(f, build_scripts)) for f in files if f not in judged]
    triggers = [(f, why) for f, why in triggers if why]
    notes, via = [], {}
    if triggers:
        return full(f"{few(f'{f} ({why})' for f, why in triggers)} changed, and that changes how every crate builds", total)
    old = changed.get("old")
    old = old if isinstance(old, dict) else {}
    for f in judged:
        before = old.get(f)
        try:
            with open(os.path.join(root, f), encoding="utf-8", errors="replace") as fh:
                after = fh.read()
        except OSError:
            return full(f"{f} is gone or unreadable: it is compared with nothing", total)
        if not isinstance(before, str):
            return full(f"{f} has no earlier version to compare with ({'it is new' if f in old else 'the PC sent none'})", total)
        if f == "Cargo.lock":
            verdict = lock_effect(before, after, pkgs)
            if verdict[0] == "full":
                return full(verdict[1], total)
            _, moved, hit = verdict
            for n, names in hit.items():
                via.setdefault(n, []).append(f"Cargo.lock moved {few(names)}")
            notes.append(f"Cargo.lock: {len(moved)} package{'' if len(moved) == 1 else 's'} moved"
                         + (f" ({few(moved, 4)}), reaching {few(sorted(hit), 6)}" if moved else ", none a crate uses"))
        else:
            verdict = manifest_effect(f, before, after, pkgs, root, has_root_package)
            if verdict[0] == "full":
                return full(verdict[1], total)
            _, hit, tables = verdict
            for n, why in hit.items():
                via.setdefault(n, []).append(why)
            notes.append(f"{f}: {few(tables, 4) if tables else 'nothing that counts'} changed")
    tooling = [f for f in files if inside(f, TOOLING_DIR)]
    if tooling:
        notes.append(f"build tooling changed ({few(tooling, 2)}): no crate rebuilt for it, the check runs with it on the crates the other "
                     "files reach")

    refs, edges = scan(root, pkgs)
    direct, unmapped = {}, []
    for n, whys in via.items():
        direct.setdefault(n, {"files": [], "reads": [], "via": []})["via"] += whys
    for f in files:
        own = owners(f, pkgs)
        read = ref_owners(f, refs) - own
        for n in own:
            direct.setdefault(n, {"files": [], "reads": [], "via": []})["files"].append(f)
        for n in read:
            direct.setdefault(n, {"files": [], "reads": [], "via": []})["reads"].append(f)
        if not own and not read and not ignored(f) and f not in judged:
            unmapped.append(f)
    if unmapped:
        one = len(unmapped) == 1
        return full(f"{few(unmapped)}: no crate owns or reads {'it' if one else 'them'} and {'it is' if one else 'they are'} not plainly "
                    f"documentation (IGNORED_DIRS in vm/affected.py), so what {'it reaches' if one else 'they reach'} is unknown", total)
    if not direct:
        steps = pick_steps(templates, set(), files)
        if any(s.get("only_if_files") for s in steps):
            return result("affected", steps, [], "formatting and tooling tests", total,
                          notes + ["no crate is affected, checking formatting and tooling"])
        return result("fmt", steps, [], "only documentation, build tooling and files no crate reads",
                      total, notes + ["no crate is affected, only the formatting is checked"])

    deps = {n: set(p["deps"]) for n, p in pkgs.items()}
    for owner, target in edges:
        deps[owner].add(target)
    affected = closure(direct, deps)
    if affected == set(pkgs):
        return full("every crate is affected", total)
    out = notes + [f"{len(affected)} of {total} crates: {few(sorted(affected), 8)}"]
    for n in sorted(affected):
        d = direct.get(n)
        why = []
        if d and d["via"]:
            why.append("; ".join(d["via"]))
        if d and d["files"]:
            why.append(f"{len(d['files'])} file{'' if len(d['files']) == 1 else 's'} changed ({few(d['files'], 2)})")
        if d and d["reads"]:
            why.append(f"reads {few(d['reads'], 2)}")
        uses = sorted(deps[n] & affected)
        if uses and not why:
            why.append(f"depends on {few(uses)}")
        out.append(f"  {n}: " + "; ".join(why))
    skipped = sorted({s["only"] for s in templates if s.get("only") and s["only"] not in affected})
    if skipped:
        out.append(f"steps for {', '.join(skipped)} skipped: not affected")
    return result("affected", pick_steps(templates, affected, files), affected, f"{len(affected)} of {total} crates", total, out)
