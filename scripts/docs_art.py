from pathlib import Path
out=Path('docs/art')
out.mkdir(exist_ok=True)
def rect(x,y,w,h,color,r=0):
 return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{color}"/>'
def text(x,y,val,color='#f4f4fa',size=20,anchor='middle'):
 return f'<text x="{x}" y="{y}" text-anchor="{anchor}" fill="{color}" font-family="Segoe UI,DejaVu Sans,sans-serif" font-size="{size}" font-weight="700">{val}</text>'
def path(d,color):
 return f'<path d="{d}" fill="{color}"/>'
def save(name,w,h,content):
 (out/(name+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'+content+'</svg>\n',encoding='utf8')
bg='#101118'
ink='#18131a'
red='#ff625d'
white='#f7f6ff'
purple='#b9b6ff'
green='#80e9c1'
gold='#ffd47e'
blue='#87caff'
pink='#f9a8d4'
for lang,labels in [('en',['Install for Windows','Portable ZIP','User guide']),('fr',['Installer sur Windows','ZIP portable','Guide'])]:
 for i,(name,w,title) in enumerate(zip(['setup','zip','guide'],[340,232,208],labels)):
  c=[ink,gold,purple][i]
  glyph=[path('M14 2h6v14h8v4h-4v4h-4v4h-6v-4h-4v-4H6v-4h8zM2 27h4v5h22v-5h4v9H2z',c),
    path('M3 4h28v7H3zM5 13h24v20H5z',c)+path('M15 4h4v4h-4zm4 4h4v4h-4zm-4 4h4v4h-4zm4 4h4v4h-4zm-4 4h4v4h-4zm-2 5h8v5h-8z',bg),
    path('M0 5h13v2h3v25h-3v-2H0zm34 0H21v2h-3v25h3v-2h13z',c)+path('M3 11h9v3H3zm19 0h9v3h-9zM3 17h7v3H3zm19 0h8v3h-8z',bg)][i]
  save(name+'-'+lang,w,72,rect(0,0,w,72,'#9e343e' if not i else '#424458',12)+rect(0,0,w,67,red if not i else bg,12)+'<g transform="translate(20 15)">'+glyph+'</g>'+text(68,41,title,ink if not i else white,21,'start'))
def arrow(c):
 return path('M117 49h30V39h5v5h5v5h5v5h-5v5h-5v5h-5V54h-30z',c)
def wave(x,y,c,vals):
 return ''.join(rect(x+6*j,y-n,4,2*n,c,1) for j,n in enumerate(vals))
def frame(x,y,c):
 return rect(x,y,70,48,c,4)+path(f'M{x+4} {y+39}l19 -22 11 12 9 -8 22 18z',bg)+rect(x+47,y+7,8,8,bg)
def tile(k,c,art,example):
 save(k,280,134,rect(0,0,280,134,bg,12)+art+text(140,114,example,c,17))
tile('convert',blue,frame(31,28,blue)+arrow(white)+wave(181,52,blue,[4,8,14,9,16,28,21,11,7,17,13,7]),'MP4 → MP3')
tile('compress',green,rect(40,21,62,62,green,4)+arrow(white)+rect(190,34,36,36,green,4)+path('M47 28h30v4H47zm0 9h20v4H47zm150 4h19v4h-19z',bg),'80 MB → 20 MB')
tile('trim',red,''.join(rect(27+i*29,34,25,38,red if i in [2,3] else '#b6bacf',3) for i in range(8))+path('M82 25h6v56h-6zm58 0h6v56h-6z',white)+path('M96 42h5v5h5v5h-5v5h-5zm36 0h-5v5h-5v5h5v5h5z',bg),'00:02 – 00:04  ✕')
tile('gif',gold,frame(77,16,'#986643')+frame(96,27,'#d88e49')+frame(115,38,gold)+path('M195 24h22v26h-5V29h-17v6h-5V20h5zM67 77H45V51h5v21h17v-6h5v15h-5z',gold),'3 s  ·  15 fps  ·  GIF')
tile('transcribe',purple,wave(30,51,purple,[3,12,6,15,23,20,11,6,18,10,14,4])+arrow(white)+''.join(rect(183,33+i*12,n,5,purple,1) for i,n in enumerate([63,47,59,36])),'WAV → TXT / SRT')
tile('split',pink,wave(26,53,pink,[5,15,12,23,15,8,19,13,7,14,19,6])+path('M107 50h25V28h29v5h-24v38h24v5h-29V55h-25z',white)+wave(172,31,pink,[4,7,14,6,8,3,6,11,9,4,12,4])+wave(172,73,blue,[6,14,5,9,3,5,9,3,14,10,7,4]),'L + R   /   L − R')

