"""Authored development examples, deliberately visible while editing chat rules."""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate_translation_prose import summary, translate

# These are one possible set of English renderings. Other valid wording
# and gender-neutral pronouns can score lower against a single reference.
PAIRS = [
    ("Mən sabah vsyo ravno gedəcəyəm.", "I'll go tomorrow anyway."),
    ("Mənə vso ravno.", "It doesn't matter to me."),
    ("Na vsyakiy sluchay, bileti də gətir.", "Just in case, bring the ticket too."),
    ("Na samom dele, mən uje evdəyəm.", "Actually, I'm already at home."),
    ("Esli chto, mənə zəng et.", "If anything comes up, call me."),
    ("K sojaleniyu, bu gün gələ bilmərəm.", "Unfortunately, I can't come today."),
    ("Cestno govorya, mən bunu bilmirdim.", "Honestly, I didn't know that."),
    ("Voobwe, sən nə istəyirsən?", "What do you even want?"),
    ("Mən poka chto evdəyəm.", "I'm at home for now."),
    ("Daje anam bunu bilir.", "Even my mother knows that."),
    ("Sabah obyazatelno gəl.", "Make sure you come tomorrow."),
    ("O, do six por işdədir.", "He's still at work."),
    ("Po moyemu, sən haqlısan.", "I think you're right."),
    ("V lubom slucaye, biz səni gözləyəcəyik.", "In any case, we'll wait for you."),
    (
        "Mən də kak raz bunu demək istəyirdim.",
        "That's exactly what I wanted to say too.",
    ),
    ("Prosto mənə yaz, esli chto.", "Just text me if anything comes up."),
    ("Kstati, bilet nə qədərdir?", "By the way, how much is the ticket?"),
    ("Mən ni razu orada olmamışam.", "I've never been there."),
    ("Slava bogu, hamı yaxşıdır.", "Thank God, everyone's fine."),
    ("Kak obichno, o gecikdi.", "As usual, he was late."),
    ("V printsipe, bu mümkündür.", "In principle, it's possible."),
    ("Sən toçno gəlirsən?", "Are you definitely coming?"),
    ("Po ideye, avtobus indi gəlməlidir.", "In theory, the bus should arrive now."),
    ("Karoce, sabah görüşərik.", "In short, see you tomorrow."),
]

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("control_port", type=int)
    parser.add_argument("candidate_port", type=int)
    parser.add_argument("--browser", default="/usr/bin/chromium")
    args = parser.parse_args()
    sources, refs = zip(*PAIRS)
    outputs = [
        translate(f"http://127.0.0.1:{port}", args.browser, "az", sources)
        for port in [args.control_port, args.candidate_port]
    ]
    print(summary(refs, *outputs))
