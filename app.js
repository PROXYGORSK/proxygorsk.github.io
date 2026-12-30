// Вставь свои данные из Supabase (Project Settings → API). Только publishable/anon ключ, НЕ secret!
const SB_URL='https://noyqifhmvnjxexhbbiba.supabase.co', SB_KEY='sb_publishable_7i83ps7KZ5_Iy5dDN9-Big_yBosR_sv';
const R=['Читатель','Советник','Левая рука','Правая рука','Правитель'];
const q=i=>document.getElementById(i);
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function btn(t,f){const b=el('button',t,'btn');b.onclick=f;return b}

function easter(y){const a=y%19,b=y/100|0,c=y%100,h=(19*a+b-(b/4|0)-((b-((b+8)/25|0)+1)/3|0)+15)%30,
  l=(32+2*(b%4)+2*(c/4|0)-h-c%4)%7,n=h+l-7*((a+11*h+22*l)/451|0)+114;return new Date(y,(n/31|0)-1,n%31+1)}
function holiday(now){const t=new Date(now.getFullYear(),now.getMonth(),now.getDate()),y=t.getFullYear();
  const [d,n]=[y,y+1].flatMap(y=>[[new Date(y,0,1),'Новый год'],[new Date(y,1,14),'День святого Валентина'],[new Date(y,2,8),'8 марта'],
    [easter(y),'Пасха'],[new Date(y,9,31),'Хэллоуин'],[new Date(y,11,25),'Рождество']]).filter(h=>h[0]>=t).sort((a,b)=>a[0]-b[0])[0];
  const left=Math.round((d-t)/864e5);return left?`${n}: через ${left} дн.`:`Сегодня ${n}! 🎉`}
function tick(){const d=new Date(),days=Math.max(0,Math.ceil((new Date(2039,0,1)-d)/864e5));
  q('clock').textContent=d.toLocaleTimeString('ru-RU')+' | '+holiday(d);
  q('count').textContent=`Сегодня ${d.toLocaleDateString('ru-RU')}. Дней до основания Proxystrovie: ${days}`}
tick();setInterval(tick,1000);

async function netFetch(url,o={}){const read=!o.method||o.method==='GET';
  for(let i=0;;i++){const c=new AbortController(),t=setTimeout(()=>c.abort(),read?12000:60000);
    try{return await fetch(url,{...o,signal:o.signal||c.signal})}
    catch(e){if(!read||i>=2)throw e;await new Promise(r=>setTimeout(r,800*(i+1)))}
    finally{clearTimeout(t)}}}

let toastTimer;
function toast(msg){let t=q('toast');if(!t){t=el('div');t.id='toast';t.setAttribute('role','alert');document.body.append(t)}
  t.textContent=/fetch|network|abort|load failed/i.test(msg)?'Нет связи с сервером. Проверь интернет, блокировщик или включи VPN и обнови страницу.':msg;
  t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,7000)}

function explainError(error){
  const raw=String(error?.message||error?.error_description||error?.details||error||'Неизвестная ошибка');
  const code=String(error?.code||'').toLowerCase();
  const msg=raw.toLowerCase();

  if(/failed to fetch|networkerror|network request failed|load failed|aborterror|timed out|timeout/.test(msg))
    return 'Не удалось связаться с сервером. Проверь интернет и попробуй ещё раз. Если не помогает — отключи VPN/блокировщик или попробуй другую сеть.';
  if(code==='user_already_exists'||/user already registered|already been registered|user already exists/.test(msg))
    return 'Аккаунт с этой почтой уже существует. Войди через Google или используй другой адрес почты.';
  if(code==='email_address_invalid'||/invalid email|email address is invalid|unable to validate email/.test(msg))
    return 'Неверный адрес почты. Проверь написание, например name@gmail.com.';
  if(code==='weak_password'||/password.*(weak|short|at least)|should be at least|password is too short/.test(msg))
    return 'Пароль не подходит: он слишком короткий или простой. Используй более длинный пароль.';
  if(/over_email_send_rate_limit|email rate limit|too many requests|rate limit/.test(msg))
    return 'Слишком много попыток. Подожди несколько минут и попробуй снова.';
  if(/email_not_confirmed/.test(msg))
    return 'Почта не подтверждена. Открой письмо от Supabase и подтверди адрес.';
  if(/invalid login credentials/.test(msg))
    return 'Неверная почта или пароль. Проверь данные или войди тем же способом, которым регистрировался.';
  if(/session.*(missing|not found|expired)|auth session missing/.test(msg))
    return 'Не найдена активная сессия. Сначала войди через Google, затем обнови страницу и повтори создание профиля.';
  if(/duplicate key|unique constraint|profiles_nick.*unique|nick.*already exists/.test(msg))
    return 'Этот ник уже занят. Придумай другой ник.';
  if(/claim_nick|function.*not found|could not find the function|schema cache/.test(msg))
    return 'Не удалось создать профиль: на сервере Supabase не найдена или неправильно настроена функция claim_nick. Нужно проверить SQL-функцию.';
  if(/row-level security|permission denied|not allowed|violates.*policy/.test(msg))
    return 'Supabase запретил создание профиля из-за прав доступа (RLS). Администратору нужно проверить политики таблицы profiles и функцию claim_nick.';
  if(/user not found|no user/.test(msg))
    return 'Пользовательская сессия не найдена. Выйди и войди заново, затем повтори регистрацию.';
  return 'Не удалось завершить действие: '+raw;
}
addEventListener('unhandledrejection',e=>{e.preventDefault();toast(explainError(e.reason))});
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const db=SB_URL&&window.supabase?supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce'},global:{fetch:netFetch}}):null;
let me=null,user=null;
const rank=()=>me?me.role:-1;
async function run(p){
  try{
    const{data,error}=await p;
    if(error){toast(explainError(error));throw error}
    return data;
  }catch(error){
    if(!error?.message)toast(explainError(error));
    throw error;
  }
}
const pub=p=>db.storage.from('media').getPublicUrl(p).data.publicUrl;
async function put(bucket,file){const path=`${user.id}/${uid()}.${file.type.split('/')[1]}`;
  await run(db.storage.from(bucket).upload(path,file));return path}
