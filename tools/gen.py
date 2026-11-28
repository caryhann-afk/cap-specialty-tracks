# Builds public/tracks/<id>.js (+ <id>-checklists.pdf) from CAP specialty track pamphlets.
import pdfplumber, json, re, subprocess, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from parse import parse_page, items_from

SRC = '/home/claude/capdl'
OUT = '/home/claude/cap-specialty-tracks/public/tracks'
WORDN = {'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8}
ROMAN = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5}

def clean(t):
    t = t.replace('', '').replace('', '').replace('­', '')
    t = re.sub(r'\s*\b(Dates? of Service|Date completed|Date Completed|Mission Numbers?|CUL rating date|Date)\s*:?\s*_{3,}(\s*(to|Date:?|Mission Number:?|and)?\s*_{3,})*', '', t)
    t = re.sub(r'\s*Mission Number:?\s*(Date:?)?\s*', ' ', t) if '___' in t else t
    t = re.sub(r'_{2,}', '', t)
    t = re.sub(r'(\w)- (\w)', lambda m: m.group(1) + '-' + m.group(2) if m.group(2)[0].isupper() or m.group(1).isupper() else m.group(1) + '-' + m.group(2), t)
    t = re.sub(r'\b([B-HJ-Z]) ([a-z]{2,})', r'\1\2', t)          # "D escribe" -> "Describe"
    t = re.sub(r'^\s*(\d+[\.\)]|[•\-▪]|o(?=\s))\s+', '', t)          # leading numbering / bullets
    t = re.sub(r'^\d{1,2}\s+(?=[A-Z])', '', t)                     # '4 Present ...' (numbering without a period)
    t = re.sub(r'\s+([,.;:)])', r'\1', t)
    t = re.sub(r'\s{2,}', ' ', t).strip()
    return t

def pick_of(t):
    m = re.search(r'\b(?:do|complete|perform|attend)?\s*(?:any\s+)?(ONE|one|two|three|four|five|\d+)\s+(?:of|from)\s+the\b', t, re.I)
    if not m: m = re.search(r'\bat least (\w+) of the following', t, re.I)
    if not m: return None
    w = m.group(1).lower()
    return WORDN.get(w) or (int(w) if w.isdigit() else None)

def is_header(it, extra=()):
    t = it['text'].strip()
    if any(re.match(p, t, re.I) for p in extra): return True
    if t.endswith(':') and len(t) < 90: return True
    if it['bold'] and len(t.split()) <= 4: return True
    if re.match(r'^(Knowledge|Training|Performance|Service|Activities|Activity)\b.*(Requirements?)?:?$', t) and len(t) < 60: return True
    return False

def auto_for(text):
    m = re.search(r'\bComplet(?:e|ed|ion of)\s+(?:the\s+)?Level\s+(I{1,3}|IV|V|[1-5])\b', text, re.I)
    if m and not re.search(r'technician level|senior level|master level', text, re.I):
        return {'type': 'pd', 'level': ROMAN[m.group(1).upper()]}
    return None

def footer_fields(page, pi):
    """Find where name/grade/CAPID/charter/commander signature/date go on a checklist page."""
    f = {}
    lines = page.extract_text_lines()
    def after(label_re, line):
        m = re.search(label_re, line['text'])
        if not m: return None
        chars = line['chars']; txt = ''.join(c['text'] for c in chars)
        m2 = re.search(label_re, txt)
        if not m2: return None
        end = m2.end()
        par = re.match(r'\s*\([^)]*\)', txt[end:])
        if par: end += par.end()
        rest = chars[end:]
        us = next((c for c in rest if c['text'] == '_'), None)
        x = us['x0'] + 2 if us and (us['x0'] - chars[end - 1]['x1'] < 30) else chars[end - 1]['x1'] + 6
        return [pi, round(x, 1), round(line['bottom'] - 2.5, 1)]
    for l in lines:
        t = l['text']
        if 'name' not in f and re.search(r"(Candidate|Member).?s\s*Name|^Name:", t): f['name'] = after(r"(Candidate.?s\s*Name|Member.?s\s*Name|Name:)\s*", l)
        if 'grade' not in f and re.search(r'CAP\s*Grade', t): f['grade'] = after(r'CAP\s*Grade:?\s*', l)
        if 'capid' not in f and re.search(r'CAP\s?ID', t): f['capid'] = after(r'CAP\s*ID:?\s*', l)
        if 'charter' not in f and re.search(r'Charter', t): f['charter'] = after(r'(Unit\s*)?Charter\s*(No\.|#|Number)?:?\s*', l)
    # commander signature: write just above the "Commander's Signature" label; date above the "Date" label on that line (or the line above)
    words = page.extract_words()
    for l in lines:
        if re.search(r"Commander.?s\s*Signature|^Unit Commander\s+Date\s*$", l['text'].strip()):
            f['sig'] = [pi, round(l['x0'] + 2, 1), round(l['top'] - 5, 1), 230]
            dw = [w for w in words if w['text'] == 'Date' and -22 < l['top'] - w['top'] < 4 and w['x0'] > l['x0'] + 100]
            if dw:
                d = sorted(dw, key=lambda w: -w['top'])[0]
                if abs(d['top'] - l['top']) < 4: f['date'] = [pi, round(d['x0'] + 1, 1), round(l['top'] - 8, 1)]
                else: f['date'] = [pi, round(d['x1'] + 8, 1), round(d['bottom'] - 2.5, 1)]
            break
    return {k: v for k, v in f.items() if v}

