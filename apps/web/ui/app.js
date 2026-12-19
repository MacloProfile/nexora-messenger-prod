'use strict';
const deviceHeader=/^#device=[0-9a-f]{64}$/.test(location.hash)?{'X-Device':location.hash.slice(8)}:{};
if(deviceHeader['X-Device'])history.replaceState(null,'','/');
const $=q=>document.querySelector(q);
const root=$('#app'), modal=$('#modal');
const paths={
  sticker:'M3 8q0-5 5-5h8q5 0 5 5v5l-8 8H8q-5 0-5-5Z M13 21v-4q0-4 4-4h4 M8 9v1m6-1v1 M8 14q1 1 3 1',
  phone:'M6 3H3c-1 10 8 19 18 18v-5l-5-2-2 2-6-6 2-2-2-5Z',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3',
  clip:'m20 11-9 9a5.7 5.7 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l9-9',
  photo:'M3 3h18v18H3z M3 17l6-6 5 5 3-3 4 4 M16 7v1',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  video:'M3 6h12v12H3z M15 10l6-4v12l-6-4',
  trash:'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7',
  download:'M12 3v12m-5-5 5 5 5-5 M4 17v4h16v-4',
  user:'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  lock:'M7 10V7a5 5 0 0 1 10 0v3 M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2 M12 14v3',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  off:'m3 3 18 18 M10 5q7-1 12 7l-3 4M6 7l-4 5q6 9 14 6 M10 10a3 3 0 0 0 4 4',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  moon:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10',
  chevron:'m9 6 6 6-6 6',arrow:'M3 12h17m-6-6 6 6-6 6',back:'M21 12H4m6-6-6 6 6 6',
  key:'M21 8a6 6 0 0 1-8 6L6 21H3v-4l6-6A6 6 0 1 1 21 8M16 7h.1',
  copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2M16 5V3H4Q3 3 3 4v12h2',
  check:'m4 12 5 5L20 6',done:'m2 12 5 5L18 6 M11 16l2 2L23 7',
  shield:'M12 2 21 6v5q0 7-9 11Q3 18 3 11V6Z M8 12l3 3 5-6',
  plus:'M12 4v16M4 12h16',close:'M5 5l14 14m0-14L5 19',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
  menu:'M3 6h18M3 12h18M3 18h18',dots:'M5 12h.2M12 12h.2M19 12h.2',
  write:'M13 5H5Q3 5 3 7v12q0 2 2 2h12q2 0 2-2v-8 M18 3l3 3L11 16l-4 1 1-4Z',
  send:'M3 3 22 12 3 21l3-9Z M6 12h15',save:'M6 3H18v18l-6-4-6 4Z',
  group:'M15 21v-2q0-5-6-5t-6 5v2M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4q6 4 0 7M17 15q5 1 4 6',
  archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  pin:'m15 3 6 6-4 1-4 5 1 4-9-9 4 1 5-4Z M9 15l-6 6',
  sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7ZM13 16h4v4h-4Z',
  logout:'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',
  chat:'M21 11a9 9 0 0 1-9 9 11 11 0 0 1-5-1l-5 2 2-6A9 9 0 1 1 21 11',
  route:'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M8 5h9a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9',
  channel:'M3 10h6l11-6v15L9 14H3ZM6 14l2 6h4l-2-5',
  smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M8 14q4 5 8 0 M9 9h.1M15 9h.1',
  link:'M10 14l4-4M7 12l-2 2a4 4 0 0 0 6 6l3-3M10 7l3-3a4 4 0 0 1 6 6l-2 2',
};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='dots'?3.5:1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const ib=(act,symbol,label,extra='')=>`<button type="button" class="icon ${extra}" title="${label}" aria-label="${label}" data-a="${act}">${icon(symbol)}</button>`;
const link=(act,label)=>`<button type="button" class="link" data-a="${act}">${label}</button>`;
const primary=(label,arrow=false)=>`<button class="primary" type="submit">${label}${arrow?icon('arrow',20):''}</button>`;
const row=(act,symbol,name,detail='')=>`<button type="button" class="row" data-a="${act}">${icon(symbol)}<span>${name}</span><small>${esc(detail)}</small>${icon('chevron',16)}</button>`;
const brand=`<div class="brand"><img src="/mark.svg" alt="" width="39" height="39">Nexora<span>Web</span></div>`;
const temporary=document.body.hasAttribute('data-temporary');
const modes=['Выбрать','','Прокси Nexora','','Прокси + Tor'];
const field=(name,title,placeholder,symbol='user',type='text',value='',extra='')=>`<div class="field"><label for="f-${name}">${title}</label><div class="input">${icon(symbol,20)}<input id="f-${name}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}" ${extra} spellcheck="false" ${extra.includes('data-optional')?'':'required'}>${type==='password'?ib('eye','eye','Показать') : ''}</div></div>`;
const pass=(name='password',title='Пароль',fresh=false)=>field(name,title,fresh?'От 8 символов':'Введите пароль','lock','password','',`autocomplete="${fresh?'new-password':'current-password'}" maxlength="512"${fresh?' minlength="8"':''}`);
const loginField=value=>field('login','Логин','Введите логин','user','text',value,'autocomplete="username" autocapitalize="off" maxlength="33"');
const nameField=value=>field('name','Имя','Как вас называть?','user','text',value,'autocomplete="nickname" maxlength="48"');
const form=(op,body)=>`<form data-op="${op}">${body}<div class="error" role="alert" hidden></div></form>`;

