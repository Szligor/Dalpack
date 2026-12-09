(function(){
'use strict';
var EA=window.DPCrate, EB=window.DPCrateB, f=EA.f, esc=EA.esc;
var KEY='dp-skrzynie:v1', UIKEY='dp-skrzynie-ui:v1';
var LAY={
  A:{eng:EA,title:'Skrzynia ciężka z odbojnicami',name:'Ściany zewnętrzne',desc:'czoła między ścianami, odbojnice przy czołach'},
  B:{eng:EB,title:'Skrzynia z czołami do ziemi',name:'Czoła do ziemi',desc:'czoła zewnętrzne, ściany między nimi'}
};
var TABS=[['dane','Dane'],['schemat','Schemat'],['plyty','Płyty'],['budowa','Budowa'],['ciecie','Cięcie']];
var SUBS=[['b-podstawa','Podstawa'],['b-sciana','Ściana'],['b-czolo','Czoło'],['b-wieko','Wieko'],['b-sklad','Złożenie']];

/* ---------- liczby ---------- */
function num(v){ if(v==null) return null; var s=String(v).replace(/\s+/g,'').replace(',','.'); if(s==='') return null; var x=parseFloat(s); return isFinite(x)?x:null; }
function r1(v){ return Math.round(v*10)/10; }
function pl(n,a,b,c){ if(n===1) return a; var d=n%10, dd=n%100; return (d>=2&&d<=4&&(dd<10||dd>=20))?b:c; }
function uid(){ return 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function get(o,path){ return path.split('.').reduce(function(a,k){ return a==null?a:a[k]; },o); }
function set(o,path,v){ var ks=path.split('.'), last=ks.pop(); var t=ks.reduce(function(a,k){ if(a[k]==null||typeof a[k]!=='object') a[k]={}; return a[k]; },o); t[last]=v; }

/* ---------- projekty ---------- */
function blankProject(){
  return {id:uid(),num:'',day:'',count:1,layout:'A',kg:null,
    ext:{L:null,B:null,H:null},inn:{L:null,B:null,H:null},
    pl:1,t:2.2,W:10,td:2.2,
    pop:{b:8,h:10,n:3,gap:25,mode:'konce'},wzd:{b:10,h:8,n:3},odb:{b:8,h:10,n:2},pdd:{b:10,h:5,n:3},
    rmax:90,vmax:120,sheet:{SA:250,SB:125},cut:{deska:400,kraw:400,kerf:0.4},
    notes:'',own:'',created:Date.now(),updated:Date.now()};
}
function fixProject(p){
  var b=blankProject();
  Object.keys(b).forEach(function(k){
    if(p[k]==null) p[k]=b[k];
    else if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])) Object.keys(b[k]).forEach(function(k2){ if(!(k2 in p[k])) p[k][k2]=b[k][k2]; });
  });
  if(!LAY[p.layout]) p.layout='A';
  return p;
}
var DB={projects:[]};
try{ var raw=JSON.parse(localStorage.getItem(KEY)||'null'); if(raw&&Array.isArray(raw.projects)) DB.projects=raw.projects.map(fixProject); }catch(e){}
var UI={view:'list',id:null,tab:'dane',sub:'b-podstawa'};
try{ var u0=JSON.parse(localStorage.getItem(UIKEY)||'null'); if(u0){ UI.tab=u0.tab||UI.tab; UI.sub=u0.sub||UI.sub; if(u0.view==='proj'&&byId(u0.id)){ UI.view='proj'; UI.id=u0.id; } } }catch(e){}
function byId(id){ for(var i=0;i<DB.projects.length;i++) if(DB.projects[i].id===id) return DB.projects[i]; return null; }
var saveT=null;
function save(now){
  clearTimeout(saveT);
  var go=function(){ try{ localStorage.setItem(KEY,JSON.stringify(DB)); localStorage.setItem(UIKEY,JSON.stringify(UI)); }catch(e){ toast('Nie udało się zapisać w telefonie'); } };
  if(now) go(); else saveT=setTimeout(go,250);
}
function cur(){ return byId(UI.id); }

