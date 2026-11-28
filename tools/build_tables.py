import sys; sys.path.insert(0,'/home/claude/scripts')
from gen import table_track, write_track
T=lambda n,p,**k: dict(id={'Technician':'tech','Senior':'senior','Master':'master'}[n], name=n, pages=p, **k)
CFGS=[
 dict(id='dp',file='p200',code='DP',title='Personnel Officer',pub='CAPP 200',rev='30 APR 2026',levels=[T('Technician',[9]),T('Senior',[13]),T('Master',[17])]),
 dict(id='pa',file='p201',code='PA',title='Public Affairs Officer',pub='CAPP 201',rev='18 JAN 2024',levels=[T('Technician',[6]),T('Senior',[8,9]),T('Master',[11])]),
 dict(id='fm',file='p202',code='FM',title='Financial Management',pub='CAPP 202',rev='22 JUN 2012',levels=[T('Technician',[10]),T('Senior',[13]),T('Master',[17,18],ov={18:dict(head=70,foot=205,col=463.3)})]),
 dict(id='da',file='p205',code='DA',title='Administration',pub='CAPP 205',rev='NOV 2015',levels=[T('Technician',[10]),T('Senior',[11]),T('Master',[12])]),
 dict(id='lg',file='p206',code='LG',title='Logistics Officer',pub='CAPP 206',rev='18 APR 2013',levels=[T('Technician',[10]),T('Senior',[13]),T('Master',[16])]),
 dict(id='dov',file='p212',code='DOV',title='Standardization/Evaluation Officer',pub='CAPP 212',rev='4 DEC 2017',levels=[T('Technician',[10]),T('Senior',[13]),T('Master',[16])]),
 dict(id='dc',file='p214',fixraw={r'^CUL rating date':'Be rated as a Communications Unit Leader (CUL) — CUL rating date'},code='DC',title='Communications Officer',pub='CAPP 214',rev='6 APR 2016',drop=[r'^OJT Supervisor',r'^Unit Commander'],levels=[T('Technician',[9]),T('Senior',[12]),T('Master',[15],ov={15:dict(head=165,foot=600,col=466.9)})]),
 dict(id='ja',file='p219',code='JA',title='Legal Officer',pub='CAPP 219',rev='15 JUL 2015',x1=545,notheader=[r'National Legal Officer'],fixraw={r'^Attend the National Legal':'Attend the National Legal Officer’s College (the Chief of the Legal Officer’s Corps approval will be received through the online specialty track module in eServices)'},drop=[r'^\(The Chief'],levels=[T('Technician',[7]),T('Senior',[9],ov={9:dict(head=505,foot=610,col=341.8)}),T('Master',[10],ov={10:dict(head=563,foot=640,col=391)})]),
 dict(id='ho',file='p40-110',code='HO',title='Historian',pub='CAPP 40-110',rev='1 FEB 2021',x1=552,levels=[T('Technician',[7,8],ov={8:dict(head=70,foot=200,col=415)}),T('Senior',[11,12],ov={11:dict(head=104,foot=700,col=477),12:dict(head=60,foot=70,col=477)}),T('Master',[16,17],ov={17:dict(head=70,foot=215,col=415)})]),
 dict(id='et',file='p40-40',code='ET',title='Education and Training Officer',pub='CAPP 40-40',rev='26 APR 2021',levels=[T('Technician',[12],ov={12:dict(head=160,foot=440,col=407.5)}),T('Senior',[13]),T('Master',[14])]),
 dict(id='ae',file='p50-2',code='AE',title='Aerospace Education Officer',pub='CAPP 50-2',rev='AUG 2018',levels=[T('Technician',[9],first='Knowledge'),T('Senior',[13],first='Knowledge'),T('Master',[17],first='Knowledge')]),
 dict(id='es',file='p70-3',code='ES',title='Emergency Services Officer',pub='CAPP 70-3',rev='17 OCT 2025',levels=[T('Technician',[10]),T('Senior',[13]),T('Master',[16])]),
 dict(id='hc',file='p40-80',code='HC',title='Chaplain',pub='CAPP 40-80',rev='30 APR 2026',drop=[r'^for the',r'^Ch _',r'^rating\.',r'^reason, Civ'],levels=[T('Technician',[12]),T('Senior',[13]),T('Master',[14])]),
 dict(id='cdi',file='p40-80',code='CDI',title='Character Development Instructor',pub='CAPP 40-80',rev='30 APR 2026',drop=[r'^for the',r'^Ch _',r'^rating\.',r'^reason, Civ'],levels=[T('Technician',[31]),T('Senior',[32]),T('Master',[33])]),
]
only=sys.argv[1:]
for c in CFGS:
  if only and c['id'] not in only: continue
  lv,used=table_track(c); write_track(c,lv,used)
  if only:
    for l in lv:
      print(' ==',l['name'],'fields',l['pdf']['fields'])
      for s in l['sections']:
        print('   #',s['name'],s.get('pick',''))
        for i in s['items']: print('     ',i['id'],('[auto] ' if 'auto' in i else '')+i['text'][:105])
