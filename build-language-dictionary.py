"""Build language-names.js from Canada's ISO 639-3 Name Index JSON.

Usage: python build-language-dictionary.py path/to/iso-639-3_name_index.json
Source: https://open.canada.ca/data/en/dataset/f5933709-4775-4ea0-ade7-499faa29b7ed
"""
import json
import sys
from pathlib import Path

with open(sys.argv[1], encoding="utf-8-sig") as source:
    data = json.load(source)
names = [[code, row["Print_Name"], row["Inverted_Name"]]
         for code, row in sorted(data.items()) if row.get("Print_Name")]
output = "// Generated from the Canadian Open Government ISO 639-3 Name Index.\n"
output += "export const languageNames = " + json.dumps(names, ensure_ascii=False, separators=(",", ":")) + ";\n"
Path(__file__).with_name("language-names.js").write_text(output, encoding="utf-8")