let token='',data=null,chosen='',filter='all',query='',inChat='',previous='',older=[],more=false;
let pending={},page='login',busy=false,polling=false,epoch=0,originView='',noticeTimer;
const drafts=new Map();
let activeMode=0,offerNearby=true,termsAccepted=false;
const radioLabels={off:'Выкл.',starting:'Запуск…',active:'Поиск включён',background:'В фоне',paused:'Пауза',failed:'Нет доступа'};
const radioLabel=()=>radioLabels[data.nearby]||'Выкл.';
const canShare=()=>data.mode===2&&!data.proxy;
function setToken(t){
  token=t;epoch++;
  if(!t)try{sessionStorage.removeItem('nexora.session')}catch{}
}
function welcome(){
  auth('welcome');
  const currentForm=$('form[data-op="welcome"]');
  let changed=false;
  currentForm.addEventListener('change',()=>{changed=true});
  request('preference').then(({mode})=>{
    if(currentForm.isConnected&&[2,4].includes(mode)&&!changed){
      currentForm.querySelector('input[value="'+mode+'"]').checked=true;
    }
  }).catch(()=>{});
}
function routeOptions(selected){
  const captions={2:'По умолчанию. Шлюз выбирает случайный доступный прокси.',4:'Шлюз соединяется с сервером через прокси и Tor. Доставка может быть медленнее.'};
  return [2,4].map(i=>`<label class="choice">${icon(i===4?'shield':'route')}<span><b>${modes[i]}</b><small>${captions[i]}</small></span><input type="radio" name="mode" value="${i}" required ${selected===i?'checked':''}></label>`).join('');
}
function personalLabel(){
  return data.proxy?(data.proxy.http?'HTTP':'SOCKS5')+' · '+data.proxy.mask:'Выкл.';
}
function routeDetail(){
  if(data.proxy)return 'Личный прокси · '+personalLabel();
  return data.mode===4?'Tor на шлюзе Nexora':'Случайный доступный прокси Nexora';
}
function routePreview(mode){
  const changing=mode!==data.mode;
  const steps=data.paths[mode-1];
  return `<div class="route-head"><span>Сейчас · ${esc(modes[data.mode])}</span><small>${esc(routeDetail())}</small></div>
    <div class="chain-title">${changing?'После сохранения':'На другой ПК'}</div>
    <ol class="chain" aria-label="Маршрут сообщения">${steps.map(label=>`<li>${esc(label)}</li>`).join('')}</ol>`;
}
function updateRoute(){
  const target=$('#route-preview');
  if(target&&data){
    const mode=Number($('form[data-op="route"] input[name=mode]:checked').value);
    target.innerHTML=routePreview(mode);
    const toggle=$('form[data-op="route"] input[name=direct]');
    toggle.disabled=mode===4||!!data.proxy;
    if(toggle.disabled)toggle.checked=false;
  }
}
function toast(message){
  const host=modal.open?modal:document.body;
  if($('#toast').parentElement!==host)host.append($('#toast'));
  clearTimeout(noticeTimer);
  const el=$('#toast');el.textContent=message;el.hidden=false;
  noticeTimer=setTimeout(()=>el.hidden=true,4200);
}
function clear(){
  phone.release();
  dropPreviews();
  setToken('');data=null;pending={};chosen=query=inChat=previous='';filter='all';drafts.clear();older=[];
  activeMode=0;offerNearby=true;termsAccepted=false;seq++;activity=false;closeModal();welcome();
}
async function request(op,fields={}){
  const old=epoch;
  let res;
  try{
    res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Messenger':'web',...deviceHeader,...(termsAccepted?{'X-Messenger-Terms':'2026-12-18.6'}:{}),...(token?{Authorization:'Bearer '+token}:{})},
      body:JSON.stringify({op,...fields}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(['media','download'].includes(op)?180000:['restore_history','open_id'].includes(op)?95000:18000)});
  }catch{throw Error('Нет связи с локальным сервером. Проверьте запуск Nexora Web.')}
  if(old!==epoch)throw Error('Сеанс изменён');
  const json=await res.json().catch(()=>({error:'Не удалось обработать запрос.'}));
  if(old!==epoch)throw Error('Сеанс изменён');
  if(json.expired){clear();throw Error('Сеанс завершён. Войдите снова.')}
  if(json.error)throw Error(json.error);
  return json;
}
function auth(step,login=''){
  page=step;
  const register=step==='register';
  const consent=()=>{
    let html='<div class="foot">'+link('terms','Оферта и политика конфиденциальности')+'</div>'+
      '<label class="agree"><input type="checkbox" id="accept-terms" required><span>Принимаю оферту и политику. Текст сохраняется на устройствах и в сжатом зашифрованном виде на сервере.</span></label>';
    if(activeMode===2){
      const medium=deviceHeader['X-Device']?'Bluetooth':'локальную сеть (LAN)';
      html+='<label class="agree"><input type="checkbox" id="allow-nearby" '+(offerNearby?'checked':'')+'><span>Помогать соседям через '+medium+'. Устройство будет видно поблизости. Пересылка расходует заряд и трафик.</span></label>';
    }
    return html;
  };
  if(['login','register','reset'].includes(step))termsAccepted=false;
  let title='',desc='',body='',footer='';
  if(step==='welcome'){
    title='Как подключаться?';
    desc='Оба маршрута работают с любым ID. Входной шлюз видит IP подключения.';
    body=routeOptions(activeMode||2)+primary('Продолжить',true);
  }else if(step==='login'||register){
    title=register?'Создать аккаунт':'Вход в Nexora';
    desc=register?'Для начала придумайте логин и пароль.':'Введите логин и пароль от вашего аккаунта.';
    body=link('changeMode',icon('route',17)+modes[activeMode]+' · Изменить')+loginField(login)+pass('password','Пароль',register);
    body+=register?'<p class="hint">Логин от 4 до 32 символов. Подойдут латинские буквы, цифры и знак _.</p>':`<div class="forgot">${link('forgot','Забыли логин или пароль?')}</div>`;
    body+=consent()+primary(register?'Продолжить':'Войти',true);
    footer=register?'Уже есть аккаунт? '+link('login','Войти'):'Нет аккаунта? '+link('register','Создать аккаунт');
  }else if(step==='name'){
    title='Как вас зовут?';desc='Это имя увидят ваши собеседники. Его можно изменить в настройках.';
    body=nameField('')+(temporary?'<p class="hint">Профиль сохранится во временной папке Windows. При её очистке аккаунт и история будут удалены.</p>':'')+primary('Создать аккаунт',true);footer=link('register','Назад к регистрации');
  }else if(step==='forgot'){
    title='Восстановление';desc='Укажите секретный ключ, который вы получили при регистрации.';
    body=field('secret','Секретный ключ','Вставьте ключ','key','password','','autocomplete="off" maxlength="100"')+primary('Найти аккаунт',true);
    footer=link('login','Вернуться ко входу');
  }else if(step==='reset'){
    title='Новый пароль';desc='Ваш логин — @'+esc(pending.login)+'. После смены пароля вы получите новый секретный ключ.';
    body=pass('password','Новый пароль',true)+consent()+primary('Сменить пароль и войти');footer=link('login','Войти со старым паролем');
  }else{
    title='Секретный ключ';desc='Сохраните его отдельно. Он понадобится для восстановления доступа к аккаунту.';
    body=secretBox(pending.secret)+'<label class="agree"><input type="checkbox" required> Я сохранил ключ</label>'+primary('Продолжить',true);
  }
  if(step==='name'){
    body+='<div class="foot">'+link('terms','Оферта и политика конфиденциальности')+'</div>';
  }
  root.innerHTML=`<div class="auth">
    <section class="scene">${brand}<h1>Ваши слова.<br><em>Ваш маршрут.</em></h1></section>
    <section class="entry">
      <div class="theme-switch">${themeButton()}</div>
      <div class="form-box"><h2>${title}</h2><p class="desc">${desc}</p>${form(step,body)}
      ${footer?`<div class="foot">${footer}</div>`:''}</div>
      <div class="privacy">${icon('shield',16)} ${temporary?'Локальная версия · Временная база':'Локальное подключение'}</div>
    </section></div>`;
}
function secretBox(value,label='Скопировать ключ'){return `<div class="secret"><code>${esc(value)}</code>${ib('copy','copy',label)}</div>`}
function themeButton(){return document.body.classList.contains('light')?ib('theme','moon','Тёмная тема'):ib('theme','sun','Светлая тема')}
async function signed(result){
  setToken(result.token);pending={};
  if(!deviceHeader['X-Device'])try{sessionStorage.setItem('nexora.session',token)}catch{}
  if(result.secret){pending.secret=result.secret;auth('issued');return}
  await enter();
}
async function enter(){
  pending={};page='chats';data=null;previous='';
  await refresh();
  if(offerNearby&&activeMode===2){
    offerNearby=false;
    if(data&&canShare()){
      try {
        if(deviceHeader['X-Device'])await request('nearby',{enabled:true});
        else await request('volunteer',{bind:'auto'});
        await refresh();
      }
      catch(e){toast(e.message)}
    }else toast('Передача поблизости недоступна с текущими настройками');
  }
}
async function logout(){
  try{await request('logout')}finally{clear()}
}

