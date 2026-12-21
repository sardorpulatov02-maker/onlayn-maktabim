import re, json, sys
t = open(sys.argv[1], encoding='utf-8').read()
t = t.replace('\f', '\n')
ans_start = t.index('JAVOBLAR VA YECHIMLAR')
body, ans = t[:ans_start], t[ans_start:]
# drop page headers/footers
def clean(s):
    out=[]
    for l in s.split('\n'):
        if re.match(r'^\s*Biologiya\. Mashq daftari', l) or re.match(r'^\s*\d{1,3}\s*$', l): continue
        out.append(l)
    return '\n'.join(out)
body = clean(body); ans = clean(ans)
# answer keys
keys = {}
mods = re.split(r'\n *(\d+)-modul\. ', ans)
for i in range(1, len(mods), 2):
    m = int(mods[i]); sec = mods[i+1].split('36–45')[0]
    keys[m] = {int(a): b for a, b in re.findall(r'(\d+)\s*[–-]\s*([ABCD])\b', sec)}
# modules in body
parts = re.split(r'\n {5,}(\d+)-modul\. ([^\n]+)\n', body)
res = []; titles = {}
for i in range(1, len(parts), 3):
    m = int(parts[i]); text = parts[i+2]
    if 'I qism. Yopiq testlar' not in text: continue
    titles[m] = parts[i+1].strip().rstrip('.').strip()
    sec = text.split('I qism. Yopiq testlar')[1].split('II qism')[0]
    sec = re.sub(r'\n\s*Qoralama\s*\n', '\n', sec).split('1–35 javoblar varaqasi')[0]
    qs = re.split(r'\n\s*(\d{1,2})\. (●[●○]{2}) \(([^,]+), [\d,]+ ball\) ', '\n'+sec)
    for j in range(1, len(qs), 4):
        n = int(qs[j]); lvl = {'Oson':1,'Oʻrtacha':2,'Qiyin':3}.get(qs[j+2].strip(), 0)
        q = qs[j+3]
        # split options: find A) B) C) D)
        mA = re.search(r'(^|\n)\s*A\) ', q)
        if not mA: print('noA', m, n, file=sys.stderr); continue
        stem = q[:mA.start()]; opt = q[mA.start():]
        opt = re.sub(r'\s{3,}(?=[BCD]\) )', '\n', opt)
        o = re.split(r'(?:^|\n)\s*([ABCD])\) ', opt)
        opts = {o[k]: ' '.join(o[k+1].split()) for k in range(1, len(o), 2)}
        stem_lines = [' '.join(l.split()) for l in stem.strip().split('\n') if l.strip()]
        res.append(dict(id=f'{m}-{n}', modul=m, raqam=n, qiyinlik=lvl,
                        savol='\n'.join(stem_lines), A=opts.get('A'), B=opts.get('B'), C=opts.get('C'), D=opts.get('D'),
                        javob=keys.get(m, {}).get(n)))
bad = [r['id'] for r in res if not all([r['A'], r['B'], r['C'], r['D'], r['javob']])]
print(len(res), 'tests; bad:', len(bad), bad[:30], file=sys.stderr)
json.dump(dict(modullar=titles, testlar=res), open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
