import re, json, os, sys, hashlib
from bs4 import BeautifulSoup, NavigableString, Comment
from PIL import Image
# Ishlatish: python3 data/word2nazariya.py qollanma.docx docs/fanlar/kimyo fanlar/kimyo/
#   1) Word fayl, 2) chiqish papkasi (nazariya/ va rasm/ shu yerga), 3) rasmlarning ilovadagi yo'li
import subprocess, tempfile, glob
DOCX, OUT, PUB = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else '')
TMP = tempfile.mkdtemp()
subprocess.run(['pandoc', DOCX, '-t', 'html5', '--mathml', f'--extract-media={TMP}', '-o', f'{TMP}/all.html'], check=True, stderr=subprocess.DEVNULL)
for w in glob.glob(f'{TMP}/media/*.wmf') + glob.glob(f'{TMP}/media/*.emf'):  # Windows rasmlari -> PNG
    subprocess.run(['soffice', '--headless', '--convert-to', 'png', '--outdir', f'{TMP}/media', w], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
html = open(f'{TMP}/all.html').read()
html = re.sub(r'(src="[^"]+)\.(wmf|emf)"', r'\1.png"', html)
open(f'{TMP}/all.html', 'w').write(html)
SRC = f'{TMP}/all.html'
os.makedirs(f'{OUT}/nazariya', exist_ok=True); os.makedirs(f'{OUT}/rasm', exist_ok=True)
s = BeautifulSoup(open(SRC), 'html.parser')
ALLOW = {'p','h2','h3','h4','ul','ol','li','table','thead','tbody','tr','td','th','strong','b','em','i','sub','sup','br','img','figure','figcaption','blockquote','span',
         'math','mi','mo','mn','mrow','mfrac','msqrt','mroot','msub','msup','msubsup','mtext','mspace','mover','munder','munderover','mtable','mtr','mtd','semantics','annotation','mstyle','mpadded','mphantom','menclose','mfenced'}
KEEP = {'img': {'src','alt'}, 'td': {'colspan','rowspan'}, 'th': {'colspan','rowspan'}, 'math': {'display'}, 'mo': {'stretchy','fence','form'}, 'mi': {'mathvariant'}, 'mstyle': {'displaystyle'}, 'mspace': {'width'}}
imgmap = {}
def img(src):
    if src in imgmap: return imgmap[src]
    p = src if os.path.exists(src) else None
    if not p: return None
    im = Image.open(p); im = im.convert('RGBA') if im.mode in ('P','LA','RGBA') else im.convert('RGB')
    if im.width > 1000: im = im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS)
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[3]); im = bg
    name = 'rasm/' + hashlib.md5(open(p,'rb').read()).hexdigest()[:10] + '.webp'
    im.save(f'{OUT}/{name}', 'WEBP', quality=75, method=6); imgmap[src] = PUB + name; return PUB + name
def clean(el):
    for c in el.find_all(string=lambda x: isinstance(x, Comment)): c.extract()
    for t in list(el.find_all(True)):
        if t.name == 'annotation': t.decompose(); continue
        if t.name not in ALLOW: t.unwrap(); continue
        if t.name == 'img':
            n = img(t.get('src', ''))
            if not n: t.decompose(); continue
            t.attrs = {'src': n, 'alt': t.get('alt', ''), 'loading': 'lazy'}; continue
        t.attrs = {k: v for k, v in t.attrs.items() if k in KEEP.get(t.name, set())}
    return el
body = s
h1s = [h for h in body.find_all('h1') if re.match(r'\d+-modul', h.get_text(' ', strip=True))]
for k, h in enumerate(h1s):
    title = ' '.join(h.get_text(' ', strip=True).split())
    m = int(re.match(r'(\d+)-modul', title).group(1)); nom = re.sub(r'^\d+-modul\.\s*', '', title)
    secs = [{'t': 'Kirish', 'n': []}]
    el = h.next_sibling
    while el is not None and el is not (h1s[k+1] if k+1 < len(h1s) else None):
        nxt = el.next_sibling
        if getattr(el, 'name', None) == 'h1' and el in h1s: break
        if getattr(el, 'name', None) == 'h2':
            secs.append({'t': ' '.join(el.get_text(' ', strip=True).split()), 'n': []})
        elif not (isinstance(el, NavigableString) and not el.strip()):
            secs[-1]['n'].append(el)
        el = nxt
    out = []
    for sc in secs:
        if not sc['n']: continue
        wrap = BeautifulSoup('<div></div>', 'html.parser').div
        for n in sc['n']: wrap.append(n.extract() if hasattr(n, 'extract') else n)
        clean(wrap)
        html = ''.join(str(c) for c in wrap.contents).strip()
        html = re.sub(r'<p>\s*</p>', '', html)
        if html: out.append({'t': sc['t'], 'html': html})
    for i in range(1, len(out)):  # Word'da sarlavha uslubiga tushib qolgan izoh + keyingi sarlavha
        mm = re.match(r'^(.{40,}?[.:)])\s+(\d{1,2}\. \S.*)$', out[i]['t'])
        if mm: out[i-1]['html'] += f"<p>{mm.group(1)}</p>"; out[i]['t'] = mm.group(2)
    json.dump({'nom': nom, 'bolimlar': out}, open(f'{OUT}/nazariya/{m}.json', 'w'), ensure_ascii=False)
    print(m, nom, len(out), sum(len(o['html']) for o in out))
print('rasmlar:', len(imgmap))
