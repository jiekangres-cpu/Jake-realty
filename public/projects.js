// Projects section: asking vs sold psf for large condos. Data: projects-data.js (built by build/projects_data.py).
(function(){
const D=window.PROJECTS; if(!D) return;
const $=id=>document.getElementById(id);
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+'%';
const num=v=>v.toLocaleString('en-SG');
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};

// tiles
const tiles=[[D.projects.toLocaleString('en-SG'),'Large condos with 5+ resale sales in 2026'],
 [num(D.listings),'Current listings compared (duplicates removed)'],
 [sgn(D.median),'Median asking price vs 2026 resale psf'],
 [D.above+'%','Of projects asking above what sold this year']];
if($('pjTiles')) tiles.forEach(t=>{const d=mk('div','tile');d.append(mk('b','',t[0]),mk('span','',t[1]));$('pjTiles').append(d)});

// bar cards
if($('pjCards')){
const cards=[['By region',D.region,'Planning region'],['By tenure',D.tenure,''],['By age of the building',D.age,'']];
const max=Math.max.apply(null,cards.flatMap(c=>c[1].map(r=>r[2])));
cards.forEach(c=>{
  const card=mk('div','pjc');card.append(mk('h3','',c[0]));
  c[1].forEach(r=>{
    const row=mk('div','brow'),lab=mk('div','bl'),nm=mk('span','',r[0]),n=mk('em','',r[1]+' projects');
    lab.append(nm,n);
    const track=mk('div','bt'),fill=mk('i');fill.style.width=Math.max(4,r[2]/max*100)+'%';track.append(fill);
    row.append(lab,track,mk('b','',sgn(r[2])));card.append(row);
  });
  $('pjCards').append(card);
});

}
if(!$('pjBody')) return;
// table
const C={}; D.cols.forEach((k,i)=>C[k]=i);
let sortK='txns', dir=-1, q='', reg='', reg2='', typ='', tn='', shown=12;
const CATL={strata:'Condo or apartment',ec:'Executive condominium',landed:'Landed'};
if($('pjN')) $('pjN').textContent=num(D.rows.length);
const Y_=String((D.periods&&D.periods.length?D.periods[D.periods.length-1]:'2026').slice(0,4));
const SCOPES=(window.MSTATS&&window.MSTATS.scopes||[]).filter(s=>s[0]!=='All');
const inSc=(r,s)=>s.charAt(0)==='D'?r[C.dist]===s:r[C.region]===s;
(function(){const g1=document.createElement('optgroup'),g2=document.createElement('optgroup');g1.label='Market segment';g2.label='District';SCOPES.forEach(s=>{const o=mk('option','',s[1]);o.value=s[0];(s[0].charAt(0)==='D'?g2:g1).append(o)});$('pjRegion').append(g1,g2)})();
function rows(){
  const t=q.trim().toLowerCase();
  let a=D.rows.filter(r=>(!reg||inSc(r,reg)||(reg2&&inSc(r,reg2)))&&(!tn||(tn==='f')===(r[C.tenure]==='Freehold'))&&(!typ||r[C.cat]===typ)&&(!t||r[C.name].toLowerCase().includes(t)));
  a.sort((x,y)=>{const A=x[C[sortK]],B=y[C[sortK]];if(A==null&&B==null)return 0;if(A==null)return 1;if(B==null)return -1;return (typeof A==='string'?A.localeCompare(B):A-B)*dir||y[C.txns]-x[C.txns]});
  return a;
}
function draw(){
  const a=rows(), body=$('pjBody'); body.textContent='';
  a.slice(0,shown).forEach(r=>{
    const tr=document.createElement('tr'),td=document.createElement('td');
    if(r[C.slug]){tr.className='pick';tr.tabIndex=0;tr.onclick=()=>pickProject(r[C.slug],true);tr.onkeydown=e=>{if(e.key==='Enter')pickProject(r[C.slug],true)}}
    td.append(mk('span','pn',r[C.name]));
    const meta=[CATL[r[C.cat]],r[C.listings]?r[C.listings]+' listing'+(r[C.listings]>1?'s':''):'',[r[C.region],r[C.dist]].filter(Boolean).join(' '),r[C.tenure]==='Freehold'?'Freehold':'99-yr',r[C.age]!=null?r[C.age]+' yrs old':'',r[C.slug]?'':'No sales since 2017'].filter(Boolean).join(' · ');
    td.append(mk('small','',meta));
    const dash='–', gv=r[C.premium];
    const g=mk('td','n g '+(gv!=null&&gv<=0?'dn':''),gv!=null?sgn(gv):dash);
    const ta=mk('td','n',r[C.askPsf]?'$'+num(r[C.askPsf]):dash),tsd=mk('td','n',r[C.soldPsf]?'$'+num(r[C.soldPsf]):dash),tn=mk('td','n',num(r[C.txns]));ta.dataset.l='Asking psf';tsd.dataset.l='Sold psf';g.dataset.l='Gap';tn.dataset.l=Y_+' sales';
    tr.append(td,tn,tsd,ta,g);body.append(tr);
  });
  $('pjMore').hidden=a.length<=shown;
  $('pjMore').textContent='Show more ('+Math.min(12,a.length-shown)+' of '+(a.length-shown)+' left)';
  $('pjCount').textContent=a.length?('Showing '+Math.min(shown,a.length)+' of '+num(a.length)+' projects. Sold psf = median open market psf (resale and sub sales) in '+Y_+'. Gap = median asking psf vs sold psf, shown where the project has current listings and 5 or more open market sales; green means asking is at or below what sold.'):'No project matches that search.';
}
$('pjMore').onclick=()=>{shown+=12;draw()};
$('pjSearch').oninput=e=>{q=e.target.value;shown=12;draw()};
$('pjRegion').onchange=e=>{reg=e.target.value;if(reg2===reg)reg2='';shown=12;draw();if(window.pjSyncRegion)window.pjSyncRegion()};
if($('pjType')) $('pjType').onchange=e=>{typ=e.target.value;shown=12;draw()};
document.querySelectorAll('.pjtbl th').forEach(th=>th.onclick=()=>{
  const k=th.dataset.k; if(sortK===k) dir=-dir; else {sortK=k;dir=(k==='name'?1:-1)}
  document.querySelectorAll('.pjtbl th').forEach(x=>x.classList.toggle('on',x===th));
  th.dataset.dir=dir>0?'▲':'▼'; shown=12; draw();
});
$('pjFine').textContent='Every existing private project (en bloc and demolished ones are left out), including executive condominiums and landed estates. Asking prices: PropertyGuru for-sale listings of larger completed condos, collected '+D.asof+'; other projects show sold prices only. Sold prices: URA transactions in '+Y_+' so far. Asking prices are what sellers want, not what buyers pay, and a project’s gap moves with its unit mix, so treat it as a guide.';
draw();

const NS='http://www.w3.org/2000/svg';
const sv=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.append(e);return e};
// market stats and price chart, driven by three dropdown filters (year, region, sale type)
(function(){
  const M=window.MSTATS, box=$('pjStats'); if(!M||!box) return;
  const MIN_N=8, ys=Object.keys(M.years).sort(), CUR=String(M.year), SCL=Object.fromEntries(M.scopes), TS=()=>tn==='f'?'_f':tn==='l'?'_l':'', TT=()=>tn==='f'?', freehold':tn==='l'?', leasehold':'', FACS={}, CMBS={};
  const ld=(store,pre,key,cb)=>{ if(store[key]) return store[key]; if(!store['_'+key]){ store['_'+key]=1; fetch('mk/'+pre+'-'+key+'.json'+(M.v?'?v='+M.v:'')).then(r=>r.json()).then(j=>{store[key]=j;cb()}).catch(()=>{}) } return null };
  const SCOPEOPTS=['Market segment'].concat(M.scopes.filter(x=>x[0][0]!=='D'&&x[0]!=='All'),['District'],M.scopes.filter(x=>x[0][0]==='D'));
  let fx=null; // fx: a trait held constant; trait pairs load on first click
  let yr='all', ty='all'; // yr: 'all' or a year string; ty: all | open | new; region state is the shared `reg`
  const nw=y=>M.years[y].new, op=y=>M.years[y].resale+M.years[y].sub;
  const cnt=(n,o)=>ty==='new'?n:ty==='open'?o:n+o;
  const TL={all:'',open:' (open market)',new:' (new sales)'};
  const per=y=>y===CUR?'1 Jan to '+M.to+' '+y:'1 Jan to 31 Dec '+y;
  // filters (built once)
  const fl=mk('div','mfilters');
  const sel=(label,id,opts,onch)=>{const w=mk('label','mf');w.append(mk('span','',label));const s=document.createElement('select');s.id=id;let grp=null;opts.forEach(o=>{if(typeof o==='string'){grp=document.createElement('optgroup');grp.label=o;s.append(grp);return}const e=mk('option','',o[1]);e.value=o[0];(grp||s).append(e)});s.onchange=()=>onch(s.value);w.append(s);fl.append(w);return s};
  const sYear=sel('Year','mfYear',[['all','All years']].concat(ys.slice().reverse().map(y=>[y,y===CUR?y+' (to '+M.to+')':y])),v=>{yr=v;render()});
  const sReg=sel('Region or district','mfReg',[['','All regions']].concat(SCOPEOPTS),v=>{reg=v;shown=12;$('pjRegion').value=reg;draw();render()});
  const sReg2=sel('Compare with','mfReg2',[['','No comparison']].concat(SCOPEOPTS),v=>{reg2=v;shown=12;draw();render()});
  const sTy=sel('Sale type','mfTy',[['all','All sales'],['open','Open market only'],['new','New sales only']],v=>{ty=v;render()});
  const sTen=sel('Tenure','mfTen',[['','All tenures'],['f','Freehold (incl. 999-year)'],['l','Leasehold']],v=>{tn=v;shown=12;draw();render()});
  box.append(fl);
  const body=mk('div','mbody'); box.append(body);
  function segs(track,n,o,scale,pickYear){
    [['open',o,'mo'],['new',n,'mn']].forEach(p=>{
      if(ty!=='all'&&ty!==p[0]) return;
      const i=mk('i',p[2]+' seg'+(ty===p[0]?' sel':'')); i.style.width=(p[1]/scale*100)+'%'; i.dataset.t=p[0];
      i.title=(p[0]==='open'?'Open market ':'New sales ')+num(p[1])+' (tap to '+(ty===p[0]?'show both':'show only this')+')';
      i.setAttribute('role','button'); i.tabIndex=0;
      const go=e=>{e.stopPropagation();ty=(ty===p[0]?'all':p[0]);if(pickYear)yr=pickYear;render()};
      i.onclick=go; i.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(e)}};
      track.append(i);
    });
  }
  function render(){
    sYear.value=yr; sReg.value=reg||''; sReg2.value=reg2||''; sTy.value=ty; sTen.value=tn;
    const ALL=yr==='all', sy=ALL?CUR:yr;   // the numbers panel: the chosen year, or every year added up
    const addB=(a,b)=>{const m={};a.concat(b).forEach(r=>{m[r[0]]=m[r[0]]||[r[0],0,0];m[r[0]][1]+=r[1];m[r[0]][2]+=r[2]});return Object.values(m)};
    const Yv=ALL?ys.reduce((a,y)=>{const v=M.years[y];return {new:a.new+v.new,resale:a.resale+v.resale,sub:a.sub+v.sub,region:addB(a.region,v.region),dist:addB(a.dist,v.dist)}},{new:0,resale:0,sub:0,region:[],dist:[]}):M.years[sy];
    const nwS=Yv.new, opS=Yv.resale+Yv.sub, YL=ALL?ys[0]+' to '+CUR:sy, perS=ALL?'1 Jan '+ys[0]+' to '+M.to+' '+CUR:per(sy);
    body.textContent='';
    const total=cnt(nwS,opS);
    body.append(mk('div','eyebrow','Transactions, '+(ALL?YL:sy===CUR?sy+' so far':sy)+TL[ty]));
    const top=mk('div','mtop'), big=mk('div','mbig');
    big.append(mk('b','',num(total)),mk('span','','private condo and apartment sales, '+perS));
    top.append(big);body.append(top);
    // transactions by year, 2017 to now
    const sc=Math.max.apply(null,ys.map(y=>cnt(nw(y),op(y)))), bars=mk('div','mbars');
    ys.forEach(y=>{
      const r=mk('div','mrow pick'+(y===yr?' cur':'')), t=mk('div','mtrack');
      r.setAttribute('role','button'); r.tabIndex=0; r.title='Show '+y+(y===yr?' (tap again for all years)':'');
      const go=()=>{yr=(yr===y?'all':y);render()}; r.onclick=go; r.onkeydown=e=>{if(e.key==='Enter')go()};
      segs(t,nw(y),op(y),sc,y);
      r.append(mk('span','my',y===CUR?y+' YTD':y),t,mk('b','',num(cnt(nw(y),op(y)))));bars.append(r);
    });
    body.append(bars);
    body.append(mk('p','fine','Tap a year to focus on it, or the tan or blue part of a bar to show only open market (resale and sub sales) or only new sales. Earlier years are full calendar years, '+CUR+' runs to '+M.to+'.'));
    body.append(mk('p','fine',(ALL?YL+': ':sy===CUR?sy+' so far: ':sy+': ')+'new sales '+num(nwS)+' · open market '+num(opS)+' ('+num(Yv.resale)+' resale, '+num(Yv.sub)+' sub sales). Executive condominiums and landed homes are not included. Source: URA.'));
    const rm=Math.max.apply(null,Yv.region.concat(Yv.dist).map(r=>cnt(r[1],r[2])))||1;
    const RT=Yv.region.reduce((a,r)=>a+cnt(r[1],r[2]),0);
    const bars2=(list,box2)=>list.forEach(r=>{
      const row=mk('div','mrow pick'+(reg===r[0]||reg2===r[0]?' sel':'')),t=mk('div','mtrack');
      row.setAttribute('role','button');row.tabIndex=0;row.dataset.r=r[0];
      const go=()=>{ if(reg===r[0]){reg=reg2;reg2=''} else if(reg2===r[0]){reg2=''} else if(!reg){reg=r[0]} else {reg2=r[0]} shown=12;$('pjRegion').value=reg;draw();render()};
      row.onclick=go;row.onkeydown=e=>{if(e.key==='Enter')go()};
      segs(t,r[1],r[2],rm);
      const lb=mk('span','my',r[0]);if(r[0][0]==='D'){const nm=(SCL[r[0]]||'').replace(/^D\d+\s*/,'');if(nm)lb.append(mk('small','dnm',' '+nm))}const pc=mk('b','',num(cnt(r[1],r[2])));if(RT)pc.append(mk('small','pct',(100*cnt(r[1],r[2])/RT<1?'<1':Math.round(100*cnt(r[1],r[2])/RT))+'%'));row.append(lb,t,pc);row.title=(SCL[r[0]]||r[0])+': '+num(r[2])+' open market, '+num(r[1])+' new';box2.append(row);
    });
    const rg=mk('div','mreg');rg.append(mk('h4','',YL+' by market segment'+TL[ty]),mk('p','fine','Tap a segment or district to see its price range in the chart and filter the project table. Tap a second one to compare the two; tap a selected one to drop it. Tenure does not change these volumes.'));
    bars2(Yv.region,rg);
    const segSel=[reg,reg2].filter(x=>x&&x[0]!=='D'),dOf={};D.rows.forEach(r=>{(dOf[r[C.region]]=dOf[r[C.region]]||{})[r[C.dist]]=1});
    const dl=Yv.dist.filter(r=>!segSel.length||segSel.some(g=>dOf[g]&&dOf[g][r[0]]||r[0]===reg||r[0]===reg2));
    const dt=document.createElement('details');dt.className='mdist';dt.open=!!(/^D/.test(reg)||/^D/.test(reg2)||segSel.length);const sm=document.createElement('summary');sm.textContent='By district, most sales first ('+dl.length+(segSel.length?' in '+segSel.join(' and '):'')+')';dt.append(sm);bars2(dl.slice().sort((a,b)=>cnt(b[1],b[2])-cnt(a[1],a[2])),dt);rg.append(dt);
    body.append(rg);
    box.hidden=false;
    market();
  }
  // price chart: 10th, 50th and 90th percentile of sold psf from 2017 to now (months when a year is picked), volumes underneath
  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function market(){
    const card=$('mkCard'), host=$('mkSvg'); if(!card||!M.psf) return;
    const cmp=!!reg2&&reg2!==reg, R=reg||'All', yearly=yr==='all', srcR=(t,r)=>(yearly?M.yearly[t]:M.psf[yr][t])[r+TS()], src=t=>srcR(t,R), data=src(ty), RB=cmp?reg2:null, dataB=cmp?srcR(ty,RB):null, nm=r=>r==='All'?'All regions':(SCL[r]||r), RCOL=['#946a22','#1f6fb2'];
    const N=data.length, LAB=yearly?Array.from({length:N},(_,i)=>String(M.from+i)):MON, scope=yearly?M.from+' to '+CUR:yr;
    card.hidden=false; host.textContent=''; $('mkTip').hidden=true;
    const rn=cmp?nm(R)+' vs '+nm(RB):nm(R);
    $('mkTitle').textContent='Price per sq ft, '+rn+TT()+', '+scope+TL[ty];
    $('mkSub').textContent='Bottom end (10th percentile), median and top end (90th percentile) of sold psf, '+(yearly?'year by year':'by month')+', with the number of sales underneath';
    const lines1=[['Top end (90th percentile)','#1f6fb2',2,'5 4',2],['Median','#946a22',3,null,1],['Bottom end (10th percentile)','#7d7a72',2,'5 4',0]].map(l=>({n:l[0],c:l[1],w:l[2],d:l[3],v:data.map(x=>x[3]>=MIN_N?x[l[4]]:null)}));
    const mkL=(dt,col,pre)=>[['top end (90th)',1.8,'5 4',2],['median',3,null,1],['bottom end (10th)',1.8,'5 4',0]].map(l=>({n:pre+l[0],c:col,w:l[1],d:l[2],v:dt.map(x=>x[3]>=MIN_N?x[l[3]]:null)}));
    const lines=cmp?mkL(data,RCOL[0],nm(R)+': ').concat(mkL(dataB,RCOL[1],nm(RB)+': ')):lines1;
    const lg=$('mkLegend'); lg.textContent='';
    if(cmp){[[R,RCOL[0]],[RB,RCOL[1]]].forEach(p=>{const s=mk('span'),i=mk('i','lg line');i.style.background=p[1];s.append(i,document.createTextNode(nm(p[0])));lg.append(s)});lg.append(mk('span','','Solid line: median. Dashed: 10th and 90th percentile. Bars: sales (lighter = open market, darker = new). Clear the comparison to see the factors.'))}
    else lines.forEach(l=>{const s=mk('span'),i=mk('i','lg line');i.style.background=l.c;s.append(i,document.createTextNode(l.n));lg.append(s)});
    if(!cmp)[['Open market sales','#e2cf9c','open'],['New sales','#4a6a9c','new']].forEach(p=>{if(ty!=='all'&&ty!==p[2])return;const s=mk('span'),i=mk('i','lg sq');i.style.background=p[1];s.append(i,document.createTextNode(p[0]));lg.append(s)});
    const vals=[].concat.apply([],lines.map(l=>l.v)).filter(v=>v!=null);
    if(!vals.length){host.append(mk('p','fine','Not enough sales for this filter.'));$('mkNote').textContent='';return}
    // traits the top tenth has at least 1.2x as often as all sales, per period, placed at median + premium (others held the same); see build/market_stats.py
    const TC=['#c0562b','#2f8f5b','#7b4fb0','#d29b1f','#1f8fa3','#a4442f','#5b6b2a','#b0407f','#3d6fd1','#8a5a2b','#2a8a7a','#c04a8a','#6a6f2a','#9a3fb0','#555'];
    const fsh=cmp?null:ld(FACS,'f',R+TS(),market), FD=!fsh?Array(N).fill(null):Array.from({length:N},(_,i)=>fsh[ty][yearly?LAB[i]:yr+'-'+String(i+1).padStart(2,'0')]||null);
    const usedK=side=>[...new Set([].concat.apply([],FD.map(f=>f?f[side].map(x=>x[0]):[])))].sort((a,b)=>a-b);
    const ks=usedK('t'); if(fx!=null&&fsh&&!ks.includes(fx)) fx=null;
    const pick=k=>{ if(fx===k){fx=null;market();return} if(CMBS[R+TS()]){fx=k;market();return}
      fetch('mk/c-'+R+TS()+'.json').then(r=>r.json()).then(c=>{CMBS[R+TS()]=c;fx=k;market()}).catch(()=>{}) };
    const COMBO=cmp?null:(CMBS[R+TS()]||null); if(fx!=null&&!COMBO&&!cmp) ld(CMBS,'c',R+TS(),market);
    const av=a=>a.reduce((x,y)=>x+y,0)/a.length, key=i=>yearly?LAB[i]:yr+'-'+String(i+1).padStart(2,'0');
    const nF=COMBO?COMBO.n:0, pidx=(a,b)=>{const i=Math.min(a,b),k=Math.max(a,b);return nF+i*nF-i*(i+1)/2+(k-i-1)};
    const MED=lines1[1].v, ex=(m,i)=>MED[i]==null?null:m-MED[i], sg=d=>(d<0?'\u2212':'+')+'$'+num(Math.abs(Math.round(d)))+' psf', avx=a=>{a=a.filter(x=>x!=null);return a.length?av(a):0};
    let CE=null; // combo mode: per period, [{k, m, n, alone}]
    if(fx!=null&&COMBO){
      CE=Array.from({length:N},(_,i)=>{const row=COMBO.d[ty][key(i)]; if(!row) return null; const o=[]; if(row[2*fx]) o.push({k:fx,m:row[2*fx],n:row[2*fx+1],alone:true});
        for(let x=0;x<nF;x++){ if(x===fx) continue; const ix=pidx(fx,x); if(row[2*ix]) o.push({k:x,m:row[2*ix],n:row[2*ix+1]}) } return o.length?o:null});
      const h=mk('span','','Holding '+M.facs[fx][1]+' constant: median psf above the market median, on its own and with:');h.style.fontWeight='600';lg.append(h);
      const kk=[...new Set([].concat.apply([],CE.map(e=>e?e.map(x=>x.k):[])))];
      kk.map(k=>{const es=CE.map((e,i)=>{const x=e?e.find(x=>x.k===k):null;return x?{m:x.m,n:x.n,d:ex(x.m,i)}:null}).filter(Boolean);return {k,m:Math.round(av(es.map(e=>e.d==null?0:e.d))),n:Math.round(av(es.map(e=>e.n)))}}).sort((p,q)=>q.m-p.m).forEach(o=>{
        const s2=mk('span','pjkey on'),i=mk('i','lg sq');i.style.background=o.k===fx?'#fff':TC[o.k];i.style.borderRadius='50%';if(o.k===fx){i.style.border='2px solid '+TC[fx]}
        s2.append(i,document.createTextNode((o.k===fx?M.facs[fx][1]+' on its own':'+ '+M.facs[o.k][1])+' · '+sg(o.m)));s2.setAttribute('role','button');s2.tabIndex=0;s2.title=o.k===fx?'Click to clear':'Click to hold this one constant instead';s2.onclick=o.k===fx?()=>pick(fx):()=>{fx=null;pick(o.k)};s2.onkeydown=e=>{if(e.key==='Enter')s2.onclick()};lg.append(s2)});
      const c=mk('span','pjkey clr','Clear');c.setAttribute('role','button');c.tabIndex=0;c.onclick=()=>pick(fx);c.onkeydown=e=>{if(e.key==='Enter')pick(fx)};lg.append(c);
    } else if(ks.length){
      // colour key only: figures are per year in the tooltip (an average over 2017-2026 would mislead)
      ks.map(k=>{const es=FD.map(f=>{const x=f?f.t.find(x=>x[0]===k):null;return x?x[4]:null}).filter(v=>v!=null);return {k,m:avx(es)}}).sort((p,q)=>q.m-p.m).forEach(o=>{
        const s2=mk('span','pjkey'),i=mk('i','lg sq');i.style.background=TC[o.k];i.style.borderRadius='50%';s2.append(i,document.createTextNode(M.facs[o.k][1]));
        s2.style.cursor='default';lg.append(s2)});
    }
    const AG=cmp?[]:FD.map(f=>f&&f.a?f.a:null);
    if(!CE&&AG.some(Boolean)){const ag=j=>{const v=AG.filter(Boolean).map(x=>x[j]);return Math.round(av(v)*10)/10}, yr1=v=>v+(v===1?' yr':' yrs');
      const as=mk('span','','Median building age of sales: top end '+yr1(ag(2))+', median '+yr1(ag(1))+', bottom end '+yr1(ag(0))+'.');as.style.display='block';as.style.fontWeight='600';as.style.marginBottom='4px';lg.insertBefore(as,lg.firstChild)}
    if(CE) CE.forEach(e=>{if(e)e.forEach(x=>vals.push(x.m))}); else FD.forEach(f=>{if(f)f.t.forEach(x=>vals.push(x[2]))});
    const vsets=(cmp?[[R,RCOL[0]],[RB,RCOL[1]]]:[[R,null]]).map(s=>({r:s[0],c:s[1],vo:ty==='new'?data.map(()=>0):srcR('open',s[0]).map(x=>x[3]),vn:ty==='open'?data.map(()=>0):srcR('new',s[0]).map(x=>x[3])}));
    const vo=vsets[0].vo, vn=vsets[0].vn, vmax=Math.max.apply(null,[].concat.apply([],vsets.map(s=>s.vo.map((o,i)=>o+s.vn[i]))))||1;
    const W=Math.max(300,host.clientWidth||340), wide=W>=560, vh=wide?84:64, H=(W<520?300:wide?470:340)+vh+22, ml=46, mr=12, mt=10, mb=24, ph=H-mt-mb-vh-22, pw=W-ml-mr, vt=mt+ph+22+(mb-24);
    let lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals); const pad=(hi-lo)*.08||100, step=[100,200,250,500,1000].find(x=>x>=(hi-lo+2*pad)/4)||1000;
    lo=Math.max(0,Math.floor((lo-pad)/step)*step); hi=Math.ceil((hi+pad)/step)*step;
    const X=i=>ml+(i+.5)*pw/N, Y=v=>mt+ph-(v-lo)/(hi-lo)*ph, bw=Math.min(34,pw/N*.62);
    const svg=sv('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:'img','aria-label':$('mkTitle').textContent},host); svg.style.display='block';
    for(let v=lo;v<=hi+1e-6;v+=step){const y=Y(v);sv('line',{x1:ml,x2:W-mr,y1:y,y2:y,stroke:'#e9e4d8','stroke-width':1},svg);const tx=sv('text',{x:ml-6,y:y+4,'text-anchor':'end','font-size':11,fill:'#4a4843'},svg);tx.textContent='$'+num(v)}
    // volume bars (stacked open market + new)
    const vy=v=>vt+vh-v/vmax*vh;
    sv('line',{x1:ml,x2:W-mr,y1:vt+vh,y2:vt+vh,stroke:'#d8d2c4','stroke-width':1},svg);
    for(let i=0;i<N;i++){
      vsets.forEach((s,si)=>{const h1=s.vo[i]/vmax*vh, h2=s.vn[i]/vmax*vh, bx=cmp?X(i)-bw/2+si*bw/2:X(i)-bw/2, bwi=cmp?bw/2:bw;
        if(h1) sv('rect',{x:bx,y:vt+vh-h1,width:bwi,height:h1,fill:s.c||'#e2cf9c',opacity:s.c?.45:1},svg);
        if(h2) sv('rect',{x:bx,y:vt+vh-h1-h2,width:bwi,height:h2,fill:s.c||'#4a6a9c'},svg)});
      const tx=sv('text',{x:X(i),y:H-6,'text-anchor':'middle','font-size':11,fill:'#4a4843'},svg);tx.textContent=yearly&&W<520?"'"+LAB[i].slice(2):(W<520&&!yearly&&i%2?'':LAB[i]);
    }
    const vl=sv('text',{x:ml-6,y:vt+9,'text-anchor':'end','font-size':10,fill:'#4a4843'},svg);vl.textContent=num(vmax);
    const vl0=sv('text',{x:ml-6,y:vt+vh,'text-anchor':'end','font-size':10,fill:'#4a4843'},svg);vl0.textContent='0';
    // band between 10th and 90th percentile, then the lines
    (cmp?[0,3]:[0]).forEach(g=>{let top='',bot=[];lines[g].v.forEach((v,i)=>{const b=lines[g+2].v[i];if(v!=null&&b!=null){top+=(top?'L':'M')+X(i)+' '+Y(v);bot.push([X(i),Y(b)])}});
    if(bot.length>1) sv('path',{d:top+bot.reverse().map(p=>'L'+p[0]+' '+p[1]).join('')+'Z',fill:cmp?lines[g].c:'#1f6fb2',opacity:cmp?.07:.08},svg)});
    lines.forEach(l=>{let d='',pen=false;l.v.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pen=true});
      if(d) sv('path',{d,fill:'none',stroke:l.c,'stroke-width':l.w,'stroke-dasharray':l.d||'none','stroke-linejoin':'round','stroke-linecap':'round',opacity:CE?.22:1},svg);
      if(!CE) l.v.forEach((v,i)=>{if(v!=null)sv('circle',{cx:X(i),cy:Y(v),r:2.6,fill:'#fff',stroke:l.c,'stroke-width':1.6},svg)})});
    // trait dots at the median psf of the top (or bottom) tenth sales that have the trait, spread sideways so they do not sit on top of each other
    const slot=pw/N;
    if(CE){ // one line per combination: the held trait on its own (thick) and with each other trait
      const kk=[...new Set([].concat.apply([],CE.map(e=>e?e.map(x=>x.k):[])))];
      kk.sort((p,q)=>(p===fx?1:0)-(q===fx?1:0)).forEach(k=>{
        const vv=CE.map(e=>{const x=e?e.find(y=>y.k===k):null;return x?x.m:null}); let d='',pen=false;
        vv.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pen=true});
        if(d) sv('path',{d,fill:'none',stroke:TC[k],'stroke-width':k===fx?3.4:2,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
        vv.forEach((v,i)=>{if(v!=null)sv('circle',{cx:X(i),cy:Y(v),r:k===fx?4:2.8,fill:k===fx?'#fff':TC[k],stroke:TC[k],'stroke-width':k===fx?2.4:1},svg)})});
    }
    else FD.forEach((f,i)=>{if(!f)return; const all=f.t.map(x=>['t',x]), dx=Math.min(8,slot*.8/Math.max(1,all.length));
      all.forEach((e,j)=>{const x=e[1],cx=X(i)+(j-(all.length-1)/2)*dx,cy=Y(x[2]),r=3+(x[1]-60)/40*2.2;
        sv('circle',{cx,cy,r,fill:TC[x[0]],stroke:'#fff','stroke-width':1},svg)})});
    const guide=sv('line',{y1:mt,y2:vt+vh,stroke:'#946a22','stroke-width':1,opacity:0,'stroke-dasharray':'3 3'},svg);
    const ov=sv('rect',{x:ml,y:mt,width:pw,height:vt+vh-mt,fill:'transparent'},svg), tip=$('mkTip');
    const show=ev=>{
      const b=svg.getBoundingClientRect(), px=(ev.clientX-b.left)*(W/b.width), i=Math.min(N-1,Math.max(0,Math.floor((px-ml)/(pw/N))));
      guide.setAttribute('x1',X(i));guide.setAttribute('x2',X(i));guide.setAttribute('opacity',1);
      const hd=yearly?(LAB[i]===CUR?LAB[i]+' (to '+M.to+')':LAB[i]):MON[i]+' '+yr, hm=!cmp&&MED[i]!=null;
      tip.textContent='';tip.append(mk('b','',hd+(hm?' \u00b7 Median $'+num(MED[i])+' psf'+(yearly&&i>0&&MED[i-1]!=null?' ('+((MED[i]/MED[i-1]-1)*100>=0?'+':'\u2212')+Math.abs((MED[i]/MED[i-1]-1)*100).toFixed(1)+'%)':''):'')));
      lines.forEach(l=>{if(hm&&l.n==='Median')return;const d=mk('div','pjtl'),dot=mk('i');dot.style.background=l.c;d.append(dot,document.createTextNode(l.n+': '+(l.v[i]==null?'too few sales':'$'+num(l.v[i])+' psf')));tip.append(d)});
      if(CE){ if(CE[i]){tip.append(mk('div','pjtl muted','Holding '+M.facs[fx][1]+' constant (median psf above market median):'));CE[i].slice().sort((p,q)=>q.m-p.m).forEach(x=>{const d=mk('div','pjtl'),dot=mk('i');dot.style.background=TC[x.k];dot.style.borderRadius='50%';d.append(dot,document.createTextNode((x.alone?'On its own':'+ '+M.facs[x.k][1])+' '+(MED[i]==null?'$'+num(x.m):sg(x.m-MED[i]))+' ('+num(x.n)+' sales)'));tip.append(d)})} }
      else if(FD[i]&&FD[i].t.length){tip.append(mk('div','pjtl muted','What lifts price psf, each with the others held the same:'));const gq=mk('div','fqgrid');const IC=M.facs.findIndex(f=>f[0]==='ccr'),IR=M.facs.findIndex(f=>f[0]==='rcr');let T=FD[i].t.slice();const xr=T.find(x=>x[0]===IR),pair=xr&&T.some(x=>x[0]===IC);if(pair)T=T.filter(x=>x!==xr);   // CCR and RCR share one box
        const row=(bx,x)=>{const hb=mk('b','',MED[i]==null?'':sg(x[2]-MED[i])+' ');hb.append(mk('small','','(+'+Math.round(x[4])+'%)'));bx.append(hb,mk('span','',M.facs[x[0]][1]+(x[0]===IC||x[0]===IR?' vs OCR':'')),mk('em','',x[1]+'% of top end vs '+x[3]+'% of all'))};
        T.sort((a,b)=>b[2]-a[2]).slice(0,4).forEach(x=>{const bx=mk('div','fq');bx.style.borderTopColor=TC[x[0]];row(bx,x);if(pair&&x[0]===IC){const r2=mk('div','fq2');row(r2,xr);bx.append(r2)}gq.append(bx)});tip.append(gq)}
      if(!CE&&FD[i]&&FD[i].ns!=null&&ty!=='open') tip.append(mk('div','pjtl muted','New launches: a further +'+Math.round(FD[i].ns)+'%'+(MED[i]!=null?' (about '+sg(MED[i]*FD[i].ns/100)+')':'')+' on top'));
      if(AG[i]&&!CE) tip.append(mk('div','pjtl muted','Median building age: top end '+AG[i][2]+' yrs, median '+AG[i][1]+' yrs, bottom end '+AG[i][0]+' yrs'));
      vsets.forEach(s=>tip.append(mk('div','pjtl muted',(cmp?nm(s.r)+' sales: ':'Sales: ')+num(s.vo[i]+s.vn[i])+(ty==='all'?' ('+num(s.vo[i])+' open market, '+num(s.vn[i])+' new)':''))));
      tip.hidden=false;const cb=card.getBoundingClientRect(),x=(X(i)*b.width/W)+(b.left-cb.left),tw=tip.offsetWidth;
      tip.style.left=Math.max(4,Math.min(cb.width-tw-4,x-tw/2))+'px';tip.style.top=(b.top-cb.top+6)+'px';
    };
    ov.addEventListener('pointermove',show);ov.addEventListener('pointerdown',show);
    ov.addEventListener('pointerleave',()=>{tip.hidden=true;guide.setAttribute('opacity',0)});
    $('mkNote').textContent='Top end and bottom end are the 90th and 10th percentile of sold psf, and months with fewer than '+MIN_N+' sales are left blank. Dots mark traits that sales at or above the 90th percentile have at least 1.2 times as often as all sales do. Each dot sits at the median plus the premium for that trait, worked out from one regression a year with the other traits and new launches held the same (districts with fewer than 300 sales that year use the whole-market figures). CCR, RCR and OCR are URA segments (border projects are put in the nearer one, so approximate), freehold includes 999-year leases, and building age counts unfinished projects as 0 years.';
  }
  addEventListener('resize',()=>{if(!$('mkCard').hidden)market()});
  window.pjSyncRegion=render;
  render();
})();
// ---- project chart: 3 psf lines (project, district, region) + stacked new/resale volume bars
const PER=D.periods||[], NP=PER.length;
const CL={proj:'#946a22',dist:'#1f6fb2',reg:'#7d7a72',res:'#e2cf9c',nw:'#4a6a9c',ask:'#b5562f'};
const BEDS=[[0,'All'],[1,'1 bed'],[2,'2 bed'],[3,'3 bed'],[4,'4 bed'],[5,'5+ bed']];
let proj=null, seg=null, bed=0, inclNew=true, segP={};
const cache={};
const lastLab=i=>PER[i]+(i===NP-1?' (to Oct)':'');
const getJSON=u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.json()});
async function pickProject(slug,scroll){
  try{
    proj=cache[slug]||(cache[slug]=await getJSON('pj/'+slug+'.json'));
    proj.slug=slug;
    const sf={strata:'segments',ec:'segments-ec',landed:'segments-landed'}[proj.cat||'strata'];
    seg=await (segP[sf]||(segP[sf]=getJSON('pj/'+sf+'.json')));
    const row=D.rows.find(r=>r[C.slug]===slug); proj.row=row;
    buildBeds(); renderChart();
    if(scroll) $('pjChartCard').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){ console.error('pjChart',e); $('pjSvg').textContent='Could not load this chart. Try again in a moment.'; }
}
function vol(b,k){return proj.series[b][k].reduce((a,x)=>a+x,0)}
function buildBeds(){
  const box=$('pjBeds'); box.textContent='';
  if(vol(bed,2)+vol(bed,3)===0) bed=0;
  BEDS.forEach(([b,l])=>{
    const tot=vol(b,2)+vol(b,3), btn=mk('button','pjchip'+(b===bed?' on':''),l);
    btn.type='button'; btn.disabled=tot===0; btn.title=tot===0?'No sales in this project':'';
    btn.onclick=()=>{bed=b;box.querySelectorAll('.pjchip').forEach(x=>x.classList.toggle('on',x===btn));renderChart()};
    box.append(btn);
  });
}
$('pjNew').onchange=e=>{inclNew=e.target.checked;if(proj)renderChart()};
function renderChart(){
  const S=proj.series[bed], dS=(seg.district[proj.district]||{})[bed], rS=(seg.region[proj.region]||{})[bed];
  const AK=((window.PJASK&&PJASK.p[proj.slug])||{})[bed], NS=NP+(AK?1:0);   // asking candle: [listings, low, 25th, median, 75th, high]
  const k=inclNew?0:1, P=S[0], DD=dS?dS[k]:[], RR=rS?rS[k]:[], VN=S[2], VR=S[3];   // project line and bars always include new sales; the toggle only changes district and region
  const cl={ec:' (ECs)',landed:' (landed)'}[proj.cat]||'', dLab='District '+Number(proj.district)+cl, rLab=proj.region+' Region'+cl;
  $('pjTitle').textContent=proj.name;
  const r=proj.row;
  $('pjSub').textContent=[dLab,rLab,r&&r[C.units]&&r[C.cat]!=='landed'?num(r[C.units])+' units':'',r&&r[C.age]!=null?r[C.age]+' yrs old':'',bed?BEDS[bed][1]+' units':'All unit sizes',inclNew?'District and region: new and open market':'District and region: open market only'].filter(Boolean).join(' · ');
  const lg=$('pjLegend'); lg.textContent='';
  const sw=(c,t,kind)=>{const s=mk('span');const i=mk('i','lg '+kind);i.style.background=kind==='sq'?c:'';i.style.borderColor=c;if(kind==='line')i.style.background=c;s.append(i,document.createTextNode(t));lg.append(s)};
  sw(CL.proj,'This project','line');sw(CL.dist,dLab,'line');sw(CL.reg,rLab,'line');sw(CL.res,'Project open market sales','sq');sw(CL.nw,'Project new sales','sq');if(AK)sw(CL.ask,'Asking now (listings, low to high)','sq');
  const host=$('pjSvg'); host.textContent='';
  const have=P.some(v=>v!=null);
  const vals=[].concat(P,DD,RR,AK?[AK[1],AK[5]]:[]).filter(v=>v!=null);
  if(!vals.length||(!have&&!VR.some(x=>x)&&!VN.some(x=>x))){host.append(mk('p','fine','No sales for this filter.'));$('pjLatest').textContent='';return}
  const W=Math.max(300,host.clientWidth||340), H=W<520?300:360, ml=46, mr=34, mt=10, mb=26, pw=W-ml-mr, ph=H-mt-mb;
  let lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals); const pad=(hi-lo)*.1||100, rawStep=(hi-lo+2*pad)/4, step=[50,100,200,250,500,1000].find(x=>x>=rawStep)||1000; lo=Math.max(0,Math.floor((lo-pad)/step)*step); hi=Math.ceil((hi+pad)/step)*step;
  const barH=ph*.32, vmax=Math.max(1,Math.max.apply(null,VR.map((x,i)=>x+VN[i])));
  const X=i=>ml+(i+.5)*pw/NS, Y=v=>mt+ph-(v-lo)/(hi-lo)*ph, bw=pw/NS*.62;
  const svg=sv('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:'img','aria-label':'Price per sq ft for '+proj.name+' against its district and region, with new and open market sales volume (this project only)'},host);
  svg.style.display='block';
  for(let v=lo;v<=hi+1e-6;v+=step){const y=Y(v);sv('line',{x1:ml,x2:W-mr,y1:y,y2:y,stroke:'#e9e4d8','stroke-width':1},svg);const tx=sv('text',{x:ml-6,y:y+4,'text-anchor':'end','font-size':11,fill:'#4a4843'},svg);tx.textContent='$'+num(Math.round(v))}
  for(let t=0;t<=2;t++){const v=Math.round(vmax*t/2), y=mt+ph-barH*(v/vmax);const tx=sv('text',{x:W-mr+5,y:y+4,'font-size':10.5,fill:'#4a4843'},svg);tx.textContent=v}
  const lab=sv('text',{x:W-mr+5,y:mt+ph-barH-8,'font-size':10,fill:'#4a4843'},svg);lab.textContent='sales';
  // bars
  for(let i=0;i<NP;i++){
    const r=VR[i]||0, n=VN[i]||0, x=X(i)-bw/2, base=mt+ph;
    const hr=barH*r/vmax, hn=barH*n/vmax;
    if(r) sv('rect',{x,y:base-hr,width:bw,height:hr,fill:CL.res,opacity:.9,rx:1.5},svg);
    if(n) sv('rect',{x,y:base-hr-hn,width:bw,height:hn,fill:CL.nw,opacity:.85,rx:1.5},svg);
  }
  // x labels
  for(let i=0;i<NP;i++){ if(i%(W<520?4:2)===0){const tx=sv('text',{x:X(i)+pw/NP*.5,y:H-8,'text-anchor':'middle','font-size':11,fill:'#4a4843'},svg);tx.textContent=PER[i].slice(0,4)} }
  if(AK){ const tx=sv('text',{x:X(NP),y:H-8,'text-anchor':'middle','font-size':11,fill:CL.ask,'font-weight':600},svg);tx.textContent='Ask';
    sv('line',{x1:X(NP)-pw/NS*.5,x2:X(NP)-pw/NS*.5,y1:mt,y2:mt+ph,stroke:'#d8d2c4','stroke-dasharray':'3 3'},svg); }
  // lines
  const line=(arr,color,w,dash,dots)=>{
    let d='',pen=false; arr.forEach((v,i)=>{if(v==null)return;d+=(pen?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);pen=true});
    if(!d)return; sv('path',{d,fill:'none',stroke:color,'stroke-width':w,'stroke-dasharray':dash||'none','stroke-linejoin':'round','stroke-linecap':'round'},svg);
    if(dots) arr.forEach((v,i)=>{if(v!=null)sv('circle',{cx:X(i),cy:Y(v),r:3,fill:'#fff',stroke:color,'stroke-width':1.8},svg)});
  };
  line(RR,CL.reg,2,'5 4');line(DD,CL.dist,2);line(P,CL.proj,2.8,null,true);
  if(AK){ const cx=X(NP), cw=Math.max(8,Math.min(22,pw/NS*.62));
    sv('line',{x1:cx,x2:cx,y1:Y(AK[5]),y2:Y(AK[1]),stroke:CL.ask,'stroke-width':1.6},svg);
    sv('rect',{x:cx-cw/2,y:Y(AK[4]),width:cw,height:Math.max(2,Y(AK[2])-Y(AK[4])),fill:CL.ask,rx:1.5},svg);
    sv('line',{x1:cx-cw/2,x2:cx+cw/2,y1:Y(AK[3]),y2:Y(AK[3]),stroke:'#fff','stroke-width':2},svg); }
  // hover
  const guide=sv('line',{y1:mt,y2:mt+ph,stroke:'#946a22','stroke-width':1,opacity:0,'stroke-dasharray':'3 3'},svg);
  const ov=sv('rect',{x:ml,y:mt,width:pw,height:ph,fill:'transparent'},svg), tip=$('pjTip');
  const show=ev=>{
    const b=svg.getBoundingClientRect(), px=(ev.clientX-b.left)*(W/b.width); const i=Math.min(NS-1,Math.max(0,Math.floor((px-ml)/(pw/NS))));
    guide.setAttribute('x1',X(i));guide.setAttribute('x2',X(i));guide.setAttribute('opacity',1);
    const f=v=>v==null?'no sales':'$'+num(v)+' psf';
    tip.textContent='';
    if(i===NP){ tip.append(mk('b','','Asking now ('+PJASK.asof+')'));
      [['Highest',AK[5]],['Upper quarter',AK[4]],['Median',AK[3]],['Lower quarter',AK[2]],['Lowest',AK[1]]].forEach(a=>tip.append(mk('div','pjtl',a[0]+': $'+num(a[1])+' psf')));
      tip.append(mk('div','pjtl muted',num(AK[0])+' listing'+(AK[0]>1?'s':'')+' (repeat listings of the same unit counted once)'));
    } else {
    tip.append(mk('b','',lastLab(i)));
    [['This project',P[i],CL.proj],[dLab,DD[i],CL.dist],[rLab,RR[i],CL.reg]].forEach(a=>{const d=mk('div','pjtl');const dot=mk('i');dot.style.background=a[2];d.append(dot,document.createTextNode(a[0]+': '+f(a[1])));tip.append(d)});
    tip.append(mk('div','pjtl muted','Open market sales: '+VR[i]+' · New sales: '+VN[i]));
    }
    tip.hidden=false; const cb=$('pjChartCard').getBoundingClientRect(), x=(X(i)*b.width/W)+(b.left-cb.left), tw=tip.offsetWidth;
    tip.style.left=Math.max(4,Math.min(cb.width-tw-4,x-tw/2))+'px'; tip.style.top=(b.top-cb.top+6)+'px';
  };
  ov.addEventListener('pointermove',show);ov.addEventListener('pointerdown',show);
  ov.addEventListener('pointerleave',()=>{tip.hidden=true;guide.setAttribute('opacity',0)});
  // latest line
  const last=a=>{for(let i=a.length-1;i>=0;i--) if(a[i]!=null) return [a[i],PER[i]];return null};
  const lp=last(P),ld=last(DD),lr=last(RR);
  $('pjLatest').textContent=lp?('Latest: this project $'+num(lp[0])+' psf ('+lp[1]+')'+(ld?' · '+dLab+' $'+num(ld[0]):'')+(lr?' · '+rLab+' $'+num(lr[0]):'')+'. Median price per sq ft by half-year. Open market = resale plus sub sales.'+(AK?' Asking candle: PropertyGuru listings on '+PJASK.asof+'; the bar covers the middle half of asking prices, the thin line runs from lowest to highest, the white tick is the median.':'')):'This project has no sales for this filter. District and region lines still show.';
}
addEventListener('resize',()=>{if(proj&&seg)renderChart()});
if(D.rows.length&&C.slug!=null){const want=new URLSearchParams(location.search).get('p'), hit=want&&D.rows.find(r=>r[C.slug]===want);
  if(hit){const fi=document.getElementById('pjFind'); if(fi) fi.value=hit[C.name]; pickProject(want,false); setTimeout(()=>{const c=document.getElementById('pjChartCard'); if(c) c.scrollIntoView({block:'start'})},300);}
  else{const top=D.rows.reduce((a,r)=>r[C.txns]>a[C.txns]?r:a,D.rows[0]); if(top[C.slug]) pickProject(top[C.slug],false);}}


