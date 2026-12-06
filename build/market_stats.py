"""Market-wide stats for the top of projects.html. Writes public/market-stats.js (window.MSTATS).
Private condo + apartment transactions (ECs and landed left out), year to date, by calendar year since 2017 (current year to the last sale date).
Run weekly with the other project scripts, after the master parquet is refreshed."""
import json, os, sys, numpy as np, pandas as pd, statsmodels.api as sm
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from segments import segments, dist_label, DISTRICT_NAMES
ROOT="/Volumes/Crucial SSD/Claude AI/data/"
d=pd.read_parquet(ROOT+"Transactions-data/Mirror/Total Transactions.parquet",columns=['Purchaser Address Indicator','Planning Area','Project Name','Sale Date','Type of Sale','Property Type','Planning Region','Unit Price ($ PSF)','Area (SQFT)','Tenure','Completion Date','Address','Region','Postal District'])
d=d[d['Property Type'].isin(['Condominium','Apartment'])&d['Type of Sale'].isin(['New Sale','Resale','Sub Sale'])]
last=d['Sale Date'].max(); Y=last.year
fk=pd.read_excel(ROOT+"Fact_Table__Projects_with_MRT_distance_with_PSchool.xlsx",usecols=['Project Name','Walking Distance (m)','Dist_to_HighDemand_School_km','Latitude','Longitude']).drop_duplicates('Project Name')
d=d.assign(n=(d['Type of Sale']=='New Sale'),seg=segments(d,fk),dist=dist_label(d['Postal District']),ten=np.where(d['Tenure'].astype(str).str.contains('Freehold|999|956',case=False),'f','l'))  # freehold includes 999-year leases, as in the project table
SEGS=['CCR','RCR','OCR']; DISTS=['D%02d'%i for i in range(1,29)]
SCOPES=['All']+SEGS+DISTS
TENS=(('all',''),('f','_f'),('l','_l'))   # tenure filter -> key suffix
years={}
for y in range(2017,Y+1):   # full calendar years, current year to the last sale date
    g=d[(d['Sale Date']>=f'{y}-01-01')&(d['Sale Date']<=(last if y==Y else pd.Timestamp(f'{y}-12-31')))]
    def blk(col,order):
        rg=g.groupby(col).agg(t=('n','size'),n=('n','sum'))
        return [[k,int(rg.loc[k,'n']),int(rg.loc[k,'t']-rg.loc[k,'n'])] for k in order if k in rg.index]
    years[y]={'new':int(g['n'].sum()),'resale':int((g['Type of Sale']=='Resale').sum()),'sub':int((g['Type of Sale']=='Sub Sale').sum()),'region':blk('seg',SEGS),'dist':blk('dist',DISTS)}
# price ranges: [bottom end (10th pct), median, top end (90th pct), sales]; percentiles null under MIN_N sales (count is always kept for the volume bars)
MIN_N=8
dd=d[d['Unit Price ($ PSF)'].notna()&(d['Unit Price ($ PSF)']>0)].copy()
def sel(g,r): return g if r=='All' else (g[g['seg']==r] if r in SEGS else g[g['dist']==r])
TYM=(('all',lambda g:g.index==g.index),('open',lambda g:~g['n']),('new',lambda g:g['n']))
# what the top tenth (sales at or above that year's 90th percentile in the chosen scope) have in common
fk=pd.read_excel(ROOT+"Fact_Table__Projects_with_MRT_distance_with_PSchool.xlsx",usecols=['Project Name','Walking Distance (m)','Latitude','Longitude']).drop_duplicates('Project Name')
# popular school within 1km (Jake, 2026-12-06): school oversubscribed in P1 Phase 2A or 2B in the exercise the year before the sale
# (what the buyer could see). Straight-line distance from the project's fact-table point. Data: data/_scripts/p1_brand_schools.py
P1=pd.read_csv(ROOT+"_cache/p1_popular_schools.csv"); P1=P1[P1['popular']]; fg=fk.dropna(subset=['Latitude']); sch_rows=[]
for y_,s_ in P1.groupby('year'):
    la,lo,sla,slo=[np.radians(a) for a in (fg['Latitude'].values[:,None],fg['Longitude'].values[:,None],s_['lat'].values[None],s_['lon'].values[None])]
    dkm=2*6371*np.arcsin(np.sqrt(np.sin((sla-la)/2)**2+np.cos(la)*np.cos(sla)*np.sin((slo-lo)/2)**2))
    sch_rows.append(pd.DataFrame({'Project Name':fg['Project Name'].values,'p1y':y_,'pop1km':(dkm<=1).any(1)}))
