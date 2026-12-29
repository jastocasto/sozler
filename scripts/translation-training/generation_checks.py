"""Two-way checks for the new constructions. These are authored feature
cases, not a representative benchmark and never an input to model training.
Use an isolated browser and the public translator on each local build.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate_translation_prose import summary, translate

PAIRS = [
    (
        "The manager allowed us to sign the contract.",
        "Müdir bizim müqaviləni imzalamağımıza icazə verdi.",
    ),
    (
        "Did the teacher allow you to open the window?",
        "Müəllim sənin pəncərəni açmağına icazə verdi?",
    ),
    (
        "My father did not allow me to go outside.",
        "Atam mənim çölə çıxmağıma icazə vermədi.",
    ),
    (
        "I will not allow you to delete the message.",
        "Sənin mesajı silməyinə icazə verməyəcəyəm.",
    ),
    (
        "My friend allowed me to check the schedule.",
        "Dostum mənim cədvəli yoxlamağıma icazə verdi.",
    ),
    (
        "The doctor allowed the children to go home.",
        "Həkim uşaqların evə getməsinə icazə verdi.",
    ),
    (
        "The teacher did not prevent us from asking a question.",
        "Müəllim bizim sual verməyimizə mane olmadı.",
    ),
    (
        "We prevented them from selling the car.",
        "Biz onların maşını satmasına mane olduq.",
    ),
    (
        "Do not prevent me from talking to the children.",
        "Uşaqlarla danışmağıma mane olma.",
    ),
    ("Let me finish the work.", "İşi bitirməyimə imkan ver."),
    ("Do not let them read the letters.", "Onların məktubları oxumasına imkan vermə."),
    ("My mother let me come in.", "Anam içəri girməyimə imkan verdi."),
    (
        "I asked my sister to bring me the tickets.",
        "Mən bacımdan mənə biletləri gətirməsini xahiş etdim.",
    ),
    (
        "We asked the manager to send us the documents.",
        "Biz müdirdən bizə sənədləri göndərməsini xahiş etdik.",
    ),
    (
        "The teacher asked us not to change the list.",
        "Müəllim bizdən siyahını dəyişdirməməyimizi xahiş etdi.",
    ),
    (
        "I want you to show me the photos.",
        "Sənin mənə şəkilləri göstərməyini istəyirəm.",
    ),
    (
        "The coach wants us to check the schedule.",
        "Məşqçi bizim cədvəli yoxlamağımızı istəyir.",
    ),
    (
        "They wanted me to bring them the keys.",
        "Onlar mənim onlara açarları gətirməyimi istəyirdilər.",
    ),
    (
        "I did not want you to delete the messages.",
        "Sənin mesajları silməyini istəmirdim.",
    ),
    ("We have already read the reports.", "Biz artıq hesabatları oxumuşuq."),
    ("Did you bring me the book yesterday?", "Dünən mənə kitabı gətirdin?"),
    (
        "My brother sent me the tickets yesterday.",
        "Qardaşım dünən mənə biletləri göndərdi.",
    ),
    ("We had to open the windows.", "Biz pəncərələri açmalı olduq."),
    (
        "The manager will have to change the schedule.",
        "Müdir cədvəli dəyişdirməli olacaq.",
    ),
    (
        "We will have to prepare the documents tomorrow.",
        "Biz sabah sənədləri hazırlamalı olacağıq.",
    ),
    ("I had to return the keys.", "Açarları qaytarmalı oldum."),
    ("You should check the list.", "Sən siyahını yoxlamalısan."),
    (
        "My friend said that they would show us the photos.",
        "Dostum dedi ki, bizə şəkilləri göstərəcək.",
    ),
    (
        "The teacher wanted me to read the book, but I did not have time.",
        "Müəllim mənim kitabı oxumağımı istəyirdi, amma vaxtım yox idi.",
    ),
    (
        "We asked them to send us the schedule. They sent us the schedule yesterday.",
        "Biz onlardan bizə cədvəli göndərmələrini xahiş etdik. Onlar dünən bizə cədvəli göndərdilər.",
    ),
]


def run(origin, lang):
    return translate(
        origin, "/usr/bin/chromium", lang, [pair[lang == "az"] for pair in PAIRS]
    )


if __name__ == "__main__":
    before, after = sys.argv[1:]
    for lang in ("en", "az"):
        refs = [pair[lang == "en"] for pair in PAIRS]
        print(lang, summary(refs, run(before, lang), run(after, lang)), flush=True)
