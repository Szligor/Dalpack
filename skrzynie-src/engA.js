/* =========================================================
   DAL-PACK · karta skrzyni (silnik): schemat → model → rozkrój płyt → rysunki → kroki.
   Szablon: „Skrzynia ciężka z odbojnicami”. Wymiary w cm.
   ========================================================= */
(function(){
'use strict';
var KERF=0.4, RMAX=90, VMAX=120, uid=0;
function r1(v){ return Math.round(v*10)/10; }
function f(x){ var r=Math.round(x*10)/10; return String(r).replace('.',','); }
function orient(b,h){ return h>b+0.01?'na sztorc':(h<b-0.01?'płasko':''); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function dg(a,b){ return r1(Math.sqrt(a*a+b*b)); }
function li(t){ return '<li>'+t+'</li>'; }
function uniq(a){ var o=[]; a.forEach(function(v){ var r=Math.round(v*10)/10; if(o.indexOf(r)<0) o.push(r); }); return o.sort(function(x,y){return x-y;}); }
function plSzt(n,a,b,c){ if(n===1) return a; var d=n%10, dd=n%100; return (d>=2&&d<=4&&(dd<12||dd>14))?b:c; }
function joinI(a){ return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' i '+a[a.length-1]; }
function nn(x){ if(x==null||x==='') return null; var v=parseFloat(String(x).replace(',','.').replace(/[^\d.\-]/g,'')); return isFinite(v)&&v>=0?r1(v):null; }
function sx(x,max){ return (x==null?'':String(x)).replace(/\s+/g,' ').trim().slice(0,max||200); }

/* ---------- dane schematu ---------- */
var GROUPS={ext:['L','B','H'],inn:['L','B','H'],pop:['L','b','h','n','gap'],wzd:['L','b','h','n','ins'],desk:['L','b','t','n'],odb:['L','b','h','n','end'],pdd:['L','b','h','n'],sc:['L','H','top','bot','side'],cz:['L','H','top','bot','side'],wi:['L','B','e1','e2']};
var INTS={n:1};
function blank(){
  return {template:'ciezka',title:'Skrzynia ciężka z odbojnicami',drawing:'',material:'',
    ext:{L:null,B:null,H:null},inn:{L:null,B:null,H:null},kg:null,pl:1,t:2.2,W:10,
    pop:{L:null,b:8,h:10,n:4,gap:25,mode:'auto'},wzd:{L:null,b:10,h:8,n:4,ins:null},desk:{L:null,b:10,t:2.2,n:null},
    odb:{L:null,b:8,h:10,n:2,end:null},pdd:{L:null,b:10,h:5,n:4},
    sc:{L:null,H:null,top:null,bot:null,side:null},cz:{L:null,H:null,top:null,bot:null,side:null},wi:{L:null,B:null,e1:null,e2:null},lacz:''};
}
function normalize(x){
  x=x&&typeof x==='object'?x:{}; var o=blank();
  o.template=['ciezka','lekka','inna'].indexOf(x.template)>-1?x.template:'ciezka';
  o.title=sx(x.title,80)||o.title; o.drawing=sx(x.drawing,40); o.material=sx(x.material,40); o.lacz=sx(x.lacz,160);
  ['kg','pl','t','W'].forEach(function(k){ if(k in x) o[k]=nn(x[k]); });
  Object.keys(GROUPS).forEach(function(g){
    var src=x[g]&&typeof x[g]==='object'?x[g]:{};
    GROUPS[g].forEach(function(k){ if(k in src){ var v=nn(src[k]); o[g][k]=v!=null&&INTS[k]?Math.round(v):v; } });
  });
  o.pop.mode=['auto','konce','miedzy'].indexOf(x.pop&&x.pop.mode)>-1?x.pop.mode:'auto';
  return o;
}
/* spec do obliczeń: brakujące liczby jako 0 */
function solid(sp){
  var o=JSON.parse(JSON.stringify(sp));
  ['kg','pl','t','W'].forEach(function(k){ if(o[k]==null) o[k]=0; });
  Object.keys(GROUPS).forEach(function(g){ GROUPS[g].forEach(function(k){ if(o[g][k]==null) o[g][k]=0; }); });
  return o;
}
function validate(sp){
  var e=[], w=[], miss=[];
  if(sp.template!=='ciezka') return {errors:['Rysunki i kroki są na razie tylko dla szablonu „Skrzynia ciężka z odbojnicami”. Dane zostają zapisane.'],warnings:w};
  function need(v,name){ if(!(v>0)) miss.push(name); }
  need(sp.ext.L,'długość zewnętrzna'); need(sp.ext.B,'szerokość zewnętrzna'); need(sp.ext.H,'wysokość zewnętrzna');
  need(sp.pl,'grubość płyty'); need(sp.t,'grubość deski ram'); need(sp.W,'szerokość deski');
  need(sp.pop.b,'poprzeczna: szer.'); need(sp.pop.h,'poprzeczna: wys.'); need(sp.pop.n,'ilość poprzecznych');
  need(sp.wzd.b,'wzdłużna: szer.'); need(sp.wzd.h,'wzdłużna: wys.'); need(sp.wzd.n,'ilość wzdłużnych');
  need(sp.pdd.b,'poddachowa: szer.'); need(sp.pdd.h,'poddachowa: wys.'); need(sp.pdd.n,'ilość poddachowych');
  if(sp.odb.n>0){ need(sp.odb.b,'odbojnica: szer.'); need(sp.odb.h,'odbojnica: wys.'); }
  if(sp.pop.n>1&&sp.pop.gap==null) miss.push('odstęp poprzecznych');
  if(miss.length) return {errors:['Brakuje: '+miss.join(', ')+'.'],warnings:w};
  var S=solid(sp), L=S.ext.L, B=S.ext.B, H=S.ext.H, s=S.pl+S.t;
  var wallH=H-S.pl-S.pop.h, czH=wallH-S.wzd.h, topOff=S.t+S.pdd.h;
  if(wallH-topOff<2*S.W) e.push('Ściana wychodzi za niska ('+f(wallH)+') — sprawdź wysokość skrzyni i poprzecznej.');
  if(czH<2*S.W) e.push('Czoło wychodzi za niskie ('+f(czH)+').');
  if(B-2*s<S.wzd.n*S.wzd.b) e.push('Wzdłużne ('+S.wzd.n+' × '+f(S.wzd.b)+') nie mieszczą się w szerokości '+f(B-2*s)+'.');
  var pn=S.pop.n, pb=S.pop.b, lit=(L-pn*pb-(pn-1)*S.pop.gap)/2, mode=S.pop.mode;
  if(mode!=='konce'&&mode!=='miedzy') mode=(pn>1&&lit>=0&&lit<=S.pop.gap+0.05)?'miedzy':'konce';
  var pe=mode==='miedzy'?lit:S.pop.gap;
  if(pn>1&&L-2*pe<pn*pb) e.push('Poprzeczne nie mieszczą się przy odstępie '+f(S.pop.gap)+'.');
  if(L-2*s-(S.odb.n>0?2*S.odb.b:0)<=0) e.push('Za krótka skrzynia na odbojnice.');
  if(H-S.pl-topOff-(S.pop.h+S.wzd.h+(S.desk.t||S.t))<=0) e.push('Brak miejsca w środku na wysokość.');
  if(L>800||B>400||H>400) w.push('Nietypowo duża skrzynia — sprawdź, czy wymiary są w cm.');
  if(L<B) w.push('Długość mniejsza niż szerokość — sprawdź kolejność wymiarów.');
  if(S.odb.n>0&&S.odb.n!==2) w.push('Rysuję 2 odbojnice (przy czołach), w schemacie jest '+S.odb.n+'.');
  return {errors:e,warnings:w};
}
/* odpowiedź Claude → schemat + dane zlecenia */
function fromAI(r){
  r=r&&typeof r==='object'?r:{};
  var x=JSON.parse(JSON.stringify(r));
  var tt=sx(r.templateTitle||r.title,80), low=tt.toLowerCase();
  x.template=['ciezka','lekka','inna'].indexOf(r.template)>-1?r.template:(/ci[eę][zż]k/.test(low)?'ciezka':/lekk/.test(low)?'lekka':'ciezka');
  x.title=tt||(x.template==='lekka'?'Skrzynia lekka':'Skrzynia ciężka z odbojnicami');
  if(r.wzd&&typeof r.wzd==='object') x.wzd.ins=r.wzd.gap!=null?r.wzd.gap:r.wzd.ins;
  if(r.odb&&typeof r.odb==='object') x.odb.end=nn(r.odb.gap2)!=null?r.odb.gap2:(r.odb.end!=null?r.odb.end:r.odb.gap1);
  if(r.pop&&typeof r.pop==='object') x.pop.mode='auto';
  if(nn(x.W)==null) x.W=(r.desk&&nn(r.desk.b))||10;
  var sp=normalize(x);
  var seen={}, nums=(Array.isArray(r.nums)?r.nums:[]).map(function(n){ return sx(n,24); }).filter(function(n){ var k=n.toUpperCase(); if(!n||seen[k]) return false; seen[k]=1; return true; }).slice(0,60);
  var cnt=Math.round(nn(r.count)||0)||nums.length||1;
  var list=function(a,m){ return (Array.isArray(a)?a:[]).map(function(t){ return sx(t,m||220); }).filter(Boolean).slice(0,20); };
  var caps=(Array.isArray(r.images)?r.images:[]).map(function(im){ return sx(im&&im.caption,70); });
  return {spec:sp,nums:nums,count:Math.min(500,cnt),extras:list(r.extras),unclear:list(r.unclear,160),captions:caps};
}

/* ---------- silnik dla jednego schematu ---------- */
function make(spec, JOB){
  var SP=normalize(spec), S=solid(SP);
  JOB=JOB||{}; JOB={nums:(JOB.nums||[]).slice(), count:JOB.count||(JOB.nums||[]).length||1, rmax:JOB.rmax||0, vmax:JOB.vmax||0, cross:JOB.cross||null};
  function covered(q,starts,W){ return starts.some(function(a){ return q-a>=2.5-1e-9&&a+W-q>=2.5-1e-9; }); }
  function fill(starts,W,max){
    var a=uniq(starts), out=[a[0]];
    for(var i=1;i<a.length;i++){
      var prev=out[out.length-1], g=a[i]-(prev+W);
      if(g>max+1e-9){ var k=Math.ceil((g-max)/(max+W)-1e-9), gg=(g-k*W)/(k+1); for(var j=1;j<=k;j++) out.push(r1(prev+W+j*gg+(j-1)*W)); }
      out.push(a[i]);
    }
    return out;
  }
  /* deska pod szwem: środkiem na szwie; gdy koliduje z inną deską — przesunięta, szew min. 2,5 od jej krawędzi; null = się nie da */
  function addSeams(starts,split,dir,W,lo,hi){
    var a=starts.slice();
    var SS=dir==='v'?svOf(split):shOf(split); if(!SS.length) return a;
    for(var i=0;i<SS.length;i++){
      var q=SS[i];
      if(covered(q,a,W)) continue;
      var best=null;
      for(var k=0;k<=Math.round((W-5)*10);k++){
        var x=r1(q-W+2.5+k/10);
        if(x<lo-1e-9||x+W>hi+1e-9) continue;
        if(a.some(function(b){ return x<b+W-1e-9&&b<x+W-1e-9; })) continue;
        var d=Math.abs(x-(q-W/2)); if(!best||d<best.d-1e-9) best={x:x,d:d};
      }
      if(!best) return null;
      a.push(best.x);
    }
    return a;
  }
  /* rama prostokątna: poziome (rails) przez całą szerokość x0..x1, pionowe odcinki między nimi */
  function frameRV(x0,x1,rails,verts,W){
    var b=[];
    rails.forEach(function(y){ b.push({r:[x0,y,x1,y+W],k:'rail',len:r1(x1-x0)}); });
    for(var i=0;i<rails.length-1;i++) verts.forEach(function(x){ b.push({r:[x,rails[i]+W,x+W,rails[i+1]],k:'vert',len:r1(rails[i+1]-rails[i]-W)}); });
    return b;
  }
  function svOf(sp){ return sp.dir==='v'?sp.seams:(sp.dir==='x'?sp.sv:[]); }
  function shOf(sp){ return sp.dir==='h'?sp.seams:(sp.dir==='x'?sp.sh:[]); }
  function cA(sp){ return sp.dir==='v'?sp.parts:(sp.dir==='x'?sp.cols:null); }
  function rA(sp){ return sp.dir==='h'?sp.parts:(sp.dir==='x'?sp.rows:null); }
  function arrChain(arr){ var t=[0], lb=[], a=0; arr.forEach(function(d){ a=r1(a+d); t.push(a); lb.push(f(d)); }); return {t:t,lb:lb}; }
  function mkX(cols,rows){ var sv=[],sh=[],a=0; for(var i=0;i<cols.length-1;i++){ a=r1(a+cols[i]); sv.push(a); } a=0; for(var j=0;j<rows.length-1;j++){ a=r1(a+rows[j]); sh.push(a); } return {dir:'x',cols:cols,rows:rows,sv:sv,sh:sh,parts:cols.concat(rows),seams:[]}; }
  function piecesOf(split,w,h){
    if(split.dir==='1') return [[0,0,w,h]];
    if(split.dir==='x'){ var g=[], y=0; split.rows.forEach(function(rh){ var x=0; split.cols.forEach(function(cw){ g.push([x,y,r1(x+cw),r1(y+rh)]); x=r1(x+cw); }); y=r1(y+rh); }); return g; }
    var out=[], a=0;
    split.parts.forEach(function(d){ if(split.dir==='v') out.push([a,0,r1(a+d),h]); else out.push([0,a,w,r1(a+d)]); a=r1(a+d); });
    return out;
  }

  /* ---------- podział paneli na kawałki z arkusza i układ na arkuszach ---------- */
  function splitOpts(w,h,A,B){
    if((w<=A+1e-9&&h<=B+1e-9)||(w<=B+1e-9&&h<=A+1e-9)) return [{dir:'1',parts:[w],seams:[]}];
    var out=[], sv=h<=B+1e-9?A:(h<=A+1e-9?B:0), sh=w<=B+1e-9?A:(w<=A+1e-9?B:0);
    function mk(dir,Sz,len){
      var n=Math.ceil(len/Sz-1e-9), res=[];
      if(n<2) return res;
      var rem=r1(len-Sz*(n-1)), std=[];
      for(var i=0;i<n-1;i++) std.push(Sz); std.push(rem); res.push(std);
      if(rem<Sz-0.05){
        var two=r1(Sz+rem), a=r1(Math.ceil(two*5)/10), bal=std.slice(0,n-2); bal.push(a); bal.push(r1(two-a)); res.push(bal);
        res.push([rem].concat(std.slice(0,n-1)));
      }
      return res.map(function(parts){ var seams=[], acc=0; for(var k=0;k<parts.length-1;k++){ acc=r1(acc+parts[k]); seams.push(acc); } return {dir:dir,parts:parts,seams:seams}; });
    }
    if(sv) out=out.concat(mk('v',sv,w));
    if(sh) out=out.concat(mk('h',sh,h));
    return out;
  }
  function pack(ps,A,B){
    var items=[];
    for(var i=0;i<ps.length;i++){
      var p=ps[i], ors=[[p.h,p.w],[p.w,p.h]].filter(function(o){ return o[0]<=A+1e-9&&o[1]<=B+1e-9; });
      if(!ors.length) return null;
      items.push({p:p,ors:ors,mx:Math.max.apply(null,ors.map(function(o){ return o[0]; })),my:Math.max.apply(null,ors.map(function(o){ return o[1]; }))});
    }
    items.sort(function(a,b){ return b.mx-a.mx||b.my-a.my; });
    var sheets=[];
    items.forEach(function(it){
      for(var si=0;si<sheets.length;si++){
        var sh=sheets[si];
        for(var k=0;k<sh.shelves.length;k++){
          var s=sh.shelves[k], best=null;
          it.ors.forEach(function(o){ var need=o[1]+(s.items.length?KERF:0); if(o[0]<=s.len+1e-9&&need<=s.room+1e-9){ var ws=s.len-o[0]; if(!best||ws<best.ws) best={ws:ws,o:o,need:need}; } });
          if(best){ s.items.push({p:it.p,la:best.o[0],lb:best.o[1],y0:r1(B-s.room+(s.items.length?KERF:0))}); s.room=r1(s.room-best.need); return; }
        }
      }
      var o=it.ors.slice().sort(function(a,b){ return a[0]-b[0]||b[1]-a[1]; })[0];
      for(var sj=0;sj<sheets.length;sj++){
        var sh2=sheets[sj], need=o[0]+KERF;
        if(sh2.used+need<=A+1e-9){ sh2.shelves.push({x0:r1(sh2.used+KERF),len:o[0],room:r1(B-o[1]),items:[{p:it.p,la:o[0],lb:o[1],y0:0}]}); sh2.used=r1(sh2.used+need); return; }
      }
      sheets.push({used:o[0],shelves:[{x0:0,len:o[0],room:r1(B-o[1]),items:[{p:it.p,la:o[0],lb:o[1],y0:0}]}]});
    });
    return sheets;
  }
  /* ramy paneli dla danego podziału płyty; null = szwu nie da się podeprzeć deską */
  function frames(kind,M,split){
    var W=M.W, s=M.s, L=M.L;
    if(kind==='sc'){
      var zr=r1(M.wallH-M.topOff);
      var r0=addSeams([0,r1(zr-W)],split,'h',W,0,zr), v0=addSeams([s,r1(L-s-W)],split,'v',W,s,r1(L-s));
      if(!r0||!v0) return null;
      var wr=fill(r0,W,JOB.rmax||RMAX), wv=fill(v0,W,JOB.vmax||VMAX);
      return {zr:zr,rails:wr,verts:wv,boards:frameRV(s,r1(L-s),wr,wv,W)};
    }
    if(kind==='cz'){
      var c0=addSeams([0,r1(M.czH-W)],split,'h',W,0,M.czH), c1=addSeams([0,r1(M.czW-W)],split,'v',W,0,M.czW);
      if(!c0||!c1) return null;
      var cr=fill(c0,W,JOB.rmax||RMAX), cv=fill(c1,W,JOB.vmax||VMAX);
      return {rails:cr,verts:cv,boards:frameRV(0,M.czW,cr,cv,W)};
    }
    var e=M.pl, l0=addSeams([e,r1(M.B-e-W)],split,'h',W,e,r1(M.B-e)), s0=addSeams([s,r1(L-s-W)],split,'v',W,s,r1(L-s));
    if(!l0||!s0) return null;
    var ll=fill(l0,W,VMAX), ls=fill(s0,W,VMAX), lb=[];
    ll.forEach(function(y){ lb.push({r:[s,y,r1(L-s),y+W],k:'rail',len:r1(L-2*s)}); });
    for(var q=0;q<ll.length-1;q++) ls.forEach(function(x){ lb.push({r:[x,ll[q]+W,x+W,ll[q+1]],k:'vert',len:r1(ll[q+1]-ll[q]-W)}); });
    return {longs:ll,shorts:ls,boards:lb};
  }
  function cutPlan(M,A,B){
    var P=[{k:'sc',lab:'Ściana',w:M.L,h:M.wallH,n:2*M.N},{k:'cz',lab:'Czoło',w:M.czW,h:M.czH,n:2*M.N},{k:'wi',lab:'Wieko',w:M.L,h:M.B,n:M.N}];
    function piecesFor(pn,sp){ var ps=[]; piecesOf(sp,pn.w,pn.h).forEach(function(r,pi){ for(var c=0;c<pn.n;c++) ps.push({k:pn.k,lab:pn.lab,w:r1(r[2]-r[0]),h:r1(r[3]-r[1]),pi:pi}); }); return ps; }
    var opts=P.map(function(pn){
      var o=(JOB.cross&&JOB.cross[pn.k]?[mkX(JOB.cross[pn.k].cols,JOB.cross[pn.k].rows)]:splitOpts(pn.w,pn.h,A,B)).map(function(sp){ var fr=frames(pn.k,M,sp); if(!fr) return null; var ps=piecesFor(pn,sp), sh=pack(ps,A,B); return sh?{sp:sp,fr:fr,n:sh.length,tiny:Math.min.apply(null,sp.parts)<8?1:0,b:fr.boards.length}:null; }).filter(Boolean);
      o.sort(function(a,b){ return a.n-b.n||a.tiny-b.tiny||a.b-b.b; });
      return o.slice(0,3);
    });
    if(opts.some(function(o){ return !o.length; })) return {bad:P.filter(function(pn,i){ return !opts[i].length; }).map(function(pn){ return pn.lab; })};
    var best=null, combo=[];
    (function rec(i){
      if(i===P.length){
        var ps=[]; P.forEach(function(pn,j){ ps=ps.concat(piecesFor(pn,combo[j].sp)); });
        var sh=pack(ps,A,B); if(!sh) return;
        var key=[sh.length,combo.reduce(function(t,c){ return t+c.tiny; },0),combo.reduce(function(t,c){ return t+c.b*(c===combo[1]||c===combo[0]?2:1); },0),ps.length];
        var better=!best; for(var q=0;!better&&q<key.length;q++){ if(key[q]<best.key[q]){ better=true; break; } if(key[q]>best.key[q]) break; }
        if(better) best={key:key,combo:combo.slice(),sheets:sh};
        return;
      }
      opts[i].forEach(function(o){ combo[i]=o; rec(i+1); });
    })(0);
    if(!best) return {bad:['układ']};
    var out={A:A,B:B,sheets:best.sheets,total:best.sheets.length,split:{},frames:{}};
    P.forEach(function(pn,j){ out.split[pn.k]=best.combo[j].sp; out.frames[pn.k]=best.combo[j].fr; });
    return out;
  }

  /* ---------- model skrzyni ze schematu ---------- */
  function model(p){
    var W=S.W, t=S.t, pl=S.pl, L=S.ext.L, B=S.ext.B, H=S.ext.H;
    var td=S.desk.t||t, s=r1(pl+t), zW=S.pop.h, zC=r1(S.pop.h+S.wzd.h), zD=r1(zC+td), zT=r1(H-pl);
    var wallH=r1(zT-zW), czH=r1(zT-zC), topOff=r1(t+S.pdd.h), zR=r1(zT-topOff);
    var M={W:W,t:t,td:td,pl:pl,L:L,B:B,H:H,s:s,zW:zW,zC:zC,zD:zD,zT:zT,wallH:wallH,czH:czH,topOff:topOff,zR:zR,N:Math.max(1,JOB.count||1)};
    M.odbN=S.odb.n>0?2:0;
    M.czW=r1(B-2*pl);
    M.dl=r1(B-2*s); M.span=r1(L-2*s); M.nFull=Math.floor(M.span/W+1e-9); M.rest=r1(M.span-M.nFull*W);
    M.nDeck=M.nFull+(M.rest>=0.5?1:0);
    M.odL=r1(B-2*s); M.pdL=r1(B-2*pl);
    var pb=S.pop.b, pn=S.pop.n, mode=S.pop.mode;
    M.peLit=r1((L-pn*pb-(pn-1)*S.pop.gap)/2);
    if(mode!=='konce'&&mode!=='miedzy') mode=(pn>1&&M.peLit>=0&&M.peLit<=S.pop.gap+0.05)?'miedzy':'konce';
    var peX=mode==='miedzy'?(L-pn*pb-(pn-1)*S.pop.gap)/2:S.pop.gap;
    M.popMode=mode; M.pe=r1(peX); M.popX=[];
    for(var i=0;i<pn;i++) M.popX.push(pn===1?(L-pb)/2:peX+i*(L-2*peX-pb)/(pn-1));
    M.popGap=r1(pn>1?(L-2*peX-pn*pb)/(pn-1):0);
    var wb=S.wzd.b, wn=S.wzd.n, wg=wn>1?(B-2*s-wn*wb)/(wn-1):0; M.wzdGap=r1(wg); M.wzdY=[];
    for(var j=0;j<wn;j++) M.wzdY.push(wn===1?(B-wb)/2:s+j*(wb+wg));
    var pdb=S.pdd.b; M.pdX=[];
    for(var d=0;d<S.pdd.n;d++) M.pdX.push(S.pdd.n===1?(L-pdb)/2:s+d*(L-2*s-pdb)/(S.pdd.n-1));
    M.inL=r1(L-2*s-M.odbN*S.odb.b); M.inB=r1(B-2*s); M.inH=r1(zR-zD);
    M.dgS=dg(L,wallH); M.dgC=dg(M.czW,czH); M.dgW=dg(L,B); M.dgP=dg(L,M.dl);
    M.thick=Math.round((t+pl)*10); M.seamExtra=false;
    // płyty i ramy
    M.cut=cutPlan(M,Math.max(p.SA,p.SB),Math.min(p.SA,p.SB));
    var one={dir:'1',parts:[0],seams:[]}, cs=M.cut.split||{}, cf=M.cut.frames||{};
    var spS=cs.sc||one, spC=cs.cz||one, spW=cs.wi||one;
    var fS=cf.sc||frames('sc',M,one), fC=cf.cz||frames('cz',M,one), fW=cf.wi||frames('wi',M,one);
    M.wall={w:L,h:wallH,zr:fS.zr,split:spS,pieces:piecesOf(spS,L,wallH),rails:fS.rails,verts:fS.verts,boards:fS.boards};
    M.czo={ref:' od boku',w:M.czW,h:czH,split:spC,pieces:piecesOf(spC,M.czW,czH),rails:fC.rails,verts:fC.verts,boards:fC.boards};
    M.lid={w:L,h:B,split:spW,pieces:piecesOf(spW,L,B),longs:fW.longs,shorts:fW.shorts,boards:fW.boards};
    return M;
  }

  /* ---------- rysunki 2D ---------- */
  function rect(x,y,w,h,c,extra){ return '<rect class="'+c+'" x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(w)+'" height="'+r1(h)+'"'+(extra||'')+'/>'; }
  function line(x1,y1,x2,y2,c){ return '<line class="'+c+'" x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'"/>'; }
  function txt(x,y,t,c,anchor,extra){ return '<text class="'+c+'" x="'+r1(x)+'" y="'+r1(y)+'"'+(anchor?' text-anchor="'+anchor+'"':'')+(extra||'')+'>'+t+'</text>'; }
  function chainV(s,t,x,Y,lb,left){
    var an=left?'end':'start', dx=left?-7:7;
    s.push(line(x,Y(t[0]),x,Y(t[t.length-1]),'dim'));
    t.forEach(function(v){ s.push(line(x-5,Y(v),x+5,Y(v),'dim')); });
    var last=t.length-2;
    for(var i=0;i<t.length-1;i++){
      var d=t[i+1]-t[i], lab=lb?lb[i]:f(d); if(!lab) continue;
      var h=Math.abs(Y(t[i])-Y(t[i+1])), py=(Y(t[i])+Y(t[i+1]))/2;
      if(h>=13||t.length===2) s.push(txt(x+dx,py,lab,'dimt',an,' dy=".35em"'));
      else if(i===last) s.push(txt(x+dx,Y(t[i+1])-7,lab,'dimt',an));
      else if(i===0) s.push(txt(x+dx,Y(t[0])+15,lab,'dimt',an));
    }
  }
  function chainH(s,t,y,X,above,lb){
    s.push(line(X(t[0]),y,X(t[t.length-1]),y,'dim'));
    t.forEach(function(v){ s.push(line(X(v),y-5,X(v),y+5,'dim')); });
    var ty=above?y-7:y+16, last=t.length-2;
    for(var i=0;i<t.length-1;i++){
      var d=t[i+1]-t[i], lab=lb?lb[i]:f(d); if(!lab) continue;
      var px=(X(t[i])+X(t[i+1]))/2, w=X(t[i+1])-X(t[i]), need=String(lab).length*7.4+6;
      if(w>=need||t.length===2) s.push(txt(px,ty,lab,'dimt','middle'));
      else if(i===0) s.push(txt(X(t[0])-4,ty,lab,'dimt','end'));
      else if(i===last) s.push(txt(X(t[i+1])+4,ty,lab,'dimt','start'));
    }
  }
  function spread(ys,gap){ var o=ys.slice(); for(var i=1;i<o.length;i++) if(o[i]<o[i-1]+gap) o[i]=o[i-1]+gap; return o; }
  function chainOf(starts,w,total,first,last){
    var t=[0], lb=[], prev=0, fd=function(d){ return d<0.05?'':f(d); };
    starts.forEach(function(x,i){ if(x>prev+0.05||i===0){ t.push(x); lb.push(i===0?(first==null?fd(x):first):fd(x-prev)); } t.push(r1(x+w)); lb.push(''); prev=x+w; });
    if(total-prev>0.05){ t.push(total); lb.push(last==null?fd(total-prev):last); }
    return {t:t,lb:lb};
  }
  function partsChain(split,total){ var t=[0], lb=[], a=0; split.parts.forEach(function(d){ a=r1(a+d); t.push(a); lb.push(f(d)); }); return {t:t,lb:lb}; }
  function fig2d(o){
    var k=o.k, ml=o.ml==null?44:o.ml, mr=o.mr==null?58:o.mr, mt=o.mt==null?34:o.mt, mb=o.mb==null?44:o.mb;
    var X=function(x){ return ml+k*x; }, Y=function(y){ return mt+k*(o.h-y); };
    var vw=ml+k*o.w+mr, vh=mt+k*o.h+mb, s=[], id='hz'+(++uid);
    s.push('<defs><pattern id="'+id+'" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="hz"/></pattern></defs>');
    if(o.plate) s.push(rect(X(0),Y(o.h),k*o.w,k*o.h,o.plate));
    (o.pieces||[]).forEach(function(pc){ s.push(rect(X(pc[0]),Y(pc[3]),k*(pc[2]-pc[0]),k*(pc[3]-pc[1]),'ply')); });
    (o.parts||[]).forEach(function(bd){
      var cls=bd[5]||'brd', x=X(bd[0]), y=Y(bd[3]), w=k*(bd[2]-bd[0]), h=k*(bd[3]-bd[1]);
      if(cls==='odb'){ s.push(rect(x,y,w,h,'tim')); s.push(rect(x,y,w,h,'hzf',' fill="url(#'+id+')"')); }
      else s.push(rect(x,y,w,h,cls));
      if(bd[4]){
        var cx=x+w/2, cy=y+h/2, vert=h>w, room=vert?h:w, thick=vert?w:h, need=String(bd[4]).length*7+8;
        if(room>=need&&thick>=11) s.push(txt(cx,cy,bd[4],cls==='ghr'?'gt':'bl','middle',' dy=".35em"'+(vert?' transform="rotate(-90 '+r1(cx)+' '+r1(cy)+')"':'')));
      }
    });
    (o.seams||[]).forEach(function(sm){
      if(sm.dir==='v') s.push(line(X(sm.at),Y(o.h)-5,X(sm.at),Y(0)+5,'seam'));
      else s.push(line(X(0)-5,Y(sm.at),X(o.w)+5,Y(sm.at),'seam'));
    });
    (o.texts||[]).forEach(function(tt){ s.push(txt(X(tt[0]),Y(tt[1]),tt[2],tt[3]||'gt','middle',' dy=".35em"')); });
    if(o.right) chainV(s,o.right,X(o.w)+14,Y,o.rightL);
    if(o.left) chainV(s,o.left,X(0)-14,Y,o.leftL,true);
    if(o.bottom) chainH(s,o.bottom,Y(0)+16,X,false,o.bottomL);
    if(o.top) chainH(s,o.top,Y(o.h)-16,X,true,o.topL);
    if(o.stack){
      var xs=X(o.w)+10, items=o.stack.map(function(g,i){ return {y:(Y(g[0])+Y(g[1]))/2,y0:Y(g[0]),y1:Y(g[1]),n:i+1}; });
      items.sort(function(a,b){ return a.y-b.y; });
      var ys=spread(items.map(function(i){ return i.y; }),19);
      items.forEach(function(it,i){
        s.push(line(xs-4,it.y0,xs+4,it.y0,'dim')); s.push(line(xs-4,it.y1,xs+4,it.y1,'dim'));
        s.push(line(xs,it.y1,xs,it.y0,'dim'));
        s.push(line(xs,it.y,xs+12,ys[i],'dim'));
        s.push('<g class="cn"><circle cx="'+r1(xs+21)+'" cy="'+r1(ys[i])+'" r="9"/><text x="'+r1(xs+21)+'" y="'+r1(ys[i])+'" dy=".35em" text-anchor="middle">'+it.n+'</text></g>');
      });
    }
    if(o.up) s.push(txt(X(o.w/2),Y(o.h)-(o.top?40:8),'▲ GÓRA','up','middle'));
    return '<svg class="pnl'+(o.wide?' wide':'')+(o.nat?' nat':'')+'" viewBox="0 0 '+r1(vw)+' '+r1(vh)+'"'+(o.nat?' style="max-width:'+Math.round(vw)+'px"':'')+' role="img" aria-label="'+esc(o.aria)+'">'+s.join('')+'</svg>';
  }
  function seamList(split){ return svOf(split).map(function(q){ return {dir:'v',at:q}; }).concat(shOf(split).map(function(q){ return {dir:'h',at:q}; })); }
  function panelFig(P,o){ // P: panel (wall/czo/lid) z kawałkami, deskami i szwami
    var sp0=P.split, parts=P.boards.map(function(b){ var r=b.r, cut=svOf(sp0).some(function(q){ return q>r[0]&&q<r[2]&&(r[3]-r[1])>(r[2]-r[0]); })||shOf(sp0).some(function(q){ return q>r[1]&&q<r[3]&&(r[2]-r[0])>(r[3]-r[1]); }); return [r[0],r[1],r[2],r[3],cut?'':f(b.len)]; });
    var sp=P.split, pc=cA(sp)?arrChain(cA(sp)):null, pv=rA(sp)?arrChain(rA(sp)):null;
    return fig2d({w:P.w,h:P.h,k:o.k,ml:pv?52:34,mr:56,mt:pc?(o.up?52:30):(o.up?30:16),mb:44,pieces:P.pieces,parts:parts,seams:seamList(sp),
      right:o.right.t,rightL:o.right.lb,bottom:o.bottom.t,bottomL:o.bottom.lb,top:pc?pc.t:null,topL:pc?pc.lb:null,left:pv?pv.t:null,leftL:pv?pv.lb:null,
      up:o.up,wide:true,aria:o.aria});
  }
  function figSciana(M){ var P=M.wall;
    return panelFig(P,{k:1.05,up:true,right:chainOf(P.rails,M.W,P.h,'',null),bottom:chainOf(P.verts,M.W,P.w),
      aria:'Ściana od strony ramy: płyta '+f(P.w)+' na '+f(P.h)+(P.pieces.length>1?' z '+P.pieces.length+' kawałków':'')+', poziome '+f(M.L-2*M.s)+', u góry '+f(M.topOff)+' cm wolnego, od końców '+f(M.s)}); }
  function figCzolo(M){ var P=M.czo;
    return panelFig(P,{k:1.7,up:false,right:chainOf(P.rails,M.W,P.h,'',''),bottom:chainOf(P.verts,M.W,P.w,'',''),
      aria:'Czoło od strony ramy: płyta '+f(P.w)+' na '+f(P.h)+(P.pieces.length>1?' z '+P.pieces.length+' kawałków':'')+', rama równo z krawędziami'}); }
  function figWieko(M){ var P=M.lid;
    return panelFig(P,{k:1.05,up:false,right:chainOf(P.longs,M.W,P.h),bottom:chainOf(P.shorts,M.W,P.w),
      aria:'Wieko od spodu: płyta '+f(P.w)+' na '+f(P.h)+(P.pieces.length>1?' z '+P.pieces.length+' kawałków':'')+', dłuższe deski 1 cm od krawędzi, krótsze na końcach i pod szwami'}); }

  function podLab(M,gL,yT){ /* napis z ilością desek tylko, gdy mieści się między krawędziakami */
    var lab=M.nDeck+' × '+f(M.dl), k=1.05, tw=lab.length*6.8+8, cw=(gL[1]-gL[0])*k, ch=(M.wzdY.length>1?M.wzdGap:(M.B-M.s-M.wzdY[0]-S.wzd.b))*k;
    return tw<=cw&&ch>=16?[[(gL[0]+gL[1])/2,yT,lab,'gt']]:[]; }
  function figPodstawa(M){
    var P=[], s=M.s, L=M.L, B=M.B;
    M.popX.forEach(function(x){ P.push([x,0,x+S.pop.b,B,'','tim']); });
    M.wzdY.forEach(function(y){ P.push([0,y,L,y+S.wzd.b,'','tim']); });
    P.push([s,s,L-s,B-s,'','dkz']);
    var ob=M.odbN?S.odb.b:0, gaps=[[s+ob,M.popX[0]]];
    for(var gi=0;gi<M.popX.length-1;gi++) gaps.push([M.popX[gi]+S.pop.b,M.popX[gi+1]]);
    gaps.push([M.popX[M.popX.length-1]+S.pop.b,L-s-ob]);
    gaps.sort(function(a,b){ return (b[1]-b[0])-(a[1]-a[0]); });
    var gL=gaps[0], gB=gaps[1]||gaps[0], nb=Math.max(0,Math.min(4,Math.floor((gB[1]-gB[0]-2)/M.W)));
    var x0=gB[0]+((gB[1]-gB[0])-nb*M.W)/2;
    for(var i=0;i<nb;i++) P.push([x0+i*M.W,s,x0+(i+1)*M.W,B-s,'','dko']);
    if(M.odbN){ P.push([s,s,s+S.odb.b,B-s,'','odb']); P.push([L-s-S.odb.b,s,L-s,B-s,'','odb']); }
    var cb=chainOf(M.popX,S.pop.b,L);
    var yT=M.wzdY.length>1?(M.wzdY[M.wzdY.length-2]+S.wzd.b+M.wzdY[M.wzdY.length-1])/2:(M.wzdY[0]+S.wzd.b+B)/2;
    var cw=chainOf(M.wzdY,S.wzd.b,B,null,'');
    return fig2d({w:L,h:B,k:1.05,ml:34,mr:56,mt:36,mb:44,parts:P,bottom:cb.t,bottomL:cb.lb,
      top:ob?[0,s,s+ob,L-s-ob,L-s,L]:[0,s,L-s,L],topL:ob?[f(s),'',f(M.inL),'','']:[f(s),f(M.inL),''],right:cw.t,rightL:cw.lb,wide:true,
      texts:podLab(M,gL,yT),
      aria:'Podstawa z góry: '+S.pop.n+' poprzeczne '+f(M.B)+', '+S.wzd.n+' wzdłużne '+f(M.L)+', deski podłogi '+f(M.dl)+(M.odbN?' i odbojnice przy końcach':'')});
  }
  function figPrzekroj(M){
    var P=[], B=M.B, s=M.s, pl=M.pl, e=M.pl, W=M.W;
    P.push([0,0,B,M.zW,'poprzeczna','tim']);
    M.wzdY.forEach(function(y){ P.push([y,M.zW,y+S.wzd.b,M.zC,'','tim']); });
    P.push([s,M.zC,B-s,M.zD,'','brd']);
    if(M.odbN) P.push([s,M.zD,B-s,M.zD+S.odb.h,'odbojnica','tim']);
    P.push([0,M.zW,pl,M.zT,'','ply']); P.push([B-pl,M.zW,B,M.zT,'','ply']);
    P.push([pl,M.zW,s,M.zR,'','brd']); P.push([B-s,M.zW,B-pl,M.zR,'','brd']);
    P.push([pl,M.zR,B-pl,M.zR+S.pdd.h,'','tim']);
    P.push([e,M.zT-M.t,e+W,M.zT,'','brd']); P.push([B-e-W,M.zT-M.t,B-e,M.zT,'','brd']); P.push([e+W,M.zT-M.t,B-e-W,M.zT,'','brd']);
    P.push([0,M.zT,B,M.H,'','ply']);
    var gy=(B-S.inn.B)/2;
    if(S.inn.B>0&&S.inn.H>0){ var gz=M.zD+(M.odbN?S.odb.h:0)+1; P.push([gy,gz,gy+S.inn.B,gz+Math.min(S.inn.H,M.zR-gz),'towar '+f(S.inn.B)+' × '+f(S.inn.H),'ghr']); }
    var k=Math.min(2.9,300/B,400/M.H);
    return fig2d({w:B,h:M.H,k:k,ml:34,mr:44,mt:14,mb:40,parts:P,bottom:[0,s,B-s,B],bottomL:[f(s),f(M.inB),f(s)],
      stack:[[M.H,M.zT,'płyta wieka '+f(M.pl)],[M.zT,M.zT-M.t,'rama wieka '+f(M.t)],[M.zR+S.pdd.h,M.zR,'poddachowa '+S.pdd.h],
        [M.zR,M.zD,'wnętrze '+f(M.inH)],[M.zD,M.zC,'deska podłogi '+f(M.td)],[M.zC,M.zW,'wzdłużna '+S.wzd.h],[M.zW,0,'poprzeczna '+S.pop.h]],
      aria:'Przekrój w poprzek skrzyni bez czoła: od dołu poprzeczna, wzdłużne, deska podłogi, odbojnica, ściany z ramą, poddachowa, rama wieka i płyta'});
  }

  /* ---------- arkusz ---------- */
  function sheetSig(sh){ return sh.shelves.map(function(sl){ return sl.len+':'+sl.items.map(function(it){ return it.p.lab+it.p.w+'x'+it.p.h; }).join(','); }).join('|'); }
  function sheetSvg(sh,A,B){
    var k=330/A, m=10, vw=A*k+2*m, vh=B*k+2*m, s=[], id='hs'+(++uid);
    s.push('<defs><pattern id="'+id+'" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="hl"/></pattern></defs>');
    s.push(rect(m,m,A*k,B*k,'sbg')); s.push(rect(m,m,A*k,B*k,'hzf',' fill="url(#'+id+')"'));
    var names=[];
    sh.shelves.forEach(function(sl){ sl.items.forEach(function(it){
      var x=m+sl.x0*k, y=m+it.y0*k, w=it.la*k, h=it.lb*k, dm=f(it.p.w)+' × '+f(it.p.h);
      s.push(rect(x,y,w,h,'pc'));
      if(w>=70&&h>=36){ s.push(txt(x+w/2,y+h/2-6,it.p.lab,'pt','middle')); s.push(txt(x+w/2,y+h/2+11,dm,'ps','middle')); }
      else if(h>=15&&w>=dm.length*7.3+6) s.push(txt(x+w/2,y+h/2,dm,'ps','middle',' dy=".35em"'));
      else if(w>=15&&h>=dm.length*7.3+6) s.push(txt(x+w/2,y+h/2,dm,'ps','middle',' dy=".35em" transform="rotate(-90 '+r1(x+w/2)+' '+r1(y+h/2)+')"'));
      names.push(it.p.lab.toLowerCase()+' '+dm);
    }); });
    s.push(rect(m,m,A*k,B*k,'shf'));
    s.push(line(m,m,m+A*k,m,'fe')); s.push(line(m,m,m,m+B*k,'fe'));
    return '<svg class="sh" viewBox="0 0 '+r1(vw)+' '+r1(vh)+'" role="img" aria-label="'+esc('Arkusz '+f(A)+' na '+f(B)+': '+names.join(', '))+'">'+s.join('')+'</svg>';
  }
  function sheetSteps(sh,A,B){
    var out=[];
    sh.shelves.forEach(function(sl){
      if(sl.len<A-0.5||sh.shelves.length>1) out.push('W poprzek na <b>'+f(sl.len)+'</b>.');
      var full=sl.items.length===1&&sl.items[0].lb>=B-0.5;
      if(!full) out.push('Wzdłuż: <b>'+sl.items.map(function(it){ return f(it.lb); }).join(' · ')+'</b>.');
      var sk={}, so=[]; sl.items.forEach(function(it){ if(it.la<sl.len-0.5){ var key=f(it.lb)+' na '+f(it.la); if(!sk[key]){ sk[key]=0; so.push(key); } sk[key]++; } });
      if(so.length) out.push('Skróć: '+so.map(function(k){ return (sk[k]>1?sk[k]+' × ':'')+'<b>'+k+'</b>'; }).join(', ')+'.');
    });
    var restA=r1(A-sh.used), rooms=sh.shelves.filter(function(sl){ return sl.room>=2; }).map(function(sl){ return f(sl.room)+' × '+f(sl.len); });
    var rest=[]; if(restA>=2) rest.push(f(restA)+' × '+f(B)); rest=rest.concat(rooms);
    if(rest.length) out.push('Zostaje '+joinI(rest)+'.');
    return out;
  }

  /* ---------- izometria ---------- */
  var C30=Math.cos(Math.PI/6);
  function Iso(K){ this.K=K; this.el=[]; this.bb=[1e9,1e9,-1e9,-1e9]; this.pg=[]; this.tb=[]; this.ln=[]; }
  function segHit(s,x0,y0,x1,y1){ var t0=0,t1=1,dx=s[2]-s[0],dy=s[3]-s[1],p=[-dx,dx,-dy,dy],q=[s[0]-x0,x1-s[0],s[1]-y0,y1-s[1]];
    for(var i=0;i<4;i++){ if(Math.abs(p[i])<1e-9){ if(q[i]<0) return false; } else { var r=q[i]/p[i]; if(p[i]<0){ if(r>t1) return false; if(r>t0) t0=r; } else { if(r<t0) return false; if(r<t1) t1=r; } } }
    return true; }
  function inPoly(x,y,P){ var c=false; for(var i=0,j=P.length-1;i<P.length;j=i++){ var xi=P[i][0], yi=P[i][1], xj=P[j][0], yj=P[j][1]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) c=!c; } return c; }
  Iso.prototype.P=function(x,y,z){ return [(x-y)*C30*this.K,((x+y)*0.5-z)*this.K]; };
  Iso.prototype.ext=function(x0,y0,x1,y1){ var b=this.bb; if(x1==null){ x1=x0; y1=y0; } b[0]=Math.min(b[0],x0,x1); b[1]=Math.min(b[1],y0,y1); b[2]=Math.max(b[2],x0,x1); b[3]=Math.max(b[3],y0,y1); };
  Iso.prototype.poly=function(pts,cls){ var self=this, pp=[]; var s=pts.map(function(p){ var q=self.P(p[0],p[1],p[2]); pp.push(q); self.ext(q[0],q[1]); return r1(q[0])+','+r1(q[1]); }).join(' '); if(cls!=='gh') this.pg.push(pp); this.el.push('<polygon class="'+cls+'" points="'+s+'"/>'); };
  Iso.prototype.hit=function(x0,y0,x1,y1){ var n=0, self=this; for(var a=0;a<=6;a++) for(var c=0;c<=2;c++){ var x=x0+(x1-x0)*a/6, y=y0+(y1-y0)*c/2; if(self.pg.some(function(P){ return inPoly(x,y,P); })) n++; } self.tb.forEach(function(b){ if(x0<b[2]&&b[0]<x1&&y0<b[3]&&b[1]<y1) n+=5; }); self.ln.forEach(function(s){ if(segHit(s,x0,y0,x1,y1)) n+=3; }); return n; };
  function faces(b){ var x0=b[0],x1=b[1],y0=b[2],y1=b[3],z0=b[4],z1=b[5];
    return [['t',[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]],['y',[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]],['x',[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]]]; }
  function paintOrder(bs,iso){
    var n=bs.length, E=1e-6, i, j;
    var sb=bs.map(function(b){ var xs=[],ys=[]; [b[0],b[1]].forEach(function(x){ [b[2],b[3]].forEach(function(y){ [b[4],b[5]].forEach(function(z){ var q=iso.P(x,y,z); xs.push(q[0]); ys.push(q[1]); }); }); });
      return [Math.min.apply(null,xs),Math.max.apply(null,xs),Math.min.apply(null,ys),Math.max.apply(null,ys)]; });
    var succ=[],indeg=[]; for(i=0;i<n;i++){ succ.push([]); indeg.push(0); }
    for(i=0;i<n;i++) for(j=i+1;j<n;j++){
      var a=sb[i], c=sb[j];
      if(a[1]<=c[0]+E||c[1]<=a[0]+E||a[3]<=c[2]+E||c[3]<=a[2]+E) continue;
      var A=bs[i], B=bs[j], dir=0, conf=false;
      for(var ax=0;ax<3;ax++){ var d=0; if(A[2*ax+1]<=B[2*ax]+E) d=1; else if(B[2*ax+1]<=A[2*ax]+E) d=-1; if(d){ if(!dir) dir=d; else if(dir!==d) conf=true; } }
      if(dir&&!conf){ if(dir>0){ succ[i].push(j); indeg[j]++; } else { succ[j].push(i); indeg[i]++; } }
    }
    var key=function(k){ var b=bs[k]; return b[0]+b[2]+b[4]; };
    var done=[], out=[], ready=[];
    for(i=0;i<n;i++){ done.push(false); if(!indeg[i]) ready.push(i); }
    while(out.length<n){
      if(!ready.length){ var rest=[]; for(i=0;i<n;i++) if(!done[i]) rest.push(i); rest.sort(function(p,q){ return key(p)-key(q); }); ready.push(rest[0]); }
      ready.sort(function(p,q){ return key(p)-key(q); });
      var k=ready.shift(); if(done[k]) continue; done[k]=true; out.push(k);
      succ[k].forEach(function(m){ indeg[m]--; if(indeg[m]<=0&&!done[m]&&ready.indexOf(m)<0) ready.push(m); });
    }
    return out;
  }
  Iso.prototype.boxes=function(items){ var self=this; paintOrder(items.map(function(i){ return i.b; }),this).forEach(function(ix){ var it=items[ix], mat=it.st==='n'?it.m:'o'; faces(it.b).forEach(function(fc){ self.poly(fc[1],fc[0]+' '+mat); }); }); };
  Iso.prototype.ghost=function(b){ var self=this; faces(b).forEach(function(fc){ self.poly(fc[1],'gh'); }); };
  Iso.prototype.line=function(p,q,cls){ var a=this.P(p[0],p[1],p[2]), c=this.P(q[0],q[1],q[2]); this.ext(a[0],a[1],c[0],c[1]); this.ln.push([a[0],a[1],c[0],c[1]]); this.el.push('<line class="'+cls+'" x1="'+r1(a[0])+'" y1="'+r1(a[1])+'" x2="'+r1(c[0])+'" y2="'+r1(c[1])+'"/>'); };
  Iso.prototype.dot=function(p){ var a=this.P(p[0],p[1],p[2]); this.ext(a[0],a[1]); this.el.push('<circle class="nd" cx="'+r1(a[0])+'" cy="'+r1(a[1])+'" r="2.4"/>'); };
  Iso.prototype.text=function(X,Y,t,cls,anchor,cw){ anchor=anchor||'middle'; cw=cw||7.6; var w=String(t).length*cw, x0=anchor==='middle'?X-w/2:(anchor==='end'?X-w:X); this.ext(x0,Y-8,x0+w,Y+8); this.tb.push([x0,Y-7,x0+w,Y+7]); this.el.push('<text class="'+cls+'" x="'+r1(X)+'" y="'+r1(Y)+'" dy=".35em" text-anchor="'+anchor+'">'+t+'</text>'); };
  Iso.prototype.dim=function(axis,ticks,base,off,labels){
    var self=this, ax='xyz'.indexOf(axis);
    function pt(t,fc){ var p=base.slice(); p[ax]=t; return [p[0]+off[0]*fc,p[1]+off[1]*fc,p[2]+off[2]*fc]; }
    ticks.forEach(function(t){ self.line(pt(t,0.2),pt(t,1.15),'dl'); });
    self.line(pt(ticks[0],1),pt(ticks[ticks.length-1],1),'dl');
    ticks.forEach(function(t){ var q=self.P.apply(self,pt(t,1)); self.el.push('<circle class="dd" cx="'+r1(q[0])+'" cy="'+r1(q[1])+'" r="1.8"/>'); });
    var o0=this.P(0,0,0), o1=this.P(off[0],off[1],off[2]), ux=o1[0]-o0[0], uy=o1[1]-o0[1], L=Math.sqrt(ux*ux+uy*uy)||1; ux/=L; uy/=L;
    var last=ticks.length-2;
    for(var i=0;i<ticks.length-1;i++){
      var a=ticks[i], c=ticks[i+1], lab=labels?labels[i]:f(c-a); if(!lab) continue;
      var A=this.P.apply(this,pt(a,1)), B=this.P.apply(this,pt(c,1)), dx=B[0]-A[0], dy=B[1]-A[1], sl=Math.sqrt(dx*dx+dy*dy)||1;
      var w=String(lab).length*7.8, h=14, small=sl<(axis==='z'?10:Math.max(22,w*0.8));
      if(small&&ticks.length>2){
        if(i!==0&&i!==last) continue;
        var ex=dx/sl, ey=dy/sl, sp=Math.abs(ex)*w/2+Math.abs(ey)*h/2+6, E=i===0?A:B, sg=i===0?-1:1;
        this.text(E[0]+sg*ex*sp,E[1]+sg*ey*sp,lab,'dt','middle',7.8);
      } else if(axis==='z'){
        this.text((A[0]+B[0])/2+ux*9,(A[1]+B[1])/2+uy*9,lab,'dt',ux>0.3?'start':(ux<-0.3?'end':'middle'),7.8);
      } else {
        var nx=-dy/sl, ny=dx/sl; if(nx*ux+ny*uy<0){ nx=-nx; ny=-ny; }
        var sq=Math.abs(nx)*w/2+Math.abs(ny)*h/2+3;
        this.text((A[0]+B[0])/2+nx*sq,(A[1]+B[1])/2+ny*sq,lab,'dt','middle',7.8);
      }
    }
  };
  /* odnośnik z napisem: preferowane przesunięcie, a gdy napis wchodzi na bryłę lub inny napis — najlepsza z kilku alternatyw */
  Iso.prototype.lead=function(p,dx,dy,t,anchor){ anchor=anchor||'start'; var a=this.P(p[0],p[1],p[2]), self=this, w=String(t).length*7.4;
    var flip=function(an){ return an==='start'?'end':(an==='end'?'start':'middle'); };
    var cands=[[dx,dy,anchor],[dx*1.6,dy*1.6,anchor],[-dx,dy,flip(anchor)],[dx,-dy,anchor],[-dx,-dy,flip(anchor)],[dx*2.2,dy,anchor],[dx,dy*2.2,anchor],[-dx*1.6,dy*1.6,flip(anchor)],[dx*1.6,-dy*1.6,anchor],[-dx*2.2,-dy,flip(anchor)]];
    var best=null;
    cands.forEach(function(cd){ var an=cd[2], tx=a[0]+cd[0]+(an==='start'?5:(an==='end'?-5:0)), ty=a[1]+cd[1]+(an==='middle'?(cd[1]<0?-9:9):0), x0=an==='middle'?tx-w/2:(an==='end'?tx-w:tx);
      var sc=self.hit(x0,ty-7,x0+w,ty+7); if(!best||sc<best.sc) best={sc:sc,cd:cd,tx:tx,ty:ty}; });
    var c=best.cd; this.ext(a[0],a[1],a[0]+c[0],a[1]+c[1]);
    this.el.push('<line class="ll" x1="'+r1(a[0])+'" y1="'+r1(a[1])+'" x2="'+r1(a[0]+c[0])+'" y2="'+r1(a[1]+c[1])+'"/><circle class="ld" cx="'+r1(a[0])+'" cy="'+r1(a[1])+'" r="2.6"/>');
    this.text(best.tx,best.ty,t,'lt',c[2],7.4); };
  Iso.prototype.svg=function(aria,cls){ var m=8, b=this.bb; return '<svg class="iso'+(cls?' '+cls:'')+'" viewBox="'+r1(b[0]-m)+' '+r1(b[1]-m)+' '+r1(b[2]-b[0]+2*m)+' '+r1(b[3]-b[1]+2*m)+'" role="img" aria-label="'+esc(aria)+'">'+this.el.join('')+'</svg>'; };
  function Bx(x0,x1,y0,y1,z0,z1,m,st,tag){ return {b:[x0,x1,y0,y1,z0,z1],m:m,st:st,tag:tag||''}; }
  function items(arr,st){ return arr.map(function(a){ return {b:a.slice(0,6),m:a[6],st:st}; }); }
  function dotsOn(d,b){ var lx=b[1]-b[0], ly=b[3]-b[2], z=b[5], fr=(Math.max(lx,ly)>=60)?[0.12,0.5,0.88]:[0.25,0.75];
    fr.forEach(function(q){ if(lx>=ly) d.dot([b[0]+lx*q,(b[2]+b[3])/2,z]); else d.dot([(b[0]+b[1])/2,b[2]+ly*q,z]); }); }
  function stepCards(list){
    return list.map(function(s,i){
      return '<li class="ck-st"><div class="ck-sth"><span class="ck-stn">'+(i+1)+'</span><h4>'+s.t+'</h4></div><figure class="ck-stf">'+s.svg+'</figure><p class="ck-stp">'+s.li.join(' ')+'</p></li>';
    }).join('');
  }

  /* ---------- panele: płyta z kawałków, rama, gwoździe ---------- */
  function seamRows(q,a,b){ return [(Math.max(a,q-5)+q)/2,(q+Math.min(b,q+5))/2]; }
  function panelIso(P,o){
    var t=S.t;
    function plates(st,mir,z0){ return P.pieces.map(function(q){ var y0=mir?P.h-q[3]:q[1], y1=mir?P.h-q[1]:q[3]; return Bx(q[0],q[2],y0,y1,z0,z0+1,'ply',st); }); }
    function frame(st,z0,mir){ return P.boards.map(function(b){ var y0=mir?P.h-b.r[3]:b.r[1], y1=mir?P.h-b.r[1]:b.r[3]; return Bx(b.r[0],b.r[2],y0,y1,z0,z0+t,'brd',st); }); }
    var d1=new Iso(o.K); d1.boxes(plates('n',false,0)); o.dims1(d1); if(o.lead1) o.lead1(d1);
    var d2=new Iso(o.K); d2.boxes(plates('o',false,0).concat(frame('n',1,false))); o.dims2(d2);
    var d3=new Iso(o.K), fr=frame('o',1,false); d3.boxes(plates('o',false,0).concat(fr)); fr.forEach(function(it){ dotsOn(d3,it.b); });
    var d4=new Iso(o.K); d4.boxes(frame('o',0,true).concat(plates('o',true,t)));
    var zt=t+1, sp=P.split;
    P.boards.forEach(function(b){
      var r=b.r, y0=P.h-r[3], y1=P.h-r[1], horiz=(r[2]-r[0])>=(r[3]-r[1]);
      var qs=horiz?shOf(sp).filter(function(q){ return q-r[1]>=2.5&&r[3]-q>=2.5; }):svOf(sp).filter(function(q){ return q-r[0]>=2.5&&r[2]-q>=2.5; });
      if(horiz){
        if(qs.length) seamRows(qs[0],r[1],r[3]).forEach(function(yy){ var ym=P.h-yy; d4.line([r[0],ym,zt],[r[2],ym,zt],'nl'); });
        else { var yc=(y0+y1)/2; d4.line([r[0],yc,zt],[r[2],yc,zt],'nl'); }
      } else {
        if(qs.length) seamRows(qs[0],r[0],r[2]).forEach(function(xx){ d4.line([xx,y0,zt],[xx,y1,zt],'nl'); });
        else { var xc=(r[0]+r[2])/2; d4.line([xc,y0,zt],[xc,y1,zt],'nl'); }
      }
    });
    if(o.lead4) o.lead4(d4,zt);
    return [d1,d2,d3,d4];
  }
  function plateTxt(P){ var sp=P.split; if(sp.dir==='x') return 'Kawałki <b>'+sp.cols.map(f).join(' + ')+'</b> × <b>'+sp.rows.map(f).join(' + ')+'</b>'; return sp.dir==='1'?'Płyta <b>'+f(P.w)+' × '+f(P.h)+'</b>':'Kawałki <b>'+sp.parts.map(f).join(' + ')+'</b>'; }
  function vertsOf(P){ return uniq(P.boards.filter(function(b){ return b.k==='vert'; }).map(function(b){ return b.len; })).map(f).join('</b> i <b>'); }
  var NAILS='2–3 na deskę, krótsze niż <b>'; 
  function refOf(P){ return P.split.dir==='h'?' od dołu':(P.ref||' od końca A'); }
  function piecesTxt(P){ var sp=P.split; if(sp.dir==='1') return 'z jednego kawałka'; if(sp.dir==='x') return P.pieces.length+' kawałki: '+sp.cols.map(f).join(' + ')+' na szerokość, '+sp.rows.map(f).join(' + ')+' od dołu'; return P.pieces.length+' kawałki: '+sp.parts.map(f).join(' + ')+refOf(P); }

  function stepsSciana(M){
    var P=M.wall, W=M.W, L=P.w, H=P.h, sp=P.split;
    var ds=panelIso(P,{K:0.8,
      dims1:function(d){ if(cA(sp)){ var c=arrChain(cA(sp)); d.dim('x',c.t,[0,0,0],[0,-14,0],c.lb); } else d.dim('x',[0,L],[0,0,0],[0,-14,0],[f(L)]);
        if(rA(sp)){ var c2=arrChain(rA(sp)); d.dim('y',c2.t,[L,0,0],[14,0,0],c2.lb); } else d.dim('y',[0,H],[L,0,0],[14,0,0],[f(H)]); },
      lead1:function(d){ d.lead([L*0.62,H,1],-16,26,'GÓRA kredą','end'); d.lead([0,H*0.25,1],-22,-16,'koniec A','end'); },
      dims2:function(d){ var c=chainOf(P.verts,W,L,null,null); d.dim('x',c.t,[0,0,1+S.t],[0,-14,0],c.lb); var r=chainOf(P.rails,W,H,'',null); d.dim('y',r.t,[L,0,1+S.t],[14,0,0],r.lb); },
      lead4:function(d,zt){ d.lead([L*0.62,0,zt],22,-24,'GÓRA'); }
    });
    return [
      {t:'Płyta',svg:ds[0].svg('Płyta ściany '+f(L)+' na '+f(H)+': '+piecesTxt(P)),
       li:[plateTxt(P)+' gładką stroną w dół, ciasno. Kredą: GÓRA'+((sp.dir==='v'||sp.dir==='x')?' i A':'')+'.']},
      {t:'Rama',svg:ds[1].svg('Rama ściany: poziome '+f(L-2*M.s)+', piony pod szwami i na końcach'),
       li:['Poziome <b>'+f(L-2*M.s)+'</b>, piony <b>'+vertsOf(P)+'</b>. Klocki: <b>'+f(M.s)+'</b> od końców, <b>'+f(M.topOff)+'</b> od góry.']},
      {t:'Małe gwoździe',svg:ds[2].svg('Małe gwoździe przez deski w płytę'),
       li:['2–3 na deskę, gwoździe <b>30–35</b> mm.']},
      {t:'Odwróć i przybij',svg:ds[3].svg('Ściana odwrócona płytą do góry, linie gwoździ, przy szwach dwa rzędy'),
       li:['Z drugiej strony co 15 cm nad deskami'+(sp.dir!=='1'?', przy szwach 2 rzędy':'')+'.']}
    ];
  }
  function stepsCzolo(M){
    var P=M.czo, W=M.W, w=P.w, H=P.h, sp=P.split;
    var ds=panelIso(P,{K:1.2,
      dims1:function(d){ if(cA(sp)){ var c=arrChain(cA(sp)); d.dim('x',c.t,[0,0,0],[0,-12,0],c.lb); } else d.dim('x',[0,w],[0,0,0],[0,-12,0],[f(w)]);
        if(rA(sp)){ var c2=arrChain(rA(sp)); d.dim('y',c2.t,[w,0,0],[12,0,0],c2.lb); } else d.dim('y',[0,H],[w,0,0],[12,0,0],[f(H)]); },
      dims2:function(d){ var c=chainOf(P.verts,W,w,'',''); d.dim('x',c.t,[0,0,1+S.t],[0,-12,0],c.lb); var r=chainOf(P.rails,W,H,'',''); d.dim('y',r.t,[w,0,1+S.t],[12,0,0],r.lb); }
    });
    var small=sp.dir!=='1'?Math.min.apply(null,sp.parts):0;
    return [
      {t:'Płyta',svg:ds[0].svg('Płyta czoła '+f(w)+' na '+f(H)+': '+piecesTxt(P)),
       li:[plateTxt(P)+' gładką stroną w dół.']},
      {t:'Rama',svg:ds[1].svg('Rama czoła równo z krawędziami'),
       li:['Równo z krawędziami: poziome <b>'+f(w)+'</b>, piony <b>'+vertsOf(P)+'</b>.']},
      {t:'Małe gwoździe',svg:ds[2].svg('Małe gwoździe w ramie czoła'),
       li:['2–3 na deskę, gwoździe <b>30–35</b> mm.']},
      {t:'Odwróć i przybij',svg:ds[3].svg('Czoło odwrócone, linie gwoździ nad ramą'),
       li:['Z drugiej strony co 15 cm nad deskami'+(small&&small<8?', wąski pas gęściej':'')+(sp.dir!=='1'?', przy szwie 2 rzędy':'')+'.']}
    ];
  }
  function stepsWieko(M){
    var P=M.lid, W=M.W, L=P.w, B=P.h, sp=P.split;
    var ds=panelIso(P,{K:0.85,
      dims1:function(d){ if(cA(sp)){ var c=arrChain(cA(sp)); d.dim('x',c.t,[0,B,0],[0,13,0],c.lb); } else d.dim('x',[0,L],[0,B,0],[0,13,0],[f(L)]);
        if(rA(sp)){ var c2=arrChain(rA(sp)); d.dim('y',c2.t,[L,0,0],[13,0,0],c2.lb); } else d.dim('y',[0,B],[L,0,0],[13,0,0],[f(B)]); },
      lead1:function(d){ d.lead([0,B*0.4,1],-22,-18,'koniec A','end'); },
      dims2:function(d){ var c=chainOf(P.shorts,W,L,null,null); d.dim('x',c.t,[0,B,1+S.t],[0,13,0],c.lb); var r=chainOf(P.longs,W,B,null,''); d.dim('y',r.t,[L,0,1+S.t],[13,0,0],r.lb); }
    });
    return [
      {t:'Płyta',svg:ds[0].svg('Płyta wieka '+f(L)+' na '+f(B)+': '+piecesTxt(P)),
       li:[plateTxt(P)+' gładką stroną w dół.'+(sp.dir==='v'?' Kredą: A.':'')]},
      {t:'Rama',svg:ds[1].svg('Rama wieka: dłuższe deski 1 cm od krawędzi, krótsze na końcach i pod szwami'),
       li:['Dłuższe <b>'+f(L-2*M.s)+'</b>: <b>'+f(M.pl)+'</b> od boków, <b>'+f(M.s)+'</b> od końców. Krótsze <b>'+vertsOf(P)+'</b>.']},
      {t:'Małe gwoździe',svg:ds[2].svg('Małe gwoździe w ramie wieka'),
       li:['2–3 na deskę, gwoździe <b>30–35</b> mm.']},
      {t:'Odwróć i przybij',svg:ds[3].svg('Wieko odwrócone, linie gwoździ nad ramą'),
       li:['Z drugiej strony co 15 cm nad deskami'+(sp.dir!=='1'?', przy szwach 2 rzędy':'')+'.']}
    ];
  }

  /* ---------- podstawa ---------- */
  function stepsPodstawa(M){
    var K=0.85, L=M.L, B=M.B, s=M.s, W=M.W, pb=S.pop.b, wb=S.wzd.b, oP=orient(pb,S.pop.h), oW=orient(wb,S.wzd.h);
    function pop(st){ return M.popX.map(function(x){ return Bx(x,x+pb,0,B,0,M.zW,'tim',st); }); }
    function wzd(st){ return M.wzdY.map(function(y){ return Bx(0,L,y,y+wb,M.zW,M.zC,'tim',st); }); }
    function deck(st){ var out=[], x=s; if(M.rest>=0.5){ out.push(Bx(x,x+M.rest,s,B-s,M.zC,M.zD,'brd',st,'pas')); x+=M.rest; }
      for(var i=0;i<M.nFull;i++){ out.push(Bx(x,x+W,s,B-s,M.zC,M.zD,'brd',st)); x+=W; } return out; }
    var d1=new Iso(K); d1.boxes(pop('n'));
    var c1=chainOf(M.popX,pb,L); d1.dim('x',c1.t,[0,B,0],[0,14,0],c1.lb);
    d1.lead([M.popX[M.popX.length-1]+pb/2,6,M.zW],24,-26,'krawędziak '+f(pb)+' × '+f(S.pop.h)+(oP?' '+oP:''));
    var d2=new Iso(K); d2.boxes(pop('o').concat(wzd('n')));
    var c2=chainOf(M.wzdY,wb,B,null,''); d2.dim('y',c2.t,[L,0,0],[14,0,0],c2.lb);
    M.popX.forEach(function(x){ M.wzdY.forEach(function(y){ d2.dot([x+pb/2,y+wb/2-2.5,M.zC]); d2.dot([x+pb/2,y+wb/2+2.5,M.zC]); }); });
    d2.lead([L*0.34,M.wzdY[0]+wb/2,M.zC],22,-30,(oW?oW+', ':'')+f(wb)+' × '+f(S.wzd.h));
    var d3=new Iso(K); d3.boxes(pop('o').concat(wzd('o'),deck('n')));
    d3.dim('x',[0,s,L-s,L],[0,B,0],[0,14,0],[f(s),f(M.span),'']);
    d3.dim('y',[0,s,B-s,B],[L,0,0],[14,0,0],[f(s),f(M.dl),'']);
    if(M.rest>=0.5) d3.lead([s+M.rest/2,B*0.3,M.zD],-24,-30,'pas '+f(M.rest),'end');
    var d4=new Iso(K), dk=deck('o'); d4.boxes(pop('o').concat(wzd('o'),dk));
    dk.forEach(function(it){ var xc=(it.b[0]+it.b[1])/2, w=it.b[1]-it.b[0]; M.wzdY.forEach(function(y){ var yc=y+wb/2; if(w>=6){ d4.dot([xc-2.5,yc,M.zD]); d4.dot([xc+2.5,yc,M.zD]); } else d4.dot([xc,yc,M.zD]); }); });
    return [
      {t:'Poprzeczne',svg:d1.svg(S.pop.n+' poprzeczne'+(oP?' '+oP:'')+', '+f(M.pe)+' cm od końców'),
       li:['<b>'+S.pop.n+' × '+f(M.B)+'</b>'+(oP?' '+oP:'')+', <b>'+f(M.pe)+'</b> od końców, przerwy <b>'+f(M.popGap)+'</b>.']},
      {t:'Wzdłużne',svg:d2.svg(S.wzd.n+' wzdłużne'+(oW?' '+oW:'')+' na poprzecznych, '+f(s)+' cm od ich końców'),
       li:['<b>'+S.wzd.n+' × '+f(M.L)+'</b>'+(oW?' '+oW:'')+', <b>'+f(s)+'</b> od końców poprzecznych. Na skrzyżowaniu 2 wkręty <b>180</b> mm.']},
      {t:'Deski podłogi',svg:d3.svg('Deski podłogi w poprzek, '+f(s)+' cm wolnego na obu końcach'),
       li:[(M.rest>=0.5?'Najpierw pas <b>'+f(M.rest)+'</b>, potem ':'')+'<b>'+M.nFull+' × '+f(M.dl)+'</b> bez szpar. Na końcach <b>'+f(s)+'</b> wolne na czoła.']},
      {t:'Gwoździe w deskach',svg:d4.svg('Gwoździe w deskach podłogi: po 2 w każdą wzdłużną'),
       li:['Gwoździe <b>55</b> mm, po 2 w każdą wzdłużną.']}
    ];
  }

  /* ---------- cała skrzynia ---------- */
  function crate(M){
    var L=M.L, B=M.B, s=M.s, pl=M.pl, W=M.W, t=M.t, G={};
    G.pop=M.popX.map(function(x){ return [x,x+S.pop.b,0,B,0,M.zW,'tim']; });
    G.wzd=M.wzdY.map(function(y){ return [0,L,y,y+S.wzd.b,M.zW,M.zC,'tim']; });
    G.deck=[]; var x=s;
    if(M.rest>=0.5){ G.deck.push([x,x+M.rest,s,B-s,M.zC,M.zD,'brd']); x+=M.rest; }
    for(var i=0;i<M.nFull;i++){ G.deck.push([x,x+W,s,B-s,M.zC,M.zD,'brd']); x+=W; }
    function wall(yp,yf){ var o=[];
      M.wall.pieces.forEach(function(q){ o.push([q[0],q[2],yp,yp+pl,M.zW+q[1],M.zW+q[3],'ply']); });
      M.wall.boards.forEach(function(b){ o.push([b.r[0],b.r[2],yf,yf+t,M.zW+b.r[1],M.zW+b.r[3],'brd']); }); return o; }
    G.wB=wall(0,pl); G.wF=wall(B-pl,B-s);
    function czo(xp,xf){ var o=[];
      M.czo.pieces.forEach(function(q){ o.push([xp,xp+pl,pl+q[0],pl+q[2],M.zC+q[1],M.zC+q[3],'ply']); });
      M.czo.boards.forEach(function(b){ o.push([xf,xf+t,pl+b.r[0],pl+b.r[2],M.zC+b.r[1],M.zC+b.r[3],'brd']); }); return o; }
    G.cB=czo(0,pl); G.cF=czo(L-pl,L-s);
    G.odb=M.odbN?[[s,s+S.odb.b,s,B-s,M.zD,M.zD+S.odb.h,'tim'],[L-s-S.odb.b,L-s,s,B-s,M.zD,M.zD+S.odb.h,'tim']]:[];
    G.pdd=M.pdX.map(function(px){ return [px,px+S.pdd.b,pl,B-pl,M.zR,M.zR+S.pdd.h,'tim']; });
    G.lidF=M.lid.boards.map(function(b){ return [b.r[0],b.r[2],b.r[1],b.r[3],M.zT-t,M.zT,'brd']; });
    G.lidP=M.lid.pieces.map(function(q){ return [q[0],q[2],q[1],q[3],M.zT,M.H,'ply']; });
    var gx=(L-S.inn.L)/2, gy=(B-S.inn.B)/2; G.tow=S.inn.L>0&&S.inn.B>0&&S.inn.H>0?[gx,gx+S.inn.L,gy,gy+S.inn.B,M.zD,M.zD+Math.min(S.inn.H,M.zR-M.zD)]:null;
    return G;
  }
  function collisions(G){
    var all=[], out=[];
    Object.keys(G).forEach(function(k){ if(k==='tow'||!G[k]) return; G[k].forEach(function(b,i){ all.push({k:k+i,b:b}); }); });
    for(var i=0;i<all.length;i++) for(var j=i+1;j<all.length;j++){
      var a=all[i].b, c=all[j].b, ov=true;
      for(var ax=0;ax<3;ax++){ if(Math.min(a[2*ax+1],c[2*ax+1])-Math.max(a[2*ax],c[2*ax])<=1e-6){ ov=false; break; } }
      if(ov) out.push(all[i].k+' × '+all[j].k);
    }
    return out;
  }
  function stepsSklad(M){
    var K=0.75, G=crate(M), L=M.L, B=M.B, s=M.s;
    var base=items(G.pop.concat(G.wzd,G.deck),'o');
    var ghostF=function(d){ G.wF.forEach(function(b){ if(b[6]==='ply') d.ghost(b.slice(0,6)); }); };
    var d1=new Iso(K); d1.boxes(base.concat(items(G.wB.concat(G.wF),'n')));
    d1.lead([M.popX[M.popX.length-1]+4,B,M.zW],-30,34,'ściana stoi na poprzecznych','end');
    var d2=new Iso(K); d2.boxes(base.concat(items(G.wB,'o'),items(G.cB.concat(G.cF),'n'))); ghostF(d2);
    d2.lead([L,B*0.55,M.zC],30,22,'czoło stoi na wzdłużnych');
    var d3=null, d4=null;
    if(G.odb.length){ d3=new Iso(K); d3.boxes(base.concat(items(G.wB.concat(G.cB,G.cF),'o'),items(G.odb,'n'))); ghostF(d3); }
    if(G.tow){ d4=new Iso(K); d4.boxes(base.concat(items(G.wB.concat(G.cB,G.cF,G.odb),'o'))); ghostF(d4);
      d4.ghost(G.tow); d4.lead([G.tow[0]+(G.tow[1]-G.tow[0])*0.6,G.tow[2],G.tow[5]],30,-40,'towar '+f(S.inn.L)+' × '+f(S.inn.B)+' × '+f(S.inn.H)); }
    var d5=new Iso(K); d5.boxes(base.concat(items(G.wB.concat(G.cB,G.cF,G.odb),'o'),items(G.pdd,'n'))); ghostF(d5);
    d5.lead([M.pdX[M.pdX.length-1]+S.pdd.b/2,B*0.5,M.zR+S.pdd.h],30,-44,'na górnych deskach ram ścian');
    var d6=new Iso(K), up=40; d6.boxes(base.concat(items(G.wB.concat(G.wF,G.cB,G.cF,G.odb,G.pdd),'o'),items(G.lidF,'n')));
    G.lidP.forEach(function(b){ d6.ghost([b[0],b[1],b[2],b[3],b[4]+up,b[5]+up]); });
    [[0,B],[L,B],[L,0]].forEach(function(c){ d6.line([c[0],c[1],M.zT+up],[c[0],c[1],M.H],'gl'); });
    d6.lead([L,B*0.5,M.H+up],50,-20,'płyta '+f(L)+' × '+f(B));
    return [
      {t:'Ściany na podstawę',svg:d1.svg('Ściany ramą do środka, na końcach poprzecznych, przy bokach wzdłużnych','tall'),
       li:['Ramą do środka, na poprzecznych. Do wzdłużnych wkręty <b>180</b> mm co 30 cm.']},
      {t:'Czoła',svg:d2.svg('Czoła między ścianami, na końcach wzdłużnych; przednia ściana przezroczysta','tall'),
       li:['Między ściany, na wzdłużne, ramą do środka. Przykręć przez ściany.']},
      d3&&{t:'Odbojnice',svg:d3.svg('Odbojnice'+(orient(S.odb.b,S.odb.h)?' '+orient(S.odb.b,S.odb.h):'')+' na podłodze, dosunięte do czół','tall'),
       li:['<b>'+S.odb.n+' × '+f(M.odL)+'</b>'+(orient(S.odb.b,S.odb.h)?' '+orient(S.odb.b,S.odb.h):'')+' przy czołach'+(M.rest>=0.5?', jedna na pasie '+f(M.rest):'')+'. Wkręty <b>180</b> mm w wzdłużne.']},
      d4&&{t:'Towar',svg:d4.svg('Towar na środku podłogi, między odbojnicami','tall'),
       li:['Na środek, między odbojnice.']},
      {t:'Poddachowe',svg:d5.svg('Poddachowe'+(orient(S.pdd.b,S.pdd.h)?' '+orient(S.pdd.b,S.pdd.h):'')+' na górnych deskach ram ścian','tall'),
       li:['<b>'+S.pdd.n+' × '+f(M.pdL)+'</b>'+(orient(S.pdd.b,S.pdd.h)?' '+orient(S.pdd.b,S.pdd.h):'')+' na ramach ścian, od końca: <b>'+M.pdX.map(f).join(' · ')+'</b>.']},
      {t:'Wieko i numer',svg:d6.svg('Wieko: rama wchodzi w otwór na poddachowe, płyta na ścianach i czołach','tall'),
       li:['Ramą w dół, przykręć przez płytę.'+(JOB.nums.length?' '+(JOB.nums.length>1?'Numery':'Numer')+': '+JOB.nums.map(function(n){ return '<b>'+esc(n)+'</b>'; }).join(', ')+'.':' Numer na ścianie.')]}
    ].filter(Boolean);
  }

  /* ---------- treść karty ---------- */
  function dims(o){ return f(o.L)+' × '+f(o.B)+' × '+f(o.H); }
  function partsRows(M){
    var r=[
      ['Poprzeczne',f(M.B)+' · '+f(S.pop.b)+' × '+f(S.pop.h),S.pop.n,(orient(S.pop.b,S.pop.h)?orient(S.pop.b,S.pop.h)+', ':'')+(S.pop.n>1?(M.popMode==='miedzy'?'przerwy '+f(M.popGap)+', ':'')+f(M.pe)+' od końców':'na środku')],
      ['Wzdłużne',f(M.L)+' · '+f(S.wzd.b)+' × '+f(S.wzd.h),S.wzd.n,(orient(S.wzd.b,S.wzd.h)?orient(S.wzd.b,S.wzd.h)+', ':'')+f(M.s)+' od końców poprzecznych'],
      ['Deski podłogi',f(M.dl)+' · '+f(S.W)+' × '+f(M.td),M.nDeck,M.nFull+(M.rest>=0.5?' + pas '+f(M.rest):'')+' w poprzek'],
      M.odbN?['Odbojnice',f(M.odL)+' · '+f(S.odb.b)+' × '+f(S.odb.h),S.odb.n||2,(orient(S.odb.b,S.odb.h)?orient(S.odb.b,S.odb.h)+' ':'')+'przy czołach']:null,
      ['Poddachowe',f(M.pdL)+' · '+f(S.pdd.b)+' × '+f(S.pdd.h),S.pdd.n,(orient(S.pdd.b,S.pdd.h)?orient(S.pdd.b,S.pdd.h)+' ':'')+'na ramach ścian'],
      ['Ściana',f(M.L)+' × '+f(M.wallH),2,'rama '+f(M.topOff)+' od góry, '+f(M.s)+' od końców'],
      ['Czoło',f(M.czW)+' × '+f(M.czH),2,'rama równo z krawędziami'],
      ['Wieko',f(M.L)+' × '+f(M.B),1,'rama '+f(M.pl)+' od boków, '+f(M.s)+' od końców'],
      ['Deski ram',f(S.W)+' × '+f(S.t),'','długości na rysunkach paneli']
    ].filter(Boolean);
    if(S.lacz) r.push(['Łączniki do ścian',esc(S.lacz),'','zapytaj Dalla, gdzie idą']);
    return r;
  }
  function checks(M){
    var out=[], ok=function(a,b){ return Math.abs(a-b)<0.05; };
    function c(cond,what,calc,sch,keys){ out.push({ok:!!cond,what:what,calc:calc,sch:sch,keys:keys||[]}); }
    var g=function(v){ return v!=null&&v!==0; }, R=SP;
    if(g(R.sc.H)) c(ok(M.wallH,S.sc.H),'wysokość ściany',f(M.wallH),f(S.sc.H),['sc.H']);
    if(g(R.sc.L)) c(ok(M.L,S.sc.L),'długość ściany',f(M.L),f(S.sc.L),['sc.L']);
    if(R.sc.top!=null) c(ok(M.topOff,S.sc.top),'rama ściany od góry',f(M.topOff),f(S.sc.top),['sc.top']);
    if(R.sc.side!=null) c(ok(M.s,S.sc.side),'rama ściany od końców',f(M.s),f(S.sc.side),['sc.side']);
    if(R.sc.bot!=null) c(ok(0,S.sc.bot),'rama ściany od dołu','0',f(S.sc.bot),['sc.bot']);
    if(g(R.cz.H)) c(ok(M.czH,S.cz.H),'wysokość czoła',f(M.czH),f(S.cz.H),['cz.H']);
    if(g(R.cz.L)) c(ok(M.czW,S.cz.L),'szerokość czoła',f(M.czW),f(S.cz.L),['cz.L']);
    if(R.cz.top!=null||R.cz.bot!=null||R.cz.side!=null) c(ok(0,S.cz.top)&&ok(0,S.cz.bot)&&ok(0,S.cz.side),'rama czoła od krawędzi','0 / 0 / 0',f(S.cz.top)+' / '+f(S.cz.bot)+' / '+f(S.cz.side),['cz.top','cz.bot','cz.side']);
    if(g(R.wi.L)||g(R.wi.B)) c(ok(M.L,S.wi.L)&&ok(M.B,S.wi.B),'wieko',f(M.L)+' × '+f(M.B),f(S.wi.L)+' × '+f(S.wi.B),['wi.L','wi.B']);
    if(R.wi.e1!=null||R.wi.e2!=null) c(ok(S.wi.e1,M.pl)&&ok(S.wi.e2,M.s),'rama wieka od krawędzi',f(M.pl)+' / '+f(M.s),f(S.wi.e1)+' / '+f(S.wi.e2),['wi.e1','wi.e2']);
    if(g(R.pop.L)) c(ok(S.pop.L,M.B),'długość poprzecznej',f(M.B),f(S.pop.L),['pop.L']);
    if(g(R.wzd.L)) c(ok(S.wzd.L,M.L),'długość wzdłużnej',f(M.L),f(S.wzd.L),['wzd.L']);
    if(g(R.wzd.ins)) c(ok(S.wzd.ins,M.s),'wzdłużne od końców poprzecznych',f(M.s),f(S.wzd.ins),['wzd.ins']);
    if(g(R.desk.L)) c(ok(S.desk.L,M.dl),'długość desek podłogi',f(M.dl),f(S.desk.L),['desk.L']);
    if(g(R.desk.n)) c(S.desk.n===M.nDeck,'ilość desek podłogi',M.nDeck+' ('+M.nFull+(M.rest>=0.5?' + pas '+f(M.rest):'')+')',String(S.desk.n),['desk.n']);
    if(M.odbN&&g(R.odb.L)) c(ok(S.odb.L,M.odL),'długość odbojnicy',f(M.odL),f(S.odb.L),['odb.L']);
    if(M.odbN&&g(R.odb.end)) c(ok(S.odb.end,M.s),'odbojnica od końca podłogi',f(M.s),f(S.odb.end),['odb.end']);
    if(g(R.pdd.L)) c(ok(S.pdd.L,M.pdL),'długość poddachowej',f(M.pdL),f(S.pdd.L),['pdd.L']);
    if(g(R.inn.L)&&g(R.inn.B)&&g(R.inn.H)) c(M.inL>=S.inn.L-0.05&&M.inB>=S.inn.B-0.05&&M.inH>=S.inn.H-0.05,'wnętrze mieści towar',f(M.inL)+' × '+f(M.inB)+' × '+f(M.inH),dims(S.inn),['inn.L','inn.B','inn.H']);
    return out;
  }
  function assumptions(M){
    var a=[];
    if(S.pop.n>1&&M.popMode==='konce'&&Math.abs(M.pe-M.peLit)>0.05) a.push('Poprzeczne <b>'+f(M.pe)+'</b> od końców (dosłownie z tabeli wychodzi '+f(M.peLit)+').');
    if(M.wall.rails.length>2||M.czo.rails.length>2) a.push('Środkowa pozioma deska w ramach ścian i czół.');
    if(M.wall.split.dir!=='1'||M.czo.split.dir!=='1'||M.lid.split.dir!=='1') a.push('Deski ramy pod szwami płyt.');
    return a;
  }
  function plateHtml(M,o){
    var nums=(o.nums||[]).map(function(n){ return '<span class="ck-pno">'+esc(n)+'</span>'; }).join('');
    return '<div class="ck-plate"><span class="ck-plt">'+(nums||'<span class="ck-pno ck-pno0">bez numeru</span>')+'<span class="ck-psub">'+esc(o.title||'Skrzynia ciężka z odbojnicami')+'</span></span><span class="ck-px">×'+M.N+'</span></div>';
  }
  function vSchemat(M,o){
    o=o||{};
    var h=o.plate===false?'':plateHtml(M,o);
    h+='<ul class="ck-facts"><li><b>'+dims(S.ext)+'</b>na zewnątrz</li><li><b>'+(SP.inn.L?dims(S.inn):'—')+'</b>towar'+(S.kg?', '+f(S.kg)+' kg':'')+'</li></ul>';
    h+='<h3 class="ck-h">Elementy <small>na 1 skrzynię</small></h3><ul class="ck-parts">'+partsRows(M).map(function(r){
      return '<li><span class="ck-pn">'+r[0]+' <span class="ck-pd">'+r[1]+'</span></span><span class="ck-pq">'+(r[2]!==''?'×'+r[2]:'')+'</span><span class="ck-ps">'+r[3]+'</span></li>';
    }).join('')+'</ul>';
    h+='<h3 class="ck-h">Przekrój</h3><div class="ck-card"><figure class="ck-fig">'+figPrzekroj(M)+'</figure><ol class="ck-lgd">'+
      [['płyta wieka',M.pl],['rama wieka',M.t],['poddachowa',S.pdd.h],['wnętrze',M.inH],['deska podłogi',M.td],['wzdłużna',S.wzd.h],['poprzeczna',S.pop.h]]
      .map(function(a,i){ return '<li><i>'+(i+1)+'</i><span>'+a[0]+' <b>'+f(a[1])+'</b></span></li>'; }).join('')+'</ol>'+
      '<p class="ck-hint">Od ziemi: podłoga <b>'+f(M.zD)+'</b> · poddachowe <b>'+f(M.zR)+'</b> · góra ścian <b>'+f(M.zT)+'</b> · wieko <b>'+f(M.H)+'</b></p></div>';
    h+=statusHtml(M,o.warnings);
    if(o.extras&&o.extras.length) h+='<div class="ck-extra"><b>Z wiadomości, poza schematem</b><ul>'+o.extras.map(function(x){ return li(esc(x)); }).join('')+'</ul></div>';
    return h;
  }
  function statusHtml(M,warn){
    var C=checks(M), bad=C.filter(function(c){ return !c.ok; }), okN=C.length-bad.length, A=assumptions(M), h='';
    if(bad.length) h+='<div class="ck-bad"><b>Nie zgadza się ze schematem</b><ul>'+bad.map(function(c){ return li(c.what+': wychodzi <b>'+c.calc+'</b>, w schemacie <b>'+c.sch+'</b>'); }).join('')+'</ul></div>';
    if(A.length) h+='<div class="ck-todo"><b>Do potwierdzenia z Dallem</b><ul>'+A.map(li).join('')+'</ul></div>';
    if(warn&&warn.length) h+='<div class="ck-todo"><b>Uwaga</b><ul>'+warn.map(function(w){ return li(esc(w)); }).join('')+'</ul></div>';
    if(okN) h+='<p class="ck-ok">✓ '+okN+' '+plSzt(okN,'wymiar zgodny','wymiary zgodne','wymiarów zgodnych')+' ze schematem</p>';
    return h;
  }
  function vPlytyBody(M){
    var cut=M.cut;
    if(cut.bad) return '<div class="ck-bad"><b>Nie da się ułożyć</b><ul>'+li('Za mały arkusz na: '+esc(cut.bad.join(', ').toLowerCase())+'. Wpisz większy.')+'</ul></div>';
    var h='<p class="ck-total"><b>'+cut.total+'</b> '+plSzt(cut.total,'arkusz','arkusze','arkuszy')+' '+f(cut.A)+' × '+f(cut.B)+' <span>na '+M.N+' '+plSzt(M.N,'skrzynię','skrzynie','skrzyń')+'</span></p>';
    h+='<ul class="ck-splits">'+[[M.wall,'Ściana',2*M.N],[M.czo,'Czoło',2*M.N],[M.lid,'Wieko',M.N]].map(function(a){
      var P=a[0], sp=P.split;
      return '<li><b>'+a[1]+'</b><span class="ck-pd">'+f(P.w)+' × '+f(P.h)+' ×'+a[2]+'</span><span class="ck-pz">'+(sp.dir==='1'?'1 kawałek':sp.dir==='x'?sp.cols.map(f).join(' + ')+' × '+sp.rows.map(f).join(' + '):sp.parts.map(f).join(' + '))+'</span></li>';
    }).join('')+'</ul>';
    var groups={}, order=[];
    cut.sheets.forEach(function(sh){ var k=sheetSig(sh); if(!groups[k]){ groups[k]={sh:sh,n:0}; order.push(k); } groups[k].n++; });
    h+='<div class="ck-sheets">'+order.map(function(k){
      var g=groups[k];
      return '<figure class="ck-sheet"><figcaption><b>'+g.n+' '+plSzt(g.n,'arkusz','arkusze','arkuszy')+'</b></figcaption>'+sheetSvg(g.sh,cut.A,cut.B)+'<ol>'+sheetSteps(g.sh,cut.A,cut.B).map(li).join('')+'</ol></figure>';
    }).join('')+'</div>';
    return h+'<p class="ck-hint">Pogrubiona krawędź = fabryczna, od niej mierz. Kawałki podpisz kredą: Ś, Cz, W.</p>';
  }
  function vPlyty(M,sheet,ro){
    var inp=function(k,lab){ return '<input class="ck-in" id="ck'+k+'" data-ck-in="sheet.'+k+'" type="text" inputmode="decimal" autocomplete="off" value="'+f(sheet[k])+'" aria-label="'+lab+'"'+(ro?' readonly':'')+'>'; };
    return '<div class="ck-params"><span class="ck-pl">Arkusz</span>'+inp('SA','Długość arkusza w cm')+'<span class="ck-u">×</span>'+inp('SB','Szerokość arkusza w cm')+'<span class="ck-u">cm</span>'+
      (ro?'':'<button type="button" class="ck-reset" data-act="ck-sheet-reset" aria-label="Przywróć arkusz 250 na 125" title="Przywróć 250 × 125">↺</button>')+'</div>'+
      '<div id="ckPl">'+vPlytyBody(M)+'</div>';
  }
  var SUBS=[['b-podstawa','Podstawa'],['b-sciana','Ściana'],['b-czolo','Czoło'],['b-wieko','Wieko'],['b-sklad','Złożenie']];
  function vBudowa(M,sub){
    var ids=SUBS.map(function(x){ return x[0]; }); if(ids.indexOf(sub)<0) sub='b-podstawa';
    var meta={'b-podstawa':['×'+M.N+' · '+f(M.L)+' × '+f(M.B),'przekątna '+f(M.dgP)],'b-sciana':['×'+2*M.N+' · '+f(M.L)+' × '+f(M.wallH),'przekątna '+f(M.dgS)],
      'b-czolo':['×'+2*M.N+' · '+f(M.czW)+' × '+f(M.czH),'przekątna '+f(M.dgC)],'b-wieko':['×'+M.N+' · '+f(M.L)+' × '+f(M.B),'przekątna '+f(M.dgW)],'b-sklad':['na miejscu','wysokość '+f(M.H)]};
    var fig={'b-podstawa':figPodstawa,'b-sciana':figSciana,'b-czolo':figCzolo,'b-wieko':figWieko}[sub];
    var st={'b-podstawa':stepsPodstawa,'b-sciana':stepsSciana,'b-czolo':stepsCzolo,'b-wieko':stepsWieko,'b-sklad':stepsSklad}[sub](M);
    var i=ids.indexOf(sub), nx=SUBS[i+1];
    var h='<div class="ck-subtabs" role="tablist" aria-label="Elementy">'+SUBS.map(function(x){ var on=x[0]===sub; return '<button type="button" role="tab" class="ck-sub" data-act="ck-sub" data-s="'+x[0]+'" aria-selected="'+(on?'true':'false')+'">'+x[1]+'</button>'; }).join('')+'</div>';
    h+='<div class="ck-keys" aria-hidden="true"><span><i class="c-new"></i>ten krok</span><span><i class="c-old"></i>już jest</span><span><i class="c-nl"></i>gwoździe</span><span><i class="c-sm"></i>szew płyty</span>'+(sub==='b-sklad'?'<span><i class="c-gh"></i>przezroczyste</span>':'')+'</div>';
    h+='<article class="ck-elem"><div class="ck-elh"><h3>'+SUBS[i][1]+'</h3><span class="ck-x">'+meta[sub][0]+'</span><span class="ck-dg">'+meta[sub][1]+'</span></div>';
    if(fig) h+='<figure class="ck-fig">'+fig(M)+'</figure>';
    h+='<ol class="ck-steps">'+stepCards(st)+'</ol>';
    if(nx) h+='<button type="button" class="ck-next" data-act="ck-sub" data-s="'+nx[0]+'">Dalej: '+nx[1]+' →</button>';
    return h+'</article>';
  }
  function woodList(M){
    var tim=[], brd=[];
    function T(k,name,b,h,len,n){ if(n>0&&len>0) tim.push({k:k,name:name,b:b,h:h,len:r1(len),n:n}); }
    T('pop','Poprzeczne',S.pop.b,S.pop.h,M.B,S.pop.n);
    T('wzd','Wzdłużne',S.wzd.b,S.wzd.h,M.L,S.wzd.n);
    if(M.odbN) T('odb','Odbojnice',S.odb.b,S.odb.h,M.odL,M.odbN);
    T('pdd','Poddachowe',S.pdd.b,S.pdd.h,M.pdL,S.pdd.n);
    if(M.nDeck>0) brd.push({k:'desk',name:'Deski podłogi',t:M.td,w:S.W,len:r1(M.dl),n:M.nDeck,strip:M.rest>=0.5?M.rest:0});
    [[M.wall,'Rama ściany',2],[M.czo,'Rama czoła',2],[M.lid,'Rama wieka',1]].forEach(function(a){
      var g={}; (a[0].boards||[]).forEach(function(b){ var L=r1(b.len); if(L>0) g[L]=(g[L]||0)+1; });
      Object.keys(g).map(Number).sort(function(x,y){ return y-x; }).forEach(function(L){ brd.push({k:'frame',name:a[1],t:M.t,w:S.W,len:L,n:g[L]*a[2]}); });
    });
    return {tim:tim,brd:brd};
  }
  var cache={};
  function mod(sheet){ sheet=sheet||{SA:250,SB:125}; var k=sheet.SA+'x'+sheet.SB; if(!cache[k]) cache[k]=model({SA:sheet.SA,SB:sheet.SB}); return cache[k]; }
  return {
    model:mod,
    wood:function(sheet){ return woodList(mod(sheet)); },
    checks:function(sheet){ return checks(mod(sheet)); },
    assumptions:function(sheet){ return assumptions(mod(sheet)); },
    status:function(sheet,warn){ return statusHtml(mod(sheet),warn); },
    schemat:function(sheet,o){ return vSchemat(mod(sheet),o); },
    plyty:function(sheet,ro){ return vPlyty(mod(sheet),sheet,ro); },
    plytyBody:function(sheet){ return vPlytyBody(mod(sheet)); },
    budowa:function(sheet,sub){ return vBudowa(mod(sheet),sub); },
    crate:crate, collisions:collisions, subs:SUBS
  };
}

window.DPCrate={make:function(spec,job){ return make(spec,job); },blank:blank,normalize:normalize,validate:validate,fromAI:fromAI,f:f,esc:esc,
  SHEET:{SA:250,SB:125}, LIM:{SA:[100,400],SB:[50,250]}};
})();
