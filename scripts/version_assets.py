#!/usr/bin/env python3
"""Give every browser asset a content-specific cache key at publication."""
from pathlib import Path
import hashlib,re,subprocess,sys
root=Path(__file__).resolve().parent.parent/'dist'
subprocess.run([sys.executable, root.parent/'scripts/build_verb_cases.py'], check=True)
subprocess.run(['node', root.parent/'scripts/build_settings_coverage.cjs'], check=True)
subprocess.run(['node', root.parent/'scripts/build_word_wheel.cjs'], check=True)
subprocess.run(['node', root.parent/'scripts/build_translation_lexicon.cjs'], check=True)
subprocess.run([sys.executable, root.parent/'scripts/build_keyboard_supplement.py'], check=True)
(root/'translator/keyboard-participles.js').write_bytes(
    subprocess.check_output(['node', root.parent/'scripts/keyboard_inflections.cjs', '--embedded']))

(root/'translator/keyboard-speech.js').write_bytes(
    subprocess.check_output(['node', root.parent/'scripts/keyboard_inflections.cjs', '--speech']))

def version(match):
 prefix,name=match.groups()
 digest=hashlib.sha256((root/name).read_bytes()).hexdigest()[:16]
 return f'{prefix}"{name}?v={digest}"'

# Hash dependencies before their parents so lazy modules also refresh offline.
def version_imports(module, paths):
 text=module.read_text()
 for path in paths:
  digest=hashlib.sha256((module.parent/path).read_bytes()).hexdigest()[:16]
  text=re.sub("'"+re.escape(path)+r"(?:\?v=[a-f0-9]+)?'",f"'{path}?v={digest}'",text)
 module.write_text(text)

