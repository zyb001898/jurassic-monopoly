"""Bake and package original wildlife sculpts. Usage from repo root:
python3 tools/creatures/bake.py            # full atlas
python3 tools/creatures/bake.py rex carno -o output/sample.glb
"""

from pathlib import Path
import argparse
import time
from sculpt import Gltf
from paint import skin
from theropods import theropod

ROOT = Path(__file__).resolve().parents[2]
SPECIES = [
    "long",
    "horn",
    "para",
    "stego",
    "wing",
    "raptor",
    "pachy",
    "spino",
    "rex",
    "carno",
    "plesio",
    "anky",
    "ichthy",
    "mosa",
]


def make(name, grid):
    if name in ("rex", "spino", "raptor", "carno"):
        return theropod(name, grid)
    if name in ("long", "horn", "para", "stego", "pachy", "anky"):
        from herbivores import herbivore

        return herbivore(name, grid)
    from marine import marine

    return marine(name, grid)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("names", nargs="*")
    ap.add_argument("--grid", type=float, default=0.0205)
    ap.add_argument("-o", "--output", default=ROOT / "jurassic/models/fauna.glb", type=Path)
    ap.add_argument("--fast", action="store_true")
    argv = ap.parse_args()
    doc = Gltf()
    for i, name in enumerate(argv.names or SPECIES):
        start = time.time()
        m = make(name, 0.03 if argv.fast else argv.grid)
        stats = []
        for lod, limit in enumerate((22100 if argv.fast else 47800, 2480)):
            data = m.surface(limit, skin)
            doc.model(name, m.rig, lod, data, [(i % 4) * 7.0, 0.0, (i // 4) * 7.0])
            stats.append((len(data[0]), len(data[-1])))
        print("%s %.2fs" % (name, time.time() - start), stats, flush=True)
        del m
    doc.save(argv.output)
    print(argv.output, argv.output.stat().st_size, "bytes")
