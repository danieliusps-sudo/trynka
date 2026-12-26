/* Žaidimų taisyklės. Veikia tik stalo šeimininko telefone; kiti gauna pub() vaizdą ir savo kortas.
   Korta = rangas*4 + rūšis; rangai 2..A = 0..12; rūšys ♠♥♣♦ (nelyginė – raudona). */
const RN=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],SN=['♠','♥','♣','♦'];
const rk=c=>c>>2,su=c=>c&3,cn=c=>RN[rk(c)]+SN[su(c)];
const rnd=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const mix=d=>{for(let i=d.length-1;i>0;i--){const j=rnd(i+1);[d[i],d[j]]=[d[j],d[i]]}return d};
const from=lo=>[...Array(52).keys()].filter(c=>rk(c)>=lo);
const mm=(S,x)=>x+' '+S.set.cur;
const say=(S,t)=>{S.log.push(t);S.log=S.log.slice(-6)};
const after=(S,i,f)=>{const n=S.seats.length;for(let k=1;k<=n;k++){const j=(i+k)%n;if(f(S.seats[j]))return j}return -1};
const idx=(S,f)=>S.seats.map((p,i)=>i).filter(i=>f(S.seats[i]));
const newSeat=(pid,name,money,x)=>({pid,name,money,buy:0,in:false,active:false,hand:null,last:'',...x});
const G={};

