{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const box=(st,k,v)=>{try{if(v===undefined)return JSON.parse(st().getItem(k));v===null?st().removeItem(k):st().setItem(k,JSON.stringify(v))}catch{return null}};
const LS=()=>localStorage,SS=()=>sessionStorage;
const id=n=>{let s='';while(s.length<n)s+='abcdefghjkmnpqrstuvwxyz23456789'[rnd(31)];return s};
let pid=box(SS,'try.pid');if(!pid){pid=id(10);box(SS,'try.pid',pid)}

/* ---------- ryšys: vieša MQTT stotelė, kortos užšifruotos kiekvienam atskirai ---------- */
const HUB=self.__hub||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
/* Kiekvieno būsena guli stotelėje (retained) savo temoje pagal pid, todėl trumpas dingimas nieko neištrina.
   Kas prisijungęs, sprendžiama iš pulso: 14 s tylos arba žinutė „away“ = išėjo. */
const LIVE=14000,RECENT=60000;
async function connect(code,k){const base='kortos-lt/'+code+'/',me=pid,sid=id(6),st=Date.now();let c=null,my={},fn=null,q=0,dead=false,last=0,again=0,busy=false,n=k;const map=new Map();
 const fire=()=>{if(!q)q=setTimeout(()=>{q=0;fn?.(peers())},20)};
 const peers=()=>[...map.values()].map(p=>({peer:p.peer,presence:p.presence,live:Date.now()-p.t<LIVE,recent:Date.now()-p.r<RECENT}));
 const put=()=>{if(c?.connected)c.publish(base+'s/'+me,Object.keys(my).length?JSON.stringify({sid,st,d:my}):'',{retain:true,qos:1})};
 const beat=x=>{if(c?.connected)c.publish(base+'h/'+me,x||sid)};
 const dial=h=>new Promise((ok,no)=>{const x=mqtt.connect(HUB[h],{clientId:'k_'+me+id(6),keepalive:20,reconnectPeriod:0,connectTimeout:6000,clean:true});let won=false;
  const t=setTimeout(()=>{if(!won){x.end(true);no()}},7000);
  x.on('error',()=>{});x.on('message',(tp,b,pk)=>{if(x===c||!won)got(tp,b,pk)});
  x.on('connect',()=>x.subscribe([base+'s/+',base+'h/+'],{qos:1},e=>{if(e||won)return;won=true;clearTimeout(t);ok(x)}));
  x.on('close',()=>{if(!won){clearTimeout(t);no()}else if(x===c&&!dead)redial(1000)})});
 const use=x=>{const old=c;c=x;if(old&&old!==x)old.end(true);last=Date.now();
  for(const p of map.values())if(p.t)p.t=p.r=last; /* grįžus po pertraukos visiems duodam laiko atsiliepti */
  put();if(!document.hidden)beat();fire()};
 const redial=ms=>{if(dead||busy||again)return;again=setTimeout(async()=>{again=0;busy=true;let x=null;try{x=await dial(n)}catch{}busy=false;if(dead){x?.end(true);return}if(x)use(x);else redial(2000)},ms)};
 function got(tp,b,pk){const[kind,p]=tp.slice(base.length).split('/'),now=Date.now();
  if(p==me){last=now;if(kind=='s'&&b.length)try{const x=JSON.parse(b.toString());if(x.sid!=sid&&x.st>st)yieldTab()}catch{}return}
  if(kind=='h'){const q=map.get(p);const w=b.toString();if(w=='away'||w=='quit'){if(q){q.t=0;q.r=w=='quit'?0:now;fire()}else early.delete(p);return}if(q){q.r=now;const was=now-q.t<LIVE;q.t=now;if(!was)fire()}else early.set(p,now);return}
  if(!b.length)map.delete(p);else{if(b.length>60000||map.size>40&&!map.has(p))return;try{const x=JSON.parse(b.toString()).d;if(!x||typeof x!='object')return;const o=map.get(p),e=early.get(p)||0;map.set(p,{peer:p,presence:x,t:pk.retain?Math.max(o?.t||0,e):now,r:pk.retain?Math.max(o?.r||0,e):now})}catch{return}}fire()}
 const early=new Map();
 const yieldTab=()=>{if(dead)return;stop();taken()};
 const stop=()=>{dead=true;fn=null;clearInterval(tick);clearTimeout(again);document.removeEventListener('visibilitychange',vis);c?.end(true)};
 const check=()=>{if(!dead&&Date.now()-last>14000)redial(0)};
 const vis=()=>{if(document.hidden){beat('away');return}if(Date.now()-last>6000)redial(0);else beat()};
 let sig='';const tick=setInterval(()=>{if(!document.hidden){beat();check()}const s=peers().filter(p=>p.live).map(p=>p.peer).join();if(s!=sig){sig=s;fire()}},4000);
 document.addEventListener('visibilitychange',vis);
 try{if(k==null){for(n=0;n<HUB.length&&!c;n++){const x=await dial(n).catch(()=>null);if(x){c=x;break}}}else c=await dial(k);if(!c)throw 0}catch{stop();throw 0}
 use(c);
 return{hub:n,peers,on(f){fn=f;fire()},send(o){for(const k in o)o[k]===null?delete my[k]:my[k]=o[k];put()},ok:()=>!!c?.connected&&Date.now()-last<7000,end(keep){if(keep)beat('quit');else if(!my.tbl?.closed){my={};put()}const x=c;c=null;stop();x?.end(false)}}}
function taken(){clearTimeout(timer);S=V=code=null;room=null;$('home').hidden=true;$('game').hidden=false;$('game').innerHTML='<div class="box"><h2>Stalas atidarytas kitame lange</h2><p class="dim">Žaisk ten arba perimk žaidimą čia.</p><button class="go" onclick="location.reload()">Žaisti čia</button></div>'}

let S=null,V=null,code=null,room=null,mine={},keys=null,mePres=null,hostPeer=null,online={},timer=0,netErr='',gv='';
let ui={},prev=new Set(),lastTk='',edit=false,snd=box(LS,'try.snd')!==false;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const EC={name:'ECDH',namedCurve:'P-256'},cache={};
const ready=(async()=>{try{const k=await crypto.subtle.generateKey(EC,false,['deriveKey']);keys={priv:k.privateKey,pub:b64(await crypto.subtle.exportKey('raw',k.publicKey))}}catch{keys={pub:''}}})();
const secret=k=>cache[k]??=(async()=>crypto.subtle.deriveKey({name:'ECDH',public:await crypto.subtle.importKey('raw',un(k),EC,false,[])},keys.priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']))();
const seal=async(k,o)=>{const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await secret(k),new TextEncoder().encode(JSON.stringify(o))))};
const unseal=async(k,s)=>{const[a,b]=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(a)},await secret(k),un(b))))};

