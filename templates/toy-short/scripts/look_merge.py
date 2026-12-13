"""Look-match sandboxes for the toy (counterpart of cartoon-3d-short's bridge_merge.py): several agents each tune ONE
aspect of the look in their own copy of src/toy, without overwriting each other, then their owned files are merged
back. Each aspect owns its files; a file is owned by exactly one aspect.

usage:
  python scripts/look_merge.py new  <aspect>[,<aspect>...]   copy src/toy -> src/toy_<aspect>/ (the sandbox)
  python scripts/look_merge.py diff <aspect>[,...]           list owned files that differ from main
  python scripts/look_merge.py merge <aspect>[,...]          back up src/toy, copy each sandbox's OWNED files to main
  python scripts/look_merge.py --selftest
A sandbox renders its own copy through an entry like scripts/look_sandbox_index.example.tsx
(npx remotion still scripts/look_sandbox_index.tsx <Comp> ...). Measure with scripts/look_match.py after each round.
"""
import filecmp
import os
import shutil
import sys
import time

OWN = {
    "tinta": ["ink.ts"],                                   # line width, colour, crease
    "cahaya": ["lights.ts", "grade.ts"],                   # presets, rig, grade curves
    "tekstur": ["paint.ts", "set.ts", "sets/warung.ts"],   # painted textures, set materials
    "karakter": ["toy.ts", "cast.ts"],                     # proportions, face, colours
    "lensa": ["lensblur.ts", "Look.tsx"],                  # depth of field, bloom, post chain
}


def check_own():
    seen = {}
    for a, fs in OWN.items():
        for f in fs:
            if f in seen:
                raise SystemExit(f"{f} is owned by both {seen[f]} and {a}")
            seen[f] = a


def run(cmd, aspects, root="."):
    main = os.path.join(root, "src", "toy")
    for a in aspects:
        if a not in OWN:
            raise SystemExit(f"unknown aspect {a}; choose from {', '.join(OWN)}")
    if cmd == "new":
        for a in aspects:
            box = os.path.join(root, "src", f"toy_{a}")
            if os.path.exists(box):
                print(f"{a}: {box} exists (kept)")
                continue
            shutil.copytree(main, box)
            print(f"{a}: sandbox {box}  (owns {', '.join(OWN[a])})")
        return []
    changed = []
    for a in aspects:
        box = os.path.join(root, "src", f"toy_{a}")
        for f in OWN[a]:
            s, d = os.path.join(box, f), os.path.join(main, f)
            if not os.path.exists(s):
                print(f"  {a}: {f} not in sandbox (skipped)")
            elif os.path.exists(d) and filecmp.cmp(s, d, shallow=False):
                print(f"  {a}: {f} unchanged")
            else:
                changed.append((a, f, s, d))
                print(f"  {a}: {f} {'differs' if cmd == 'diff' else '-> main'}")
    if cmd == "merge" and changed:
        bak = os.path.join(root, "backup", time.strftime("toy_%Y%m%d_%H%M%S"))
        shutil.copytree(main, bak)
        print("backup ->", bak)
        for _, _, s, d in changed:
            shutil.copy2(s, d)
    return changed


def selftest():
    import tempfile
    check_own()
    r = tempfile.mkdtemp()
    os.makedirs(os.path.join(r, "src", "toy", "sets"))
    for f in ["ink.ts", "toy.ts", "sets/warung.ts"]:
        open(os.path.join(r, "src", "toy", f), "w").write("v1")
    run("new", ["tinta", "karakter"], r)
    open(os.path.join(r, "src", "toy_tinta", "ink.ts"), "w").write("v2")
    open(os.path.join(r, "src", "toy_tinta", "toy.ts"), "w").write("not owned")    # must NOT reach main
    assert [c[1] for c in run("merge", ["tinta", "karakter"], r)] == ["ink.ts"]
    assert open(os.path.join(r, "src", "toy", "ink.ts")).read() == "v2"
    assert open(os.path.join(r, "src", "toy", "toy.ts")).read() == "v1"
    assert os.listdir(os.path.join(r, "backup"))
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        check_own()
        run(sys.argv[1], sys.argv[2].split(","))
