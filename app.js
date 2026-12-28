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

// таймаут и повтор чтения при плохой связи
async function netFetch(url,o={}){const read=!o.method||o.method==='GET';
  for(let i=0;;i++){const c=new AbortController(),t=setTimeout(()=>c.abort(),read?12000:60000);
    try{return await fetch(url,{...o,signal:o.signal||c.signal})}
    catch(e){if(!read||i>=2)throw e;await new Promise(r=>setTimeout(r,800*(i+1)))}
    finally{clearTimeout(t)}}}
// одно сообщение внизу экрана вместо пачки окон
let toastTimer;
function toast(msg){let t=q('toast');if(!t){t=el('div');t.id='toast';t.setAttribute('role','alert');document.body.append(t)}
  t.textContent=/fetch|network|abort|load failed/i.test(msg)?'Нет связи с сервером. Проверь интернет, блокировщик или включи VPN и обнови страницу.':msg;
  t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,7000)}
addEventListener('unhandledrejection',e=>{e.preventDefault();toast(String(e.reason?.message||e.reason))});
const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const db=SB_URL&&window.supabase?supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce'},global:{fetch:netFetch}}):null;
let me=null,user=null;
const rank=()=>me?me.role:-1;
async function run(p){const{data,error}=await p;if(error){toast(error.message);throw error}return data}
const pub=p=>db.storage.from('media').getPublicUrl(p).data.publicUrl;
async function put(bucket,file){const path=`${user.id}/${uid()}.${file.type.split('/')[1]}`;
  await run(db.storage.from(bucket).upload(path,file));return path}
function img(src,cls){const i=el('img','',cls);i.loading='lazy';i.decoding='async';i.src=src;return i}

// оформление текста: только безопасные элементы, без innerHTML
function inline(node,t){for(const p of t.split(/(\*\*[^*]+\*\*|\*[^*]+\*|==[^=]+==)/)){
  const m=p.startsWith('**')?['b',2]:p.startsWith('==')?['mark',2]:p.startsWith('*')&&p.length>2?['i',1]:null;
  node.append(m?el(m[0],p.slice(m[1],-m[1])):p)}return node}
// оформление блока хранится первой строкой: {{рамка,шрифт,ширина}}
const META=/^\{\{(\w*),(\w*),(\w*)\}\}\n?/;
function dress(a,body,lead){const m=body.match(META)||[];a.classList.add('f-'+(m[1]||'thin'),'t-'+(m[2]||'serif'),'w-'+(m[3]||(lead?'3':'1')));return body.replace(META,'')}
// кладка блоков вплотную, как на газетной полосе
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

// реакции и комментарии под постом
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

// редактирование и черновики
function edit(n){const f=q('newsForm'),m=n.body.match(META)||[];f.reset();f.dataset.id=n.id;f.dataset.cover=n.cover||'';
  f.head.value=n.title;f.body.value=n.body.replace(META,'');f.frame.value=m[1]||'thin';f.font.value=m[2]||'serif';f.wide.value=m[3]||'1';
  f.hidden=false;f.dispatchEvent(new Event('input'));f.scrollIntoView()}

// заявки на должность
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

// одна лента: газета и галерея вместе, новое сверху
async function feed(){
  const get=t=>run(db.from(t).select('*,profiles(nick,avatar,role)'));
  const [news,pics,likes,talk]=await Promise.all([get('news'),get('gallery'),run(db.from('reactions').select()),get('comments')]);
  const del=f=>btn('Удалить',async()=>{if(!confirm('Удалить?'))return;await f();load()});
  const rows=[...news,...pics].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  const cards=await Promise.all(rows.map(async(n,i)=>{const a=el('article','','post');
    const body=dress(a,n.body||'',i===0);
    a.append(byline(n.profiles,n.created_at),el('h2',n.title));
    if(!n.path){if(n.cover)a.append(img(pub(n.cover),'cover'));a.append(fmt(body));
      if(n.status==='draft')a.prepend(el('p','ЧЕРНОВИК · видишь только ты','mid'));
      else a.append(social('news:'+n.id,likes.filter(x=>x.target==='news:'+n.id),talk.filter(x=>x.target==='news:'+n.id)));
      const own=me&&n.author===me.id;
      if((own&&rank()>=1)||rank()>=2)a.append(btn('Изменить',()=>edit(n)));
      if(own||rank()>=2)a.append(del(()=>run(db.from('news').delete().eq('id',n.id))));return a}
    const f=(await db.storage.from('gallery').createSignedUrl(n.path,3600)).data||{signedUrl:''};
    const m=el(n.path.endsWith('.mp4')?'video':'img','','cover');m.src=f.signedUrl;m.controls=true;a.append(m);
    if(n.status==='pending')a.append(el('p','На модерации'));
    if(rank()>=2){
      if(n.status==='pending')a.append(btn('Одобрить',async()=>{await run(db.from('gallery').update({status:'approved'}).eq('id',n.id));load()}));
      a.append(del(async()=>{await run(db.storage.from('gallery').remove([n.path]));await run(db.from('gallery').delete().eq('id',n.id))}))}
    a.append(social('gallery:'+n.id,likes.filter(x=>x.target==='gallery:'+n.id),talk.filter(x=>x.target==='gallery:'+n.id)));
    return a}));
  q('issue').textContent=`Проксигорск, ${new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · Выпуск № ${news.length||1} · Цена: бесценно`;
  q('newsList').replaceChildren(...(cards.length?cards:[el('p','Пока ничего нету.')]));
  fit.disconnect();q('newsList').querySelectorAll('.post').forEach(a=>fit.observe(a))}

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