/* ---------- šeimininkas ---------- */
const lobby=()=>S.phase=='lobby',on=p=>p.bot||p.pid==pid||!!online[p.pid];
const priv=p=>lobby()?{}:G[S.game].priv(S,p);
const pub=()=>{const g=G[S.game],L=lobby();return{code:S.code,ep:S.ep||0,owner:S.owner,game:S.game,v:S.v,tk:S.tk,phase:S.phase,set:S.set,no:S.no,dealer:S.dealer,bank:S.bank,wins:S.wins||[],log:S.log,wait:L||S.phase=='end'?[]:g.wait(S),...(L?{}:g.pub(S)),
 seats:S.seats.map(p=>({pid:p.pid,n:p.name,m:p.money,b:p.buy,i:+p.in,a:+p.active,t:p.last,o:p.bot?2:+on(p),...(L?{}:g.seat(S,p))}))}};
let chain=Promise.resolve();
function commit(){S.v=Date.now()>S.v?Date.now():S.v+1;box(LS,'try.host',S);V=pub();const me=S.seats.find(p=>p.pid==pid);mine=me?priv(me):{};draw();plan();send()}
/* kompiuteriai, automatiniai žingsniai ir atsijungę žaidėjai */
function plan(){clearTimeout(timer);if(lobby()||S.phase=='end')return;const g=G[S.game],me=S;
 if(g.auto?.(S)){timer=setTimeout(()=>{if(S!==me)return;g.step(S);S.tk++;commit()},S.game=='durnius'?1300:1100);return}
 const w=g.wait(S),b=w.filter(i=>S.seats[i].bot),off=w.filter(i=>!on(S.seats[i]));
 if(b.length)timer=setTimeout(()=>{if(S!==me)return;const i=b[rnd(b.length)];doAct(S,i,g.bot(S,i))||doAct(S,i,g.skip(S,i));commit()},800+rnd(800));
 else if(off.length)timer=setTimeout(()=>{if(S!==me)return;const gone=off.some(i=>!S.seats[i].on);for(const i of off)if(!on(S.seats[i])&&(!gone||!S.seats[i].on)&&g.wait(S).includes(i)&&S.phase!='end')doAct(S,i,g.skip(S,i));commit()},off.some(i=>!S.seats[i].on)?1500:20000)}
function send(){if(!room||!S)return;const jobs=S.seats.filter(p=>p.key&&online[p.pid]).map(p=>[p.pid,p.key,priv(p)]),v=V,snap=JSON.stringify(S);
 chain=chain.then(async()=>{if(!S||v.v!=S.v)return;const x={};let bk=0,K='';
  /* visa partijos kopija užšifruota ir laikoma pas kitus, kad išėjus šeimininkui kas nors galėtų tęsti */
  if(jobs.length)try{const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);const u=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(snap)));let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));bk=b64(iv)+'.'+btoa(s);K=b64(raw)}catch{}
  for(const[a,k,o]of jobs)try{x[a]=await seal(k,{...o,K})}catch{}
  if(S&&v.ep==(S.ep||0))room.send({tbl:{...v,key:keys.pub,x,bk},me:null})}).catch(()=>{})}
/* galioja didžiausios epochos stalas */
const best=(ps,c)=>{let b=null;for(const q of ps){const x=q.presence?.tbl;if(x&&(c==null||x.code===c)&&(!b||(x.ep||0)>(b.presence.tbl.ep||0)||(x.ep||0)==(b.presence.tbl.ep||0)&&q.peer<b.peer))b=q}return b};
function demote(){clearTimeout(timer);const c=S.code,n=S.seats.find(p=>p.pid==pid)?.name;S=null;box(LS,'try.host',null);if(edit)editMode(false);if(n)$('nm').value=n;V=null;mine={};ui={};online={};join(c)}
function hostPeers(ps){{const b=best(ps,S.code);if(b&&((b.presence.tbl.ep||0)>(S.ep||0)||(b.presence.tbl.ep||0)==(S.ep||0)&&b.peer<pid)){if(b.presence.tbl.closed)leave();else demote();return}}
 let ch=false;const now={},rec={};
 for(const q of ps){const g=q.presence?.me;if(!g||g.code!==S.code||typeof g.pid!='string'||typeof g.name!='string')continue;
  const nm=g.name.trim().slice(0,14)||'Žaidėjas';let p=S.seats.find(p=>p.pid==g.pid);
  if(!p){p=S.seats.find(p=>!p.bot&&p.pid!=pid&&!online[p.pid]&&p.name==nm);if(p){p.pid=g.pid;ch=true}}
  if(!p){if(!q.live||S.seats.length>=S.set.max||S.kick?.includes(g.pid))continue;let n=nm,k=2;while(S.seats.some(p=>p.name==n))n=nm.slice(0,12)+' '+k++;p=newSeat(g.pid,n,S.set.money);S.seats.push(p);say(S,`${n}: prisėda prie stalo.`);ch=true}
  if(q.live)now[p.pid]=1;if(q.recent)rec[p.pid]=1;if(typeof g.key=='string'&&p.key!=g.key){p.key=g.key;ch=true}
  const a=g.act;if(a&&a.n>(p.seen||0)){p.seen=a.n;if(doAct(S,S.seats.indexOf(p),a,a.k??-1))ch=true}}
 for(const p of S.seats)if(!p.bot&&p.pid!=pid)p.on=!!rec[p.pid];
 {const k=Object.keys(now).sort().join()+'|'+Object.keys(rec).sort().join();if(k!=hostPeers.k){hostPeers.k=k;ch=true}}online=now;if(ch)commit()}

/* ---------- svečias ---------- */
let taking=0;
/* kai šeimininkas išeina, žaidimą perima pirmas prisijungęs iš eilės; stalo savininkas grįžęs jį susigrąžina */
function plan2(){clearTimeout(taking);taking=0;if(S||!code||!V||!mine.K||!room||document.hidden)return;const ps=room.peers(),h=best(ps,code);if(!h||h.presence.tbl.closed)return;
 const mineTbl=V.owner==pid,live=V.seats.filter(p=>p.o!=2&&(p.pid==pid||ps.some(q=>q.peer==p.pid&&q.live)));
 if(h.live&&!mineTbl)return;const rank=live.findIndex(p=>p.pid==pid);if(rank<0)return;
 taking=setTimeout(()=>take(!h.live),h.live?2500:mineTbl?800:1200+rank*4000)}
async function take(gone){if(S||!code||!V||document.hidden)return;if(!room?.ok()){taking=setTimeout(plan2,1500);return}const h=best(room.peers(),code);if(!h||h.presence.tbl.closed||gone&&h.live)return;const x=h.presence.tbl;
 try{const K=(await unseal(x.key,x.x[pid])).K,[a,b]=x.bk.split('.'),k=await crypto.subtle.importKey('raw',un(K),'AES-GCM',false,['decrypt']),s=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(a)},k,un(b))));
  if(S||s.code!==code||(best(room.peers(),code)?.presence.tbl.ep||0)!=(x.ep||0))return;
  S=s;S.ep=(x.ep||0)+1;S.host=pid;S.hub=room.hub;online={};for(const q of room.peers())if(q.live&&q.presence.me?.code===code)online[q.peer]=1;for(const p of S.seats)if(p.pid==pid)p.on=true;
  code=null;box(SS,'try.join',null);commit();onP(room.peers())}catch{}}