function img(src,cls){const i=el('img','',cls);i.loading='lazy';i.decoding='async';i.src=src;return i}

function inline(node,t){for(const p of t.split(/(\*\*[^*]+\*\*|\*[^*]+\*|==[^=]+==)/)){
  const m=p.startsWith('**')?['b',2]:p.startsWith('==')?['mark',2]:p.startsWith('*')&&p.length>2?['i',1]:null;
  node.append(m?el(m[0],p.slice(m[1],-m[1])):p)}return node}
const META=/^\{\{(\w*),(\w*),(\w*)(?:,(\d*),(\d*)(?:,(\d*))?)?\}\}\n?/;
function dress(a,body,lead){const m=body.match(META)||[];a.classList.add('f-'+(m[1]||'thin'),'t-'+(m[2]||'serif'),'w-'+(m[3]||(lead?'3':'1')));return body.replace(META,'')}
const fit=new ResizeObserver(l=>l.forEach(e=>e.target.style.gridRowEnd='span '+Math.ceil((e.target.offsetHeight+10)/4)));
function fmt(text){const box=el('div','','text');for(const l of text.split('\n')){
  if(l.startsWith('## '))box.append(inline(el('h3'),l.slice(3)));
  else if(l.startsWith('> '))box.append(inline(el('blockquote'),l.slice(2)));
  else if(l.startsWith('- '))box.append(inline(el('p','• '),l.slice(2)));
  else if(l.startsWith(':: '))box.append(inline(el('p','','mid'),l.slice(3)));
  else if(l.startsWith('!! '))box.append(inline(el('p','','banner'),l.slice(3)));
  else if(l.startsWith('[] '))box.append(inline(el('p','','boxed'),l.slice(3)));
  else if(l==='***')box.append(el('p','❧ ✦ ☙','mid'));
  else if(l==='---')box.append(el('hr'));
  else if(l.trim())box.append(inline(el('p'),l))}return box}

function byline(p,date){const d=el('div','','who');
  d.append(p.avatar?img(pub(p.avatar),'ava'):el('span',p.nick[0].toUpperCase(),'ava'));
  const t=el('div');t.append(el('b',p.nick),el('small',`${R[p.role]} · ${new Date(date).toLocaleString('ru-RU')}`));d.append(t);return d}

const who='*,profiles(nick,avatar,role)';
function social(key,likes,talk,open){
  const box=el('div','','social');
  const again=async isOpen=>{const[l,c]=await Promise.all([run(db.from('reactions').select().eq('target',key)),run(db.from('comments').select(who).eq('target',key))]);box.replaceWith(social(key,l,c,isOpen))};
  for(const e of['👍','❤️','😂','🔥','👎']){
    const all=likes.filter(r=>r.emoji===e),mine=me&&all.some(r=>r.author===me.id);
    const b=btn(`${e} ${all.length||''}`,async()=>{if(!me)return alert('Сначала войди в кабинет');b.disabled=true;
      await run(mine?db.from('reactions').delete().match({target:key,emoji:e,author:me.id}):db.from('reactions').insert({target:key,emoji:e}));again(d.open)});
    b.className='react'+(mine?' mine':'');box.append(b)}
  const d=el('details'),list=talk.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));d.open=!!open;
  d.append(el('summary',`Комментарии (${list.length})`));
  for(const c of list){const row=el('div','','comment');row.append(byline(c.profiles,c.created_at),el('p',c.body));
    if(me&&(c.author===me.id||rank()>=2))row.append(btn('Удалить',async()=>{await run(db.from('comments').delete().eq('id',c.id));again(true)}));d.append(row)}
  if(me){const f=el('form'),i=el('input'),b=el('button','Отправить','btn');i.required=true;i.maxLength=500;i.placeholder='Комментарий';f.append(i,b);
    f.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;try{await run(db.from('comments').insert({target:key,body:i.value.trim()}));await again(true)}finally{b.disabled=false}};d.append(f)}
  else d.append(el('p','Войди, чтобы комментировать.'));
  box.append(d);return box}

function edit(n){const f=q('newsForm'),m=n.body.match(META)||[];f.reset();f.dataset.id=n.id;f.dataset.cover=n.cover||'';
  f.dataset.page=n.status==='draft'?'':m[4]||'';f.dataset.x=n.status==='draft'||!m[6]?'':m[5];f.dataset.y=m[6]||'';
  f.dataset.author=n.author;f.dataset.place=(n.body.match(/^\{\{\w*,\w*,\w*,([\d,]*)\}\}/)||[])[1]||'';
  f.head.value=n.title;f.body.value=n.body.replace(META,'');f.frame.value=m[1]||'thin';f.font.value=m[2]||'serif';f.wide.value=m[3]||'1';
  f.hidden=false;f.dispatchEvent(new Event('input'));f.scrollIntoView()}