const on=(id,f)=>q(id).onsubmit=async e=>{e.preventDefault();if(!db)return;const form=e.target,b=e.submitter||form.querySelector('button:not([type=button])');
  b.disabled=true;try{await f(form,e.submitter);form.reset();if(form.dataset.pop)form.hidden=true;await load()}finally{b.disabled=false}};
for(const[b,f]of[['newNews','newsForm'],['newUpload','upload']])q(b).onclick=()=>q(f).hidden=!q(f).hidden;
q('google').onclick=()=>db&&db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
q('out').onclick=async()=>{await db.auth.signOut();load()};
q('dl').onclick=()=>{const a=document.createElement('a');a.download='passport.png';a.href=cv.toDataURL();a.click()};
q('avaFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;
  await run(db.rpc('set_avatar',{p:await put('media',file)}));e.target.value='';load()};
on('pass',f=>run(db.auth.signInWithPassword({email:f.email.value,password:f.password.value})));
on('reg',async f=>{await run(db.auth.updateUser({password:f.password.value}));await run(db.rpc('claim_nick',{n:f.nick.value}))});
on('roles',f=>run(db.rpc('set_role',{target:f.nick.value,new_role:+f.role.value})));
editor(q('newsForm'));
on('newsForm',async(f,sub)=>{const c=f.cover.files[0],id=f.dataset.id;
  const row={title:f.head.value,body:meta(f)+f.body.value,status:sub?.value==='draft'?'draft':'published',cover:c?await put('media',c):(id&&f.dataset.cover)||null};
  await run(id?db.from('news').update(row).eq('id',id):db.from('news').insert(row));delete f.dataset.id});
on('apply',f=>run(db.from('applications').insert({role:+f.role.value,reason:f.reason.value.trim()})));
q('cancel').onclick=()=>{const f=q('newsForm');delete f.dataset.id;f.reset();f.hidden=true};
q('newNews').addEventListener('click',()=>{const f=q('newsForm');if(f.dataset.id){delete f.dataset.id;f.reset();f.hidden=false}});
on('upload',async f=>{await run(db.from('gallery').insert({path:await put('gallery',f.file.files[0]),title:f.head.value}));alert('Отправлено на модерацию')});
load();
// плавное появление всего текста при прокрутке, в том числе новых постов
const seen=new IntersectionObserver(l=>l.forEach(e=>e.target.classList.toggle('show',e.isIntersecting)));
const SEL='h1,h2,h3,p,small,figure,img,details,form,.card,.btn,.link';
function reveal(){document.querySelectorAll('.page').forEach(pg=>pg.querySelectorAll(SEL).forEach(e=>{
  if(e.dataset.rv||e.parentElement.closest('.card,details,figure,form,.social'))return;
  e.dataset.rv=1;e.classList.add('r');seen.observe(e)}));
  document.querySelectorAll('.era.r').forEach(e=>{e.classList.remove('r','show')})}
reveal();let queued=0;new MutationObserver(()=>{queued=queued||requestAnimationFrame(()=>{queued=0;reveal()})}).observe(document.body,{childList:true,subtree:true});

// меню-кнопка для телефона
const nav=document.querySelector('nav'),burger=el('button','☰','burger');
burger.setAttribute('aria-label','Меню');burger.onclick=()=>nav.classList.toggle('open');
nav.querySelector('b').after(burger);
addEventListener('hashchange',()=>nav.classList.remove('open'));
nav.addEventListener('click',e=>{if(e.target.tagName==='A')nav.classList.remove('open')});

// фон не крутится на телефонах, при экономии трафика и в скрытой вкладке
const bg=document.querySelector('video');
if(bg){const lite=matchMedia('(max-width:760px),(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData;
  if(lite){bg.autoplay=false;bg.pause()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)bg.pause();else if(!lite)bg.play().catch(()=>{})})}