async function guestPeers(ps){const h=best(ps,code);if(h?.presence.tbl.closed){room.send({me:null,tbl:null});V=null;code=null;box(SS,'try.join',null);box(LS,'try.at',null);show();tables(ps);return}
 if(!h){if(hostPeer!==null||!V){hostPeer=null;draw()}return}
 const t=h.presence.tbl,hp=h.live?h.peer:null;if(hp!==hostPeer){hostPeer=hp;if(V)draw()}plan2();const sig=h.peer+t.v+(t.x?.[pid]||'');if(sig==gv)return;gv=sig;
 if(!G[t.game]){V=null;netErr='Tegul stalo šeimininkas atnaujina puslapį – jis dar žaidžia su sena versija.';draw();return}
 let m={};if(t.x?.[pid])try{m=await unseal(t.key,t.x[pid])}catch{}
 if(code!==t.code||V&&V.code==t.code&&((V.ep||0)>(t.ep||0)||(V.ep||0)==(t.ep||0)&&V.v>t.v))return;V=t;mine=m;draw();plan2()}
function tables(ps){const B=best(ps),L=(B&&!B.presence.tbl.closed?[{...B.presence.tbl,live:B.live}]:[]).filter(t=>t&&Array.isArray(t.seats)&&t.set);
 $('tables').innerHTML=!room?`<p class="dim">${esc(netErr||'Jungiamasi…')}</p>`:L.length?L.map(t=>`<div class="row"><div><b>${esc(G[t.game]?.name||'Trynka')}</b><br><span class="dim">${esc(t.seats[0]?.n)} stalas, ${t.seats.length} iš ${esc(t.set.max)}${t.live?'':'<br>Šeimininkas trumpam išėjo, tuoj grįš'}</span></div><button class="go" data-join="${esc(t.code)}">Prisėsti</button></div>`).join(''):'<p class="dim">Stalas dabar uždarytas. Palauk, kol draugas vėl atidarys puslapį.</p>'}
const onP=ps=>{S?hostPeers(ps):code?guestPeers(ps):tables(ps)};
function tell(a){ui={};beep(0);if(S){if(doAct(S,S.seats.findIndex(p=>p.pid==pid),a,S.tk))commit();else draw();return}
 mePres={...mePres,act:{...a,n:Date.now(),k:V.tk}};room?.send({me:mePres})}
async function join(c){await ready;code=c;V=null;gv='';hostPeer=null;netErr='';mePres={pid,name:myName(),key:keys.pub,code:c};box(SS,'try.join',c);box(LS,'try.at',{code:c,pid});show();room.send({me:mePres,tbl:null});onP(room.peers())}
function leave(all){clearTimeout(timer);clearTimeout(taking);const h=!!S,others=h&&S.seats.some(p=>online[p.pid]);
 if(h&&others&&!all){S.owner=null;commit();const rr=room,ch=chain;room=null;ch.then(()=>setTimeout(()=>rr.end(true),250))}
 else if(h)room?.send({tbl:{code:S.code,ep:(S.ep||0)+1,closed:1},me:null});
 history.replaceState(null,'',location.pathname+location.search);$('inv').hidden=true;$('cfg').hidden=false;if(h)box(LS,'try.host',null);S=V=code=null;mine={};ui={};online={};box(SS,'try.join',null);if(!h)box(LS,'try.at',null);if(h){room?.end();room=null;netErr=''}else{const rr=room;room=null;rr?.end()}show();tables(room?room.peers():[])}
const link=()=>location.href.split('#')[0]+'#'+S.code+'.'+S.hub;
const myName=()=>$('nm').value.trim().slice(0,14)||'Žaidėjas';

/* ---------- garsas ir ekranas ---------- */
let ac=null,lock=null;
addEventListener('pointerdown',()=>{try{ac??=new(self.AudioContext||self.webkitAudioContext)();if(ac.state!='running')ac.resume()}catch{}awake()});
function beep(my){if(!snd||!ac||ac.state!='running')return;const t=ac.currentTime;for(const[f,d]of my?[[660,0],[880,.13]]:[[320,0]]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(my?.12:.05,t+d);g.gain.exponentialRampToValueAtTime(.001,t+d+(my?.22:.07));o.connect(g).connect(ac.destination);o.start(t+d);o.stop(t+d+.25)}}
/* kad telefonas neužmigtų žaidžiant */
async function awake(){if(lock||!(S||code)||document.hidden)return;try{lock=await navigator.wakeLock?.request('screen')||null;lock?.addEventListener('release',()=>{lock=null})}catch{lock=null}}
document.addEventListener('visibilitychange',()=>{awake();if(!document.hidden)plan2()});

/* ---------- vaizdas ---------- */
const use=(s,k='')=>`<svg class="${k}"><use href="#${s}"/></svg>`;
const card=(c,k,x='')=>{if(c==null||c<0)return`<span class="c k ${x}" ${k?`data-k="${k}"`:''}></span>`;const r=rk(c),s='s'+su(c),ct=r>8&&r<12;
 return`<span class="c ${su(c)&1?'r':''} ${x}" ${k?`data-k="${k}"`:''} role="img" aria-label="${cn(c)}"><b>${RN[r]}</b>${use(s,'q')}${ct?`<span class="ct">${use('f'+r)}${use(s)}</span>${use(s,'z only')}`:use(s,'z')}</span>`};
const cards=(a,k)=>a.map((c,i)=>card(c,k&&k+i+(c<0?'x':'_'+c))).join('');
const jk=c=>V.set.joker&&V.game=='trynka'&&c==30?'j':'';
const btn=(t,l,s,k='',d='')=>`<button data-a="${t}" class="${k}" ${d}>${l}${s?`<small>${s}</small>`:''}</button>`;
const COL=['#ffb347','#7fd1ff','#ff8fa3','#a5e887','#d7a8ff','#ffe27a','#7ff0d8','#ffa07a'];
const M=x=>esc(x+' '+V.set.cur),nm=i=>esc(V.seats[i]?.n);
const av=(p,i,x='')=>`<span class="av" style="background:${COL[i%8]}">${esc([...p.n][0]?.toUpperCase())}${x?`<i>${x}</i>`:''}</span>`;
const logs=n=>`<div class="log" aria-live="polite">${V.log.slice(-n).map(x=>`<div>${esc(x)}</div>`).join('')}</div>`;
const winText=me=>V.wins.includes(me)?(V.wins.length>1?'Laimi kartu su kitais!':'Laimėjai!'):V.wins.length?`Laimi ${V.wins.map(nm).join(', ')}`:'Partija baigta';

