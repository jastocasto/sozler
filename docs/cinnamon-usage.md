# Sözlər · Words from the Cinnamon translation

## What the comparison found

The [Azerbaijani Cinnamon catalogue](https://github.com/linuxmint/cinnamon-translations/blob/6b5711547549bbb5b874a236620f7cde6d19ddcf/po-export/cinnamon/cinnamon-az.po) has 2,071 messages excluding the metadata header. Of those, 1,335 have at least one Azerbaijani translation and 736 are blank. A plural message counts once.

At the previous preview (`7fe5e126b`), the first pass identified 1,675 distinct word forms in the translations. Of these, 1,193 did not exactly match a dictionary heading. That number includes ordinary inflections like **pəncərəni** and commands like **göstər**, names and incidental fragments. Treat it as a review queue. One translation project provides evidence of written use and carries no weight in the site's spoken usage counts, CEFR levels or ratings.

The reviewed batch adds 12 entries and revises 20 existing ones. The new examples and replies are original learning material. The translations in this file vary by contributor. English *application* appears as **proqram** on line 483 and **applications** as **uyğulamalar** on line 2683. The app identifies variants and retains more familiar options. Some lines contain errors, including **aşağlı** on line 4168.

## What to try

| Source lines | Expression or contrast | Learning example |
| --- | --- | --- |
| 8255–8261 | **yox saymaq** means to ignore. **Quş qoymaq** means to tick a box. | **Adının qarşısına quş qoy.** Put a check mark next to your name. |
| 38, 855 | **Keçid sözü** is a term for a password. Compare **parol**, **şifrə**. | **Şifrələr uyğun gəlmir.** The passwords don't match. |
| 1103 | **Kiminlə əlaqə saxlamaq?** Whom should I contact? | **Mənimlə əlaqə saxla.** Contact me. |
| 1926, 2032, 7358 | **əlçatan**, **əlçatan deyil**, **əlçatmaz** | **Bu fayl artıq əlçatan deyil.** This file is no longer available. |
| 2236–2250, 2382 | Time elapsed versus remaining | **İki dəqiqə öncə** means two minutes ago. **İki dəqiqə qalıb** means two minutes are left. |
| 2503 | **ləğv etmək** | **Görüşü ləğv edəcəyəm.** I'll cancel the meeting. |
| 3215–3260, 4803 | **quraşdırmaq**, **güncəlləmək**, **güncəllənmə**, **endirmək** | **Tətbiqi yenilədin?** Did you update the app? |
| 55, 309, 1107, 1280, 9669 | **fayl sistemi**, **iş masası**, **iş sahəsi**, **yenidən başlatmaq** | **Telefonu yenidən başlat.** Restart the phone. |

The clock and scheduling patterns are teaching extensions. **Bir az əvvəl** and **az qalmaq** are supported by the explanatory dictionary and used here to extend the catalogue's time expressions. Time handling distinguishes a duration from a clock reading and matches complete clauses. It does not attempt unrestricted sentence parsing.

## The word Türkman

The [2006 explanatory dictionary](https://github.com/azerbaijan-mcp/azerbaijan-mcp/releases/tag/dict-data-1) quotes **türkmanlardan** from *Koroğlu* under **xeyir-duaçı** (vol. II, p. 435). See also **oğuz** (III, p. 515) and **türkmən** (IV, p. 388). The [Oriental Numismatic Society newsletter, issue 148](https://github.com/esnible/esnible.github.io/blob/e48176baa349c47fec828f42829026d58ff88cf7/jons/ONS_148.md#L994-L996) uses *Turkoman* in a historical description of dynasties. These references support distinguishing the terms in context. They do not identify a specific speaker's intended community or establish the origin of **Əsənliklər!** See [the greeting notes](greeting-usage.md).

## Other candidates for review

These strings also lack exact headings after this batch. Keep reusable expressions separate from whole interface messages. Check the alternative wording against another independent source before promoting it.

| Lines | Cinnamon wording | What to review |
| --- | --- | --- |
| 1972, 2732, 3821 | **Oturumdan çıx** | Log out. Compare ending a session with signing out of an account. Look for **hesabdan çıxmaq** as well. |
| 2036, 2131 | **Bağlantı uğursuz oldu** | Connection failed. Test **uğursuz olmaq** in other settings before generalizing. |
| 2110, 6878, 6882 | **ötürücüsüz** | Used here for *wireless*. Sözlər already has **simsiz**. Keep the existing headword and check the variant. |
| 1116, 6028 | **Qurmaca bilgisi** | Used here for *system information*. Look for independent examples before assigning that sense to **qurmaca**. |
| 7281, 7285 | **Səsi yoxla** | Test the sound. A candidate for a sentence example under **yoxlamaq**. |

## Repeating the review

Pass a local copy of the linked catalogue to `python3 -B scripts/audit_cinnamon.py cinnamon-az.po --review-tsv /tmp/cinnamon-review.tsv`. The tool verifies the Git blob ID and reads the current core. Counts of unmatched surface forms change as words are added. Keep the export outside the repository. The source file and raw review queue are excluded from the app.

For a reviewed expression with a figurative or specialist meaning, use `componentLinks: "reviewed"` in the supplement and supply the appropriate connections explicitly. This keeps unrelated families out of the map. Build the dictionary and the map before checking the release as documented in the greeting notes. Run `tests/cinnamon-lookup.cjs` and `tests/cinnamon-readings.cjs` as well. The tests use local examples and make no claims about accuracy on unseen sentences.
