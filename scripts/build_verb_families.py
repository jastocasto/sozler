"""Compile bilingual, sense-specific derivations and compounds into verification.js."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "scripts/content/verb-families"
RUNTIME = ROOT / "dist/verification.js"
GRAMMAR = {"title": "Azərbaycan dilinin tədrisi məsələləri · feilin məna növləri",
           "url": "https://azlib.org/media/books/Azerbaycan_dilinin_tedrisi_meseleleri.pdf"}


def sources(citation):
    if citation in ("source", "owner"):
        return []
    if citation == "grammar":
        return [GRAMMAR]
    if citation.startswith("https://"):
        site = citation.split("/")[2].removeprefix("www.")
        return [{"title": site, "url": citation}]
    volume, page = map(int, citation.split(":"))
    return [{"title": f"Azərbaycan dilinin izahlı lüğəti · cild {volume}, PDF s. {page}",
             "url": f"https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_{volume}.pdf#page={page}"}]


def verb_family_payload():
    payload = {"entries": [], "revisions": [], "edges": []}
    seen = set()

    def add(action, word, base, az, en, citation, aliases=""):
        assert action in ("add", "revise") and az and en and word not in seen, word
        pos = "verb" if word.endswith(("maq", "mək")) else "noun"
        assert pos == "noun" or en.startswith("to "), word
        seen.add(word)
        refs = sources(citation)
        entry = {"word": word, "pos": pos, "az": az, "en": en, "senses": [], "sources": refs}
        if base:
            entry["base"] = base
        if aliases:
            entry["aliases"] = aliases.split(",")
        if citation == "grammar":
            entry["usage"] = "Qaydaya uyğun törəmə. İşlənmə mənası kontekstdən asılı ola bilər."
        if citation == "owner":
            entry["usage"] = "Saytın sahibinin danışıqda eşitdiyi ifadə. Mənası hələ dəqiqləşdirilir."
        payload["entries" if action == "add" else "revisions"].append(entry)
        if base:
            proof = {"scope": "root-family", "language": "az", "from": word,
                     "head": word, "senseAz": az, "senseEn": en, "refs": refs}
            payload["edges"].append([word, base, "root", "Fel ailəsi · " + base, None, [proof]])

    for line in (CONTENT / "entries.tsv").read_text().splitlines():
        if line and not line.startswith("#"):
            add(*line.split("|"))

    for line in (CONTENT / "light-verbs.tsv").read_text().splitlines():
        if line and not line.startswith("#"):
            prefix, az, en = line.split("|")
            for auxiliary, citation in [("edilmək", "2:5"), ("olunmaq", "3:522")]:
                add("add", f"{prefix} {auxiliary}", f"{prefix} etmək", az, en, citation)

    # Passives of transitive "X etmək" verbs that the dictionaries leave out (həsr etmək -> həsr olunmaq, həsr edilmək).
    for line in (CONTENT / "light-verb-passives.tsv").read_text().splitlines():
        if line and not line.startswith("#"):
            prefix, en, forms = line.split("|")
            for auxiliary in forms.split(","):
                other = "edilmək" if auxiliary == "olunmaq" else "olunmaq"
                az = f"Başqası tərəfindən {prefix} {other}; «{prefix} etmək» feilinin məchul növü."
                add("add", f"{prefix} {auxiliary}", f"{prefix} etmək", az, en, "grammar")
    return payload


if __name__ == "__main__":
    data = json.loads(RUNTIME.read_text().split("=", 1)[1].strip().removesuffix(";"))
    data["verbFamilies"] = verb_family_payload()
    RUNTIME.write_text("window.WORD_WEB_VERIFICATION=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
