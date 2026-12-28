# Écrit sites/hooked-academy/assets/js/i18n/funnel.js à partir de textes.py et formulaire.json.
#   python3 tools/hooked-academy/pages-simples/textes-js.py sites/hooked-academy/assets/js/i18n/funnel.js
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from textes import T
form = json.load(open(os.path.join(HERE, 'formulaire.json'), encoding='utf-8'))
def js(s): return json.dumps(s, ensure_ascii=False)
langs = ['fr', 'en', 'ar']
plural = {
 'fr': "pl('fr', { one: '{n} leçon', other: '{n} leçons' })",
 'en': "pl('en', { one: '{n} lesson', other: '{n} lessons' })",
 'ar': "pl('ar', { zero: 'لا دروس', one: 'درس واحد', two: 'درسان', few: '{n} دروس', many: '{n} درسًا', other: '{n} درس' })",
}
out = ["// Textes des pages simplifiées (version Créative : landing / ; version IA : /ia/), assets/js/funnel.js.",
       "// Le français est aussi écrit dans le HTML (repli sans JavaScript) ; fn.f.* : mêmes textes que le formulaire de",
       "// l'ancienne page /ia/ (ia/ia-i18n.js, clés ia.f.*), pour un formulaire identique.",
       "import { add, pl } from '../i18n.js';", "", "add({"]
for i, l in enumerate(langs):
    out.append(f"  {l}: {{")
    for k, v in T.items():
        out.append(f"    {js(k)}: {js(v[i])},")
    out.append(f"    'fn.fact.lessons': {plural[l]},")
    for k, v in form[l].items():
        out.append(f"    {js(k)}: {js(v)},")
    out.append("  },")
out.append("});")
open(sys.argv[1], 'w', encoding='utf-8').write("\n".join(out) + "\n")
print(len(T), 'clés +', len(form['fr']), 'clés de formulaire')