dd=dd.merge(fk[['Project Name','Walking Distance (m)']],on='Project Name',how='left').reset_index(drop=True)
dd['p1y']=dd['Sale Date'].dt.year-1
dd=dd.merge(pd.concat(sch_rows),on=['Project Name','p1y'],how='left').reset_index(drop=True)
fl=dd['Address'].str.extract(r'#(\d+)-')[0].astype(float)
cy=pd.to_numeric(dd['Completion Date'],errors='coerce'); yy=dd['Sale Date'].dt.year
stt=pd.to_numeric(dd['Tenure'].str.extract(r'from \d+/\d+/(\d{4})')[0],errors='coerce'); trm=pd.to_numeric(dd['Tenure'].str.extract(r'(\d+) yrs')[0],errors='coerce'); rem=trm-(yy-stt)
pm=dd.groupby('Planning Area')['Unit Price ($ PSF)'].agg(['median','size']); pm=pm[pm['size']>=200]; LOWPA=list(pm[pm['median']<=pm['median'].quantile(.3)].index); print('low-priced areas:',sorted(LOWPA))
sch=dd['pop1km'].fillna(False).astype(bool); mrt=dd['Walking Distance (m)']
fr=dd['seg'].isin(['CCR','RCR']); frh=dd['Tenure'].str.startswith('Freehold')|dd['Tenure'].str.contains('999|9999|956')
# side 'h' = checked against the top tenth, 'l' = checked against the bottom tenth
FAC=[('age310','3 to 10 yrs old','h',(cy<yy-3)&(cy>=yy-10)),
 ('age3','Under 3 yrs old','h',(cy>=yy-3)|cy.isna()),
 ('floor11','11th floor or higher','h',fl>=11),
 ('mrt500','Within 500m of MRT','h',mrt<=500),
 ('ccr','CCR','h',dd['seg']=='CCR'),
 ('rcr','RCR','h',dd['seg']=='RCR'),   # vs OCR; RCR skips the top-end test so it always sits beside CCR (Jake, 2026-12-05)
 ('free','Freehold or 999 yrs','h',frh),
 ('small','800 sq ft or less','h',dd['Area (SQFT)']<=800),
 ('school','Within 1km of popular school','h',sch)]
for k,l,sd,m in FAC: dd[k]=m.fillna(False).astype(int)
dd['age']=(yy-cy).clip(lower=0).fillna(0)  # building age at sale in years; projects not yet completed count as 0
# one file per scope and tenure: mk/f-<key>.json (top-tenth traits)
# Trait rule (2026-12-05): a trait shows when the top tenth (at or above the 90th percentile) has it at least LIFT times as often as all sales
# in that period, and its premium is positive and clear (t >= 2). Premium = one regression per year on log psf with all traits plus a
# new-sale flag, so each trait is priced with the others held the same. Areas with under MIN_REG sales that year use the whole-market model
# (same tenure and sale type). Entry per trait: [k, % of top tenth, median + premium $ (where the dot sits), % of all sales, premium %].
LIFT=1.2; MIN_REG=300
def reg(g):
    Z=g[FK].astype(float).assign(newsale=g['n'].astype(float)); Z=Z.loc[:,Z.std()>0]
    m=sm.OLS(np.log(g['px'].values),sm.add_constant(Z,has_constant='add')).fit(cov_type='HC1')
    return {k:(float(np.exp(m.params[k])-1),float(m.tvalues[k])) for k in Z.columns}
REG={}
os.makedirs('public/mk',exist_ok=True)
for f_ in os.listdir('public/mk'): os.remove('public/mk/'+f_)
dd['yr']=dd['Sale Date'].dt.year; dd['mo']=dd['Sale Date'].dt.month; dd['ym']=dd['Sale Date'].dt.strftime('%Y-%m'); dd['px']=dd['Unit Price ($ PSF)']
psf={str(y):{t[0]:{} for t in TYM} for y in range(2017,Y+1)}; yearly={t[0]:{} for t in TYM}
def cells(g,keys,n_):
    """[p10, median, p90, n] per group; percentiles null under MIN_N"""
    gb=g.groupby(keys)['px']; q=gb.quantile([.1,.5,.9]).unstack(); n=gb.size(); out={}
    for k in n.index:
        out[k]=[int(round(q.loc[k,.1])),int(round(q.loc[k,.5])),int(round(q.loc[k,.9])),int(n[k])] if n[k]>=MIN_N else [None,None,None,int(n[k])]
    return out