/* ===== TRYNKA ===== (viduje kortos 0..23, nuo devynakės; rodant +28) */
{const V=[9,10,10,10,10,11],R=RN.slice(7);
const raw=h=>{if(rk(h[0])==rk(h[1])&&rk(h[1])==rk(h[2]))return 100+rk(h[0]);
 const by=[0,0,0,0],n=[0,0,0,0];let a=0;for(const c of h){by[su(c)]+=V[rk(c)];n[su(c)]++;if(rk(c)==5)a++}
 return Math.max(a*11,...by.map((x,i)=>n[i]>1?x:0))};
const score=(h,jk)=>jk&&h.includes(2)?Math.max(...[...Array(24).keys()].filter(c=>!h.includes(c)).map(c=>raw(h.map(x=>x==2?c:x)))):raw(h);
const sname=s=>s>=100?'trynka '+R[s-100]:s?String(s):'malkos';
const sc=(S,p)=>score(p.hand,S.set.joker);
const pay=(S,p,x)=>{x=Math.min(p.money,x);p.money-=x;S.bank+=x;return x};
const act_=S=>idx(S,p=>p.active);
function deal(S){const d=mix([...Array(24).keys()]);
 for(const p of S.seats){p.hand=null;p.peek=null;p.looked=p.acted=p.fined=p.flipped=false;p.last='';if(p.active)p.hand=d.splice(0,3)}
 S.price=S.set.stake;S.fresh=true;S.noOffer=false;S.phase='turn';S.turn=after(S,S.dealer,p=>p.active)}
function next(S){S.noOffer=false;const a=act_(S);
 if(a.length>1){S.phase='turn';S.turn=after(S,S.turn,p=>p.active);return}
 const w=S.seats[a[0]],s=sc(S,w);S.wins=[a[0]];S.phase='end';w.money+=S.bank;say(S,`${w.name}: pasiima banką, ${mm(S,S.bank)}.`);
 if(S.set.bonus&&s>=100){let t=0;const k=(s-99)*S.set.stake;for(const p of S.seats)if(p.in&&p!==w){const x=Math.min(p.money,k);p.money-=x;t+=x}w.money+=t;w.flipped=true;say(S,`${w.name}: ${sname(s)}! Visi primoka, iš viso ${mm(S,t)}.`)}}
function redeal(S){for(const p of S.seats)if(p.active&&!p.acted)pay(S,p,S.set.stake);say(S,'Svaras: kortos perdalijamos, bankas lieka.');deal(S)}
const fineP=S=>S.price*(!S.seats[S.turn].looked&&S.seats[S.ref].looked?4:2);
const canFine=S=>!S.set.lim||fineP(S)<=S.set.lim*S.set.stake;
const who=S=>S.phase=='turn'||S.phase=='fine'?S.turn:S.phase=='offer'||S.phase=='rejoin'?S.ask[0]:-1;
G.trynka={name:'Trynka',min:2,max:8,score,sname,
 start(S){S.dealer=after(S,S.dealer,p=>p.in);S.bank=0;for(const p of S.seats){p.active=p.in;if(p.in)pay(S,p,S.set.stake)}say(S,`Visi įmeta po ${mm(S,S.set.stake)}.`);deal(S)},
 wait:S=>{const w=who(S);return w<0?[]:[w]},
 skip:S=>({t:{turn:'fold',offer:'yes',fine:'nofine',rejoin:'no'}[S.phase]}),
 act(S,i,a){const p=S.seats[i],t=a.t;
  if(t=='look'&&p.hand&&!p.looked&&S.phase!='end'){p.looked=true;return true}
  if(i!=who(S))return false;
  if(S.phase=='turn'){
   if(t=='pass'||t=='double'){if(t=='double'){if(!S.fresh||p.money<S.price*2)return false;S.price*=2}
    if(p.money<S.price)return false;pay(S,p,S.price);p.acted=true;p.fined=false;S.fresh=false;p.last=(t=='double'?'dvigubai ':p.looked?'praeina ':'tamsina ')+mm(S,S.price);say(S,`${p.name}: ${p.last}.`);next(S);return true}
   if(t=='fold'){const x=p.fined?pay(S,p,Math.ceil(S.price/2)):0;p.active=false;p.fined=false;S.fresh=false;p.last=x?'nusimeta už '+mm(S,x):'nusimeta';say(S,`${p.name}: ${p.last}.`);next(S);return true}
   if(t=='flip'){const q=S.seats[a.to];if(!q||q===p||!q.active)return false;const x=pay(S,p,S.price);p.acted=true;p.fined=false;S.fresh=false;p.flipped=q.flipped=true;q.peek={n:p.name,h:p.hand};
    const L=sc(S,p)>sc(S,q)?q:p;L.active=false;p.last='verčia: '+q.name;L.last='nukrito';say(S,`${p.name}: verčia (${q.name}) už ${mm(S,x)}. Krenta ${L.name}.`);next(S);return true}
   if(t=='offer'){if(S.noOffer||p.fined)return false;S.phase='offer';S.ask=[];for(let j=after(S,i,q=>q.active);j!=i;j=after(S,j,q=>q.active))S.ask.push(j);say(S,`${p.name}: siūlo svarą.`);return true}
   return false}
  if(S.phase=='offer'){if(t=='yes'){p.last='sutinka';S.ask.shift();if(!S.ask.length){S.phase='rejoin';S.half=Math.ceil(S.bank/2);S.ask=[];for(let k=1;k<=S.seats.length;k++){const j=(S.turn+k)%S.seats.length,q=S.seats[j];if(q.in&&!q.active&&q.money>=S.half)S.ask.push(j)}if(!S.ask.length)redeal(S)}return true}
   if(t=='no'){S.ref=i;S.ask=[];p.last='nesutinka';say(S,`${p.name}: svaro nenori.`);if(canFine(S))S.phase='fine';else{S.phase='turn';S.noOffer=true}return true}return false}
  if(S.phase=='fine'){if(t=='fine'){const o=S.price;S.price=fineP(S);S.fresh=false;S.seats[S.ref].fined=true;say(S,`${p.name}: bauda ${o}–${mm(S,S.price)}.`);next(S);return true}
   if(t=='nofine'){S.phase='turn';S.noOffer=true;return true}return false}
  if(S.phase=='rejoin'){if(t!='yes'&&t!='no')return false;S.ask.shift();if(t=='yes'){pay(S,p,S.half);p.active=p.acted=true;say(S,`${p.name}: dasikala už ${mm(S,S.half)}.`)}if(!S.ask.length)redeal(S);return true}
  return false},
 bot(S,i){const p=S.seats[i],s=p.hand?sc(S,p):0,r=Math.random(),foes=act_(S).filter(j=>j!=i),flip={t:'flip',to:foes[Math.floor(Math.random()*foes.length)]};
  p.looked=true;
  if(S.phase=='offer')return{t:s<=20||r<.2?'yes':'no'};
  if(S.phase=='fine')return{t:s>=29||r<.3?'fine':'nofine'};
  if(S.phase=='rejoin')return{t:S.half<=S.set.stake*6&&r<.45?'yes':'no'};
  p.n=(p.nr==S.no?p.n||0:0)+1;p.nr=S.no;
  if(p.money<S.price)return s>=19||p.fined?flip:{t:'fold'};
  if(p.n>4)return flip;
  if(s>=29)return S.fresh&&r<.25&&p.money>=S.price*2?{t:'double'}:r<.75?{t:'pass'}:flip;
  if(s>=20)return r<.35&&!S.noOffer&&!p.fined?{t:'offer'}:r<.65?{t:'pass'}:flip;
  if(!S.noOffer&&!p.fined&&r<.5)return{t:'offer'};
  return S.price>S.set.stake*2||r<.7?{t:'fold'}:r<.85?{t:'pass'}:flip},
 pub:S=>({turn:S.turn,price:S.price,half:S.half,fresh:S.fresh,noOffer:S.noOffer,fp:S.phase=='fine'?fineP(S):0,ref:S.ref}),
 seat:(S,p)=>{const o=S.phase=='end'&&p.flipped&&p.hand;return{l:+!!p.looked,f:+!!p.fined,h:o?p.hand.map(c=>c+28):0,s:o?sname(sc(S,p)):''}},
 priv:(S,p)=>({h:p.hand&&(p.looked||S.phase=='end')?p.hand.map(c=>c+28):null,s:p.hand&&(p.looked||S.phase=='end')?sname(sc(S,p)):'',p:p.peek?{n:p.peek.n,h:p.peek.h.map(c=>c+28)}:null})};
}

