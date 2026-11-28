# Cadet Programs Officer (CAPP 60-11, Part 6): numbered rows with a date blank on the right.
import sys, re, subprocess, pdfplumber
sys.path.insert(0, '/home/claude/scripts')
from gen import write_track, auto_for, pick_of, footer_fields
SRC = '/home/claude/capdl/p60-11.pdf'
pdf = pdfplumber.open(SRC)
LEVELS = [('tech', 'Technician', [60, 61]), ('senior', 'Senior', [62, 63]), ('master', 'Master', [64, 65])]
used = [60, 61, 62, 63, 64, 65]
txt = subprocess.run(['pdftotext', '-layout', '-f', '60', '-l', '65', SRC, '-'], capture_output=True, text=True).stdout.split('\f')
SKIP = re.compile(r'^(CAPP 60-11|\d+\s+CAPP|6\.\d\s|Objective|Candidate|CAP Grade|Contents|Specialty track|\s*$)')
def fix(t): return re.sub(r'\s{2,}', ' ', t).strip()
levels = []
for lid, lname, pages in LEVELS:
    secs = []; cur = None; cells = {}; fields = {}; last = None
    for pn in pages:
        pi = used.index(pn); page = pdf.pages[pn - 1]
        words = page.extract_words()
        claimed = set()
        nums = {w['text']: w for w in words if w['x0'] < 82 and re.fullmatch(r'\d+', w['text'])}
        us_lines = sorted({round(w['top']) for w in words if w['text'].startswith('___') and w['x0'] > 400})
        us_x = {round(w['top']): w['x0'] for w in words if w['text'].startswith('___') and w['x0'] > 400}
        for line in txt[pn - 60].splitlines():
            s = line.strip()
            if SKIP.match(s) or s.startswith('6.') or 'Date Complet' in s or s.startswith('Candidate'): continue
            m = re.match(r'^(\d+)\s{1,}(.*)$', s)
            if m and m.group(1) in nums:
                n, rest = m.group(1), m.group(2)
                cols = [c for c in re.split(r'\s{2,}', rest) if c and not c.startswith('__')]
                if rest.startswith('--'):
                    topic = cols[0].lstrip('- ').strip()
                    ref = ', '.join(c for c in cols[1:] if c.strip())
                    text = topic + (f' ({ref})' if ref else '')
                else:
                    text = ' '.join(cols)
                if cur is None: cur = {'name': 'Knowledge Requirements', 'items': []}; secs.append(cur)
                iid = 'i' + n; item = {'id': iid, 'text': fix(text)}
                a = auto_for(item['text'])
                if a: item['auto'] = a
                cur['items'].append(item); last = item
                top = nums[n]['top']
                nxt = min([w['top'] for w in words if w['x0'] < 82 and re.fullmatch(r'[\dA-Z][\w&]*', w['text']) and w['top'] > top + 3] + [9999])
                ul = next((u for u in us_lines if top - 3 <= u <= top + 18 and u < nxt - 2 and u not in claimed), None)
                if ul is not None: claimed.add(ul)
                y = ul if ul is not None else top
                x0 = us_x.get(ul, 505) if ul is not None else 505
                cells[iid] = [[pi, round(y - 3, 1), round(y + 11, 1), round(x0, 1), 585.0]]
                del nums[n]
            elif s.startswith('#'):
                continue
            elif re.match(r'^(Knowledge|Performance|Ancillary|Service|Summary|Complete any|CP Elements|CP Officer|Adult|Cadet|Squadron|Quality|Wing Cadet)', s) and not s.startswith('Cadet Wingman'):
                name = fix(re.split(r'\s{2,}', s)[0])
                if name.startswith('Knowledge Requirements') and cur and cur['name'] == 'Knowledge Requirements' and not cur['items']: continue
                cur = {'name': name, 'items': []}
                p = pick_of(name)
                if p: cur['pick'] = p
                secs.append(cur)
            elif last is not None and not s.startswith('_') and len(s) > 2:
                cont = fix(re.sub(r'_{3,}', '', s))
                if cont and not re.match(r'^(Publication|Section|Name \(|RATING|SENIOR|MASTER)', cont): last['text'] = fix(last['text'] + ' ' + cont)
        if pn == pages[-1]: fields = footer_fields(page, pi)
    secs = [s for s in secs if s['items']]
    levels.append({'id': lid, 'name': lname, 'sections': secs, 'pdf': {'cells': cells, 'fields': fields}})
cfg = dict(id='cp', file='p60-11', code='CP', title='Cadet Programs Officer', pub='CAPP 60-11', rev='JUN 2026')
write_track(cfg, levels, used)
if len(sys.argv) > 1:
    for l in levels:
        print('==', l['name'], l['pdf']['fields'])
        for s in l['sections']:
            print('  #', s['name'], s.get('pick', ''))
            for i in s['items']: print('    ', i['id'], ('[auto] ' if 'auto' in i else '') + i['text'][:100], l['pdf']['cells'][i['id']][0][1:4])
