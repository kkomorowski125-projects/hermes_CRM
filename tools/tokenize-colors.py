#!/usr/bin/env python3
"""Zamienia kolory wpisane na sztywno w <style> index.html na tokeny semantyczne (0.21, Modern Precision).
Klasyfikacja po roli właściwości (tło, tekst, ramka) i po barwie koloru. Uruchamiać jednorazowo; wynik w raporcie."""
import re, sys, colorsys, collections
path = sys.argv[1]
src = open(path).read()
a, b = src.index('<style>') + 7, src.index('</style>')
css = src[a:b]

def rgb(h):
    h = h[1:]
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

def lum(c):
    f = lambda x: x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4
    r, g, b = map(f, c); return .2126 * r + .7152 * g + .0722 * b

def role(prop):
    p = prop.strip().lower()
    if p.startswith('--'): return None          # definicje zmiennych zostają
    if p in ('color', 'fill', 'caret-color', '-webkit-text-fill-color', 'text-decoration-color'): return 'fg'
    if p.startswith('border') or p.startswith('outline') or p in ('stroke', 'column-rule'): return 'line'
    if p.startswith('background') or p == 'scrollbar-color': return 'bg'
    if p in ('box-shadow', 'text-shadow', 'filter'): return 'shadow'
    return 'other'

def token(hexc, r):
    c = rgb(hexc); h, l, s = colorsys.rgb_to_hls(*c); hue = h * 360; Y = lum(c)
    neutral = s < .14 or (max(c) - min(c)) < .06
    if neutral:
        if r == 'fg':
            if Y > .85: return 'var(--on-strong)'
            if Y > .17: return 'var(--text-4)'
            if Y > .085: return 'var(--text-3)'
            if Y > .035: return 'var(--text-2)'
            return 'var(--text-1)'
        if r == 'bg':
            if Y > .975: return 'var(--surface)'
            if Y > .93: return 'var(--surface-2)'
            if Y > .86: return 'var(--surface-3)'
            if Y > .70: return 'var(--surface-4)'
            if Y > .30: return 'var(--text-4)'
            return 'var(--inverse)'
        if r == 'line':
            if Y > .97: return 'var(--surface)'
            if Y > .84: return 'var(--border-2)'
            if Y > .70: return 'var(--border)'
            if Y > .50: return 'var(--border-strong)'
            if Y > .25: return 'var(--text-4)'
            return 'var(--inverse)'
        return None
    fam = ('accent' if 220 <= hue < 345 else 'accent' if 165 <= hue < 200 and r == 'bg' else
           'info' if 195 <= hue < 220 else 'success' if 70 <= hue < 195 else
           'warning' if 28 <= hue < 70 else 'danger')
    if fam == 'accent':
        if Y > .82: return 'var(--accent-soft)' if r != 'line' else 'var(--accent-line)'
        if Y > .62: return 'var(--accent-soft-2)' if r == 'bg' else 'var(--accent-line)'
        if Y > .30: return 'var(--accent-2)'
        if Y > .10: return 'var(--accent)'
        return 'var(--accent-ink)'
    soft = Y > .72
    if r == 'bg' and soft: return f'var(--{fam}-bg)'
    if r == 'line' and soft: return f'var(--{fam}-line)'
    return f'var(--{fam})'

rep = collections.Counter(); skipped = collections.Counter()
def fix_decl(m):
    prop, val = m.group(1), m.group(2)
    r = role(prop)
    if r is None or r == 'shadow' or r == 'other': return m.group(0)
    def sub(x):
        t = token(x.group(0), r)
        if t: rep[(x.group(0).lower(), r, t)] += 1; return t
        skipped[x.group(0)] += 1; return x.group(0)
    v2 = re.sub(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])', sub, val)
    # jasne półprzezroczyste tła (szkło) przechodzą na powierzchnię motywu
    if r == 'bg':
        v2 = re.sub(r'rgba\(\s*(2[3-5]\d)\s*,\s*(2[3-5]\d)\s*,\s*(2[3-5]\d)\s*,\s*(\.?\d+)\s*\)',
                    lambda y: f'color-mix(in srgb,var(--surface) {round(float(y.group(4))*100)}%,transparent)', v2)
    return prop + ':' + v2
# deklaracje: właściwość:wartość aż do ; lub }
out = re.sub(r'([\w-]+)\s*:\s*([^;{}]+)', lambda m: fix_decl(m) if not m.group(0).startswith(('hover', 'focus', 'not', 'is(', 'nth', 'where', 'has')) else m.group(0), css)
open(path, 'w').write(src[:a] + out + src[b:])
fam = collections.Counter(t for (_, _, t), n in rep.items() for _ in range(n))
print('zamienione:', sum(rep.values()), 'pominięte:', sum(skipped.values()))
for t, n in fam.most_common(): print(f'  {t:28} {n}')