async function applications(){
  q('apply').hidden=true;q('apps').replaceChildren();q('myApp').textContent='';if(!me)return;
  const rows=await run(db.from('applications').select('*,profiles(nick,avatar,role)').order('created_at',{ascending:false}));
  const mine=rows.find(a=>a.author===me.id),st={pending:'на рассмотрении',approved:'одобрена',rejected:'отклонена'};
  if(mine)q('myApp').textContent=`Твоя заявка на «${R[mine.role]}»: ${st[mine.status]}`;
  q('apply').hidden=rank()>=3||mine?.status==='pending';
  [...q('apply').role.options].forEach(o=>o.hidden=o.disabled=+o.value<=rank());q('apply').role.value=String(rank()+1);
  if(rank()<3)return;
  const wait=rows.filter(a=>a.status==='pending'&&a.author!==me.id);
  q('apps').append(el('h3','Заявки на должность'));if(!wait.length)q('apps').append(el('p','Новых заявок нет.'));
  for(const a of wait){const c=el('article','','era');c.append(byline(a.profiles,a.created_at),el('p',`Хочет стать: ${R[a.role]}`),el('p',a.reason));
    for(const[t,ok]of[['Одобрить',true],['Отклонить',false]])c.append(btn(t,async()=>{await run(db.rpc('decide',{app:a.id,ok}));load()}));q('apps').append(c)}}

// газета: свободный холст шириной 1200; в первой строке поста {{рамка,шрифт,ширина,страница,x,y}}
const PW=1200,WIDTH=[0,393,796,1200],MARK='__page__',PAGE=2400;
let cur=null,pending=null,watch=null,turned=false;
const head=(m,w,page,x,y)=>`{{${m[1]||'thin'},${m[2]||'serif'},${w},${page},${x},${y}}}\n`;
const pageOf=n=>{const m=(n.body||'').match(META)||[];return m[4]?+m[4]-1:0};

// размер постов каждый выбирает себе, он запоминается в браузере
const size=1.25,Z=.9;
const scale=()=>.8*size;
// x хранится как доля ширины газеты (из 1200), поэтому пост можно ставить от края до края на любом экране
function arrange(){
  const box=q('newsList');if(!box.offsetParent)return;
  const W=box.clientWidth,s=scale(),done=[];
  const items=[...box.children].filter(e=>e.classList.contains('post'));
  for(const e of items){const full=e.classList.contains('w-3'),base=e.classList.contains('w-2')?796:393;
    e.style.width=(full?W/s:base)+'px';e.k=full?s:Math.min(s,W/base);e.style.transform=`scale(${e.k})`}
  // посты не лезут друг на друга: занятое место выталкивает пост вплотную к соседнему
  const hit=(x,y,w,h)=>done.some(d=>x<d.x+d.w-1&&x+w>d.x+1&&y<d.y+d.h-1&&y+h>d.y+1);
  const rank2=e=>pending&&e===pending.node?2:e.dataset.x?0:1;
  for(const e of [...items].sort((a,b)=>rank2(a)-rank2(b))){
    const w=e.offsetWidth*e.k,h=e.offsetHeight*e.k,free=!e.dataset.x,mine=rank2(e)===2;
    const X=Math.max(0,Math.min(free?0:e.dataset.x/PW*W,W-w)),Y=free?0:e.dataset.y*s;
    // высота листа ограничена только для нового поста
    const max=mine&&!pending.locked?Math.max(PAGE*s*Math.max(1,Math.round(1200*s/W)),h):Infinity;
    const xs=[X,0,W-w,...done.flatMap(d=>[d.x,d.x+d.w+8,d.x-w-8])],ys=[Y,0,...done.flatMap(d=>[d.y+d.h+8,d.y-h-8])];
    let best=null;
    if(mine&&pending.locked)best={x:X,y:Y};
    else for(const x of xs){if(x<0||x>W-w+1)continue;for(const y of ys){if(y<0||y+h>max+1||hit(x,y,w,h))continue;
      const score=free?y*1e4+x:(x-X)**2+(y-Y)**2;if(!best||score<best.score)best={x,y,score}}}
    if(mine){pending.full=!best;e.style.opacity=best?'':'.35';
      if(q('pin'))q('pin').disabled=!best;if(q('full'))q('full').hidden=!!best}
    e.style.left=(best?best.x:X)+'px';e.style.top=(best?best.y:Y)+'px';
    if(best)done.push({x:best.x,y:best.y,w,h})}
  box.style.height=Math.max(700,...done.map(d=>d.y+d.h+(pending?500:80)))+'px'}
const spot=e=>[Math.round(e.offsetLeft/q('newsList').clientWidth*PW),Math.round(e.offsetTop/scale())];
const paperMode=()=>document.body.classList.toggle('paper-mode',location.hash==='#news');
addEventListener('hashchange',paperMode);paperMode();
addEventListener('resize',arrange);addEventListener('hashchange',()=>setTimeout(arrange));

// перетаскивание за шапку поста
function drag(node,grip,drop){
  grip.classList.add('grip');
  grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);
    const box=q('newsList'),r=node.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
    let moved=false;node.classList.add('lift');
    grip.onpointermove=ev=>{const b=box.getBoundingClientRect();moved=true;
      const x=Math.max(0,Math.min(ev.clientX-b.left-dx,b.width-r.width))/Z,y=Math.max(0,ev.clientY-b.top-dy)/Z;
      node.style.left=x+'px';node.style.top=y+'px';[node.dataset.x,node.dataset.y]=spot(node);
      if(y+r.height/Z+80>box.offsetHeight)box.style.height=y+r.height/Z+200+'px';
      if(ev.clientY>innerHeight-60)scrollBy(0,18);else if(ev.clientY<90)scrollBy(0,-18)};
    grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=grip.onpointerup=null;node.classList.remove('lift');if(moved)drop(+node.dataset.x,+node.dataset.y)}}}

// переворот листа
let turning=false;
function sheet(paper){const r=paper.getBoundingClientRect(),c=paper.cloneNode(true),box=el('div','','leaf');
  c.querySelectorAll('.r').forEach(e=>e.classList.remove('r','show'));
  Object.assign(box.style,{left:r.left/Z+'px',top:r.top/Z+'px',width:r.width/Z+'px',height:Math.max(0,Math.min(r.height,innerHeight-r.top))/Z+'px'});
  box.append(c);return box}