// quick find: type a name, pick a suggestion, chart loads
(function(){
  const inp=$('pjFind'), ul=$('pjFindList'); if(!inp||C.slug==null) return;
  const pool=D.rows.filter(r=>r[C.slug]);
  function show(){
    const t=inp.value.trim().toLowerCase(); ul.textContent='';
    if(!t){ul.hidden=true;inp.setAttribute('aria-expanded','false');return}
    const hit=pool.filter(r=>r[C.name].toLowerCase().includes(t)).sort((a,b)=>(a[C.name].toLowerCase().startsWith(t)?0:1)-(b[C.name].toLowerCase().startsWith(t)?0:1)||b[C.txns]-a[C.txns]).slice(0,8);
    if(!hit.length){const li=mk('li','none','No large condo matches that name');ul.append(li)}
    hit.forEach(r=>{const li=mk('li','',r[C.name]);li.setAttribute('role','option');li.append(mk('small','',r[C.region]||''));
      li.onmousedown=e=>{e.preventDefault();inp.value=r[C.name];ul.hidden=true;pickProject(r[C.slug],false);$('pjChartCard').scrollIntoView({behavior:'smooth',block:'nearest'})};ul.append(li)});
    ul.hidden=false;inp.setAttribute('aria-expanded','true');
  }
  inp.oninput=show; inp.onfocus=show; inp.onblur=()=>{ul.hidden=true};
  inp.onkeydown=e=>{if(e.key==='Enter'){const f=ul.querySelector('li:not(.none)');if(f)f.onmousedown(e)}};
})();
})();