def table_track(cfg):
    pdf = pdfplumber.open(f"{SRC}/{cfg['file']}.pdf")
    used = []; levels = []
    for lv in cfg['levels']:
        secs = []; cells = {}; fields = {}; n = 0
        cur = {'name': lv.get('first', 'Requirements'), 'items': []}
        for pn in lv['pages']:
            page = pdf.pages[pn - 1]
            if pn not in used: used.append(pn)
            pi = used.index(pn)
            info = parse_page(page)
            ov = lv.get('ov', {}).get(pn, {})
            if ov:
                info.update(ov)
                if 'head' in ov or 'foot' in ov or 'col' in ov:
                    info['H'] = [h for h in sorted(set(round(r['top'], 1) for r in page.rects + page.lines if abs(r['top'] - r['bottom']) < 2 and (r['x1'] - r['x0']) > 100)) if info['head'] - 14 <= h <= info['foot'] + 12]
                    info['body'] = [l for l in page.extract_text_lines() if l['top'] > info['head'] - 1 and l['bottom'] <= info['foot'] + 1 and l['x0'] < info['col'] - 5]
            col = info['col']; x1 = lv.get('x1', cfg.get('x1', min(page.width - 36, 575.5)))
            for it in items_from(info):
                raw = it['text']
                if any(re.search(p, raw) for p in cfg.get('drop', [])): continue
                for pat, rep in cfg.get('fixraw', {}).items():
                    if re.search(pat, raw): raw = rep
                t = clean(raw)
                if len(t) < 4: continue
                if is_header(it, cfg.get('headers', ())) and not any(re.search(p, t) for p in cfg.get('notheader', [])):
                    if cur['items'] or cur['name'] != lv.get('first', 'Requirements'): secs.append(cur)
                    cur = {'name': t.rstrip(':').strip(), 'items': []}
                    p = pick_of(t)
                    if p: cur['pick'] = p
                    continue
                n += 1; iid = 'i%d' % n
                item = {'id': iid, 'text': t}
                a = auto_for(t)
                if a: item['auto'] = a
                cur['items'].append(item)
                cells[iid] = [[pi, round(it['top'], 1), round(it['bot'], 1), round(col + 2, 1), round(x1, 1)]]
            if pn == lv['pages'][-1]: fields = footer_fields(page, pi)
        if cur['items']: secs.append(cur)
        levels.append({'id': lv['id'], 'name': lv['name'], 'sections': secs, 'pdf': {'cells': cells, 'fields': fields}})
    return levels, used

def write_track(cfg, levels, used):
    tid = cfg['id']
    d = {'id': tid, 'code': cfg['code'], 'title': cfg['title'], 'pub': cfg['pub'], 'rev': cfg['rev'], 'levels': levels}
    if used:
        d['pdfFile'] = f'tracks/{tid}-checklists.pdf'
        subprocess.run(['qpdf', '--empty', '--pages', cfg.get('path', f"{SRC}/{cfg['file']}.pdf"), ','.join(map(str, used)), '--', f'{OUT}/{tid}-checklists.pdf'], check=True)
        for lv in levels: lv['pdf']['pages'] = sorted({c[0] for cs in lv['pdf']['cells'].values() for c in cs} | ({lv['pdf']['fields']['name'][0]} if 'name' in lv['pdf']['fields'] else set()))
    else:
        for lv in levels: lv.pop('pdf', None)
    for k in ('dutyRoles', 'prereq', 'note'):
        if k in cfg: d[k] = cfg[k]
    js = f"/* {cfg['pub']} {cfg['title']} Specialty Track ({cfg['rev']}) — generated from the pamphlet on gocivilairpatrol.com.\n   Requirement text is word-for-word from the pamphlet's training checklists. */\nwindow.TRACKS = window.TRACKS || {{}};\nwindow.TRACKS[{json.dumps(tid)}] = " + json.dumps(d, ensure_ascii=False, indent=1) + ";\n"
    open(f'{OUT}/{tid}.js', 'w').write(js)
    tot = sum(len(s['items']) for lv in levels for s in lv['sections'])
    print(f"{tid:6} {cfg['pub']:11} {len(levels)} levels, {tot} items, pages {used}")
