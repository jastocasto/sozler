#!/usr/bin/env python3
"""Give every browser asset a content-specific cache key at publication."""
from pathlib import Path
import hashlib,re
root=Path(__file__).resolve().parent.parent/'dist'
def version(match):
 prefix,name=match.groups()
 digest=hashlib.sha256((root/name).read_bytes()).hexdigest()[:16]
 return f'{prefix}"{name}?v={digest}"'

# Version lazy ES modules before hashing the sentence UI that requests them.
context=root/'translator/context.js'
for dependency in ('spoken-forms','question-cues'):
 digest=hashlib.sha256((root/f'translator/{dependency}.js').read_bytes()).hexdigest()[:16]
 context.write_text(re.sub(rf"'\./{dependency}\.js(?:\?v=[a-f0-9]+)?'",f"'./{dependency}.js?v={digest}'",context.read_text()))
engine=root/'translator/engine.js'
coverage_hash=hashlib.sha256((root/'translator/coverage.js').read_bytes()).hexdigest()[:16]
engine.write_text(re.sub(r"'\./coverage\.js(?:\?v=[a-f0-9]+)?'",f"'./coverage.js?v={coverage_hash}'",engine.read_text()))
ui=root/'sentence-ui.js'
def module_url(match):
 name=match[1]
 digest=hashlib.sha256((root/name).read_bytes()).hexdigest()[:16]
 return f"'./{name}?v={digest}'"
ui.write_text(re.sub(r"'\./(translator/(?:context|engine|register)\.js)(?:\?v=[a-f0-9]+)?'",module_url,ui.read_text()))

app=root/'app.js'
usage_hash=hashlib.sha256((root/'interview-usage.json').read_bytes()).hexdigest()[:16]
app.write_text(re.sub(r"'interview-usage\.json(?:\?v=[a-f0-9]+)?'",f"'interview-usage.json?v={usage_hash}'",app.read_text()))

icons=r'icons/[a-zA-Z0-9_-]+\.png'
manifest=root/'manifest.webmanifest'
manifest.write_text(re.sub(rf'("src"\s*:\s*)"({icons})(?:\?[^"]*)?"',version,manifest.read_text()))
assets=rf'[a-zA-Z0-9_-]+\.(?:js|css|svg|webmanifest)|{icons}'
for page in (root/'index.html',root/'reading-link.html'):
 text=re.sub(rf'((?:src|href)=)"({assets})(?:\?[^"]*)?"',version,page.read_text())
 # The precomputed model is fetched as JSON; its preload link carries the cache key.
 text=re.sub(r'(href=)"(soz-core\.json)(?:\?[^"]*)?"',version,text)
 page.write_text(text)