function curl(box,from,to){const page=box.firstChild,fold=el('div','','fold'),W=box.offsetWidth;box.append(fold);
  return new Promise(done=>{let start;const step=now=>{start??=now;const k=Math.min(1,(now-start)/900),e=k<.5?4*k*k*k:1-Math.pow(2-2*k,3)/2,
      t=from+(to-from)*e,lean=Math.sin(Math.PI*t)*W*.14,x=W*(1-t),a=x+lean,b=x-lean,d=Math.sin(Math.PI*t)*Math.min(240,W*.3);
    page.style.clipPath=`polygon(0 0,${a}px 0,${b}px 100%,0 100%)`;
    fold.style.clipPath=`polygon(${a-d}px 0,${a}px 0,${b}px 100%,${b-d*.7}px 100%)`;
    fold.style.background=`linear-gradient(90deg,#b8965a ${x-d}px,#fff3d4 ${x-d*.55}px,#e2c588 ${x-d*.15}px,#8a6a38 ${x}px)`;
    k<1?requestAnimationFrame(step):done()};requestAnimationFrame(step)})}
async function turnTo(to){
  if(turning)return;turning=true;
  const paper=q('newsList').closest('.paper'),forward=cur===null||to>cur,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let old,next;
  try{
    paper.scrollIntoView({behavior:'instant'});
    if(!still){old=sheet(paper);paper.parentElement.append(old)}
    cur=to;turned=true;await feed();
    if(still)return;
    await new Promise(r=>setTimeout(r,120));
    if(forward)await curl(old,0,1);
    else{next=sheet(paper);paper.parentElement.append(next);await curl(next,1,0)}
  }finally{old?.remove();next?.remove();turning=false}}

async function saveSpot(id,x,y){
  const n=(await run(db.from('news').select('*'))).find(v=>v.id===id);
  if(!n){toast('Этот пост уже удалён');return feed()}
  const m=n.body.match(META)||[];
  const done=await run(db.from('news').update({body:head(m,+m[3]||1,cur+1,x,y)+n.body.replace(META,'')}).eq('id',id).select());
  if(!done.length){toast('Сервер не разрешил переместить этот пост');feed()}}

async function feed(){
  const get=t=>run(db.from(t).select('*,profiles(nick,avatar,role)'));
  const [news,pics,likes,talk]=await Promise.all([get('news'),get('gallery'),run(db.from('reactions').select()),get('comments')]);
  const del=f=>btn('Удалить',async()=>{if(!confirm('Удалить?'))return;await f();load()});
  const mine=id=>likes.filter(x=>x.target===id),said=id=>talk.filter(x=>x.target===id);
  const posts=news.filter(n=>n.title!==MARK&&n.status!=='draft').sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  const count=Math.max(1+news.filter(n=>n.title===MARK).length,...posts.map(n=>pageOf(n)+1));
  if(pending)cur=Math.min(pending.page??count-1,count-1);
  else if(!turned||cur===null||cur>=count)cur=count-1;
  if(pending)turned=true;
  const card=n=>{const a=el('article','','post'),body=dress(a,n.body||'',false);
    a.append(byline(n.profiles,n.created_at),el('h2',n.title));
    if(n.cover)a.append(img(pub(n.cover),'cover'));a.append(fmt(body));
    if(n.status==='draft')a.prepend(el('p','ЧЕРНОВИК · видишь только ты','mid'));
    else a.append(social('news:'+n.id,mine('news:'+n.id),said('news:'+n.id)));
    const own=me&&n.author===me.id;
    if(rank()>=2)a.append(btn('Изменить',()=>{pending=null;edit(n)}));
    if(own||rank()>=2)a.append(del(()=>run(db.from('news').delete().eq('id',n.id))));return a};
  const cells=posts.filter(n=>pageOf(n)===cur&&n.id!==pending?.id).map(n=>{
    const a=card(n),m=(n.body||'').match(META)||[];
    if(m[6]){a.dataset.x=m[5];a.dataset.y=m[6]}
    return a});
  if(pending){const g=el('article','','post chosen');dress(g,meta(pending.f),false);
    g.append(el('p',pending.locked?'Пост уже закреплён и останется на месте':'✥ Тяни меня','mid'),el('h2',pending.f.head.value),fmt(pending.f.body.value));
    if(pending.x!==null){g.dataset.x=pending.x;g.dataset.y=pending.y}
    if(!pending.locked)drag(g,g,(x,y)=>{pending.x=x;pending.y=y;arrange();[pending.x,pending.y]=spot(g).map(Number);if(!pending.full){g.dataset.x=pending.x;g.dataset.y=pending.y}});pending.node=g;cells.push(g)}
  q('newsList').replaceChildren(...cells);
  watch?.disconnect();watch=new ResizeObserver(()=>requestAnimationFrame(arrange));cells.forEach(c=>watch.observe(c));arrange();

  const nav=el('div','','turn');
  const go=(label,to)=>{const k=btn(label,()=>turnTo(to));k.disabled=!!pending||to<0||to>=count;return k};
  

  if(pending)nav.append(el('p',pending.locked?'Жми «Закрепить», чтобы сохранить':'Выбери место и жми «Закрепить». Потом передвинуть пост будет нельзя!'),Object.assign(btn('Закрепить',pinPost),{id:'pin'}),
    btn('Вернуться к тексту',()=>{const f=pending.f;pending=null;f.hidden=false;feed()}));
  
  if(pending){const no=el('div','','turn');no.id='full';no.hidden=true;
    no.append(el('p','⛔ Нет места на этой газете. Некуда поставить пост.'),btn('Положить в новую газету',async()=>{
      await run(db.from('news').insert({title:MARK,body:MARK,status:'published'}));pending.page=count;pending.x=pending.y=null;await feed()}));
    nav.append(no)}
  q('turn').replaceChildren(nav);arrange();
  // листание и новая газета внизу
  const low=el('div','','turn');
  low.append(go('← Старая газета',cur-1),el('b',`${cur+1} из ${count}`),go('Новее →',cur+1));
  if(rank()>=2){const fresh=btn('Новая газета',async()=>{fresh.disabled=true;
      await run(db.from('news').insert({title:MARK,body:MARK,status:'published'}));await turnTo(count)});
    // пока последняя газета пустая, ещё одну не создаём
    fresh.disabled=!!pending||!posts.some(n=>pageOf(n)===count-1);low.append(fresh)}
  q('bottom').replaceChildren(low);

  const extra=news.filter(n=>n.status==='draft'&&n.title!==MARK).map(card);
  for(const n of pics){const a=el('article','','post');a.append(byline(n.profiles,n.created_at),el('h2',n.title));
    const f=(await db.storage.from('gallery').createSignedUrl(n.path,3600)).data||{signedUrl:''};
    const m=el(n.path.endsWith('.mp4')?'video':'img','','cover');m.src=f.signedUrl;m.controls=true;a.append(m);
    if(n.status==='pending')a.append(el('p','На модерации'));
    if(rank()>=2){
      if(n.status==='pending')a.append(btn('Одобрить',async()=>{await run(db.from('gallery').update({status:'approved'}).eq('id',n.id));load()}));
      a.append(del(async()=>{await run(db.storage.from('gallery').remove([n.path]));await run(db.from('gallery').delete().eq('id',n.id))}))}
    a.append(social('gallery:'+n.id,mine('gallery:'+n.id),said('gallery:'+n.id)));extra.push(a)}
  q('extra').replaceChildren(...extra);
  q('issue').textContent=`Proxystrovie, ${new Date().toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',weekday:'long',day:'numeric',month:'long',year:'numeric'})} · Выпуск № ${cur+1} · Цена: бесценно`}