function avatar(c,big=false){
  const pic=c.key===data?.me.login?data.me.avatar:c.avatar||data?.contacts.find(x=>x.key===c.key)?.avatar;
  if(pic)return `<img alt="" class="avatar ${big?'big':''}" src="data:image/png;base64,${pic}">`;
  const letters=c.name.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase();
  const color=Array.from(c.key).reduce((n,s)=>n+s.codePointAt(0),0)%7;
  return `<span class="avatar tone${color} ${big?'big':''}">${c.key==='#saved'?icon('save',23):c.room?icon(c.room.channel?'channel':'group'):esc(letters)}</span>`;
}
const current=()=>data?.chats.find(c=>c.key===chosen)||data?.contacts.find(c=>c.key===chosen);
const me=()=>({key:data.me.login,name:data.me.name});
const time=at=>new Date(at*1000).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
const day=at=>new Date(at*1000).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
const shortTime=at=>day(at)===day(Date.now()/1000)?time(at):new Date(at*1000).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
const sub=c=>c.key==='#saved'?'Личные заметки':c.room?(c.room.channel?'Канал':'Группа')+' · '+c.room.users.length+' уч.':c.peer?'@'+c.peer.login+' · '+modes[data.mode]:'@'+c.key;
const person=(c,act='select')=>`<button type="button" class="person" data-a="${act}" data-key="${esc(c.key)}">${avatar(c)}<span><b>${esc(c.name)}</b><small>${esc(sub(c))}</small></span>${icon('chevron',16)}</button>`;
function shell(){
  root.innerHTML=`<div class="workspace">
    <aside><header>${ib('menu','menu','Главное меню')}<h2>Чаты</h2>${ib('new','write','Новый чат','accent')}</header>
      <div class="input search">${icon('search',19)}<input type="search" aria-label="Поиск чатов" placeholder="Поиск или ID" maxlength="80"></div>
      <nav id="tabs"></nav><div class="chats"></div>
      <footer id="account"></footer>
    </aside>
    <section class="conversation"></section>
  </div>`;
}
function list(){
  if(!data)return;
  const tabs=[['all','Все'],['unread','Непрочитанные'],['archive','Архив']];
  const unread=data.chats.reduce((n,c)=>n+(c.archived?0:c.unread),0);
  $('#tabs').innerHTML=tabs.map(([id,label])=>`<button data-a="filter" data-key="${id}" class="${filter===id?'active':''}">${label}${id==='unread'&&unread?`<i>${unread}</i>`:''}</button>`).join('');
  const q=query.toLowerCase().trim().replace(/^@/,'');
  const chats=data.chats.filter(c=>(filter==='archive'?c.archived:!c.archived)&&(filter!=='unread'||c.unread));
  if(q&&filter==='all')chats.push(...data.contacts.filter(p=>!data.chats.some(c=>c.key===p.key)));
  const visible=chats.filter(c=>[c.name,c.peer?.login||c.key,c.last||'',data.contacts.find(x=>x.key===c.key)?.id||''].join(' ').toLowerCase().includes(q));
  visible.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(b.at||0)-(a.at||0));
  $('.chats').innerHTML=visible.map(c=>`<button class="chat ${c.key===chosen?'selected':''}" data-key="${esc(c.key)}" data-a="select">${avatar(c)}
    <span><span class="chatline"><b>${esc(c.name)}</b><time>${c.at?shortTime(c.at):''}</time></span>
    <span class="chatline"><small>${c.mine&&c.key!=='#saved'?'Вы: ':''}${esc(c.last||sub(c))}</small>${c.unread?`<i>${c.unread}</i>`:c.pinned?icon('pin',15):''}</span></span></button>`).join('')||
    `<p class="empty">${q?'Ничего не найдено':filter==='archive'?'Архив пуст':'Все сообщения прочитаны'}</p>`;
  if(/^m1-[a-f0-9]{32}$/.test(q))$('.chats').innerHTML='<button class="add" data-a="byId">Написать по ID</button>';
  if(!q&&filter==='all'&&data.chats.length===1)$('.chats').insertAdjacentHTML('beforeend',`<button class="add" data-a="new">${icon('plus',18)} Написать по ID</button>`);
  $('#account').innerHTML=(data.nearby&&data.nearby!=='off'?ib('nearby','group','Bluetooth · '+radioLabel(),'accent'):'')+(data.forwarding?ib('noForward','group','Пересылка активна · остановить','accent'):'')+`<button data-a="profile">${avatar(me())}<span><b>${esc(data.me.name)}</b><small>@${esc(data.me.login)}</small></span></button>${ib('settings','sliders','Настройки')}`;
}
function drawThread(force=false){
  const c=current(),main=$('.conversation');
  $('.workspace').classList.toggle('view-chat',!!c);
  if(!c){
    main.innerHTML=`<div class="intro"><img src="/mark.svg" width="72" height="72" alt=""><h2>Начните общение</h2><p>Введите ID собеседника или поделитесь своим.</p>
      <button class="primary" data-a="new">${icon('write',19)} Написать по ID</button>${link('myId','Скопировать мой ID')}</div>`;
    inChat='';return;
  }
  const status=c.blocked?'Контакт заблокирован':c.canWrite===false?'В этом канале пишет только автор':'';
  const reset=force||inChat!==chosen||!$('.history');
  if(reset){
    main.innerHTML=`<header>${ib('back','back','К списку чатов','mobile')}<button class="details" data-a="info"></button>${chosen.startsWith('peer:')?ib('audioCall','phone','Позвонить')+ib('videoCall','video','Видеозвонок'):''}${ib('find','search','Поиск в переписке')}${ib('info','dots','Меню чата')}</header>
      <div class="input find" hidden>${icon('search',18)}<input aria-label="Поиск по загруженным сообщениям" placeholder="Поиск по загруженным сообщениям" type="search">${ib('find','close','Закрыть поиск')}</div>
      <button class="pinned-banner" data-a="pinnedList" hidden></button><div class="history"></div><div class="compose"></div>`;
    inChat=chosen;
  }
  $('.details').innerHTML=avatar(c)+`<span><b>${esc(c.name)}</b><small>${esc(sub(c))}</small></span>`;
  const bar=$('.compose');
  if(status){
    bar.innerHTML=`<small>${status}</small>`;
  }else if(!$('#message')){
    bar.innerHTML=`<form data-op="send">${ib('attach','clip','Прикрепить файл или записать видео')}${ib('pack','sticker','Стикеры')}<textarea id="message" rows="1" name="text" aria-label="Сообщение" placeholder="Написать сообщение…" maxlength="12000"></textarea>${ib('smile','smile','Эмодзи','smile-icon')}${ib('voice','mic','Записать голосовое сообщение')}<button class="send" title="Отправить" aria-label="Отправить">${icon('send',21)}</button></form>`;
    $('#message').value=drafts.get(chosen)||'';
    resizeMessage();
    if(reset&&innerWidth>720&&!modal.open)$('#message').focus();
  }
  if(!status){
    const retry=bar.querySelector('[data-a="retry"]');
    if(c.waiting&&!data.busy&&!c.autoRetry&&!retry)bar.insertAdjacentHTML('beforeend',link('retry','Повторить отправку'));
    if(!c.waiting||data.busy||c.autoRetry)retry?.remove();
  }
  const pins=$('.pinned-banner');
  pins.hidden=!data.pins.length;
  pins.innerHTML=data.pins.length?icon('pin',16)+' Закреплённые · '+data.pins.length+' <span>'+esc(data.pins[0].label)+'</span>':'';
  renderHistory(reset);
}
function renderHistory(reset=false,prepend=false){
  const box=$('.history'),c=current();
  if(!box||!c)return;
  const bottom=box.scrollHeight-box.scrollTop-box.clientHeight<75, height=box.scrollHeight;
  const term=$('.find input').value.trim().toLowerCase();
  const all=[...new Map([...older,...data.messages].map(m=>[m.id,m])).values()];
  const items=all.filter(m=>(!m.expires||m.expires*1000>Date.now())&&[m.text,...m.files.map(f=>f.name)].join(' ').toLowerCase().includes(term));
  dropPreviews();
  let last='';
  const body=items.map(m=>{
    const mine=m.from===data.me.login;
    const date=day(m.at);
    const stamp=date===last?'':`<div class="date">${date}</div>`;
    last=date;
    const label=m.viewed?'Просмотрено':m.sent?'Отправлено':'';
    const mark=label?`<span aria-label="${label}" title="${label}">${icon(m.viewed?'done':'check',16)}</span>`:'';
    return stamp+`<div data-post="${esc(m.id)}" class="bubble ${mine?'out':''}">${!mine&&c.room?`<strong>@${esc(data.chats.find(x=>x.key===m.from)?.name||m.from)}</strong>`:''}${messageExtras(m)}<span>${esc(m.text)}</span><time>${messageMenu(m)}${time(m.at)}${mine&&c.key!=='#saved'?mark:''}</time></div>`;
  }).join('');
  const empty=term?'Совпадений нет':c.key==='#saved'?'Здесь можно хранить личные заметки':'Напишите первое сообщение';
  box.innerHTML=`<div class="flow">${more?link('older','Показать предыдущие'):''}${body||`<div class="empty-chat">${icon(c.key==='#saved'?'save':'chat',32)}${empty}</div>`}</div>`;
  loadPreviews();
  box.onscroll=queueRead;
  if(prepend)box.scrollTop+=box.scrollHeight-height;
  else if(bottom||reset)box.scrollTop=box.scrollHeight;
}
function resizeMessage(){
  const m=$('#message');if(!m)return;
  m.style.height='auto';m.style.height=Math.min(145,m.scrollHeight)+'px';
}
let seq=0,offline=false,activity=false;
for(const event of ['pointerdown','keydown','wheel'])document.addEventListener(event,e=>{if(e.isTrusted){activity=true}},{passive:true});
async function refresh(force=false){
  if(!token||page!=='chats')return;
  const n=++seq,key=chosen;
  const recent=activity;
  const v=await request('state',{key,active:recent});
  if(recent)activity=false;
  if(n!==seq||key!==chosen)return;
  if(offline){offline=false;toast('Соединение восстановлено')}
  if(v.notice)toast(v.notice);
  const serialized=JSON.stringify(v);
  if(!force&&previous===serialized)return;
  previous=serialized;
  const first=!data;
  if(first)shell();
  if(data&&v.chats.find(c=>c.key===key)?.deletionRevision!==current()?.deletionRevision){
    older=[];
    if(modal.open&&modal.querySelector('.pin-row,[data-post]'))closeModal();
  }
  if(older.length&&data&&data.messages[0]?.id!==v.messages[0]?.id){
    older=[...new Map([...older,...data.messages].map(m=>[m.id,m])).values()];
  }
  if(!older.length)more=v.more;
  const radioChanged=data&&data.nearby!==v.nearby;
  data=v;phone.render(data.calls);document.body.classList.toggle('light',data.light);
  list();drawThread(force);
  if(radioChanged){
    if(modal.open&&['settings','nearby'].includes(originView))show(originView);
    if(data.nearby==='failed')toast('Проверьте Bluetooth и разрешения в настройках');
    if(data.nearby==='active')toast('Поиск соседей включён');
  }
  if(modal.open&&originView==='invite')updateInvite();
  if(modal.open&&originView==='route')updateRoute();
  queueRead();
}
let readTimer,reading=false;
function queueRead(){
  clearTimeout(readTimer);
  readTimer=setTimeout(readVisible,100);
}
async function readVisible(){
  const key=chosen,box=$('.history');
  if(reading||!key||!data||!box||modal.open||document.hidden||!document.hasFocus())return;
  const rect=box.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0||rect.left>=innerWidth||rect.right<=0)return;
  const nodes=[...box.querySelectorAll('.bubble:not(.out)')].filter(el=>{
    const b=el.getBoundingClientRect();
    return b.bottom>Math.max(0,rect.top)&&b.top<Math.min(innerHeight,rect.bottom)&&b.width>0;
  });
  const visible=new Set(nodes.map(el=>el.dataset.post));
  const items=[...older,...data.messages].filter(m=>visible.has(m.id)&&!m.viewed&&m.from!==data.me.login);
  const ids=[...new Set(items.map(m=>m.id))].slice(0,128);
  if(!ids.length)return;
  reading=true;
  try{
    await request('read',{key,ids});
    if(key===chosen&&current()){
      for(const m of items)if(ids.includes(m.id))m.viewed=true;
      current().unread=Math.max(0,current().unread-ids.length);list();previous='';
    }
  }catch{if(key===chosen)setTimeout(queueRead,2000)}
  finally{reading=false}
}
window.addEventListener('focus',queueRead);
modal.addEventListener('close',queueRead);
async function select(key){
  dropPreviews();
  chosen=key;query='';filter=data.chats.some(c=>c.key===key&&c.archived)?'archive':'all';older=[];previous='';
  if($('.search input'))$('.search input').value='';
  closeModal();await refresh(true);
}
async function poll(){
  if(polling||busy||!token||page!=='chats')return;
  polling=true;
  try{await refresh()}catch(e){if(!offline)toast(e.message);offline=true}finally{polling=false}
}
setInterval(poll,2100);
window.addEventListener('pageshow',e=>{if(e.persisted)window.location.reload()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){previous='';poll()}});