/* kiekvienas žaidimas grąžina: mid – stalo vidurys, seat(p,i), hand, val, say, act */
const UI={
trynka(P,me,my){const s=V.set,ph=V.phase,poor=P.m<V.price,r={};
 r.mid=`<div class="pot" data-k="p${V.bank}"><small>Bankas</small>${M(V.bank)}</div>${logs(3)}`;
 r.seat=(p,i)=>({c:p.h?cards(p.h,'t'+i):p.a&&ph!='end'?cards([-1,-1,-1]):'',bk:!p.h,l:p.h?p.s:p.a?p.t||(p.l?'':'tamsus'):p.t||'nukrito',b:i==V.dealer?'D':'',pick:ui.flip&&my&&ph=='turn'&&p.a});
 r.hand=mine.h?`<div class="hand">${mine.h.map((c,i)=>card(c,'h'+c,jk(c))).join('')}</div>`:P.a?`<div class="hand">${cards([-1,-1,-1],'b'+V.no)}</div>`:'';
 if(mine.p&&ph!='end')r.hand=`<div class="peek sm">${esc(mine.p.n)} tave vertė: ${cards(mine.p.h)}</div>`+r.hand;
 r.val=mine.h?mine.s:P.a?btn('look','Žiūrėti kortas'):'';
 if(ph=='turn'){if(ui.flip){r.say='Ką verti? Spausk žaidėją';r.act=btn('_x','Atšaukti','','w')}
  else r.act=btn('pass',P.l?'Praeiti':'Tamsyti',M(V.price),'go',poor?'disabled':'')+btn('_flip','Versti',M(Math.min(P.m,V.price)))+btn('offer','Svaras','perdalyti','t',V.noOffer||P.f?'disabled':'')+btn('double','Dvigubai',V.fresh?M(V.price*2):'tik pradžioje','t',V.fresh&&P.m>=V.price*2?'':'disabled')+btn('fold','Nusimesti',P.f?M(Math.min(P.m,Math.ceil(V.price/2))):'nemokamai','t')}
 if(ph=='offer'){r.say=`${nm(V.turn)} siūlo svarą`;r.act=btn('yes','Sutinku','','go')+btn('no','Nesutinku','gali gauti baudą')}
 if(ph=='fine'){r.say=`${nm(V.ref)} nesutinka. Dedi baudą?`;r.act=btn('fine','Dedu baudą',`visi kalbės po ${M(V.fp)}`,'go')+btn('nofine','Be baudos','darysi kitą ėjimą')}
 if(ph=='rejoin'){r.say='Svaras! Grįžti į žaidimą?';r.act=btn('yes','Dasikalti',M(V.half),'go')+btn('no','Ne')}
 r.wait={turn:'dabar kalba',offer:'svarsto svarą',fine:'sprendžia dėl baudos',rejoin:'svarsto, ar dasikalti'}[ph];return r},

blackjack(P,me,my){const s=V.set,ph=V.phase,r={};
 r.mid=ph=='bet'?`<div class="pot"><small>Mažiausias statymas</small>${M(s.stake)}</div>${logs(2)}`:`<div class="board">${cards(V.house,'d'+V.no)}</div><b>Dalintojas: ${esc(V.hv)}</b>${ph=='end'?logs(3):''}`;
 r.seat=(p,i)=>({wide:p.hs.length>1,c:p.hs.map(h=>cards(h.c,'j'+i)).join('<span style="width:6px"></span>'),l:p.hs.length?p.hs.map(h=>h.r&&p.hs.length<2?h.v:h.v.replace(' (minkšta)','')).join(' / ')+(ph=='end'?', '+p.t:''):p.t||'',b:p.bet?p.bet:''});
 r.hand=P.hs.length?`<div class="hs">${P.hs.map((h,k)=>`<div class="${my&&P.hs.length>1&&k==P.k?'cur':''}"><span class="hc">${cards(h.c,'m'+V.no+k)}</span><span>${esc(h.v)} <span class="dim">${M(h.b)}${h.r?', '+esc(h.r):''}</span></span></div>`).join('')}</div>`:'';
 if(ph=='bet'){const cur=Math.min(P.m,ui.bet??Math.min(P.m,Math.max(s.stake,box(SS,'try.bet')||s.stake)));ui.bet=cur;r.say='Kiek statai?';
  r.act=`<div class="w amt"><output>${M(cur)}</output><div class="chips">${[1,5,10,25].map((k,i)=>`<button class="chip" style="--ch:${['#c2183c','#1a5fb4','#1c1a22','#7a3fb0'][i]}" data-chip="${k*s.stake}" aria-label="Pridėti ${k*s.stake}">+${k*s.stake>9999?Math.round(k*s.stake/1000)+'k':k*s.stake}</button>`).join('')}</div></div>`+btn('_clr','Iš naujo')+btn('_bet','Statyti',M(cur),'go',cur<s.stake?'disabled':'')+btn('sit','Praleisti šią partiją','','w sub')}
 if(ph=='play'&&my){const h=P.hs[P.k],first=h.c.length==2,v=c=>rk(c)==12?11:Math.min(10,rk(c)+2),pair=first&&v(h.c[0])==v(h.c[1]),rich=P.m>=h.b,sp=pair&&rich&&P.hs.length<4;
  r.act=btn('hit','Dar kortą','','go')+btn('stand','Užtenka')+btn('double','Dvigubinti',!first?'tik su 2 kortom':rich?'+'+M(h.b):'trūksta pinigų','',first&&rich?'':'disabled')+btn('split','Skelti (split)',!pair?'reikia poros':P.hs.length>3?'daugiausia 4':rich?'+'+M(h.b):'trūksta pinigų',sp?'go':'',sp?'':'disabled')}
 r.wait=ph=='bet'?'dar stato':'dabar žaidžia';if(ph=='house')r.say='Dalintojas traukia kortas';
 if(ph=='end')r.say=P.hs.length?(P.t[0]=='+'?'Laimėjai ':P.t[0]=='−'?'Pralaimėjai ':'')+esc(P.t.replace(/^[+−]/,'').replace('lygiosios','Lygiosios')):'Partija baigta';return r},

poker(P,me,my){const s=V.set,ph=V.phase,r={},need=V.price-P.bet,mx=P.bet+P.m,mn=Math.min(mx,V.price+V.minr);
 r.mid=`<div class="board">${cards(V.board,'f')}${'<span class="c nil"></span>'.repeat(5-V.board.length)}</div><div class="pot" data-k="p${V.pot}"><small>Bankas</small>${M(V.pot)}</div>${logs(ph=='end'?3:2)}`;
 r.seat=(p,i)=>({c:p.h?cards(p.h,'o'+i):p.a&&ph!='end'?cards([-1,-1]):'',bk:!p.h,l:p.h&&p.s&&ph=='end'?p.s:p.t,b:i==V.dealer?'D':''});
 r.hand=mine.h?`<div class="hand">${cards(mine.h,'h')}</div>`:'';r.val=mine.h?esc(mine.s):'';
 if(ph=='bet'&&my){if(ui.raise!=null){const x=ui.raise=Math.max(mn,Math.min(mx,ui.raise)),pt=k=>Math.max(mn,Math.min(mx,Math.round(V.price+(V.pot+need)*k)));
   r.say=V.price?'Iki kiek keli?':'Kiek statai?';
   r.act=`<div class="w amt"><output id="ro">${M(x)}${x==mx?' – viskas':''}</output><input type="range" id="rz" aria-label="Suma" min="${mn}" max="${mx}" value="${x}"></div>`+[['½ banko',pt(.5)],['Bankas',pt(1)],['Viskas',mx]].map(([l,v])=>`<button class="t" data-rz="${v}">${l}</button>`).join('')+btn('_x','Atgal')+btn('_raise',V.price?'Kelti':'Statyti','','go')}
  else r.act=btn('call',need>0?(need>=P.m?'Viskas':'Lyginti'):'Laukti',need>0?M(Math.min(P.m,need)):'nemokamai','go')+(mx>V.price?btn('_rz',V.price?'Kelti':'Statyti',`nuo ${M(mn)}`):'')+btn('fold','Mesti kortas','','w sub')}
 r.wait='dabar sprendžia';if(ph=='run')r.say='Visi pinigai ant stalo!';return r},

durnius(P,me,my){const ph=V.phase,r={},t=su(V.trump),h=mine.h||[],T=V.table,isD=me==V.def,op=T.filter(x=>x.b==null).length;
 const rs=new Set(T.flatMap(x=>x.b==null?[rk(x.a)]:[rk(x.a),rk(x.b)])),D=V.seats[V.def];
 let nd=V.def;do nd=(nd+1)%V.seats.length;while(nd!=V.def&&!(V.seats[nd].a&&V.seats[nd].c));
 const opts=c=>{if(ph!='play'||!P.a)return[];if(!isD)return(T.length?(me==V.att||!op)&&T.length<V.lim&&rs.has(rk(c)):me==V.att)?[{t:'put',c}]:[];if(V.taking)return[];
  const o=T.map((x,i)=>x.b==null&&G.durnius.beats(x.a,c,t)?{t:'beat',c,on:i}:null).filter(Boolean);
  if(V.set.move&&T.length&&T.length<6&&T.every(x=>x.b==null&&rk(x.a)==rk(c))&&nd!=me&&V.seats[nd].c>T.length)o.push({t:'move',c});return o};
 r.opts=opts;if(ui.sel!=null&&!h.includes(ui.sel))ui.sel=null;const so=ui.sel!=null?opts(ui.sel):[];
 r.mid=`<div class="deck sm">${V.left?`${card(V.trump,'','t')}${card(-1)}<span>Liko ${V.left}</span>`:`<span>Kaladė tuščia, koziris</span>${card(V.trump)}`}</div>
 <div class="pairs">${T.map((x,i)=>{const o=so.find(o=>o.t=='beat'&&o.on==i);return`<${o?`button data-on="${i}"`:'div'} class="pr ${o?'tg':''}">${card(x.a,'a'+x.a)}${x.b!=null?card(x.b,'b'+x.b):''}</${o?'button':'div'}>`}).join('')}</div>${T.length&&ph!='end'?(V.taking?`<b>${nm(V.def)} ima</b>`:ph=='sweep'?'<b>Bita</b>':''):logs(ph=='end'?3:2)}`;
 r.seat=(p,i)=>({c:p.h?cards(p.h.slice(0,8)):p.c&&ph!='end'?cards(Array(Math.min(p.c,4)).fill(-1)):'',bk:!p.h,l:ph=='end'?p.t:!p.a?p.t||'išėjo':i==V.def?(V.taking?'ima':'ginasi'):i==V.att?'puola':'',b:p.a&&p.c?p.c:'',m:p.x?`durnius ${p.x}×`:''});
 const sorted=[...h].sort((a,b)=>(su(a)==t)-(su(b)==t)||(su(a)==t?0:rk(a)-rk(b))||su(a)-su(b)||a-b),rows=[];if(ph!='end'||P.a){const per=sorted.length>10?Math.ceil(sorted.length/Math.ceil(sorted.length/10)):10;for(let i=0;i<sorted.length;i+=per)rows.push(sorted.slice(i,i+per))}
 const act=my||h.some(c=>opts(c).length);
 r.hand=rows.length?`<div class="fanh">${rows.map(R=>`<div class="fr">${R.map(c=>{const k=opts(c).length;return`<button class="cw ${ui.sel==c?'sel':k?'ok':act?'no':''}" data-c="${c}" ${k?'':'disabled'}>${card(c,'h'+c)}</button>`}).join('')}</div>`).join('')}</div>`:'';
 r.val=P.a&&ph!='end'?(isD?'Giniesi':me==V.att?'Puoli':'Primeti'):'';
 if(ph=='play'&&P.a){if(!T.length&&me==V.att)r.say=`Pulk! Ginasi ${nm(V.def)}`;
  else if(isD&&op&&!V.taking){r.say=so.length?'Ką daryti su šia korta?':'Muškis';r.act=(so.some(o=>o.t=='move')?btn('_move','Pervesti',nm(nd),'go'):'')+btn('take','Imti kortas','',so.some(o=>o.t=='move')?'':'w')}
  else if(!isD&&T.length&&(V.taking||!op)&&my){r.say=V.taking?`${nm(V.def)} ima. Primesi dar?`:'Primesi dar?';r.act=btn('done',V.taking?'Tegul ima':'Bita','','go w')}}
 r.wait=!T.length?'puola':op&&!V.taking?'ginasi':'gali primesti';
 if(ph=='sweep')r.say=V.taking?`${nm(V.def)} pasiima kortas`:'Atsimušė!';
 if(ph=='end')r.say=P.t=='durnius'?'Tu – durnius!':V.wins.includes(me)?'Išsisukai!':'Partija baigta';return r}};