/* ===== BLACKJACK ===== */
{const val=c=>{let t=0,a=0;for(const x of c){const r=rk(x);t+=r==12?11:r>8?10:r+2;if(r==12)a++}while(t>21&&a){t-=10;a--}return{t,soft:a>0}};
const v1=c=>rk(c)==12?11:Math.min(10,rk(c)+2),isBJ=h=>h.c.length==2&&!h.sp&&val(h.c).t==21;
const show=c=>{const v=val(c);return v.t+(v.soft&&v.t<21?' (minkšta)':'')};
const cur=S=>{const p=S.seats[S.turn];return p?.hands[p.k]};
function settle(S){const d=val(S.house).t,db=S.house.length==2&&d==21;S.phase='end';S.open=true;S.wins=[];
 S.seats.forEach((p,i)=>{if(!p.in)return;let net=0;for(const h of p.hands){const v=val(h.c).t;let r;
   if(v>21)r=0,h.r='per daug';else if(isBJ(h)&&!db)r=h.bet+Math.floor(h.bet*1.5),h.r='blackjack!';else if(db&&!isBJ(h))r=0,h.r='pralaimi';else if(d>21||v>d)r=h.bet*2,h.r='laimi';else if(v==d)r=h.bet,h.r='lygu';else r=0,h.r='pralaimi';
   p.money+=r;net+=r-h.bet}
  p.last=net>0?'+'+mm(S,net):net<0?'−'+mm(S,-net):'lygiosios';if(net>0)S.wins.push(i);say(S,`${p.name}: ${p.last}.`)})}
function go(S){let i=S.turn;for(;i<S.seats.length;i++){const p=S.seats[i];if(!p.in)continue;while(p.k<p.hands.length&&p.hands[p.k].done)p.k++;if(p.k<p.hands.length){S.turn=i;return}}
 S.turn=-1;S.phase='house';S.open=true}
function deal(S){const d=S.deck=mix([0,1,2,3,4,5].flatMap(()=>from(0)));S.house=[d.pop(),d.pop()];
 for(const p of S.seats)if(p.in){p.money-=p.bet;p.k=0;p.hands=[{c:[d.pop(),d.pop()],bet:p.bet}];if(isBJ(p.hands[0]))p.hands[0].done=true}
 S.phase='play';S.turn=0;if(val(S.house).t==21){S.turn=-1;S.phase='house';S.open=true}else go(S)}
const ready=S=>{const w=idx(S,p=>p.in);if(!w.length){S.phase='end';S.wins=[];say(S,'Niekas nestatė.')}else if(w.every(i=>S.seats[i].bet))deal(S)};
G.blackjack={name:'Blackjack',min:1,max:7,val,show,
 start(S){S.phase='bet';S.house=[];S.open=false;S.turn=-1;for(const p of S.seats){p.bet=0;p.hands=[];p.k=0;p.active=p.in}say(S,'Statykite!')},
 wait:S=>S.phase=='bet'?idx(S,p=>p.in&&!p.bet):S.phase=='play'?[S.turn]:[],
 skip:S=>({t:S.phase=='bet'?'sit':'stand'}),
 auto:S=>S.phase=='house',
 step(S){const live=S.seats.some(p=>p.in&&p.hands.some(h=>val(h.c).t<=21&&!isBJ(h)));if(live&&val(S.house).t<17)S.house.push(S.deck.pop());else settle(S)},
 act(S,i,a){const p=S.seats[i],t=a.t;
  if(S.phase=='bet'){if(!p.in||p.bet)return false;if(t=='sit'){p.in=p.active=false;p.last='praleidžia';ready(S);return true}
   if(t!='bet')return false;const x=Math.floor(+a.x);if(!(x>=S.set.stake&&x<=p.money))return false;p.bet=x;p.last='stato '+mm(S,x);ready(S);return true}
  if(S.phase!='play'||i!=S.turn)return false;const h=cur(S);
  if(t=='hit'){h.c.push(S.deck.pop());if(val(h.c).t>=21)h.done=true}
  else if(t=='stand')h.done=true;
  else if(t=='double'){if(h.c.length!=2||p.money<h.bet)return false;p.money-=h.bet;h.bet*=2;h.c.push(S.deck.pop());h.done=true}
  else if(t=='split'){if(h.c.length!=2||v1(h.c[0])!=v1(h.c[1])||p.money<h.bet||p.hands.length>3)return false;p.money-=h.bet;const ace=rk(h.c[0])==12,n={c:[h.c.pop(),S.deck.pop()],bet:h.bet,sp:1,done:ace};h.sp=1;h.c.push(S.deck.pop());h.done=ace;p.hands.splice(p.k+1,0,n);for(const y of[h,n])if(val(y.c).t==21)y.done=true}
  else return false;
  if(t!='stand'&&val(h.c).t>21)say(S,`${p.name}: per daug, ${val(h.c).t}.`);go(S);return true},
 bot(S,i){const p=S.seats[i];if(S.phase=='bet')return{t:'bet',x:Math.min(p.money,S.set.stake*(1+Math.floor(Math.random()*4)))};
  const h=cur(S),v=val(h.c),d=v1(S.house[0]),two=h.c.length==2&&p.money>=h.bet;
  if(two&&p.hands.length<3&&v1(h.c[0])==v1(h.c[1])&&(v1(h.c[0])==11||v1(h.c[0])==8))return{t:'split'};
  if(two&&!v.soft&&(v.t==11||v.t==10&&d<10))return{t:'double'};
  if(v.soft)return{t:v.t<18?'hit':'stand'};
  return{t:v.t<12||v.t<17&&d>6?'hit':'stand'}},
 pub:S=>({turn:S.turn,house:S.open?S.house:S.house.length?[S.house[0],-1]:[],hv:S.open?show(S.house):S.house.length?show([S.house[0]]):''}),
 seat:(S,p)=>({bet:p.bet||0,k:p.k||0,hs:p.in?(p.hands||[]).map(h=>({c:h.c,b:h.bet,v:show(h.c),r:h.r||''})):[]}),
 priv:()=>({})};
}