async function pinPost(){
  const p=pending;if(!p||p.busy)return;arrange();if(p.full)return toast('Нет места на этой газете.');p.busy=true;
  try{
    const f=p.f,c=f.cover.files[0],n=p.node;
    const m=[0,f.frame.value,f.font.value];
    // у чужого поста место сохраняется буква в букву
    const first=p.locked&&f.dataset.place?`{{${f.frame.value},${f.font.value},${f.wide.value},${f.dataset.place}}}\n`:p.locked?meta(f):head(m,f.wide.value,cur+1,...spot(n));
    const row={title:f.head.value,body:first+f.body.value,status:'published',cover:c?await put('media',c):(p.id&&f.dataset.cover)||null};
    await run(p.id?db.from('news').update(row).eq('id',p.id):db.from('news').insert(row));
    pending=null;delete f.dataset.id;f.reset();await feed();
  }finally{p.busy=false}}

// паспорт
const cv=q('pp'),x=cv.getContext('2d');
function poly(c,p){x.fillStyle=c;x.beginPath();p.forEach(v=>x.lineTo(...v));x.fill()}
function star(cx,cy,r){poly('#fff',[...Array(10)].map((_,i)=>{const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.42:r;return[cx+d*Math.cos(a),cy+d*Math.sin(a)]}))}
function draw(face){
  let h=0;for(const c of me.id)h=(h*31+c.charCodeAt(0))%1000000;
  poly('#111',[[0,0],[900,0],[900,560],[0,560]]);
  poly('#666',[[560,560],[900,330],[900,440],[720,560]]);poly('#a40507',[[720,560],[900,440],[900,560]]);
  x.fillStyle='#a40507';x.fillRect(0,0,900,110);star(70,57,42);
  x.fillStyle='#fff';x.font="34px 'Russo One',Arial";x.fillText('ПАСПОРТ ПРОКСИСТРОВЬЯ',135,70);
  if(face){const m=Math.min(face.width,face.height);x.drawImage(face,(face.width-m)/2,(face.height-m)/2,m,m,45,160,260,260)}
  else{x.fillStyle='#222';x.fillRect(45,160,260,260);star(175,295,100)}
  [['Ник',me.nick],['Статус',R[me.role]],['Номер','PX-'+String(h).padStart(6,'0')],['Император','Прокси']].forEach(([k,v],i)=>{
    x.fillStyle='#999';x.font="20px 'Exo 2',Arial";x.fillText(k,345,180+i*80);
    x.fillStyle='#fff';x.font="32px 'Russo One',Arial";x.fillText(v,345,218+i*80,500)})}
function passport(){draw();if(!me.avatar)return;const i=new Image();i.crossOrigin='anonymous';i.onload=()=>draw(i);i.src=pub(me.avatar)}

async function load(){
  if(!db){for(const i of ['status','newsList'])q(i).textContent='Сервер ещё не подключён.';return}
  user=(await db.auth.getSession()).data.session?.user||null;
  me=null;
  if(user){const{data,error}=await db.from('profiles').select().eq('id',user.id).maybeSingle();
    // при сбое связи не предлагаем регистрироваться заново
    if(error){toast(explainError(error));return}
    me=data}
  q('status').textContent=me?'':user?'Придумай ник и пароль':'Ты не вошёл';
  q('login').hidden=!!user;q('reg').hidden=!user||!!me;q('out').hidden=!user;q('pasp').hidden=!me;
  if(me)passport();
  q('roles').hidden=rank()<3;
  q('newUpload').hidden=!me;q('newNews').hidden=rank()<2;
  [...q('role').options].forEach(o=>o.hidden=o.disabled=+o.value>=rank());
  feed();applications();
  if(user&&!me)location.hash='account'}