const RULES={trynka:['Tikslas – likti paskutiniam ir pasiimti banką.','A = 11, 10, J, Q, K = 10, 9 = 9. Sudedamos tos pačios rūšies kortos. Du tūzai = 22, vienas = 11, niekas nesutampa = malkos.','Trynka (trys vienodos) muša viską.','Praeiti – sumoki ir lieki. Tamsyti – tas pats nežiūrėjus kortų.','Versti – palygini kortas su pasirinktu žaidėju. Silpnesnis krenta, o jei lygu, krenti tu.','Svaras – siūlai perdalyti. Jei visi sutinka, bankas lieka, o nukritę gali dasikalti už pusę banko.','Bauda – nesutikusiam gali padvigubinti sumą. Tamsus šviesiam deda keturgubą. Nubaustas nusimeta už pusę sumos.','Už laimėtą trynką (jei įjungta) visi primoka: A – 6 stafkės, K – 5, Q – 4, J – 3, 10 – 2, 9 – 1.','9♣ džokeris (jei įjungtas) pats virsta geriausia korta.'],
blackjack:['Surink daugiau už dalintoją, bet ne daugiau kaip 21.','J, Q, K = 10, A = 1 arba 11.','Tūzas ir dešimties vertės korta iš karto – blackjack, moka 3 už 2.','Dvigubinti – padvigubini statymą ir gauni lygiai vieną kortą.','Skelti – dvi vienodos vertės kortos tampa dviem rankomis. Suskelti tūzai gauna po vieną kortą.','Dalintojas traukia iki 16 ir sustoja nuo 17. Lygiosios grąžina statymą.'],
poker:['Texas Hold’em be limito: gauni 2 kortas, ant stalo atverčiamos 5.','Laimi geriausias penkių kortų derinys arba tas, kas lieka paskutinis.','Pirmi du po dalintojo (D) įdeda mažąjį ir didįjį statymą.','Laukti, lyginti, kelti arba mesti – kol visi susilygina.','Deriniai nuo stipriausio: eilė su spalva, keturios vienodos, pilnas namas, spalva, eilė, trys vienodos, dvi poros, pora, aukšta korta.','Pristatęs viską gali laimėti tik tiek, kiek iš kiekvieno padengė.'],
durnius:['36 kortos, po 6 kiekvienam. Kas pirmas be kortų – saugus, paskutinis – durnius.','Pirmas puola turintis mažiausią kozirį, vėliau – sėdintis prieš durnių.','Muši aukštesne tos pačios rūšies korta arba koziriu.','Puolantis gali dėti kelias vienodos vertės kortas. Kai gynėjas viską uždengia, primesti gali visi, bet tik tokio rango kortas, kokios guli ant stalo.','Iš viso – daugiausia 6 kortos ir ne daugiau, nei turi gynėjas.','Atsimušei – kortos į bitą ir puoli tu. Paėmei – ėjimą praleidi.','Po kiekvieno puolimo visi pasiima iki 6 kortų: pirmas – puolęs, toliau pagal laikrodžio rodyklę.','Pervedamas (jei įjungta): dar nemušęs gali padėti to paties rango kortą, ir gintis turi kitas.','Durnius kiekvienam sumoka po statymą.']};

