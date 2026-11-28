# Command Specialty Track (CAPP 40-35, Attachments 1-3): mentor date/initial column on the LEFT of each requirement.
import sys, re, pdfplumber
sys.path.insert(0, '/home/claude/scripts')
from gen import write_track, auto_for, footer_fields, clean
SRC = '/home/claude/capdl/p40-35.pdf'
pdf = pdfplumber.open(SRC)
LEVELS = [('tech', 'Technician', [12, 13]), ('senior', 'Senior', [14, 15]), ('master', 'Master', [16, 17])]
used = [12, 13, 14, 15, 16, 17]
levels = []
for lid, lname, pages in LEVELS:
    secs = []; cur = None; cells = {}; fields = {}; n = 0; last = None; stop = False
    for pn in pages:
        if stop: break
        pi = used.index(pn); page = pdf.pages[pn - 1]
        for l in page.extract_text_lines():
            t = l['text'].strip(); bold = 'Bold' in l['chars'][0]['fontname']
            if l['top'] < 60 or re.match(r'^\d+$', t) or t.startswith(('Attachment', 'Member Information', 'Name:', 'CAPID:', 'https://')): continue
            if t.startswith('Mentor’s Comments') or t.startswith("Mentor's Comments"): stop = True; break
            if bold and re.match(r'^(Service|Training|Activities|Knowledge) Requirements', t):
                cur = {'name': t.split(':')[0].strip(), 'items': []}; secs.append(cur); last = None; continue
            if cur is None: continue
            if l['x0'] >= 84:                      # a new requirement (text starts right of the mentor column)
                n += 1; iid = 'i%d' % n
                item = {'id': iid, 'text': clean(t)}
                a = auto_for(item['text'])
                if a: item['auto'] = a
                cur['items'].append(item); last = item
                cells[iid] = [[pi, round(l['top'] - 11, 1), round(l['top'] + 7, 1), 57.0, 118.0]]
            elif last is not None:
                last['text'] = clean(last['text'] + ' ' + t)
        if pn == pages[0]: fields = footer_fields(page, pi)
    levels.append({'id': lid, 'name': lname, 'sections': [s for s in secs if s['items']], 'pdf': {'cells': cells, 'fields': fields}})
cfg = dict(id='cc', file='p40-35', code='CMD', title='Command', pub='CAPP 40-35', rev='29 JUN 2026',
           prereq='Training in the Command Specialty Track formally begins once you complete Level III of the Education and Training Program.')
write_track(cfg, levels, used)
if len(sys.argv) > 1:
    for l in levels:
        print('==', l['name'], l['pdf']['fields'])
        for s in l['sections']:
            print('  #', s['name'])
            for i in s['items']: print('    ', i['id'], ('[auto] ' if 'auto' in i else '') + i['text'][:110], l['pdf']['cells'][i['id']][0])
