# Generic checklist-page parser: rows between horizontal rules -> requirement items with positions.
import pdfplumber, sys, json, re
FOOT = re.compile(r"^(Candidate|Member.?s Name|Name[: _]|CAP Grade|Mentor.?s Signature|Unit Commander|Commander.?s Signature|_{6,})", re.I)
HEAD = re.compile(r"(Initials|Date Completed|Reviewer|OJT|Mentor or PDO)", re.I)
def is_bold(l): return any(k in l['chars'][0]['fontname'] for k in ('Bold','Black','Heavy'))
def parse_page(p):
  words=p.extract_words()
  lines=p.extract_text_lines()
  H=sorted(set(round(r['top'],1) for r in p.rects+p.lines if abs(r['top']-r['bottom'])<2 and (r['x1']-r['x0'])>100))
  V=sorted(set(round(r['x0'],1) for r in p.rects+p.lines if abs(r['x0']-r['x1'])<2 and (r['bottom']-r['top'])>8))
  # initials column: x of header word containing Initials/Date on the right half
  hw=[w for w in words if w['x0']>p.width*0.55 and re.match(r'(Initials|Date|OJT|Reviewer|Mentor|Signature)',w['text'])]
  if hw:
    t0=min(w['top'] for w in hw); hw=[w for w in hw if w['top']<=t0+30]
  col = min([w['x0'] for w in hw]) if hw else None
  inner=[v for v in V if p.width*0.5<v<p.width-40]
  if inner: col = max(inner) if col is None else min([v for v in inner if v<=col+30] or [col])
  head_bottom = max([w['bottom'] for w in hw] or [0])
  foot = min([l['top'] for l in lines if FOOT.match(l['text'].strip()) and l['top']>head_bottom] or [p.height-60])
  body=[l for l in lines if l['top']>head_bottom-1 and l['bottom']<=foot+1 and (col is None or l['x0']<col-5)]
  return dict(H=[h for h in H if head_bottom-14<=h<=foot+12], col=col, body=body, foot=foot, head=head_bottom, page=p)
def items_from(info):
  H=info['H']; out=[]
  if len(H)>=4:
    for a,b in zip(H,H[1:]):
      ls=[l for l in info['body'] if l['top']>=a-2 and l['bottom']<=b+2]
      if not ls: continue
      t=' '.join(l['text'].strip() for l in ls); t=re.sub(r'\s+',' ',t).strip()
      out.append(dict(text=t, top=a, bot=b, bold=all(is_bold(l) for l in ls), x0=min(l['x0'] for l in ls)))
  else:
    cur=None
    for l in info['body']:
      txt=l['text'].strip()
      start = cur is None or is_bold(l) or re.match(r'^([•\-▪o]|\d+[\.\)]|[a-z][\.\)]|\(\w\))\s', txt) or l['x0']<cur['x0']-2
      if start:
        if cur: out.append(cur)
        cur=dict(text=txt, top=l['top']-2, bot=l['bottom']+2, bold=is_bold(l), x0=l['x0'])
      else:
        cur['text']+=' '+txt; cur['bot']=l['bottom']+2
    if cur: out.append(cur)
  return out
if __name__=='__main__':
  pdf=pdfplumber.open(sys.argv[1])
  for pn in [int(x) for x in sys.argv[2].split(',')]:
    info=parse_page(pdf.pages[pn-1])
    print(f"--- p{pn} col={info['col']} H={len(info['H'])} head={info['head']:.0f} foot={info['foot']:.0f}")
    for it in items_from(info):
      print(f"{'B' if it['bold'] else ' '} {it['top']:5.0f}-{it['bot']:5.0f} x{it['x0']:3.0f} {it['text'][:150]}")
