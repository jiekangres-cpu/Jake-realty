"""Market-wide stats for the top of projects.html. Writes public/market-stats.js (window.MSTATS).
Private condo + apartment transactions (ECs and landed left out), year to date, by calendar year since 2017 (current year to the last sale date).
Run weekly with the other project scripts, after the master parquet is refreshed."""
import json, pandas as pd
ROOT="/Volumes/Crucial SSD/Claude AI/data/"
d=pd.read_parquet(ROOT+"Transactions-data/Mirror/Total Transactions.parquet",columns=['Project Name','Sale Date','Type of Sale','Property Type','Planning Region','Unit Price ($ PSF)','Area (SQFT)','Tenure','Completion Date','Address','Region'])
d=d[d['Property Type'].isin(['Condominium','Apartment'])&d['Type of Sale'].isin(['New Sale','Resale','Sub Sale'])]
last=d['Sale Date'].max(); Y=last.year
d=d.assign(r=d['Planning Region'].astype(str).str.replace(' Region','',regex=False).str.replace('North East','North-East',regex=False),n=(d['Type of Sale']=='New Sale'))
ORDER=['Central','West','East','North-East','North']
years={}
for y in range(2017,Y+1):   # full calendar years, current year to the last sale date
    g=d[(d['Sale Date']>=f'{y}-01-01')&(d['Sale Date']<=(last if y==Y else pd.Timestamp(f'{y}-12-31')))]
    rg=g.groupby('r').agg(t=('n','size'),n=('n','sum'))
    years[y]={'new':int(g['n'].sum()),'resale':int((g['Type of Sale']=='Resale').sum()),'sub':int((g['Type of Sale']=='Sub Sale').sum()),
      'region':[[k,int(rg.loc[k,'n']),int(rg.loc[k,'t']-rg.loc[k,'n'])] for k in ORDER if k in rg.index]}
# price ranges: [bottom end (10th pct), median, top end (90th pct), sales]; percentiles null under MIN_N sales (count is always kept for the volume bars)
MIN_N=8
dd=d[d['Unit Price ($ PSF)'].notna()&(d['Unit Price ($ PSF)']>0)].copy()
SCOPES=['All']+ORDER
def sel(g,r): return g if r=='All' else g[g['r']==r]
def cell(v): return [int(round(v.quantile(.1))),int(round(v.median())),int(round(v.quantile(.9))),len(v)] if len(v)>=MIN_N else [None,None,None,len(v)]
TYM=(('all',lambda g:g.index==g.index),('open',lambda g:~g['n']),('new',lambda g:g['n']))
psf={}
for y in range(2017,Y+1):
    gy=dd[dd['Sale Date'].dt.year==y]
    for ty,mk in TYM:
        gt=gy[mk(gy)]
        psf.setdefault(str(y),{})[ty]={r:[cell(sel(gt,r)[sel(gt,r)['Sale Date'].dt.month==m]['Unit Price ($ PSF)']) for m in range(1,13)] for r in SCOPES}
yearly={}
for ty,mk in TYM:
    gt=dd[mk(dd)]
    yearly[ty]={r:[cell(sel(gt,r)[sel(gt,r)['Sale Date'].dt.year==y]['Unit Price ($ PSF)']) for y in range(2017,Y+1)] for r in SCOPES}
# what the top tenth (sales at or above that year's 90th percentile in the chosen scope) have in common
fk=pd.read_excel(ROOT+"Fact_Table__Projects_with_MRT_distance_with_PSchool.xlsx",usecols=['Project Name','Walking Distance (m)','Dist_to_HighDemand_School_km']).drop_duplicates('Project Name')
dd=dd.merge(fk,on='Project Name',how='left').reset_index(drop=True)
fl=dd['Address'].str.extract(r'#(\d+)-')[0].astype(float)
cy=pd.to_numeric(dd['Completion Date'],errors='coerce'); yy=dd['Sale Date'].dt.year
FAC=[('new','New sale (bought from the developer)',dd['Type of Sale']=='New Sale'),
 ('age10','Built in the last 10 years, or still under construction',(cy>=yy-10)|cy.isna()),
 ('floor11','11th floor or higher',fl>=11),
 ('mrt800','Within 800m (about a 10 minute walk) of an MRT station',dd['Walking Distance (m)']<=800),
 ('mrt500','Within 500m of an MRT station',dd['Walking Distance (m)']<=500),
 ('ccr','In the core central or rest of central region (CCR, RCR)',dd['Region'].isin(['CCR','RCR','CCR / RCR'])),
 ('free','Freehold or 999 years',dd['Tenure'].str.startswith('Freehold')|dd['Tenure'].str.contains('999|9999|956')),
 ('small','800 sq ft or smaller',dd['Area (SQFT)']<=800),
 ('school','Within 1km of a high demand primary school',dd['Dist_to_HighDemand_School_km']<=1)]
for k,l,m in FAC: dd[k]=m.fillna(False).astype(int)
KS=[f[0] for f in FAC]
fac={}
for ty,mk in TYM:
    gt=dd[mk(dd)]
    for r in SCOPES:
        g=sel(gt,r).copy(); g['top']=g.groupby(g['Sale Date'].dt.year)['Unit Price ($ PSF)'].transform(lambda s:s>=s.quantile(.9))
        g['yr']=g['Sale Date'].dt.year
        t=g[g['top']].groupby('yr')[KS].sum(); tn=g[g['top']].groupby('yr').size(); a=g.groupby('yr')[KS].sum(); an=g.groupby('yr').size()
        rows={}
        for y in sorted(an.index):
            rows[str(y)]=[int(tn.get(y,0))]+[int(t.loc[y,k]) if y in t.index else 0 for k in KS]+[int(an[y])]+[int(a.loc[y,k]) for k in KS]
        rows['all']=[sum(v[0] for v in rows.values())]+[sum(v[1+i] for v in rows.values()) for i in range(len(KS))]+[sum(v[1+len(KS)] for v in rows.values())]+[sum(v[2+len(KS)+i] for v in rows.values()) for i in range(len(KS))]
        fac.setdefault(ty,{})[r]=rows
out={'year':Y,'to':last.strftime('%-d %b'),'years':{str(k):v for k,v in years.items()},'psf':psf,'yearly':yearly,'from':2017,'facs':[[k,l] for k,l,m in FAC],'fac':fac}
open("public/market-stats.js","w").write("window.MSTATS="+json.dumps(out,separators=(',',':'))+";\n")
print(sorted(years), yearly['all']['All'][-2:], {k:round(fac['all']['All']['all'][1+i]/fac['all']['All']['all'][0],2) for i,k in enumerate(KS)})