function show(){const g=!!(S||code)&&!edit;$('home').hidden=g;$('game').hidden=!g;if(!g)theme(pickG);else draw();awake()}
const theme=g=>{if(document.body.dataset.g!=g){document.body.dataset.g=g;const c={trynka:'#3d0a19',blackjack:'#062a1d',poker:'#0a1c42',durnius:'#29103f'}[g];document.querySelector('meta[name=theme-color]').content=c}};
let down=false,dirty=false;
$('game').addEventListener('pointerdown',()=>{down=true});
for(const e of['pointerup','pointercancel'])addEventListener(e,()=>setTimeout(()=>{down=false;if(dirty){dirty=false;draw()}},60));
function put(html){const g=$('game'),y=scrollY;g.innerHTML=html;const now=new Set();let d=0;
 for(const e of g.querySelectorAll('[data-k]')){const k=e.dataset.k;now.add(k);if(!prev.has(k)){if(e.classList.contains('pot'))e.classList.add('pop');else{e.classList.add('in');e.style.animationDelay=Math.min(d++*55,400)+'ms'}}}prev=now;if(y)scrollTo(0,y)}
function draw(){if($('game').hidden)return;if(down){dirty=true;return}
 if(!V){put(`<div class="box"><h2>Jungiamasi prie stalo…</h2><p class="dim">${esc(netErr||'Jei ilgai niekas nevyksta, stalo šeimininkas turbūt išėjo.')}</p>${btn('_leave','Išeiti')}</div>`);return}
 theme(V.game);const s=V.set,me=V.seats.findIndex(p=>p.pid==pid),P=V.seats[me],host=!!S,g=G[V.game];
 const lost=!host&&hostPeer===null?'<div class="box"><b>Žaidimas tuoj tęsis</b><span class="dim">Šeimininkas išėjo, kortas perima kitas žaidėjas.</span></div>':'';
 const bar=`<div class="bar"><div class="ttl">${g.name}${V.no&&V.phase!='lobby'?` <span>${V.no} partija</span>`:''}</div>${host&&V.phase!='lobby'?btn('_share','Pakviesti'):''}${btn('_menu','Meniu')}</div>`;
 if(!P){put(bar+lost+`<div class="box"><h2>${V.seats.length>=s.max?'Stalas pilnas':'Sėdama prie stalo…'}</h2>${btn('_leave','Išeiti')}</div>`);return}
 if(V.phase=='lobby'){const free=s.max-V.seats.length,few=V.seats.length<g.min,big=V.seats.length>g.max;
  const extra=V.game=='trynka'?(s.joker?', 9♣ džokeris':''):V.game=='durnius'?(s.move?', pervedamas':', primetamas'):'';
  put(bar+lost+`<div class="lob"><div class="box"><div class="row"><h2>Prie stalo ${V.seats.length} iš ${s.max}</h2></div><p class="dim">${V.game=='poker'?'Didysis statymas':V.game=='trynka'?'Stafkė':V.game=='durnius'?'Durnius moka po':'Statymas nuo'} ${M(s.stake)}, naujokas gauna ${M(s.money)}${extra}.</p>
  ${V.seats.map((p,i)=>`<div class="pl">${av(p,i)}<b>${esc(p.n)}${i==me?' (tu)':''}<br><span class="dim">${M(p.m)}${p.o?'':', išėjo'}</span></b>${host&&i!=me?`<button data-kick="${esc(p.pid)}">Pašalinti</button>`:''}</div>`).join('')}
  ${host&&free>0?btn('_bot','Pridėti kompiuterį',`laisvų vietų: ${free}`):''}</div>
  ${host?`<div class="box">${room?btn('_share','Pakviesti draugus','siųsti nuorodą',V.seats.length<2?'go':'')+`<label>Nuoroda draugams<input readonly id="lnk" value="${esc(link())}"></label><p class="dim" id="cp">Draugai atidaro nuorodą, įrašo vardą ir spaudžia „Prisėsti“. Gali ramiai nueiti nusiųsti nuorodos – stalas palauks. Jei žaisdamas trumpam išeisi, kiti žais toliau.</p>`:`<p class="dim">${esc(netErr||'Kuriama nuoroda draugams…')}</p>`}</div>
  ${btn('_start','Pradėti žaidimą',few?'reikia bent dviejų':big?`daugiausia ${g.max} žaidėjai`:'',V.seats.length>1?'go':'',few||big?'disabled':'')}${btn('_edit','Keisti žaidimą ar nustatymus')}`:'<p class="say">Laukiam, kol šeimininkas pradės</p>'}</div>`);return}
 const end=V.phase=='end',my=V.wait.includes(me),r=UI[V.game](P,me,my),others=[];for(let k=1;k<V.seats.length;k++)others.push((me+k)%V.seats.length);
 if(end){const A=(P.m<s.stake?btn('buy','Papildyti',M(s.money)):'')+btn('next','Kita partija','','go'+(host||P.m<s.stake?'':' w'))+(host?btn('_edit','Keisti žaidimą','',P.m<s.stake?'w':''):'');r.act=A;r.say??=winText(me)}
 else if(!P.i&&!my){r.say=P.t=='praleidžia'?'Praleidi šią partiją':'Žaisi nuo kitos partijos';r.act=P.m<s.stake?btn('buy','Papildyti',M(s.money),'go w'):''}
 else if(!my&&!r.say){const w=V.wait;r.say=w.length?`${w.slice(0,2).map(nm).join(', ')}${w.length>2?' ir kiti':''}: ${r.wait}`:''}
 else if(my)r.say??='Tavo ėjimas';
 const bad=host&&!end&&V.wait.find(i=>i!=me&&V.seats[i].o!=2);if(host&&!my&&bad!=null&&bad!==false&&!r.act)r.act=btn('_skip','Praleisti šį žaidėją',V.seats[bad].o?'jei ilgai galvoja':'išėjo iš puslapio','w sub');
 const seats=others.map(i=>{const p=V.seats[i],q=r.seat(p,i);return`<${q.pick?`button data-to="${i}"`:'div'} class="st ${V.wait.includes(i)?'on':''} ${end&&V.wins.includes(i)?'win':!p.i||!p.a&&!end?'out':''} ${q.pick?'pick':''} ${q.wide?'wide':''}">${av(p,i,q.b)}<b>${esc(p.n)}</b><span class="m">${M(p.m)}</span>${q.c?`<span class="sm ${q.bk?'bk':''}">${q.c}</span>`:''}<span class="l">${esc(!p.o?'išėjo':!p.i&&!p.t?'laukia':q.l)}</span>${q.m?`<span class="l">${q.m}</span>`:''}</${q.pick?'button':'div'}>`}).join('');
 const n=(r.act||'').match(/<button/g)?.length||0;
 put(bar+lost+`<div class="seats">${seats}</div><div class="felt">${r.mid}</div><div class="me"><p class="say ${my?'my':''}" role="status">${r.say||'&nbsp;'}</p>${r.hand||''}<div class="mybar ${my?'on':''}">${av(P,me,V.dealer==me&&V.game!='blackjack'&&V.game!='durnius'?'D':'')}<div><b>${esc(P.n)}</b><br><span class="m">${M(P.m)}</span>${P.b?` <span class="dim">papildyta ${P.b}×</span>`:''}</div><strong>${r.val||''}</strong></div>${r.act?`<div class="act ${n==1?'a1':''}">${r.act}</div>`:''}</div>`);
 const key=my?V.no+V.phase+V.tk:'';if(my&&key!=lastTk)beep(1);lastTk=key;document.title=my?'Tavo ėjimas!':'Kortų stalas';
 $('rz')?.addEventListener('input',e=>{ui.raise=+e.target.value;$('ro').textContent=ui.raise+' '+s.cur+(ui.raise==+e.target.max?' – viskas':'')})}

