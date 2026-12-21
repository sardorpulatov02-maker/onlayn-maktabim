"""Excel shablondan (shablon/*.xlsx) ilova uchun testlar.json yasaydi.
Ishlatish: python3 data/excel2testlar.py kimyo_testlar.xlsx kim docs/fanlar/kimyo/testlar.json
'kim' — savol raqamlariga qo'shiladigan prefiks (har bir fan uchun boshqacha bo'lsin)."""
import json, re, sys
from openpyxl import load_workbook

SUB = str.maketrans('0123456789', '₀₁₂₃₄₅₆₇₈₉')
SUP = str.maketrans('0123456789+-−', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻')

def chem(s):
    """H2SO4 -> H₂SO₄, Fe^3+ -> Fe³⁺, -> -> →. Faqat kimyoviy formulaga o'xshash so'zlarda."""
    s = str(s or '').strip().replace('->', '→')
    s = re.sub(r'\^(\d*[+\-−])', lambda m: m.group(1).translate(SUP), s)
    def f(m):
        w = m.group(0)
        if not re.search(r'[A-Z]', w) or not re.search(r'\d', w): return w
        if not re.fullmatch(r'(?:\d*)(?:[A-Z][a-z]?\d*|\(|\)\d*|·\d*)+', w): return w
        lead = re.match(r'\d*', w).group(0)  # koeffitsiyent: 2H2O -> 2H₂O
        return lead + re.sub(r'(?<=[A-Za-z)])(\d+)', lambda d: d.group(1).translate(SUB), w[len(lead):])
    return re.sub(r'[0-9A-Za-z()·]+', f, s)

def main(src, prefix, out):
    wb = load_workbook(src, data_only=True)
    mods = {}
    for r in wb["Modullar"].iter_rows(min_row=2, values_only=True):
        if r[0] and r[1]: mods[str(int(r[0]))] = str(r[1]).strip()
    tests, errors, seen = [], [], set()
    for i, r in enumerate(wb["Testlar"].iter_rows(min_row=2, values_only=True), 2):
        r = list(r) + [None] * 10
        if not any(r[:10]): continue
        try:
            m, n = int(r[0]), int(r[1])
        except (TypeError, ValueError):
            errors.append(f'{i}-qator: modul yoki raqam yoʻq'); continue
        lv = int(r[2]) if str(r[2] or '').strip() in ('1', '2', '3') else 2
        t = dict(id=f'{prefix}-{m}-{n}', modul=m, raqam=n, qiyinlik=lv, savol=chem(r[3]),
                 A=chem(r[4]), B=chem(r[5]), C=chem(r[6]), D=chem(r[7]), javob=str(r[8] or '').strip().upper())
        if r[9]: t['izoh'] = chem(r[9])
        miss = [k for k in ('savol', 'A', 'B', 'C', 'D') if not t[k]]
        if miss: errors.append(f'{i}-qator: boʻsh: {", ".join(miss)}'); continue
        if t['javob'] not in ('A', 'B', 'C', 'D'): errors.append(f'{i}-qator: javob A/B/C/D emas'); continue
        if str(m) not in mods: errors.append(f'{i}-qator: {m}-modul «Modullar» varagʻida yoʻq'); continue
        if t['id'] in seen: errors.append(f'{i}-qator: {m}-modul {n}-savol takrorlangan'); continue
        if len({t[k] for k in 'ABCD'}) < 4: errors.append(f'{i}-qator: variantlar bir xil')
        seen.add(t['id']); tests.append(t)
    used = {str(t['modul']) for t in tests}
    json.dump({'modullar': {k: v for k, v in mods.items() if k in used}, 'testlar': tests},
              open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(tests)} ta test, {len(used)} ta modul -> {out}')
    for e in errors: print('  !', e)

if __name__ == '__main__':
    main(*sys.argv[1:4])