/* ===== POKERIS (Texas Hold'em) ===== */
{const HN=['aukšta korta','pora','dvi poros','trys vienodos','eilė','spalva','pilnas namas','keturios vienodos','eilė su spalva'];
const straight=m=>{for(let h=12;h>=4;h--)if((m>>(h-4)&31)==31)return h;return(m&0x100f)==0x100f?3:-1};
function rank(cs){const n=Array(13).fill(0),sm=[0,0,0,0],sn=[0,0,0,0];let m=0;for(const c of cs){n[rk(c)]++;sm[su(c)]|=1<<rk(c);sn[su(c)]++;m|=1<<rk(c)}
 const pk=(cat,...k)=>{let v=cat;for(let i=0;i<5;i++)v=v*13+(k[i]||0);return v};
 const f=sn.findIndex(x=>x>4);if(f>=0){const s=straight(sm[f]);if(s>=0)return pk(8,s)}
 const by=k=>{const r=[];for(let i=12;i>=0;i--)if(n[i]==k)r.push(i);return r},q=by(4),t=by(3),d=by(2),hi=(x,...no)=>{const r=[];for(let i=12;i>=0&&r.length<x;i--)if(n[i]&&!no.includes(i))r.push(i);return r};
 if(q.length)return pk(7,q[0],...hi(1,q[0]));
 if(t.length&&(t.length>1||d.length))return pk(6,t[0],Math.max(t[1]??-1,d[0]??-1));
 if(f>=0){const r=[];for(let i=12;i>=0&&r.length<5;i--)if(sm[f]>>i&1)r.push(i);return pk(5,...r)}
 const s=straight(m);if(s>=0)return pk(4,s);
 if(t.length)return pk(3,t[0],...hi(2,t[0]));if(d.length>1)return pk(2,d[0],d[1],...hi(1,d[0],d[1]));
 if(d.length)return pk(1,d[0],...hi(3,d[0]));return pk(0,...hi(5))}
const hname=cs=>{const v=rank(cs),c=Math.floor(v/371293);return c==8&&Math.floor(v/28561)%13==12?'karališka eilė':HN[c]};
const can=p=>p.active&&p.money>0,live=S=>idx(S,p=>p.active),ableN=S=>idx(S,can).length;
const post=(p,x)=>{x=Math.min(p.money,x);p.money-=x;p.bet+=x;p.tot+=x;return x};
const pot=S=>S.seats.reduce((a,p)=>a+(p.tot||0),0);
function finish(S,ws){S.phase='end';S.turn=-1;S.wins=[];S.bank=pot(S);
 const L=[...new Set(S.seats.map(p=>p.tot).filter(Boolean))].sort((a,b)=>a-b),pots=[];let pr=0;
 for(const l of L){const x=S.seats.reduce((a,p)=>a+Math.max(0,Math.min(p.tot,l)-pr),0),e=live(S).filter(i=>S.seats[i].tot>=l);
  if(!e.length||pots.length&&pots.at(-1).e.join()==e.join()){if(pots.length)pots.at(-1).x+=x;else pots.push({x,e:live(S),n:9})}else pots.push({x,e,n:S.seats.filter(p=>p.tot>=l).length});pr=l}
 const got={};for(const P of pots){let w=P.e;if(w.length>1){const r=w.map(i=>rank([...S.seats[i].hand,...S.board])),b=Math.max(...r);w=w.filter((_,k)=>r[k]==b)}
  const sh=Math.floor(P.x/w.length);let odd=P.x-sh*w.length;w=[...w].sort((a,b)=>(a-S.dealer-1+S.seats.length)%S.seats.length-(b-S.dealer-1+S.seats.length)%S.seats.length);
  for(const i of w){const g=sh+(odd-->0?1:0);S.seats[i].money+=g;if(P.n>1)got[i]=(got[i]||0)+g}}
 for(const i in got){const p=S.seats[i];S.wins.push(+i);p.last='+'+mm(S,got[i]);say(S,`${p.name}: laimi ${mm(S,got[i])}${S.show?' – '+hname([...p.hand,...S.board]):''}.`)}}
function flop(S){for(let k=S.board.length?1:3;k--;)S.board.push(S.deck.pop())}
function street(S){for(const p of S.seats){p.bet=0;p.acted=false;if(can(p))p.last=''}S.price=0;S.minr=S.set.stake;
 if(S.board.length==5){S.show=true;return finish(S)}
 if(ableN(S)>1){flop(S);S.turn=after(S,S.dealer,can)}else{S.phase='run';S.show=true;S.turn=-1}}
function go(S,i){if(live(S).length==1)return finish(S);
 const j=after(S,i,q=>can(q)&&(q.bet<S.price||!q.acted&&ableN(S)>1));if(j<0)street(S);else S.turn=j}
G.poker={name:'Pokeris',min:2,max:8,rank,hname,
 start(S){S.dealer=after(S,S.dealer,p=>p.in);S.deck=mix(from(0));S.board=[];S.show=false;S.phase='bet';
  for(const p of S.seats){p.active=p.in;p.bet=p.tot=0;p.acted=false;p.hand=p.in?[S.deck.pop(),S.deck.pop()]:null}
  const n=live(S).length,sb=n==2?S.dealer:after(S,S.dealer,p=>p.in),bb=after(S,sb,p=>p.in),h=Math.max(1,Math.floor(S.set.stake/2));
  post(S.seats[sb],h);S.seats[sb].last='mažasis '+h;post(S.seats[bb],S.set.stake);S.seats[bb].last='didysis '+S.set.stake;S.price=S.minr=S.set.stake;say(S,`Dalija ${S.seats[S.dealer].name}.`);go(S,bb)},
 wait:S=>S.phase=='bet'?[S.turn]:[],skip:S=>({t:S.seats[S.turn].bet<S.price?'fold':'call'}),
 auto:S=>S.phase=='run',step(S){if(S.board.length<5)flop(S);else finish(S)},
 act(S,i,a){const p=S.seats[i];if(S.phase!='bet'||i!=S.turn)return false;
  if(a.t=='fold'){p.active=false;p.last='meta'}
  else if(a.t=='call'){const x=post(p,S.price-p.bet);p.last=x?(p.money?'lygina '+x:'viskas '+x):'laukia'}
  else if(a.t=='raise'){const mx=p.bet+p.money,x=Math.min(mx,Math.floor(+a.x));if(!(x>S.price)||x<S.price+S.minr&&x!=mx)return false;
   S.minr=Math.max(S.minr,x-S.price);const was=S.price;post(p,x-p.bet);S.price=x;for(const q of S.seats)q.acted=false;p.last=p.money?(was?'kelia iki ':'stato ')+x:'viskas '+x}
  else return false;p.acted=true;say(S,`${p.name}: ${p.last}.`);go(S,i);return true},
 bot(S,i){const p=S.seats[i],need=S.price-p.bet,foes=live(S).length-1,rest=from(0).filter(c=>!p.hand.includes(c)&&!S.board.includes(c));let w=0;const N=120;
  for(let k=0;k<N;k++){const d=rest.slice();for(let j=0;j<foes*2+5;j++){const r=j+Math.floor(Math.random()*(d.length-j));[d[j],d[r]]=[d[r],d[j]]}
   const b=[...S.board,...d.slice(foes*2,foes*2+5-S.board.length)],me=rank([...p.hand,...b]);let ok=1;for(let f=0;f<foes&&ok;f++){const o=rank([d[f*2],d[f*2+1],...b]);if(o>me)ok=0;else if(o==me)ok=.5}w+=ok}
  const e=w/N,P=pot(S),r=Math.random(),odds=need/(P+need||1),fair=1/(foes+1),up=S.price+Math.max(S.minr,Math.round(P*(.4+r*.4)));
  if(S.price<S.set.stake*40&&(e>fair*1.6&&r<.6||need<=0&&r<.08))return{t:'raise',x:up};
  if(need<=0||e>odds*1.05+.03)return{t:'call'};return{t:need<=S.set.stake/2+1&&r<.6?'call':'fold'}},
 pub:S=>({turn:S.turn,price:S.price,minr:S.minr,board:S.board,pot:S.phase=='end'?S.bank:pot(S)}),
 seat:(S,p)=>{const o=S.show&&p.active&&p.hand;return{bet:p.bet||0,h:o?p.hand:0,s:o&&S.board.length>2?hname([...p.hand,...S.board]):''}},
 priv:(S,p)=>({h:p.hand,s:p.hand?hname([...p.hand,...S.board]):''})};
}