/* ---------- pradžios langas ---------- */
let pickG='trynka';const ART={trynka:[48,49,51],blackjack:[48,45],poker:[34,42,50],durnius:[16,17,19]},SUB={trynka:'2–8 žaidėjai',blackjack:'1–7 žaidėjai',poker:'2–8 žaidėjai',durnius:'2–6 žaidėjai'};
$('fan').innerHTML=[48,45,42,39].map((c,i)=>card(c).replace('<span','<span style="--i:'+i+'"')).join('');
$('tiles').innerHTML=Object.keys(ART).map(k=>`<button class="tile" role="radio" data-t="${k}"><span class="art">${cards(ART[k])}</span><span class="ttl">${G[k].name}</span><small>${SUB[k]}</small></button>`).join('');
function setG(k,mx){pickG=k;for(const b of $('tiles').children)b.setAttribute('aria-checked',b.dataset.t==k);for(const e of document.querySelectorAll('[data-for]'))e.hidden=e.dataset.for!=k;
 const g=G[k],v=Math.max(2,Math.min(g.max,mx??(+$('mx').value||4)));$('mx').innerHTML=Array.from({length:g.max-1},(_,i)=>`<option ${i+2==v?'selected':''}>${i+2}`).join('');
 $('stkl').textContent={trynka:'Stafkė',blackjack:'Mažiausias statymas',poker:'Didysis statymas',durnius:'Durnius moka po'}[k];if($('game').hidden)theme(k)}
const F=['nm','cur','mon','stk','lim'],C=['bon','jk','mv'];
const save=()=>box(LS,'try.set',{...Object.fromEntries([...F,'mx'].map(f=>[f,$(f).value])),...Object.fromEntries(C.map(c=>[c,$(c).checked])),g:pickG});
{const sv=box(LS,'try.set')||{};for(const f of F)if(sv[f]!=null)$(f).value=sv[f];for(const c of C)if(sv[c]!=null)$(c).checked=!!sv[c];setG(G[sv.g]?sv.g:'trynka',+sv.mx||4)}
$('home').addEventListener('input',save);
$('tiles').onclick=e=>{const b=e.target.closest('[data-t]');if(b){setG(b.dataset.t);save()}};
$('mk').onclick=()=>{const money=Math.floor(+$('mon').value),stake=Math.floor(+$('stk').value),max=+$('mx').value,err=t=>{$('err').textContent=t};
 if(!(stake>=1&&money>=stake*5&&money<=1e8))return err('Pinigų turi užtekti bent penkiems statymams.');
 if(edit&&S.seats.length>max)return err(`Prie stalo jau ${S.seats.length}. Padidink vietų skaičių arba pašalink žaidėją.`);err('');
 const set={max,money,stake,cur:$('cur').value.trim().slice(0,6)||'Lt',lim:+$('lim').value,bonus:$('bon').checked,joker:$('jk').checked,move:$('mv').checked};
 if(edit){if(!S.no)for(const p of S.seats)p.money=money;S.game=pickG;S.set=set;toLobby();editMode(false);commit();return}
 S={code:id(12),ep:0,owner:pid,host:pid,game:pickG,v:0,tk:0,phase:'lobby',no:0,set,seats:[newSeat(pid,myName(),money)],dealer:0,bank:0,wins:[],log:[],kick:[]};online={};commit();show();hostNet()};
function toLobby(){S.phase='lobby';S.tk++;S.wins=[];S.log=[];for(const p of S.seats){p.in=p.active=false;p.hand=null;p.last=''}}
function editMode(x){edit=x;$('namebox').hidden=x;$('mkx').hidden=!x;$('mk').textContent=x?'Išsaugoti':'Sukurti stalą';if(x){const s=S.set;$('mon').value=s.money;$('stk').value=s.stake;$('cur').value=s.cur;$('lim').value=s.lim||0;$('bon').checked=!!s.bonus;$('jk').checked=!!s.joker;$('mv').checked=!!s.move}
 show();if(x){setG(S.game,Math.max(s_max(),S.seats.length));scrollTo(0,0)}}
const s_max=()=>S.set.max;
$('mkx').onclick=()=>editMode(false);
$('tables').onclick=e=>{const b=e.target.closest('[data-join]');if(b)join(b.dataset.join)};