/* ---------- silnik ---------- */
function specOf(p){
  var L=LAY[p.layout];
  return {template:'ciezka',title:L.title,ext:p.ext,inn:p.inn,kg:p.kg,pl:p.pl,t:p.t,W:p.W,
    pop:{b:p.pop.b,h:p.pop.h,n:p.pop.n,gap:p.layout==='B'?0:p.pop.gap,mode:p.layout==='B'?'konce':p.pop.mode},
    wzd:{b:p.wzd.b,h:p.wzd.h,n:p.wzd.n},desk:{b:p.W,t:p.td},
    odb:{b:p.odb.b,h:p.odb.h,n:p.odb.n||0},pdd:{b:p.pdd.b,h:p.pdd.h,n:p.pdd.n}};
}
function jobOf(p){ return {nums:p.num?[p.num]:[],count:Math.max(1,Math.round(p.count||1)),rmax:p.rmax||0,vmax:p.vmax||0}; }
var ENG={key:'',val:null};
function engine(p){
  var spec=specOf(p), job=jobOf(p), k=p.layout+JSON.stringify(spec)+JSON.stringify(job);
  if(ENG.key===k) return ENG.val;
  var L=LAY[p.layout], v, E=null, err=null;
  try{ v=L.eng.validate(L.eng.normalize(spec)); }catch(e){ v={errors:['Sprawdź dane: '+e.message],warnings:[]}; }
  if(!v.errors.length){ try{ E=L.eng.make(spec,job); E.model(sheetOf(p)); }catch(e){ err='Nie da się policzyć tej skrzyni: '+e.message; E=null; } }
  ENG={key:k,val:{E:E,v:v,err:err,spec:spec,job:job}};
  return ENG.val;
}
function sheetOf(p){ var s=p.sheet||{}; return {SA:s.SA>=100&&s.SA<=400?s.SA:250,SB:s.SB>=50&&s.SB<=250?s.SB:125}; }
function dimsTxt(p){ var e=p.ext; return (e.L&&e.B&&e.H)?f(e.L)+' × '+f(e.B)+' × '+f(e.H):'bez wymiarów'; }
function headTxt(p){ return [p.num||'bez numeru',dimsTxt(p),'×'+(p.count||1),p.day].filter(Boolean).join(' · '); }

/* ---------- widoki ---------- */
var $app=document.getElementById('app'), $bar=document.getElementById('bar');
function render(){
  if(UI.view==='proj'&&!cur()) UI.view='list';
  if(UI.view==='list') renderList(); else renderProj();
  save();
}
var ICON='<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"><path d="M4 11l12-6 12 6v11l-12 6-12-6z"/><path d="M4 11l12 6 12-6M16 17v11"/><path d="M10 8l12 6" stroke-width="1.6"/></svg>';
function renderList(){
  var h='<div class="logo"><span class="lg">'+ICON+'</span><h1>Skrzynie<small>DAL-PACK · plany budowy</small></h1></div>';
  h+='<div class="btns"><button type="button" class="btn" data-act="new">+ Nowa skrzynia</button></div>';
  var ps=DB.projects.slice().sort(function(a,b){ return b.updated-a.updated; });
  if(!ps.length) h+='<div class="empty">Nie masz jeszcze żadnej skrzyni.<br>Stuknij „Nowa skrzynia” i wpisz wymiary.</div>';
  else h+='<div class="cklist">'+ps.map(function(p){
    var r=engine(p), ok=r.E&&!r.err;
    return '<button type="button" class="ckrow" data-act="open" data-id="'+p.id+'"><span class="ckico">'+ICON.replace('#fff','#1d140b')+'</span><span class="rb"><span class="rt">'+esc(p.num||'Bez numeru')+'</span><span class="rs">'+esc(dimsTxt(p))+' · '+esc(LAY[p.layout].name.toLowerCase())+(p.day?' · '+esc(p.day):'')+'</span>'+(ok?'':'<span class="rw bad">Uzupełnij dane</span>')+'</span><span class="rd">×'+(p.count||1)+'</span></button>';
  }).join('')+'</div>';
  h+='<h3 class="ck-h">Kopia zapasowa</h3><div class="btns"><button type="button" class="btn sec" data-act="export">Zapisz kopię</button><button type="button" class="btn sec" data-act="import">Wczytaj kopię</button></div>';
  h+='<p class="ck-hint">Skrzynie zapisują się tylko w tym telefonie. Kopia to plik, który możesz wysłać sobie na WhatsAppa albo do Plików.</p>';
  $app.innerHTML=h; $bar.hidden=true;
}
function renderProj(){
  var p=cur(), r=engine(p);
  var h='<header class="top"><button type="button" class="back" data-act="list" aria-label="Wróć do listy">‹</button><span class="tt"><b>'+esc(p.num||'Bez numeru')+'</b><small>'+esc(dimsTxt(p))+' · ×'+(p.count||1)+(p.day?' · '+esc(p.day):'')+'</small></span></header>';
  h+='<div class="ck-tabs t5" role="tablist">'+TABS.map(function(t){ return '<button type="button" role="tab" data-act="tab" data-t="'+t[0]+'" aria-selected="'+(t[0]===UI.tab)+'">'+t[1]+'</button>'; }).join('')+'</div>';
  h+='<div id="view" class="ck">'+viewHtml(p,r,UI.tab,UI.sub)+'</div>';
  $app.innerHTML=h;
  $bar.hidden=false;
  var can=UI.tab!=='dane'&&r.E&&!r.err;
  $bar.innerHTML='<button type="button" class="pri" data-act="png"'+(can?'':' disabled')+'>Wyślij obraz</button><button type="button" data-act="pdf"'+(r.E&&!r.err?'':' disabled')+'>PDF całości</button>';
}
function needData(r){
  var msg=r.err?[r.err]:r.v.errors;
  return '<div class="ck-bad"><b>Uzupełnij dane</b><ul>'+msg.map(function(m){ return '<li>'+esc(m)+'</li>'; }).join('')+'</ul></div><div class="btns"><button type="button" class="btn" data-act="tab" data-t="dane">Przejdź do danych</button></div>';
}
function lines(s){ return String(s||'').split(/\n+/).map(function(x){ return x.trim(); }).filter(Boolean); }
function viewHtml(p,r,tab,sub){
  if(tab==='dane') return formHtml(p,r);
  if(!r.E||r.err) return needData(r);
  var E=r.E, sh=sheetOf(p);
  if(tab==='schemat'){
    var s=E.schemat(sh,{nums:p.num?[p.num]:[],title:LAY[p.layout].title,extras:lines(p.notes),warnings:r.v.warnings});
    var own=lines(p.own);
    if(own.length){
      var box='<div class="ck-todo"><b>Przyjąłem</b><ul>'+own.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul></div>';
      var k=s.indexOf('<div class="ck-todo"><b>Do potwierdzenia');
      s=k>-1?s.slice(0,k)+box+s.slice(k):s+box;
    }
    return s;
  }
  if(tab==='plyty') return E.plyty(sh,false);
  if(tab==='budowa') return E.budowa(sh,sub);
  if(tab==='ciecie') return cutHtml(p,r);
  return '';
}

