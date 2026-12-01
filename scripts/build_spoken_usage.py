"""Compile reviewed recording usages with bilingual examples and sense-specific links."""
import json
from pathlib import Path
from build_verb_families import sources

ROOT = Path(__file__).resolve().parents[1]


def spoken_usage_payload():
    result = {"entries": [], "revisions": [], "edges": []}
    for row in json.loads((ROOT / "scripts/content/verification/spoken-usage.json").read_text()):
        word = row["word"]
        refs = sources(row["citation"])
        entry = {key: row[key] for key in ("word", "az", "en", "example")}
        entry.update(pos="verb", sources=refs, senses=row.get("senses", []))
        result[{"add": "entries", "revise": "revisions"}[row["action"]]].append(entry)
        if "connection" in row:
            anchor, kind = row["connection"]
            proof = {"from": word, "scope": "reviewed", "senseAz": row["az"],
                     "senseEn": row["en"], "refs": refs}
            result["edges"].append([word, anchor, kind, "İfadənin işlənmə mənası", None, [proof]])
    return result


if __name__ == "__main__":
    runtime = ROOT / "dist/verification.js"
    data = json.loads(runtime.read_text().split("=", 1)[1].strip().removesuffix(";"))
    data["spokenUsage"] = spoken_usage_payload()
    runtime.write_text("window.WORD_WEB_VERIFICATION=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
