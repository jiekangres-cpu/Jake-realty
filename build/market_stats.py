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
sch=dd['Dist_to_HighDemand_School_km']; mrt=dd['Walking Distance (m)']
fr=dd['Region'].isin(['CCR','RCR','CCR / RCR']); frh=dd['Tenure'].str.startswith('Freehold')|dd['Tenure'].str.contains('999|9999|956')
# side 'h' = checked against the top tenth, 'l' = checked against the bottom tenth
FAC=[('age10','Built in the last 10 years, or still under construction','h',(cy>=yy-10)|cy.isna()),
 ('floor11','11th floor or higher','h',fl>=11),
 ('mrt800','Within 800m (about a 10 minute walk) of an MRT station','h',mrt<=800),
 ('mrt500','Within 500m of an MRT station','h',mrt<=500),
 ('ccr','In the core central or rest of central region (CCR, RCR)','h',fr),
 ('free','Freehold or 999 years','h',frh),
 ('small','800 sq ft or smaller','h',dd['Area (SQFT)']<=800),
 ('school','Within 1km of a high demand primary school','h',sch<=1),
 ('old','Older than 10 years','l',cy<yy-10),
 ('lease','Leasehold of 99 years or less','l',~frh),
 ('far','More than 800m from an MRT station','l',mrt>800),
 ('ocr','In the outside central region (OCR)','l',dd['Region']=='OCR'),
 ('lowfl','Below the 6th floor','l',fl<6),
 ('big','Larger than 1,000 sq ft','l',dd['Area (SQFT)']>1000),
 ('noschool','More than 1km from a high demand primary school','l',sch>1)]
for k,l,sd,m in FAC: dd[k]=m.fillna(False).astype(int)
fac={}
for ty,mk in TYM:
    gt=dd[mk(dd)]
    for r in SCOPES:
        g=sel(gt,r).copy(); g['yr']=g['Sale Date'].dt.year; g['ym']=g['Sale Date'].dt.strftime('%Y-%m'); g['px']=g['Unit Price ($ PSF)']
        base={k:g.groupby('yr')[k].mean() for k,_,_,_ in FAC}; out_r={}
        for P in ('yr','ym'):
            q9=g.groupby(P)['px'].transform(lambda s:s.quantile(.9)); q1=g.groupby(P)['px'].transform(lambda s:s.quantile(.1))
            for sd,mask in (('h',g['px']>=q9),('l',g['px']<=q1)):
                gm=g[mask]; n=gm.groupby(P).size()
                for i,(k,lab,fs,_) in enumerate(FAC):
                    if fs!=sd: continue
                    sub=gm[gm[k]==1]; c=sub.groupby(P).size(); md=sub.groupby(P)['px'].median()
                    for per in c.index:
                        pct=c[per]/n[per]; yv=per if P=='yr' else int(per[:4])
                        if n[per]>=MIN_N and pct>.6 and base[k].get(yv,0)<.97:
                            out_r.setdefault(str(per),{'t':[],'b':[]})['t' if sd=='h' else 'b'].append([i,int(round(pct*100)),int(round(md[per]))])
        fac.setdefault(ty,{})[r]=out_r
out={'year':Y,'to':last.strftime('%-d %b'),'years':{str(k):v for k,v in years.items()},'psf':psf,'yearly':yearly,'from':2017,'facs':[[k,l,sd] for k,l,sd,m in FAC],'fac':fac}
open("public/market-stats.js","w").write("window.MSTATS="+json.dumps(out,separators=(',',':'))+";\n")
print(sorted(years), yearly['all']['All'][-2:])