let verified='';
function moveToast(){if(modal.contains($('#toast')))document.body.append($('#toast'))}
function closeModal(){resetMedia();moveToast();modal.close();modal.replaceChildren();originView='';verified=''}
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
});
function panel(title,body,back=''){
  moveToast();modal.innerHTML=`<header>${back?ib('return','back','Назад'):''}<h2 id="modal-title">${title}</h2>${ib('dismiss','close','Закрыть')}</header><div class="content">${body}</div>`;
  modal.dataset.back=back;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
const contacts=()=>data.contacts.map(c=>person(c)).join('')||'<p class="empty">Здесь появятся ваши собеседники.</p>';
function show(view){
  originView=view;verified='';
  const c=current(),u=data.me;
  const profile=`<button class="person profile" data-a="profile">${avatar(me(),true)}<span><b>${esc(u.name)}</b><small>@${esc(u.login)}</small></span>${icon('chevron',17)}</button>`;
  switch(view){
    case 'menu':return panel('Nexora',profile+row('new','write','Новый чат')+row('group','group','Создать группу')+row('channel','channel','Создать канал')+row('saved','save','Избранное')+row('invite','link','Чат по коду')+row('settings','sliders','Настройки')+row('logout','logout','Выйти'));
    case 'settings':return panel('Настройки',profile+row('route','route','Маршрут',modes[data.mode||0])+(data.nearby?row('nearby','group','Передача поблизости',radioLabel()):'')+row('proxy','link','Личный прокси',personalLabel())+row('routing','route','Ретранслятор и пул',data.relay?'Настроено':'Настроить')+row('security','shield','Безопасность')+row('terms','lock','Условия и правила')+row('theme',data.light?'moon':'sun',data.light?'Тёмная тема':'Светлая тема')+row('logout','logout','Выйти'),'menu');
    case 'profile':return panel('Мой профиль',avatarForm()+form('profile',nameField(u.name)+field('bio','О себе','Расскажите о себе','write','text',u.bio,'maxlength="160" data-optional')+`<p class="hint">Логин · @${esc(u.login)}</p><h3>Мой ID</h3>${secretBox(u.id,'Скопировать мой ID')}`+primary('Сохранить')),'settings');
    case 'security':return panel('Безопасность',(row('allowCalls','phone','Входящие звонки',data.calls.enabled?'Контакты':'Выкл.')+'<p class="hint">Действует до остановки приёма или смены маршрута. Для входящих включите приём в «Чате по коду».</p>')+row('inactive','clock','Удаление аккаунта',u.inactive?u.inactive+' дн.':'Выкл.')+row('password','lock','Сменить пароль')+row('secret','key','Показать секретный ключ')+row('rotate','key','Заменить секретный ключ')+'<p class="hint">Вход сохраняется до выхода из аккаунта. На общем компьютере выходите из аккаунта после переписки.</p>','settings');
    case 'password':return panel('Смена пароля',form('password',pass('current','Текущий пароль')+pass('password','Новый пароль',true)+primary('Сменить пароль')),'security');
    case 'secret':case 'rotate':return panel('Секретный ключ',form(view,pass()+`<p class="hint">${view==='rotate'?'Старый ключ сразу перестанет действовать. Сохраните новый ключ отдельно.':'Подтвердите пароль, чтобы увидеть ключ восстановления.'}</p>`+primary(view==='rotate'?'Заменить ключ':'Показать ключ')),'security');
    case 'route':return panel('Маршрут сообщений',form('route',
      `<div id="route-preview" aria-live="polite">${routePreview(data.mode)}</div>`+
      routeOptions(data.mode)+
      '<label class="agree"><input type="checkbox" name="direct" '+(data.direct&&data.mode===2&&!data.proxy?'checked':'')+(data.mode===4||data.proxy?' disabled':'')+'><span>Напрямую, когда оба в сети. Собеседник увидит ваш IP. Без серверной копии. При недоступности соединения — через сервер. С Tor и личным прокси эта опция отключена.</span></label>'+'<p class="hint">Оба маршрута работают с любым ID. Входной шлюз видит IP подключения. Tor запускается на шлюзе.</p>'+
      primary('Сохранить')),'settings');
    case 'proxy':return panel('Личный прокси',form('proxy',
      `<div class="route-head"><span>Сейчас · ${esc(personalLabel())}</span><small>${data.proxy?'Укажите новые данные для замены прокси.':'Прокси добавится перед выбранным маршрутом.'}</small></div>`+
      `<div class="field"><label for="ptype">Протокол</label><select id="ptype" name="type"><option>SOCKS5</option><option ${data.proxy?.http?'selected':''}>HTTP</option></select></div>`+
      field('address',data.proxy?'Новый адрес':'Адрес','IP и порт','link','text','','autocomplete="off"')+
      field('username','Логин прокси','При необходимости','user','text','','data-optional autocomplete="off"')+
      field('password','Пароль','При необходимости','lock','password','','data-optional autocomplete="off"')+
      '<p class="hint">Первый узел для всех исходящих маршрутов по коду. Он может видеть пароли следующих прокси. </p>'+primary(data.proxy?'Заменить прокси':'Сохранить'))+(data.proxy?link('removeProxy','Удалить прокси'):''),'settings');
    case 'nearby':{
      const enabled=['starting','active','paused','background'].includes(data.nearby);
      return panel('Передача поблизости',
        '<h3>Bluetooth · '+radioLabel()+'</h3>'+
        '<p class="hint">Если прямое подключение и прокси недоступны, телефон ищет путь через других участников до устройства с интернетом. Локальные адреса вводить не нужно.</p>'+
        '<p class="hint">Только текст до 1024 байт в чатах по коду ретранслятора. Если адресат не в сети, сервер примет зашифрованный текст на срок до 14 дней. Ожидающие личные сообщения отправятся повторно автоматически.</p>'+
        '<p class="hint">При включённой передаче вы также пересылаете чужие зашифрованные сообщения. Соседи видят присутствие устройства и идентификатор приёма. Возможен расход мобильного трафика и заряда.</p>'+
        (data.relay?'':'<p class="hint">Чтобы ваш телефон мог передавать сообщения из Bluetooth в интернет, настройте общий ретранслятор.</p>')+
        (data.nearby==='failed'?'<p class="hint">Включите Bluetooth и проверьте разрешения. Для фона разрешите уведомления. Нужна поддержка BLE с рекламой и L2CAP.</p>':'')+
        (enabled?row('radioOff','group','Отключить передачу'):canShare()?row('radioOn','group','Включить при открытом приложении'):'<p class="hint">Требуется авторежим без личного прокси. Обязательные маршруты сохраняются.</p>')+
        (data.backgroundRadio&&canShare()?'<p class="hint">В фоне передача работает с уведомлением до выхода. Её можно остановить из уведомления.</p>'+
          (data.nearby==='background'||data.nearby==='starting'?'':row('radioBackground','group','Разрешить работу в фоне')):''),'settings');
    }
    case 'volunteer':return panel('Помощь соседям',form('volunteer',
      '<p class="hint">Откроется порт вашей локальной сети. Пересылка расходует ваш трафик. Следующий узел видит ваш IP. Доступны только короткие зашифрованные сообщения до выхода или смены маршрута.</p>'+
      '<p class="hint">Для автопоиска оставьте поле пустым. Для ручной пересылки укажите свой адрес и заранее настройте следующий узел.</p>'+
      field('bind','Мой адрес в LAN · необязательно','Автопоиск соседей','route','text','','autocomplete="off" data-optional')+primary('Разрешить пересылку')),'routing');
    case 'routing':return panel('Ретранслятор и пул',
      (data.nearby?row('nearby','group','Bluetooth поблизости',radioLabel()):'')+
      (data.forwarding?row('noForward','group','Остановить пересылку',data.forwarding==='auto'?'Автопоиск':data.forwarding):canShare()?row('volunteer','group','Поиск соседей в LAN','Выкл.'):'')+form('routing',
      field('relay','Ретранслятор','IP и порт','route','text',data.routing.relay||'','autocomplete="off" data-optional')+
      field('neighbor','Сосед в LAN · необязательно','Локальный IP и порт','group','text',data.routing.neighbor||'','autocomplete="off" data-optional')+
      '<p class="hint">При автопоиске в LAN или по Bluetooth оставьте поле пустым.</p>'+
      field('nodes','Заменить пул · в профиле '+data.routing.count,'Список узлов JSON','lock','password','','autocomplete="new-password" data-optional')+
      '<p class="hint">Пустое поле оставит пул без изменений. Для удаления из профиля введите []. Никогда не вводите API-ключ.</p>'+
      pass('password','Подтвердите пароль')+primary('Сохранить')),'settings');
    case 'new':return panel('Новый чат',
      form('open_id',field('id','ID собеседника','m1-…','user','text',query.trim().startsWith('m1-')?query.trim():'','autocomplete="off" maxlength="64"')+primary('Написать по ID'))+
      '<h3>Мой ID</h3>'+secretBox(u.id,'Скопировать мой ID')+
      '<p class="hint">Скопируйте свой ID или вставьте полный ID собеседника. Для первого контакта через интернет отправьте текст.</p>'+
      row('invite','link','Чат по коду · другой ПК')+row('group','group','Создать группу')+row('channel','channel','Создать канал')+`<h3>Мои контакты</h3>${contacts()}`);
    case 'group':case 'channel':return panel(view==='group'?'Новая группа':'Новый канал',form(view,field('title','Название','Введите название',view,'text','','maxlength="48"')+'<h3>Участники · до 15 человек</h3><p class="hint">Выберите контакты с этого ПК или из сети. Для сетевой группы все участники должны обменяться кодами друг с другом.</p>'+data.contacts.concat(data.chats.filter(c=>c.peer&&!c.blocked)).map(p=>`<label class="person">${avatar(p)}<span><b>${esc(p.name)}</b><small>${p.peer?'Сеть · '+esc(p.peer.login):'@'+esc(p.key)}</small></span><input type="checkbox" name="user" value="${esc(p.key)}"></label>`).join('')+(data.contacts.length||data.chats.some(c=>c.peer&&!c.blocked)?primary('Создать'):'<p class="empty">Сначала откройте чат по ID.</p>')),'new');
    case 'info':{
      if(!c)return;
      const title=c.room?'Участники':'О чате';
      const detail=c.room?c.room.users.map(login=>`<p class="member">@${esc(data.chats.find(x=>x.key===login)?.name||login)}</p>`).join(''):c.peer?`<p class="hint">Отпечаток · ${esc(c.peer.fingerprint)}</p>`:'';
      return panel(title,`<div class="person">${avatar(c,true)}<span><b>${esc(c.name)}</b><small>${esc(sub(c))}</small></span></div>${detail}`+
        (c.peer&&!c.blocked?row('restoreHistory','archive','Загрузить историю с сервера'):'')+
        (data.chats.some(t=>t.key===chosen)?row('timer','clock','Автоудаление',ttlLabel(c.ttl))+row('pinned','pin',c.pinned?'Открепить':'Закрепить')+row('archived','archive',c.archived?'Вернуть из архива':'В архив')+(!c.room&&c.key!=='#saved'?row('blocked','lock',c.blocked?'Разблокировать':'Заблокировать'):''):''));
    }
    case 'invite':
      panel('Чат по коду',`<div id="mine"></div><h3>Код собеседника</h3>`+
        form('inspect',field('code','Приглашение','Вставьте код msg1.…','link','text','','maxlength="1500"')+primary('Проверить код'))+
        '<p class="hint">Обменяйтесь кодами по доверенному каналу и добавьте друг друга. Для получения сообщений держите вкладку открытой.</p>','new');
      return updateInvite();
  }
}
function updateInvite(){
  const mine=$('#mine');
  if(!mine)return;
  const status=data.invite||String(data.starting)+data.mode;
  if(mine.dataset.status===status)return;
  mine.dataset.status=status;
  const tor=data.mode===4&&!data.relay;
  mine.innerHTML=data.invite?`<h3>Ваш код</h3>${secretBox(data.invite)}<p class="hint">Отпечаток · ${esc(data.fingerprint)}</p>${link('stop','Остановить приём')}`:
    data.starting?'<p>Подключаемся к Tor…</p>'+link('stop','Остановить приём'):
    form('listen',`<p class="hint top">${tor?'Создадим адрес .onion через отдельный прокси.':data.relay?'Код не содержит IP. Личный текст для отключённого адресата хранится в зашифрованной очереди до 14 дней.':'Код содержит ваш IP. Приём откроет отдельный TCP-порт на всех IPv4-интерфейсах. Укажите доступный собеседнику адрес и порт выше 1023.'}</p>`+
      (tor||data.relay?'':field('address','Адрес этого ПК','Например, 192.168.1.15:38647','route'))+pass('password','Подтвердите пароль')+primary('Включить приём'));
}

async function submit(op,values){
  const v=Object.fromEntries(values);
  switch(op){
    case 'welcome':{
      const mode=Number(v.mode);
      const result=await request('prepare',{mode});
      offerNearby=mode===2;
      activeMode=mode;setToken(result.ticket);return auth('login');
    }
    case 'open_id':return select((await request('open_id',{id:v.id.trim()})).key);
    case 'login':return signed(await request('login',v));
    case 'register':
      if(!/^@?[a-zA-Z0-9_]{4,32}$/.test(v.login.trim()))throw Error('Проверьте логин. Используйте 4–32 символа a–z, 0–9 или _.');
      pending=v;return auth('name');
    case 'name':return signed(await request('register',{...pending,...v}));
    case 'issued':return enter();
    case 'forgot':pending={...v,...await request('remind',v)};return auth('reset');
    case 'reset':return signed(await request('reset',{secret:pending.secret,...v}));
    case 'media':return sendStaged(v.text);
    case 'timer':await request('timer',{key:chosen,seconds:Number(v.seconds)});closeModal();toast('Автоудаление · '+ttlLabel(+v.seconds));break;
    case 'inactive':await request('inactive',{days:Number(v.days),password:v.password});closeModal();toast('Настройки аккаунта сохранены');break;

    case 'group':case 'channel':{
      const {key}=await request('create',{users:values.getAll('user'),title:v.title,channel:op==='channel'});
      return select(key);
    }
    case 'secret':case 'rotate':{
      const result=await request('secret',{...v,rotate:op==='rotate'});
      return panel('Секретный ключ',secretBox(result.secret)+'<p class="hint">Сохраните ключ в безопасном месте. Не передавайте его собеседникам.</p>','security');
    }
    case 'listen':await request('listen',{address:v.address||'',password:v.password});break;
    case 'inspect':{
      const contact=await request('inspect',v);verified=v.code;
      return panel('Проверка контакта',`<h3>${esc(contact.name)} · @${esc(contact.login)}</h3><p class="hint">${esc(contact.address)}</p><div class="secret"><code>${esc(contact.fingerprint)}</code></div><p class="hint">Сверьте отпечаток с владельцем кода голосом или лично до добавления контакта.</p>${form('add',primary('Подтвердить и открыть чат'))}`,'invite');
    }
    case 'add':return select((await request('add',{code:verified})).key);
    case 'volunteer':
      await request('volunteer',{bind:v.bind.trim()||'auto'});closeModal();toast('Пересылка включена до выхода');break;
    case 'routing':
      await request('routing',v);closeModal();toast('Настройки подключения сохранены');break;
    case 'proxy':
      await request('personal',{proxy:{http:v.type==='HTTP',address:v.address.trim(),username:v.username,password:v.password}});
      closeModal();toast('Личный прокси сохранён');break;
    case 'profile':case 'password':case 'route':
      await request(op,op==='route'?{mode:Number(v.mode)}:v);
      if(op==='route'){
        const enabled=Number(v.mode)===2&&!data.proxy&&v.direct==='on';
        if(enabled!==!!data.direct)await request('direct',{enabled});
      }
      closeModal();toast(op==='password'?'Пароль изменён':'Изменения сохранены');break;
  }
  await refresh();
}
// Capture drafts now, and serialize local commits independently of delivery.
let sending=Promise.resolve();
function enqueueText(form){
  const field=form.elements.text,key=chosen,value=field.value,generation=epoch;
  if(!value.trim()||!key)return;
  drafts.delete(key);field.value='';resizeMessage();field.focus();
  sending=sending.then(async()=>{
    if(generation!==epoch)return;
    try{await request('send',{key,text:value})}
    catch(err){
      if(generation!==epoch)return;
      const draft=[value,drafts.get(key)].filter(Boolean).join('\n');
      drafts.set(key,draft);
      if(key===chosen&&$('#message')){$('#message').value=draft;resizeMessage()}
      toast(err.message);return;
    }
    if(generation===epoch){
      refresh().then(()=>{
        const box=$('.history');
        if(box&&key===chosen)box.scrollTop=box.scrollHeight;
      }).catch(e=>toast(e.message));
    }
  });
}
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.dataset.op==='send'){enqueueText(e.target);return}
  if(busy)return;
  const f=e.target,fields=new FormData(f),err=f.querySelector('.error');
  if(err)err.hidden=true;
  const btn=f.querySelector('button[type="submit"],button.send');
  if(btn)btn.disabled=true;
  const input=f.querySelector('textarea');if(input)input.readOnly=true;
  busy=true;
  try{
    if(['login','register','reset'].includes(f.dataset.op)){
      termsAccepted=!!f.querySelector('#accept-terms')?.checked;
      if(!termsAccepted)throw Error('Примите оферту и политику конфиденциальности');
      offerNearby=!!f.querySelector('#allow-nearby')?.checked;
    }
    await submit(f.dataset.op,fields);
  }
  catch(e){
    if(err?.isConnected){err.textContent=e.message;err.hidden=false}else toast(e.message);
    if(f.dataset.op==='name'&&e.message.includes('занят')){
      auth('register',pending.login);pending={};toast(e.message);
    }
  }finally{busy=false;if(btn)btn.disabled=false;if(input)input.readOnly=false}
});
async function action(act,b){
  const k=b.dataset.key;
  switch(act){
    case 'terms':{
      const response=await fetch('/terms',{cache:'no-store',credentials:'omit'});
      if(!response.ok)throw Error('Не удалось открыть правила');
      const text=await response.text();
      return panel('Конфиденциальность и условия',text.trim().split('\n\n').map(s=>s.startsWith('#')?'<h3>'+esc(s.replace(/^#+ /,''))+'</h3>':'<p class="hint">'+esc(s)+'</p>').join(''),data?'settings':'');
    }
    case 'radioOn':case 'radioOff':case 'radioBackground':
      await request('nearby',{enabled:act!=='radioOff',background:act==='radioBackground'});await refresh();return show('nearby');
    case 'noForward':await request('volunteer',{bind:''});await refresh();return show('routing');
    case 'allowCalls':await request('call_receive',{enabled:!data.calls.enabled});await refresh(true);return show('security');
    case 'audioCall':case 'videoCall':return phone.start(act==='videoCall');
    case 'attach':return uploadMenu();
    case 'voice':return recordMedia(false);
    case 'round':return recordMedia(true);
    case 'finishRecord':return stopCapture();
    case 'file':case 'photos':return pick(act==='file'?'':'image/*,video/*',true,files=>stage(files,act==='file'?'file':null));
    case 'pack':return stickerPanel(k);
    case 'sticker':await request('sticker',{key:chosen,id:k});closeModal();await refresh();$('.history').scrollTop=$('.history').scrollHeight;return;
    case 'photo':return pick('image/jpeg,image/png',false,files=>setPhoto(files[0]));
    case 'removePhoto':return setPhoto(null);
    case 'timer':return timerPanel(current());
    case 'inactive':return inactivePanel();
    case 'pinnedList':return panel('Закреплённые у меня',data.pins.map(p=>`<button class="row pin-row" data-a="jump" data-key="${esc(p.id)}">${icon('pin',16)}<span>${esc(p.label)}</span><small>${shortTime(p.at)}</small></button>`).join(''));
    case 'jump':{
      closeModal();
      while(!messageById(k)&&more){
        const before=(older[0]||data.messages[0])?.id;if(!before)break;
        const v=await request('state',{key:chosen,before});older=[...v.messages,...older];more=v.more;
      }
      $('.find input').value='';renderHistory();
      const el=document.querySelector('.history [data-post="'+CSS.escape(k)+'"]');
      el?.scrollIntoView({block:'center'});el?.classList.add('highlight');return;
    }
    case 'post':return postOptions(b.closest('[data-post]').dataset.post);
    case 'deletePost':return panel('Удалить у себя?',`<div data-post="${esc(b.closest('[data-post]').dataset.post)}"><p class="hint">Сообщение и вложения исчезнут из вашего чата. Копии собеседника сохранятся.</p><button class="primary" data-a="confirmDelete">Удалить у себя</button></div>`);
    case 'confirmDelete':case 'pinPost':{
      const id=b.closest('[data-post]').dataset.post,del=act==='confirmDelete';
      await request('edit_post',{key:chosen,id,delete:del});
      if(del)older=older.filter(m=>m.id!==id);else{const m=messageById(id);if(m)m.pinned=!m.pinned}
      closeModal();previous='';return refresh();
    }
    case 'download':{
      const id=b.closest('[data-post]').dataset.post,index=+b.parentNode.dataset.index;
      const name=messageById(id).files[index].name,url=await fileUrl(id,index);
      if(!url)return;
      const a=document.createElement('a');a.href=url;a.download=name;a.click();return;
    }
    case 'eye':{
      const input=b.previousElementSibling,isHidden=input.type==='password';
      input.type=isHidden?'text':'password';b.innerHTML=icon(isHidden?'off':'eye');
      b.title=isHidden?'Скрыть':'Показать';b.setAttribute('aria-label',b.title);return;
    }
    case 'changeMode':pending={};return auth('welcome');
    case 'byId':return select((await request('open_id',{id:query.trim()})).key);
    case 'myId':
      try{await navigator.clipboard.writeText(data.me.id);toast('Ваш ID скопирован')}
      catch{show('profile')}return;
    case 'copy':
      try{await navigator.clipboard.writeText(b.previousElementSibling.textContent);toast('Скопировано')}
      catch{toast('Выделите и скопируйте код вручную')}return;
    case 'theme':{
      if(!data){document.body.classList.toggle('light');$('.theme-switch').innerHTML=themeButton();return}
      await request('theme',{light:!data.light});await refresh();if(modal.open)show('settings');return;
    }
    case 'login':case 'register':case 'forgot':{
      if(act==='forgot')termsAccepted=false;
      const login=pending.login||'';pending={};return auth(act,login);
    }
    case 'logout':return logout();
    case 'dismiss':return closeModal();
    case 'return':return show(modal.dataset.back);
    case 'stop':await request('stop');return refresh();
    case 'select':return select(k);
    case 'saved':return select('#saved');
    case 'back':return select('');
    case 'filter':filter=k;return list();
    case 'retry':await request('retry',{key:chosen});return refresh();
    case 'removeProxy':await request('personal',{proxy:null});closeModal();return refresh();
    case 'older':{
      const first=older[0]||data.messages[0],key=chosen;
      if(!first)return;
      const v=await request('state',{key,before:first.id});
      if(key!==chosen)return;
      older=[...v.messages,...older];more=v.more;return renderHistory(false,true);
    }
    case 'find':{
      const line=$('.find');line.hidden=!line.hidden;$('.find input').value='';
      if(!line.hidden)$('.find input').focus();return renderHistory();
    }
    case 'restoreHistory':{
      const result=await request('restore_history',{key:chosen});
      closeModal();toast('Добавлено сообщений — '+result.added);return refresh();
    }
    case 'pinned':case 'archived':case 'blocked':
      await request('flag',{key:chosen,field:act,value:!current()[act]});
      closeModal();if(act==='archived')return select('');
      return refresh();
    case 'smile':
      if($('.emojis')){$('.emojis').remove();return}
      $('.compose').insertAdjacentHTML('beforeend',`<div class="emojis">${['🙂','😊','😂','😍','🥳','😎','🤔','😢','👍','👋','❤️','🔥','👏','🎉','✅','✨'].map(x=>`<button data-a="emoji">${x}</button>`).join('')}</div>`);return;
    case 'emoji':{
      const m=$('#message');m.setRangeText(b.textContent,m.selectionStart,m.selectionEnd,'end');m.focus();drafts.set(chosen,m.value);$('.emojis').remove();return;
    }
    default:if(data)return show(act);
  }
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');
  if(!e.target.closest('.compose'))$('.emojis')?.remove();
  if(!b||busy)return;
  busy=true;
  try{await action(b.dataset.a,b)}catch(err){toast(err.message)}finally{busy=false}
});
document.addEventListener('change',e=>{
  if(e.target.id==='allow-nearby')offerNearby=e.target.checked;
  if(e.target.matches('form[data-op="route"] input[name="mode"]'))updateRoute();
});
document.addEventListener('input',e=>{
  if(e.target.matches('.search input')){query=e.target.value;list()}
  if(e.target.matches('.find input'))renderHistory();
  if(e.target.id==='message'){drafts.set(chosen,e.target.value);resizeMessage()}
});
document.addEventListener('keydown',e=>{
  if(modal.open)return;
  if(e.key==='Enter'&&e.target.matches('.search input')&&$('.chats [data-a="byId"]')){
    e.preventDefault();$('.chats [data-a="byId"]').click();return;
  }
  if(e.key==='Enter'&&e.target.id==='message'&&!e.shiftKey&&!e.isComposing){
    e.preventDefault();e.target.form.requestSubmit();
  }
  if(e.key==='Escape'){
    if($('.emojis'))$('.emojis').remove();
    else if($('.find:not([hidden])'))$('.find input').nextElementSibling.click();
    else if(chosen)select('').catch(e=>toast(e.message));
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&data){
    e.preventDefault();$('.search input').focus();
  }
});
async function boot(){
  if(deviceHeader['X-Device']){
    const saved=await request('resume');
    if(saved.token){activeMode=saved.mode;offerNearby=!!saved.share;return signed(saved)}
  }else{
    let saved;
    try{saved=sessionStorage.getItem('nexora.session')}catch{}
    if(saved){setToken(saved);offerNearby=false;return enter()}
  }
  welcome();
}
boot().catch(err=>{welcome();toast(err.message)});
