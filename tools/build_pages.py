import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)   # the repository root: the published site lives here
OUT = ROOT
NAME = 'Anandu P.'
FAVICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='o' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ff9a1f'/%3E%3Cstop offset='1' stop-color='%23e8310f'/%3E%3C/linearGradient%3E%3ClinearGradient id='i' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ffe76a'/%3E%3Cstop offset='1' stop-color='%23ffa400'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill='url(%23o)' d='M16 1.5C17 7 22.5 9.5 24 15.5C25.5 21.5 21.8 29.5 16 30C10 30 6.3 24.6 7.8 18.6C8.4 16.2 9.8 14.6 11 12.4C12 15 13.2 15.9 14.3 15.6C15.5 12.4 14 6 16 1.5Z'/%3E%3Cpath fill='url(%23i)' d='M16.6 16.2C17.6 19.2 20.2 20.8 20 24.2C19.8 26.8 18.2 28.4 16 28.4C13.5 28.4 12 26.3 12.5 23.8C12.9 22 14.4 21.2 15.1 19.4C15.5 18.4 16.2 17.6 16.6 16.2Z'/%3E%3C/svg%3E"
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=Noto+Sans+Arabic:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Malayalam:wght@400;600;700&display=swap">')

import hashlib, json, re, datetime
STAMPS = os.path.join(HERE, 'page_stamps.json')
IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
def _css_rules(css):
    """Flatten style.css into (selector_prelude, rule_text) pairs. Rules inside @media/@supports keep their wrapper text, so any edit counts."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = []
    def walk(text, wrap):
        k = 0; n = len(text)
        while k < n:
            b = text.find('{', k)
            if b < 0: break
            pre = text[k:b].strip(); depth = 1; e = b + 1
            while e < n and depth:
                c = text[e]; depth += (c == '{') - (c == '}'); e += 1
            body = text[b + 1:e - 1]
            if pre.startswith('@media') or pre.startswith('@supports'): walk(body, wrap + pre + '{')
            else: out.append((pre, wrap + pre + '{' + body + '}' + ('}' if wrap else '')))
            k = e
    walk(css, '')
    return out
def _toks(text): return set(re.findall(r'[A-Za-z0-9_-]+', text))
def _i18n_for(i18n, html, code=''):
    """Only the translations whose English key is used by the page: in its HTML text, or as a quoted string in its script code (words in code comments do not count), so a new translation for one page does not touch the others."""
    import json as _j, html as _h
    out = []
    for m in re.finditer(r'^("(?:[^"\\]|\\.)*"):\s*(.*?),?$', i18n, flags=re.M):
        try: k = _j.loads(m.group(1))
        except ValueError: continue
        if k and (k in html or _h.escape(k, quote=False) in html or any(q + k + q in code for q in ("'", '"', '`'))): out.append(m.group(0))
    return '\n'.join(out)
def stamp_hash(file, html, script, css, i18n, extras=''):
    """Digest of everything that can change what ONE page shows (any change, even a single space): the page HTML, the script blocks marked for that page (@pagestamp), the shared script code, the
    CSS rules that apply to that page (rules whose class or id appears in the page, its script blocks or the shared script; tag-only rules apply to every page), the i18n.js entries the page uses and, for the gallery, its captions."""
    h = re.sub(r'\?v=[0-9a-z]+', '', html)
    blocks = re.findall(r'/\* @pagestamp (\S+) \*/(.*?)/\* @endpagestamp \*/', script, flags=re.S)
    mine = ''.join(b for f, b in blocks if f == file)
    shared = re.sub(r'/\* @pagestamp (\S+) \*/(.*?)/\* @endpagestamp \*/', '', script, flags=re.S)
    toks = _toks(h) | _toks(mine) | _toks(shared)
    rules, varonly, frames = [], [], []
    for pre, text in _css_rules(css):
        if pre.startswith('@keyframes'): frames.append((pre.split()[1] if len(pre.split()) > 1 else '', text)); continue   # an animation counts only for pages whose rules use it
        sels = [x for x in pre.split(',')]
        specific = all(re.search(r'[.#][A-Za-z_][\w-]*', x) for x in sels) and not pre.startswith('@')
        body = text[text.find('{') + 1:text.rfind('}')] if '@media' not in text and '@supports' not in text else ''
        if not specific and body and all(d.strip().startswith('--') for d in body.split(';') if d.strip()): varonly.append((re.findall(r'(--[\w-]+)\s*:', body), text)); continue
        if not specific or any(all(t.lstrip('.#') in toks for t in re.findall(r'[.#][A-Za-z_][\w-]*', x)) for x in sels): rules.append(text)
    used = h + mine + shared + ''.join(rules)   # a rule that only defines custom properties counts for a page only if one of them is used there
    rules += [t for names, t in varonly if any(n in used for n in names)]
    used += ''.join(rules)
    rules += [t for name, t in frames if re.search(r'(?<![\w-])' + re.escape(name) + r'(?![\w-])', used)]
    return hashlib.sha256((h + '\x00' + mine + '\x00' + shared + '\x00' + ''.join(rules) + '\x00' + _i18n_for(i18n, h, mine + shared) + '\x00' + extras).encode('utf-8')).hexdigest()
def stamp(file, html):
    """Last-updated time of one page (IST). It changes only when something that reaches THAT page changes (see stamp_hash); a change that belongs to another page leaves it alone."""
    extras = ''
    if file == 'gallery.html':
        for extra in ('captions.txt', 'manifest.json'):
            try: extras += open(os.path.join(ROOT, 'gallery', extra), encoding='utf-8').read()
            except OSError: pass
    rd = lambda n: open(os.path.join(ROOT, n), encoding='utf-8').read() if os.path.exists(os.path.join(ROOT, n)) else ''
    if re.search(r'data-fs\b', html): extras += rd('fire-story.js')   # the home animation is its own file
    for ref in sorted(set(re.findall(r'(?:src|href|srcset)="((?:img|gallery)/[^"?#\s]+)', html))):   # images the page shows: a replaced picture also counts as a change
        fp = os.path.join(ROOT, ref)
        if os.path.isfile(fp): extras += ref + hashlib.sha256(open(fp, 'rb').read()).hexdigest()
    digest = stamp_hash(file, html, rd('script.js'), rd('style.css'), rd('i18n.js'), extras)
    try: db = json.load(open(STAMPS))
    except (OSError, ValueError): db = {}
    cur = db.get(file)
    if not cur or cur.get('h') != digest:
        now = datetime.datetime.now(IST)
        cur = {'h': digest, 't': now.strftime('%d-%B-%Y|%H:%M:%S')}
        db[file] = cur; json.dump(db, open(STAMPS, 'w'), indent=1)
    return cur['t']

LITE = True   # True = only the pages in LIVE_PAGES are built as real pages; every other page becomes a tiny static notice. Set False and run build to restore.
LIVE_PAGES = ('home.html', 'index.html', 'about.html', 'research.html', 'publications.html', 'workshops.html', 'contact.html', 'gallery.html')


INST_LINKS = {'IISER Kolkata': 'https://www.iiserkol.ac.in/web/', 'Indian Institute of Science Education and Research Kolkata': 'https://www.iiserkol.ac.in/web/',
              'IIT Roorkee': 'https://www.iitr.ac.in/', 'Saint Jude Central School': 'https://stjude.edu.in/'}
_INST_RE = re.compile('|'.join(re.escape(k) for k in sorted(INST_LINKS, key=len, reverse=True)))
_INST_SKIP = ('a', 'script', 'style', 'title', 'button', 'option', 'textarea', 'select')


def inst_links(html):
    """Link every visible mention of the institutes in INST_LINKS to their home pages (skips text already inside a link, button, script etc.)."""
    out, depth = [], 0
    for tok in re.split(r'(<[^>]+>)', html):
        if tok.startswith('<'):
            m = re.match(r'<(/?)([a-zA-Z0-9]+)', tok)
            if m and m.group(2).lower() in _INST_SKIP and not tok.endswith('/>'):
                depth += -1 if m.group(1) else 1
                depth = max(depth, 0)
            out.append(tok)
        elif depth == 0 and tok.strip():
            out.append(_INST_RE.sub(lambda m: f'<a class="inst" href="{INST_LINKS[m.group(0)]}" target="_blank" rel="noopener">{m.group(0)}</a>', tok))
        else:
            out.append(tok)
    return ''.join(out)


SEO = ('<meta name="keywords" content="Anandu P, Anandu Prabhakaran, Anandu Prabhakaran IIT Roorkee, PMRF, PMRF fellow, forest fire, wildfire, forest fire early warning system, Indian Himalayan Region, WRF-SFIRE, fire weather index, CMIP6, CoEDMM, IIT Roorkee">\n'
       '<meta name="author" content="Anandu Prabhakaran">\n'
       '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "Person", "name": "Anandu Prabhakaran", "alternateName": ["Anandu P", "Anandu P."],
        "url": "https://anandupiiserk.github.io/", "jobTitle": "PhD scholar",
        "affiliation": {"@type": "CollegeOrUniversity", "name": "Indian Institute of Technology Roorkee", "alternateName": "IIT Roorkee"},
        "knowsAbout": ["Forest fire early warning", "Wildfire", "Fire weather index", "WRF-SFIRE", "CMIP6 climate projections", "Indian Himalayan Region"],
        "award": "Prime Minister's Research Fellowship (PMRF)"}, ensure_ascii=False) + '</script>')

def page(file, pid, title, desc, body, html_class=''):
    if LITE and file not in LIVE_PAGES:
        stub = ('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
                '<meta name="robots" content="noindex"><title>Anandu Prabhakaran</title></head>'
                '<body style="margin:0;background:#0c0a09;color:#f4efe9;font-family:Arial,Helvetica,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px">'
                '<div><h1 style="font-weight:600;font-size:1.6rem;margin:0 0 10px">This page is temporarily unavailable</h1>'
                '<p style="color:#b9b0a6;margin:0 0 22px">Please visit the home page.</p>'
                '<a href="home.html" style="color:#e8a33d">Go to home</a></div></body></html>')
        with open(os.path.join(OUT, file), 'w', encoding='utf-8') as f:
            f.write(stub)
        return
    body = inst_links(body)
    cls = f' class="{html_class}"' if html_class else ''
    html = f'''<!DOCTYPE html>
<html lang="en" data-theme="dark"{cls}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0c0a09">
<title>{title}</title>
<meta name="description" content="{desc}">
{SEO if pid == 'home' else ''}
<meta name="last-updated" content="@@UPD@@">
<script>try{{var q=(location.search.match(/[?&]theme=(dark|light)/)||[])[1];if(q){{try{{localStorage.setItem('theme',q)}}catch(e){{}}history.replaceState(null,'',location.pathname+location.search.replace(/([?&])theme=(dark|light)&?/,'$1').replace(/[?&]$/,'')+location.hash)}}var t=q||localStorage.getItem('theme')||'light';document.documentElement.dataset.theme=t;var z=localStorage.getItem('fs');if(z)document.documentElement.style.fontSize=z+'%';var l=localStorage.getItem('lang');if(l){{document.documentElement.lang=l;if(l==='ar')document.documentElement.dir='rtl'}}}}catch(e){{}}</script>
<link rel="icon" href="{FAVICON}">
{FONTS}
<link rel="stylesheet" href="style.css?v=20261231c">
</head>
<body data-page="{pid}">
<main>
{body}
</main>
<noscript><p style="padding:20px">This site uses JavaScript for navigation and animation. Pages: index.html, about.html, research.html, publications.html, workshops.html, gallery.html, contact.html.</p></noscript>
<script src="i18n.js?v=20261231c"></script>
<script src="script.js?v=20261231c"></script>
</body>
</html>
'''
    html = html.replace('@@UPD@@', stamp(file, html))
    with open(os.path.join(OUT, file), 'w', encoding='utf-8') as f:
        f.write(html)


def phero(num, h1, lead, tag):
    return f'''<header class="phero">
  <canvas class="contours" aria-hidden="true"></canvas>
  <div class="wrap">
    <div class="eyebrow fade"><span class="n">{num}</span></div>
    <h1 class="hero-split" data-split>{h1}</h1>
    <p class="lead fade" style="--d:350">{lead}</p>
  </div>
  <div class="tag" aria-hidden="true">{tag}</div>
</header>'''

PH = lambda n: f'https://picsum.photos/seed/{n}'
def sec(inner, cls='sec'):
    return f'<section class="{cls}"><div class="wrap">{inner}</div></section>'
def shead(n, label, h2, lead):
    return f'<div class="shead"><div><div class="eyebrow reveal{' nocaps' if 'PhD' in label else ''}"><span class="n">{n}</span> {label}</div><h2 data-split>{h2}</h2></div>{f'<p class="lead reveal">{lead}</p>' if lead else ''}</div>'
NO = ' translate="no"'


# ---------------------------------------------------------------- MEDIA (shown on Research, linked from Home)
MEDIA = [dict(outlet='Aaj Tak', kind='Online article', when='9 May 2024', url='https://www.aajtak.in/science/story/what-is-original-reason-of-uttarakhand-forest-fire-study-from-iit-roorkee-scientists-1940565-2024-05-09',
    title='Uttarakhand forest fires: the scientific reason the hills keep burning',
    hi='Uttarakhand Forest Fire: अंग्रेजों की एक गलती और आज तक धधक रहे हैं उत्तराखंड के पहाड़, जानिए इस आग की साइंटिफिक वजह',
    text="Explains why Uttarakhand's forests catch fire so often: chir pine forests planted in the British era, dry pine needles and resin, drier weather and human activity. Based on research by Prof. Piyush Srivastava and Anandu Prabhakaran at CoEDMM, IIT Roorkee.")]
def media_card(m):
    return (f'<article class="rcard mcard reveal"><div class="mmeta"><span class="badge"><i class="c"></i>{m["kind"]}</span><span translate="no">{m["outlet"]}</span><span>{m["when"]}</span></div>'
            f'<h3>{m["title"]}</h3><p class="mhi" lang="hi" translate="no">{m["hi"]}</p><p>{m["text"]}</p>'
            f'<p class="mact"><a class="btn ghost" href="{m["url"]}" target="_blank" rel="noopener noreferrer">Read the article (Hindi) <span data-icon="arrow"></span></a></p></article>')
# ---------------------------------------------------------------- HOME
ill_coupled = '''<svg class="ill sc" viewBox="0 0 320 200" aria-hidden="true">
  <path class="sc-r2" d="M0 122 L38 92 L66 106 L108 64 L146 98 L188 72 L226 100 L268 60 L320 94 V200 H0Z"/>
  <path class="sc-wd" style="--i:0" d="M14 34 q40 -10 80 0 t80 0"/><path class="sc-wd" style="--i:1" d="M24 50 q40 -10 80 0 t80 0"/><path class="sc-wd" style="--i:2" d="M34 66 q40 -10 80 0 t80 0"/><g class="sc-smk"><circle class="sc-sm" style="--i:0" cx="118" cy="103.42857142857143" r="7"/><circle class="sc-sm" style="--i:1" cx="124" cy="100.85714285714286" r="7"/><circle class="sc-sm" style="--i:2" cx="130" cy="98.28571428571428" r="7"/><circle class="sc-sm" style="--i:3" cx="136" cy="95.71428571428571" r="7"/><circle class="sc-sm" style="--i:4" cx="142" cy="93.14285714285714" r="7"/></g>
  <path class="sc-r1" d="M0 200 V170 L210 80 L320 124 V200Z"/>
  <path class="sc-burn" d="M0 200 V171 L104 128 L104 200Z"/>
  <path class="sc-bt" d="M20 163.42857142857142 l-2.6 0 l2.6 -8.0 l2.6 8.0z"/><path class="sc-bt" d="M34 157.42857142857142 l-2.6 0 l2.6 -8.0 l2.6 8.0z"/><path class="sc-bt" d="M48 151.42857142857144 l-2.6 0 l2.6 -8.0 l2.6 8.0z"/><path class="sc-bt" d="M62 145.42857142857142 l-2.6 0 l2.6 -8.0 l2.6 8.0z"/><path class="sc-bt" d="M76 139.42857142857144 l-2.6 0 l2.6 -8.0 l2.6 8.0z"/><path class="sc-bt" d="M90 133.42857142857144 l-2.6 0 l2.6 -8.0 l2.6 8.0z"/><path class="sc-tr" d="M150 107.71428571428571 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr" d="M163 102.14285714285714 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr" d="M176 96.57142857142857 l-5.8 0 l5.8 -18.0 l5.8 18.0z"/><path class="sc-tr" d="M189 91.0 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr" d="M202 85.42857142857143 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr" d="M215 84.0 l-5.8 0 l5.8 -18.0 l5.8 18.0z"/><path class="sc-tr" d="M228 89.2 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr" d="M241 94.4 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr" d="M254 99.6 l-5.8 0 l5.8 -18.0 l5.8 18.0z"/><path class="sc-tr" d="M267 104.8 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr" d="M280 110.0 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr" d="M293 115.2 l-5.8 0 l5.8 -18.0 l5.8 18.0z"/><g class="sc-front"><g transform="translate(104 128.42857142857144) scale(0.9)"><path class="sc-fl" style="--i:0" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(112 125.0) scale(1.15)"><path class="sc-fl" style="--i:1" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(120 121.57142857142858) scale(1.4)"><path class="sc-fl" style="--i:2" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(128 118.14285714285714) scale(0.9)"><path class="sc-fl" style="--i:3" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(136 114.71428571428571) scale(1.15)"><path class="sc-fl" style="--i:4" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(144 111.28571428571428) scale(1.4)"><path class="sc-fl" style="--i:5" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g></g>
  <text x="182" y="24">wind</text><path class="sc-ar" d="M206 21 h14 m-4 -4 l4 4 -4 4"/>
</svg>'''
ill_fwi = '''<svg class="ill sc" viewBox="0 0 320 200" aria-hidden="true">
  <g class="sc-gauge"><path d="M74.0 128.0 A86 86 0 0 1 89.7 78.4 L109.3 92.3 A62 62 0 0 0 98.0 128.0Z" fill="#56B4E9"/><path d="M91.1 76.5 A86 86 0 0 1 132.3 46.6 L140.0 69.3 A62 62 0 0 0 110.4 90.9Z" fill="#009E73"/><path d="M134.6 45.8 A86 86 0 0 1 185.4 45.8 L178.3 68.8 A62 62 0 0 0 141.7 68.8Z" fill="#F0E442"/><path d="M187.7 46.6 A86 86 0 0 1 228.9 76.5 L209.6 90.9 A62 62 0 0 0 180.0 69.3Z" fill="#E69F00"/><path d="M230.3 78.4 A86 86 0 0 1 246.0 128.0 L222.0 128.0 A62 62 0 0 0 210.7 92.3Z" fill="#D55E00"/></g>
  <text x="78" y="140">low</text><text x="242" y="140" text-anchor="end">extreme</text>
  <g class="sc-ndl"><path d="M160 124 L232 128 L160 132Z"/><circle cx="160" cy="128" r="7"/></g>
  <g transform="translate(58 172)"><g class="sc-sun"><circle cx="0" cy="0" r="5"/><path d="M7.0 0.0 L10.0 0.0"/><path d="M4.9 4.9 L7.1 7.1"/><path d="M0.0 7.0 L0.0 10.0"/><path d="M-4.9 4.9 L-7.1 7.1"/><path d="M-7.0 0.0 L-10.0 0.0"/><path d="M-4.9 -4.9 L-7.1 -7.1"/><path d="M-0.0 -7.0 L-0.0 -10.0"/><path d="M4.9 -4.9 L7.1 -7.1"/></g></g><g transform="translate(124 172)"><path class="sc-ic" d="M0 -10 C5 -3 7 1 7 4 A7 7 0 0 1 -7 4 C-7 1 -5 -3 0 -10Z"/></g><g transform="translate(192 172)"><path class="sc-ic sc-wdi" d="M-10 -5 h14 a3 3 0 1 0 -3 -3 M-10 0 h18 a3 3 0 1 1 -3 3 M-10 5 h10"/></g><g transform="translate(258 172)"><path class="sc-ic" d="M-9 1 a5 5 0 0 1 3 -9 a6 6 0 0 1 11 2 a4 4 0 0 1 0 7z"/><path class="sc-rn" d="M-5 5 l-2 5 M0 5 l-2 5 M5 5 l-2 5"/></g><text x="58" y="194" text-anchor="middle">heat</text><text x="124" y="194" text-anchor="middle">humidity</text><text x="192" y="194" text-anchor="middle">wind</text><text x="258" y="194" text-anchor="middle">rain</text>
</svg>'''
ill_cmip = '''<svg class="ill sc" viewBox="0 0 320 200" aria-hidden="true">
  <g class="sc-stripes"><rect x="20" y="24" width="10.4" height="122" fill="#0072b2"/><rect x="30" y="24" width="10.4" height="122" fill="#258fca"/><rect x="40" y="24" width="10.4" height="122" fill="#0f7dbb"/><rect x="50" y="24" width="10.4" height="122" fill="#3da1d9"/><rect x="60" y="24" width="10.4" height="122" fill="#268fca"/><rect x="70" y="24" width="10.4" height="122" fill="#5ab5e9"/><rect x="80" y="24" width="10.4" height="122" fill="#8ec9e9"/><rect x="90" y="24" width="10.4" height="122" fill="#6abbe9"/><rect x="100" y="24" width="10.4" height="122" fill="#b3d6ea"/><rect x="110" y="24" width="10.4" height="122" fill="#8fc9e9"/><rect x="120" y="24" width="10.4" height="122" fill="#d2e1ea"/><rect x="130" y="24" width="10.4" height="122" fill="#e1d2a7"/><rect x="140" y="24" width="10.4" height="122" fill="#e0ddcd"/><rect x="150" y="24" width="10.4" height="122" fill="#e3be68"/><rect x="160" y="24" width="10.4" height="122" fill="#e2ca8e"/><rect x="170" y="24" width="10.4" height="122" fill="#e59a00"/><rect x="180" y="24" width="10.4" height="122" fill="#e5a514"/><rect x="190" y="24" width="10.4" height="122" fill="#e28f00"/><rect x="200" y="24" width="10.4" height="122" fill="#dc7900"/><rect x="210" y="24" width="10.4" height="122" fill="#e08700"/><rect x="220" y="24" width="10.4" height="122" fill="#d76400"/><rect x="230" y="24" width="10.4" height="122" fill="#d76500"/><rect x="240" y="24" width="10.4" height="122" fill="#c55300"/><rect x="250" y="24" width="10.4" height="122" fill="#ca5700"/><rect x="260" y="24" width="10.4" height="122" fill="#af4400"/><rect x="270" y="24" width="10.4" height="122" fill="#9b3700"/><rect x="280" y="24" width="10.4" height="122" fill="#9c3800"/><rect x="290" y="24" width="10.4" height="122" fill="#8f2f00"/></g>
  <path class="sc-ridge" d="M10 200 V150 L40 136 L70 146 L100 128 L130 140 L160 122 L190 136 L220 118 L250 132 L280 116 L310 128 V200Z"/><path class="sc-tr2" d="M22 154 l-4.5 0 l4.5 -14.0 l4.5 14.0z"/><path class="sc-tr2" d="M33 154 l-4.2 0 l4.2 -13.0 l4.2 13.0z"/><path class="sc-tr2" d="M44 140 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr2" d="M55 140 l-3.5 0 l3.5 -11.0 l3.5 11.0z"/><path class="sc-tr2" d="M66 140 l-3.2 0 l3.2 -10.0 l3.2 10.0z"/><path class="sc-tr2" d="M77 150 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr2" d="M88 150 l-4.5 0 l4.5 -14.0 l4.5 14.0z"/><path class="sc-tr2" d="M99 150 l-4.2 0 l4.2 -13.0 l4.2 13.0z"/><path class="sc-tr2" d="M110 132 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr2" d="M121 132 l-3.5 0 l3.5 -11.0 l3.5 11.0z"/><path class="sc-tr2" d="M132 144 l-3.2 0 l3.2 -10.0 l3.2 10.0z"/><path class="sc-tr2" d="M143 144 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr2" d="M154 144 l-4.5 0 l4.5 -14.0 l4.5 14.0z"/><path class="sc-tr2" d="M165 126 l-4.2 0 l4.2 -13.0 l4.2 13.0z"/><path class="sc-tr2" d="M176 126 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr2" d="M187 126 l-3.5 0 l3.5 -11.0 l3.5 11.0z"/><path class="sc-tr2" d="M198 140 l-3.2 0 l3.2 -10.0 l3.2 10.0z"/><path class="sc-tr2" d="M209 140 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr2" d="M220 122 l-4.5 0 l4.5 -14.0 l4.5 14.0z"/><path class="sc-tr2" d="M231 122 l-4.2 0 l4.2 -13.0 l4.2 13.0z"/><path class="sc-tr2" d="M242 122 l-3.8 0 l3.8 -12.0 l3.8 12.0z"/><path class="sc-tr2" d="M253 136 l-3.5 0 l3.5 -11.0 l3.5 11.0z"/><path class="sc-tr2" d="M264 136 l-3.2 0 l3.2 -10.0 l3.2 10.0z"/><path class="sc-tr2" d="M275 136 l-4.8 0 l4.8 -15.0 l4.8 15.0z"/><path class="sc-tr2" d="M286 120 l-4.5 0 l4.5 -14.0 l4.5 14.0z"/><path class="sc-tr2" d="M297 120 l-4.2 0 l4.2 -13.0 l4.2 13.0z"/><g transform="translate(72 147) scale(0.55)"><path class="sc-fl2" style="--i:0" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g class="sc-fut"><g transform="translate(150 141) scale(0.5666666666666667)"><path class="sc-fl2" style="--i:0" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(196 137) scale(0.72)"><path class="sc-fl2" style="--i:1" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(214 137) scale(0.78)"><path class="sc-fl2" style="--i:2" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(236 119) scale(0.8533333333333333)"><path class="sc-fl2" style="--i:3" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(252 133) scale(0.9066666666666667)"><path class="sc-fl2" style="--i:4" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(268 133) scale(0.96)"><path class="sc-fl2" style="--i:5" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(280 117) scale(1.0)"><path class="sc-fl2" style="--i:6" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g><g transform="translate(292 117) scale(1.04)"><path class="sc-fl2" style="--i:7" d="M0 0 C-6 -5 -5 -13 0 -21 C1 -15 6 -12 5 -6 C5 -3 3 0 0 0Z"/></g></g>
  <g class="sc-mark"><path d="M130 18 V188"/><circle cx="130" cy="18" r="3.5"/></g>
  <text x="24" y="194">past</text><text x="130" y="194" text-anchor="middle">today</text><text x="296" y="194" text-anchor="end">2100</text>
</svg>'''
cards = [('01', 'Coupled fire-atmosphere modelling', 'WRF-SFIRE simulations of fire spread under Himalayan terrain and weather.', ill_coupled),
         ('02', 'Fire weather index over the Northwest Himalaya', 'Numerical weather prediction based assessment of fire weather conditions over the forests of the Indian Himalayan Region.', ill_fwi),
         ('03', 'Climate projections', 'CMIP6 scenarios used to estimate future fire-weather conditions.', ill_cmip)]
fc = ''.join(f'<article class="fcard reveal"><div class="art">{a}</div><div class="body"><span class="no">{n}</span><h3>{t}</h3><p>{d}</p></div></article>' for n, t, d, a in cards)
INTERESTS = ['Forest fire modelling', 'Numerical weather prediction model', 'Fire weather severity and indices', 'Weather and climate change induced disasters']
chips = '<ul class="chips reveal">' + ''.join(f'<li>{i}</li>' for i in INTERESTS) + '</ul>'

cartouche = '''<div class="cartouche" aria-hidden="true">
  <svg class="north" width="30" height="42" viewBox="0 0 30 42"><path d="M15 2 L24 34 L15 28 L6 34 Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M15 2 L15 28 L6 34 Z" fill="currentColor"/><text x="15" y="42" text-anchor="middle" font-size="9" fill="currentColor" font-family="monospace">N</text></svg>
  <svg width="130" height="32" viewBox="0 0 130 32"><rect x="1" y="12" width="32" height="6" fill="currentColor"/><rect x="33" y="12" width="32" height="6" fill="none" stroke="currentColor"/><rect x="65" y="12" width="32" height="6" fill="currentColor"/><rect x="97" y="12" width="32" height="6" fill="none" stroke="currentColor"/>
  <text x="1" y="28" font-size="9" fill="currentColor" font-family="monospace">0</text><text x="65" y="28" font-size="9" fill="currentColor" font-family="monospace" text-anchor="middle">50</text><text x="129" y="28" font-size="9" fill="currentColor" font-family="monospace" text-anchor="end">100 km</text></svg>
</div>'''

mets = ''.join(f'<div class="metric reveal"><b data-count="{v}">0</b><span>{l}</span></div>' for v, l in [(11, 'Workshops and lectures'), (10, 'Conference presentations'), (2, 'Journal articles published'), (2023, 'PMRF fellow since')])

LOADER = '''<div id="loader" aria-hidden="true">
  <div class="panel top"></div><div class="panel bottom"></div>
  <div class="l-content"><div class="term" aria-hidden="true"><div class="tbar"><i></i><i></i><i></i><span>anandu.forest.fire</span></div><div class="tbody"><div id="term-out"></div><div class="tprog"><span id="l-bar">[                    ]</span> <span id="l-pct">000%</span></div></div></div></div>
</div>'''
LOADER = '' if LITE else LOADER.replace('{{','{').replace('}}','}')
home = f'''{LOADER}

<section class="hero" data-fs>
  <canvas class="contours" data-contours="hero" aria-hidden="true"></canvas>
  <div class="grat" aria-hidden="true"></div><div class="scan" aria-hidden="true"></div><div class="vig" aria-hidden="true"></div>
  <div class="wrap hero-inner">
    <div class="eyebrow fade"><span class="n nocaps">PhD scholar</span> <span class="keep" translate="no"><a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">CoEDMM</a>, <a href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">IIT Roorkee</a></span></div>
    <h1 class="hero-split" data-split data-hl="4">Forest fire early warning for the Himalaya</h1>
    <p class="lead fade" style="--d:450">Coupled fire-atmosphere modelling, fire weather indices and climate projections for the Indian Himalayan Region.</p>
    <div class="cta-row fade" style="--d:650">
      <a class="btn" href="research.html" data-cursor="Open">See the research <span data-icon="arrow"></span></a>
      <a class="btn ghost" href="contact.html">Get in touch</a>
    </div>
    <dl class="focus-dl fade" style="--d:850">
      <div><dt>Model</dt><dd>WRF-SFIRE</dd></div>
      <div><dt>Index</dt><dd>Fire Weather Index</dd></div>
      <div><dt>Scenarios</dt><dd>CMIP6</dd></div>
    </dl>
  </div>
  {cartouche}
  <div class="readout" aria-hidden="true">LAT <b id="ro-lat">30.00&deg;N</b><br>LON <b id="ro-lon">79.00&deg;E</b></div>
</section>

<div class="ticker" aria-hidden="true"><div class="track" data-items="WRF-SFIRE|Fire Weather Index|CMIP6|Himalaya|Early warning|Fire-atmosphere coupling"></div></div>

{sec(shead('01', 'Research focus', 'Three lines of work', 'Current focus of the PhD work. The illustrations are schematic, not data.') + f'<div class="focus-grid">{fc}</div><h3 class="sub-h reveal">Research interests</h3>{chips}' + ''.join(f'<a class="mstrip reveal" href="research.html#media"><span class="badge"><i class="c"></i>In the media</span><span class="mt"><b translate="no">{m["outlet"]}</b><span class="md">{m["when"]}</span><span class="mh">{m["title"]}</span></span><span class="go" data-icon="arrow"></span></a>' for m in MEDIA))}

{sec(shead('02', 'At a glance', 'Work so far', '') + f'<div class="metrics">{mets}</div>', 'sec alt')}

{sec(shead('03', 'Pages', 'Explore the site', 'Each section is its own page, with a short transition between them.') + '<div data-rows></div>')}
'''
page('index.html', 'home', 'Anandu P | IIT Roorkee | PMRF | Forest fire', 'Portfolio of research on forest fire early warning in the Indian Himalayan Region.', home, '' if LITE else 'locked')

# ---------------------------------------------------------------- ABOUT
dl_about = f'''<dl class="dl">
  <div class="dl-row reveal"><dt>Position</dt><dd>PhD researcher, <span translate="no"><a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">CoEDMM</a>, <a href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">IIT Roorkee</a></span></dd></div>
  <div class="dl-row reveal"><dt>Fellowship</dt><dd><a class="inst" href="https://pmrf.in/" target="_blank" rel="noopener noreferrer">Prime Minister's Research Fellowship (PMRF)</a> since January 2023. MoE JRF fellow from July to December 2022. Raman-Charpak fellow from July to December 2025.</dd></div>
  <div class="dl-row reveal"><dt>Scholarship</dt><dd><a class="inst" href="https://online-inspire.gov.in/" target="_blank" rel="noopener noreferrer">INSPIRE-SHE Scholarship</a>, Department of Science and Technology, 2015 to 2020.</dd></div>
  <div class="dl-row reveal"><dt>Education</dt><dd><span translate="no">BS-MS in Geological Sciences, <a class="inst" href="https://earth.iiserkol.ac.in/" target="_blank" rel="noopener noreferrer">Department of Earth Sciences</a>, IISER Kolkata</span></dd></div>
  <div class="dl-row reveal"><dt>Supervisor</dt><dd><a href="https://www.weatherxplorers.com/piyush-srivastava" target="_blank" rel="noopener noreferrer" translate="no">Prof. Piyush Srivastava</a><span translate="no">, Associate Professor, <a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">Centre of Excellence in Disaster Mitigation &amp; Management (CoEDMM)</a>, <a href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">Indian Institute of Technology Roorkee</a></span></dd></div>
  <div class="dl-row reveal"><dt>Email</dt><dd><a href="mailto:anandu_p@dm.iitr.ac.in?cc=anandupiiserk@gmail.com" translate="no">anandu_p@dm.iitr.ac.in</a><button class="cpy" type="button" data-copy="anandu_p@dm.iitr.ac.in" data-msg="Email address copied"></button></dd></div>
</dl>'''
tl_items = ''.join(f'<div class="t-item"><div class="yr">{y}</div><div><h3>{t}</h3><p>{d}</p></div></div>' for y, t, d in [
    ('2015', '<a href="https://online-inspire.gov.in/" target="_blank" rel="noopener noreferrer">INSPIRE-SHE scholar</a>', 'Scholarship from the Department of Science and Technology, 2015 to 2020.'),
    ('2022', 'MoE JRF fellow', 'July to December 2022.'),
    ('2023', '<a href="https://pmrf.in/" target="_blank" rel="noopener noreferrer">PMRF fellow</a>', 'PhD researcher at <a class="inst" href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">CoEDMM</a>, <a class="inst" href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">IIT Roorkee</a>, supported by the <a class="inst" href="https://pmrf.in/" target="_blank" rel="noopener noreferrer">PMRF</a> since January 2023.'),
    ('2025', 'Raman-Charpak fellow', 'July to December 2025.')])

def rows(items):
    out = []
    for dt, title, desc, link in items:
        medal = ''
        if title.startswith('\U0001F947'): medal, title = '<span class="medal" role="img" aria-label="Gold medal">\U0001F947</span> ', title[1:].lstrip()
        t = f'<a href="{link}" target="_blank" rel="noopener noreferrer" translate="no">{title}</a>' if link and not title.startswith('~') else (title[1:] if title.startswith('~') else f'<span translate="no">{title}</span>')
        d = f'<br><span>{desc}</span>' if desc else ''
        out.append(f'<div class="dl-row reveal"><dt>{dt}</dt><dd><b>{medal}{t}</b>{d}</dd></div>')
    return '<dl class="dl">' + ''.join(out) + '</dl>'
edu = rows([
    ('2022 - present', '~PhD in Disaster Mitigation and Management', '<span translate="no"><a class="inst" href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">Centre of Excellence in Disaster Mitigation and Management (CoEDMM)</a>, <a class="inst" href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">Indian Institute of Technology Roorkee</a></span>', None),
    ('2015 - 2020', '~BS-MS Dual Degree in Geological Sciences', '<span translate="no"><a class="inst" href="https://earth.iiserkol.ac.in/" target="_blank" rel="noopener noreferrer">Department of Earth Sciences</a>, Indian Institute of Science Education and Research Kolkata</span>', None),
    ('2013 - 2015', '~Higher Secondary Education', '<span translate="no">Sivaram NSS HSS, Karicode, Kollam, Kerala</span>', None),
    ('Class 10', '~Secondary Education', '<span translate="no">Saint Jude Central School, Mukhathala, Kollam, Kerala</span>. Central Board of Secondary Education (CBSE).', None)])
rexp = rows([
    ('2022 - present', '<a class="inst" href="https://www.weatherxplorers.com/" target="_blank" rel="noopener noreferrer">Weather and Climate Research Group</a>, <a class="inst" href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">CoEDMM</a>, <a class="inst" href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">IIT Roorkee</a>, Uttarakhand, India', 'Modelling and Analysis of Meteorological Conditions Conducive to the Spread of Wildfires over Mountainous Region in India.', None),
    ('2025', '<a class="inst" href="https://www.cefe.cnrs.fr/en/research-dpt/functional-ecology/forecast-en" target="_blank" rel="noopener noreferrer">CEFE-CNRS</a>, Montpellier, France', 'Fire weather indices over the Mediterranean and the Indian Himalayas, July to December 2025.', None),
    ('2024', 'Workshop on Data Assimilation in Weather and Climate models', 'Two-week training workshop attended, 6 to 17 May 2024, <a class="inst" href="https://www.icts.res.in/" target="_blank" rel="noopener noreferrer">ICTS Bengaluru</a>.', 'https://www.icts.res.in/program/da_workshop'),
    ('2019 - 2020', '<span translate="no"><a class="inst" href="https://acarr.cusat.ac.in/" target="_blank" rel="noopener noreferrer">Advanced Centre for Atmospheric Radar Research (ACARR)</a>, <a class="inst" href="https://cusat.ac.in/" target="_blank" rel="noopener noreferrer">CUSAT</a></span>, Cochin, Kerala, India', 'MS dissertation on the increasing frequency of cyclonic storms over the Arabian Sea.<br><span translate="no">Thesis work carried out at ACARR, CUSAT; affiliated with the <a class="inst" href="https://earth.iiserkol.ac.in/" target="_blank" rel="noopener noreferrer">Department of Earth Sciences, IISER Kolkata</a>.</span>', None),
    ('Summer 2017', '<a class="inst" href="https://home.iiserb.ac.in/~kumarp/index.html" target="_blank" rel="noopener noreferrer">CGMLI</a>, <a class="inst" href="https://www.iiserb.ac.in/" target="_blank" rel="noopener noreferrer">IISER Bhopal</a>, Madhya Pradesh, India', 'Impact of heatwaves in Indian metropolitan cities, under Prof. Pankaj Kumar.', None),
    ('Summer 2016', '<a class="inst" href="https://acarr.cusat.ac.in/" target="_blank" rel="noopener noreferrer">ACARR</a>, <a class="inst" href="https://cusat.ac.in/" target="_blank" rel="noopener noreferrer">CUSAT</a>, Cochin, Kerala, India', 'Planetary boundary layer over the Gateway of the Indian Monsoon in Cochin, under Prof. K. Mohankumar and Dr. M. G. Manoj.', None)])
honours = rows([
    ('2026', '🥇 Best Poster Award (First Prize), TROPMET-2026', 'For the poster "Coupled Fire-Atmosphere Simulation of Fire Weather Characteristics and Wildfire Spread across Contrasting Indian Fire Regimes using WRF-FIRE", theme "Weather and Climate Extremes, Applications and Services". TROPMET-2026 National Symposium, organised by the Indian Meteorological Society and jointly hosted by NCMRWF (MoES) and the IMS Noida Chapter, 19 to 21 November 2026.', 'https://tropmet26.ncmrwf.gov.in/#/'),
    ('2025', 'Raman-Charpak Fellowship', 'Fellowship for India-France research collaboration, July to December 2025.', 'https://www.inde.campusfrance.org/raman-charpak-fellowship'),
    ('2022', "Prime Minister's Research Fellowship (PMRF)", 'Cycle 10, December 2022, lateral entry.', 'https://www.pmrf.in/'),
    ('2022', 'MoE JRF', 'Junior research fellowship for doctoral research, July to December 2022.', None),
    ('2015 - 2020', 'INSPIRE-SHE Scholarship', 'Scholarship awarded by the Department of Science and Technology, 2015 to 2020.', 'https://online-inspire.gov.in/')])
achv = rows([
    ('2024', 'UGC-NET in Disaster Mitigation and Management', None, 'https://ugcnet.nta.nic.in/about-ugc-net/'),
    ('2022', 'Graduate Aptitude Test in Engineering (GATE), Geology', None, 'https://en.wikipedia.org/wiki/Graduate_Aptitude_Test_in_Engineering'),
    ('2022', 'Kerala State Eligibility Test (KSET), Geology, January 2022', None, 'https://www.onmanorama.com/career-and-campus/top-news/2025/05/03/kerala-set-2025-registration.html')])
work = rows([
    ('2020 - 2022', '~Chegg Q&amp;A expert in Earth Sciences', 'Part-time. Answered Earth science questions from students.', None),
    ('2020 - 2022', '~Course Hero tutor in Earth Sciences', 'Part-time. Tutored students in Earth science courses.', None)])
about = phero('01 / About me', 'About me', 'PhD researcher working on forest fire early warning and numerical weather prediction.', 'PROFILE').replace('</header>', '''<figure class="portrait pswap" aria-label="Portrait"><img src="img/anandu-prabhakaran.jpg" width="1122" height="1292" alt="Anandu Prabhakaran presenting his research at CoEDMM, IIT Roorkee" decoding="async" fetchpriority="high"><img class="alt" src="img/anandu-prabhakaran-ncmrwf-2.jpg" width="1122" height="1292" alt="" decoding="async"></figure></header>''', 1) + sec(f'''
<div class="two">
  <div class="bio">
    <div class="eyebrow reveal"><span class="n">01</span> Bio</div>
    <div class="portrait-m pswap"><img src="img/anandu-prabhakaran.jpg" width="1122" height="1292" alt="" loading="lazy" decoding="async"><img class="alt" src="img/anandu-prabhakaran-ncmrwf-2.jpg" width="1122" height="1292" alt="" loading="lazy" decoding="async"></div>
    <h2 data-split>Research in a few lines</h2>
    <p class="reveal">I am <span translate="no">Anandu Prabhakaran</span>, a PhD scholar at the <a class="inst" href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">Centre of Excellence in Disaster Mitigation and Management (CoEDMM)</a>, <a class="inst" href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">Indian Institute of Technology Roorkee</a>, since 2022, and a member of the <a class="inst" href="https://www.weatherxplorers.com/" target="_blank" rel="noopener noreferrer">Weather and Climate Research Group (WCRG)</a> led by <a class="inst" href="https://www.weatherxplorers.com/piyush-srivastava" target="_blank" rel="noopener noreferrer">Prof. Piyush Srivastava</a>. My PhD thesis is titled <span translate="no">&ldquo;Modelling and Analysis of Meteorological Conditions Conducive to the Spread of Wildfires over Mountainous Region in India&rdquo;</span>. Before my PhD, I completed a BS-MS dual degree in Geological Sciences at the <a class="inst" href="https://earth.iiserkol.ac.in/" target="_blank" rel="noopener noreferrer">Department of Earth Sciences</a>, <a class="inst" href="https://www.iiserkol.ac.in/web/" target="_blank" rel="noopener noreferrer">IISER Kolkata</a>.</p>
    <p class="reveal">The work combines numerical weather prediction models with observational and reanalysis datasets. I also work on tropical cyclones and on disasters induced by climate change.</p>
    <p class="reveal">I was born and raised in Kollam district, Kerala.</p>
    <p class="reveal">As part of my <a class="inst" href="https://pmrf.in/" target="_blank" rel="noopener noreferrer">PMRF</a> deliverables and science communication, I conduct and organise workshops, science communication lectures and other lectures at universities and colleges across India. The topics include the application of numerical weather prediction models, including the WRF model, followed by programming and data analysis with Python, R and Origin Pro, disaster mitigation and management, climate change, and wildfire spread and analysis using geospatial and other computational tools.</p>
    <div class="bio-int reveal"><span class="lbl">Interests</span>{chips}</div>
    <div class="bio-int reveal"><span class="lbl">Languages</span><ul class="chips reveal"><li>English (read, write, speak)</li><li>Malayalam (read, write, speak)</li><li>Hindi (read, write, speak)</li></ul></div>
    <div class="socials reveal" data-socials></div>
  </div>
  <div>{dl_about}</div>
</div>''') + sec(shead('02', 'Milestones', 'Fellowships and scholarships', 'In chronological order.') + f'<div class="tl" id="tl"><div class="tl-line"><i class="tl-fill" id="tl-fill"></i></div>{tl_items}</div>', 'sec alt')
about += sec(shead('03', 'Education', 'Academic background', '') + edu)
about += sec(shead('04', 'Experience', 'Research experience', 'Research projects and internships.') + rexp, 'sec alt')
about += sec(shead('05', 'Recognition', 'Honours and awards', 'Fellowships, scholarships and awards.') + honours)
about += sec(shead('06', 'Achievements', 'Qualifying examinations', 'National and state eligibility tests cleared.') + achv, 'sec alt')
members = rows([
    ('Member', 'American Geophysical Union (AGU)', 'International scientific society for Earth and space sciences.', 'https://www.agu.org/'),
    ('Member', 'European Geosciences Union (EGU)', 'Europe\'s leading organisation for research in the Earth, planetary and space sciences.', 'https://www.egu.eu/'),
    ('Member', 'International Association of Wildland Fire (IAWF)', 'Worldwide membership association of wildland fire specialists.', 'https://www.iawfonline.org/'),
    ('Member', 'Association for Fire Ecology (AFE)', 'Professional association for fire ecology and fire science.', 'https://fireecology.org/')])
about += sec(shead('07', 'Memberships', 'Professional memberships', 'Scientific societies I belong to.') + members)
about += sec(shead('08', 'Work', 'Work experience', 'Part-time online roles, 2020 to 2022.') + work, 'sec alt')
page('about.html', 'about', f'About me | Anandu Prabhakaran', 'About the researcher: position, education and research interests.', about)

# ---------------------------------------------------------------- RESEARCH
def ol(items): return '<ol class="ol">' + ''.join(f'<li>{i}</li>' for i in items) + '</ol>'
research = phero('02 / Research', 'Research', 'PhD thesis, media coverage, M.Sc. thesis and summer internships, with objectives and supervisors.', 'THESES AND INTERNSHIPS') + sec(shead('01', 'PhD thesis', 'Wildfire spread over mountainous India', 'Ongoing at CoEDMM, IIT Roorkee.') + f'''
<div class="rgrid"><article class="rcard big reveal"><span class="badge nocaps"><i></i>PhD thesis</span>
  <h3 translate="no">Modelling and Analysis of Meteorological Conditions Conducive to the Spread of Wildfires over Mountainous Region in India</h3>
  <p>The thesis combines numerical weather prediction models with observational and reanalysis datasets.</p>
  <p class="who"><a href="https://www.weatherxplorers.com/piyush-srivastava" target="_blank" rel="noopener noreferrer" translate="no">Prof. Piyush Srivastava</a><span translate="no">, Associate Professor, <a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">Centre of Excellence in Disaster Mitigation &amp; Management (CoEDMM)</a>, <a href="https://iitr.ac.in/" target="_blank" rel="noopener noreferrer">Indian Institute of Technology Roorkee</a></span></p></article></div>
<h3 class="sub-h reveal">Current focus</h3><div class="focus-grid">{fc}</div>''') + sec('<div id="media" class="anchor"></div>' + shead('02', 'In the media', 'Wildfire research in the news', 'Media coverage of the forest fire research.') + '<div class="rgrid">' + ''.join(media_card(m) for m in MEDIA) + '</div>', 'sec alt') + sec(shead('03', 'M.Sc. thesis', 'Cyclonic storms over the Arabian Sea', 'Master thesis at IISER Kolkata.') + f'''
<div class="rgrid"><article class="rcard big reveal"><span class="badge alt"><i class="d"></i>M.Sc. thesis</span>
  <h3 translate="no">Investigation on the increased frequency of cyclonic storms over Arabian Sea (1982-2019)</h3>
  <h4>Objectives</h4>{ol(['Vorticity and divergence analysis during cyclonic days.', 'Study of sea surface temperature, wind shear and accumulated cyclone energy.', 'Synoptic analysis of the genesis potential parameter along the cyclone track.', 'Future projection of cyclonic storms over the Arabian Sea and prediction of their severity.', 'Analysis of path speed, CI number and central pressure of cyclones, with their future projection.'])}
  <p class="who" translate="no"><b>Dr. M.G. Manoj</b>, Scientist-D, <a href="https://acarr.cusat.ac.in/" target="_blank" rel="noopener noreferrer">Advanced Centre for Atmospheric Radar Research (ACARR)</a>, <a href="https://cusat.ac.in/" target="_blank" rel="noopener noreferrer">CUSAT</a>, Kalamassery, Cochin, Kerala, India<br><b>Dr. Sayantan Sarkar</b>, Associate Professor, School of Civil and Environmental Engineering, IIT Mandi (at IISER Kolkata during the thesis)</p></article></div>''') + sec(shead('04', 'Summer internships', 'Two internships', 'Short research projects during the M.Sc. programme.') + f'''
<div class="rgrid">
<article class="rcard reveal"><span class="badge"><i class="c"></i>Internship</span>
  <h3 translate="no">Heat wave analysis over different parts of India and its effect on human mortality</h3>
  <h4>Objectives</h4>{ol(['Trend analysis of temperature over the mega cities of India.', 'Temperature and mortality correlation, and projection of mortality due to global warming.'])}
  <p class="who" translate="no"><b>Prof. Pankaj Kumar</b>, Professor, <a href="https://ees.iiserb.ac.in/" target="_blank" rel="noopener noreferrer">Department of Earth and Environmental Sciences</a>, <a href="https://www.iiserb.ac.in/" target="_blank" rel="noopener noreferrer">IISER Bhopal</a></p></article>
<article class="rcard reveal"><span class="badge"><i class="c"></i>Internship</span>
  <h3 translate="no">Black body radiation and determination of Planetary Boundary Layer over the gateway of Indian Monsoon</h3>
  <h4>Objectives</h4>{ol(['Black-body radiation studies to determine the temperature rise associated with the monsoon.', 'PBL determination over the Cochin region to reduce health risk and pollution.'])}
  <p class="who" translate="no">Dr. M.G. Manoj, Scientist-D, <a href="https://acarr.cusat.ac.in/" target="_blank" rel="noopener noreferrer">ACARR</a>, <a href="https://cusat.ac.in/" target="_blank" rel="noopener noreferrer">CUSAT</a>, Kalamassery, Cochin, Kerala, India</p></article>
</div>''', 'sec alt')
page('research.html', 'research', f'Research | Anandu Prabhakaran', 'Research: PhD thesis, M.Sc. thesis and summer internships.', research)

# ---------------------------------------------------------------- PUBLICATIONS
def pub(year, status, title, au, venue, doi=None):
    y = f'<div class="yr">{year}</div>' if year else f'<div class="yr">&mdash;<small>{status}</small></div>'
    y = y.replace('&mdash;', '')
    if year and status: y = f'<div class="yr">{year}<small>{status}</small></div>'
    act = f'<div class="act"><a class="btn ghost sm2" href="{doi}" target="_blank" rel="noopener noreferrer" data-cursor="Open">DOI <span data-icon="up"></span></a></div>' if doi else '<div class="act"></div>'
    return f'<article class="pub reveal">{y}<div><h3 translate="no">{title}</h3><p class="au" translate="no">{au}</p><p class="ve" translate="no">{venue}</p></div>{act}</article>'
ME = '<b>Prabhakaran, A.</b>'
journal = ''.join([
  pub('2026', '', 'Impact of El Niño Southern Oscillation and Indian ocean dipole on wildfire across the Indian forests.', f'{ME} &amp; Srivastava, P.', 'Natural Hazards, 122, 146.', 'https://doi.org/10.1007/s11069-025-07937-2'),
  pub('2026', 'Under review', 'A Numerical Weather Prediction Model-Based Approach to Assess Fire Weather Conditions over the Northwest Himalayan Forests.', f'{ME} &amp; Srivastava, P.', 'EGUsphere [preprint], egusphere-2026-2474. Received 29 April 2026; discussion started 6 July 2026. Not yet peer reviewed or published.', 'https://doi.org/10.5194/egusphere-2026-2474'),
  pub('2024', '', 'Analysis of prevailing atmospheric conditions during wildfire events in the Indian Himalayan region.', f'{ME} &amp; Srivastava, P.', 'Quarterly Journal of the Royal Meteorological Society, pp. 1-15.', 'https://doi.org/10.1002/qj.4918')])
conf = ''.join([
  pub('2026', 'Oral', 'Simulation of Wildfire Events Across the Northwest Himalayan Region Using WRF-Fire Modelling System.', f'{ME} &amp; Srivastava, P.', 'AGU Annual Meeting 2026 (AGU26), San Francisco, CA, USA (online), 7-11 December 2026. Oral presentation.'),
  pub('2026', 'Poster', 'Coupled Fire-Atmosphere Simulation of Fire Weather Characteristics and Wildfire Spread across Contrasting Indian Fire Regimes using WRF-FIRE.', f'{ME} &amp; Srivastava, P.', 'TROPMET-2026 National Symposium (PRAGaTI), NCMRWF, MoES, Noida, 19-21 November 2026. Poster and lightning talk. Best Poster Award (First Prize).'),
  pub('2025', '', 'The Climate-Fire Nexus: Investigating the Role of Climate Variability and Climatological Variables in Forest Fire Burned Areas (2000-2020) across the Indian Mainland.', f'{ME} &amp; Srivastava, P.', 'AOGS 2025, 22nd Annual Meeting of the Asia Oceania Geosciences Society, Singapore, 27 July - 1 August 2025. Presented by P. Srivastava.'),
  pub('2025', '', 'Numerical Weather Prediction Model Underestimated the Extent of Extreme Rainfall Event during the 2024 Wayanad (Kerala, India) Landslide.', f'Srivastava, P., Singh, S., Singh, S., {ME}, Subramanian, S.S. &amp; Pulpadan, Y.A.', 'JpGU Meeting 2025, Chiba, Japan, 25-30 May 2025, session A-AS03.'),
  pub('2025', '', 'Himalayan Infernos: Linking Climate Variability and Climatological Variables to the Spread of Wildfires across the Indian Himalayan Region.', f'{ME} &amp; Srivastava, P.', 'JpGU Meeting 2025, Chiba, Japan (virtual), 25-30 May 2025.'),
  pub('2024', '', 'Trend in Burned Areas Due to Wildfire and Associated Climatic Conditions in India.', f'{ME} &amp; Srivastava, P.', 'American Geophysical Union Fall Meeting 2024, Washington, DC, USA (virtual), 9-13 December 2024.'),
  pub('2024', '', 'Winter Wildfires in the Lesser Himalayas: Are These Becoming a New Normal under Changing Climate?', f'{ME} &amp; Srivastava, P.', 'GEWEX Open Science Conference 2024, Sapporo, Japan, 7-12 July 2024.'),
  pub('2023', '', 'Analysis of Weather Patterns over the North Eastern Region of India During the Propagation of Cyclone Mocha.', f'{ME}, Srivastava, P. &amp; Sen, S.', 'American Geophysical Union Fall Meeting 2023, San Francisco, CA.'),
  pub('2023', '', 'General Overview of Global Forest Fires, Possible Causes, Outcome, and Existing Warning and Mitigation Methods in India.', f'{ME} &amp; Srivastava, P.', '13th International Conference of the International Society for the Integrated Disaster Risk Management, 28-30 September 2023, CoEDMM, IIT Roorkee.'),
  pub('2023', '', 'Atmospheric Conditions Conducive to Forest Fire Events in the Greater Himalayan Region.', f'{ME}, Srivastava, P. &amp; Pai, A.', 'EGU General Assembly 2023, Vienna, Austria, 24-28 April 2023, EGU23-1004.', 'https://doi.org/10.5194/egusphere-egu23-1004'),
  pub('2023', '', 'Atmospheric Conditions Conducive to Forest Fire Events in Uttarakhand.', f'{ME} &amp; Srivastava, P.', 'National Conference on Land-Atmosphere Interactions Controlling Weather &amp; Climate, NIT Rourkela, 9-12 January 2023.'),
  pub('2023', '', 'A Meteorological Perspective of the 6th August 2020 Kerala and the 7th February 2021 Uttarakhand Disasters.', f'Pai, A., Srivastava, P. &amp; {ME}', 'EGU General Assembly 2023, Vienna, Austria, 24-28 April 2023, EGU23-642.', 'https://doi.org/10.5194/egusphere-egu23-642')])
publications = phero('03 / Publications', 'Publications', 'Journal articles and conference presentations. Titles, authors and venues are shown as published.', 'PAPERS AND PRESENTATIONS') + sec(f'''
<div class="cta-row reveal" style="margin-bottom:10px"><a class="btn" href="https://scholar.google.com/citations?user=0PK5HxYAAAAJ&amp;hl=en" target="_blank" rel="noopener noreferrer" data-cursor="Open">Google Scholar profile <span data-icon="up"></span></a></div>
<h2 class="sub-h" data-split>Journal articles</h2><div class="pubs">{journal}</div>
<h2 class="sub-h" data-split>Conference presentations</h2><div class="pubs">{conf}</div>''')
page('publications.html', 'publications', f'Publications | Anandu Prabhakaran', 'Journal articles and conference presentations.', publications)

# ---------------------------------------------------------------- WORKSHOPS
import glob as _g, os as _o
def _full(f):
    m = _g.glob(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), '..', 'gallery', f + '.*'))
    m = [x for x in m if not x.endswith('.webp')]
    return _o.path.basename(m[0]) if m else f + '.JPG'

# Workshop IDs (W_year_number, numbered by start date within the year, attended ones included). Never shown on the page. Each workshop card carries its ID as an invisible anchor, so the address ending in #ID opens the page at that workshop.
WID = {'November 2026': 'W_2026_02', '28-31 October 2026': 'W_2026_01',
       '10-16 October 2025': 'W_2025_02', '03-07 February 2025': 'W_2025_01',
       '21-25 October 2024': 'W_2024_05', '14-20 October 2024': 'W_2024_04', '24-25 September 2024': 'W_2024_03', 'Workshop on Data Assimilation in Weather and Climate models': 'W_2024_02', '31 January - 08 February 2024': 'W_2024_01',
       '16-20 October 2023': 'W_2023_03', '7 August - 01 November 2023': 'W_2023_02', '02-08 January 2023': 'W_2023_01', '10-12 April 2023': 'W_2023_04'}
def wk(role, when, title, inst, place, mode=None, note=None, pics=None):
    glyph = {'Conducted': '<i></i>', 'Organised': '<i class="d"></i>', 'Attended': '<i class="o"></i>'}[role]
    m = f' <span class="badge alt">{mode}</span>' if mode else ''
    n = f'<p>{note}</p>' if note else ''
    pc = ('<div class="wk-pics">' + ''.join(f'<span class="wmw"><img src="gallery/t/{f}.webp" data-full="gallery/{_full(f)}" alt="{a}" loading="lazy" width="480" height="360" tabindex="0" role="button"></span>' for f, a in pics) + '</div>') if pics else ''
    wid = WID[when or title]
    inv = '<span class="badge alt">Invited</span>' if role == 'Conducted' and 'IIT Roorkee' not in inst else ''   # every workshop conducted outside IIT Roorkee was by invitation
    return f'<article class="wk reveal" id="{wid}"><div class="when"><div class="bdg"><span class="badge">{glyph}{role}</span>{inv}</div><span translate="no">{when}</span></div><div><h3 translate="no">{title}</h3><p translate="no"><b>{inst}</b></p><p translate="no">{place}</p>{(m and "<p>"+m+"</p>")}{n}{pc}</div></article>'
y2026 = wk('Conducted', 'November 2026', 'Climate Change Science and Weather Extremes: How Numerical Models Predict What Comes Next?', 'School of Earth and Environmental Sciences (SEES), Babasaheb Bhimrao Ambedkar University', 'Lucknow, Uttar Pradesh, India', 'Offline', None, [('WORK_011_03', 'School of Earth and Environmental Sciences building at Babasaheb Bhimrao Ambedkar University, Lucknow'), ('WORK_011_02', 'Downscaling lecture slide during the workshop at BBAU Lucknow'), ('WORK_011_04', 'Lecture hall during the workshop at BBAU Lucknow')]) + \
        wk('Conducted', '28-31 October 2026', 'Numerical Weather Prediction Models in the Changing Climate: Applications, Simulation and Case Study', 'School of Environment and Natural Resources, Doon University', 'Kedarpur, Dehradun, Uttarakhand, India', 'Offline', None, [('WORK_010_01', 'Group photograph with the participants after the workshop at Doon University'), ('WORK_010_05', 'Lecture during the workshop at Doon University'), ('WORK_010_06', 'Participants in the classroom during the workshop at Doon University')])
y2025 = wk('Conducted', '10-16 October 2025', 'Introduction to Numerical Weather Prediction Models and Weather Research and Forecasting Model as a tool for Extreme Event Analysis', 'College of Climate Change and Environmental Studies, Kerala Agricultural University', 'Vellanikkara, Thrissur, Kerala', 'Online') + \
        wk('Conducted', '03-07 February 2025', 'Introduction to Disaster Mitigation &amp; Management, Climate Change and California Wildfire Analysis', 'Department of Environmental Studies, Kannur University', 'Mangattuparamba Campus', 'Offline', None, [('WORK_002_01', 'Blackboard announcing the lecture series on climate change at Kannur University'), ('WORK_002_02', 'Classroom during the lecture series at Kannur University'), ('WORK_002_04', 'Lecture during the series at Kannur University')])
y2024 = wk('Conducted', '21-25 October 2024', 'Python Essentials: Foundations of Programming, Data Structures, and Analysis', 'Department of Environmental Sciences, School of Basic Sciences and Research, Sharda University', 'Greater Noida, Uttar Pradesh, India') + \
        wk('Conducted', '14-20 October 2024', 'System for Unprecedented Rainfall-induced Landslide Early Warning Techniques (SURE-ALERT), Day 02, Hands-on Session on WRF Model', 'Department of Earth and Environmental Sciences, Indian Institute of Science Education and Research (IISER) Mohali', 'Mohali, Punjab, India') + \
        wk('Conducted', '24-25 September 2024', 'Python Essentials: Foundations of Programming, Data Structures, and Analysis', 'School of Environmental Studies, Cochin University of Science and Technology (CUSAT)', 'Cochin, Kerala, India', None, None, [('WORK_009_01', 'Lecture hall during the Python Essentials workshop at CUSAT'), ('WORK_009_06', 'Presenting during the Python Essentials workshop at CUSAT'), ('WORK_009_04', 'Stage and lectern during the Python Essentials workshop at CUSAT')]) + \
        wk('Conducted', '31 January - 08 February 2024', 'R language and Origin Pro', 'School of Environmental Studies, CUSAT', 'Cochin, Kerala, India')
y2023 = wk('Conducted', '16-20 October 2023', 'Hands-on Workshop on Weather Prediction and Climate Model', 'Department of Architecture and Planning, IIT Roorkee', 'IIT Roorkee, Uttarakhand, India', None, 'Five-hour lecture with a hands-on session on the WRF model, organised and funded by the Department of Architecture and Planning under the project "Gender oriented adaptive transformation cross-learning for climate change and disaster risk resilience among India, Nepal, Sri Lanka, and Japan".') + \
        wk('Conducted', '7 August - 01 November 2023', 'Origin Pro &amp; PLAXIS 2D', 'Department of Civil Engineering, College of Engineering Roorkee', 'Haridwar, Uttarakhand, India') + \
        wk('Organised', '02-08 January 2023', 'FOREcaSting and Early-Warning of Extreme Events and Disasters (FORESEED) KARYASHALA Workshop on WRF', '<a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">Centre of Excellence in Disaster Mitigation and Management (CoEDMM)</a>, IIT Roorkee', 'Roorkee, Uttarakhand, India')
att = wk('Attended', '10-12 April 2023', 'Technical Workshop on Earthquake Early Warning System (EEWS)', 'South Asia Alliance of Disaster Research Institutes (SAADRI) and <a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">Centre of Excellence in Disaster Mitigation and Management (CoEDMM)</a>, IIT Roorkee, in association with the National Science and Technology Center for Disaster Reduction (NCDR), Taiwan', '<a href="https://iitr.ac.in/Centres/Centre%20of%20Excellence%20in%20Disaster%20Mitigation%20and%20Management/Home.html" target="_blank" rel="noopener noreferrer">CoEDMM</a>, IIT Roorkee, Roorkee, Uttarakhand, India', 'Offline', None, [('WORK_012_01', 'Opening session of the Technical Workshop on Earthquake Early Warning System at IIT Roorkee'), ('WORK_012_02', 'Lecture during the Technical Workshop on Earthquake Early Warning System at IIT Roorkee')]) + \
      wk('Attended', '', 'Workshop on Data Assimilation in Weather and Climate models', '<a href="https://www.icts.res.in/" target="_blank" rel="noopener noreferrer">International Centre for Theoretical Sciences (ICTS)</a>', 'Bengaluru, India')
workshops = phero('04 / Workshops', 'Workshops', 'Workshops and invited lectures I have conducted, organised and attended. A square marks conducted, a diamond organised and a circle attended.', 'WORKSHOPS AND LECTURES') + sec(f'''
<div class="yh"><h3>2026</h3></div><div class="wks">{y2026}</div>
<div class="yh"><h3>2025</h3></div><div class="wks">{y2025}</div>
<div class="yh"><h3>2024</h3></div><div class="wks">{y2024}</div>
<div class="yh"><h3>2023</h3></div><div class="wks">{y2023}</div>
<div class="yh"><h3>Workshops attended</h3></div><div class="wks">{att}</div>''')
page('workshops.html', 'workshops', f'Workshops | Anandu Prabhakaran', 'Workshops and invited lectures I have conducted, organised and attended.', workshops)

# ---------------------------------------------------------------- GALLERY
GL = 'Photographs from the PhD, conferences, workshops, meetings, fieldwork and other journeys.'
gallery = phero('05 / Gallery', 'Gallery', GL, 'PHOTOGRAPHS') + sec('''
<div class="seg reveal" role="group" aria-label="Filter photographs"><button aria-pressed="true" data-f="all">All</button><button aria-pressed="false" data-f="conf">Conference</button><button aria-pressed="false" data-f="work">Workshops</button><button aria-pressed="false" data-f="meet">Meetings</button><button aria-pressed="false" data-f="events">Events</button><button aria-pressed="false" data-f="field">Field</button><button aria-pressed="false" data-f="visit">Visit</button><button class="seg-my" aria-pressed="false" data-f="myspace">My Space</button></div>
<div class="gal" id="gallery"></div>
<p class="gal-empty" id="gal-empty" hidden>Photographs will appear here soon.</p>''') + '''
<div class="lightbox" id="lb" role="dialog" aria-modal="true" aria-label="Image viewer">
  <div class="lb-count" id="lb-count"></div>
  <button class="lb-like" id="lb-like" type="button" aria-pressed="false" aria-label="Like this photo"><svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.6 5 6.1 5c2 0 3.3 1 3.9 2.1h.0C10.6 6 11.9 5 13.9 5c3.5 0 5.2 3.6 3.7 6.9C19.5 16.4 12 21 12 21z" transform="translate(1.1 0)"/></svg></button>
  <button class="lb-btn lb-close" id="lb-close" aria-label="Close" style="top:22px;transform:none">&times;</button>
  <button class="lb-btn lb-prev" id="lb-prev" aria-label="Previous">&#8249;</button>
  <img id="lb-img" alt="">
  <button class="lb-btn lb-next" id="lb-next" aria-label="Next">&#8250;</button>
  <p id="lb-cap"></p>
</div>'''
page('gallery.html', 'gallery', f'Gallery | Anandu Prabhakaran', GL, gallery)

# ---------------------------------------------------------------- CONTACT
import html as _h
CONTACT_URL = 'https://anandupiiserk.github.io/contact'
ADDR = ['Anandu Prabhakaran', 'DM12 Weather and Climate Research Lab', 'CoEDMM, Third Floor, New Bioscience Building', 'Indian Institute of Technology Roorkee', 'Roorkee, Uttarakhand 247667, India']
ADDR_COPY = _h.escape('Postal address\n' + '\n'.join(ADDR) + '\n\nSource: Contact page of Anandu Prabhakaran, ' + CONTACT_URL, quote=True).replace('\n', '&#10;')
ADDR_HTML = '<b>' + ADDR[0] + '</b><br>' + '<br>'.join(ADDR[1:])
ADDR_BLOCK = '''<address class="postal reveal" translate="no">@@H@@</address>
<div class="cta-row reveal postal-act" style="margin-top:12px">
  <button class="btn ghost cbtn" type="button" data-copy="@@C@@" data-msg="Postal address copied"><span class="bi" data-ic="copy"></span>Copy address</button>
  <div class="apwrap"><button class="btn ghost cbtn" type="button" data-share-addr data-text="@@C@@" data-url="@@U@@" aria-haspopup="true" aria-expanded="false"><span class="bi" data-ic="share"></span>Share address</button></div>
</div>'''
ADDR_BLOCK = ADDR_BLOCK.replace('@@H@@', ADDR_HTML).replace('@@C@@', ADDR_COPY).replace('@@U@@', CONTACT_URL)

# Holidays the appointment picker never offers (weekends are excluded by the picker itself). Days away are kept in tools/unavailable.json (python3 tools/site.py block ...). Sources: Kerala Government holiday list 2026 (Onmanorama, Hono),
# Central Government gazetted holidays 2027 (DoPT list via StaffNews). Guru Nanak Jayanti 2026 (24 Nov) is blocked as a precaution, not confirmed in the sources.
# Kerala holidays for 2027 (Onam, Vishu and others) are not published yet: ADD THEM when the Kerala list is out. The build prints a reminder after 31 Dec 2026.
# Web app URL of tools/google/appointments.gs after deployment (ends with /exec). Empty = visitors' email app opens instead.
APPT_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx4ftUvQ0G2ctvXvvkhwiodbX87pfrSjky8RF_oZxzTygKLmODBvLh-PF8OyzW5EcTk/exec'
APPT_BLOCKED = [
    '2026-11-08', '2026-11-09', '2026-11-24', '2026-12-25',  # Deepavali, Govardhan Puja (IIT Roorkee list), Guru Nanak Jayanti, Christmas
    '2027-01-26', '2027-03-10', '2027-03-23', '2027-03-26', '2027-04-15', '2027-04-19', '2027-05-17', '2027-05-20', '2027-06-16', '2027-08-25',
]
import datetime as _dt
if _dt.date.today() > _dt.date(2026, 12, 31): print('REMINDER: update APPT_BLOCKED with the Kerala 2027 holidays (Onam, Vishu, etc.)')

contact = phero('06 / Contact', 'Get in touch', 'Write by email, or find me on the platforms below.', 'GET IN TOUCH') + sec('''
<div class="contact-compact">
<div class="cgrid">
<div class="ccol">
<div class="eyebrow reveal"><span class="n">01</span> Email</div>
<dl class="dl cdl">
  <div class="dl-row reveal"><dt>Personal</dt><dd><a href="mailto:anandupiiserk@gmail.com?cc=anandu_p@dm.iitr.ac.in" translate="no">anandupiiserk@gmail.com</a><button class="cpy" type="button" data-copy="anandupiiserk@gmail.com" data-msg="Email address copied"></button></dd></div>
  <div class="dl-row reveal"><dt>IIT Roorkee</dt><dd><a href="mailto:anandu_p@dm.iitr.ac.in?cc=anandupiiserk@gmail.com" translate="no">anandu_p@dm.iitr.ac.in</a><button class="cpy" type="button" data-copy="anandu_p@dm.iitr.ac.in" data-msg="Email address copied"></button></dd></div>
</dl>
<div class="cta-row reveal" style="margin-top:14px">
  <button class="btn ghost cbtn" data-copy-email>Copy email</button>
  <button class="btn ghost cbtn" data-share-page>Share this site</button>
</div>
<div class="eyebrow reveal" style="margin-top:34px"><span class="n">02</span> Postal address</div>
@@ADDRBLOCK@@
</div>
<div class="ccol">
<div class="eyebrow reveal"><span class="n">03</span> Send a message</div>
<form class="cform reveal" id="cform" novalidate>
  <div class="frow"><label for="cf-name">Your name</label><input id="cf-name" name="name" type="text" autocomplete="name" required></div>
  <div class="frow"><label for="cf-email">Your email</label><input id="cf-email" name="email" type="email" autocomplete="email" required></div>
  <div class="frow"><label for="cf-msg">Your query</label><textarea id="cf-msg" name="message" rows="5" required></textarea></div>
  <div class="hp" aria-hidden="true"><label for="cf-web">Website</label><input id="cf-web" name="website" type="text" tabindex="-1" autocomplete="off"></div>
  <div class="fact"><button class="btn" type="submit" id="cf-send">Send message</button><span class="fstat" id="cf-stat" role="status" aria-live="polite"></span></div>
</form>
</div>
</div>
<div class="eyebrow reveal" style="margin-top:36px"><span class="n">04</span> Request an appointment</div>
<div class="appt reveal" id="appt" data-to="anandupiiserk@gmail.com" data-endpoint="@@APPTEP@@" data-days="1,2,3,4,5,6" data-start="10:00" data-end="18:00" data-sat-start="10:30" data-sat-end="17:00" data-extra="2026-11-15" data-step="30" data-lens="30,60" data-months="2" data-lead="2" data-blocked="@@BLOCKED@@">
  <p class="appt-note">Appointments of 30 or 60 minutes, Monday to Friday, 10:00 to 18:00, and Saturday, 10:30 to 17:00, Indian Standard Time (IST), over the next two months. Sundays, public holidays and days when I am away are not available. Choose a length, a day and a time, add your details and send the request. The slot is confirmed by email once I reply.</p>
  <div class="frow appt-len"><span class="lbl-s">Length</span><label class="rd"><input type="radio" name="aplen" value="30" checked> 30 minutes</label><label class="rd"><input type="radio" name="aplen" value="60"> 60 minutes</label></div>
  <div class="appt-cols">
    <div class="appt-pick">
      <div class="appt-nav"><button type="button" class="btn ghost" id="ap-prev" aria-label="Previous month">&lsaquo;</button><b id="ap-month" data-i18n-skip></b><button type="button" class="btn ghost" id="ap-next" aria-label="Next month">&rsaquo;</button></div>
      <div class="appt-cal" id="ap-cal" role="grid" aria-label="Choose a day"></div>
      <div class="appt-slots" id="ap-slots" aria-live="polite"></div>
    </div>
    <form class="cform appt-form" id="ap-form" novalidate>
      <div class="appt-sel" id="ap-sel" data-i18n-skip>No slot chosen yet</div>
      <div class="frow"><label for="ap-name">Your name</label><input id="ap-name" type="text" autocomplete="name" required></div>
      <div class="frow"><label for="ap-email">Your email</label><input id="ap-email" type="email" autocomplete="email" required></div>
      <div class="frow"><label for="ap-mode">Meeting mode</label><select id="ap-mode"><option value="online">Online (Google Meet)</option><option value="offline">Offline (in person)</option></select><p class="ap-mnote" id="ap-mnote" hidden>Offline meetings are subject to availability and will be communicated via email.</p></div>
      <div class="frow"><label for="ap-topic">What would you like to discuss?</label><textarea id="ap-topic" rows="3" required></textarea></div>
      <div class="fact"><button class="btn" type="submit" id="ap-send">Request appointment</button><span class="fstat" id="ap-stat" role="status" aria-live="polite"></span></div>
    </form>
  </div>
</div>
<div class="eyebrow reveal" style="margin-top:36px"><span class="n">05</span> Profiles</div>
<div data-social-rows></div>
<div class="nl-wrap" style="margin-top:36px">
<div class="nl-col"><div class="eyebrow reveal"><span class="n">06</span> Newsletter</div>
<form class="cform nl-form reveal" id="nl-form" novalidate>
  <p class="appt-note">Subscribe to receive news and information from me by email. Enter your name and email, send the one-time code, then verify it: that verification subscribes you.</p>
  <div class="frow"><label for="nl-name">Your name</label><input id="nl-name" type="text" autocomplete="name"></div>
  <div class="frow"><label for="nl-email">Your email</label><input id="nl-email" type="email" autocomplete="email" required></div>
</form></div>
<aside class="vcc" id="vcc" hidden aria-labelledby="vcc-t">
  <div class="vcc-h"><div class="vcc-t" id="vcc-t">Visitors by country</div><div class="vcc-ctl"><button type="button" class="vcc-r" aria-label="Refresh" title="Refresh"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button><div class="vcc-sw" role="group" aria-label="Time period"><button type="button" class="vcc-b" data-p="all" aria-pressed="true">Since launch</button><button type="button" class="vcc-b" data-p="7" aria-pressed="false">Last 07 days</button></div></div></div>
  <p class="vcc-n" data-p="all">Share of all visitors to this website (since 16 November 2026)</p><p class="vcc-n" data-p="7" hidden>Share of visitors to this website in the last 7 days</p>
  <div class="vcc-top"><svg class="vcc-d" viewBox="0 0 120 120" aria-hidden="true" data-i18n-skip></svg><ul class="vcc-l" data-i18n-skip></ul></div>
  <p class="vcc-f">* New visitor records may take up to 15 minutes to appear here.</p>
</aside>
</div>
</div>'''.replace('@@ADDRBLOCK@@', ADDR_BLOCK).replace('@@APPTEP@@', APPT_ENDPOINT).replace('@@BLOCKED@@', ','.join(APPT_BLOCKED + [x['range'] for x in json.load(open(os.path.join(ROOT, 'tools', 'unavailable.json')))])))
page('contact.html', 'contact', f'Contact | Anandu Prabhakaran', 'Email and profiles on other platforms.', contact)

print('written:', sorted(f for f in os.listdir(OUT)))

import shutil; shutil.copyfile(os.path.join(OUT, 'index.html'), os.path.join(OUT, 'home.html'))