/* ---------- formularz ---------- */
function inp(p,k,lab,o){
  o=o||{}; var v=get(p,k), val=v==null?'':(o.text?esc(v):f(v));
  return '<label'+(o.cls?' class="'+o.cls+'"':'')+'>'+lab+'<input type="text" '+(o.text?'class="txt" autocomplete="off"':'inputmode="decimal" autocomplete="off"')+' data-k="'+k+'"'+(o.int?' data-int="1"':'')+(o.text?' data-text="1"':'')+' value="'+val+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+'></label>';
}
function formHtml(p,r){
  var A=p.layout==='A';
  var h='<div class="ckform">';
  h+='<div class="ckgrp"><b>Zlecenie</b><div class="ckrowf">'+inp(p,'num','Numer skrzyni',{text:1,cls:'s3',ph:'S/1/12/26/O'})+inp(p,'day','Termin',{text:1,cls:'s2',ph:'Wt 8.12'})+'</div>'+
    '<div class="ckrowf g3">'+inp(p,'count','Ilość szt.',{int:1})+inp(p,'kg','Waga kg')+'</div></div>';
  h+='<div class="ckgrp"><b>Układ skrzyni</b><div class="seg">'+['A','B'].map(function(k){ var L=LAY[k]; return '<button type="button" data-act="layout" data-l="'+k+'" aria-pressed="'+(p.layout===k)+'"><b>'+L.name+'</b><small>'+L.desc+'</small></button>'; }).join('')+'</div></div>';
  h+='<div class="ckgrp"><b>Wymiary zewnętrzne (cm)</b><div class="ckrowf g3">'+inp(p,'ext.L','Długość')+inp(p,'ext.B','Szerokość')+inp(p,'ext.H','Wysokość')+'</div>'+
    '<div class="ckrowf g3"><span class="lbl">Towar (nieobowiązkowo, do sprawdzenia wnętrza)</span>'+inp(p,'inn.L','Długość')+inp(p,'inn.B','Szerokość')+inp(p,'inn.H','Wysokość')+'</div></div>';
  h+='<div class="ckgrp"><b>Płyta i deski (cm)</b><div class="ckrowf g3"><span class="lbl">Płyta OSB / sklejka</span>'+inp(p,'pl','Grubość')+inp(p,'sheet.SA','Arkusz dł.')+inp(p,'sheet.SB','Arkusz szer.')+'</div>'+
    '<div class="ckrowf g3"><span class="lbl">Deski</span>'+inp(p,'t','Rama grub.')+inp(p,'W','Szerokość')+inp(p,'td','Podłoga grub.')+'</div></div>';
  h+='<div class="ckgrp"><b>Podstawa (cm)</b>'+
    '<div class="ckrowf g4"><span class="lbl">Poprzeczne (na ziemi)</span>'+inp(p,'pop.b','Szer.')+inp(p,'pop.h','Wys.')+inp(p,'pop.n','Szt.',{int:1})+(A?inp(p,'pop.gap','Od końców'):'')+'</div>'+
    (A?'<div class="seg s3">'+[['konce','Odstęp od końców'],['miedzy','Odstęp między'],['auto','Auto']].map(function(m){ return '<button type="button" data-act="popmode" data-m="'+m[0]+'" aria-pressed="'+(p.pop.mode===m[0])+'">'+m[1]+'</button>'; }).join('')+'</div>':'<p class="hint">Poprzeczne: skrajne równo z końcami, reszta równo między nimi.</p>')+
    '<div class="ckrowf g4"><span class="lbl">Wzdłużne (na poprzecznych)</span>'+inp(p,'wzd.b','Szer.')+inp(p,'wzd.h','Wys.')+inp(p,'wzd.n','Szt.',{int:1})+'</div>'+
    '<div class="ckrowf g4"><span class="lbl">Odbojnice przy czołach (0 = bez)</span>'+inp(p,'odb.b','Szer.')+inp(p,'odb.h','Wys.')+inp(p,'odb.n','Szt.',{int:1})+'</div></div>';
  h+='<div class="ckgrp"><b>Wieko (cm)</b><div class="ckrowf g4"><span class="lbl">Belki poddachowe</span>'+inp(p,'pdd.b','Szer.')+inp(p,'pdd.h','Wys.')+inp(p,'pdd.n','Szt.',{int:1})+'</div></div>';
  h+='<div class="ckgrp"><b>Ramy (cm)</b><div class="ckrowf g2">'+inp(p,'rmax','Max przerwa poziomych')+inp(p,'vmax','Max przerwa pionów')+'</div><p class="hint">Większa przerwa = dochodzi środkowa deska (łącznik) albo pion.</p></div>';
  h+='<div class="ckgrp"><b>Cięcie (cm)</b><div class="ckrowf g3">'+inp(p,'cut.deska','Deska handl.')+inp(p,'cut.kraw','Krawędziak')+inp(p,'cut.kerf','Rzaz piły')+'</div><p class="hint">Długość desek i krawędziaków, z których tniesz na ukośnicy.</p></div>';
  h+='<div class="ckgrp"><b>Z wiadomości (każda linia osobno)</b><textarea data-k="notes" data-text="1" placeholder="np. Gwoździe 30–35 mm z obu stron">'+esc(p.notes)+'</textarea></div>';
  h+='<div class="ckgrp"><b>Przyjąłem (każda linia osobno)</b><textarea data-k="own" data-text="1" placeholder="np. Poprzeczne 25 od końców">'+esc(p.own)+'</textarea></div>';
  h+='<div class="res" id="res">'+resHtml(p,r)+'</div>';
  h+='<div class="btns"><button type="button" class="btn sec" data-act="dup">Skopiuj skrzynię</button><button type="button" class="btn warn" data-act="del">Usuń</button></div>';
  return h+'</div>';
}
function resHtml(p,r){
  if(!r.E||r.err){ var m=r.err?[r.err]:r.v.errors; return '<div class="ck-bad"><b>Brakuje danych</b><ul>'+m.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul></div>'; }
  var M=r.E.model(sheetOf(p)), N=M.N, h='';
  h+='<h3 class="ck-h">Wychodzi</h3><ul class="ck-facts">'+
    '<li><b>'+f(M.wall.w)+' × '+f(M.wall.h)+'</b>ściana ×'+2*N+'</li>'+
    '<li><b>'+f(M.czo.w)+' × '+f(M.czo.h)+'</b>czoło ×'+2*N+'</li>'+
    '<li><b>'+f(M.lid.w)+' × '+f(M.lid.h)+'</b>wieko ×'+N+'</li>'+
    '<li><b>'+(M.cut.bad?'—':M.cut.total)+'</b>'+(M.cut.bad?'za mały arkusz':pl(M.cut.total,'arkusz','arkusze','arkuszy')+' '+f(M.cut.A)+' × '+f(M.cut.B))+'</li>'+
    '<li><b>'+f(M.inL)+' × '+f(M.inB)+' × '+f(M.inH)+'</b>wnętrze</li>'+
    '<li><b>'+M.nDeck+'</b>desek podłogi'+(M.rest>=0.5?' (pas '+f(M.rest)+')':'')+'</li></ul>';
  if(r.v.warnings.length) h+='<div class="ck-todo"><b>Uwaga</b><ul>'+r.v.warnings.map(function(w){ return '<li>'+esc(w)+'</li>'; }).join('')+'</ul></div>';
  var C=r.E.checks(sheetOf(p)).filter(function(c){ return !c.ok; });
  if(C.length) h+='<div class="ck-bad"><b>Sprawdź</b><ul>'+C.map(function(c){ return '<li>'+c.what+': wychodzi <b>'+c.calc+'</b>, potrzeba <b>'+c.sch+'</b></li>'; }).join('')+'</ul></div>';
  return h;
}

/* ---------- cięcie desek i krawędziaków ---------- */
function cutting(p,r){
  var w=r.E.wood(sheetOf(p)), N=Math.max(1,Math.round(p.count||1)), kerf=Math.max(0,num(p.cut.kerf)||0), G={}, order=[];
  function add(kind,key,label,stock,it){
    var k=kind+'|'+key;
    if(!G[k]){ G[k]={kind:kind,label:label,stock:stock,items:[]}; order.push(k); }
    G[k].items.push(it);
  }
  w.tim.forEach(function(t){ add('tim',f(t.b)+'×'+f(t.h),'Krawędziak '+f(t.b)+' × '+f(t.h),num(p.cut.kraw)||0,{name:t.name,len:t.len,n:t.n*N}); });
  w.brd.forEach(function(b){ add('brd',f(b.t)+'×'+f(b.w),'Deska '+f(b.t)+' × '+f(b.w),num(p.cut.deska)||0,{name:b.name,len:b.len,n:b.n*N,strip:b.strip}); });
  return order.map(function(k){
    var g=G[k], byLen={};
    g.items.forEach(function(it){ var L=r1(it.len); if(!byLen[L]) byLen[L]={len:L,n:0,names:[]}; byLen[L].n+=it.n; if(byLen[L].names.indexOf(it.name)<0) byLen[L].names.push(it.name); });
    var list=Object.keys(byLen).map(function(L){ return byLen[L]; }).sort(function(a,b){ return b.len-a.len; });
    var over=list.filter(function(x){ return !(g.stock>0)||x.len>g.stock+1e-9; });
    var fit=list.filter(function(x){ return g.stock>0&&x.len<=g.stock+1e-9; });
    var bars=[];
    fit.forEach(function(x){
      for(var i=0;i<x.n;i++){
        var need=x.len+kerf, b=null;
        for(var j=0;j<bars.length;j++) if(bars[j].rem>=need-1e-9){ b=bars[j]; break; }
        if(!b){ b={rem:g.stock+kerf,cuts:[]}; bars.push(b); }
        b.cuts.push(x.len); b.rem=r1(b.rem-need);
      }
    });
    var pats={}, porder=[];
    bars.forEach(function(b){ var sig=b.cuts.join('+'); if(!pats[sig]){ pats[sig]={cuts:b.cuts,n:0,waste:Math.max(0,r1(b.rem-kerf))}; porder.push(sig); } pats[sig].n++; });
    var waste=bars.reduce(function(a,b){ return a+Math.max(0,b.rem-kerf); },0);
    var strips=g.items.filter(function(it){ return it.strip; });
    return {kind:g.kind,label:g.label,stock:g.stock,list:list,over:over,bars:bars.length,pats:porder.map(function(s){ return pats[s]; }),waste:r1(waste),strips:strips,N:N};
  });
}
function cutHtml(p,r){
  var C=cutting(p,r), M=r.E.model(sheetOf(p)), N=M.N;
  var h='<div class="ck-params noprint"><span class="ck-pl">Deska</span><input class="ck-in" data-k="cut.deska" inputmode="decimal" value="'+f(p.cut.deska)+'" aria-label="Długość deski handlowej"><span class="ck-pl">Krawędziak</span><input class="ck-in" data-k="cut.kraw" inputmode="decimal" value="'+f(p.cut.kraw)+'" aria-label="Długość krawędziaka handlowego"><span class="ck-u">cm</span></div>';
  h+='<p class="ck-total">Na '+N+' '+pl(N,'skrzynię','skrzynie','skrzyń')+' <span>· rzaz '+f(num(p.cut.kerf)||0)+' cm</span></p>';
  h+='<ul class="ck-facts">'+C.map(function(g){ var o=g.over.reduce(function(a,x){ return a+x.n; },0); return '<li><b>'+g.bars+(o?' + '+o:'')+' szt.</b>'+esc(g.label.toLowerCase())+(g.bars?' po '+f(g.stock):'')+(o?', '+o+' na wymiar':'')+'</li>'; }).join('')+
    (M.cut.bad?'':'<li><b>'+M.cut.total+' '+pl(M.cut.total,'arkusz','arkusze','arkuszy')+'</b>płyta '+f(M.cut.A)+' × '+f(M.cut.B)+'</li>')+'</ul>';
  C.forEach(function(g){
    var maxL=g.stock||1;
    h+='<section class="ck-sec"><h3>'+esc(g.label)+' <small>'+(g.bars?g.bars+' szt. po '+f(g.stock)+', odpad '+f(r1(g.waste/100))+' m':'')+'</small></h3>';
    h+='<p class="ck-h">Do cięcia <small>od najdłuższych, ustaw ogranicznik</small></p><ul class="cutp">'+g.list.map(function(x){
      return '<li><span class="q">×'+x.n+'</span><span class="l">'+f(x.len)+'<small>'+esc(x.names.join(', ').toLowerCase())+'</small></span><span class="o">'+(g.over.indexOf(x)>-1?'na wymiar':'')+'</span></li>';
    }).join('')+'</ul>';
    g.strips.forEach(function(it){ h+='<p class="ck-hint">'+esc(it.name)+': w każdej skrzyni 1 pas <b>'+f(it.strip)+'</b> docięty wzdłuż.</p>'; });
    if(g.over.length) h+='<div class="ck-todo"><b>Dłuższe niż '+f(g.stock)+'</b><ul>'+g.over.map(function(x){ return '<li>'+f(x.len)+' ×'+x.n+': zamów na wymiar albo dłuższe</li>'; }).join('')+'</ul></div>';
    if(g.pats.length){
      h+='<p class="ck-h">Z czego ciąć <small>sztuki po '+f(g.stock)+'</small></p><ul class="cutp">'+g.pats.map(function(pt){
        return '<li><span class="q">×'+pt.n+'</span><span class="l">'+pt.cuts.map(f).join(' + ')+'</span><span class="o">odpad '+f(pt.waste)+'</span><span class="bar1">'+pt.cuts.map(function(c){ return '<i class="'+(g.kind==='tim'?'tim':'')+'" style="width:'+r1(c/maxL*100)+'%"></i>'; }).join('')+'</span></li>';
      }).join('')+'</ul>';
    }
    h+='</section>';
  });
  h+='<div class="btns noprint"><button type="button" class="btn sec" data-act="copycut">Kopiuj listę do WhatsAppa</button></div>';
  return h;
}
function cutText(p,r){
  var C=cutting(p,r), M=r.E.model(sheetOf(p)), out=[headTxt(p),''];
  if(!M.cut.bad) out.push('Płyta '+f(M.cut.A)+' × '+f(M.cut.B)+': '+M.cut.total+' '+pl(M.cut.total,'arkusz','arkusze','arkuszy'));
  C.forEach(function(g){
    out.push('');
    out.push(g.label+(g.bars?' – '+g.bars+' szt. po '+f(g.stock):''));
    g.list.forEach(function(x){ out.push('• '+f(x.len)+' ×'+x.n+' ('+x.names.join(', ').toLowerCase()+')'+(g.over.indexOf(x)>-1?' NA WYMIAR':'')); });
  });
  return out.join('\n');
}

/* ---------- obraz PNG (do WhatsAppa) ---------- */
var CAPCSS=document.getElementById('fonts').textContent+document.getElementById('capcss').textContent;
function toast(t){ var e=document.createElement('div'); e.className='toast'; e.textContent=t; document.body.appendChild(e); setTimeout(function(){ e.remove(); },2600); }
function cleanClone(el){
  var c=el.cloneNode(true);
  c.querySelectorAll('.ck-subtabs,.ck-next,.noprint,button,script').forEach(function(x){ x.remove(); });
  c.querySelectorAll('input').forEach(function(i){ var s=document.createElement('b'); s.textContent=i.value; i.replaceWith(s); });
  c.querySelectorAll('[id]').forEach(function(x){ x.removeAttribute('id'); });
  return c;
}
function pageHtml(p,title){ return '<p class="ck-ptab" style="display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #D2D8D0;padding-bottom:4px"><span>'+esc(headTxt(p))+'</span><span style="text-transform:uppercase">'+esc(title)+'</span></p>'; }
function capture(nodes,width){
  width=width||430;
  var root=document.documentElement, prev=root.getAttribute('data-theme');
  root.setAttribute('data-theme','light');
  var box=document.createElement('div');
  box.className='cap';
  box.style.cssText='position:absolute;left:-20000px;top:0;width:'+width+'px;padding:14px 14px 22px;background:#fff';
  var inner=document.createElement('div'); inner.className='ck'; box.appendChild(inner);
  nodes.forEach(function(n){ inner.appendChild(n); });
  document.body.appendChild(box);
  var H=Math.ceil(box.getBoundingClientRect().height)+30;
  var xhtml=new XMLSerializer().serializeToString(box);
  box.remove();
  if(prev==null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme',prev);
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+H+'"><foreignObject x="0" y="0" width="'+width+'" height="'+H+'"><div xmlns="http://www.w3.org/1999/xhtml"><style>'+CAPCSS+'</style>'+xhtml.replace('position: absolute; left: -20000px; top: 0px;','')+'</div></foreignObject></svg>';
  var url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  var scale=Math.min(2,Math.sqrt(15e6/(width*H)));
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){
      var cv=document.createElement('canvas'); cv.width=Math.round(width*scale); cv.height=Math.round(H*scale);
      var cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height);
      var draw=function(){ cx.drawImage(img,0,0,cv.width,cv.height); };
      draw();
      setTimeout(function(){ draw(); try{ cv.toBlob(function(b){ b?res(b):rej(new Error('pusty obraz')); },'image/png'); }catch(e){ rej(e); } },120);
    };
    img.onerror=function(){ rej(new Error('nie wczytał się rysunek')); };
    img.src=url;
  });
}
function fileName(p,part){ return ((p.num||'skrzynia').replace(/[^\w\-]+/g,'-')+'-'+part).replace(/-+/g,'-').toLowerCase()+'.png'; }
function shareBlob(blob,name,title){
  var file=null; try{ file=new File([blob],name,{type:blob.type}); }catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
    return navigator.share({files:[file],title:title}).catch(function(e){ if(e&&e.name==='AbortError') return; preview(blob,name); });
  }
  preview(blob,name); return Promise.resolve();
}
function preview(blob,name){
  var u=URL.createObjectURL(blob), isImg=/^image\//.test(blob.type);
  var bg=document.createElement('div'); bg.className='sheet-bg';
  bg.innerHTML='<div class="sheet-pn"><h2>'+esc(name)+'</h2>'+(isImg?'<img alt="" src="'+u+'"><p>Przytrzymaj obraz palcem i wybierz „Udostępnij” albo „Zachowaj w Zdjęciach”.</p>':'')+'<div class="btns"><a class="btn" style="display:grid;place-items:center;text-decoration:none" href="'+u+'" download="'+esc(name)+'">Pobierz</a><button type="button" class="btn sec" data-act="closesheet">Zamknij</button></div></div>';
  document.body.appendChild(bg);
}
function partTitle(){
  if(UI.tab==='budowa'){ for(var i=0;i<SUBS.length;i++) if(SUBS[i][0]===UI.sub) return 'Budowa: '+SUBS[i][1]; }
  for(var j=0;j<TABS.length;j++) if(TABS[j][0]===UI.tab) return TABS[j][1];
  return '';
}
function sharePng(){
  var p=cur(), v=document.getElementById('view'); if(!v) return;
  var t=partTitle(), head=document.createElement('div'); head.innerHTML=pageHtml(p,t);
  var nodes=[head.firstChild]; Array.prototype.forEach.call(cleanClone(v).childNodes,function(n){ nodes.push(n); });
  toast('Przygotowuję obraz…');
  capture(nodes).then(function(b){ return shareBlob(b,fileName(p,t.replace('Budowa: ','')),(p.num||'Skrzynia')+' · '+t); })
    .catch(function(e){ toast('Nie udało się zrobić obrazu ('+e.message+')'); });
}

