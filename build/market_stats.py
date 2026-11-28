"""Market-wide stats for the top of projects.html. Writes public/market-stats.js (window.MSTATS).
Private condo + apartment transactions (ECs and landed left out), year to date, by calendar year since 2017 (current year to the last sale date).
Run weekly with the other project scripts, after the master parquet is refreshed."""
import json, pandas as pd
ROOT="/Volumes/Crucial SSD/Claude AI/data/"
d=pd.read_parquet(ROOT+"Transactions-data/Mirror/Total Transactions.parquet",columns=['Sale Date','Type of Sale','Property Type','Planning Region','Unit Price ($ PSF)'])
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
# monthly psf by region for each year and sale type: [bottom end (10th pct), median, top end (90th pct), sales]; null under MIN_N sales
MIN_N=8
dd=d[d['Unit Price ($ PSF)'].notna()&(d['Unit Price ($ PSF)']>0)]
psf={}
for y in range(2017,Y+1):
    gy=dd[dd['Sale Date'].dt.year==y]
    for ty,mask in (('all',gy['n']|~gy['n']),('open',~gy['n']),('new',gy['n'])):
        gt=gy[mask]; res={}
        for r in ORDER:
            gr=gt[gt['r']==r]; arr=[]
            for m in range(1,13):
                v=gr[gr['Sale Date'].dt.month==m]['Unit Price ($ PSF)']
                arr.append([int(round(v.quantile(.1))),int(round(v.median())),int(round(v.quantile(.9))),len(v)] if len(v)>=MIN_N else None)
            res[r]=arr
        psf.setdefault(str(y),{})[ty]=res
# yearly psf (same shape) for the default 2017-to-now view
yearly={}
for ty,mask in (('all',dd['n']|~dd['n']),('open',~dd['n']),('new',dd['n'])):
    gt=dd[mask]; res={}
    for r in ORDER:
        gr=gt[gt['r']==r]; arr=[]
        for y in range(2017,Y+1):
            v=gr[gr['Sale Date'].dt.year==y]['Unit Price ($ PSF)']
            arr.append([int(round(v.quantile(.1))),int(round(v.median())),int(round(v.quantile(.9))),len(v)] if len(v)>=MIN_N else None)
        res[r]=arr
    yearly[ty]=res
out={'year':Y,'to':last.strftime('%-d %b'),'years':{str(k):v for k,v in years.items()},'psf':psf,'yearly':yearly,'from':2017}
open("public/market-stats.js","w").write("window.MSTATS="+json.dumps(out,separators=(',',':'))+";\n")
print(sorted(years), yearly['all']['Central'])
