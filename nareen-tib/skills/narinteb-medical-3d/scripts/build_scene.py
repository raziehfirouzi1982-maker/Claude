#!/usr/bin/env python3
"""
narinteb-medical-3d — build a self-contained (offline) Three.js medical animation.

    python3 scripts/build_scene.py --organ "کف پا" --problem "زخم دیابتی" --product patch --out foot.html

What it does
  1. resolves the organ name (Persian / English / aliases) through assets/catalog.json
  2. embeds the matching optimised .glb as Base64 directly inside the HTML (no network, no drag & drop)
     — if the organ is not in the archive, a procedural organic model is generated at runtime instead
  3. embeds Three.js (bundled), the Vazirmatn font and the Narin Teb logo
  4. writes ONE .html file that plays: intro → problem → STEP 1-4 (product application) → healing timeline → end card

Only the standard library is needed.
"""
import argparse, base64, difflib, json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
TPL = os.path.join(ROOT, 'templates')

# ----------------------------------------------------------------------------- normalisation
_FA_FIX = str.maketrans({'ي': 'ی', 'ك': 'ک', 'ۀ': 'ه', 'ة': 'ه', 'أ': 'ا', 'إ': 'ا', 'ؤ': 'و', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9'})
def norm(s: str) -> str:
    s = unicodedata.normalize('NFKC', str(s)).translate(_FA_FIX).lower()
    s = re.sub(r'[ً-ٰٟ‌‍‎‏_\-–—/\\()\[\]،,.:;!?"\'«»]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()
def squash(s: str) -> str:
    return norm(s).replace(' ', '')

# ----------------------------------------------------------------------------- vocab
PROBLEMS = {
    'diabetic_ulcer': ['زخم دیابتی', 'پای دیابتی', 'زخم پای دیابتی', 'دیابت', 'زخم', 'زخم بستر', 'ulcer', 'diabetic', 'diabetic ulcer', 'diabetic foot', 'wound', 'pressure ulcer', 'bedsore', 'chronic wound', 'زخم مزمن', 'ضایعه'],
    'cut': ['بریدگی', 'برش', 'جراحت', 'پارگی', 'زخم باز', 'خراش', 'خراشیدگی', 'زخم سطحی', 'cut', 'laceration', 'incision', 'open wound', 'gash'],
    'burn': ['سوختگی', 'سوخته', 'آبله سوختگی', 'burn', 'scald', 'burns'],
    'inflammation': ['التهاب', 'ورم', 'عفونت', 'تورم', 'چرک', 'inflammation', 'swelling', 'infection', 'infected', 'inflamed'],
    'redness': ['قرمزی', 'سرخی', 'اریتم', 'تحریک پوست', 'redness', 'erythema', 'irritation', 'rash', 'راش'],
    'dry_skin': ['خشکی پوست', 'خشکی', 'ترک', 'ترک پاشنه', 'پوست خشک', 'پوسته پوسته', 'dry skin', 'dryness', 'xerosis', 'cracked', 'cracked heel', 'flaky'],
}
PRODUCTS = {
    'patch': (['پچ', 'پچ نیمه شفاف', 'پانسمان', 'نوار زخم', 'چسب زخم', 'patch', 'dressing', 'bandage', 'plaster'], 'پچ نیمه‌شفاف', 'Transparent patch', '#9fe3ff'),
    'gel': (['ژل', 'gel', 'hydrogel'], 'ژل', 'Gel', '#9ff0e0'),
    'spray': (['اسپری', 'اسپری آنتی سپتیک', 'محلول', 'spray', 'solution', 'antiseptic', 'mist', 'exidal', 'اگزیدال'], 'اسپری', 'Spray', '#ffffff'),
    'ointment': (['پماد', 'کرم', 'ointment', 'cream', 'salve', 'balm'], 'پماد', 'Ointment', '#fff0d2'),
    'applicator': (['اپلیکاتور', 'گوش پاک کن', 'گوش‌پاک‌کن', 'گوشپاککن', 'سواب', 'applicator', 'swab', 'cotton swab', 'q-tip', 'cotton bud'], 'اپلیکاتور / گوش‌پاک‌کن', 'Applicator swab', '#ffffff'),
    'gloves': (['دستکش', 'دستکش پزشکی', 'دستکش لاتکس', 'gloves', 'glove', 'nitrile', 'medical gloves'], 'دستکش پزشکی', 'Medical gloves', '#4aa8ff'),
}
# regions on the procedural sole (canvas coords u,v ; v=1 is the heel)
REGIONS = {'heel': [0.5, 0.84], 'ball': [0.46, 0.31], 'arch': [0.42, 0.58], 'center': [0.5, 0.5], 'upper': [0.5, 0.32], 'lower': [0.5, 0.68]}


def load_catalog():
    with open(os.path.join(ASSETS, 'catalog.json'), encoding='utf-8') as f:
        return json.load(f)


def match_alias(query, items, key_aliases):
    """Return (item, score). Exact > contained > fuzzy. Works on whole query and on each token."""
    q = squash(query)
    toks = [squash(t) for t in norm(query).split() if len(t) > 1]
    best, bscore = None, 0.0
    for it in items:
        for a in key_aliases(it):
            na = squash(a)
            if not na:
                continue
            sc = 0.0
            if q == na: sc = 10 + len(na) * 0.01
            elif len(na) >= 2 and na in q: sc = 5 + len(na) * 0.05
            elif len(q) >= 3 and q in na: sc = 3 + len(q) * 0.02
            elif na in toks: sc = 4
            if sc > bscore: best, bscore = it, sc
    if best is not None:
        return best, bscore
    # fuzzy
    pool = {}
    for it in items:
        for a in key_aliases(it):
            pool[squash(a)] = it
    if len(q) >= 5:                                         # typo tolerance only for longer words (short ones must match exactly)
        cand = difflib.get_close_matches(q, list(pool.keys()), n=1, cutoff=0.84)
        if cand:
            return pool[cand[0]], 1.0
    return None, 0.0


def resolve_organ(cat, name):
    allm = [dict(e, _proc=False) for e in cat['entries']] + [dict(e, _proc=True) for e in cat['procedural']]
    it, sc = match_alias(name, allm, lambda e: [e['key'], e['fa'], e['en']] + e.get('aliases', []))
    return it


def resolve_simple(table, text, default=None):
    if not text:
        return default
    items = [{'k': k, 'a': v if isinstance(v, list) else v[0]} for k, v in table.items()]
    it, _ = match_alias(text, items, lambda e: e['a'] + [e['k']])
    return it['k'] if it else default


def b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode('ascii')


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def main():
    ap = argparse.ArgumentParser(description='Build a self-contained Narin Teb 3D medical animation (HTML).')
    ap.add_argument('--organ', help='organ / body part, Persian or English (e.g. "کف پا", heart, "لایه های پوست")')
    ap.add_argument('--problem', default='زخم دیابتی', help='wound / pathology (e.g. "زخم دیابتی", burn, "خشکی پوست")')
    ap.add_argument('--product', default='patch', help='patch | gel | spray | ointment | applicator | gloves (Persian ok)')
    ap.add_argument('--product-name', help='brand/product name shown on the end card (e.g. Exidal)')
    ap.add_argument('--tagline-fa'); ap.add_argument('--tagline-en')
    ap.add_argument('--title-fa'); ap.add_argument('--title-en')
    ap.add_argument('--view', choices=['auto', 'skin', 'anatomy'], default='auto', help='skin = procedural skin close-up, anatomy = decal on the GLB organ')
    ap.add_argument('--region', help='heel | ball | arch (sole) or u,v canvas coordinates "0.5,0.5"')
    ap.add_argument('--severity', type=float, default=0.7); ap.add_argument('--size', type=float, default=1.0)
    ap.add_argument('--skin-tone', default='medium', choices=['light', 'medium', 'olive', 'brown', 'dark'])
    ap.add_argument('--days', default='0,3,7,14,21', help='healing timeline labels')
    ap.add_argument('--lang', default='both', choices=['both', 'fa', 'en'])
    ap.add_argument('--format', default='landscape', choices=['landscape', 'vertical'], help='vertical = 9:16 with Instagram safe-zones')
    ap.add_argument('--theme', default='dark', choices=['dark', 'light'])
    ap.add_argument('--quality', default='high', choices=['high', 'low'], help='low = smaller textures for weak GPUs')
    ap.add_argument('--no-intro-model', action='store_true', help='skip the anatomy intro shot (smaller HTML)')
    ap.add_argument('--model', help='optional: path to YOUR OWN .glb to embed instead of the catalog model (decal pathology is projected on it)')
    ap.add_argument('--steps-json', help='JSON file: list of 4 {fa,en,subFa,subEn} to override STEP texts')
    ap.add_argument('--config', help='JSON file merged over the generated config')
    ap.add_argument('--out', default='narinteb-animation.html')
    ap.add_argument('--list', action='store_true', help='list the organs available in the package and exit')
    a = ap.parse_args()

    cat = load_catalog()
    if a.list:
        print('READY MODELS (embedded as .glb):')
        for e in cat['entries']:
            print(f"  {e['key']:11} {e['fa']:24} {e['en']:28} {e['size_kb']:>5} KB  {e['triangles']:>7} tris")
        print('PROCEDURAL (generated at runtime):')
        for e in cat['procedural']:
            print(f"  {e['key']:11} {e['fa']:24} {e['en']}")
        return 0
    if not a.organ:
        ap.error('--organ is required (use --list to see what is available)')
    if a.model and not os.path.isfile(a.model):
        ap.error(f'--model file not found: {a.model}')

    ent = resolve_organ(cat, a.organ)
    path = resolve_simple(PROBLEMS, a.problem, 'diabetic_ulcer')
    prod = resolve_simple(PRODUCTS, a.product, 'patch')
    pinfo = PRODUCTS[prod]

    # ---------------------------------------------------------------- scene decision
    scene = {'mode': 'skin', 'builder': 'limb_skin', 'skinKind': 'plain', 'style': 'smooth', 'model': None, 'introModel': None,
             'skinTone': a.skin_tone, 'layers': [], 'matched': None, 'fallback': False}
    models = {}
    organ = {'key': 'custom', 'fa': a.organ, 'en': a.organ}
    skin_types = {'diabetic_ulcer', 'cut', 'burn', 'inflammation', 'redness', 'dry_skin'}
    if ent is None:                                        # not in archive → procedural organic organ
        scene.update(mode='procedural_organ', builder='blob', style='smooth', fallback=True)
        organ = {'key': 'custom', 'fa': a.organ, 'en': a.organ}
    else:
        organ = {'key': ent['key'], 'fa': re.sub(r'\s*[\(（].*?[\)）]', '', ent['fa']).strip(), 'en': re.sub(r'\s*\(.*?\)', '', ent['en']).strip()}
        scene['matched'] = ent['key']
        if ent['_proc']:
            b = ent['builder']
            if b == 'blob':
                scene.update(mode='procedural_organ', builder='blob', style=ent.get('style', 'smooth'), fallback=True)
            else:
                scene.update(mode='skin', builder=b)
                if ent.get('intro_model') and not a.no_intro_model:
                    scene['introModel'] = ent['intro_model']
        else:
            route = ent.get('skin_route') or {}
            wants_skin = a.view == 'skin' or (a.view == 'auto' and ent['kind'] in ('limb', 'body', 'part') and path in skin_types)
            if ent['kind'] == 'organ' or a.view == 'anatomy':
                scene.update(mode='anatomy', model=ent['key'], layers=ent.get('layers', []))
            elif wants_skin:
                builder = route.get('builder', 'limb_skin')
                if path == 'diabetic_ulcer' and ent['key'] in ('leg', 'foot'):
                    builder = 'sole'                           # diabetic foot = sole of the foot
                scene.update(mode='skin', builder=builder, skinKind=route.get('kind', 'plain'))
                if not a.no_intro_model:
                    scene['introModel'] = ent['key']
            else:
                scene.update(mode='anatomy', model=ent['key'], layers=ent.get('layers', []))
    if a.model:                                            # user-supplied model overrides the catalog
        scene.update(mode='anatomy', model='custom', introModel=None, layers=[], fallback=False)
        organ = {'key': 'custom', 'fa': organ['fa'] if ent is None else organ['fa'], 'en': organ['en']}
        models['main'] = b64(a.model)
    # embed models
    def embed(slot, key):
        e = next((x for x in cat['entries'] if x['key'] == key), None)
        if e:
            models[slot] = b64(os.path.join(ASSETS, e['file']))
            return e
    if scene['model'] and scene['model'] != 'custom':
        e = embed('main', scene['model']); scene['layers'] = e.get('layers', [])
    if scene['introModel']:
        e = embed('intro', scene['introModel'])
        if e is None: scene['introModel'] = None
        else: scene['introLayers'] = e.get('layers', [])

    # ---------------------------------------------------------------- location
    center = None
    if a.region:
        if a.region in REGIONS: center = REGIONS[a.region]
        else:
            m = re.match(r'^\s*([0-9.]+)\s*,\s*([0-9.]+)\s*$', a.region)
            if m: center = [float(m.group(1)), float(m.group(2))]
    if center is None and scene['mode'] == 'skin' and scene['builder'] == 'sole':
        center = REGIONS['ball'] if path in ('diabetic_ulcer', 'burn', 'cut') else REGIONS['heel']

    # ---------------------------------------------------------------- config
    from_catalog = {'diabetic_ulcer': ('زخم دیابتی', 'Diabetic ulcer'), 'cut': ('بریدگی', 'Open cut'), 'burn': ('سوختگی', 'Burn'),
                    'inflammation': ('التهاب', 'Inflammation'), 'redness': ('قرمزی پوست', 'Skin redness'), 'dry_skin': ('خشکی پوست', 'Dry skin')}
    pfa, pen = from_catalog[path]
    pname = a.product_name or 'نارین طب'
    cfg = {
        'version': '1.0', 'lang': a.lang, 'format': a.format, 'theme': a.theme, 'lowRes': a.quality == 'low',
        'maxPixelRatio': 1.5 if a.quality == 'low' else 2,
        'organ': organ,
        'pathology': {'type': path, 'fa': pfa, 'en': pen, 'severity': a.severity, 'size': a.size, 'center': center},
        'product': {'type': prod, 'fa': pinfo[1], 'en': pinfo[2], 'name': pname, 'color': pinfo[3],
                    'taglineFa': a.tagline_fa or f'{pinfo[1]} {pname}', 'taglineEn': a.tagline_en or f'{pinfo[2]} · {pname if re.search("[A-Za-z]", pname) else "Narin Teb"}'},
        'scene': scene,
        'days': [int(x) for x in re.findall(r'\d+', a.days)] or [0, 3, 7, 14, 21],
        'title': {'fa': a.title_fa or f"{pfa} — {organ['fa']}", 'en': a.title_en or f"{pen} · {organ['en']}"},
        'disclaimerFa': 'تصویرسازی آموزشی؛ جایگزین نظر پزشک نیست.', 'disclaimerEn': 'Educational illustration — not a substitute for medical advice.',
    }
    if a.steps_json:
        cfg['stepsOverride'] = json.load(open(a.steps_json, encoding='utf-8'))
    logo = os.path.join(ASSETS, 'brand', 'narinteb-logo.png')
    cfg['logo'] = 'data:image/png;base64,' + b64(logo) if os.path.exists(logo) else ''
    if a.config:
        user = json.load(open(a.config, encoding='utf-8'))
        def merge(d, u):
            for k, v in u.items():
                if isinstance(v, dict) and isinstance(d.get(k), dict): merge(d[k], v)
                else: d[k] = v
        merge(cfg, user)

    # ---------------------------------------------------------------- assemble HTML
    css = read(os.path.join(TPL, 'style.css')).replace('__FONT__', b64(os.path.join(ASSETS, 'fonts', 'Vazirmatn-subset.woff2')))
    js_dir = os.path.join(TPL, 'js')
    js = '\n'.join(f'/* ===== {fn} ===== */\n' + read(os.path.join(js_dir, fn)) for fn in sorted(os.listdir(js_dir)) if fn.endswith('.js'))
    vendor = read(os.path.join(ASSETS, 'vendor', 'three-bundle.min.js'))
    html = read(os.path.join(TPL, 'scene.html'))
    title = f"{cfg['title']['fa']} | Narin Teb"
    # replace JS/vendor last (they may contain placeholder-like strings)
    html = (html.replace('__TITLE__', title).replace('__THEME__', a.theme).replace('__FORMAT__', a.format).replace('__CSS__', css)
            .replace('__CONFIG__', json.dumps(cfg, ensure_ascii=False).replace('</', '<\\/'))
            .replace('__MODELS__', json.dumps(models))
            .replace('__VENDOR__', vendor.replace('</script', '<\\/script')).replace('__JS__', js.replace('</script', '<\\/script')))
    out = os.path.abspath(a.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    mb = os.path.getsize(out) / 1048576
    print(f"✔ {out}  ({mb:.1f} MB)")
    print(f"  organ   : {organ['fa']} / {organ['en']}  [{'matched ' + scene['matched'] if scene['matched'] else 'NOT in archive → procedural organic model'}]")
    print(f"  scene   : mode={scene['mode']} builder={scene['builder']} model={scene['model']} intro={scene['introModel']}")
    print(f"  problem : {pfa} ({path})   product: {pinfo[1]} ({prod})")
    return 0


if __name__ == '__main__':
    sys.exit(main())
