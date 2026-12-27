// Вставь свои данные из Supabase (Project Settings → API). Только publishable/anon ключ, НЕ secret!
const SB_URL='https://noyqifhmvnjxexhbbiba.supabase.co', SB_KEY='sb_publishable_7i83ps7KZ5_Iy5dDN9-Big_yBosR_sv';
const R=['Читатель','Советник','Левая рука','Правая рука','Правитель'];
const q=i=>document.getElementById(i);
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
function btn(t,f){const b=el('button',t,'btn');b.onclick=f;return b}

function tick(){const d=new Date(),days=Math.max(0,Math.ceil((new Date(2039,0,1)-d)/864e5));
  q('clock').textContent=d.toLocaleTimeString('ru-RU');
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