// редактор постов
const pick=(label,name,opts)=>{const l=el('label',label+' '),o=el('select');o.name=name;for(const[v,t]of opts){const x=el('option',t);x.value=v;o.append(x)}l.append(o);return l};
const meta=f=>`{{${f.frame.value},${f.font.value},${f.wide.value}}}\n`;
const KINDS=[['','Обычный'],['## ','Подзаголовок'],['!! ','Крупно'],[':: ','По центру'],['[] ','В рамке'],['> ','Цитата'],['- ','Список']];
function line(t,text){const d=el('div');d.dataset.t=t;
  if(t==='---'||t==='***'){d.contentEditable='false';return d}
  inline(d,text);if(!d.textContent)d.replaceChildren(el('br'));return d}
function toLines(text){return text.split('\n').map(l=>{if(l==='---'||l==='***')return line(l,'');
  const k=KINDS.find(k=>k[0]&&l.startsWith(k[0]));return line(k?k[0]:'',k?l.slice(k[0].length):l)})}
function toText(root){const out=[];let parts=[];
  const flush=t=>{let s='';for(const[m,v]of parts){const[,a,mid,z]=v.match(/^(\s*)([\s\S]*?)(\s*)$/);s+=m&&mid?a+m+mid+m+z:v}out.push(t+s);parts=[]};
  const walk=(n,m,t)=>{if(n.nodeType===3){const v=n.data.replace(/\n/g,' '),last=parts.at(-1);if(last&&last[0]===m)last[1]+=v;else parts.push([m,v]);return}
    if(n.nodeName==='BR'){if(n.nextSibling)flush(t);return}
    const st=n.style||{},g=n.nodeName,mk=g==='MARK'||m==='=='?'==':g==='B'||g==='STRONG'||+st.fontWeight>500||st.fontWeight==='bold'||m==='**'?'**':g==='I'||g==='EM'||st.fontStyle==='italic'?'*':m;
    n.childNodes.forEach(c=>walk(c,mk,t))};
  for(const n of root.childNodes){const t=n.dataset?.t||'';
    if(t==='---'||t==='***'){if(parts.length)flush('');out.push(t);continue}
    if(n.nodeName==='DIV'||n.nodeName==='P'){if(parts.length)flush('');walk(n,'',t);flush(t)}else walk(n,'','')}
  if(parts.length)flush('');return out.join('\n')}
function editor(form){
  const area=form.querySelector('textarea'),wrap=el('div','','write'),tools=el('div','','tools'),opts=el('div','','bar'),
    view=el('div','','paper preview'),card=el('article','','post'),title=el('h2'),box=el('div','','text');
  area.required=false;area.hidden=true;box.contentEditable='true';box.setAttribute('aria-label','Текст поста');
  const sync=()=>area.value=toText(box);
  const paint=()=>{card.className='post';dress(card,meta(form),false);title.textContent=form.head.value||'Заголовок'};
  const fill=()=>{box.replaceChildren(...toLines(area.value));paint()};
  const current=()=>{let n=getSelection().anchorNode;if(!n||!box.contains(n)||n===box)return null;while(n.parentNode!==box)n=n.parentNode;
    if(n.nodeType===3){const d=el('div');n.replaceWith(d);d.append(n);n=d}return n};
  const tool=(label,f,cls)=>{const k=el('button',label,cls);k.type='button';k.onmousedown=e=>e.preventDefault();
    k.onclick=()=>{if(!box.contains(getSelection().anchorNode)){box.focus();getSelection().selectAllChildren(box);getSelection().collapseToEnd()}f();sync()};tools.append(k)};
  tool('Жирный',()=>document.execCommand('bold'),'b');
  tool('Курсив',()=>document.execCommand('italic'),'i');
  tool('Маркер',()=>{const s=getSelection();if(s.isCollapsed)return toast('Сначала выдели слово, потом нажми «Маркер».');
    const r=s.getRangeAt(0),up=(r.startContainer.parentElement).closest('mark');
    if(up){up.replaceWith(...up.childNodes);return}
    const m=el('mark');m.textContent=r.toString();r.deleteContents();r.insertNode(m)},'m');
  tools.append(el('i','','gap'));
  for(const[t,label]of KINDS)tool(label,()=>{const l=current();if(l)l.dataset.t=t});
  for(const[t,label]of[['---','— Черта —'],['***','❧ Узор']])tool(label,()=>{const l=current(),d=line(t,''),after=line('','');l?l.after(d):box.append(d);d.after(after);getSelection().collapse(after,0)});
  opts.append(pick('Рамка','frame',[['thin','Тонкая'],['double','Двойная'],['bold','Жирная'],['dash','Пунктир'],['ornament','Узорная'],['dark','Чёрная']]),
    pick('Шрифт заголовка','font',[['serif','Классика'],['poster','Афиша'],['old','Старинный'],['italic','Курсивный']]),
    pick('Ширина','wide',[['1','Колонка'],['2','Две колонки'],['3','Вся полоса']]));
  box.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});
  box.addEventListener('keyup',e=>{if(e.key==='Enter'&&!e.shiftKey){const l=current();if(l&&l.dataset.t!=='- ')l.dataset.t='';sync()}});
  card.append(title,box);view.append(card);wrap.append(tools,view);area.before(opts);area.after(wrap);
  form.oninput=e=>{if(e.target===box){sync()}else if(e.target===form)fill();else paint()};
  form.onreset=()=>setTimeout(fill);
  form.addEventListener('submit',e=>{sync();if(!area.value.trim()){e.preventDefault();e.stopImmediatePropagation();toast('Напиши текст поста.')}});
  fill()}