FK=[f[0] for f in FAC]; nF=len(FK); tot=0
for tk,suf in TENS:
    dt=dd if tk=='all' else dd[dd['ten']==tk]
    for r in SCOPES:
        key=r+suf; fac={}
        for ty,mk in TYM:
            gt=dt[mk(dt)]; g=sel(gt,r)
            mo=cells(g,['yr','mo'],12) if len(g) else {}; yo=cells(g,'yr',1) if len(g) else {}
            for y in range(2017,Y+1): psf[str(y)][ty][key]=[mo.get((y,m),[None,None,None,0]) for m in range(1,13)]
            yearly[ty][key]=[yo.get(y,[None,None,None,0]) for y in range(2017,Y+1)]
            out_r={}
            if len(g):
                base={k:g.groupby('yr')[k].mean() for k in FK}
                co={}
                for y_,gy in g.groupby('yr'):
                    if len(gy)>=MIN_REG: co[y_]=reg(gy)
                    elif (tk,ty,y_) in REG: co[y_]=REG[(tk,ty,y_)]
                    if r=='All' and y_ in co: REG[(tk,ty,y_)]=co[y_]
                    if y_ in co and 'newsale' in co[y_]: out_r.setdefault(str(y_),{'t':[],'b':[]})['ns']=round(co[y_]['newsale'][0]*100,1)
                for P in ('yr','ym'):
                    gb=g.groupby(P)['px']; q9=gb.transform(lambda s:s.quantile(.9)); q1=gb.transform(lambda s:s.quantile(.1)); q4=gb.transform(lambda s:s.quantile(.4)); q6=gb.transform(lambda s:s.quantile(.6)); nn=g.groupby(P).size()
                    for nm_,mk_ in ((0,g['px']<=q1),(1,(g['px']>=q4)&(g['px']<=q6)),(2,g['px']>=q9)):
                        am=g[mk_].groupby(P)['age'].median()
                        for per in am.index:
                            if nn[per]>=MIN_N: out_r.setdefault(str(per),{'t':[],'b':[]}).setdefault('a',[0,0,0])[nm_]=round(float(am[per]),1)
                    gm=g[g['px']>=q9]; n=gm.groupby(P).size(); med=g.groupby(P)['px'].median()
                    for i,k in enumerate(FK):
                        c=gm[gm[k]==1].groupby(P).size(); sa=g.groupby(P)[k].mean()
                        for per in c.index:
                            pct=c[per]/n[per]; yv=per if P=='yr' else int(per[:4]); pr=co.get(yv,{}).get(k)
                            if n[per]>=MIN_N and pr and base[k].get(yv,0)<.97 and sa[per]>0 and (pct/sa[per]>=LIFT or k=='rcr') and pr[0]>0 and pr[1]>=2 and np.isfinite(pr[0]) and pr[0]<3:   # guard: a collinear trait in a small scope can blow up
                                out_r.setdefault(str(per),{'t':[],'b':[]})['t'].append([i,int(round(pct*100)),int(round(med[per]*(1+pr[0]))),int(round(sa[per]*100)),round(pr[0]*100,1)])
            fac[ty]=out_r
        sdump=json.dumps(fac,separators=(',',':')); tot+=len(sdump); open(f'public/mk/f-{key}.json','w').write(sdump)
    print(tk,'done',flush=True)
labels=[['All','All regions']]+[[k,k] for k in SEGS]+[[x,x+' '+DISTRICT_NAMES[int(x[1:])]] for x in DISTS]
out={'year':Y,'to':last.strftime('%-d %b'),'years':{str(k):v for k,v in years.items()},'psf':psf,'yearly':yearly,'from':2017,'facs':[[k,l,sd] for k,l,sd,m in FAC],'scopes':labels,'v':pd.Timestamp.now().strftime('%Y%m%d%H%M')}   # v: cache-bust for the mk/ shards
open("public/market-stats.js","w").write("window.MSTATS="+json.dumps(out,separators=(',',':'))+";\n")
print(sorted(years), yearly['all']['All'][-2:], 'shards bytes',tot)