/* ---------- valdymas ---------- */
const dlg=$('dlg'),sheet=h=>{dlg.innerHTML=h;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
dlg.addEventListener('click',e=>{if(e.target===dlg){dlg.close();return}const b=e.target.closest('button');if(b)go(b)});
$('game').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)go(b)});
function share(){const u=link(),done=()=>{const c=$('cp');if(c)c.textContent='Nuoroda nukopijuota. Įklijuok ją draugams.';else sheet(`<h2>Nuoroda nukopijuota</h2><p>Įklijuok ją draugams.</p><input readonly value="${esc(u)}">${btn('_close','Gerai','','go')}`)};
 if(!room)return;if(navigator.share)navigator.share({title:'Kortų stalas',text:'Prisėsk prie stalo!',url:u}).catch(()=>{});else navigator.clipboard?.writeText(u).then(done,()=>$('lnk')?.select())}
const menu=()=>sheet(`<h2>Meniu</h2>${btn('_rules','Taisyklės')}${S?btn('_share','Pakviesti draugus'):''}${btn('_snd',snd?'Garsas įjungtas':'Garsas išjungtas','spausk, kad pakeistum')}${S&&V.phase!='lobby'?btn('_edit','Keisti žaidimą',V.phase=='end'?'pinigai lieka':'po šios partijos',' ',V.phase=='end'?'':'disabled'):''}${btn('_quit','Išeiti nuo stalo')}${btn('_close','Grįžti prie stalo','','go')}`);
function go(b){const d=b.dataset;
 if(d.to!=null){tell({t:'flip',to:+d.to});return}
 if(d.kick){S.kick.push(d.kick);S.seats=S.seats.filter(p=>p.pid!=d.kick);commit();return}
 if(d.chip){ui.bet=Math.min(V.seats.find(p=>p.pid==pid).m,(ui.fresh?ui.bet:0)+ +d.chip);ui.fresh=1;beep(0);draw();return}
 if(d.rz){ui.raise=+d.rz;draw();return}
 if(d.on!=null&&ui.sel!=null){tell({t:'beat',c:ui.sel,on:+d.on});return}
 if(d.c){const c=+d.c,me=V.seats.findIndex(p=>p.pid==pid),o=UI.durnius(V.seats[me],me,V.wait.includes(me)).opts(c);if(o.length==1&&o[0].t!='move')tell(o[0]);else{ui.sel=ui.sel==c?null:c;draw()}return}
 switch(d.a){case'_menu':menu();break;case'_close':dlg.close();break;
  case'_rules':sheet(`<h2>${G[V.game].name}</h2><ul>${RULES[V.game].map(x=>`<li>${x}</li>`).join('')}</ul>${btn('_close','Supratau','','go')}`);break;
  case'_snd':snd=!snd;box(LS,'try.snd',snd);menu();beep(1);break;
  case'_quit':{const o=S&&S.seats.some(p=>online[p.pid]);sheet(`<h2>Išeiti nuo stalo?</h2><p>${o||!S?'Kiti žais toliau. Grįžti galėsi tuo pačiu vardu per nuorodą.':'Prie stalo daugiau nieko nėra, todėl jis bus uždarytas.'}</p>${btn('_leave','Išeiti')}${o&&S.owner==pid?btn('_close_all','Uždaryti stalą visiems','pinigai dings'):''}${btn('_close','Likti','','go')}`);break}
  case'_leave':case'_close_all':if(dlg.open)dlg.close();leave(d.a=='_close_all');break;case'_share':share();break;case'_edit':if(dlg.open)dlg.close();editMode(true);break;
  case'_flip':ui.flip=true;draw();scrollTo(0,0);break;case'_x':ui={};draw();break;
  case'_rz':ui.raise=0;draw();break;case'_raise':tell({t:'raise',x:ui.raise});break;
  case'_clr':ui.bet=0;ui.fresh=1;draw();break;case'_bet':box(SS,'try.bet',ui.bet);tell({t:'bet',x:ui.bet});break;
  case'_move':tell({t:'move',c:ui.sel});break;
  case'_bot':{const n=['Zigmas','Aldona','Vytas','Genutė','Algis','Birutė','Petras'].find(n=>!S.seats.some(p=>p.name==n));S.seats.push(newSeat('bot'+id(6),n,S.set.money,{bot:true}));commit();break}
  case'_start':S.dealer=S.seats.length-1;if(startRound(S))S.tk++;else sheet(`<h2>Dar negalima pradėti</h2><p>${esc(S.log.at(-1))}</p>${btn('_close','Gerai','','go')}`);commit();break;
  case'_skip':{const g=G[S.game],w=g.wait(S).find(i=>!S.seats[i].bot&&S.seats[i].pid!=pid);if(w!=null){doAct(S,w,g.skip(S,w));commit()}break}
  default:tell({t:d.a})}}

/* ---------- paleidimas ---------- */
const resume=o=>{S=o;S.game??='trynka';S.tk??=0;S.ep??=0;S.owner??=S.host;S.wins??=[];if(S.game=='trynka'&&S.win>=0&&S.phase=='end')S.wins=[S.win];show();commit();hostNet()};
const inv=location.hash.slice(1).match(/^([a-z0-9]{12})\.(\d)$/);
async function hostNet(){const me=S;room?.end();room=null;netErr=self.isSecureContext?'':'Puslapį reikia atidaryti per https://';if(netErr){draw();return}
 await ready;try{const r=await connect(me.code,me.hub??null);if(S!==me){r.end();return}room=r;S.hub=r.hub;history.replaceState(null,'','#'+S.code+'.'+S.hub);r.on(onP);commit()}
 catch{if(S===me){netErr='Nepavyko prisijungti prie interneto. Bandoma iš naujo…';draw();setTimeout(()=>S===me&&!room&&hostNet(),4000)}}}
async function guestNet(){$('inv').hidden=false;$('cfg').hidden=true;tables([]);await ready;
 try{room=await connect(inv[1],+inv[2]);room.on(onP);if(box(SS,'try.join')==inv[1])join(inv[1])}
 catch{netErr='Nepavyko prisijungti. Bandoma iš naujo…';tables([]);setTimeout(()=>{if(!room)guestNet()},4000)}}
addEventListener('hashchange',()=>location.reload());
const old=box(LS,'try.host');
{const at=box(LS,'try.at');if(inv&&old?.code==inv[1])pid=old.host;else if(inv&&at?.code==inv[1]){pid=at.pid;box(SS,'try.join',inv[1])}box(SS,'try.pid',pid)}
if(old?.host&&old.host==pid&&(!inv||inv[1]==old.code))resume(old);
else if(inv)guestNet();
else if(old?.host){const b=document.createElement('button');b.className='go';b.textContent='Tęsti paskutinį savo stalą';$('namebox').after(b);b.onclick=()=>{pid=old.host;box(SS,'try.pid',pid);b.remove();resume(old)}}
}