translator=root/'translator'
version_imports(translator/'usage-data.js',['../reading-examples.js','../sentence-games-data.js','../lesson-links.js','../event-readings.js'])
version_imports(translator/'usage.js',['../time-language.js','../conjugation-engine.js','../reading-matches.js','../case-sentences.js','./usage-data.js'])
version_imports(translator/'calendar-readings.js',['../time-language.js'])
version_imports(translator/'predicates.js',['./chat-states.js','./calendar-readings.js','../plan-readings.js','../state-readings.js','../outcome-readings.js','../morphology.js','../feeling-readings.js','../permission-readings.js','../conjugation-engine.js','../reading-matches.js','../recall-readings.js','../obligation-readings.js'])
version_imports(translator/'location-readings.js',['./journeys.js','../conjugation-engine.js','../reading-matches.js','./world-places.js','./azerbaijan-places.js'])
version_imports(translator/'location-checks.js',['./location-readings.js','../conjugation-engine.js'])
version_imports(translator/'transfer-lexicon.js',['./lexicon-data.js','../conjugation-engine.js','../conjugation-english.js','../morphology.js'])
version_imports(translator/'group-readings.js',['./transfer-lexicon.js','./journeys.js'])
version_imports(translator/'concessions.js',['./transfer-lexicon.js','./journeys.js'])
version_imports(translator/'worth-readings.js',['./transfer-lexicon.js'])
version_imports(translator/'clock-readings.js',['../time-language.js','../morphology.js'])
version_imports(translator/'ongoing.js',['../acronyms.js','../reading-matches.js','./clock-readings.js','./transfer-lexicon.js'])
version_imports(translator/'reasons.js',['../reading-matches.js','./transfer-lexicon.js','./concessions.js','./journeys.js'])
version_imports(translator/'hypotheticals.js',['../reading-matches.js','./transfer-lexicon.js','./concessions.js','./reasons.js','./journeys.js'])
version_imports(translator/'match-results.js',['./clock-readings.js','../reading-matches.js'])
version_imports(translator/'participants.js',['../reading-matches.js','./transfer-lexicon.js'])
version_imports(translator/'money-readings.js',['./participants.js','./clock-readings.js','../reading-matches.js','./transfer-lexicon.js'])
version_imports(translator/'relative-readings.js',['./transfer-lexicon.js','./clock-readings.js'])
version_imports(translator/'requests.js',['./relative-readings.js','./participants.js','../reading-matches.js','./transfer-lexicon.js','./concessions.js','./reasons.js','./journeys.js'])
version_imports(translator/'completed.js',['./participants.js','./requests.js','./concessions.js','./transfer-lexicon.js'])
version_imports(translator/'case-questions.js',['../case-sentences.js','./participants.js','./transfer-lexicon.js'])
version_imports(translator/'indirect.js',['./case-questions.js','./completed.js','./participants.js','./requests.js','./concessions.js','./transfer-lexicon.js'])
version_imports(translator/'modality.js',['./completed.js','./participants.js','./requests.js','./concessions.js','./transfer-lexicon.js'])
version_imports(translator/'object-clauses.js',['./relative-readings.js','./completed.js','./participants.js','./transfer-lexicon.js'])
version_imports(translator/'case-meanings.js',['../reading-matches.js','../case-sentences.js','./transfer-lexicon.js'])
version_imports(translator/'sequence.js',['./participants.js','./requests.js','./relative-readings.js','./concessions.js','./completed.js','./transfer-lexicon.js'])
version_imports(translator/'contrast-readings.js',['./case-questions.js','./participants.js','./transfer-lexicon.js','./completed.js','./relative-readings.js'])
version_imports(translator/'said-content.js',['./participants.js','./transfer-lexicon.js','./completed.js'])
version_imports(translator/'connected-actions.js',['./case-questions.js','./participants.js','./completed.js','./concessions.js','./requests.js','./transfer-lexicon.js','./relative-readings.js'])
version_imports(translator/'permissions.js',['./requests.js','./participants.js','./concessions.js','./transfer-lexicon.js'])
version_imports(translator/'chat-plans.js',['./requests.js','./concessions.js','./participants.js','./transfer-lexicon.js'])
version_imports(translator/'everyday.js',['./chat-plans.js','./permissions.js','./connected-actions.js','./said-content.js','./contrast-readings.js','./clock-readings.js','./sequence.js','./case-meanings.js','./case-questions.js','./object-clauses.js','./modality.js','./completed.js','./indirect.js','./participants.js','./money-readings.js','./requests.js','./match-results.js','./hypotheticals.js','./reasons.js','./ongoing.js','./group-readings.js','./concessions.js','./worth-readings.js','./predicates.js','./location-readings.js','./usage.js'])
version_imports(translator/'conversation.js',['./everyday.js'])
version_imports(translator/'clause-readings.js',['../name-spellings.js','./question-cues.js'])
version_imports(translator/'register.js',['./clause-readings.js'])
version_imports(translator/'word-senses.js',['../morphology.js','../conjugation-engine.js'])
version_imports(translator/'habit-readings.js',['../conjugation-engine.js','../conjugation-english.js','../conjugation-data.js'])
version_imports(translator/'time-readings.js',['../conjugation-engine.js','../conjugation-english.js','../conjugation-data.js'])
version_imports(translator/'keyboard.js',['./keyboard-data.js','./keyboard-speech.js','./keyboard-paradigms.js','./keyboard-participles.js','./keyboard-supplement.js','../typed-azerbaijani.js','./spoken-forms.js','./location-checks.js'])
version_imports(translator/'chat-readings.js',['../usage-evidence.js','./keyboard.js'])
version_imports(translator/'measurements.js',['./clock-readings.js'])
version_imports(translator/'idioms.js',['../conjugation-engine.js','./idioms-data.js'])
version_imports(translator/'report-readings.js',['./transfer-lexicon.js'])
version_imports(translator/'schedule-details.js',['../time-language.js'])
version_imports(translator/'interval-readings.js',['./transfer-lexicon.js','./clock-readings.js'])
version_imports(translator/'context.js',['./prose.js','./money-readings.js','./group-readings.js','./worth-readings.js','./concessions.js','./relative-readings.js','./schedule-details.js','./calendar-readings.js','./journeys.js','./interval-readings.js','./report-readings.js','./location-checks.js','./predicates.js','./measurements.js','./azerbaijan-places.js','./transfer-lexicon.js','./idioms.js','./chat-readings.js','./conversation.js','./spoken-forms.js','./question-cues.js','./clause-readings.js','./clock-readings.js','./word-senses.js','./habit-readings.js','./time-readings.js'])
version_imports(translator/'modal-forms.js',['../conjugation-engine.js','../conjugation-data.js'])
version_imports(translator/'example-transfer.js',['./lexicon-data.js','./transfer-lexicon.js'])
version_imports(translator/'typos.js',['../typed-azerbaijani.js','./lexicon-data.js','./transfer-lexicon.js','./english-guard.js'])
version_imports(translator/'learned-accents.js',['./accent-weights.js'])
version_imports(translator/'touch-typing.js',['./english-priors.js'])
version_imports(translator/'context-net.js',['./context-weights.js'])
version_imports(translator/'context-accents.js',['./context-net.js'])
version_imports(translator/'text-normalization.js',['./mixed-speech.js','./context-accents.js','./touch-typing.js','./learned-accents.js','./keyboard.js','./everyday.js','../morphology.js','./chat-readings.js','./typos.js'])
version_imports(translator/'transfer.js',['./transfer-lexicon.js','../time-language.js'])
version_imports(translator/'direct-speech.js',['./transfer-lexicon.js'])
version_imports(translator/'printed-lines.js',['./transfer-lexicon.js'])
version_imports(translator/'rule-engine.js',['./mixed-speech.js','./printed-lines.js','./direct-speech.js','../acronyms.js','./predicates.js','./location-readings.js','../conjugation-engine.js','../sentence-lookup.js','./context.js','./modal-forms.js','./text-normalization.js','./example-transfer.js','./transfer-lexicon.js','./transfer.js'])
version_imports(translator/'quantity-checks.js',['./clock-readings.js','./calendar-readings.js'])
version_imports(translator/'retention.js',['./retention-weights.js'])
version_imports(translator/'candidate-ranking.js',['./short-utterances.js','./retention.js','./quantity-checks.js','./schedule-details.js','./calendar-readings.js'])
version_imports(translator/'ranked-worker.js',['./ranked.wasm','./candidate-decoder.js','./candidate-ranking.js','./rank-weights.js'])
version_imports(translator/'named-entities.js',['./name-forms.js'])
version_imports(translator/'device.js',['./mixed-speech.js','./prose.js','./quantity-checks.js','./named-entities.js','./ranked-worker.js','./coverage.js','./context.js','./modal-forms.js','./text-normalization.js','./rule-engine.js'])
version_imports(translator/'engine.js',['./mixed-speech.js','./chat-states.js','./printed-lines.js','./direct-speech.js','../acronyms.js','../conjugation-engine.js','../sentence-lookup.js','./text-normalization.js','./transfer-lexicon.js','./conversation.js','./rule-engine.js','./device.js'])
ui=root/'sentence-ui.js'
def module_url(match):
 name=match[1]
 digest=hashlib.sha256((root/name).read_bytes()).hexdigest()[:16]
 return f"'./{name}?v={digest}'"