/* ---------- PDF: wszystkie strony po kolei ---------- */
function printAll(){
  var p=cur(), r=engine(p); if(!r.E||r.err) return;
  var pages=[['schemat','Schemat'],['plyty','Płyty']];
  SUBS.forEach(function(s){ pages.push(['budowa','Budowa: '+s[1],s[0]]); });
  pages.push(['ciecie','Cięcie']);
  var box=document.getElementById('print');
  box.innerHTML=pages.map(function(pg){ return '<section class="pg ck">'+pageHtml(p,pg[1])+viewHtml(p,r,pg[0],pg[2])+'</section>'; }).join('');
  var root=document.documentElement, prev=root.getAttribute('data-theme');
  root.setAttribute('data-theme','light');
  var done=function(){ if(prev==null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme',prev); box.innerHTML=''; window.removeEventListener('afterprint',done); };
  window.addEventListener('afterprint',done);
  setTimeout(function(){ window.print(); },60);
}

/* ---------- kopia zapasowa ---------- */
function exportAll(){
  var blob=new Blob([JSON.stringify({app:'skrzynie-dalpack',v:1,saved:new Date().toISOString(),projects:DB.projects},null,1)],{type:'application/json'});
  var d=new Date(), name='skrzynie-kopia-'+d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+'.json';
  var file=null; try{ file=new File([blob],name,{type:'application/json'}); }catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})) navigator.share({files:[file],title:name}).catch(function(){});
  else preview(blob,name);
}
function importAll(){
  var i=document.createElement('input'); i.type='file'; i.accept='.json,application/json';
  i.onchange=function(){
    var fl=i.files&&i.files[0]; if(!fl) return;
    fl.text().then(function(t){
      var o=JSON.parse(t), ps=Array.isArray(o)?o:o.projects; if(!Array.isArray(ps)) throw new Error('to nie jest kopia skrzyń');
      var n=0; ps.forEach(function(p){ if(!p||typeof p!=='object') return; p=fixProject(p); var ex=byId(p.id); if(ex) Object.assign(ex,p); else DB.projects.push(p); n++; });
      save(true); render(); toast('Wczytano '+n+' '+pl(n,'skrzynię','skrzynie','skrzyń'));
    }).catch(function(e){ toast('Nie udało się wczytać: '+e.message); });
  };
  i.click();
}

