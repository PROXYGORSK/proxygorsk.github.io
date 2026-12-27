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

const db=SB_URL&&window.supabase?supabase.createClient(SB_URL,SB_KEY,{auth:{flowType:'pkce'}}):null;
let me=null,user=null;
const rank=()=>me?me.role:-1;
async function run(p){const{data,error}=await p;if(error){alert(error.message);throw error}return data}

async function posts(table,box,canDel){
  const rows=await run(db.from(table).select('*,profiles(nick)').order('created_at',{ascending:false}));
  q(box).replaceChildren(...rows.map(n=>{const a=el('article','','era');
    a.append(el('h3',n.title),el('p',n.body),el('small',`${n.profiles.nick}, ${new Date(n.created_at).toLocaleString('ru-RU')} `));
    if(rank()>=canDel)a.append(btn('Удалить',async()=>{await run(db.from(table).delete().eq('id',n.id));load()}));return a}));
  if(!rows.length)q(box).textContent='Пока пусто.'}

async function gallery(){
  const rows=await run(db.from('gallery').select('*,profiles(nick)').order('created_at',{ascending:false}));
  const cards=await Promise.all(rows.map(async g=>{
    const f=await run(db.storage.from('gallery').createSignedUrl(g.path,3600));
    const c=el('article','','card'),m=el(g.path.endsWith('.mp4')?'video':'img','','pic');m.src=f.signedUrl;m.controls=true;
    c.append(m,el('h3',g.title),el('p',g.profiles.nick+(g.status==='pending'?' · на модерации':'')));
    if(rank()>=2){
      if(g.status==='pending')c.append(btn('Одобрить',async()=>{await run(db.from('gallery').update({status:'approved'}).eq('id',g.id));load()}));
      c.append(btn('Удалить',async()=>{await run(db.storage.from('gallery').remove([g.path]));await run(db.from('gallery').delete().eq('id',g.id));load()}))}
    return c}));
  q('gal').replaceChildren(...cards)}

async function load(){
  if(!db){for(const i of ['status','gal','newsList'])q(i).textContent='Сервер ещё не подключён.';return}
  user=(await db.auth.getSession()).data.session?.user||null;
  me=user?(await db.from('profiles').select().eq('id',user.id).maybeSingle()).data:null;
  q('status').textContent=me?`${me.nick}: ${R[me.role]}`:user?'Придумай ник и пароль':'Ты не вошёл';
  q('login').hidden=!!user;q('reg').hidden=!user||!!me;q('out').hidden=!user;
  q('roles').hidden=rank()<3;q('upload').hidden=!me;q('newsForm').hidden=q('archForm').hidden=rank()<1;
  [...q('role').options].forEach(o=>o.hidden=o.disabled=+o.value>=rank());
  if(rank()>=1)posts('archive','archList',3);else q('archList').textContent='Доступ только советникам и выше.';
  posts('news','newsList',2);gallery();
  if(user&&!me)location.hash='account'}

const on=(id,f)=>q(id).onsubmit=async e=>{e.preventDefault();if(!db)return;await f(e.target);e.target.reset();load()};
q('google').onclick=()=>db&&db.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});
q('out').onclick=async()=>{await db.auth.signOut();load()};
on('pass',f=>run(db.auth.signInWithPassword({email:f.email.value,password:f.password.value})));
on('reg',async f=>{await run(db.auth.updateUser({password:f.password.value}));await run(db.rpc('claim_nick',{n:f.nick.value}))});
on('roles',f=>run(db.rpc('set_role',{target:f.nick.value,new_role:+f.role.value})));
for(const[id,t]of[['newsForm','news'],['archForm','archive']])
  on(id,f=>run(db.from(t).insert({title:f.head.value,body:f.body.value})));
on('upload',async f=>{const file=f.file.files[0],path=`${user.id}/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
  await run(db.storage.from('gallery').upload(path,file));
  await run(db.from('gallery').insert({path,title:f.head.value}));alert('Отправлено на модерацию')});
load();

// плавное появление всего текста при прокрутке, в том числе новых постов
const seen=new IntersectionObserver(l=>l.forEach(e=>e.target.classList.toggle('show',e.isIntersecting)));
const SEL='h1,h2,h3,p,small,figure,img,details,form,.card,.btn,.link';
function reveal(){document.querySelectorAll('.page').forEach(pg=>pg.querySelectorAll(SEL).forEach(e=>{
  if(e.dataset.rv||e.parentElement.closest('.card,details,figure,form'))return;
  e.dataset.rv=1;e.classList.add('r');seen.observe(e)}));
  document.querySelectorAll('.era.r').forEach(e=>{e.classList.remove('r','show')})}
reveal();new MutationObserver(reveal).observe(document.body,{childList:true,subtree:true});
