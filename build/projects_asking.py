"""Builds public/pj-ask.js: asking psf spread per project and bedroom for the candlestick on the project chart.
Same week, filters and duplicate rule as build/projects_data.py and compare_asking_vs_transacted.py
(psf 500-8000, size 250+ sqft, same project/price/size/beds/baths counted once).
Each entry: [listings, low, 25th pct, median, 75th pct, high]. Run after projects_series.py."""
import json, re, pandas as pd, numpy as np
src=open("build/projects_data.py").read()
ROOT=re.search(r'ROOT="(.*?)"',src).group(1); WEEK=re.search(r'WEEK="(.*?)"',src).group(1); ASOF=re.search(r'ASOF="(.*?)"',src).group(1)
stamp=WEEK.rstrip('/').split()[-1]
L=pd.read_excel(ROOT+WEEK+f"propertyguru_listings_TOP_only_{stamp}.xlsx",sheet_name="Listings")
L['psf']=L['Asking price (S$)']/L['Size (sqft)']
L=L[(L.psf>=500)&(L.psf<=8000)&(L['Size (sqft)']>=250)]
U=L.drop_duplicates(['Project','Asking price (S$)','Size (sqft)','Bedrooms','Bathrooms']).copy()
nk=lambda s:re.sub(r'[^A-Z0-9]','',str(s).upper())
U['nk']=U.Project.map(nk); U['b']=pd.to_numeric(U.Bedrooms,errors='coerce').clip(upper=5)
js=open("public/projects-data.js").read(); P=json.loads(js[len("window.PROJECTS="):].rstrip().rstrip(';'))
rows=json.loads(open("public/projects-rows.js").read()[len("window.PROJECTS.rows="):].rstrip().rstrip(';'))
ci={k:i for i,k in enumerate(P['cols'])}
slug={nk(r[ci['name']]):r[ci['slug']] for r in rows if r[ci['slug']]}   # every project with a chart (the 5-sale rule only applies to the gap figure)
def st(v): q=np.percentile(v,[0,25,50,75,100]); return [int(len(v))]+[int(round(x)) for x in q]
out={}
for k,g in U.groupby('nk'):
    s=slug.get(k)
    if not s: continue
    e={'0':st(g.psf)}
    for b,gb in g.dropna(subset=['b']).groupby('b'): e[str(int(b))]=st(gb.psf)
    out[s]=e
open("public/pj-ask.js","w").write("window.PJASK="+json.dumps({'asof':ASOF,'p':out},separators=(',',':'))+";\n")
# check: candle median should equal the table's asking psf
chk=[(r[ci['askPsf']],out[r[ci['slug']]]['0'][3]) for r in rows if r[ci['slug']] in out and r[ci['askPsf']]]
print('projects',len(out),'of',len(slug),'with listings; median within $1 of table:',sum(abs(a-b)<=1 for a,b in chk),'of',len(chk))
