'use strict';
const $=id=>document.getElementById(id),SK='kat_v3';
const LS={g(k){try{return localStorage.getItem(k)}catch(e){return null}},s(k,v){try{localStorage.setItem(k,v)}catch(e){}},d(k){try{localStorage.removeItem(k)}catch(e){}}};
const S={files:[],df:null,H:[],xmap:{},rows:[],sel:new Set(),anc:null,flt:'',csvOK:false,xlsOK:false,built:false,exp:false,step:1};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const lc=s=>String(s).toLocaleLowerCase('tr');
/* ses + bildirim */
const ICON_ON='<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',ICON_OFF='<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
let AC=null,snd=LS.g('kat_snd')!=='off';
function tn(f,ty,d,v=.08,dl=0){if(!snd)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+dl;o.type=ty;o.frequency.value=f;o.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02);}catch(e){}}
const SFX={click(){tn(620,'sine',.07,.06)},ok(){tn(740,'sine',.12,.08);tn(990,'sine',.16,.07,.07)},wn(){tn(420,'triangle',.18,.09)},er(){tn(200,'sawtooth',.16,.07);tn(150,'sawtooth',.2,.06,.09)},in(){tn(560,'sine',.09,.06)}};
function sndUI(){$('bSnd').classList.toggle('mute',!snd);$('bSnd').innerHTML=(snd?ICON_ON:ICON_OFF)+'<span class="lb">'+(snd?'Ses Açık':'Ses Kapalı')+'</span>';}
function note(m,t='in',d=3500){SFX[t]&&SFX[t]();const e=document.createElement('div');e.className='t '+t;e.textContent=m;$('toast').appendChild(e);setTimeout(()=>e.remove(),d);}
/* modallar */
const openM=id=>$(id).classList.add('on'),closeM=id=>$(id).classList.remove('on');
document.querySelectorAll('.ov').forEach(o=>{o.addEventListener('click',e=>{if(e.target===o||e.target.hasAttribute('data-x'))closeM(o.id)})});
let cfCb=null;
function conf(t,d,cb,yes){$('ct').textContent=t;$('cd').textContent=d;$('cOk').textContent=yes||'Evet';cfCb=cb;openM('mC');}
$('cOk').onclick=()=>{closeM('mC');const c=cfCb;cfCb=null;c&&c();};
/* tema */
let dark=LS.g('emv')?LS.g('emv')==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,tmeta=document.querySelector('meta[name=theme-color]');
const SUN='<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',MOON='<svg viewBox="0 0 24 24"><path class="f" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
function theme(save){const t=dark?'dark':'light';document.documentElement.dataset.theme=t;$('knob').innerHTML=dark?MOON:SUN;$('tog').setAttribute('aria-checked',dark);if(tmeta)tmeta.content=dark?'#080A0F':'#ECEEF4';if(save)LS.s('emv',t);}
theme(false);
function toggleTheme(){
  const next=!dark,tg=$('tog').getBoundingClientRect(),x=tg.left+tg.width/2,y=tg.top+tg.height/2,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const apply=()=>{dark=next;theme(true);const k=$('knob');k.classList.remove('spin');void k.offsetWidth;k.classList.add('spin');};
  if(!document.startViewTransition||reduce){apply();return;}
  document.documentElement.classList.add('theme-vt');
  const vt=document.startViewTransition(apply);
  vt.ready.then(()=>document.documentElement.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},{duration:700,easing:'cubic-bezier(.65,0,.25,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
  vt.finished.finally(()=>document.documentElement.classList.remove('theme-vt'));
}
$('tog').onclick=toggleTheme;
$('tog').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleTheme();}};
addEventListener('storage',e=>{if(e.key==='emv'&&(e.newValue==='dark'||e.newValue==='light')){dark=e.newValue==='dark';theme(false);}});
/* kesirler */
const gcd=(a,b)=>b===0?a:gcd(b,a%b),lcm=(a,b)=>a/gcd(a,b)*b;
function fS(p,q){if(!q)q=1;const g=gcd(Math.abs(p),Math.abs(q))||1;return{p:p/g,q:q/g};}
function fA(a,b){const l=lcm(a.q,b.q);return fS(a.p*(l/a.q)+b.p*(l/b.q),l);}
function fM(a,b){const g1=gcd(Math.abs(a.p),b.q)||1,g2=gcd(Math.abs(b.p),a.q)||1;return fS((a.p/g1)*(b.p/g2),(a.q/g2)*(b.q/g1));}
const fEq=(a,b)=>{const x=fS(a.p,a.q),y=fS(b.p,b.q);return x.p===y.p&&x.q===y.q;},fF=f=>f.p/f.q,fStr=f=>{const s=fS(f.p,f.q);return s.p+'/'+s.q;};
function nPart(s){s=String(s).trim().replace(/\s/g,'');if(/^[1-9]\d{0,2}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return parseFloat(s.replace(',','.'));}
function fParse(s){if(s==null)return{p:0,q:1};s=String(s).trim();if(s.includes('/')){const[a,b]=s.split('/');return fS(Math.round(nPart(a))||0,Math.round(nPart(b))||1);}const v=parseFloat(s.replace(',','.'));return isNaN(v)?{p:0,q:1}:fS(Math.round(v*1e6),1e6);}
const pint=(v,d)=>{const n=parseInt(v);return isNaN(n)?d:n;};
function calcTotal(){let t={p:0,q:1};S.rows.forEach(r=>{if(!r.cl)t=fA(t,fS(pint(r.arsaPay,0),pint(r.arsaPayda,1)));});const ts=fS(t.p,t.q);return{ts,ok:S.rows.length>0&&ts.p===ts.q};}
/* csv */
function readText(f){return new Promise((r,j)=>{const a=new FileReader();a.onload=e=>{const t=e.target.result;if(t.includes('\uFFFD')){const b=new FileReader();b.onload=x=>r(x.target.result.replace(/^\uFEFF/,''));b.onerror=j;b.readAsText(f,'windows-1254');}else r(t.replace(/^\uFEFF/,''));};a.onerror=j;a.readAsText(f,'UTF-8');});}
const readBuf=f=>new Promise((r,j)=>{const a=new FileReader();a.onload=e=>r(e.target.result);a.onerror=j;a.readAsArrayBuffer(f);});
function parseCSV(text){
  const lines=text.split(/\r?\n/),fl=lines[0]||'',d=fl.split(';').length>fl.split(',').length?';':',';
  const pr=l=>{const r=[];let c='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(ch==='"'){if(q&&l[i+1]==='"'){c+='"';i++;}else q=!q;}else if(ch===d&&!q){r.push(c.trim());c='';}else c+=ch;}r.push(c.trim());return r;};
  const H=pr(lines[0]),rows=[];
  for(let i=1;i<lines.length;i++){if(!lines[i].trim())continue;const c=pr(lines[i]),o={};H.forEach((h,k)=>o[h]=c[k]??'');rows.push(o);}
  return{H,rows};
}
function dropzone(z,inp,cb){
  z.onclick=()=>inp.click();
  ['dragover','dragenter'].forEach(e=>z.addEventListener(e,ev=>{ev.preventDefault();z.classList.add('dv')}));
  z.addEventListener('dragleave',ev=>{if(!z.contains(ev.relatedTarget))z.classList.remove('dv')});
  z.addEventListener('drop',ev=>{ev.preventDefault();z.classList.remove('dv');cb([...ev.dataTransfer.files]);});
  inp.onchange=()=>{cb([...inp.files]);inp.value='';};
}
['dragover','drop'].forEach(e=>window.addEventListener(e,ev=>ev.preventDefault()));
let _bt;
function listFiles(){
  const l=$('cl');l.innerHTML='';
  S.files.forEach((it,i)=>{const d=document.createElement('div');d.className='fi'+(it.err?' bad':'');d.innerHTML=`<span title="${esc(it.name)}">${esc(it.name)}<small>${it.err?esc(it.err):it.rows.length+' satır okundu'}</small></span><input placeholder="Blok adı" value="${esc(it.blokAdi||'')}" data-i="${i}" aria-label="Blok adı"><button data-i="${i}" aria-label="Dosyayı kaldır">×</button>`;l.appendChild(d);});
  l.querySelectorAll('input').forEach(x=>x.oninput=()=>{const it=S.files[+x.dataset.i],prev=it.blokAdi||'-';it.blokAdi=x.value.trim();it.manual=!!it.blokAdi;const nw=it.blokAdi||'-';if(prev!==nw&&!S.files.some(f=>f!==it&&(f.blokAdi||'-')===prev))S.rows.forEach(r=>{if(r.blok===prev)r.blok=nw;});clearTimeout(_bt);_bt=setTimeout(()=>loadCSV(false),250);});
  l.querySelectorAll('button').forEach(x=>x.onclick=()=>{S.files.splice(+x.dataset.i,1);loadCSV();});
}
dropzone($('cz'),$('ci'),async fs=>{
  const ex=new Set(S.files.map(f=>f.name));
  for(const f of fs){
    if(!/\.csv$/i.test(f.name)){note(f.name+' CSV değil, eklenmedi','wn');continue;}
    if(ex.has(f.name)){note(f.name+' zaten ekli','wn');continue;}
    const it={name:f.name,blokAdi:'',manual:false,H:[],rows:[],err:''};
    try{const p=parseCSV(await readText(f));it.H=p.H;it.rows=p.rows;
      if(!p.rows.length)it.err='Dosyada veri satırı yok';
      else if(!findCol(p.H,['Arsa Payı','Arsa']))it.err='“Arsa Payı” sütunu yok — TKGM CSV’si değil';
      else{const c=p.H.find(h=>h.trim()==='Blok Adı');if(c){const v=p.rows.map(r=>r[c]).find(x=>x&&x.trim());if(v)it.blokAdi=v;}}
    }catch(e){it.err='Dosya okunamadı';}
    S.files.push(it);ex.add(f.name);
  }
  loadCSV();
});
let sess=false;
function loadCSV(relist=true){
  const all=[];let mh=[];
  S.files.forEach((it,fi)=>{if(it.err)return;it.H.forEach(h=>{if(!mh.includes(h))mh.push(h);});const blok=it.blokAdi||'-';it.rows.forEach(r=>{const o={...r,__f:fi};if(it.manual||!(o['Blok Adı']||'').trim())o['Blok Adı']=blok;all.push(o);});});
  if(!all.length){if(sess){S.rows=[];S.base=null;S.built=false;S.csvOK=false;S.df=null;S.sel.clear();S.anc=null;sess=false;renderT();selInf();}}
  else{if(!mh.includes('Blok Adı'))mh.push('Blok Adı');S.df=all;S.H=mh;S.csvOK=true;sess=true;rebuild();}
  if(relist)listFiles();save();ui();
}
/* excel */
function xUI(){const b=$('xok');if(!S.xlsOK){b.style.display='none';return;}b.style.display='flex';b.innerHTML='<span>✓ '+esc(S.xname||'Kayıtlı Excel')+' · '+Object.keys(S.xmap).length+' malik</span><button id="xRm">Kaldır</button>';$('xRm').onclick=()=>{S.xmap={};S.xlsOK=false;S.xname='';S.rows.forEach(r=>r.adSoyad='');save();xUI();renderT();ui();note('Excel kaldırıldı, atamalar temizlendi','wn');};}
dropzone($('xz'),$('xi'),async fs=>{
  const f=fs.find(x=>/\.(xlsx|xls|xlsm)$/i.test(x.name));if(!f){note('Yalnızca Excel (.xlsx .xlsm .xls) yüklenebilir','wn');return;}
  try{
    const wb=XLSX.read(new Uint8Array(await readBuf(f)),{type:'array'});
    const raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''}),n=raw.length,map={};
    raw.slice(2,n>4?n-2:n).forEach(r=>{
      const k=String(r[2]||'').trim();if(!k)return;
      const pR=String(r[11]||'').trim(),qR=String(r[12]||'').trim();
      const v=pR.includes('/')?fParse(pR):fS(Math.round(nPart(pR))||0,Math.round(nPart(qR))||1);
      if(!(v.p>0&&v.q>0))return;
      map[k]=map[k]?fA(map[k],v):v;
    });
    const c=Object.keys(map).length;
    if(!c){note('Excel’de malik bulunamadı. C (malik), L (pay), M (payda) sütunlarını kontrol edin','er',6000);return;}
    S.xmap=map;S.xlsOK=true;S.xname=f.name;xUI();save();renderT();ui();note('Excel yüklendi: '+c+' malik','ok');
  }catch(e){note('Excel okunamadı: '+e.message,'er',5000);}
});
/* tablo oluştur + doğrulama */
function findCol(H,c){for(const x of c)for(const h of H)if(lc(h.trim())===lc(x))return h;for(const x of c)for(const h of H)if(lc(h).includes(lc(x)))return h;return null;}
function rebuild(){
  const H=S.H,bC=findCol(H,['Blok Adı','Blok']),kC=findCol(H,['Kat']),nC=findCol(H,['B.B. No','B.B','BB No']),aC=findCol(H,['Arsa Payı','Arsa']);
  const pC=H.find(h=>lc(h.trim())==='pay'),dC=H.find(h=>lc(h.trim())==='payda');
  S.noArsa=!aC;
  const bk=o=>o.blok+'|'+o.kat+'|'+o.bbNo,old=new Map(),om={};
  S.rows.forEach(r=>{const b=bk(r);om[b]=r.cl?(om[b]||0)+1:0;old.set(b+'#'+om[b],r);});
  const skip=new Set([bC,kC,nC,aC].filter(Boolean));
  const ex=H.filter(h=>h&&!skip.has(h)&&lc(h.trim())!=='maks kimlik no');
  const par=[],kids=new Map(),first=new Map();
  S.df.forEach(r=>{
    const f=aC?fParse(r[aC]):{p:0,q:1},o={adSoyad:'',pay:'1',payda:'1',blok:bC?r[bC]||'':'',kat:kC?r[kC]||'':'',bbNo:nC?r[nC]||'':'',arsaPay:String(f.p),arsaPayda:String(f.q),x:{}};
    ex.forEach(c=>o.x[c]=r[c]||'');
    if(pC&&dC){const a=pint(r[pC],0),b=pint(r[dC],0);if(a>0&&b>0&&a<=b){o.pay=String(a);o.payda=String(b);o.hs=true;}}
    const b=bk(o),p=first.get(b);
    if(o.bbNo.trim()&&p&&p.f===r.__f&&p.o.arsaPay===o.arsaPay&&p.o.arsaPayda===o.arsaPayda){o.cl=true;o.auto=true;p.o.auto=true;(kids.get(b)||kids.set(b,[]).get(b)).push(o);}
    else{if(!first.has(b))first.set(b,{o,f:r.__f});par.push(o);}
  });
  const out=[];
  par.forEach(p=>{out.push(p);const b=bk(p),k=kids.get(b);if(k&&first.get(b).o===p){k.forEach(c=>out.push(c));const n=k.length+1;[p,...k].forEach(x=>{if(!x.hs){x.pay='1';x.payda=String(n);}});}});
  S.base=JSON.parse(JSON.stringify(out));
  const on={};
  out.forEach(o=>{const b=bk(o);on[b]=o.cl?(on[b]||0)+1:0;const p=old.get(b+'#'+on[b]);if(p){o.adSoyad=p.adSoyad;o.pay=p.pay;o.payda=p.payda;}});
  S.rows=out;S.built=true;S.sel.clear();S.anc=null;S.exp=false;renderT();
}
const hasX=n=>Object.prototype.hasOwnProperty.call(S.xmap,n);
function checkData(){
  const E=[],W=[],fe=S.files.filter(x=>x.err);
  fe.forEach(x=>E.push(x.name+': '+x.err));
  if(!S.rows.length)return{E:E.length?E:['CSV dosyası yüklenmedi'],W,ok:false,empty:!fe.length};
  let bad=0,dup=0,miss=0;const seen=new Set();
  S.rows.forEach(r=>{if(r.cl)return;const p=pint(r.arsaPay,0),q=pint(r.arsaPayda,1);if(!(p>0&&q>0&&p<=q))bad++;const b=String(r.bbNo).trim();if(!b)miss++;else{const k=r.blok+'|'+b;if(seen.has(k))dup++;seen.add(k);}});
  if(S.noArsa)E.push('CSV’de “Arsa Payı” sütunu yok');
  if(bad)E.push(bad+' dairenin arsa payı geçersiz (boş, 0 veya paydadan büyük)');
  if(dup)E.push(dup+' daire birden fazla kez var — aynı CSV iki kez eklenmiş olabilir');
  const{ts,ok}=calcTotal();
  if(!bad&&!ok)E.push('Arsa payları toplamı '+fStr(ts)+'; 1/1 olmalı (eksik blok veya hatalı CSV olabilir)');
  if(S.xlsOK){let xt={p:0,q:1};Object.values(S.xmap).forEach(v=>xt=fA(xt,v));xt=fS(xt.p,xt.q);if(xt.p!==xt.q)E.push('Excel malik payları toplamı '+fStr(xt)+'; 1/1 olmalı');}
  else W.push('Excel yüklenmedi (isteğe bağlı): malik atanamaz, dağılımsız çıktı alınır');
  if(miss)W.push(miss+' dairenin B.B. numarası boş');
  return{E,W,ok:!E.length,empty:false};
}
const dif=x=>{const d=fA(x.b,{p:-x.r.p,q:x.r.q});return Math.abs(d.p)+'/'+d.q;};
function ownerStats(){
  const o={gp:0,tot:S.rows.length,un:S.rows.filter(r=>!r.adSoyad.trim()).length,bad:0,pe:0,E:[],F:[],K:[],real:{}},Z={p:0,q:1};o.asg=o.tot-o.un;
  S.rows.forEach(r=>{const p=pint(r.pay,0),q=pint(r.payda,1);if(!(p>0&&q>0&&p<=q))o.pe++;const n=r.adSoyad.trim();if(!n)return;if(S.xlsOK&&!hasX(n))o.bad++;const v=fM(fS(pint(r.arsaPay,0),pint(r.arsaPayda,1)),fS(p,q));o.real[n]=o.real[n]?fA(o.real[n],v):v;});
  for(let a=0;a<S.rows.length;){const[x,y]=grp(a);if(y-x>1){const t=gsum(x,y);if(t.p!==t.q)o.gp++;}a=y;}
  if(S.xlsOK)new Set([...Object.keys(S.xmap),...Object.keys(o.real)]).forEach(k=>{const b=S.xmap[k]||Z,r=o.real[k]||Z,it={k,b,r};fEq(b,r)?o.K.push(it):fF(r)>fF(b)?o.F.push(it):o.E.push(it);});
  return o;
}
function gate(n){
  if(n===1){const c=checkData();return c.ok?{ok:true,msg:'Veriler doğru — malik atamaya geçebilirsiniz'}:{ok:false,msg:c.empty?'Dosyalar yüklenmedi':'Hata var: '+c.E.length+' sorun düzeltilmeden devam edilemez'};}
  if(n===2){
    if(!S.xlsOK)return{ok:true,msg:'Excel yok — malik atanmadan devam edilir'};
    const o=ownerStats();if(!o.asg)return{ok:true,msg:'Malik atanmadı — dağılımsız çıktı alınır'};
    const e=[];if(o.un)e.push(o.un+' daire atanmadı');if(o.bad)e.push(o.bad+' daire Excel’de olmayan malike atanmış');if(o.pe)e.push(o.pe+' dairede pay/payda geçersiz');if(o.gp)e.push(o.gp+' ortaklı dairede hisseler toplamı 1 değil');if(o.E.length)e.push(o.E.length+' malikte eksik pay');if(o.F.length)e.push(o.F.length+' malikte fazla pay');
    return e.length?{ok:false,msg:'Hata var: '+e.join(' · ')}:{ok:true,msg:'Tüm atamalar doğru'};
  }
  return{ok:true,msg:''};
}
const maxStep=()=>!checkData().ok?1:!gate(2).ok?2:3;
/* tablo */
const COLS=[['adSoyad','Malik'],['blok','Blok'],['kat','Kat'],['bbNo','B.B. No'],['pay','Pay'],['payda','Payda'],['arsaPay','Arsa Pay'],['arsaPayda','Arsa Payda']];
const vis=r=>!S.flt||[r.adSoyad,r.blok,r.kat,r.bbNo,r.pay,r.payda,r.arsaPay,r.arsaPayda].some(v=>lc(v).includes(lc(S.flt)));
const visIdx=()=>S.rows.map((r,i)=>vis(r)?i:-1).filter(i=>i>=0);
const GH=[215,275,28,175,325,48,95];
const lock=new Set(['blok','kat','bbNo','arsaPay','arsaPayda']);
function grp(i){let a=i;while(a>0&&S.rows[a].cl)a--;let b=a+1;while(S.rows[b]&&S.rows[b].cl)b++;return[a,b];}
function gsum(a,b){let t={p:0,q:1};for(let k=a;k<b;k++)t=fA(t,fS(pint(S.rows[k].pay,0),pint(S.rows[k].payda,1)));return fS(t.p,t.q);}
function rowCap(i){
  const r=S.rows[i],[a,b]=grp(i),n=b-a;if(n<2)return'';
  const h=`<span class="sh">Hisse ${esc(r.pay)}/${esc(r.payda)}</span>`;
  if(r.cl)return`<div class="gt"><i class="ln"></i><span>${i-a+1}. malik · ${esc(r.blok)} Blok · Kat ${esc(r.kat)} · No ${esc(r.bbNo)}</span>${h}</div>`;
  const t=gsum(a,b),ok=t.p===t.q;
  return`<div class="gt gh"><span>👥 Ortaklı daire · ${n} malik${r.auto?' · CSV’den algılandı':''}</span>${h}<span class="gs ${ok?'ok':'er'}">Toplam ${fStr(t)} ${ok?'✓':'✗ 1 olmalı'}</span><button class="eq" data-i="${i}" title="Hisseleri eşit dağıt">Eşit böl</button></div>`;
}
function capUpd(i){const[a,b]=grp(i);for(let k=a;k<b;k++){const tr=tbd.querySelector(`tr[data-i="${k}"]`);if(!tr)continue;const td=tr.firstElementChild;const o=td.querySelector('.gt');if(o)o.remove();td.insertAdjacentHTML('afterbegin',rowCap(k));}}
function renderT(){
  const has=S.rows.length>0;$('tb').style.display=has?'':'none';$('emp').style.display=has?'none':'';
  $('rc').textContent=S.rows.length+' satır';if(!has)return;
  $('th').innerHTML='<tr>'+COLS.map(c=>`<th>${c[1]}</th>`).join('')+'<th></th></tr>';
  let gi=-1;$('tbd').innerHTML=S.rows.map((r,i)=>{
    const[a,b]=grp(i);if(!r.cl&&b-a>1)gi++;
    const sty=[b-a>1?`--g:hsl(${GH[gi%GH.length]} 70% 48%)`:'',vis(r)?'':'display:none'].filter(Boolean).join(';'),cls=((S.sel.has(i)?'rs ':'')+(r.cl?'cl ':'')+(!r.cl&&b-a>1?'gp ':'')).trim();
    return `<tr data-i="${i}"${cls?` class="${cls}"`:''}${sty?` style="${sty}"`:''}>`+COLS.map(c=>c[0]==='adSoyad'?`<td>${rowCap(i)}<button class="mb${r.adSoyad?(S.xlsOK&&!hasX(r.adSoyad)?' x':''):' e'}" data-i="${i}"><span>${r.adSoyad?esc(r.adSoyad):'Seçiniz…'}</span><span>▾</span></button></td>`:`<td><input data-k="${c[0]}" data-i="${i}" value="${esc(r[c[0]])}"${r.cl&&lock.has(c[0])?' disabled':''}></td>`).join('')+`<td class="ac2">${r.cl?'':`<button class="dp" data-i="${i}" title="Bu daireye ortak malik ekle">＋ Ortak malik ekle</button>`}<button class="rm" data-i="${i}" title="${r.cl?'Ortak malik satırını sil':'Satırı sil'}">✕</button></td></tr>`;}).join('');
}
const tbd=$('tbd');
tbd.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;const i=+e.target.dataset.i;S.rows[i][k]=e.target.value;if(lock.has(k))for(let j=i+1;S.rows[j]&&S.rows[j].cl;j++){S.rows[j][k]=e.target.value;const t=tbd.querySelector(`input[data-i="${j}"][data-k="${k}"]`);if(t)t.value=e.target.value;}if(k==='pay'||k==='payda'||lock.has(k))capUpd(i);sched();});
tbd.addEventListener('click',e=>{
  const eq=e.target.closest('.eq');if(eq){const[a,b]=grp(+eq.dataset.i);for(let k=a;k<b;k++){S.rows[k].pay='1';S.rows[k].payda=String(b-a);const t=tbd.querySelector(`tr[data-i="${k}"]`);if(t){t.querySelector('[data-k=pay]').value='1';t.querySelector('[data-k=payda]').value=String(b-a);}}capUpd(a);sched();note('Hisseler 1/'+(b-a)+' olarak eşit bölündü','ok');return;}
  const dp=e.target.closest('.dp');if(dp){const[a,b]=grp(+dp.dataset.i),p=S.rows[a];S.rows.splice(b,0,{...p,adSoyad:'',x:{...p.x},cl:true});const n=b-a+1;for(let k=a;k<=b;k++){S.rows[k].pay='1';S.rows[k].payda=String(n);}S.sel.clear();renderT();selInf();sched();note('Ortak malik eklendi — paylar 1/'+n+' olarak bölündü, gerekirse Pay/Payda’yı değiştirin','ok',5000);return;}
  const rm=e.target.closest('.rm');
  if(rm){const i=+rm.dataset.i;conf(S.rows[i].cl?'Ortak malik satırını sil':'Daireyi sil',S.rows[i].cl?'Bu ortak malik satırı silinecek. Emin misiniz?':'Daire (varsa ortak malik satırlarıyla birlikte) silinecek. Emin misiniz?',()=>{const[a,b]=grp(i);if(S.rows[i].cl){S.rows.splice(i,1);const[a2,b2]=grp(a);for(let k=a2;k<b2;k++){S.rows[k].pay='1';S.rows[k].payda=String(b2-a2);}}else S.rows.splice(i,b-a);S.sel.clear();S.anc=null;renderT();selInf();sched();});return;}
  const mb=e.target.closest('.mb');if(mb){e.stopPropagation();openDD(mb);return;}
  const tr=e.target.closest('tr');if(!tr)return;
  if(e.target.closest('input')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)return;
  const i=+tr.dataset.i;
  if(e.ctrlKey||e.metaKey){S.sel.has(i)?S.sel.delete(i):S.sel.add(i);S.anc=i;}
  else if(e.shiftKey&&S.anc!=null){const v=visIdx(),a=v.indexOf(S.anc),b=v.indexOf(i);if(a>-1&&b>-1)for(let k=Math.min(a,b);k<=Math.max(a,b);k++)S.sel.add(v[k]);}
  else{S.anc=i;if(S.sel.has(i)&&S.sel.size===1)S.sel.clear();else{S.sel.clear();S.sel.add(i);}}
  syncSel();
});
function syncSel(){tbd.querySelectorAll('tr').forEach(t=>t.classList.toggle('rs',S.sel.has(+t.dataset.i)));selInf();}
function selInf(){$('si').textContent=S.sel.size?S.sel.size+' seçili':'';}
$('q').oninput=e=>{S.flt=e.target.value;tbd.querySelectorAll('tr').forEach(t=>t.style.display=vis(S.rows[+t.dataset.i])?'':'none');};
$('bAll').onclick=()=>{visIdx().forEach(i=>S.sel.add(i));syncSel();};
$('bNone').onclick=()=>{S.sel.clear();syncSel();};
/* malik dropdown */
let ddI=-1,ddB=null,ddH=-1,ddS=new Map();const names=()=>Object.keys(S.xmap).sort((a,b)=>a.localeCompare(b,'tr'));
function closeDD(){$('dd').classList.remove('on');ddI=-1;ddB=null;}
function flash(tr){tr.classList.remove('fx');void tr.offsetWidth;tr.classList.add('fx');}
function setOwner(i,v){if(v&&!hasX(v)){note('“'+v+'” Excel listesinde yok, atanamaz','er');return;}S.rows[i].adSoyad=v;const b=tbd.querySelector(`.mb[data-i="${i}"]`);if(b){b.className='mb'+(v?'':' e');b.firstChild.textContent=v||'Seçiniz…';flash(b.closest('tr'));}panel();}
function ddRender(q){
  ddH=-1;
  const l=$('ddl'),qt=q.trim(),cur=ddI>=0?S.rows[ddI].adSoyad:'';l.innerHTML='';
  const add=(t,c,fn,tg)=>{const d=document.createElement('div');d.className=c;if(tg){const i=document.createElement('i');i.className='dt '+tg;i.title=DT[tg];d.appendChild(i);}d.appendChild(document.createTextNode(t));d.onclick=fn;l.appendChild(d);};
  add('— Boş bırak —','em',()=>{setOwner(ddI,'');closeDD();sched();});
  const ns=names(),fl=qt?ns.filter(n=>lc(n).includes(lc(qt))):ns;
  fl.forEach(n=>add(n,n===cur?'cu':'',()=>{setOwner(ddI,n);closeDD();sched();},ddS.get(n)));
  if(!ns.length)add('Excel yüklenmedi — malik atanamaz','em',()=>{});else if(!fl.length)add('Excel listesinde bulunamadı','em',()=>{});
}
function lims(){
  const q=x=>document.querySelector(x),R=e=>e?e.getBoundingClientRect():null,t=R(q('.tb')),h=R($('th')),n=R(q('.nav'));
  return{top:Math.max(0,t?t.bottom:0,h&&h.height?h.bottom:0),bot:Math.min(n?n.top:innerHeight,innerHeight)};
}
function ensureRoom(btn){
  const L=lims(),r=btn.getBoundingClientRect(),below=L.bot-r.bottom-6;
  if(below>=300)return;
  const de=document.documentElement,maxS=de.scrollHeight-innerHeight-scrollY,d=Math.min(300-below,maxS,r.top-L.top-8);
  if(d>2){const sb=de.style.scrollBehavior;de.style.scrollBehavior='auto';scrollBy(0,d);de.style.scrollBehavior=sb;}
}
function posDD(){
  if(!ddB)return;
  if(!ddB.isConnected){closeDD();return;}
  const L=lims(),r=ddB.getBoundingClientRect(),vh=innerHeight;
  if(r.bottom<L.top||r.top>L.bot){closeDD();return;}
  const d=$('dd'),w=Math.min(Math.max(300,r.width),innerWidth-16),below=L.bot-r.bottom-6,above=r.top-L.top-6,down=below>=240||below>=above,room=Math.max(down?below:above,0);
  d.style.width=w+'px';d.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';d.style.maxHeight=Math.min(380,Math.max(room,180))+'px';
  if(down){d.style.top=r.bottom+4+'px';d.style.bottom='auto';}else{d.style.bottom=vh-r.top+4+'px';d.style.top='auto';}
  d.dataset.pos=down?'d':'u';
}
function ddStat(){const m=new Map();if(!S.xlsOK)return m;const o=ownerStats();o.K.forEach(x=>m.set(x.k,'k'));o.F.forEach(x=>m.set(x.k,'f'));o.E.forEach(x=>m.set(x.k,'e'));return m;}
const DT={k:'Pay tamam',f:'Fazla pay atanmış',e:'Eksik pay var'};
function openDD(b){
  if(ddB===b){closeDD();return;}
  ensureRoom(b);ddB=b;ddI=+b.dataset.i;ddS=ddStat();$('ddi').value='';ddRender('');$('dd').classList.add('on');posDD();
  if(matchMedia('(pointer:fine)').matches)setTimeout(()=>$('ddi').focus({preventScroll:true}),20);
}
function ddMove(d){const it=[...$('ddl').children];if(!it.length)return;it.forEach(x=>x.classList.remove('hv'));ddH=(ddH+d+it.length)%it.length;it[ddH].classList.add('hv');it[ddH].scrollIntoView({block:'nearest'});}
$('ddi').oninput=e=>ddRender(e.target.value);
$('ddi').onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();ddMove(1);}
  else if(e.key==='ArrowUp'){e.preventDefault();ddMove(-1);}
  else if(e.key==='Enter'){const l=$('ddl'),h=l.children[ddH]||l.querySelector('div:not(.em)');h&&h.click();}
  else if(e.key==='Escape')closeDD();
};
document.addEventListener('click',e=>{if(!e.target.closest('#dd'))closeDD();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDD();document.querySelectorAll('.ov.on').forEach(o=>closeM(o.id));}});
addEventListener('scroll',e=>{if(!(e.target.closest&&e.target.closest('#dd')))posDD();},{passive:true,capture:true});addEventListener('resize',posDD);
/* malik durum paneli */
let pnAll=false,pnOK=false,_pp;
function panel(){cancelAnimationFrame(_pp);_pp=requestAnimationFrame(drawPanel);}
function mk(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function filt(v){$('q').value=v;S.flt=v;tbd.querySelectorAll('tr').forEach(t=>t.style.display=vis(S.rows[+t.dataset.i])?'':'none');if(v)$('tb').scrollIntoView({behavior:'smooth',block:'start'});}
function drawPanel(){
  const P=$('pn');
  if(!S.built||!S.rows.length){P.style.display='none';return;}
  P.style.display='';
  const o=ownerStats(),C=$('pnC'),L=$('pnL'),{E,F,K,un}=o;C.innerHTML='';L.innerHTML='';
  $('pnS').textContent='Atanan daire: '+o.asg+' / '+o.tot;
  const chip=(c,t,n,on,fn)=>{const b=mk('button','cp '+c+(on?' on':''));b.appendChild(mk('b','',n));b.appendChild(mk('span','',t));if(fn)b.onclick=fn;C.appendChild(b);};
  if(!S.xlsOK){chip('or','Atanmamış daire',un);const h=mk('div','hl','Malik atamak için 1. adımda Excel malik listesini yükleyin.');h.style.gridColumn='1/-1';L.appendChild(h);return;}
  chip('rd','Eksik',E.length);chip('or','Fazla',F.length);
  chip('gn','Tamamlanan',K.length,pnAll,()=>{pnAll=!pnAll;drawPanel();});
  if(un)chip('','Atanmamış daire',un);
  const srt=a=>a.sort((x,y)=>x.k.localeCompare(y.k,'tr'));
  const card=(it,c)=>{
    const pc=fF(it.b)>0?Math.min(fF(it.r)/fF(it.b),1)*100:100;
    const b=mk('button','pi '+c);b.title='Tabloda göster';b.appendChild(mk('b','',it.k));
    const row=mk('div');row.appendChild(mk('span','',fStr(it.r)+' / '+fStr(it.b)));
    row.appendChild(mk('code','',c==='e'?'Eksik '+dif(it):c==='f'?'Fazla '+dif(it):'✓ Tam'));
    b.appendChild(row);const bar=mk('i'),u=mk('u');u.style.width=pc+'%';bar.appendChild(u);b.appendChild(bar);
    b.onclick=()=>filt(S.flt===it.k?'':it.k);L.appendChild(b);
  };
  srt(E).forEach(i=>card(i,'e'));srt(F).forEach(i=>card(i,'f'));
  if(pnAll)srt(K).forEach(i=>card(i,'k'));
  if(!E.length&&!F.length&&!un&&!o.bad&&!o.pe){
    const a=mk('div','alld','✓ Tümü tamam — tüm malikler eşleşti, tüm daireler atandı');a.style.gridColumn='1/-1';L.appendChild(a);
    if(!pnOK){pnOK=true;SFX.ok();}
  }else pnOK=false;
}
/* toplu atama */
$('bBulk').onclick=()=>{
  if(!S.xlsOK){note('Önce Excel malik listesini yükleyin','wn');return;}
  if(!S.sel.size){note('Önce satır seçin (Ctrl/Shift + tıklama)','wn');return;}
  $('bd').textContent=S.sel.size+' seçili satıra malik atanacak';
  const l=$('bl');l.innerHTML='';
  names().forEach(n=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{$('bi').value=n;};l.appendChild(b);});
  $('bi').value='';$('bi').oninput=()=>{const t=lc($('bi').value);l.querySelectorAll('button').forEach(b=>b.style.display=lc(b.textContent).includes(t)?'':'none');};
  openM('mBulk');
};
$('bi').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('bOk').click();}};
$('bOk').onclick=()=>{const v=$('bi').value.trim();if(v&&!hasX(v)){note('Yalnızca Excel’deki bir malik seçilebilir','er');return;}S.sel.forEach(i=>S.rows[i]&&setOwner(i,v));note((v||'(boş)')+' atandı','ok');S.sel.clear();syncSel();closeM('mBulk');sched();};
/* sadece malik atama adımını sıfırla */
function asgChanged(){return S.base?JSON.stringify(S.rows)!==JSON.stringify(S.base):S.rows.some(r=>r.adSoyad&&r.adSoyad.trim());}
function resetAsg(){
  closeDD();
  if(S.base)S.rows=JSON.parse(JSON.stringify(S.base));else S.rows.forEach(r=>r.adSoyad='');
  S.sel.clear();S.anc=null;S.exp=false;renderT();selInf();panel();sched();note('Malik atamaları sıfırlandı','ok');
}
$('bRst').onclick=()=>{
  if(!S.built||!S.rows.length){note('Sıfırlanacak tablo yok','wn');return;}
  if(!asgChanged()){note('Malik atamasında sıfırlanacak bir değişiklik yok','wn');return;}
  conf('Malik atamalarını sıfırla','Yalnızca malik atama adımındaki değişiklikler geri alınacak: atanan malikler, eklenen ortak malik satırları, elle değiştirilen pay/payda değerleri ve silinen satırlar. Yüklediğiniz CSV ve Excel dosyalarına dokunulmaz. Onaylıyor musunuz?',resetAsg,'Evet, sıfırla');
};
/* bildirim şeridi */
const IC={ok:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path class="dr" d="m7.5 12.5 3 3 6-7"/></svg>',err:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path class="dr" d="M12 7v6M12 16.5v.5"/></svg>',idle:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16V8M8.5 11.5 12 8l3.5 3.5"/></svg>'};
function banner(id,st,t,items){
  const e=$(id),ch=e.dataset.s!==st,it=items||[];e.dataset.s=st;e.className='stb '+st+(ch?' pl':'');
  e.innerHTML='<div class="si">'+IC[st]+'</div><div><b>'+esc(t)+'</b>'+(it.length?'<ul>'+it.slice(0,7).map(x=>'<li class="'+x[0]+'">'+esc(x[1])+'</li>').join('')+(it.length>7?'<li>… ve '+(it.length-7)+' madde daha</li>':'')+'</ul>':'')+'</div>';
}
function drawB1(){
  const c=checkData();
  if(c.empty){banner('stb1','idle','Dosyalar yüklenmedi',[['','CSV dosyası zorunlu — önce onu ekleyin'],['','Excel malik listesi isteğe bağlı: yalnızca malik atamak için']]);return;}
  const it=[];
  if(c.ok)it.push(['ok',S.rows.filter(r=>!r.cl).length+' daire · '+new Set(S.rows.map(r=>r.blok)).size+' blok · arsa payı toplamı 1/1']);
  const ag=S.rows.filter(r=>r.auto&&!r.cl).length;if(ag)it.push(['ok','CSV’de ortak malikli '+ag+' daire algılandı ('+S.rows.filter(r=>r.auto&&r.cl).length+' ek malik satırı)']);
  if(c.ok&&S.xlsOK)it.push(['ok','Excel: '+Object.keys(S.xmap).length+' malik okundu']);
  c.E.forEach(x=>it.push(['er',x]));c.W.forEach(x=>it.push(['wn',x]));
  if(!S.files.length)it.push(['','Kayıtlı veri kullanılıyor; değiştirmek için CSV’yi yeniden yükleyin']);
  banner('stb1',c.ok?'ok':'err',c.ok?'Veriler doğru':'Hata var — devam edilemez',it);
}
function drawB3(){
  if(!S.rows.length){banner('stb3','idle','Önce veri yükleyin',[]);return;}
  if(!S.xlsOK){banner('stb3','idle','Excel yüklenmedi',[['','Excel isteğe bağlıdır; yalnızca malik atamak için gerekir. Atamadan da devam edebilirsiniz.']]);return;}
  const g=gate(2),o=ownerStats(),it=[['',o.asg+' / '+o.tot+' daire atandı']];
  if(!o.asg){banner('stb3','idle','Henüz malik atanmadı',[['','Atamadan devam ederseniz dağılımsız çıktı alınır']]);return;}
  if(o.un)it.push(['er',o.un+' daire atanmadı']);if(o.bad)it.push(['er',o.bad+' daire Excel’de olmayan malike atanmış']);if(o.pe)it.push(['er',o.pe+' dairede pay/payda geçersiz']);if(o.gp)it.push(['er',o.gp+' ortaklı dairede hisseler toplamı 1 değil (“Eşit böl” kullanabilirsiniz)']);
  o.E.forEach(x=>it.push(['er',x.k+' — eksik '+dif(x)]));o.F.forEach(x=>it.push(['wn',x.k+' — fazla '+dif(x)]));
  banner('stb3',g.ok?'ok':'err',g.ok?'Tüm atamalar doğru':'Atamalarda hata var — devam edilemez',it);
}
/* dışa aktar: ondalık noktaları virgüle çevir */
const XC=['AdSoyad','Pay','Payda','Kat','Blok','Giris','BagimsizBolum','ArsaPay','ArsaPayda','BBNetAlan','BBBurutAlan','TasinmazCinsAciklama'];
const dc=v=>{v=String(v==null?'':v).trim();return /^-?\d+\.\d+$/.test(v)?v.replace('.',','):v;};
function xv(r,cands){const nm=s=>lc(s).replace(/[\s_.]/g,'');for(const c of cands)for(const k of Object.keys(r.x))if(nm(k).includes(nm(c)))return r.x[k];return '';}
const hasOwners=()=>S.rows.some(r=>r.adSoyad.trim());
const outName=()=>hasOwners()?'kikm_takbis_dagilimli.xls':'kikm_takbis_dagilimsiz.xls';
const buildData=()=>S.rows.map(r=>[r.adSoyad,r.pay,r.payda,r.kat,r.blok,xv(r,['Giriş','Giris']),r.bbNo,r.arsaPay,r.arsaPayda,xv(r,['Net Alan']),xv(r,['Brüt','Brut']),xv(r,['Nitelik','Beyan','Cins'])].map(dc));
function doExport(force){
  if(!S.built||!S.rows.length){note('Önce tabloyu oluşturun','wn');return;}
  if(!gate(1).ok||!gate(2).ok){note('Hata var: önce düzeltin','er');go(!gate(1).ok?1:2);return;}
  const data=buildData(),has=hasOwners(),fn=outName();
  try{
    const ws=XLSX.utils.aoa_to_sheet([XC,...data]);
    ws['!cols']=XC.map(h=>({wch:Math.max(h.length+2,14)}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,has?'Kat İrtifakı':'Dağılımsız');
    XLSX.writeFile(wb,fn,{bookType:'xls'});
  }catch(e){
    note('XLS oluşturulamadı, CSV indiriliyor','wn');
    const csv=[XC,...data].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));a.download='kikm_takbis.csv';a.click();
  }
  S.exp=true;ui();note(data.length+' satır indirildi: '+fn,'ok',5000);
}
const I_DL='<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>',I_OK='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-7"/></svg>',I_ER='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 7v6M12 16.5v.5"/></svg>',I_IN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 11v5M12 7.5v.5"/></svg>';
function drawP3(){
  const has0=S.built&&S.rows.length>0,btn=$('bExp'),box=$('xc');
  box.classList.toggle('done',has0&&S.exp);box.classList.toggle('none',!has0);
  if(!has0){$('xT').textContent='Önce dosyaları yükleyin';$('xF').textContent='—';$('xS').innerHTML='';$('xK').innerHTML='';$('xP').innerHTML='';btn.disabled=true;btn.innerHTML=I_DL+'<span>XLS İndir</span>';return;}
  const has=hasOwners(),o=ownerStats(),c=calcTotal(),g1=gate(1).ok,g2=gate(2).ok,tot=S.rows.length,blk=new Set(S.rows.map(r=>r.blok)).size;
  $('xT').textContent=S.exp?'Dosya indirildi':'KİKM XLS dosyanız hazır';
  $('xF').textContent=outName();
  $('xB').textContent='TAKBİS uyumlu · '+(has?'dağılımlı':'dağılımsız');
  btn.disabled=false;btn.innerHTML=I_DL+'<span>'+(S.exp?'Tekrar indir':'TAKBİS Uyumlu KİKM XLS İndir')+'</span>';
  const st=[[tot,'Satır'],[blk,'Blok'],[o.asg+' / '+tot,'Atanan satır'],[fStr(c.ts),'Arsa toplamı']];
  $('xS').innerHTML=st.map(x=>'<div><b>'+esc(x[0])+'</b><span>'+x[1]+'</span></div>').join('');
  const ck=[
    [c.ok?'ok':'er',c.ok?'Arsa payı toplamı 1/1':'Arsa payı toplamı '+fStr(c.ts)+' — 1/1 olmalı'],
    has?[g2?'ok':'er',g2?'Tüm malik atamaları doğru ('+Object.keys(o.real).length+' malik)':'Malik atamalarında hata var — 2. adımı kontrol edin']:['in','Malik atanmadı — dağılımsız dosya üretilecek'],
    g1?['ok','CSV verileri doğrulandı']:['er','CSV verilerinde hata var — 1. adımı kontrol edin'],
    ['ok','Excel 97-2003 (.xls) biçimi · ondalık ayraç virgül · '+XC.length+' TAKBİS sütunu']
  ];
  const ic={ok:I_OK,er:I_ER,in:I_IN};
  $('xK').innerHTML=ck.map(x=>'<li class="'+x[0]+'">'+ic[x[0]]+'<span>'+esc(x[1])+'</span></li>').join('');
  const d=buildData().slice(0,6);
  $('xP').innerHTML='<table><thead><tr>'+XC.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+d.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  $('xN').textContent='İlk '+d.length+' satır / toplam '+tot;
}
$('bExp').onclick=()=>doExport();
$('bSnd').onclick=()=>{snd=!snd;LS.s('kat_snd',snd?'on':'off');sndUI();if(snd)SFX.ok();};
document.addEventListener('click',e=>{if(e.target.closest('.btn,.ib,.st,#ddl div,.bl button,.mb'))SFX.click();});
/* gezinme ve durum */
function go(n){
  if(n>maxStep()){note(gate(n-1).msg,'er',4500);return;}
  S.step=n;closeDD();
  for(let i=1;i<=3;i++)$('p'+i).classList.toggle('on',i===n);
  scrollTo({top:0,behavior:'smooth'});
  ui();
}
function ui(){
  const c1=checkData().ok,mx=maxStep(),g=gate(S.step),done=[c1&&S.step>1,gate(2).ok&&S.step>2,S.exp];
  document.querySelectorAll('.st').forEach(b=>{const n=+b.dataset.s,d=!!done[n-1]&&n!==S.step;b.classList.toggle('on',n===S.step);b.classList.toggle('ok',d);b.classList.toggle('lk',n>mx);b.setAttribute('aria-disabled',n>mx);b.querySelector('i').textContent=d?'✓':n;});
  $('stp').style.setProperty('--pg',(S.step-1)/2);
  $('bPrev').style.display=S.step>1?'':'none';
  const nx=$('bNext');nx.style.display=S.step<3?'':'none';nx.classList.toggle('off',!g.ok);nx.setAttribute('aria-disabled',!g.ok);
  nx.textContent=S.step===1?'Malik atamaya geç →':'XLS çıktısına geç →';
  const nv=$('nv');nv.className=S.step<3?(g.ok?'ok':'er'):'';nv.textContent=S.step<3?g.msg:'Son adım';
  $('rc').textContent=S.rows.length+' satır';
  panel();if(S.step===1)drawB1();if(S.step===2)drawB3();if(S.step===3)drawP3();
}
document.querySelectorAll('.st').forEach(b=>b.onclick=()=>go(+b.dataset.s));
$('bPrev').onclick=()=>go(S.step-1);
$('bNext').onclick=()=>{const g=gate(S.step);if(!g.ok){note(g.msg,'er',4500);return;}go(S.step+1);};
/* yukarı çık + yapışkan başlık yüksekliği */
const upB=$('up');addEventListener('scroll',()=>upB.classList.toggle('on',scrollY>320),{passive:true});upB.onclick=()=>scrollTo({top:0,behavior:'smooth'});
{const t=document.querySelector('.tb');new ResizeObserver(()=>document.documentElement.style.setProperty('--tbh',t.offsetHeight+'px')).observe(t);}
/* diğer */
$('bKod').onclick=()=>{$('kc').value='';openM('mKod');setTimeout(()=>$('kc').focus(),30);};
$('kOk').onclick=()=>{const k=$('kc').value.trim().toUpperCase();if(k.length<4){note('En az 4 karakter','wn');return;}window.open('https://3dbinadogrula.tkgm.gov.tr/#/validasyon/sonuc/detayb?validationCode='+encodeURIComponent(k),'_blank');closeM('mKod');};
$('kc').onkeydown=e=>{if(e.key==='Enter')$('kOk').click();};
$('bReset').onclick=()=>conf('Tüm verileri sıfırla','Yüklenen dosyalar ve atamalar silinecek. Bu işlem geri alınamaz.',()=>{
  sess=false;Object.assign(S,{files:[],df:null,H:[],xmap:{},xname:'',rows:[],base:null,flt:'',csvOK:false,xlsOK:false,built:false,exp:false,anc:null,noArsa:false});S.sel.clear();
  LS.d(SK);$('q').value='';listFiles();xUI();renderT();go(1);note('Veriler sıfırlandı');
});
function save(){LS.s(SK,JSON.stringify({xmap:S.xmap,xname:S.xname,rows:S.rows,base:S.base||null,H:S.H,csvOK:S.csvOK,xlsOK:S.xlsOK,built:S.built,exp:S.exp}));}
let _t;function sched(){clearTimeout(_t);S.exp=false;_t=setTimeout(()=>{save();ui();},150);}
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();save();note('Kaydedildi','ok',1500);}});
(function init(){
  try{const r=LS.g(SK);if(r)Object.assign(S,JSON.parse(r));}catch(e){}
  S.sel=new Set();S.anc=null;S.files=[];S.step=1;sndUI();xUI();renderT();listFiles();
  go(Math.min(S.built?2:1,maxStep()));
})();

document.querySelectorAll('#bSnd,#bTheme,#bReset').forEach(b=>{b.dataset.tip=b.title;b.setAttribute('aria-label',b.title);b.removeAttribute('title');});

document.querySelectorAll('#bSnd,#bReset').forEach(b=>{if(b.title){b.dataset.tip=b.title;b.removeAttribute('title');}});
