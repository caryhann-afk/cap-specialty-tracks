# Adds automatic time-in-position / time-in-training checks to every track's service requirements.
import json, re, glob, sys
NUM = {'six': 6, 'twelve': 12, 'eighteen': 18, 'twenty-four': 24, 'twenty four': 24, 'thirty-six': 36, 'one': 12}
def months(t):
    m = re.search(r'(?<![\d\w])(\d+|six|twelve|eighteen|twenty[- ]four|thirty-six)[\s-]*(?:\(\d+\)\s*)?(months?|month)\b', t, re.I) or re.search(r'(?<=\D)(\d+)\s*months?\b', t)
    if m: w = m.group(1).lower(); return int(w) if w.isdigit() else NUM.get(w)
    m = re.search(r'\b(\d+|one|two|three)\s+years?\b', t, re.I)
    if m and re.search(r'serve|service|as a|as an|experience', t, re.I) and not re.search(r'member of CAP|membership|active senior member', t, re.I):
        w = m.group(1).lower(); return 12 * (int(w) if w.isdigit() else {'one': 1, 'two': 2, 'three': 3}[w])
    return None
def rule(T, lv_idx, t):
    if re.search(r'\bmembership\b|member of CAP|senior member of CAP|maintain|currency|internship as a Technician|within the last|outside of CAP|trends|training opportunities', t, re.I): return None
    n = months(t)
    if not n: return None
    prev = T['levels'][lv_idx - 1]['id'] if lv_idx else None
    after = prev if (prev and re.search(r'(since|after)\b.*\b(rating|level|awarded|achiev|attain)|in addition to|subsequent|non-cumulative|additional|at the (technician|senior) level|(technician|senior)[- ]rated', t, re.I)) else None
    if re.search(r'\b(serve|service|served|experience|as (a|an) .*(officer|ETO|ITO|chaplain|CDI|historian|PAO|staff)|internship|be active in the role)', t, re.I):
        r = {'type': 'duty', 'months': n}
        if after: r['after'] = after
        if re.search(r'\bwing \(?or higher|wing, or region|wing or region', t, re.I): r['minLevel'] = 'wing'
        elif re.search(r'\bgroup \(?or higher|group, wing|group or higher', t, re.I): r['minLevel'] = 'group'
        return r
    if re.search(r'\btrain(ing)?\b', t, re.I):
        return {'type': 'since', 'from': after or (prev if lv_idx else 'enrolled'), 'months': n}
    return None
apply = '--apply' in sys.argv
FIX = {('dp', 'master', 'i14'): {'type': 'duty', 'months': 18, 'after': 'senior'},   # "Complete18 months ... 6 months of which ..."
       ('rr', 'master', 'i9'): {'type': 'duty', 'months': 12, 'after': 'senior'}}    # 12 months at group+ OR 24 months: counts the shorter option
for f in sorted(glob.glob('tracks/*.js')):
    tid = f.split('/')[-1][:-3]
    if tid == 'ops': continue
    src = open(f).read(); head, body = src.split('] = ', 1); head += ']'
    T = json.loads(body.rstrip().rstrip(';'))
    for li, lv in enumerate(T['levels']):
        for sec in lv['sections']:
            for it in sec['items']:
                if it.get('auto', {}).get('type') == 'pd': continue
                r = FIX.get((tid, lv['id'], it['id'])) or rule(T, li, it['text'])
                if r:
                    print(f"{tid:4} {lv['id']:6} {it['id']:4} {json.dumps(r):55} {it['text'][:95]}")
                    if apply: it['auto'] = r
    if apply: open(f, 'w').write(head + ' = ' + json.dumps(T, ensure_ascii=False, indent=1) + ';\n')
