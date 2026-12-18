"""Build the bundled GeoNames postal lookup files from allCountries.zip."""
import collections
import gzip
import json
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parent
out = root / "postal-data"
out.mkdir(exist_ok=True)
data = collections.defaultdict(lambda: collections.defaultdict(set))
with zipfile.ZipFile(sys.argv[1]) as archive, archive.open("allCountries.txt") as source:
    for line in source:
        cols = line.decode("utf-8").rstrip("\r\n").split("\t")
        if len(cols) < 8:
            continue
        country, code, place, admin1, _, admin2 = cols[:6]
        if country and code and place:
            key = code.upper().replace(" ", "").replace("-", "")
            data[country][key].add((place, admin1, admin2))

for country, codes in data.items():
    obj = {code: sorted(rows) for code, rows in sorted(codes.items())}
    encoded = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    (out / (country + ".bin")).write_bytes(gzip.compress(encoded, compresslevel=9, mtime=0))

codes = sorted(data)
(root / "postal-countries.js").write_text(
    "export const postalCountries = new Set(" + json.dumps(codes) + ");\n", encoding="utf-8")