/* ===== DURNIUS ===== */
{const beats=(a,b,t)=>su(a)==su(b)?rk(b)>rk(a):su(b)==t;
const ranks=S=>new Set(S.table.flatMap(x=>x.b==null?[rk(x.a)]:[rk(x.a),rk(x.b)]));
const open=S=>S.table.filter(x=>x.b==null).length,act_=p=>p.active,has=p=>p.active&&p.hand.length;
const throwers=S=>idx(S,has).filter(i=>i!=S.def);
const canPut=(S,i,c)=>S.phase=='play'&&i!=S.def&&S.seats[i].active&&S.seats[i].hand.includes(c)&&(S.table.length?(i==S.att||!open(S))&&S.table.length<S.lim&&ranks(S).has(rk(c)):i==S.att);
const nextDef=S=>after(S,S.def,p=>act_(p)&&p.hand.length);
const canMove=(S,i,c)=>S.set.move&&S.phase=='play'&&i==S.def&&!S.taking&&S.table.length>0&&S.table.every(x=>x.b==null&&rk(x.a)==rk(c))&&S.seats[i].hand.includes(c)&&S.table.length<6&&nextDef(S)!=i&&S.seats[nextDef(S)].hand.length>S.table.length;
const drop=(p,c)=>{p.hand=p.hand.filter(x=>x!=c)};
function bout(S,a){S.table=[];S.taking=false;S.done={};S.att=a;S.def=after(S,a,act_);S.lim=Math.min(6,S.seats[S.def].hand.length);S.phase='play'}
function check(S){if(S.phase!='play'||!S.table.length)return;if(open(S)&&!S.taking)return;
 if(throwers(S).every(i=>S.done[i]||!S.seats[i].hand.some(c=>canPut(S,i,c))))S.phase='sweep'}
function sweep(S){const d=S.seats[S.def],cs=S.table.flatMap(x=>x.b==null?[x.a]:[x.a,x.b]);const took=S.taking;
 if(took){d.hand.push(...cs);say(S,`${d.name}: pasiima ${cs.length}.`)}else{S.out+=cs.length;say(S,'Bita.')}
 const ord=[];for(let k=0;k<S.seats.length;k++){const j=(S.att+k)%S.seats.length;if(S.seats[j].active)ord.push(j)}
 for(const j of ord)while(S.seats[j].hand.length<6&&S.deck.length)S.seats[j].hand.push(S.deck.shift());
 for(const j of ord){const p=S.seats[j];p.last='';if(!p.hand.length){p.active=false;p.place=++S.pl;p.last=p.place+' vieta';say(S,`${p.name}: išėjo.`)}}
 S.table=[];const L=idx(S,act_);
 if(L.length<2){S.phase='end';S.wins=idx(S,p=>p.in&&!p.active);S.fool=null;
  if(!L.length){S.wins=[];say(S,'Lygiosios, durniaus nėra.')}
  else{const p=S.seats[L[0]];S.fool=p.pid;p.loss=(p.loss||0)+1;p.last='durnius';let t=0;for(const j of S.wins){const x=Math.min(S.set.stake,p.money);p.money-=x;S.seats[j].money+=x;t+=x}say(S,`Durnius – ${p.name}! Sumoka ${mm(S,t)}.`)}return}
 bout(S,took?after(S,S.def,act_):S.seats[S.def].active?S.def:after(S,S.def,act_))}
G.durnius={name:'Durnius',min:2,max:6,beats,
 start(S){S.deck=mix(from(4));S.out=0;S.pl=0;for(const p of S.seats){p.active=p.in;p.hand=p.in?S.deck.splice(0,6):[];p.place=0}
  /* koziris – paskutinė kaladės korta; kai žaidžia 6, tai paskutinė išdalyta */
  S.trump=S.deck.length?S.deck.at(-1):S.seats[idx(S,act_).at(-1)].hand[5];const t=su(S.trump);let a=-1;
  const f=S.seats.findIndex(p=>p.pid==S.fool&&p.in);
  if(f>=0){a=f;do a=(a+S.seats.length-1)%S.seats.length;while(!S.seats[a].in)}
  else{let lo=99;for(const i of idx(S,act_))for(const c of S.seats[i].hand)if(su(c)==t&&c<lo){lo=c;a=i}if(a<0)a=idx(S,act_)[0]}
  say(S,`Koziris ${SN[t]}. Pradeda ${S.seats[a].name}.`);bout(S,a)},
 wait(S){if(S.phase!='play')return[];if(!S.table.length)return[S.att];if(open(S)&&!S.taking)return[S.def];return throwers(S).filter(i=>!S.done[i]&&S.seats[i].hand.some(c=>canPut(S,i,c)))},
 skip(S){if(!S.table.length)return{t:'put',c:[...S.seats[S.att].hand].sort((a,b)=>a-b)[0]};return open(S)&&!S.taking?{t:'take'}:{t:'done'}},
 auto:S=>S.phase=='sweep',step:sweep,
 act(S,i,a){const p=S.seats[i];if(S.phase!='play'||!p.active)return false;const c=a.c;
  if(a.t=='put'){if(!canPut(S,i,c))return false;drop(p,c);S.table.push({a:c});S.done={}}
  else if(a.t=='beat'){const x=S.table[a.on];if(i!=S.def||S.taking||!x||x.b!=null||!p.hand.includes(c)||!beats(x.a,c,su(S.trump)))return false;drop(p,c);x.b=c;S.done={}}
  else if(a.t=='move'){if(!canMove(S,i,c))return false;const n=nextDef(S);drop(p,c);S.table.push({a:c});S.att=i;S.def=n;S.lim=Math.min(6,S.seats[n].hand.length);S.done={};say(S,`${p.name}: perveda – ginasi ${S.seats[n].name}.`)}
  else if(a.t=='take'){if(i!=S.def||S.taking||!open(S))return false;S.taking=true;p.last='ima';S.phase='sweep';return true}
  else if(a.t=='done'){if(i==S.def||!S.table.length||open(S)&&!S.taking)return false;S.done[i]=1}
  else return false;check(S);return true},
 bot(S,i){const p=S.seats[i],t=su(S.trump),w=c=>rk(c)+(su(c)==t?20:0),h=[...p.hand].sort((a,b)=>w(a)-w(b)),late=S.deck.length<4;
  if(!S.table.length)return{t:'put',c:h[0]};
  if(i==S.def){const mv=h.find(c=>canMove(S,i,c)&&w(c)<24);if(mv!=null)return{t:'move',c:mv};
   const on=S.table.findIndex(x=>x.b==null),c=h.find(c=>beats(S.table[on].a,c,t));
   if(c==null||w(c)>28&&!late&&S.table.length<3&&Math.random()<.7)return{t:'take'};return{t:'beat',on,c}}
  const c=h.find(c=>canPut(S,i,c));return c!=null&&(w(c)<11||late&&w(c)<20)?{t:'put',c}:{t:'done'}},
 pub:S=>({trump:S.trump,left:S.deck.length,table:S.table,att:S.att,def:S.def,taking:S.taking,lim:S.lim}),
 seat:(S,p)=>({c:p.active?p.hand.length:0,x:p.loss||0,h:S.phase=='end'&&p.hand?.length?p.hand:0}),
 priv:(S,p)=>({h:p.in?p.hand:null})};
}

