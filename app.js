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
  q('count').textContent=`Сегодня ${d.toLocaleDateString('ru-RU')}. Дней до основания Проксигорска: ${days}`}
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
const META=/^\{\{(\w*),(\w*),(\w*)(?:,(\d*),(\d*))?\}\}\n?/;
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

const COLS=3,CELLS=12,NEED=Math.ceil(CELLS*.6),MARK='__page__';
let cur=null,pending=null,moving=null,state={pages:1,used:[]};
const wOf=body=>+((body.match(META)||[])[3]||1);
const span=(s,w)=>[...Array(w)].map((_,i)=>s+i);
const fits=(used,s,w)=>s%COLS+w<=COLS&&s+w<=CELLS&&span(s,w).every(i=>!used[i]);
const room=(used,w)=>[...Array(CELLS).keys()].find(s=>fits(used,s,w));
function place(node,s,w){node.style.gridColumn=`${s%COLS+1} / span ${w}`;node.style.gridRow=String(Math.floor(s/COLS)+1);node.style.order=s;return node}
function layout(news){
  const posts=news.filter(n=>n.title!==MARK&&n.status!=='draft').sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  const pages=[],spots=[],later=[];
  const put1=(n,p,s)=>{const w=wOf(n.body||'');pages[p]??=[];span(s,w).forEach(i=>pages[p][i]=true);spots.push({n,p,s,w})};
  for(const n of posts){const m=(n.body||'').match(META)||[],p=+m[4]-1,s=+m[5];
    if(m[4]&&m[5]&&p>=0&&fits(pages[p]||[],s,wOf(n.body)))put1(n,p,s);else later.push(n)}
  for(const n of later){let p=0;while(room(pages[p]||[],wOf(n.body||''))===undefined)p++;put1(n,p,room(pages[p]||[],wOf(n.body||'')))}
  return{spots,pages,count:Math.max(1+news.filter(n=>n.title===MARK).length,pages.length)}}

async function feed(){
  const get=t=>run(db.from(t).select('*,profiles(nick,avatar,role)'));
  const [news,pics,likes,talk]=await Promise.all([get('news'),get('gallery'),run(db.from('reactions').select()),get('comments')]);
  const del=f=>btn('Удалить',async()=>{if(!confirm('Удалить?'))return;await f();load()});
  const mine=id=>likes.filter(x=>x.target===id),said=id=>talk.filter(x=>x.target===id);
  const {spots,pages,count}=layout(news);
  if(cur===null||cur>=count||pending)cur=count-1;
  const used=(pages[cur]||[]).slice();
  const skip=pending?.id||moving?.id;
  if(skip)for(const o of spots)if(o.n.id===skip&&o.p===cur)span(o.s,o.w).forEach(i=>used[i]=false);
  state={pages:count,used};
  const card=n=>{const a=el('article','','post'),body=dress(a,n.body||'',false);
    a.append(byline(n.profiles,n.created_at),el('h2',n.title));
    if(n.cover)a.append(img(pub(n.cover),'cover'));a.append(fmt(body));
    if(n.status==='draft')a.prepend(el('p','ЧЕРНОВИК · видишь только ты','mid'));
    else a.append(social('news:'+n.id,mine('news:'+n.id),said('news:'+n.id)));
    const own=me&&n.author===me.id;
    if((own&&rank()>=1)||rank()>=2){a.append(btn('Изменить',()=>{stopPick();edit(n)}));
      if(n.status!=='draft')a.append(btn('Переместить',()=>{stopPick();q('newsForm').hidden=true;moving={id:n.id,title:n.title,w:wOf(n.body||'')};feed()}))}
    if(own||rank()>=2)a.append(del(()=>run(db.from('news').delete().eq('id',n.id))));return a};
  const cells=spots.filter(o=>o.p===cur&&o.n.id!==skip).map(o=>place(card(o.n),o.s,o.w));
  const taken=used.slice();
  if(pending){const w=pending.w,s=pending.slot;
    if(s!==null&&fits(used,s,w)){const g=el('article','','post chosen');dress(g,meta(pending.f),false);g.append(el('h2',pending.f.head.value),fmt(pending.f.body.value));cells.push(place(g,s,w));span(s,w).forEach(i=>taken[i]=true)}
    else pending.slot=null}
  for(let i=0;i<CELLS;i++)if(!taken[i]){
    const w=moving?.w||pending?.w,ok=w&&fits(used,i,w);
    const c=el('div','','slot'+(ok?' free':''));if(ok){c.append(el('span','Поставить сюда'));c.onclick=()=>{if(moving)return movePost(i);pending.slot=i;feed()}}
    cells.push(place(c,i,1))}
  q('newsList').replaceChildren(...cells);
    const nav=el('div','','turn');
  const go=(label,to)=>{const k=btn(label,()=>{cur=to;feed()});k.disabled=!!pending||to<0||to>=count;return k};
  nav.append(go('← Назад',cur-1),el('b',`Страница ${cur+1} из ${count}`),go('Вперёд →',cur+1));
  const last=(pages[count-1]||[]),filled=last.filter(Boolean).length;
  const full=filled>=NEED||(pending&&room(used,pending.w)===undefined);
  if(rank()>=1&&cur===count-1&&full)nav.append(btn('Создать новую страницу',async()=>{
    await run(db.from('news').insert({title:MARK,body:MARK,status:'published'}));cur=null;if(pending)pending.slot=null;await feed()}));
  if(pending){
    const pin=btn('Закрепить',pinPost);pin.disabled=pending.slot===null;
    nav.append(el('p',pending.slot!==null?'Жми «Закрепить»':room(used,pending.w)===undefined?'Здесь нет места такой ширины. Нужна новая страница.':'Выбери место на странице'),pin,
      btn('Вернуться к тексту',()=>{const f=pending.f;stopPick();f.hidden=false;feed()}))}
  if(moving)nav.append(el('p',`Переносишь «${moving.title}»: нажми «Поставить сюда». Страницы можно листать.`),
    btn('Отменить перенос',()=>{moving=null;feed()}));
  q('turn').replaceChildren(nav);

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
  q('issue').textContent=`Проксигорск, ${new Date().toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',weekday:'long',day:'numeric',month:'long',year:'numeric'})} · Выпуск № ${cur+1} · Цена: бесценно`}

