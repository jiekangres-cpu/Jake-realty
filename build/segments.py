"""Market segment (CCR / RCR / OCR) and district per transaction.
The master data labels about 30% of condo sales as spanning two segments ('RCR / OCR', 'CCR / RCR'), because URA draws the
segments by sub-zone inside a planning area. Those rows get the label of the nearest transaction with a clear label,
by postal code, limited to the two segments the row could be in. Approximate for those projects."""
import numpy as np, pandas as pd

DISTRICT_NAMES={1:'Raffles Place, Marina',2:'Tanjong Pagar',3:'Queenstown, Tiong Bahru',4:'Harbourfront, Sentosa',5:'Pasir Panjang, Clementi New Town',
 6:'High Street, Beach Road',7:'Bugis, Golden Mile',8:'Little India',9:'Orchard, River Valley',10:'Bukit Timah, Holland, Tanglin',11:'Novena, Thomson',
 12:'Balestier, Toa Payoh',13:'MacPherson, Braddell',14:'Geylang, Paya Lebar',15:'Katong, Joo Chiat',16:'Bedok, Upper East Coast',17:'Changi, Loyang',
 18:'Tampines, Pasir Ris',19:'Hougang, Punggol, Sengkang',20:'Bishan, Ang Mo Kio',21:'Upper Bukit Timah, Clementi Park',22:'Jurong',
 23:'Bukit Panjang, Choa Chu Kang',24:'Lim Chu Kang, Tengah',25:'Woodlands, Kranji',26:'Upper Thomson, Mandai',27:'Yishun, Sembawang',28:'Seletar, Yio Chu Kang'}
CAND={'CCR / RCR':('CCR','RCR'),'RCR / OCR':('RCR','OCR')}

def dist_label(s):
    n=pd.to_numeric(s,errors='coerce')
    return n.map(lambda v:'D%02d'%int(v) if pd.notna(v) else None)

def segments(d,coords):
    """d needs Region and Project Name. coords: DataFrame with Project Name, Latitude, Longitude (the projects fact table).
    Returns a Series of 'CCR'/'RCR'/'OCR' (None where it cannot be told)."""
    from scipy.spatial import cKDTree
    seg=d['Region'].where(d['Region'].isin(['CCR','RCR','OCR']))
    c=coords.drop_duplicates('Project Name').set_index('Project Name')[['Latitude','Longitude']]
    c=c[c['Latitude'].notna()&c['Longitude'].notna()]
    ps=pd.DataFrame({'p':d['Project Name'],'seg':seg}).dropna().groupby('p')['seg'].agg(lambda s:s.value_counts().index[0])
    clear=c.join(ps.rename('seg'),how='inner')
    for lab,cands in CAND.items():
        m=d['Region']==lab
        if not m.any(): continue
        ref=clear[clear['seg'].isin(cands)]; tree=cKDTree(ref[['Latitude','Longitude']].values)
        names=pd.Series(d.loc[m,'Project Name'].unique()); have=names[names.isin(c.index)]
        _,ix=tree.query(c.loc[have,['Latitude','Longitude']].values)
        mp=dict(zip(have,ref['seg'].values[ix]))
        seg=seg.where(~m,d['Project Name'].map(mp))
    return seg