ui.write_text(re.sub(r"'\./(translator/(?:context|engine|register|text-normalization)\.js)(?:\?v=[a-f0-9]+)?'",module_url,ui.read_text()))

app=root/'app.js'
usage_hash=hashlib.sha256((root/'interview-usage.json').read_bytes()).hexdigest()[:16]
app.write_text(re.sub(r"'interview-usage\.json(?:\?v=[a-f0-9]+)?'",f"'interview-usage.json?v={usage_hash}'",app.read_text()))
bible=root/'study-bible.js'
bible_hash=hashlib.sha256((root/'bible-text.json').read_bytes()).hexdigest()[:16]
bible.write_text(re.sub(r"'bible-text\.json(?:\?v=[a-f0-9]+)?'",f"'bible-text.json?v={bible_hash}'",bible.read_text()))
greek_hash=hashlib.sha256((root/'bible-greek.json').read_bytes()).hexdigest()[:16]
bible.write_text(re.sub(r"'bible-greek\.json(?:\?v=[a-f0-9]+)?'",f"'bible-greek.json?v={greek_hash}'",bible.read_text()))
hebrew_hash=hashlib.sha256((root/'bible-hebrew.json').read_bytes()).hexdigest()[:16]
bible.write_text(re.sub(r"'bible-hebrew\.json(?:\?v=[a-f0-9]+)?'",f"'bible-hebrew.json?v={hebrew_hash}'",bible.read_text()))
links_hash=hashlib.sha256((root/'bible-links.json').read_bytes()).hexdigest()[:16]
bible.write_text(re.sub(r"'bible-links\.json(?:\?v=[a-f0-9]+)?'",f"'bible-links.json?v={links_hash}'",bible.read_text()))

icons=r'icons/[a-zA-Z0-9_-]+\.png'
manifest=root/'manifest.webmanifest'
manifest.write_text(re.sub(rf'("src"\s*:\s*)"({icons})(?:\?[^"]*)?"',version,manifest.read_text()))
assets=rf'[a-zA-Z0-9_-]+\.(?:js|css|svg|webmanifest)|{icons}'
for page in (root/'index.html',root/'reading-link.html',root/'verification-report.html'):
 text=re.sub(rf'((?:src|href)=)"({assets})(?:\?[^"]*)?"',version,page.read_text())
 # The precomputed model is fetched as JSON; its preload link carries the cache key.
 text=re.sub(r'(href=)"(soz-core\.json)(?:\?[^"]*)?"',version,text)
 page.write_text(text)
