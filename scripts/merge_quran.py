import json, io, os

here = os.path.dirname(os.path.abspath(__file__))
base = os.path.join(here, "..", "renderer", "data") + os.sep
ar = json.load(io.open(base + "quran_ar_raw.json", encoding="utf-8"))
en = json.load(io.open(base + "quran_en_raw.json", encoding="utf-8"))
assert ar["code"] == 200 and en["code"] == 200
sa = ar["data"]["surahs"]
se = en["data"]["surahs"]
out = []
BISMILLAH = sa[0]["ayahs"][0]["text"].lstrip("\ufeff").strip()

for a, e in zip(sa, se):
    assert a["number"] == e["number"]
    ayahs = []
    for aa, ee in zip(a["ayahs"], e["ayahs"]):
        assert aa["numberInSurah"] == ee["numberInSurah"]
        ar_text = aa["text"].lstrip("\ufeff").strip()
        if aa["numberInSurah"] == 1 and a["number"] not in (1, 9) and ar_text.startswith(BISMILLAH):
            ar_text = ar_text[len(BISMILLAH):].strip()
        ayahs.append({"n": aa["numberInSurah"], "ar": ar_text, "en": ee["text"]})
    out.append({
        "id": a["number"],
        "name": a["name"].replace("\u0633\u064f\u0648\u0631\u064e\u0629\u064f ", ""),
        "translit": a["englishName"],
        "meaning": a["englishNameTranslation"],
        "type": a["revelationType"],
        "ayahs": ayahs,
    })
json.dump(out, io.open(base + "quran.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("surahs:", len(out), "ayahs:", sum(len(s["ayahs"]) for s in out))
print(json.dumps(out[0], ensure_ascii=False)[:300])
print(json.dumps(out[1], ensure_ascii=False)[:200])
for f in ("quran_ar_raw.json", "quran_en_raw.json"):
    p = base + f
    if os.path.exists(p):
        os.remove(p)
