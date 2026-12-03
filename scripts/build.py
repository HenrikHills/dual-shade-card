#!/usr/bin/env python3
"""Build dual-shade-card.js from src/dual-shade-card.src.js + translations/*.json.

HACS only installs the single file named in hacs.json, so the translation
files are inlined into it here.

    python scripts/build.py           # write dual-shade-card.js
    python scripts/build.py --check   # exit 1 if dual-shade-card.js is stale / a translation is invalid
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "dual-shade-card.src.js"
OUT = ROOT / "dual-shade-card.js"
MARKER = "/*__TRANSLATIONS__*/{}"
BANNER = "/* GENERATED FILE - edit src/dual-shade-card.src.js and translations/*.json, then run: python scripts/build.py */\n"


def load_translations():
    en = json.loads((ROOT / "translations" / "en.json").read_text(encoding="utf-8"))
    out, problems = {}, []
    for path in sorted((ROOT / "translations").glob("*.json")):
        code = path.stem
        data = json.loads(path.read_text(encoding="utf-8"))
        if "lang_name" not in data:
            problems.append(f"{path.name}: missing 'lang_name'")
        for key in data:
            if key not in en:
                problems.append(f"{path.name}: unknown key '{key}'")
        missing = [k for k in en if k not in data]
        if missing:
            print(f"note: {path.name} lacks {len(missing)} key(s), English is used for them: {', '.join(missing)}")
        out[code] = data
    return out, problems


def build():
    translations, problems = load_translations()
    if problems:
        print("\n".join(problems), file=sys.stderr)
        sys.exit(1)
    src = SRC.read_text(encoding="utf-8")
    if MARKER not in src:
        sys.exit("marker not found in source")
    body = json.dumps(translations, ensure_ascii=False, indent=2)
    return BANNER + src.replace(MARKER, body)


if __name__ == "__main__":
    result = build()
    if "--check" in sys.argv:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current.replace("\r\n", "\n") != result:
            sys.exit("dual-shade-card.js is out of date: run python scripts/build.py and commit it")
        print("up to date")
    else:
        OUT.write_bytes(result.encode("utf-8"))
        print(f"wrote {OUT.relative_to(ROOT)}")