/* ===== bendra ===== */
const elig=(S,p)=>p.money>=S.set.stake&&(p.bot||p.on||p.pid==S.host);
function startRound(S){const g=G[S.game],n=S.seats.filter(p=>elig(S,p)).length;
 if(n<g.min){say(S,g.min>1?'Reikia bent dviejų prisijungusių žaidėjų su pinigais.':'Reikia žaidėjo su pinigais.');return false}
 for(const p of S.seats){p.in=elig(S,p);p.active=false;p.hand=null;p.last=''}
 S.no++;S.log=[];S.wins=[];S.bank=0;g.start(S);return true}
const FREE=new Set(['look','buy','bet','sit','put','beat','take','move','done']);
/* k – ėjimo žymė: pasenęs paspaudimas nebegalioja */
function doAct(S,i,a,k){const p=S.seats[i];if(!p||!a||!FREE.has(a.t)&&k!=null&&k!==S.tk)return false;let ok;
 if(a.t=='buy'){if(p.money>=S.set.stake||S.phase!='end'&&p.in)return false;p.money+=S.set.money;p.buy++;say(S,`${p.name}: papildo ${mm(S,S.set.money)}.`);return true}
 if(S.phase=='lobby')return false;
 if(S.phase=='end')ok=a.t=='next'&&startRound(S);else ok=G[S.game].act(S,i,a);
 if(ok&&a.t!='look')S.tk++;return ok}
if(typeof module!='undefined')module.exports={G,newSeat,startRound,doAct,rk,su};
