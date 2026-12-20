/* Curated verse references + hadith for "Verse of the day" and the blocking overlay.
 * Verse text is resolved from quran.json (Arabic + Saheeh International English) at runtime,
 * so nothing here can drift from the mushaf text. [surah, ayah] are 1-indexed.
 */
(function (root) {
  "use strict";

  const hadith = (ar, en, ref) => ({ ar, en, ref });

  root.AMAN_VERSES = {
    dailyRefs: [
      [2, 286], [2, 152], [2, 186], [2, 216], [2, 255], [2, 45], [2, 153], [2, 201],
      [3, 8], [3, 139], [3, 185], [4, 103], [7, 200], [7, 201], [11, 88], [12, 87],
      [13, 28], [14, 7], [16, 97], [17, 79], [20, 114], [24, 30], [24, 31], [25, 70],
      [29, 45], [33, 41], [39, 53], [40, 60], [51, 56], [57, 16], [63, 9], [64, 16],
      [65, 2], [65, 3], [66, 8], [87, 16], [87, 17], [94, 5], [94, 6], [103, 2], [103, 3], [110, 3],
    ],
    dailyHadiths: [
      hadith(
        "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ",
        "The most beloved deeds to Allah are the most consistent, even if they are small.",
        "Sahih al-Bukhari 6464"
      ),
      hadith(
        "إِنَّ اللَّهَ لَا يَنْظُرُ إِلَىٰ صُوَرِكُمْ وَأَمْوَالِكُمْ، وَلَٰكِنْ يَنْظُرُ إِلَىٰ قُلُوبِكُمْ وَأَعْمَالِكُمْ",
        "Allah does not look at your appearance or your wealth, but He looks at your hearts and your deeds.",
        "Sahih Muslim 2564"
      ),
      hadith(
        "لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ",
        "The strong is not the one who overcomes people by his strength, but the strong is the one who controls himself while in anger.",
        "Sahih al-Bukhari 6114"
      ),
      hadith(
        "اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا، وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ",
        "Fear Allah wherever you are, follow a bad deed with a good deed and it will erase it, and treat people with good character.",
        "Jami' at-Tirmidhi 1987 — hasan"
      ),
    ],
    overlayRefs: [
      [29, 45], [24, 30], [24, 31], [17, 32], [12, 53], [7, 200], [7, 201], [20, 14],
      [63, 9], [87, 16], [87, 17], [2, 45], [13, 28], [3, 133], [3, 134], [39, 53],
      [23, 5], [41, 34], [102, 1], [57, 16],
    ],
    overlayHadiths: [
      hadith(
        "إِنَّ اللَّهَ لَا يَنْظُرُ إِلَىٰ صُوَرِكُمْ وَأَمْوَالِكُمْ، وَلَٰكِنْ يَنْظُرُ إِلَىٰ قُلُوبِكُمْ وَأَعْمَالِكُمْ",
        "Allah does not look at your appearance or your wealth, but He looks at your hearts and your deeds.",
        "Sahih Muslim 2564"
      ),
      hadith(
        "لَيْسَ الشَّدِيدُ بِالصُّرَعَةِ، إِنَّمَا الشَّدِيدُ الَّذِي يَمْلِكُ نَفْسَهُ عِنْدَ الْغَضَبِ",
        "The strong is not the one who overcomes people by his strength, but the strong is the one who controls himself while in anger.",
        "Sahih al-Bukhari 6114"
      ),
      hadith(
        "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ",
        "The most beloved deeds to Allah are the most consistent, even if they are small.",
        "Sahih al-Bukhari 6464"
      ),
    ],
    dhikrPresets: [
      { key: "subhanallah", ar: "سُبْحَانَ اللَّهِ", tr: "SubhanAllah", en: "Glory be to Allah", target: 33 },
      { key: "alhamdulillah", ar: "الْحَمْدُ لِلَّهِ", tr: "Alhamdulillah", en: "All praise is for Allah", target: 33 },
      { key: "allahuakbar", ar: "اللَّهُ أَكْبَرُ", tr: "Allahu Akbar", en: "Allah is the Greatest", target: 34 },
      { key: "tahlil", ar: "لَا إِلَٰهَ إِلَّا اللَّهُ", tr: "La ilaha illallah", en: "There is no god but Allah", target: 100 },
      { key: "istighfar", ar: "أَسْتَغْفِرُ اللَّهَ", tr: "Astaghfirullah", en: "I seek Allah's forgiveness", target: 100 },
      { key: "hawqala", ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", tr: "La hawla wa la quwwata illa billah", en: "There is no power except with Allah", target: 100 },
      { key: "tasbih", ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", tr: "SubhanAllahi wa bihamdih", en: "Glory and praise be to Allah", target: 100 },
    ],
    /** Resolve a [surah, ayah] ref using loaded quran data. */
    resolveVerse(quran, ref) {
      const surah = quran && quran[ref[0] - 1];
      const ayah = surah && surah.ayahs[ref[1] - 1];
      if (!ayah) return null;
      return {
        ar: ayah.ar,
        en: ayah.en,
        ref: surah.translit + " " + ref[0] + ":" + ref[1],
        refAr: surah.name + " " + ref[0] + ":" + ref[1],
      };
    },
    dailyPool() {
      return [
        ...this.dailyRefs.map((r) => ({ kind: "verse", ref: r })),
        ...this.dailyHadiths.map((h) => ({ kind: "hadith", h })),
      ];
    },
    overlayPool() {
      return [
        ...this.overlayRefs.map((r) => ({ kind: "verse", ref: r })),
        ...this.overlayHadiths.map((h) => ({ kind: "hadith", h })),
      ];
    },
    resolveItem(quran, item) {
      if (item.kind === "verse") return this.resolveVerse(quran, item.ref);
      return { ar: item.h.ar, en: item.h.en, ref: item.h.ref, refAr: item.h.ref };
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