const on=(id,f)=>q(id).onsubmit=async e=>{
  e.preventDefault();
  if(!db){toast('Сервис авторизации не подключён. Сообщи администратору.');return}
  const form=e.target,b=e.submitter||form.querySelector('button:not([type=button])');
  if(b)b.disabled=true;
  try{
    await f(form,e.submitter);
    form.reset();
    if(form.dataset.pop)form.hidden=true;
    await load();
  }catch(error){
    toast(explainError(error));
  }finally{
    if(b)b.disabled=false;
  }
};
for(const[b,f]of[['newNews','newsForm'],['newUpload','upload']])q(b).onclick=()=>q(f).hidden=!q(f).hidden;
q('google').onclick=async()=>{if(!db)return toast('Сервис авторизации не подключён.');
  const{error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
  if(error)toast(explainError(error))};
// если Google вернул ошибку, показываем её
const back=new URLSearchParams(location.search||location.hash.slice(1));
if(back.get('error_description'))toast('Вход не удался: '+back.get('error_description'));
q('out').onclick=async()=>{await db.auth.signOut();load()};
q('dl').onclick=()=>{const a=document.createElement('a');a.download='passport.png';a.href=cv.toDataURL();a.click()};
q('avaFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;
  await run(db.rpc('set_avatar',{p:await put('media',file)}));e.target.value='';load()};
on('pass',f=>run(db.auth.signInWithPassword({email:f.email.value,password:f.password.value})));
on('reg',async f=>{
  const nick=f.nick.value.trim();
  if(!nick){toast('Введи ник.');f.nick.focus();throw new Error('Пустой ник')}
  if(!f.password.value){toast('Введи пароль.');f.password.focus();throw new Error('Пустой пароль')}
  // same_password: пароль уже сохранён с прошлой попытки (например, ник был занят)
  const{error}=await db.auth.updateUser({password:f.password.value});
  if(error&&error.code!=='same_password'&&!/should be different/i.test(error.message))throw error;
  await run(db.rpc('claim_nick',{n:nick}));
  toast('Регистрация завершена! Профиль создан.');
});
on('roles',f=>run(db.rpc('set_role',{target:f.nick.value,new_role:+f.role.value})));
editor(q('newsForm'));
q('newsForm').onsubmit=async e=>{e.preventDefault();if(!db)return;const f=e.target,id=f.dataset.id;
  if(e.submitter?.value==='draft'){const c=f.cover.files[0];
    const row={title:f.head.value,body:meta(f)+f.body.value,status:'draft',cover:c?await put('media',c):(id&&f.dataset.cover)||null};
    await run(id?db.from('news').update(row).eq('id',id):db.from('news').insert(row));delete f.dataset.id;f.reset();f.hidden=true;return load()}
  const old=id&&f.dataset.x;
  pending={f,id,x:old?+f.dataset.x:null,y:old?+f.dataset.y:null,page:id&&f.dataset.page?+f.dataset.page-1:null,
    locked:!!id&&(f.dataset.author!==me.id||!!old)};f.hidden=true;cur=null;await feed();q('turn').scrollIntoView()};
q('newNews').textContent='✏️ Написать в газету';q('newUpload').textContent='🖼 Выложить фото или видео';
{const f=q('newsForm'),area=f.body,step=(at,t)=>at.before(el('b',t,'step'));
f.prepend(el('p','Заполни заголовок и текст, потом нажми «Дальше». Всё остальное по желанию.','step'));
step(f.head,'1. Заголовок');step(area,'3. Текст');
step(f.cover.closest('p'),'2. Картинка (если нужна)');
const d=el('details'),tools=[...f.querySelectorAll('.bar')];
d.append(el('summary','🎨 Рамка, шрифт и ширина (необязательно)'),...tools);f.querySelector('.write').after(d);
f.querySelector('[value=pub]').textContent='Дальше: выбрать место →';
f.querySelector('[value=draft]').textContent='Сохранить на потом';
for(const[b,id]of[['newNews','newsForm'],['newUpload','upload']])q(b).addEventListener('click',()=>{if(!q(id).hidden)q(id).scrollIntoView({behavior:'smooth'})});}
q('newsList').after(el('div'));q('newsList').nextSibling.id='bottom';
q('newsList').before(el('div'));q('newsList').previousSibling.id='turn';
q('newsList').closest('.paper').after(el('div'));q('newsList').closest('.paper').nextSibling.id='extra';q('extra').className='paper';
q('cancel').addEventListener('click',()=>{pending=null;if(db)feed()});
q('newNews').addEventListener('click',()=>{if(pending){pending=null;feed()}});
document.head.append(el('style',`
body.paper-mode{background:#e8cf97;padding-bottom:0}
body.paper-mode #bg{display:none}
#news section{max-width:none;padding:0;background:#e8cf97}#news section>p{margin:0;padding:6px;background:#e8cf97}
#news .paper{margin:0;padding:10px 6px;box-shadow:none;overflow:hidden}
#news .paper:not(#extra):not(.preview){min-height:100vh}
#news section>form{background:#0b0b0c;padding:14px;margin:0}
#newsList{display:block;position:relative;width:100%}
#newsList .post{position:absolute;box-sizing:border-box;width:393px;transform-origin:0 0}
.size{width:100%;text-align:center;font-size:15px}.size input{vertical-align:middle;width:min(260px,60%);accent-color:#a40507}
.paper .mast h1{font-size:clamp(26px,5vw,68px)}
#newsList .post .text{font-size:14px}#newsList .post h2{font-size:24px}#newsList .post.w-2 h2{font-size:28px}#newsList .post.w-3 h2{font-size:34px}
.turn{font-size:16px}.turn .btn{font-size:15px;padding:6px 14px}
#newsList .post:not(.f-dark){background:#f2dfb0}#newsList .f-dark{background:#21170b}#newsList .post.w-2{width:796px}#newsList .post.w-3{width:1200px}
.paper .cover{height:auto!important;max-height:none!important;object-fit:contain!important}
.grip{cursor:grab;touch-action:none;user-select:none}
#newsList .lift{z-index:5;box-shadow:0 8px 24px #0008;background:#f4e2b5}
#newsList .f-dark.lift{background:#21170b}
.paper .post.chosen{outline:4px solid #a40507;background:#f4e2b5;z-index:4}
.paper .post.chosen.f-dark{background:#21170b}
.turn{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;margin:10px 0}
.turn p{width:100%;text-align:center;margin:0}.turn .btn{color:#fff}.turn .btn:disabled{opacity:.35;cursor:default}
#extra{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:10px}#extra:empty{display:none}
`));
on('apply',f=>run(db.from('applications').insert({role:+f.role.value,reason:f.reason.value.trim()})));
q('cancel').onclick=()=>{const f=q('newsForm');delete f.dataset.id;f.reset();f.hidden=true};
q('newNews').addEventListener('click',()=>{const f=q('newsForm');if(f.dataset.id){delete f.dataset.id;f.reset();f.hidden=false}});
on('upload',async f=>{await run(db.from('gallery').insert({path:await put('gallery',f.file.files[0]),title:f.head.value}));alert('Отправлено на модерацию')});
load();
const seen=new IntersectionObserver(l=>l.forEach(e=>e.target.classList.toggle('show',e.isIntersecting)));
const SEL='h1,h2,h3,p,small,figure,img,details,form,.card,.btn,.link';
function reveal(){document.querySelectorAll('.page').forEach(pg=>pg.querySelectorAll(SEL).forEach(e=>{
  if(e.dataset.rv||e.parentElement.closest('.card,details,figure,form,.social'))return;
  e.dataset.rv=1;e.classList.add('r');seen.observe(e)}));
  document.querySelectorAll('.era.r').forEach(e=>{e.classList.remove('r','show')})}
reveal();let queued=0;new MutationObserver(()=>{queued=queued||requestAnimationFrame(()=>{queued=0;reveal()})}).observe(document.body,{childList:true,subtree:true});

const nav=document.querySelector('nav'),burger=el('button','☰','burger');
burger.setAttribute('aria-label','Меню');burger.onclick=()=>nav.classList.toggle('open');
nav.querySelector('b').after(burger);
addEventListener('hashchange',()=>nav.classList.remove('open'));
nav.addEventListener('click',e=>{if(e.target.tagName==='A')nav.classList.remove('open')});

const bg=document.querySelector('video');
if(bg){bg.muted=true;
  const play=()=>bg.play().catch(()=>{});
  play();
  document.addEventListener('visibilitychange',()=>document.hidden?bg.pause():play());
  document.addEventListener('pointerdown',play,{once:true});}

document.head.append(el('style',`
.leaf{position:fixed;z-index:1;overflow:hidden;pointer-events:none}.leaf>.paper{position:absolute;inset:0 0 auto}.fold{position:absolute;inset:0;filter:drop-shadow(0 0 14px #0009)}
.tools{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0}.tools button{font:inherit;font-size:15px;min-height:40px;padding:4px 12px;background:#26262a;color:#fff;border:1px solid #a40507;cursor:pointer}
.tools button:hover{background:#a40507}.tools .b{font-weight:700}.tools .i{font-style:italic}.tools .m{text-decoration:underline 4px #a40507}.tools .gap{width:100%}
#newsForm .preview{max-width:640px;margin:8px auto}#newsForm .text{columns:auto!important;min-height:160px;outline:2px dashed #a4050766;padding:8px;cursor:text;text-align:left}
.write .text div{margin:0 0 6px;min-height:1.3em}.write [data-t="## "]{font:700 19px 'Old Standard TT',serif;text-align:center}
.write [data-t="!! "]{font:700 24px/1.15 'Oswald',sans-serif;text-align:center;text-transform:uppercase;border-block:3px double}
.write [data-t=":: "]{text-align:center}.write [data-t="[] "]{border:2px solid;padding:6px;text-align:center;font-weight:700}
.write [data-t="> "]{border-left:4px solid;padding-left:8px;font-style:italic}.write [data-t="- "]:before{content:"• "}
.write [data-t="---"]{border-top:1px solid;min-height:0}.write [data-t="***"]{text-align:center}.write [data-t="***"]:before{content:"❧ ✦ ☙"}
`));

// масштаб 90% для всех, без изменения
document.head.append(el('style','html{zoom:.9;touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%}#bottom{color:#21170b}'));
document.querySelector('meta[name=viewport]').content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no';
addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['Equal','Minus','NumpadAdd','NumpadSubtract','Digit0','Numpad0'].includes(e.code))e.preventDefault()});
addEventListener('gesturestart',e=>e.preventDefault());
// листание газет прямо над кнопкой создания поста
q('newNews').before(q('bottom'));

// крупнее текст в газете, чтобы легче читалось
document.head.append(el('style',`#newsList .post .text{font-size:18px;line-height:1.45;text-align:left}#newsList .post h2{font-size:28px}#newsList .post.w-2 h2{font-size:34px}#newsList .post.w-3 h2{font-size:42px}
#newsList .post .who{font-size:15px}#newsList .post .text .banner{font-size:28px}#newsList .post .text h3{font-size:22px}`));

// при каждом заходе в газету открывается самая новая
addEventListener('hashchange',()=>{if(location.hash==='#news'){turned=false;if(db&&!pending)feed()}});