/* ---------- zdarzenia ---------- */
document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-act]'); if(!b) return;
  var a=b.getAttribute('data-act'), p=cur();
  if(a==='new'){ var np=blankProject(); DB.projects.push(np); UI.view='proj'; UI.id=np.id; UI.tab='dane'; save(true); render(); window.scrollTo(0,0); var e=document.querySelector('[data-k="num"]'); if(e) e.focus(); }
  else if(a==='open'){ UI.view='proj'; UI.id=b.getAttribute('data-id'); var o=cur(); UI.tab=(engine(o).E&&!engine(o).err)?'budowa':'dane'; render(); window.scrollTo(0,0); }
  else if(a==='list'){ UI.view='list'; render(); window.scrollTo(0,0); }
  else if(a==='tab'){ UI.tab=b.getAttribute('data-t'); render(); window.scrollTo(0,0); }
  else if(a==='ck-tab'){ UI.tab=b.getAttribute('data-t'); render(); window.scrollTo(0,0); }
  else if(a==='ck-sub'){ UI.sub=b.getAttribute('data-s'); render(); var st=document.querySelector('.ck-subtabs'); if(st){ var y=st.getBoundingClientRect().top+window.scrollY-110; if(window.scrollY>y) window.scrollTo(0,y); } }
  else if(a==='layout'&&p){ p.layout=b.getAttribute('data-l'); if(p.layout==='B'&&p.odb.n===2&&p.created>Date.now()-6e5) p.odb.n=0; touch(p); render(); }
  else if(a==='popmode'&&p){ p.pop.mode=b.getAttribute('data-m'); touch(p); render(); }
  else if(a==='dup'&&p){ var c=JSON.parse(JSON.stringify(p)); c.id=uid(); c.num=(p.num?p.num+' (kopia)':''); c.created=c.updated=Date.now(); DB.projects.push(c); UI.id=c.id; UI.tab='dane'; save(true); render(); window.scrollTo(0,0); toast('Skopiowano. Zmień numer i wymiary.'); }
  else if(a==='del'&&p){ if(confirm('Usunąć skrzynię '+(p.num||'bez numeru')+'?')){ DB.projects=DB.projects.filter(function(x){ return x!==p; }); UI.view='list'; save(true); render(); } }
  else if(a==='png') sharePng();
  else if(a==='pdf') printAll();
  else if(a==='copycut'&&p){ var t=cutText(p,engine(p)); (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){ toast('Skopiowano. Wklej w WhatsAppie.'); },function(){ preview(new Blob([t],{type:'text/plain'}),'lista-ciecia.txt'); }); }
  else if(a==='ck-sheet-reset'&&p){ p.sheet={SA:250,SB:125}; touch(p); render(); }
  else if(a==='export') exportAll();
  else if(a==='import') importAll();
  else if(a==='closesheet'){ var s=b.closest('.sheet-bg'); if(s) s.remove(); }
});
document.addEventListener('click',function(ev){ if(ev.target.classList&&ev.target.classList.contains('sheet-bg')) ev.target.remove(); });
function touch(p){ p.updated=Date.now(); ENG.key=''; save(); }
function readInput(el){
  var p=cur(); if(!p) return null;
  var k=el.getAttribute('data-k'); if(!k){ var ck=el.getAttribute('data-ck-in'); if(ck&&ck.indexOf('sheet.')===0) k=ck; }
  if(!k) return null;
  if(el.hasAttribute('data-text')){ set(p,k,el.value); }
  else { var v=num(el.value); if(v!=null&&el.hasAttribute('data-int')) v=Math.round(v); if(v!=null&&v<0) v=null; set(p,k,v); el.setAttribute('aria-invalid',(el.value.trim()!==''&&v==null)?'true':'false'); }
  touch(p);
  return {p:p,k:k};
}
var resT=null;
document.addEventListener('input',function(ev){
  var el=ev.target; if(!el.matches||!el.matches('[data-k]')) return;
  var x=readInput(el); if(!x) return;
  if(UI.tab==='dane'){
    clearTimeout(resT); resT=setTimeout(function(){ var p=cur(), r=engine(p), e=document.getElementById('res'); if(e) e.innerHTML=resHtml(p,r);
      var tt=document.querySelector('.top .tt'); if(tt) tt.innerHTML='<b>'+esc(p.num||'Bez numeru')+'</b><small>'+esc(dimsTxt(p))+' · ×'+(p.count||1)+(p.day?' · '+esc(p.day):'')+'</small>'; },220);
  }
});
document.addEventListener('change',function(ev){
  var el=ev.target; if(!el.getAttribute) return;
  if(el.matches('[data-ck-in]')){ var x=readInput(el); if(x){ var s=x.p.sheet; ['SA','SB'].forEach(function(k){ if(!(s[k]>0)) s[k]=k==='SA'?250:125; }); } render(); return; }
  if(el.matches('[data-k]')&&UI.tab!=='dane'){ render(); return; }
  if(el.matches('[data-k]')&&UI.tab==='dane'){ var p=cur(); if(p) renderBarOnly(p); }
});
function renderBarOnly(p){ var r=engine(p); var bs=$bar.querySelectorAll('button'); if(bs[1]) bs[1].disabled=!(r.E&&!r.err); }

window.addEventListener('pagehide',function(){ save(true); });
document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='hidden') save(true); });
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(function(){});
render();
window.__APP={DB:DB,UI:UI,render:render,engine:engine,cutting:cutting,capture:capture,cleanClone:cleanClone,pageHtml:pageHtml,cur:cur,fixProject:fixProject,blankProject:blankProject,cutText:cutText,viewHtml:viewHtml};
})();