function stopPick(){pending=null;moving=null}
async function movePost(slot){
  const m=moving;if(!m||m.busy)return;m.busy=true;
  try{
    const news=await run(db.from('news').select('*')),n=news.find(x=>x.id===m.id);
    if(!n){moving=null;toast('Этот пост уже удалён');return feed()}
    const w=wOf(n.body||'');
    const busy=layout(news).spots.some(o=>o.p===cur&&o.n.id!==m.id&&span(o.s,o.w).some(i=>span(slot,w).includes(i)));
    if(busy||slot%COLS+w>COLS){toast('Это место уже заняли, выбери другое');return feed()}
    const old=n.body.match(META)||[];
    const body=`{{${old[1]||'thin'},${old[2]||'serif'},${w},${cur+1},${slot}}}\n`+n.body.replace(META,'');
    const done=await run(db.from('news').update({body}).eq('id',m.id).select());
    if(!done.length)toast('Сервер не разрешил переместить этот пост');
    moving=null;await feed();
  }finally{m.busy=false}}
async function pinPost(){
  const p=pending;if(!p||p.slot===null||p.busy)return;p.busy=true;
  try{
    const l=layout(await run(db.from('news').select('*')));
    const busy=l.spots.some(o=>o.p===cur&&o.n.id!==p.id&&span(o.s,o.w).some(i=>span(p.slot,p.w).includes(i)));
    if(busy){toast('Это место уже заняли, выбери другое');p.slot=null;await feed();return}
    const f=p.f,c=f.cover.files[0];
    const row={title:f.head.value,body:`{{${f.frame.value},${f.font.value},${f.wide.value},${cur+1},${p.slot}}}\n`+f.body.value,status:'published',cover:c?await put('media',c):(p.id&&f.dataset.cover)||null};
    await run(p.id?db.from('news').update(row).eq('id',p.id):db.from('news').insert(row));
    stopPick();delete f.dataset.id;f.reset();await feed();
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
  me=user?(await db.from('profiles').select().eq('id',user.id).maybeSingle()).data:null;
  q('status').textContent=me?'':user?'Придумай ник и пароль':'Ты не вошёл';
  q('login').hidden=!!user;q('reg').hidden=!user||!!me;q('out').hidden=!user;q('pasp').hidden=!me;
  if(me)passport();
  q('roles').hidden=rank()<3;
  q('newUpload').hidden=!me;q('newNews').hidden=rank()<1;
  [...q('role').options].forEach(o=>o.hidden=o.disabled=+o.value>=rank());
  feed();applications();
  if(user&&!me)location.hash='account'}

// редактор постов
const pick=(label,name,opts)=>{const l=el('label',label+' '),o=el('select');o.name=name;for(const[v,t]of opts){const x=el('option',t);x.value=v;o.append(x)}l.append(o);return l};
const meta=f=>`{{${f.frame.value},${f.font.value},${f.wide.value}}}\n`;
function editor(form){
  const area=form.querySelector('textarea'),view=el('div','','paper preview'),bar=el('div','','bar'),opts=el('div','','bar');
  const show=()=>{const a=el('article','','post');dress(a,meta(form),false);
    a.append(el('h2',form.head.value||'Заголовок'),fmt(area.value));view.replaceChildren(a)};
  opts.append(pick('Рамка','frame',[['thin','Тонкая'],['double','Двойная'],['bold','Жирная'],['dash','Пунктир'],['ornament','Узорная'],['dark','Чёрная']]),
    pick('Шрифт заголовка','font',[['serif','Классика'],['poster','Афиша'],['old','Старинный'],['italic','Курсивный']]),
    pick('Ширина','wide',[['1','Колонка'],['2','Две колонки'],['3','Вся полоса']]));
  for(const[label,a,b]of[['Жирный','**','**'],['Курсив','*','*'],['Выделить','==','=='],['Крупная строка','\n!! ',''],['Подзаголовок','\n## ',''],['По центру','\n:: ',''],['Объявление в рамке','\n[] ',''],['Цитата','\n> ',''],['Список','\n- ',''],['Черта','\n---\n',''],['Узор','\n***\n','']]){
    const k=btn(label,()=>{const s=area.selectionStart,e=area.selectionEnd;area.setRangeText(a+area.value.slice(s,e)+b,s,e);
      area.focus();area.selectionStart=s+a.length;area.selectionEnd=e+a.length;show()});k.type='button';bar.append(k)}
  area.before(opts,bar);area.after(el('p','Так будет в газете:'),view);
  form.oninput=show;form.onreset=()=>setTimeout(show);show()}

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
q('google').onclick=()=>db&&db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
q('out').onclick=async()=>{await db.auth.signOut();load()};
q('dl').onclick=()=>{const a=document.createElement('a');a.download='passport.png';a.href=cv.toDataURL();a.click()};
q('avaFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;
  await run(db.rpc('set_avatar',{p:await put('media',file)}));e.target.value='';load()};
on('pass',f=>run(db.auth.signInWithPassword({email:f.email.value,password:f.password.value})));
on('reg',async f=>{
  const nick=f.nick.value.trim();
  if(!nick){toast('Введи ник.');f.nick.focus();throw new Error('Пустой ник')}
  if(!f.password.value){toast('Введи пароль.');f.password.focus();throw new Error('Пустой пароль')}
  await run(db.auth.updateUser({password:f.password.value}));
  await run(db.rpc('claim_nick',{n:nick}));
  toast('Регистрация завершена! Профиль создан.');
});
on('roles',f=>run(db.rpc('set_role',{target:f.nick.value,new_role:+f.role.value})));
editor(q('newsForm'));
q('newsForm').onsubmit=async e=>{e.preventDefault();if(!db)return;const f=e.target,id=f.dataset.id;
  if(e.submitter?.value==='draft'){const c=f.cover.files[0];
    const row={title:f.head.value,body:meta(f)+f.body.value,status:'draft',cover:c?await put('media',c):(id&&f.dataset.cover)||null};
    await run(id?db.from('news').update(row).eq('id',id):db.from('news').insert(row));delete f.dataset.id;f.reset();f.hidden=true;return load()}
  pending={f,id,w:+f.wide.value,slot:null};f.hidden=true;cur=null;await feed();q('turn').scrollIntoView()};
q('newsList').before(el('div'));q('newsList').previousSibling.id='turn';
q('newsList').closest('.paper').after(el('div'));q('newsList').closest('.paper').nextSibling.id='extra';q('extra').className='paper';
q('cancel').addEventListener('click',()=>{stopPick();if(db)feed()});
q('newNews').addEventListener('click',()=>{if(pending||moving){stopPick();feed()}});
document.head.append(el('style',`
#news .paper:not(#extra):not(.preview){min-height:100vh;box-sizing:border-box;display:flex;flex-direction:column}
#newsList{flex:1;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(4,minmax(20vh,auto));grid-auto-rows:auto;gap:10px;align-items:stretch}
#newsList .post{max-height:520px;overflow:auto}
.slot{border:1px dashed #7a623855;display:flex;align-items:center;justify-content:center}
.slot.free{border:3px dashed #a40507;cursor:pointer;font-weight:700}.slot.free:hover{background:#a4050722}
.paper .post.chosen{outline:4px solid #a40507}
.turn{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;margin:10px 0}
.turn p{width:100%;text-align:center;margin:0}.turn .btn{color:#fff}.turn .btn:disabled{opacity:.35;cursor:default}
#extra{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:10px}#extra:empty{display:none}
@media(max-width:760px){#newsList{grid-template-columns:1fr;grid-template-rows:none}#newsList>*{grid-column:1!important;grid-row:auto!important;min-height:70px}}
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
