'use strict';
const deviceHeader=/^#device=[0-9a-f]{64}$/.test(location.hash)?{'X-Device':location.hash.slice(8)}:{};
if(deviceHeader['X-Device'])history.replaceState(null,'','/');
const $=q=>document.querySelector(q);
const root=$('#app'), modal=$('#modal');
const paths={
film:'M2 5h20v14H2z M10 8l6 4-6 4Z',wave:'M3 9v6M7.5 5v14M12 2v20M16.5 7v10M21 9v6',
 noteCircle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M10 8l6 4-6 4Z',
  sticker:'M3 8q0-5 5-5h8q5 0 5 5v5l-8 8H8q-5 0-5-5Z M13 21v-4q0-4 4-4h4 M8 9v1m6-1v1 M8 14q1 1 3 1',
  phone:'M6 3H3c-1 10 8 19 18 18v-5l-5-2-2 2-6-6 2-2-2-5Z',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3',
  clip:'m20 11-9 9a5.7 5.7 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l9-9',
  photo:'M3 3h18v18H3z M3 17l6-6 5 5 3-3 4 4 M16 7v1',
  folder:'M3 5h7l2 2h9v12H3z',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  serverQueue:'M3 4h18v6H3z M3 14h18v6H3z M6 7h1 M6 17h1',
  expired:'M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4',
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
const row=(act,symbol,name,detail='',key='')=>`<button type="button" class="row" data-a="${act}" data-key="${esc(key)}">${icon(symbol)}<span>${name}</span><small>${esc(detail)}</small>${icon('chevron',16)}</button>`;
const brand=`<div class="brand"><img src="/mark.svg" alt="" width="39" height="39">Nexora<span>${deviceHeader['X-Device']?'Android':'Web'}</span></div>`;
let temporary=false;
function tabStorage(){
 try{sessionStorage.setItem('nexora.probe','1');sessionStorage.removeItem('nexora.probe');return true}catch{return false}
}
const canStoreTab=!!deviceHeader['X-Device']||tabStorage();
let sessionChannel;
function sameSession(group){return !!group&&typeof group==='string'&&group===data?.tabGroup}
function receiveLogout(group){
 if(!sameSession(group))return;
 parked.clear();root.innerHTML='';clear();toast('Этот сеанс завершён в другой вкладке');
}
function shareLogout(group){
 if(!group||deviceHeader['X-Device'])return;
 try{if(sessionChannel){sessionChannel.postMessage(group);return}}catch{}
 try{localStorage.setItem('nexora.closed',group);localStorage.removeItem('nexora.closed')}catch{}
}
if(!deviceHeader['X-Device']){
 try{sessionChannel=new BroadcastChannel('nexora-tabs');sessionChannel.onmessage=e=>receiveLogout(e.data)}catch{}
 window.addEventListener('storage',e=>{if(e.key==='nexora.closed')receiveLogout(e.newValue)});
 window.addEventListener('pagehide',e=>{
  if(e.persisted&&token){root.innerHTML='';modal.replaceChildren();resetMedia();cancelQuick();dropPreviews();phone.release()}
 });
}
function clientIntro(){
 return deviceHeader['X-Device']?'Nexora для Android · Профиль на этом устройстве':'Nexora Web · Профиль на компьютере, где запущена Nexora Web';
}
function privacyNotes(which,summary='Какие данные видны'){
 const items=which==null?guide.privacy:[guide.privacy[which]];
 return '<details class="privacy-notes"><summary>'+summary+'</summary>'+items.map(([name,body])=>'<h3>'+esc(name)+'</h3><p class="hint">'+esc(body)+'</p>').join('')+'</details>';
}
function storageHelp(){
 const extra=deviceHeader['X-Device']?'Удаление данных приложения может удалить профиль. Фоновая работа зависит от разрешений Android.':'После закрытия вкладки фоновый приём в браузере не гарантирован. Для завершения сеанса выберите «Выйти».';
 return '<details class="storage-info"><summary>Где хранятся данные?</summary><p>'+clientIntro()+'. Вход на другом устройстве сам по себе не переносит историю. '+extra+'</p></details>';
}
function tabExplanation(){
 if(deviceHeader['X-Device'])return '';
 return '<p class="hint">'+(canStoreTab?'Браузер может восстановить вкладку вместе со входом. На общем компьютере нажмите «Выйти». Очистка данных браузера не удаляет профиль в Nexora.':'Хранилище вкладки недоступно. Работать можно до перезагрузки. Для продолжения понадобится повторный вход.')+'</p>';
}
const storageWarning=active=>temporary?'<span class="storage-notice">Очистка временных файлов может удалить профиль</span>'+(active?link('moveStorage','Проверить и перенести'):'<span>Перенос после входа</span>'):'';
const modes=['Выбрать','','Прокси Nexora','','Прокси + Tor'];
const field=(name,title,placeholder,symbol='user',type='text',value='',extra='')=>`<div class="field"><label for="f-${name}">${title}</label><div class="input">${icon(symbol,20)}<input id="f-${name}" name="${name}" type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}" ${extra} spellcheck="false" ${extra.includes('data-optional')?'':'required'}>${type==='password'?ib('eye','eye','Показать') : ''}</div></div>`;
const pass=(name='password',title='Пароль',fresh=false)=>field(name,title,fresh?'От 8 символов':'Введите пароль','lock','password','',`autocomplete="${fresh?'new-password':'current-password'}" maxlength="512"${fresh?' minlength="8"':''}`);
const loginField=value=>field('login','Логин','Введите логин','user','text',value,'autocomplete="username" autocapitalize="off" maxlength="33"');
const nameField=value=>field('name','Имя','Как вас называть?','user','text',value,'autocomplete="nickname" maxlength="48"');
const form=(op,body)=>`<form data-op="${op}">${body}<div class="error" role="alert" hidden></div></form>`;

const readingPositions=new Map();
let folder='',token='',data=null,chosen='',filter='all',query='',inChat='',previous='',older=[],more=false;
let pending={},page='login',busy=false,polling=false,epoch=0,originView='',noticeTimer;
const drafts=new Map(),replies=new Map();
let activeMode=0,offerNearby=true,termsAccepted=false;
const radioLabels={off:'Выкл.',starting:'Запуск…',active:'Поиск включён',background:'В фоне',paused:'Пауза',failed:'Нет доступа'};
const radioLabel=()=>radioLabels[data.nearby]||'Выкл.';
const canShare=()=>data.mode===2&&!data.proxy;
function setToken(t){
  token=t;epoch++;
  if(!t)try{sessionStorage.removeItem('nexora.session')}catch{}
}
let accounts=[];
const accountButtons=list=>list.map(([name,locked])=>`<button type="button" class="person" data-a="switch" data-key="${esc(name)}">${icon(locked?'lock':'user',18)}<span>${esc(name)}</span>${icon('chevron',16)}</button>`).join('');
async function switchUser(login,pin=''){
  const allowShare=page==='chats'||offerNearby;
  parkDrafts();
  const result=await request('switch',{login,pin});
  clear(false);activeMode=result.mode;offerNearby=allowShare&&!!result.share;
  return signed(result);
}
let routeBack='start',routeLogin='',registrationName='';
async function welcome(){
  const initial=epoch;
  routeBack='start';routeLogin='';registrationName='';
  accounts=[];
  root.innerHTML='<p class="hint" role="status">Читаем настройки подключения…</p>';
  try{
    const {mode,accounts:saved,temporary:atRisk}=await request('preference');
    if(initial!==epoch)return;
    temporary=!!atRisk;
    if(mode!==null&&mode!==2&&mode!==4)throw Error('Неизвестный маршрут');
    accounts=saved||[];
    activeMode=mode??2;
    auth('start');
  }catch{
    if(initial!==epoch)return;
    activeMode=0;
    auth('welcome');
  }
}
async function beginAuth(step,login=''){
  const {ticket}=await request('prepare',{mode:activeMode});
  if(!ticket)throw Error('Не удалось сохранить маршрут');
  setToken(ticket);
  auth(step,login);
}
function routeOptions(selected){
  const captions={2:'Входной шлюз видит IP подключения.',4:'Tor работает после шлюза. Шлюз видит IP подключения. Соединение может занять больше времени.'};
  return [2,4].map(i=>`<label class="choice">${icon(i===4?'shield':'route')}<span><b>${modes[i]}</b><small>${captions[i]}</small></span><input type="radio" name="mode" value="${i}" required ${selected===i?'checked':''}></label>`).join('');
}
function personalLabel(){
  return data.proxy?(data.proxy.http?'HTTP':'SOCKS5')+' · '+data.proxy.mask:'Выкл.';
}
function connectionLabel(){
 return ({failed:'Нет связи со шлюзом',connecting:'Подключаемся…',listening:'Шлюз подтвердил приём',local:'Локальный приём'})[data.connection]||(data.routeFailed?'Нет связи со шлюзом':'Связь не подтверждена');
}
function connectionStatus(){
 return '<strong>'+connectionLabel()+'</strong>'+(data.routeFailed?link('retryRoute','Повторить'):'');
}
function routePreview(mode){
 const steps=data.paths?.[mode-1]||[],changing=mode!==data.mode;
 const last=data.lastDelivery?new Date(data.lastDelivery*1000).toLocaleString('ru-RU'):'пока нет';
 return '<div class="chain-title">'+(changing?'После сохранения':'Схема выбранного маршрута')+'</div><ol class="chain">'+steps.map(title=>'<li>'+esc(title)+'</li>').join('')+'</ol>'+
 '<p class="hint">Последняя квитанция о передаче · '+esc(last)+'</p><p class="hint">Схема описывает правило подключения. Адреса, логины и секреты скрыты.</p>';
}
function connectionContent(){
 const check=data.catalog?'<button type="button" class="link" data-a="checkServer" aria-controls="server-report">Проверить сервер</button><p class="hint" id="server-report" role="status" aria-live="polite"></p>':'';
 return '<div id="connection-status" role="status">'+connectionStatus()+'</div>'+check+'<p>Правило · '+esc(modes[data.mode])+'</p>'+
 form('route',routeOptions(data.mode)+'<p class="hint">Шлюз видит адрес подключения. Если выбран Tor, он запускается на шлюзе.</p>'+primary('Сохранить маршрут'))+
 '<div class="setting-card">'+row('proxy','link','Личный прокси',data.proxy?'Включён':'Выкл.')+
 (data.nearby?row('nearby','group','Передача поблизости',radioLabel()):'')+
 row('routing','route','Помощь по сети и ретранслятор',data.forwarding?'Вкл.':'')+'</div>'+
 '<details class="connection-detail"><summary>Диагностика и схема маршрута</summary><div id="route-preview">'+routePreview(data.mode)+'</div></details>';
}
function updateRoute(){
  const target=$('#route-preview');
  if(target&&data){
    const mode=Number($('form[data-op="route"] input[name=mode]:checked').value);
    target.innerHTML=routePreview(mode);

  }
}
let undoArchive=null;
function helpTopic(message){
 if(/перевод|кошел|xmr|баланс|комисси/i.test(message))return 3;
 if(/микрофон|камер|запис[ьи]|устройств[оа] занят/i.test(message))return 1;
 if(/парол|логин|восстанов|ключ профиля|войти/i.test(message))return 2;
 return /недоступ|нет связи|маршрут|достав|очеред|подключени|отправить/i.test(message)?0:null;
}
function helpLink(topic){
 return '<button class="link help-link" type="button" data-a="readHelp" data-key="'+topic+'">'+esc(guide.help[topic][0])+'</button>';
}
function readHelp(topic){
 const article=guide.help[topic];if(!article)return;
 const dialog=document.createElement('dialog');
 dialog.id='context-help';dialog.setAttribute('aria-labelledby','help-title');
 dialog.innerHTML='<header><h2 id="help-title">'+esc(article[0])+'</h2></header><div class="content"><p>'+esc(article[1])+'</p><button class="primary" type="button" autofocus>Вернуться</button></div>';
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);dialog.showModal();
}
function attachHelp(el,topic){
 if(topic!=null&&el.insertAdjacentHTML&&!el.querySelector?.('.help-link'))el.insertAdjacentHTML('beforeend',helpLink(topic));
}
function toast(message){
  undoArchive=null;
  const host=modal.open?modal:document.body;
  if($('#toast').parentElement!==host)host.append($('#toast'));
  clearTimeout(noticeTimer);
  const el=$('#toast'),next=localTerm(message);if(el.hidden||el.textContent!==next)el.textContent=next;el.hidden=false;
  const topic=helpTopic(message);
 attachHelp(el,topic);
 noticeTimer=setTimeout(()=>{if(!el.matches?.(':focus-within'))el.hidden=true},topic==null?4200:12000);
}
let pausedChat=null,authReason='',lastInput=Date.now();
// Keep drafts in this tab only. Never include a draft in state requests or browser storage.
const parked=new Map();
function parkDrafts(){
  if(!data?.me?.id)return;
  const items=new Map([...drafts].filter(([,text])=>text.trim()));
  if(items.size)parked.set(data.me.id,items);else parked.delete(data.me.id);
}
function clear(restart=true){
  undoStyle=null;
 document.querySelector?.('#context-help[open]')?.close?.();
 readingPositions.clear();lastNotice="";
  undoArchive=null;const notice=$('#toast');if(notice){notice.textContent='';notice.hidden=true}
  if(restart){pausedChat=null;authReason=''}
  accounts=[];
  cancelQuick();preparation=null;
  liveVersion++;liveId=livePhase="";phone.release();
  dropPreviews();
  setToken('');data=null;pending={};folder=chosen=query=inChat=previous='';filter='all';drafts.clear();replies.clear();committing.clear();lastCommit.clear();sending=Promise.resolve();older=[];
  activeMode=0;offerNearby=true;termsAccepted=false;seq++;activity=false;closeModal();if(restart)welcome();
}
async function request(op,fields={},credential=token){
  const old=epoch;
  let res;
  try{
    res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Messenger':'web','X-Nexora-UI':'2',...deviceHeader,...(termsAccepted?{'X-Messenger-Terms':'2026-12-20.1'}:{}),...(credential?{Authorization:'Bearer '+credential}:{})},
      body:JSON.stringify({op,...fields}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(['media','download'].includes(op)?180000:['restore_history','open_id'].includes(op)?95000:18000)});
  }catch{throw Error('Нет связи с локальным сервером. Проверьте запуск Nexora Web.')}
  if(old!==epoch)throw Error('Сеанс изменён');
  const uiVersion=res.headers?.get?.('x-nexora-ui');
  if(uiVersion&&uiVersion!=='2')throw Error('Версия интерфейса устарела. Обновите страницу Nexora.');
  const json=await res.json().catch(()=>({error:'Не удалось обработать запрос.'}));
  if(old!==epoch)throw Error('Сеанс изменён');
  if(json.expired){
    if(data?.lockMinutes&&Date.now()-lastInput>=data.lockMinutes*60000){
      void lockScreen('Заблокировано после простоя',true);
      throw Error('Нужен повторный вход');
    }
    clear();throw Error('Сеанс завершён. Войдите снова.');
  }
  if(json.error&&op!=='private_state'){
    const error=Error(json.error);
    if(Number.isSafeInteger(json.retry_after)&&json.retry_after>0)error.retryAfter=json.retry_after;
    throw error;
  }
  return json;
}
let keyGeneration=0;
const keyWarning='С ним можно сменить пароль. Не отправляйте его собеседникам или поддержке.';
const keyVisible=version=>version===keyGeneration&&!document.hidden&&document.hasFocus?.()!==false;
function concealKeys(){
  keyGeneration++;
  if(page==='issued'||page==='issuedLocked'){pending={};auth('issuedLocked')}
  if(['forgot','recovered','reset'].includes(page)){pending={};auth('forgot')}
  if(modal.querySelector?.('[data-profile-key],form[data-op=secret],form[data-op=rotate],form[data-op=restore]'))closeModal();
}
window.addEventListener('blur',concealKeys);
window.addEventListener('pagehide',concealKeys);
function auth(step,login=''){
  keyGeneration++;
  page=step;
  const register=step==='register';
  const consent=()=>{
    let html=step==='name'?'<div class="foot">'+link('terms','Оферта и политика конфиденциальности')+'</div>'+
      '<label class="agree"><input type="checkbox" id="accept-terms" required><span>Принимаю оферту и политику конфиденциальности.</span></label>':'';
    if(step!=='name'&&activeMode===2){
      const bluetooth=!!deviceHeader['X-Device'];
      const label=bluetooth?'Помогать передавать сообщения через Bluetooth':'Помогать передавать сообщения по локальной сети';
      const detail=bluetooth?'Устройство видно поблизости. Расходуются заряд и трафик. Фоновая работа включается отдельно.':'Пересылка расходует трафик. Для входа она не нужна.';
      html+='<label class="agree"><input type="checkbox" id="allow-nearby" '+(offerNearby?'checked':'')+'><span>'+label+'<small>'+detail+'</small></span></label>';
    }else if(step!=='name'&&activeMode===4){
      html+='<p class="hint">С Tor помощь другим пользователям отключена.</p>';
    }
    return html;
  };
  if(['login','register','reset'].includes(step))termsAccepted=false;
  let title='',desc='',body='',footer='';
  if(step==='start'){
    title='Добро пожаловать';
    const route='Подключение через Nexora'+(activeMode===4?' + Tor':'');
    body='<button type="button" class="primary" data-a="beginLogin">Войти</button>'+
      '<button type="button" class="primary secondary" data-a="beginRegister">Создать аккаунт</button>'+
      link('changeMode',route+' · Изменить');
    desc=authReason?esc(authReason):clientIntro();
  }else if(step==='welcome'){
    title='Как подключаться?';
    desc='Оба маршрута работают с любым ID Nexora.';
    if(!activeMode)desc='Не удалось прочитать маршрут. Выберите его заново.';
    body=routeOptions(activeMode)+
      '<details class="route-info"><summary>Как это работает</summary><p>Вы → шлюз Nexora → сервер → адресат</p><p>Вы → шлюз Nexora → Tor → сервер → адресат</p><p>При сбое Tor маршрут не сменится автоматически.</p></details>'+
      primary('Сохранить');
    if(activeMode)footer=link('cancelMode','Отмена');
  }else if(step==='login'||register){
    title=register?'Данные для входа':authReason?esc(authReason):'Вход в Nexora';
    desc=register?'Логин нужен для входа. Для связи отправьте другу свой ID.':clientIntro();
    body=link('changeMode',icon('route',17)+modes[activeMode]+' · Изменить')+loginField(login)+pass('password','Пароль',register);
    body+=register?'<p class="hint">Логин от 4 до 32 символов. Подойдут латинские буквы, цифры и знак _.</p>':`<div class="forgot">${link('forgot','Восстановить доступ')}</div>`;
    if(!register&&accounts.length)body=accountButtons(accounts)+body;
    body+=consent()+primary(register?'Продолжить':'Войти',true);
    body+=storageHelp();
    footer=register?'Уже есть аккаунт? '+link('login','Войти'):'Нет аккаунта? '+link('register','Создать аккаунт');
  }else if(step==='name'){
    title='Имя в чатах';desc='Имя видят собеседники. Публичный тег нужен для поиска. Его можно добавить позже, если доступен каталог.';
    body=nameField(registrationName)+consent()+primary('Зарегистрироваться',true);footer=link('register','Назад к регистрации');
  }else if(step==='forgot'){
    title='Восстановить доступ';
    desc='Ключ профиля позволяет узнать логин и сменить пароль, если профиль есть на этом устройстве. Сам ключ не возвращает историю.';
    body=field('secret','Ключ профиля','Вставьте ключ','key','password','','autocomplete="off" maxlength="128"')+
      '<p class="hint">Если профиля здесь нет, откройте Nexora на исходном устройстве.</p>'+primary('Проверить ключ',true);
    footer=link('login','Вернуться ко входу');
  }else if(step==='recovered'){
    title='Ваш логин';
    desc='<strong>'+esc(pending.login)+'</strong><br>Если помните пароль, войдите с ним. При смене пароля старый ключ перестанет действовать.';
    body=primary('Задать новый пароль');
    footer=link('login','Войти с прежним паролем');
  }else if(step==='reset'){
    title='Новый пароль';desc='Ваш логин — '+esc(pending.login)+'. После смены пароля вы получите новый ключ профиля.';
    body=pass('password','Новый пароль',true)+consent()+primary('Сменить пароль и войти');footer=link('login','Войти с прежним паролем');
  }else if(step==='issuedLocked'){
    title='Ключ профиля скрыт';desc='Чтобы снова увидеть ключ, подтвердите пароль профиля.';
    body=pass()+primary('Показать ключ профиля',true)+link('savedKey','Уже сохранил ключ · Продолжить');
  }else if(step==='issued'){
    title='Ключ профиля';desc=keyWarning;
    body=secretBox(pending.secret)+link('hideKey','Скрыть ключ')+'<label class="agree"><input type="checkbox" required> Я сохранил ключ</label>'+primary('Продолжить',true);
  }

  if(step==='issued')pending={};
  root.innerHTML=`<div class="auth">
    <section class="scene">${brand}<h1>Ваши слова.<br><em>Ваш маршрут.</em></h1></section>
    <section class="entry">
      <div class="theme-switch">${themeButton()}</div>
      <div class="form-box">${!canStoreTab&&['start','login','register'].includes(step)?tabExplanation():''}${temporary?'<aside class="storage-warning" role="status">'+storageWarning(false)+'</aside>':''}<h2>${title}</h2><p class="desc">${desc}</p>${form(step,body)}
      ${footer?`<div class="foot">${footer}</div>`:''}</div>
      <div class="privacy">${icon('shield',16)} ${temporary?'Локальная версия · Временная база':'Локальное подключение'}</div>
    </section></div>`;
}
function secretBox(value,label='Скопировать ключ'){return `<div class="secret"><code>${esc(value)}</code>${ib('copy','copy',label)}</div>`}
function themeButton(){return document.body.classList.contains('light')?ib('theme','moon','Тёмная тема'):ib('theme','sun','Светлая тема')}
async function signed(result,version=keyGeneration){
  setToken(result.token);pending={};registrationName='';
  if(!deviceHeader['X-Device'])try{sessionStorage.setItem('nexora.session',token)}catch{}
  if(result.secret){if(!keyVisible(version))return auth('issuedLocked');pending.secret=result.secret;auth('issued');return}
  await enter();
}
async function enter(){
  pending={};page='chats';data=null;previous='';lastInput=Date.now();authReason='';
  const generation=epoch;
  $('#app').innerHTML='<div class="empty" role="status">Загружаем чаты…</div>';
  try{await refresh()}catch(e){
    if(epoch===generation&&!data)$('#app').innerHTML='<div class="empty" role="status">Не удалось загрузить список чатов. '+link('retryList','Повторить')+'</div>';
    throw e;
  }
  if(generation!==epoch||!data)return;
  const place=pausedChat;pausedChat=null;
  const previousDrafts=parked.get(data.me.id);
  if(previousDrafts){
    parked.delete(data.me.id);
    for(const [key,text] of previousDrafts)drafts.set(key,text);
    list();
  }
  if(place&&data.me.id&&data.me.id===place.owner){
    if(place.key&&data.chats.some(c=>c.key===place.key)){
      await select(place.key);
      if(generation!==epoch||!data)return;
      const history=$('.history');
      if(history)history.scrollTop=place.y;
    }
  }
  const sharing=initialSharing(data,offerNearby);
  offerNearby=false;
  if(!sharing)return;
  try{
    await request(sharing.op,sharing.fields);
    await refresh();
  }catch(e){toast(e.message)}
}
function initialSharing(state,allowed){
  if(!allowed||state.mode!==2||state.proxy)return null;
  if(deviceHeader['X-Device'])return {op:'nearby',fields:{enabled:true,background:false}};
  return {op:'volunteer',fields:{bind:'auto'}};
}
const sessionRows=()=>row('lockDevice','lock','Заблокировать приложение')+
  row('switchAccount','group','Сменить аккаунт')+row('logout','logout','Выйти')+tabExplanation();
async function logout(){
  const group=data?.tabGroup;
 await request('logout');
 shareLogout(group);
  parked.clear();
  clear();
}
async function lockScreen(reason='Приложение заблокировано',expired=false){
  if(!data||page!=='chats')return;
  const old=token,mode=activeMode||data.mode,login=data.me.login;
 shareLogout(data.tabGroup);
  const saved=data.accounts||[],usePin=saved.some(([name,pin])=>name===login&&pin);
  parkDrafts();
  pausedChat={key:chosen,owner:data.me.id,y:$('.history')?.scrollTop||0};
  page='locking';clear(false);
  root.replaceChildren();
  root.textContent=reason;
  authReason=reason;activeMode=mode;offerNearby=false;
  accounts=saved.filter(([name,pin])=>name!==login||pin);
  const revision=epoch;
  try{
    if(!expired)await request('lock',{},old);
    if(revision!==epoch)return;
    await beginAuth('login',login);
    if(usePin&&!document.hidden)await action('switch',{dataset:{key:login}});
  }catch{
    if(revision!==epoch)return;
    authReason='Блокировка. Проверьте локальное подключение и войдите снова.';
    await welcome();
  }
}
function idleLock(){
  const limit=data?.lockMinutes;
  if(limit&&Date.now()-lastInput>=limit*60000){
    void lockScreen('Заблокировано после простоя');
    return true;
  }
  return false;
}
setInterval(idleLock,1000);

function avatar(c,big=false){
 const channelIcon=c.room?.publishing?.icon;
 if(c.room?.channel&&channelIcon&&channelIcon.length<=18000&&/^[a-zA-Z0-9+/]+=*$/.test(channelIcon))return '<img class="avatar '+(big?'big':'')+'" alt="" src="data:image/png;base64,'+channelIcon+'">';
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
const sub=c=>c.blocked?'Заблокирован':c.key==='#saved'?'Личные заметки':c.room?(c.room.channel?'Канал':'Группа')+' · '+(c.room.publishing?.total||c.room.users.length)+' уч.':c.peer?'Личная переписка · '+modes[data.mode]:'Личная переписка';
const person=(c,act='select')=>`<button type="button" class="person" data-a="${act}" data-key="${esc(c.key)}">${avatar(c)}<span><b>${esc(c.name)}</b><small>${esc(sub(c))}</small></span>${icon('chevron',16)}</button>`;
const languages=['Русский','English','Español','Deutsch','Українська'];
function localTerm(s,lang=data?.language||0){
 return lang&&Object.hasOwn(labels,s)?labels[s][lang-1]||s:s;
}
function messageCount(n,lang=data?.language||0){
 const many=n%100>=11&&n%100<=14;
 const one=lang===0||lang===4?!many&&n%10===1:n===1;
 return n+' '+localTerm(one?'сообщение':!many&&n%10>=2&&n%10<=4?'сообщения':'сообщений',lang);
}
const translatedNodes=new WeakMap();
let lastLanguage=0;
function translatedPart(node,part,text,language){
 const record=translatedNodes.get(node),previous=record?.get(part);
 const source=previous?.value===text?previous.source:text;
 if(!Object.hasOwn(labels,source)){record?.delete(part);return text}
 const value=localTerm(source,language);
 const slots=record||new Map();
 slots.set(part,{source,value});
 if(!record)translatedNodes.set(node,slots);
 return value;
}
function translateControls(){
  const language=data?.language||0;
  document.documentElement.lang=['ru','en','es','de','uk'][language];
  if(!language&&!lastLanguage)return;
 lastLanguage=language;

 for(const node of document.querySelectorAll('button.icon[aria-label],button.icon[title],.details[title],.receipt,.section-grid')){
  for(const name of ['title','aria-label']){
   const label=node.getAttribute(name);
  }
 }
  for(const node of document.querySelectorAll('dialog h2,dialog .style-title,dialog .setting-options button,dialog .profile-actions button,dialog button[data-a=gallery],dialog .section-grid button span,dialog button[data-a=copyChatId],dialog .row>span,dialog .row,dialog .primary,dialog .link,dialog .field>label,#tabs button,button[data-a=back],button[data-a=send]')){
    if(node.closest('.bubble,.person,[data-post] .selection,#bank h2,.destination-card,.chat,.info-identity h3,[data-a=select],[data-a=forwardTarget],[data-a=switch],[data-a=byId],[data-a=pack],[data-a=pickFolder],[data-a=addMember]')||node.dataset.pack||node.dataset.a==='setLang')continue;
    for(const child of node.childNodes)if(child.nodeType===3){
      const value=translatedPart(child,"text",child.nodeValue.trim(),language);
      if(value&&value!==child.nodeValue.trim())child.nodeValue=value;
    }
  }
  for(const input of document.querySelectorAll('input[placeholder],textarea[placeholder]')){
 const value=translatedPart(input,"placeholder",input.placeholder,language);if(value!==input.placeholder)input.placeholder=value;
 }
}
function sharingStatus(state){
  if(state.proxy)return 'Помощь отключена из-за личного прокси';
  if(state.mode===4)return 'Помощь отключена из-за Tor';
  if(state.forwarding)return 'Локальная сеть · пересылка включена';
  if(deviceHeader['X-Device'])return 'Bluetooth · '+(radioLabels[state.nearby]||'Недоступен');
  return 'Локальная сеть · пересылка выключена';
}
function routeWarning(mode,failed,queued=0){
 if(queued>0)return '<button type="button" data-a="outbox" class="queue-notice">'+(failed?'Нет связи · ':'')+'В очереди · '+Number(queued)+' ›</button>';
 if(!failed)return '';
 const label=mode===4?'Маршрут через Tor недоступен':'Нет связи с сервером';
 return '<span>'+label+'</span>'+link('retryRoute','Повторить')+link('route','Изменить подключение');
}
function outboxRows(items){
 return items.map(m=>{
  const c=data.chats.find(x=>x.key===m.key);if(!c)return '';
  return '<div class="queued-row"><span><b>'+esc(c.name)+'</b><small>'+(m.file?'Вложение':'Сообщение')+' · '+esc(new Date(m.at*1000).toLocaleString('ru-RU'))+'</small></span>'+
   (m.active?'<small>Передаётся</small>':'<button data-a="cancelQueued" data-key="'+esc(m.key)+'" data-id="'+esc(m.id)+'">Отменить</button>')+'</div>';
 }).join('')||'<p class="empty">Очередь пуста</p>';
}
async function outbox(){
 const seq=keyGeneration,session=epoch;
 const {items}=await request('outbox');
 if(seq!==keyGeneration||epoch!==session)return;
 panel('Очередь отправки','<p class="hint">Файлы могут потребовать повтора. LAN и Bluetooth передают только короткий текст до 1024 байт без вложений при доступном соседе. Доставка подтверждается квитанцией.</p>'+
 '<div id="pending-outbox">'+outboxRows(items)+'</div>'+((data.outbox||0)>100?'<p>Показаны первые 100 сообщений.</p>':'')+link('outbox','Обновить')+row('route','route','Подключение'));
}
let lastNotice='';
function shell(){
  root.innerHTML=`<div id="route-warning" role="status"></div><div class="workspace">
    <nav class="folder-rail" aria-label="Папки"></nav>
    <aside><header>${ib('menu','menu','Главное меню')}<h2>Чаты</h2>${ib('new','write','Новый чат','accent')}</header>
      <div class="input search">${icon('search',19)}<input type="search" aria-label="Поиск чатов" placeholder="Имя контакта, @тег или полный ID" maxlength="1500"></div>
      <nav id="mobile-folders" aria-label="Папки"></nav><nav id="tabs" aria-label="Фильтры чатов"></nav><div class="chats"></div>
      <div id="sharing-status" role="status"></div>
      <footer id="account"></footer>
      <div class="splitter" tabindex="0" role="separator" aria-label="Ширина списка чатов" aria-orientation="vertical" title="Потяните границу. Двойной щелчок для сброса"></div>
    </aside>
    <section class="conversation"></section>
  </div>`;
  setupSplitter($('.splitter'));
}
function setupSplitter(grip){
  const grid=grip.closest('.workspace'),rail=grid.querySelector('.folder-rail'),aside=grid.querySelector('aside');
  let desired;
  function fit(){
    const max=Math.min(520,Math.max(248,grid.clientWidth-rail.offsetWidth-397));
    const normal=data?.theme?.display?.wide?420:Math.max(248,Math.min(362,grid.clientWidth*.285));
    const width=Math.round(Math.max(248,Math.min(desired??normal,max)));
    grid.style.setProperty('--list-width',width+'px');
    grip.setAttribute('aria-valuemin','248');grip.setAttribute('aria-valuemax',String(max));
    grip.setAttribute('aria-valuenow',String(width));
  }
  grip.onpointerdown=e=>{if(e.button===0)grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId))return;
    desired=e.clientX-aside.getBoundingClientRect().left;fit();
  };
  grip.ondblclick=()=>{desired=undefined;fit()};
  grip.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End','Enter'].includes(e.key))return;
    e.preventDefault();
    desired=e.key==='Enter'?undefined:e.key==='Home'?248:e.key==='End'?520:aside.offsetWidth+(e.key==='ArrowRight'?12:-12);
    fit();
  };
  grip.resetWidth=()=>{desired=undefined;fit()};new ResizeObserver(fit).observe(grid);fit();
}
// Do not rebuild unchanged lists on a receipt, presence or timer update.
// Keep cached markup on the node so it disappears with the session.
function updateList(selector,html){
  const node=$(selector);
  if(node.lastHtml===html&&node.lastLanguage===data.language)return;
  node.lastLanguage=data.language;
 if(selector==='.chats'&&node.childElementCount){
  const next=document.createElement('template');next.innerHTML=html;
  reconcileRows(node,next.content);
 }else node.innerHTML=html;
  node.lastHtml=html;
}
function contactRequests(){
  return data.chats.filter(c=>c.incomingRequest&&!c.blocked&&!c.room&&c.key.startsWith('peer:'));
}
function receipt(m,interactive=true){
  const [label,glyph]=m.viewed?['Прочитано','done']:
    m.restored?['Из истории. Доставка не подтверждена','clock']:
    m.queueExpired?['Срок истёк. Доставка не подтверждена','expired']:
    m.delivered?['Доставлено','check']:
    m.queued?['В очереди на сервере','serverQueue']:
    m.lastFailure?[localTerm('Не отправлено')+' · '+new Date(m.lastFailure*1000).toLocaleTimeString(),'close']:
    m.sent?['Отправлено','check']:['Ждёт сети · В очереди на устройстве','clock'];
  const action=interactive&&m.id?' role="button" tabindex="0" data-a="deliveryInfo"':'';
  const text=esc(localTerm(label));
  return '<span class="receipt"'+action+' aria-label="'+text+'" title="'+text+'">'+icon(glyph,16)+'</span>';
}
function spokenChat(c){
 const draft=drafts.get(c.key)?.trim();
 const preview=data.hidePreview?localTerm(draft?'Черновик':'Содержимое скрыто'):draft?localTerm('Черновик')+' · '+draft.slice(0,96):c.last;
 return [c.name,c.unread?localTerm('Непрочитанные')+' · '+messageCount(c.unread):'',c.mention?localTerm('Вас упомянули'):'',preview,c.at?shortTime(c.at):'',c.muted?localTerm('Без звука'):''].filter(Boolean).join(', ');
}
function chatPreview(c){
  const text=drafts.get(c.key)?.trim();
  if(text)return '<small class="draft"><strong>'+localTerm('Черновик')+'</strong>'+(data.hidePreview?'':' · '+esc(text.slice(0,96).replace(/[\r\n]/g,' ')))+'</small>';
  if(data.hidePreview&&c.last)return '<small>'+localTerm('Содержимое скрыто')+'</small>';
 return '<small>'+(c.mine&&c.key!=='#saved'?receipt(c,false):'')+(c.mine&&!c.room?.channel&&c.key!=='#saved'?'Вы: ':'')+esc(c.last||sub(c))+'</small>';
}
let draftFrame;
function refreshDraft(){
  if(draftFrame)return;
  draftFrame=requestAnimationFrame(()=>{
    draftFrame=0;
    if(!data||page!=='chats')return;
    const c=current(),line=c&&document.querySelector('.chat.selected .chatline + .chatline small');
    if(line){
      line.closest?.(".chat")?.setAttribute("aria-label",spokenChat(c));line.outerHTML=chatPreview(c);
      $('.chats').lastHtml=null;
    }
  });
}
const publicationHint=()=>({ready:'ID опубликован. В QR-коде только ваш ID.',failed:'Шлюз не подтвердил ID. Повторим автоматически.',stopped:'Приём выключен. Для новых сообщений включите его.'}[data.publication]||'Ждём подтверждения ID. Друг может пока не найти вас.');
const publicIdQuery=raw=>raw.match(/^\p{White_Space}*(m1-[a-f0-9]{32})\p{White_Space}*$/iu)?.[1].toLowerCase()||null;
const addressInput=raw=>raw.replace(/^\p{White_Space}+|\p{White_Space}+$/gu,'');
const exactQuery=q=>/^@[a-z][a-z0-9_]{3,31}$|^ch-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(q);
function destinations(raw){
  raw=addressInput(raw);
  const q=raw.startsWith('@')?raw.replace(/[A-Z]/g,c=>c.toLowerCase()):raw.toLowerCase(),directory=data.bank?.directory;
  const active=directory?.query===q?directory:null;
  const known=new Map(data.contacts.map(p=>[p.key,p])),groups=new Map(),ids=new Set();
  const add=(category,c,id,action,key,verb)=>{
    if(id&&ids.has(id))return;
    if(id)ids.add(id);
    if(!groups.has(category))groups.set(category,[]);
    const detail=verb+(id?' · …'+id.slice(-12):'');
    groups.get(category).push('<button type="button" class="person" data-a="'+action+'" data-key="'+esc(key)+'">'+avatar(c)+'<span><b>'+esc(c.name)+'</b><small>'+esc(detail)+'</small></span></button>');
  };
  const chats=new Map(data.chats.map(c=>[c.key,c]));
  for(const [key,c] of known)if(!chats.has(key))chats.set(key,c);
  for(const c of chats.values()){
    const channel=c.room?.channel;
    const id=channel?'ch-'+c.key.split(':')[1]:c.id||known.get(c.key)?.id||'';
    const pub=c.room?.publishing;
    if(c.blocked||!(c.name.toLowerCase().includes(q)||q===id||pub?.listed&&pub.tag&&q==='@'+pub.tag))continue;
    add('Мои чаты',c,id,'select',c.key,'Открыть');
  }
  const id=publicIdQuery(raw)||active?.person?.id;
  if(id&&id!==data.me.id)add('Люди',{key:id,name:q.startsWith('@')?q:'По полному ID'},id,'found',id,'Написать');
  for(const c of [active?.local,active?.remote]){
    if(!c)continue;
    const id='ch-'+c.room.split(':')[1];
    add('Каналы',{key:id,name:c.tag?'@'+c.tag:'Канал по ID',room:{channel:true}},id,'joinLink',id,'Вступить');
  }
  if(/^nexora:\/\/join\/m1-[a-f0-9]{32}\/(?:net)?room:[a-f0-9-]{36}\/[a-f0-9-]{36}(?:#[gc]\.[A-Za-z0-9_-]{1,256})?$/.test(raw))
    add('Приглашение',{key:'invite',name:'Проверить ссылку'},raw.split('/')[4],'joinLink',raw,'Вступить');
  if(raw.startsWith('msg1.'))add('Код прямой связи',{key:'code',name:'Содержит сетевой адрес'},'','directCode',raw,'Проверить');
  let html='';
  if(exactQuery(q)){
    if(active?.status==='loading')html='<p class="hint" role="status">Поиск в каталоге…</p>';
    else html='<button type="button" class="add" data-a="byId" data-key="'+esc(q)+'">'+(active?'Обновить результаты':'Найти в каталоге')+'</button>';
    if(active?.status==='unavailable')html+='<p class="hint" role="status">Каталог недоступен. Повторите позже.</p>';
    if(active?.status==='partial')html+='<p class="hint" role="status">Поиск людей по тегу недоступен. Вставьте полный ID.</p>';
  }
  for(const [category,hits] of [...groups].sort(([a],[b])=>a.localeCompare(b,'ru')))html+='<h3>'+category+'</h3>'+hits.join('');
  if(!groups.size&&(!exactQuery(q)||active?.status==='ready'))html+='<p class="empty">'+(q.startsWith('nexora://')?'Проверьте ссылку приглашения':'Ничего не найдено')+'</p>';
  if(!groups.size&&(!exactQuery(q)||active&&active.status!=='loading'))html+=link('clearLookup','Очистить запрос и фильтры');
  return '<div class="destinations">'+html+'</div>';
}
function updateFinder(){
  const field=$('form[data-op=open_id] [name=id]');
  if(!field)return;
  const q=addressInput(field.value);
  updateList('#matches',q?destinations(q):'');
  $('#new-options').hidden=!!q;
}
function list(){
  if(!data)return;
  if(folder&&!data.folders?.includes(folder))folder='';
  updateList('.folder-rail',['',...(data.folders||[])].map(name=>{
    const title=esc(name||'Все чаты');
    return `<button data-a="folder" data-key="${esc(name)}" title="${title}" aria-label="${title}" aria-pressed="${folder===name}">${icon(name?'folder':'chat',23)}<span>${title}</span></button>`;
  }).join(''));
  updateList('#mobile-folders',data.folders?.length?$('.folder-rail').lastHtml:'');
  const tabs=filter==='archive'?[['all','← Все чаты']]:[['all','Все'],['unread','Непрочитанные'],['groups','Группы'],['channels','Каналы']];
  const inFolder=c=>!folder||c.folder===folder;
  const unread=data.chats.reduce((n,c)=>n+(!inFolder(c)||c.archived||c.muted?0:c.unread),0);
  updateList('#tabs',tabs.map(([id,label])=>`<button data-a="filter" data-key="${id}" class="${filter===id?'active':''}">${label}${id==='unread'&&unread?`<i>${unread}</i>`:''}</button>`).join(''));
  const q=query.toLowerCase().trim();
  const chats=data.chats.filter(c=>inFolder(c)&&(filter==='archive'?c.archived:!c.archived)&&
    (filter!=='unread'||c.unread)&&(filter!=='groups'||c.room&&!c.room.channel)&&(filter!=='channels'||c.room?.channel));
  const visible=q?[]:chats;
  visible.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(b.at||0)-(a.at||0));
  let rows=visible.map(c=>`<button class="chat ${c.key===chosen?'selected':''}" data-key="${esc(c.key)}" data-a="select" aria-current="${c.key===chosen}" aria-label="${esc(spokenChat(c))}">${avatar(c)}
<span><span class="chatline"><b class="thread-name">${chatMarks(c)}<span>${esc(c.name)}</span></b><time>${c.at?shortTime(c.at):''}</time></span>
    <span class="chatline">${chatPreview(c)}${c.mention?'<span class="mention" role="img" aria-label="Вас упомянули" title="Вас упомянули">@</span>':''}${c.unread?`<i>${c.unread}</i>`:c.pinned?icon('pin',15):''}</span></span></button>`).join('')||
    `<p class="empty">${q?'Ничего не найдено':filter==='archive'?'Архив пуст':filter==='unread'?'Все сообщения прочитаны':'Здесь пока нет чатов'}</p>`+
      (folder||filter!=='all'||q?link('showAll','Показать все'):'');
  if(!q&&folder&&!chats.length&&filter==='all')rows='<p class="empty">В папке пока нет чатов</p>'+link('fillFolder','Добавить чат');
  if(q)rows=destinations(query);
  if(!q&&filter==='all'&&!folder&&data.chats.every(c=>c.key==='#saved'))rows+=`<button class="add" data-a="new">${icon('plus',18)} Написать по ID</button>`+link('myId','Поделиться моим ID · QR');
  if(!folder&&!q&&filter==='all'){
    const archived=data.chats.filter(c=>c.archived);
    if(archived.length)rows=`<button class="chat archive-entry" data-a="filter" data-key="archive">${icon('archive',23)}<span><b>Архив чатов</b><small>${esc(data.hidePreview?'Содержимое скрыто':archived.slice(0,3).map(c=>c.name).join(', '))}</small></span><i>${archived.length}</i></button>`+rows;
  }
  const incoming=contactRequests();
  if(!q&&incoming.length)rows=link('requests','Запросы на переписку · '+incoming.length)+rows;
  const column=$('.chats'),key=JSON.stringify([folder,filter,q]);
  const keep=key===column.listKey&&column.lastHtml!==rows;
  const anchor=keep&&Array.from(column.children).find(el=>el.offsetTop+el.offsetHeight>column.scrollTop&&el.dataset.key);
  const oldTop=anchor?anchor.offsetTop-column.scrollTop:0;
  updateList('.chats',rows);
  if(column.listKey!==key){column.listKey=key;column.scrollTop=0}
  else if(anchor){
    const same=Array.from(column.children).find(el=>el.dataset.key===anchor.dataset.key);
    if(same)column.scrollTop=same.offsetTop-oldTop;
  }
  const target=deviceHeader['X-Device']&&data.nearby?'nearby':'routing';
  updateList('#sharing-status',link(target,sharingStatus(data)));
  updateList('#account',(data.nearby&&data.nearby!=='off'?ib('nearby','group','Bluetooth · '+radioLabel(),'accent'):'')+(data.forwarding?ib('noForward','group','Пересылка активна · остановить','accent'):'')+`<button data-a="profile">${avatar(me())}<span><b>${esc(data.me.name)}</b><small>${esc(data.me.login)}</small></span></button>${ib('settings','sliders','Настройки')}`);
}
const canConnect=c=>!!c.peer&&!c.room&&c.key.startsWith('peer:')&&!c.blocked;
function headerTools(c){
  return ib('find','search','Поиск в переписке','wide-action')+
    (canConnect(c)?ib('audioCall','phone','Позвонить')+ib('videoCall','video','Видеозвонок','wide-action')+ib('private','link','Прямой чат','direct-action'):'')+
    ib('info','dots','Ещё · о чате');
}
function drawThread(force=false){
  const c=current(),main=$('.conversation');
  $('.workspace').classList.toggle('view-chat',!!c);
  if(!c){
    cancelQuick();dropPreviews();
    main.innerHTML=`<div class="intro"><img src="/mark.svg" width="72" height="72" alt=""><h2>Начните общение</h2><p>Введите ID собеседника или поделитесь своим.</p>
      <button class="primary" data-a="new">${icon('write',19)} Написать по ID</button>${link('copyId','Скопировать ID')}${link('myId','Поделиться моим ID · QR')}</div>`;
    inChat='';return;
  }
  const status=c.key==='#support'?'Чтобы ответить, нажмите на имя отправителя':c.blocked?'Контакт заблокирован':c.canWrite===false?'Только чтение · публикации доступны редакторам':'';
  const reset=inChat!==chosen||!$('.history');
  if(reset){
    cancelQuick();dropPreviews();
    main.innerHTML=`<header>${ib('back','back','К списку чатов','mobile')}<button class="details" data-a="info" title="Открыть карточку чата"></button><div class="header-tools"></div></header>
      <section class="find" hidden>
      <div class="input">${icon('search',18)}<input type="search" aria-label="Поиск по истории" placeholder="Поиск по истории">${link('find','Вернуться')}</div>
      <div class="find-fields"><input type="date" aria-label="Дата сообщения"><select aria-label="Тип вложения"><option value="">Все типы</option><option value="image">Фото</option><option value="video">Видео</option><option value="voice">Голосовые</option><option value="round">Кружки</option><option value="link">Ссылки</option><option value="file">Файлы</option><option value="sticker">Стикеры</option></select></div>
      <div class="find-results"><output role="status"></output><button aria-label="Предыдущее совпадение" data-a="hitPrev">↑</button><button aria-label="Следующее совпадение" data-a="hitNext">↓</button></div>
      <button type="button" class="link" data-a="older" hidden>Искать дальше</button></section>
      <button class="pinned-banner" data-a="pinnedList" hidden></button><div class="reading-pane"><div class="history"></div><button hidden class="to-end" data-a="toEnd" aria-label="Вниз к новым сообщениям">↓</button></div><div class="compose"></div>`;
    inChat=chosen;
  }
  updateList('.header-tools',headerTools(c));
  updateList('.details',avatar(c)+`<span><b>${esc(c.name)}</b><small>${c.ttl?'Автоудаление · '+ttlLabel(c.ttl)+' · ':''}${esc(sub(c))}</small></span>`);
  const bar=$('.compose');
  if(status){
    cancelQuick();
    bar.innerHTML=`<small>${status}</small>`;
  }else if(!$('#message')){
    bar.innerHTML=publisher(c)+`<form id="send-post" data-op="send">${ib('attach','clip','Прикрепить файл или записать видео')}${ib('pack','sticker','Стикеры')}<textarea id="message" rows="1" name="text" aria-label="Сообщение" placeholder="Написать сообщение…" aria-describedby="remaining"></textarea>${ib('smile','smile','Эмодзи','smile-icon')}${quickButton()}<button class="send" title="${c.room?.channel?'Опубликовать':'Отправить'}" aria-label="${c.room?.channel?'Опубликовать':'Отправить'}">${icon('send',21)}</button></form><output id="remaining" hidden></output><small id="committing" aria-live="off" hidden></small>`;
    $('#message').value=drafts.get(chosen)||'';
    resizeMessage();
    if(reset&&innerWidth>720&&!modal.open)$('#message').focus();
  }
  if(!status){
    const hint=firstMessageHint(c);
    let note=bar.querySelector('#first-text');
    if(hint&&!note){
      bar.insertAdjacentHTML('afterbegin','<small role="status" id="first-text"></small>');
      note=bar.querySelector('#first-text');
      note.textContent=hint;
      $('#message').setAttribute('aria-describedby','first-text remaining');
    }else if(!hint&&note){
      note.remove();
      $('#message').setAttribute('aria-describedby','remaining');
    }
commitHint(chosen,0);
drawReply();
    transferBar();
    const retry=bar.querySelector(':scope > [data-a="retry"]');
    if(!c.upload&&c.waiting&&!data.busy&&!c.autoRetry&&!retry)bar.insertAdjacentHTML('beforeend',link('retry','Повторить отправку'));
    if(c.upload||!c.waiting||data.busy||c.autoRetry)retry?.remove();
  }
  const pins=$('.pinned-banner');
  pins.hidden=!data.pins.length;
  pins.innerHTML=data.pins.length?icon('pin',16)+' Закреплённые · '+data.pins.length+' <span>'+esc(data.pins[0].label)+'</span>':'';
  renderHistory(reset);
}
function firstMessageHint(c){
 return c.firstText?'Сначала отправьте текст. Вложения отправятся после подтверждения доставки.':'';
}
function publisher(c){
 if(!c.room?.channel||!c.canWrite)return '';
 return '<div class="publisher">'+avatar(c)+'<span>Публикация от имени <b>'+esc(c.name)+'</b></span><button type="submit" form="send-post" class="primary" disabled>Опубликовать</button></div>';
}
function channelByline(c,m){
 if(m.channelSource){
   const [name,icon]=m.channelSource;
   return '<strong class="source-label">'+avatar({key:m.id,name,room:{channel:true,publishing:{icon}}})+'Переслано · '+esc(name)+'</strong>';
 }
 return '<strong class="source-label">'+avatar(c)+esc(c.name)+'</strong>';
}
function participants(c){
 if(!c?.room?.users||c.room.channel)return [];
 return c.room.users.map(key=>{
 const known=[...data.chats,...data.contacts].filter(p=>p.key===key);
 if(known.some(p=>p.blocked))return;
 const p=key===data.me.login?data.me:known.find(p=>p.id);
 if(!p?.id)return;
 return {...p,key};
 }).filter(Boolean);
}
function mentionToken(p,people){
 return people.some(q=>q.key!==p.key&&q.name.toLowerCase()===p.name.toLowerCase())||p.name==='Контакт'?p.id:p.name;
}
function groupByline(c,m){
 const p=participants(c).find(p=>p.key===m.from);
 return p?'<button type="button" class="source-label" data-a="participant" data-key="'+esc(p.key)+'">'+avatar(p)+esc(p.name)+'</button>':'<strong>Участник</strong>';
}
function groupMentions(text){
 if(!text.includes('@m1-'))return esc(text);
 const people=participants(current());
 if(!people.length)return esc(text);
 return text.split(/(@m1-[a-f0-9]{32}\b)/ig).map(token=>{
 const p=people.find(p=>token==='@'+p.id);
 return p?'<button type="button" class="link" data-a="participant" data-key="'+esc(p.key)+'">@'+esc(p.name)+' · '+esc(p.id.slice(-6))+'</button>':esc(token);
 }).join('');
}
function suggestMembers(m){
 const end=m.selectionStart??m.value.length;
 const q=m.value.slice(0,end).match(/(?:^|\s)@([^\s@]*)$/u)?.[1]?.toLowerCase();
 const found=q==null?[]:participants(current()).filter(p=>p.key!==data.me.login&&(p.name+' '+p.id).toLowerCase().includes(q));
 const old=$('#mention-list');
 if(!found.length){old?.remove();return}
 if(!old)m.form.insertAdjacentHTML('beforebegin','<div id="mention-list"></div>');
 updateList('#mention-list',found.map(p=>'<button type="button" class="roster-row" data-a="insertMember" data-key="'+esc(p.key)+'">'+avatar(p)+'<span>'+esc(p.name)+'<small>'+esc(p.id)+'</small></span></button>').join(''));
}
function postAuthor(m){
  if(current()?.room?.channel)return current().name;
  return m.from===data.me.login?data.me.name:[...data.contacts,...data.chats].find(c=>c.key===m.from)?.name||'Участник';
}
function quote(id,m){
  if(!m||m.deleted||m.expires&&m.expires*1000<=Date.now())return '<span class="quote missing">Сообщение недоступно</span>';
  const excerpt=m.text?.trim().split(/[\r\n]/)[0].slice(0,100)||'Вложение';
  return `<button type="button" class="quote" data-a="jump" data-key="${esc(id)}"><b>${esc(postAuthor(m))}</b> · ${esc(excerpt)}</button>`;
}
function drawReply(){
  const form=$('#message')?.form;if(!form)return;
  const id=replies.get(chosen),old=$('.compose .reply-bar');
  if(!id){old?.remove();return}
  const html=quote(id,messageById(id))+ib('cancelReply','close','Отменить ответ');
  if(old){if(old.innerHTML!==html)old.innerHTML=html}
  else form.insertAdjacentHTML('beforebegin','<div class="reply-bar">'+html+'</div>');
}
async function sendWithReply(op,fields){
  const key=fields.key,id=replies.get(key),generation=epoch;
  await request(op,{...fields,reply_to:id});
  if(generation===epoch&&id&&replies.get(key)===id){replies.delete(key);if(key===chosen)drawReply()}
}
function liveHistory(rows,now=Date.now()){
  return [...new Map(rows.map(m=>[m.id,m])).values()].filter(m=>!m.reaction&&!m.deleted&&(!m.expires||m.expires*1000>now));
}
function dateKey(stamp){
  const at=new Date(stamp*1000);
  return [at.getFullYear(),String(at.getMonth()+1).padStart(2,'0'),String(at.getDate()).padStart(2,'0')].join('-');
}
function historyHits(items,term,date,kind){
  const q=term.trim().toLowerCase();
  if(!q&&!date&&!kind)return [];
  return items.filter(m=>(!date||dateKey(m.at)===date)&&(!q||[m.text,...m.files.map(f=>f.name)].some(t=>t.toLowerCase().includes(q)))&&
    (!kind||(kind==='link'?/(?:^|\s)(?:https?|nexora):\/\//i.test(m.text):m.files.some(f=>f.kind===kind||kind==='video'&&f.kind==='gif')))).map(m=>m.id);
}
function pickHit(ids,current,step){
  if(!ids.length)return null;
  const i=ids.indexOf(current);
  return ids[((i<0?ids.length-1:i)+ids.length+step)%ids.length];
}
function markHistory(items,step=0,changed=false){
  const line=$('.find'),box=$('.history');
  if(!line||!box)return;
  const term=$('.find input').value.trim(),date=$('.find input[type=date]').value,kind=$('.find select').value;
  const ids=line.hidden?[]:historyHits(items,term,date,kind);
  const target=pickHit(ids,changed?null:line.hit,step);
  const old=box.querySelector('.history-hit');
  if(old&&old.dataset.post!==target)old.classList.remove('history-hit');
  const label=ids.length?(ids.indexOf(target)+1)+' из '+ids.length+(more?' · загружено':''):!(term||date||kind)?'Введите запрос или выберите фильтр':
    more?'Совпадений в загруженной части нет':'Совпадений нет';
  line.querySelector('output').textContent=label;
  for(const button of line.querySelectorAll('.find-results button'))button.disabled=!ids.length;
  line.querySelector('[data-a=older]').hidden=!more;
  if(target){
    const hit=box.querySelector('[data-post="'+CSS.escape(target)+'"]');
    hit?.classList.add('history-hit');
    if(step||changed||line.hit!==target)hit?.scrollIntoView({block:'center'});
  }
  line.hit=target;
}
function historyAnchor(box){
  const top=box.getBoundingClientRect().top;
  const first=[...box.querySelectorAll('[data-post]')].find(el=>el.getBoundingClientRect().bottom>top);
  return {id:first?.dataset.post,delta:first?first.getBoundingClientRect().top-top:0,y:box.scrollTop};
}
function returnTo(box,anchor){
  if(!anchor)return;
  const el=anchor.id&&box.querySelector('[data-post="'+CSS.escape(anchor.id)+'"]');
  box.scrollTop=el?box.scrollTop+el.getBoundingClientRect().top-box.getBoundingClientRect().top-anchor.delta:anchor.y;
}
function newBelow(items,last,login){
  if(!last)return 0;
  const i=items.findIndex(m=>m.id===last);
  return i<0?0:items.slice(i+1).filter(m=>m.from!==login&&!m.viewed).length;
}
function updateEndButton(box){
  const button=$('.to-end');
  if(!button)return;
  const bottom=box.scrollHeight-box.scrollTop-box.clientHeight<45;
  if(bottom)box.below=0;
  button.hidden=bottom||!$('.find').hidden;
  button.textContent=box.below?'↓ '+box.below:'↓';
  button.setAttribute('aria-label',box.below?'Вниз, новых сообщений '+box.below:'Вниз к последнему сообщению');
}
async function resumeReading(box,anchor,first){
  const target=anchor?.id||first,session=epoch,key=chosen,revision=current()?.deletionRevision;
  if(!target){if(anchor)returnTo(box,anchor);return}
  const job={};
  box.restoreJob=job;
  const cancel=()=>{box.restoreJob=null;queueRead()};
  const events=['pointerdown','wheel','touchstart','keydown'];
  for(const name of events)box.addEventListener(name,cancel,{passive:true});
  const valid=()=>box.restoreJob===job&&box.isConnected&&session===epoch&&key===chosen&&current()?.deletionRevision===revision;
  try{
    while(valid()&&!messageById(target)&&more){
      const before=(older[0]||data.messages[0])?.id;
      if(!before)break;
      const v=await request('state',{key,before});
      if(!valid()||v.chats?.find(c=>c.key===key)?.deletionRevision!==revision)return;
      if(!v.messages.length||v.messages[0].id===before)break;
      older=[...v.messages,...older];more=v.more;
    }
    if(!valid())return;
    if(older.length)renderHistory(false,true);
    if(anchor)returnTo(box,anchor);
    else box.querySelector('[data-post="'+CSS.escape(target)+'"]')?.scrollIntoView({block:'start'});
  }catch{if(valid())toast('Не удалось восстановить позицию. Загрузите предыдущие сообщения.')}
  finally{
    for(const name of events)box.removeEventListener(name,cancel);
    if(box.restoreJob===job){box.restoreJob=null;updateEndButton(box);queueRead()}
  }
}
function messageRows(c,items,boundary){
  let last='',prior;
  return items.map(m=>{
    const mine=m.from===data.me.login;
    const date=day(m.at),cut=boundary===m.id;
    const grouped=prior?.from===m.from&&date===last&&!cut&&m.at>=prior.at&&m.at-prior.at<=300;
    const stamp=(date===last?'':`<div class="date">${date}</div>`)+(cut?'<div class="unread-split">Непрочитанные</div>':'');
    last=date;prior=m;
    const mark=mine&&c.key!=='#saved'?receipt(m):'';
    const author=m.channelSource||c.room?.channel&&!grouped?channelByline(c,m):mine||grouped?'':c.key==='#support'?`<button class="author" data-a="select" data-key="${esc(m.from)}">${esc(postAuthor(m))}</button>`:c.room?groupByline(c,m):'';
    const round=m.files.length===1&&m.files[0].kind==='round'&&!m.text&&!m.reactions?.length&&!m.replyTo;
    const voice=m.files.length===1&&m.files[0].kind==='voice'&&!m.text&&!m.reactions?.length&&!m.pinned&&!m.expires;
    const compact=!!m.text&&!m.pinned&&!m.expires&&!m.files.length&&!m.replyTo&&!m.reactions?.length&&!m.text.includes('\n')&&m.text.length<=36;
    return stamp+`<div data-post="${esc(m.id)}" class="bubble ${mine?'out':''}${grouped?' grouped':''}${compact?' compact':''}${voice?' voice-row':''}${round?' round-row':''}">${author}${m.replyTo?quote(m.replyTo,m.origin):''}${messageExtras(m)}<span>${messageText(m.text)}</span>${m.reactions?.length?`<small class="reactions">${esc(m.reactions.join(" "))}</small>`:""}<time>${messageMenu(m)}${time(m.at)}${mark}</time></div>`;
  }).join('');
}
function renderHistory(reset=false,prepend=false){
  const box=$('.history'),c=current();
  if(!box||!c)return;
  const bottom=box.scrollHeight-box.scrollTop-box.clientHeight<75, height=box.scrollHeight;
  const searching=!$('.find').hidden;
  const prior=!reset&&(prepend||!bottom)?historyAnchor(box):null;
  const items=liveHistory([...older,...data.messages]);
  if(reset||box.boundary===undefined)box.boundary=data.firstUnread||items.find(m=>m.from!==data.me.login&&!m.viewed)?.id||null;
  const body=messageRows(c,items,box.boundary);
  const empty=c.key==='#saved'?'Здесь можно хранить личные заметки':'Напишите первое сообщение';
  const content=`<div class="flow">${more&&!searching?link('older','Показать предыдущие'):''}${body||`<div class="empty-chat">${icon(c.key==='#saved'?'save':'chat',32)}${empty}</div>`}</div>`;
  updateHistory(box,content,items,!reset&&!prepend&&!searching&&bottom);
  if(!reset&&!bottom)box.below=(box.below||0)+newBelow(items,box.tailId,data.me.login);
  box.tailId=items.at(-1)?.id;
  box.onscroll=()=>{updateEndButton(box);queueRead()};
  if(prepend&&prior?.id)returnTo(box,prior);
 else if(prepend)box.scrollTop+=box.scrollHeight-height;
  else if(!searching&&(bottom||reset))box.scrollTop=box.scrollHeight;
  else if(prior)returnTo(box,prior);
  if(searching)markHistory(items);
  if(reset){
    const place=readingPositions.get(chosen);
    readingPositions.delete(chosen);
    void resumeReading(box,place?.revision===c.deletionRevision?place:null,data.firstUnread||items.find(m=>m.from!==data.me.login&&!m.viewed)?.id);
  }
  updateEndButton(box);
}
const remainingBytes=value=>12000-new TextEncoder().encode(value).length;
function sendShortcut(e,ctrl){
  return e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&!e.shiftKey&&!e.metaKey&&!e.altKey&&!!e.ctrlKey===!!ctrl;
}
function resizeMessage(){
  const m=$('#message');if(!m)return;
  const box=$('.history'),bottom=box&&box.scrollHeight-box.scrollTop-box.clientHeight<45;
  m.form.classList.toggle('has-text',!!m.value.trim()&&!quick);
  m.style.height='auto';m.style.height=Math.min(128,m.scrollHeight)+'px';
  const left=remainingBytes(m.value),meter=$('#remaining');
  if(meter){
    meter.hidden=left>400;
    meter.textContent=left<0?'Сверх лимита · '+(-left)+' Б':'Осталось · '+left+' Б';
    meter.classList.toggle('over',left<0);
  }
  m.setAttribute('aria-invalid',String(left<0));
  m.form.querySelector('.send').disabled=left<0;
const publish=$('.publisher button');if(publish)publish.disabled=left<0||!m.value.trim()||!!quick;
  if(bottom)box.scrollTop=box.scrollHeight;
}
let seq=0,offline=false,activity=false;
for(const event of ['pointerdown','keydown','wheel','input'])document.addEventListener(event,e=>{
  if(e.isTrusted){
    if(idleLock()){e.stopImmediatePropagation();return}
    activity=true;lastInput=Date.now();
  }
},{capture:true,passive:true});
async function refresh(force=false){
  if(!token||page!=='chats')return;
  const n=++seq,key=chosen;
  const recent=activity;
  const v=await request('state',{key,active:recent});
  if(recent)activity=false;
  if(n!==seq||key!==chosen)return;
  if(offline){offline=false;toast('Соединение восстановлено')}
  if(v.alert&&!document.hidden)toast(v.alert);
if(v.notice&&v.notice!==lastNotice&&!(v.outbox&&v.notice.startsWith('Нет квитанции')))toast(v.notice);
  if(v.notice)lastNotice=v.notice;else if(!v.routeFailed&&!v.outbox)lastNotice='';
  const serialized=JSON.stringify(v);
  if(!force&&previous===serialized)return;
  previous=serialized;
  const first=!data;
  if(first)shell();
  if(data&&v.chats.find(c=>c.key===key)?.deletionRevision!==current()?.deletionRevision){
    older=[];
    if(modal.open&&modal.querySelector('.pin-row,[data-post],.gallery'))closeModal();
  }
  if(data&&inChat===key&&(older.length||$('.history')?.scrollTop>0||data.messages.length>=100)&&data.messages[0]?.id!==v.messages[0]?.id&&current()?.deletionRevision===v.chats.find(c=>c.key===key)?.deletionRevision){
    older=[...new Map([...older,...data.messages].map(m=>[m.id,m])).values()];
  }
  if(!older.length)more=v.more;
  const radioChanged=data&&data.nearby!==v.nearby;
  const finderChanged=JSON.stringify(data?.bank?.directory)!==JSON.stringify(v.bank?.directory);
 const quoteChanged=data?.bank?.calculation!==v.bank?.calculation;
 const bankView=b=>[b?.checking,b?.wallet,b?.walletPhase,b?.message,b?.busy,b?.updated];
 const bankingChanged=JSON.stringify(bankView(data?.bank))!==JSON.stringify(bankView(v.bank));
  data=v;
  if(modal.open&&$('#presence-list'))updateList('#presence-list',sessionList());
if(modal.open&&$('#roster-items'))updateRoster();
if(modal.open&&$('#join-progress')&&verifiedDestination?.joining)updateJoin();
if(modal.open&&$('#listing-state')&&current()?.room?.channel){
   const f=modal.querySelector('form[data-op=channel_set]');
 if(f){
   updateChannelTag(f);
   if(data.listing?.key===chosen&&data.listing.status==='saved'&&f.dataset.pending==='1'){
     f.dataset.pending='';
     if(sameListing(f,data.listing.tag))listingPanel(current());
   }
 }
}
if(modal.open&&$('#connection-status')){
   updateList('#connection-status',connectionStatus());
  }
  temporary=!!v.temporary;
  updateList('#route-warning',storageWarning(true)+routeWarning(v.mode,v.routeFailed,v.outbox));
  const pendingList=$('#pending-outbox');
  if(pendingList&&modal.open){
   if(!v.outbox)pendingList.innerHTML=outboxRows([]);
   else request('outbox').then(({items})=>{if(n===seq&&pendingList.isConnected)updateList('#pending-outbox',outboxRows(items))}).catch(()=>{});
  }
  if(bankingChanged&&modal.open&&modal.querySelector('#bank')&&(quoteChanged||v.bank?.walletPhase!=='ready'||!modal.querySelector('input:focus')||!v.bank?.wallet?.review&&modal.querySelector('form[data-op=confirm]')))walletPanel();
  if(modal.open&&(finderChanged||bankingChanged))updateFinder();
  phone.render(data.calls);applyAppearance(data);
  list();drawThread(force);translateControls();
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
  const key=chosen,box=$('.history'),generation=epoch;
  if(reading||!key||key!==inChat||!data||!box||box.restoreJob||modal.open||document.hidden||!document.hasFocus()||$('.find')?.hidden===false)return;
  const rect=box.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0||rect.left>=innerWidth||rect.right<=0)return;
  const nodes=[...box.querySelectorAll('.bubble:not(.out)')].filter(el=>{
    const b=el.getBoundingClientRect();
    return b.bottom>Math.max(0,rect.top)&&b.top<Math.min(innerHeight,rect.bottom)&&b.right>Math.max(0,rect.left)&&b.left<Math.min(innerWidth,rect.right)&&b.width>0&&b.height>0;
  });
  const visible=new Set(nodes.map(el=>el.dataset.post));
  const items=[...older,...data.messages].filter(m=>visible.has(m.id)&&!m.viewed&&m.from!==data.me.login);
  const ids=[...new Set(items.map(m=>m.id))].slice(0,128);
  if(!ids.length)return;
  reading=true;
  try{
    await request('read',{key,ids});
    if(generation===epoch&&key===chosen&&current()){
      for(const m of items)if(ids.includes(m.id))m.viewed=true;
      current().unread=Math.max(0,current().unread-ids.length);list();previous='';
    }
  }catch{if(key===chosen)setTimeout(queueRead,2000)}
  finally{reading=false}
}
window.addEventListener('focus',queueRead);
modal.addEventListener('close',queueRead);
async function select(key){
  if(key!==inChat){
    chatPosition=null;
    returnGallery=null;
    const previousBox=$('.history');
    if(previousBox&&inChat&&inChat===chosen&&data){
      const line=$('.find');
      if(!line.hidden||previousBox.scrollHeight-previousBox.scrollTop-previousBox.clientHeight>=45){
        const anchor=!line.hidden?line.origin:historyAnchor(previousBox);
        readingPositions.set(chosen,{...anchor,revision:current()?.deletionRevision});
      }else readingPositions.delete(chosen);
    }
    // Retire the old composer before awaiting the selected chat's snapshot.
    const host=$('.conversation');
    if(host)host.replaceChildren();
    inChat='';
  }
  cancelQuick();
  dropPreviews();
  chosen=key;query='';if(key&&data.chats.some(c=>c.key===key&&c.archived))filter='archive';older=[];previous='';
  if($('.search input'))$('.search input').value='';
  closeModal();await refresh(true);
}
async function poll(){
  if(polling||busy||!token||page!=='chats')return;
  polling=true;
  try{await refresh();if(!liveId)await readLive()}catch(e){if(!offline)toast(e.message);offline=true}finally{polling=false}
}
setInterval(poll,2100);
window.nexoraNotice=async ticket=>{
  if(!deviceHeader['X-Device']||!token||page!=='chats'||document.hidden||busy||liveId||
     modal.open||!/^\d{1,19}$/.test(ticket)||idleLock())return;
  const session=epoch,prior=chosen;
  try{
    const reply=await request('notice_target',{ticket});
    if(session===epoch&&prior===chosen&&token&&page==='chats'&&!document.hidden&&
       !busy&&!liveId&&!modal.open&&reply.key&&!idleLock())await select(reply.key);
  }catch{ /* Keep the current chat if the notification can no longer be resolved. */ }
};
window.addEventListener('pageshow',e=>{if(e.persisted)window.location.reload()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!idleLock()){previous='';poll()}});

let verified='';
function moveToast(){if(modal.contains($('#toast')))document.body.append($('#toast'))}
let liveId='',livePhase='',liveRead=false,liveVersion=0;
let chatPosition=null;
function leaveInfo(){
 const prior=chatPosition;chatPosition=null;
 if(!prior||prior.session!==epoch||prior.key!==chosen||!prior.box.isConnected)return;
 if(prior.bottom)prior.box.scrollTop=prior.box.scrollHeight;
 else returnTo(prior.box,prior.anchor);
}
function exitRisk(){
 if(captures)return 'record';
 if(staged.some(f=>['round','voice'].includes(f.kind))&&!preparation)return 'draft';
 if(modal.querySelector?.('#bank')){
  if(data?.bank?.checking)return 'pending';
  if(data?.bank?.wallet?.review)return 'review';
  if(walletTab==='send'&&Array.from(modal.querySelectorAll('input[name=to],input[name=amount]')).some(el=>el.value))return 'payment';
 }
 return '';
}
function safeExit(){
 if(captures?.rec?.state==='recording'){stopCapture();return true}
 const prior=modal.querySelector?.('#exit-check');
 if(prior){prior.remove();return true}
 const reason=exitRisk();if(!reason)return false;
 const [hint,action]={
  record:['Удалить запись без отправки?','Удалить запись'],
  draft:['Запись будет удалена с устройства.','Удалить запись'],
  pending:['Проверка перевода продолжится. Не отправляйте его повторно.','Скрыть проверку'],
  review:['Средства ещё не отправлены. Расчёт останется в кошельке.','Закрыть без отправки'],
  payment:['Сумма и получатель не сохранятся.','Удалить черновик']
 }[reason];
 modal.insertAdjacentHTML('afterbegin','<section id="exit-check" role="group" aria-labelledby="exit-label"><p id="exit-label">'+hint+'</p><button class="row" data-a="stayHere">Остаться</button><button class="row" data-a="discardHere">'+action+'</button></section>');
 modal.scrollTop=0;modal.querySelector('[data-a=stayHere]').focus();return true;
}
function modalBack(){
 if(!modal.open)return false;
 if(safeExit())return true;
 if(modal.dataset.back==='roster')rosterPanel(current());
else if(modal.dataset.back==='channel'&&channelDraft)channelStep();
 else if(modal.dataset.back==='info'&&current())show('info');
 else closeModal();
 return true;
}
window.nexoraBack=()=>{
 const help=document.querySelector?.('#context-help[open]');if(help?.open&&typeof help.close==='function'){help.close();return true}
 if(modalBack())return true;
 if(quick){quick.locked=true;finishQuick(quick);return true}
 if($('.emojis')){$('.emojis').remove();return true}
 const finder=$('.find');
 if(finder&&!finder.hidden){finder.querySelector('[data-a=find]')?.click();return true}
 if(chosen&&data&&$('.conversation')){select('').catch(e=>toast(e.message));return true}
 return false;
};
function closeModal(){
walletTab='overview';walletTo=walletAmount='';
  channelDraft=null;
  disposeGallery();
  cancelLookup(verifiedDestination);verifiedDestination=null;
  keyGeneration++;
  modal.classList.remove('post-popup','row-sheet','info-sheet');leaveInfo();
  if(liveId){liveVersion++;const field=$('#live-text');if(field)field.value='';const id=liveId;liveId=livePhase='';request('call_stop',{id}).catch(()=>{});toast('Прямой чат завершён. Открыта обычная переписка')}
  resetMedia();moveToast();modal.close();modal.replaceChildren();originView='';verified=''}
modal.addEventListener('cancel',e=>{e.preventDefault();modalBack()});
modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modalBack();
});
function panel(title,body,back=''){
  disposeGallery();
  cancelLookup(verifiedDestination);verifiedDestination=null;
  keyGeneration++;
  cancelQuick();modal.classList.remove('post-popup','row-sheet');
 const info=body.includes('class="info-identity"');
 modal.classList.toggle('info-sheet',info);
  moveToast();modal.innerHTML=`<header>${back?ib('return','back','Назад'):''}<h2 id="modal-title">${title}</h2>${ib('dismiss','close','Закрыть')}</header><div class="content">${body}</div>`;
  modal.dataset.back=back;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;translateControls();
}
const contacts=()=>data.contacts.map(c=>person(c)).join('')||'<p class="empty">Здесь появятся ваши собеседники.</p>';
async function bank(action,values={},render=true){
  if(action==='confirm'){
   if(!data.bank?.wallet?.review||data.bank.checking||data.bank.calculation!==values.calculation)throw Error('Проверьте расчёт заново');
   walletTab='history';walletAmount=walletTo='';
   data.bank.checking=values.hash;walletPanel();
 }
 try{await request('banking',{request:{action,...values}})}
 catch(e){
   if(action==='confirm'){await refresh(true).catch(()=>{});if(data?.bank?.checking&&modal.open&&modal.querySelector('#bank'))walletPanel()}
   throw e;
 }
  if(render&&(action!=='confirm'||(modal.open&&modal.querySelector('#bank'))))panel('Monero','<div id="bank">Ожидание ответа…</div>');
  await refresh(true);
}
const knownLookupErrors=new Set([
  "Не удалось подключиться к Nexora. Проверьте сеть",
  "Время ожидания истекло. Повторите поиск",
  "Личный прокси недоступен. Проверьте его настройки",
  "Защищённое соединение не подтверждено. Проверьте часы и версию Nexora",
  "Шлюз не открыл сеанс. Проверьте маршрут и версию Nexora",
  "Сервис занят. Повторите позже",
  "Ответ прерван. Повторите поиск",
  "Неожиданный ответ. Проверьте версию Nexora",
  "Выбранный маршрут недоступен. Проверьте подключение",
  "Карточка пока не найдена. Попросите друга открыть Nexora и дождаться публикации ID.",
  "Проверьте ID",
  "Контакт заблокирован",
  "Профиль или маршрут изменён",
  "Не удалось подтвердить карточку. Сверьте ID и часы",
  "Ключ изменился. Сверьте ID с контактом",
  "Тег изменился или скрыт. Повторите поиск",
  "Не удалось проверить тег. Повторите поиск",
  "Карточка устарела",
  "Не совпадает ID",
  "Это ваш ID",
  "Поиск отменён"
]);
function lookupFailure(error){
  return knownLookupErrors.has(error?.message)?error.message:'Не удалось открыть контакт. Проверьте подключение и повторите поиск.';
}
function cancelLookup(c){
  if(c?.ticket&&c.epoch===epoch)request('cancel_contact',{ticket:c.ticket}).catch(()=>{});
  if(c)c.ticket=null;
}
async function findPerson(c){
  let reply=await request('begin_contact',{id:c.id,tag:c.tag||null});
  while(reply.ticket){
    c.ticket=reply.ticket;
    if(c!==verifiedDestination||c.epoch!==epoch||!c.panel.isConnected){cancelLookup(c);return}
    await new Promise(resolve=>setTimeout(resolve,200));
    if(c!==verifiedDestination||!c.ticket||c.epoch!==epoch||!c.panel.isConnected){cancelLookup(c);return}
    reply=await request('poll_contact',{ticket:c.ticket});
  }
  c.ticket=null;
  if(c===verifiedDestination&&c.epoch===epoch&&c.panel.isConnected&&reply.key)return select(reply.key);
}
let balanceWork=null;
async function syncBalance(button){
 if(balanceWork===epoch)return;
 const generation=balanceWork=epoch;
 button.setAttribute('aria-busy','true');button.disabled=true;
 const label=button.querySelector('span')||button,old=label.textContent;
 label.textContent='Обновляем баланс…';
 try{await bank('sync',{},false)}
 finally{
  if(balanceWork===generation)balanceWork=null;
  if(button.isConnected){button.removeAttribute('aria-busy');button.disabled=false;label.textContent=old}
 }
}
function walletNotice(){
 return privacyNotes(4,'Кто хранит ключи')+'<p class="hint">Ключи кошелька хранит оператор Nexora. Оператор может распоряжаться средствами.</p>'+
 (data.legacyWallet?'<details><summary>Старый локальный кошелёк</summary><p class="hint">Откройте прежнюю версию на исходном устройстве. Автоматического переноса нет. Не вводите его ключи здесь.</p></details>':'');
}
let walletTab='overview',walletTo='',walletAmount='';
function openWallet(tab='overview',to=''){
 walletTab=tab;walletTo=to;walletAmount='';
 return walletPanel();
}
async function receiveQr(){
 const session=epoch,el=$('#wallet-qr'),w=data.bank?.wallet;
 if(!el||data.bank.walletPhase!=='ready'||!w?.address)return;
 try{
 const {qr,address}=await request('wallet_qr');
 if(epoch!==session||!el.isConnected||address!==data.bank?.wallet?.address||address!==w.address||data.bank.walletPhase!=='ready')return;
 const path=qr.flatMap((row,y)=>row.map((dark,x)=>dark?'M'+x+' '+y+'h1v1h-1Z':'')).join('');
 el.innerHTML='<svg class="id-qr" role="img" aria-label="Адрес получения XMR" shape-rendering="crispEdges" viewBox="0 0 '+qr.length+' '+qr.length+'"><path fill="black" d="'+path+'"/></svg>';
 }catch{if(el.isConnected)el.textContent='QR-код недоступен'}
}
function walletPanel(){
 if(!data.catalog)return panel('Monero','<div id="bank"><h3>Сервис недоступен</h3><p>Серверный кошелёк не подключён. Получение адреса и переводы недоступны.</p>'+walletNotice()+'</div>');
  const b=data.bank||{},w=b.wallet||{},r=w.review,rate=w.rate;
  const header='<div id="bank">'+walletNotice()+(b.message?'<p role="alert">'+esc(b.message)+'</p>'+helpLink(3):'');
  if(b.checking){
 const record=w.history?.find(x=>x.hash===b.checking);
 const history=walletTab==='history'?'<h3>История</h3>'+(record?'<p>'+esc(record.amount)+' XMR · проверяем</p>':'')+secretBox(b.checking,'Скопировать TXID'):row('walletHistory','clock','Открыть историю');
 return panel('Monero',header+'<p role="status">Проверяем перевод. Не отправляйте повторно</p>'+history+(b.busy?'':row('syncWallet','clock','Проверить статус'))+'</div>');
 }
 if(b.walletPhase!=='ready'){
 const label={opening:'Открываем · при первом входе создаём кошелёк',syncing:'Синхронизируем…',stale:'Данные устарели'}[b.walletPhase]||'Сервис недоступен';
 const prior=b.updated&&w.balance!=null?'<p>Последний баланс · '+esc(w.balance)+' XMR</p><p>'+new Date(b.updated*1000).toLocaleString('ru-RU')+'</p>':'';
 return panel('Monero',header+'<h3>'+label+'</h3>'+prior+(b.busy?'':row('syncWallet','clock','Обновить баланс')+row('homeWallet','user','К своему кошельку'))+'</div>');
 }
 if(b.busy)return panel('Monero',header+'Проверяем данные…</div>');
  let body='';
  if(r){
    body='<h3>Проверка перевода · Monero Mainnet</h3><p>'+(w.recovered?'Остаток удалённого профиля':'Мой кошелёк · '+esc(data.me.name))+'</p>'+
 '<h3>Получатель</h3>'+(b.recipient&&b.recipient!==r.to?'<p>'+esc(b.recipient)+'</p>':'')+secretBox(r.to,'Скопировать адрес')+
 '<p>Перевод · '+esc(r.amount)+' XMR</p><p>Комиссия · '+esc(r.fee)+' XMR</p><h3>Итого · '+esc(b.total)+' XMR</h3><p>Сверьте адрес целиком. Перевод нельзя отменить.</p>'+
 (b.total&&b.calculation?form('confirm','<input type="hidden" name="hash" value="'+esc(r.hash)+'"><input type="hidden" name="calculation" value="'+esc(b.calculation)+'">'+pass()+primary('Отправить '+esc(r.amount)+' XMR')):'<p>Запросите новый расчёт</p>')+link('cancelQuote','Отменить расчёт');
}else if(w.address){
 const label=w.recovered?(w.balance==='0'?'Удалённый профиль · средств нет':'Остаток удалённого профиля'):'Мой кошелёк · '+esc(data.me.name);
 body='<h3>'+label+'</h3>';
 if(walletTab==='send'){
 body+='<p>Основная сеть Monero · доступно '+esc(w.available)+' XMR</p>'+form('quote',field('to','Отправить','Адрес Monero, ID или @тег','user','text',walletTo,'maxlength="106"')+field('amount','Сумма XMR','0,00','write','text',walletAmount,'inputmode="decimal"')+primary('Проверить перевод'));
 }else if(walletTab==='receive'){
 body+='<h3>Получить · основная сеть Monero</h3><div id="wallet-qr"></div>'+secretBox(w.address,'Скопировать адрес целиком');
 }else if(walletTab==='history'){
 body+='<h3>Последние переводы</h3>';
 for(const o of w.history||[])body+='<p>'+esc(o.amount)+' XMR · '+(o.confirmed?'В блокчейне':o.state==='sent'?'Передано в сеть · включение в блок не подтверждено':'Проверяем перевод. Не отправляйте повторно')+'</p>'+secretBox(o.hash,'Скопировать TXID');
 if(!w.history?.length)body+='<p class="hint">Переводов пока нет</p>';
 }else{
 body+='<h2>'+esc(w.balance)+' XMR</h2><p>Доступно · '+esc(w.available)+' XMR</p><p class="hint">Готов · '+new Date(b.updated*1000).toLocaleString('ru-RU')+'</p>';
 body+=rate?.price?'<p>≈ '+esc(rate.usdt)+' USDT</p><p class="hint">1 XMR = '+esc(rate.price)+' USDT · '+time(rate.at)+'</p>':'<p class="hint">Курс XMR / USDT недоступен</p>';
 body+=row('receiveWallet','copy','Получить')+row('sendWallet','send','Отправить')+row('walletHistory','clock','История')+row('syncWallet','clock','Обновить баланс')+
 (w.recovered?row('homeWallet','user','К своему кошельку'):row('recoverWallet','key','Остаток удалённого аккаунта'));
 }
 if(walletTab!=='overview')body+=link('wallet','К обзору');
}
panel('Monero',header+body+'</div>');
if(walletTab==='receive'&&!r)void receiveQr();
}
function profileTagField(state){
  if(!state.catalog)return '<p class="hint">Каталог тегов недоступен. Для связи отправьте другу свой ID.</p>';
  return field('tag','Публичный тег для поиска · необязательно','@tag','user','text',state.bank?.profile?.tag||'','maxlength="33" data-optional');
}
let channelDraft=null;
function roomChoices(){
 return '<div class="room-choices">'+row('group','group','Группа','Обсуждение между участниками')+row('channel','channel','Канал','Публикации от имени канала')+'</div>';
}
function capacity(n){
 const limit=data.roomLimit-1;
 if(!Number.isInteger(limit))return 'Ожидание лимита';
 return 'Выбрано '+n+' из '+limit+' · '+(n>=limit?'Лимит достигнут':n+1===limit?'Осталось одно место':'Плюс создатель');
}
function roomChoiceError(selected){
 if(selected.length>=data.roomLimit)return 'Достигнут лимит участников';
 if(selected.some(k=>k.startsWith('peer:')!==selected[0].startsWith('peer:')))return 'Сетевые и локальные контакты нельзя добавить в одну группу';
 return '';
}
function roomMembers(selected){
 return '<h3 id="capacity" role="status">'+capacity(selected.length)+'</h3>'+data.contacts.concat(data.chats.filter(c=>c.peer&&!c.blocked)).map(p=>
 '<label class="person">'+avatar(p)+'<span><b>'+esc(p.name)+'</b><small>'+(p.peer?'Сеть':esc(p.id||''))+'</small></span><input type="checkbox" name="user" value="'+esc(p.key)+'" '+(selected.includes(p.key)?'checked':'')+'></label>').join('');
}
function channelStep(){
 const d=channelDraft??={title:'',members:[],icon:'',type:'',listed:false,tag:''};
 const preview=d.icon?'<img class="avatar big" alt="Фото канала" src="data:'+d.type+';base64,'+d.icon+'">'+link('removeChannelPhoto','Убрать фото'):icon('channel',34);
 panel('Новый канал',form('channelTitle','<div class="channel-art">'+preview+link('channelPhoto',d.icon?'Заменить фото':'Выбрать фото · до 1 МБ')+'</div>'+
 field('title','Название канала','Введите название','channel','text',d.title,'maxlength="48"')+
 '<p class="hint">Фото необязательно. Участники увидят выбранные название и фото. Публикации выходят от имени канала.</p>'+primary('Далее · доступ и приглашения')),'new');
}
const tagRules='4–32 символа. Сначала латинская буква, далее латинские буквы, цифры или _.';
function normalizedChannelTag(raw){
 const value=addressInput(raw||'');
 if(value&&!/^@?[A-Za-z][A-Za-z0-9_]{3,31}$/.test(value))throw Error('Неверный формат. '+tagRules);
 return value.replace(/^@/,'').toLowerCase();
}
function sameListing(f,tag){
 try{return (f.elements.access.value==='listed'?normalizedChannelTag(f.elements.channelTag.value):null)===(tag??null)}
 catch{return false}
}
function updateChannelTag(f){
 const input=f.elements.channelTag,help=f.querySelector('#tag-rules'),active=f.elements.access.value==='listed';
 let error='';
 if(active)try{normalizedChannelTag(input.value)}catch(e){error=e.message}
 const state=f.dataset.op==='channel_set'&&data.listing?.key===chosen?data.listing:{};
 const pending=state.status==='pending';
 if(pending)f.dataset.pending='1';
 if(state.status==='conflict'&&sameListing(f,state.tag))error='Этот тег уже занят. Выберите другой.';
 input.setCustomValidity(error);input.setAttribute('aria-invalid',String(!!error));
 if(help.textContent!==(error||tagRules))help.textContent=error||tagRules;
 help.classList.toggle('tag-invalid',!!error);
 f.querySelector('.primary').disabled=pending||!!error;
 const label=$('#listing-state');
}
function accessFields(listed,tag){
 const choice=(value,label)=>'<label><input type="radio" name="access" value="'+value+'" '+(listed===(value==='listed')?'checked':'')+'>'+label+'</label>';
 return '<fieldset class="listing-choice"><legend>Доступ</legend>'+choice('invite','Только по приглашению')+choice('listed','Можно вступить по ID')+
 '<section class="listing-tag" '+(listed?'':'hidden')+'>'+field('channelTag','Публичный тег · необязательно','@news','link','text',tag||'','autocomplete="off" data-optional aria-describedby="tag-rules"')+'<p class="hint" id="tag-rules">'+tagRules+'</p>'+
 '<p class="hint">В каталоге будут видны ID канала, тег и ID владельца. Тег можно менять, ID останется прежним.</p></section></fieldset>';
}
function channelAccess(){
 const d=channelDraft;if(!d)return;
 panel('Доступ и приглашения',form('channel','<h3>'+esc(d.title)+'</h3>'+accessFields(d.listed,d.tag)+
 '<p class="hint">Пишете вы и назначенные редакторы. Можно создать канал без подписчиков и пригласить их по ссылке позже.</p>'+
 roomMembers(d.members)+primary('Создать канал')),'channel');
}
function listingState(c,f){
 const record=data.listing?.key===c.key?data.listing:{};
 if(record.status==='pending')return 'Ждём подтверждения каталога…';
 if(record.status==='conflict'&&(!f||sameListing(f,record.tag)))return 'Тег уже занят. Выберите другой.';
 if(record.status==='unavailable')return 'Каталог недоступен. Изменение не подтверждено.';
 return c.room.publishing?.listed?'Вступление по ID открыто':'Только по приглашению';
}
function listingPanel(c,tag){
 if(!c?.room?.channel||!isOwner(c))return;
 const pub=c.room.publishing||{},id=chatId(c),pending=data.listing?.key===c.key&&data.listing.status==='pending';
 const listed=tag!==undefined?tag!==null:!!pub.listed;
 panel('Доступ к каналу','<p role="status" id="listing-state">'+esc(listingState(c))+'</p>'+
 '<div class="chat-id"><span>'+esc(id)+'</span><button data-a="copyChatId" data-key="'+esc(id)+'">Копировать ID</button></div>'+
 (pub.listed&&pub.tag?'<div class="chat-id"><span>@'+esc(pub.tag)+'</span><button data-a="copyChannelTag">Копировать тег</button></div>':'')+
 form('channel_set',accessFields(listed,tag??pub.tag)+'<button class="primary" type="submit" '+(pending?'disabled':'')+'>Сохранить доступ</button>'),'info');
 const editor=modal.querySelector?.('form[data-op=channel_set]');if(editor)updateChannelTag(editor);
}
async function setListing(key,tag){
 const seq=keyGeneration,session=epoch;
 const editor=modal.querySelector?.('form[data-op=channel_set]');
 const currentEditor=()=>chosen===key&&session===epoch&&seq===keyGeneration&&
  (editor?editor.isConnected&&sameListing(editor,tag):!modal.open);
 try{
  await request('channel_set',{key,tag});await refresh();
 }catch(e){
  if(currentEditor()){listingPanel(current(),tag);toast(e.message)}
  return;
 }
 if(currentEditor())listingPanel(current(),tag);
}
function alertOptions(){
 const pref=data.notifications||{};
 const option=(key,name)=>'<label class="pref"><span>'+name+'</span><input type="checkbox" name="'+key+'" '+(pref[key]?'checked':'')+'></label>';
 return form('notifications',option('sender','Показывать отправителя')+option('content','Показывать тип сообщения')+
 '<p class="hint">По умолчанию видно только «Новое сообщение». В превью можно добавить имя и тип вложения. Текст, суммы и имена файлов скрыты. На экране блокировки подробности не выводятся.</p>'+primary('Сохранить'))+
 row('quietAll','mute',pref.quiet?'Вернуть уведомления для всех':'Тишина на час для всех');
}
const systemColors=window.matchMedia?.('(prefers-color-scheme: light)');
let undoStyle=null;
const defaultDisplay=()=>({wallpaper:0,square:false,compact:false,wide:false,reduce:false});
function nextStyle(act,k){
 const old={light:!!data.light,system:!!data.theme?.system,font:data.theme?.font||0,accent:data.theme?.accent||0,display:{...defaultDisplay(),...data.theme?.display}};
 if(act==='resetStyle')return {change:{light:false,system:false,font:0,accent:0,display:defaultDisplay()},undo:old};
 if(act==='undoStyle')return {change:undoStyle};
 if(act==='hidePreview')return {change:{...old,hide:!data.hidePreview}};
 if(act==='themeMode')return {change:{...old,light:k==='day',system:k==='system'}};
 if(act==='themeFont'||act==='themeAccent')return {change:{...old,[act==='themeFont'?'font':'accent']:Number(k)}};
 const display=old.display;
 if(act==='wallpaper')display.wallpaper=Number(k);
 else if(['wide','compact','square','reduce'].includes(k))display[k]=!display[k];
 else return {};
 return {change:old};
}
function applyAppearance(state){
 const v=state.theme?.display||defaultDisplay(),el=document.body;
 if(el.dataset.wide!==String(v.wide))document.querySelector('.splitter')?.resetWidth?.();
 for(const key of ['wide','square','compact','reduce','wallpaper'])el.dataset[key]=String(v[key]);
 const day=state.theme?.system?!!systemColors?.matches:!!state.light;
 document.body.classList.toggle('light',day);
 document.body.dataset.font=String(state.theme?.font||0);
  document.body.dataset.accent=String(state.theme?.accent||0);
}
systemColors?.addEventListener?.('change',()=>{if(data?.theme?.system)applyAppearance(data)});
function colorControls(){
 const selected=data.theme?.system?'system':data.light?'day':'night';
 const buttons=(action,values,which)=>'<div class="setting-options">'+values.map(([k,label])=>'<button data-a="'+action+'" data-key="'+k+'" aria-pressed="'+(k===which)+'">'+label+'</button>').join('')+'</div>';
 const display=data.theme?.display||defaultDisplay();
 const toggle=(k,label)=>'<button class="row" data-a="displayStyle" data-key="'+k+'" aria-pressed="'+display[k]+'"><span>'+label+'</span>'+(display[k]?'Вкл.':'Выкл.')+'</button>';
 return '<section class="style-sample"><div class="bubble">Завтра встретимся у входа в парк?<br><span>https://example.org/park</span><time>12:05 '+icon('check',16)+'</time></div><div class="bubble out">До завтра<time>12:06 '+icon('done',16)+'</time></div></section>'+
 '<h3 class="style-title">Тема</h3>'+buttons('themeMode',[['night','Ночь'],['day','День'],['system','Система']],selected)+
 '<h3 class="style-title">Акцент</h3>'+buttons('themeAccent',['Синий','Мята','Сирень','Роза','Янтарь'].map((name,i)=>[String(i),name]),String(data.theme?.accent||0))+
   '<h3 class="style-title">Текст</h3>'+buttons('themeFont',[['1','14'],['0','16'],['2','18'],['3','20']],String(data.theme?.font||0))+
 '<h3 class="style-title">Список</h3><div class="list-demo">'+(data.hidePreview?'Текст скрыт':'Мила · До завтра')+'</div>'+
 toggle('wide','Широкий список на ПК')+toggle('compact','Компактный список')+
 row('hidePreview','eye','Скрывать текст в списке',data.hidePreview?'Вкл.':'Выкл.')+
 '<h3 class="style-title">Фон</h3>'+buttons('wallpaper',[['0','Точки'],['1','Чистый фон'],['2','Орбиты']],String(display.wallpaper))+toggle('square','Уменьшить скругления')+
 '<h3 class="style-title">Движение</h3>'+toggle('reduce','Меньше движения')+
 (undoStyle?row('undoStyle','back','Отменить сброс'):row('resetStyle','sliders','Сбросить вид'));
}
function settingRows(query){
 const entries=[
 ['profile','user','Профиль',data.me.name,'имя фото тег'],
 ['alerts','bell','Уведомления','Без звука · '+data.chats.filter(c=>c.muted).length,'звук сообщения'],
 ['privacy','lock','Приватность','Блокировки · '+data.chats.filter(c=>c.blocked).length,'заблокированы контакты приглашения аватар звонки'],
 ['security','shield','Безопасность и устройства','','пароль ключ сеансы сессии автоблокировка'],
 ['route','route','Подключение',connectionLabel(),'маршрут прокси tor сеть'],
 ['chatSettings','sliders','Чаты и оформление',data.light?'Светлая':'Тёмная','язык тема отправка'],
 ['backups','archive','Данные и резервные копии','','архив удаление неактивность'],
 ['aboutNexora','shield','О Nexora','','версия сборка'],
 ['help','chat','Помощь','','поддержка диагностика условия']
 ];
 return entries.filter(e=>e.slice(2).join(' ').toLowerCase().includes(query.trim().toLowerCase())).map(([a,i,title,value])=>row(a,i,title,esc(value))).join('')||'<p class="hint">Настройки не найдены</p>';
}
function show(view){
  originView=view;verified='';
  const c=current(),u=data.me;
  const profile=`<button class="person profile" data-a="profile">${avatar(me(),true)}<span><b>${esc(u.name)}</b><small>${esc(u.login)}</small></span>${icon('chevron',17)}</button>`;
  switch(view){
    case 'privacy':return privacyPanel();
    case 'sessions':return sessionsPanel();
    case 'join':return joinPanel('');
    case 'support':return panel('Поддержка',data.support&&data.support!==u.id?
      form('support','<label class="field">Ваше обращение<textarea name="text" required maxlength="12000" rows="5" placeholder="Что произошло?"></textarea></label><p class="hint">Администратор сможет ответить вам в личном чате. Не указывайте пароли, ключи или переписку.</p>'+primary('Проверить обращение')):
      '<p class="hint">'+(data.support?'Входящие сообщения появятся в чате «Обращения».':'Адрес администратора пока не настроен.')+'</p>','menu');
    case 'menu':return panel('Nexora',profile+row('wallet','shield','Monero','XMR')+row('new','write','Новый чат')+roomChoices()+row('join','link','Вступить по ссылке')+row('support','chat','Поддержка')+row('saved','save','Избранное')+row('invite','link','Чат по коду')+row('settings','sliders','Настройки')+sessionRows());
    case 'settings':return panel('Настройки',field('settingSearch','Найти настройку','Например, устройства','search','search','','data-optional')+'<section id="settings-list">'+settingRows('')+'</section>'+sessionRows(),'menu');
case 'chatSettings':return panel('Чаты и оформление',row('toggleShortcut','send','Отправка сообщений',data.ctrlEnter?'Ctrl+Enter':'Enter')+row('archiveInfo','archive','Архив чатов')+row('language','chat','Язык',languages[data.language||0])+colorControls(),'settings');
case 'alerts':return panel('Уведомления',privacyNotes(3)+alertOptions()+(!deviceHeader['X-Device']?'<p class="hint">В браузере оставьте вкладку открытой. В фоне уведомления могут задерживаться.</p>':'')+
 '<h3>Отдельные чаты без звука</h3>'+data.chats.filter(c=>c.muted).map(c=>row('select','mute',esc(c.name),'Без звука',c.key)).join(''),'settings');
case 'backups':return panel('Данные и резервные копии',row('archiveInfo','archive','Архив чатов')+row('inactive','clock','Удаление аккаунта',u.inactive?u.inactive+' дн.':'Выкл.')+'<p class="hint">Создание и чтение файла резервной копии доступно в приложении для компьютера.</p>','settings');
case 'aboutNexora':return panel('О Nexora',secretBox(data.buildInfo||'Нет данных о версии','Скопировать сведения'),'settings');
case 'help':return panel('Помощь','<section class="help-topics">'+guide.help.map((_,i)=>helpLink(i)).join('')+'</section>'+privacyNotes(null,'Приватность в Nexora')+walletNotice()+row('support','chat','Написать в поддержку')+row('route','route','Диагностика подключения')+row('terms','lock','Условия и правила'),'settings');
    case 'profile':return panel('Мой профиль','<div class="identity-card">'+avatarForm()+'</div>'+form('profile','<details><summary>Кто увидит имя, фото и тег</summary><div id="profile-visibility">'+visibilityPreview()+'</div></details>'+nameField(u.name)+profileTagField(data)+field('bio','О себе','Расскажите о себе','write','text',u.bio,'maxlength="160" data-optional')+`<p class="hint">Логин · ${esc(u.login)}</p><h3>Мой ID · можно отправить другу</h3><p role="status" class="hint">${publicationHint()}</p>${secretBox(u.id,'Скопировать ID')}${link('myId','Поделиться моим ID · QR')}`+primary('Сохранить')),'settings');
    case 'security':return panel('Безопасность и устройства',row('sessions','shield','Недавно активные устройства')+(row('allowCalls','phone','Входящие звонки',data.calls.enabled?'Контакты':'Выкл.')+'<p class="hint">Настройка сохраняется. Для звонков по коду включите приём в «Чате по коду».</p>')+row('idleLimit','lock','Автоблокировка',data.lockMinutes?data.lockMinutes+' мин':'Выкл.')+row('inactive','clock','Удаление аккаунта',u.inactive?u.inactive+' дн.':'Выкл.')+row('password','lock','Сменить пароль')+row('secret','key','Показать ключ профиля')+row('rotate','key','Заменить ключ профиля')+(deviceHeader['X-Device']?'<p class="hint">Вход сохраняется на этом устройстве. После блокировки потребуется пароль.</p>':tabExplanation()),'settings');
    case 'password':return panel('Смена пароля',form('password',pass('current','Текущий пароль')+pass('password','Новый пароль',true)+primary('Сменить пароль')),'security');
    case 'secret':case 'rotate':return panel('Ключ профиля',form(view,pass()+`<p class="hint">${view==='rotate'?'Старый ключ сразу перестанет действовать. Сохраните новый ключ отдельно.':'Подтвердите пароль, чтобы увидеть ключ профиля.'}</p>`+primary(view==='rotate'?'Заменить ключ':'Показать ключ')),'security');
    case 'route':return panel('Подключение',connectionContent(),'settings');
    case 'proxy':return panel('Личный прокси',form('proxy',
      `<div class="route-head"><span>Сейчас · ${esc(personalLabel())}</span><small>${data.proxy?'Укажите новые данные для замены прокси.':'Прокси добавится перед выбранным маршрутом.'}</small></div>`+
      `<div class="field"><label for="ptype">Протокол</label><select id="ptype" name="type"><option>SOCKS5</option><option ${data.proxy?.http?'selected':''}>HTTP</option></select></div>`+
      field('address',data.proxy?'Новый адрес':'Адрес','IP и порт','link','text','','autocomplete="off"')+
      field('username','Логин прокси','При необходимости','user','text','','data-optional autocomplete="off"')+
      field('password','Пароль','При необходимости','lock','password','','data-optional autocomplete="off"')+
      '<p class="hint">Первый узел для всех исходящих маршрутов по коду. Он может видеть пароли следующих прокси. </p>'+primary(data.proxy?'Заменить прокси':'Сохранить'))+(data.proxy?link('removeProxy','Удалить прокси'):''),'route');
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
          (data.nearby==='background'||data.nearby==='starting'?'':row('radioBackground','group','Разрешить работу в фоне')):''),'route');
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
      pass('password','Подтвердите пароль')+primary('Сохранить')),'route');
    case 'new':panel('Новый чат',
      form('open_id',field('id','Имя контакта, @тег или полный ID','Имя контакта, @тег или полный ID','search','text',addressInput(query),'autocomplete="off" maxlength="1500"')+'<div id="matches"></div>')+'<div id="new-options">'+
      '<h3>Мой ID</h3><p class="hint">'+publicationHint()+'</p>'+secretBox(u.id,'Скопировать ID')+link('myId','Поделиться моим ID · QR')+
      '<p class="hint">Скопируйте свой ID или вставьте полный ID собеседника. Для первого контакта через интернет отправьте текст.</p>'+
      row('join','link','Вступить по ссылке')+row('invite','link','Чат по коду · другой ПК')+roomChoices()+`<h3>Мои контакты</h3>${contacts()}</div>`);updateFinder();return;
    case 'roster':return rosterPanel(current());
case 'channel':return channelStep();
case 'group':return panel('Новая группа',form(view,field('title','Название группы','Введите название','group','text','','maxlength="48"')+
 '<p class="hint">Участники могут обсуждать сообщения. Выбирайте контакты с этого устройства или из сети. Для сетевой группы все участники должны обменяться кодами друг с другом.</p>'+roomMembers([])+primary('Создать группу')),'new');
    case 'info':{
 if(!c)return;
 const box=$('.history');
 if(box&&!chatPosition)chatPosition={key:chosen,box,session:epoch,anchor:historyAnchor(box),bottom:box.scrollHeight-box.clientHeight-box.scrollTop<35};
 panel('О чате',chatInfo(c));return fillCounts(c.key);
}
    case 'invite':
      panel('Чат по коду',`<div id="mine"></div><h3>Код собеседника</h3>`+
        form('inspect',field('code','Код прямой связи содержит сетевой адрес','Вставьте код msg1.…','link','text','','maxlength="1500"')+primary('Проверить код'))+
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
  const v=Object.fromEntries(values),version=keyGeneration;
  switch(op){
    case 'notifications':await request('notifications',{sender:values.has('sender'),content:values.has('content'),quiet:null});await refresh();return show('alerts');
case 'privacy':{
      const settings=Object.fromEntries(Object.keys(data.privacy).map(k=>[k,values.has(k)]));
      await request('privacy',{settings});closeModal();await refresh();toast('Сохранено на устройстве. Каталог обновится при подключении.');return;
    }
    case 'join':{
      const value=v.link.trim();
      if(value.startsWith('@')){
        show('new');$('#f-id').value=value;updateFinder();return;
      }
      return previewDestination(value);
    }
    case 'support':{
      const f=modal.querySelector('form[data-op=support]'),text=v.text.trim();
 if(!text)throw Error('Опишите проблему');
 if(!f||!data?.support)return;
 if(f.reviewText!==text||f.reviewRecipient!==data.support){
  f.reviewText=text;f.reviewRecipient=data.support;
  const field=f.elements.text;field.readOnly=true;
  f.querySelector('[data-review]')?.remove();
  f.querySelector('button[type=submit]').insertAdjacentHTML('beforebegin','<section data-review><h3>Перед отправкой</h3><p>Получатель · '+esc(data.support)+'</p><p>Поддержка получит текст выше и сможет ответить на ваш ID. История чата, вложения, ключи и журнал диагностики автоматически не прикладываются.</p>'+link('editSupport','Изменить текст')+link('dismiss','Отменить')+'</section>');
  f.querySelector('button[type=submit]').textContent='Отправить в поддержку';f.querySelector('[data-a=editSupport]').focus();return;
 }
 const {key}=await request('support',{text});
      await select(key);toast('Обращение отправлено');return;
    }
    case 'welcome':{
      const mode=Number(v.mode);
      await request('save_preference',{mode});
      setToken('');
      activeMode=mode;
      if(routeBack!=='start')return beginAuth(routeBack,routeLogin);
      return auth('start');
    }
    case 'unlock':return switchUser(v.login,v.pin);
    case 'device_pin':await request('device_pin',v);closeModal();toast('Настройки сохранены');break;
    case 'open_id':{
      const address=addressInput(v.id).replace(/[A-Z]/g,c=>c.toLowerCase());
      if(exactQuery(address))return action('byId',{dataset:{key:address}});
      return updateFinder();
    }
    case 'ephemeral':{
      const input=$('#live-text'),id=liveId;
 if(!id||livePhase!=='live'||!input||input.form?.dataset.live!==id||input.value!==v.text)return;
 await request('private_text',{id,text:v.text});
 if(id===liveId&&input.isConnected&&input.value===v.text){input.value='';input.focus()}return readLive();
    }
    case 'quote':case 'confirm':case 'restore':return bank(op,v);
    case 'login':return signed(await request('login',v));
    case 'register':
      if(!/^@?[a-zA-Z0-9_]{4,32}$/.test(v.login.trim()))throw Error('Проверьте логин. Используйте 4–32 символа a–z, 0–9 или _.');
      pending=v;return auth('name');
    case 'name':return signed(await request('register',{...pending,...v}),version);
    case 'issuedLocked':{
      const result=await request('secret',{password:v.password,rotate:false});
      if(!keyVisible(version)||page!=='issuedLocked')return;
      pending={secret:result.secret};return auth('issued');
    }
    case 'new_folder':{
      const name=v.name.trim();if(!name)throw Error('Введите название папки');
      await request('folder',{name,key:modal.dataset.folderKey,create:true});closeModal();return refresh();
    }
    case 'move_storage':{
      const result=await request('move_storage',v);
      if(result.temporary!==false)throw Error('Не удалось проверить новую базу.');
      temporary=false;closeModal();await refresh();toast('Профили открыты из постоянной папки');return;
    }
    case 'issued':return enter();
    case 'forgot':{
      const {login}=await request('remind',v);
      if(!keyVisible(version))return;
      pending={secret:v.secret,login};
      return auth('recovered');
    }
    case 'recovered':return auth('reset');
    case 'reset':return signed(await request('reset',{secret:pending.secret,...v}),version);
    case 'media':return sendStaged(v.text);
    case 'timer':{
 const seconds=timerSeconds(v),key=chosen;
 await request('timer',{key,seconds});await refresh();
 if(version===keyGeneration&&key===chosen){await show('info');toast('Автоудаление · '+ttlLabel(seconds))}
 return;
}
    case 'inactive':await request('inactive',{days:Number(v.days),password:v.password});closeModal();toast('Настройки аккаунта сохранены');break;

    case 'channel_set':return setListing(chosen,v.access==='listed'?normalizedChannelTag(v.channelTag):null);
case 'channelTitle':
 if(!channelDraft||!v.title?.trim())throw Error('Введите название канала');
 channelDraft.title=v.title.trim();
 return channelAccess();
case 'group':case 'channel':{
 const channel=op==='channel',draft=channel?channelDraft:null;
 if(channel&&!draft)return;
 const tag=channel&&v.access==='listed'?normalizedChannelTag(v.channelTag):null;
 const users=values.getAll('user'),error=roomChoiceError(users);if(error)throw Error(error);
 const {key}=await request('create',{users,title:channel?draft.title:v.title,icon:draft?.icon||'',channel});
 if(version!==keyGeneration)return;
 channelDraft=null;

 await select(key);
 if(tag!==null&&key===chosen)return setListing(key,tag);
 return;
}
    case 'secret':case 'rotate':{
      const result=await request('secret',{...v,rotate:op==='rotate'});
      if(!keyVisible(version)||!modal.open)return;
      return panel('Ключ профиля','<div data-profile-key><p class="hint">'+keyWarning+'</p>'+secretBox(result.secret)+link('hideKey','Скрыть ключ')+'</div>','security');
    }
    case 'listen':await request('listen',{address:v.address||'',password:v.password});break;
    case 'inspect':{
      const contact=await request('inspect',v);verified=v.code;
      return panel('Проверка контакта',`${avatar({key:contact.fingerprint,name:contact.name})}<h3>${esc(contact.name)}</h3><p class="hint">Код прямой связи · сетевой адрес ${esc(contact.address)}</p><div class="secret"><code>${esc(contact.fingerprint)}</code></div><p class="hint">Сверьте отпечаток с владельцем кода голосом или лично до добавления контакта.</p>${form('add',primary('Подтвердить и открыть чат'))}`,'invite');
    }
    case 'add':return select((await request('add',{code:verified})).key);
    case 'volunteer':
      await request('volunteer',{bind:v.bind.trim()||'auto'});closeModal();toast('Пересылка включена до выхода');break;
    case 'routing':
      await request('routing',v);closeModal();toast('Настройки подключения сохранены');break;
    case 'proxy':
      await request('personal',{proxy:{http:v.type==='HTTP',address:v.address.trim(),username:v.username,password:v.password}});
      closeModal();toast('Личный прокси сохранён');break;
    case 'profile':{
      const {tag:rawTag,...fields}=v;
      const tag=rawTag===undefined?undefined:normalizedChannelTag(rawTag);
      const previous=$('form[data-op="profile"] [name="tag"]')?.defaultValue??data.bank?.profile?.tag??'';
      await request('profile',fields);
      const changed=data.catalog&&tag!==undefined&&tag!==previous;
      if(changed)await bank('profile',{tag},false);
      closeModal();toast(changed?'Профиль сохранён. Ждём подтверждения тега':'Профиль сохранён');break;
    }
    case 'password':case 'route':
      await request(op,op==='route'?{mode:Number(v.mode)}:v);
      closeModal();toast(op==='password'?'Пароль изменён':'Изменения сохранены');break;
  }
  await refresh();
}
// Capture drafts now, and serialize local commits independently of delivery.
let sending=Promise.resolve();
const committing=new Map(),lastCommit=new Map();
function commitHint(key,delta){
 const n=(committing.get(key)||0)+delta;
 if(n>0)committing.set(key,n);else committing.delete(key);
 if(key!==chosen)return;
 const el=$('#committing');
 if(el){el.hidden=n<=0;el.textContent=n>0?'Сохраняем · '+n:''}
}
function enqueueText(form){
  const field=form.elements.text,key=chosen,value=field.value,generation=epoch;
  if(!form.isConnected||key!==inChat||current()?.canWrite===false||!value.trim()||!key||quick)return;
  if(remainingBytes(value)<0){resizeMessage();field.focus();return}
  if(lastCommit.get(key)?.value===value)return;
  const reply_to=replies.get(key);if(reply_to){replies.delete(key);drawReply()}
  const entry={value};lastCommit.set(key,entry);
  drafts.set(key,value);$('#mention-list')?.remove?.();field.focus();field.select?.();
  commitHint(key,1);
 sending=sending.then(async()=>{
    if(generation!==epoch)return;
    try{
      await request('send',{key,text:value,reply_to});
      if(generation!==epoch)return;
      if(lastCommit.get(key)===entry){
        const currentField=key===chosen?(form.isConnected?field:$('#message')):null;
        const saved=drafts.get(key);
        if(entry.errors?.length&&currentField){
          const tail=currentField.value===value?'':currentField.value;
          const restored=[...entry.errors,tail].filter(Boolean).join('\n');
          drafts.set(key,restored);
          currentField.value=restored;
          resizeMessage();
        }else{
          if(saved===value)drafts.delete(key);
          if(currentField?.value===value){currentField.value='';resizeMessage()}
        }
        refreshDraft();
      }
    }
    catch(err){
      if(generation!==epoch)return;
      if(reply_to&&!replies.has(key)){replies.set(key,reply_to);if(key===chosen)drawReply()}
      const pending=lastCommit.get(key);
      const currentField=key===chosen?(form.isConnected?field:$('#message')):null;
      const newer=currentField?.value??drafts.get(key);
      const tail=newer===pending?.value?'':newer;
      const errors=pending?.errors||[];
      errors.push(value);
      if(pending)pending.errors=errors;
      const draft=[...errors,tail].filter(Boolean).join('\n');
      drafts.set(key,draft);refreshDraft();
      if(currentField&&pending===entry){currentField.value=draft;resizeMessage()}
      toast(err.message);return;
    }finally{
      if(generation===epoch){
        if(lastCommit.get(key)===entry){
          if(entry.errors?.length&&key===chosen&&form.isConnected&&!field.value)field.value=drafts.get(key)||'';
          lastCommit.delete(key);
        }
        commitHint(key,-1);
      }
    }
if(generation===epoch){
      refresh().then(()=>{
        const box=$('.history');
        if(box&&key===chosen)box.scrollTop=box.scrollHeight;
      }).catch(e=>toast(e.message));
    }
  });
}
function waitForRetry(form,btn,error,seconds){
  const until=Date.now()+1000*seconds;
  form.dataset.waiting='true';
  if(btn)btn.disabled=true;
  error.hidden=false;
  error.setAttribute('role','status');
  error.textContent='Слишком много попыток. ';
  const clock=document.createElement('span');
  clock.setAttribute('role','timer');
  clock.setAttribute('aria-live','off');
  error.append(clock);
  function tick(){
    if(!form.isConnected)return;
    const remaining=Math.ceil((until-Date.now())/1000);
    if(remaining>0){
      clock.textContent='Повторите через '+remaining+' с.';
      setTimeout(tick,Math.min(1000,Math.max(1,until-Date.now())));
      return;
    }
    delete form.dataset.waiting;
    if(btn)btn.disabled=false;
    error.hidden=true;
    error.textContent='';
    error.setAttribute('role','alert');
  }
  tick();
}
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.dataset.op==='send'){enqueueText(e.target);return}
  if(busy||e.target.dataset.waiting)return;
  const f=e.target,fields=new FormData(f),err=f.querySelector('.error');
  if(err)err.hidden=true;
  const btn=f.querySelector('button[type="submit"],button.send');
  if(btn)btn.disabled=true;
  const input=f.querySelector('textarea');if(input)input.readOnly=true;
  busy=true;
  try{
    if(f.dataset.op==='name'){
      termsAccepted=!!f.querySelector('#accept-terms')?.checked;
      if(!termsAccepted)throw Error('Примите оферту и политику конфиденциальности');
    }
    if(['login','register','reset'].includes(f.dataset.op)){
      offerNearby=!!f.querySelector('#allow-nearby')?.checked;
    }
    await submit(f.dataset.op,fields);
  }
  catch(e){
    if(err?.isConnected&&e.retryAfter)waitForRetry(f,btn,err,e.retryAfter);
    else if(err?.isConnected){err.textContent=e.message;err.hidden=false;
 attachHelp(err,['login','forgot','reset','remind','unlock'].includes(f.dataset.op)?2:['quote','confirm'].includes(f.dataset.op)?3:helpTopic(e.message))}else toast(e.message);
    if(f.dataset.op==='name'&&e.message.includes('занят')){
      auth('register',pending.login);pending={};toast(e.message);
    }
  }finally{busy=false;if(btn&&!f.dataset.waiting)btn.disabled=false;if(f.isConnected&&f.elements.channelTag)updateChannelTag(f);if(input)input.readOnly=false}
});
function liveChoices(entries){
 const labels={1:'Напрямую',3:'Три прокси',4:'Прокси + Tor'};
 return entries.map(({state,route,reason})=>{
  const label=labels[route];
  if(!label)return '';
  if(state==='blocked'||state==='checking')return '<div class="live-unavailable"><b>'+label+'</b><small>'+esc(state==='checking'?'Проверяем шлюз…':reason||'Недоступно')+'</small></div>';
  if(state==='ready')return row('startLive','link',label,'Пригласить',route);
  if(state==='failed')return '<p class="hint">'+(route===3?'Три прокси сейчас недоступны':'Не удалось соединиться')+'</p>'+row('checkLive','link',label,'Повторить',route);
  return row('checkLive','link',label,'Проверить',route);
 }).join('');
}
async function refreshLiveRoutes(check=null){
 const node=$('#live-routes'),key=chosen,seq=keyGeneration,session=epoch;
 if(!node||!key)return;
 const valid=()=>node.isConnected&&seq===keyGeneration&&session===epoch&&key===chosen;
 const ticket=node.ticket={};
 try{
  const routes=await request('private_routes',{key,check});
  if(!valid()||node.ticket!==ticket)return;
  node.innerHTML=liveChoices(routes);
  const delay=routes.some(v=>v.state==='checking')?500:routes.some(v=>v.state==='ready')?60000:0;
  if(delay)setTimeout(()=>{if(valid()&&node.ticket===ticket)refreshLiveRoutes()},delay);
 }catch{
  if(valid()&&node.ticket===ticket)node.innerHTML='<p role="alert">Не удалось проверить маршруты</p>'+link('private','Повторить');
 }
}
function privatePanel(){
 panel('Прямой чат · без истории','<p class="hint">Оба участника должны быть в сети. Сообщения не попадут в личную переписку. Сеанс длится до закрытия или разрыва связи. Собеседник может сделать снимок экрана.</p>'+
 privacyNotes(1)+'<div id="live-routes" aria-live="polite">Загрузка маршрутов…</div><p class="hint">Проверяется доступ к шлюзу. Состояние собеседника станет известно после отправки приглашения. При обязательном Tor или личном прокси прямое подключение отключено.</p>','info');
 return refreshLiveRoutes();
}
function invitation(v){
 return '<section class="live-contact"><p>'+esc(v.identity||'Идентификатор недоступен')+'</p>'+
 (v.route===1?'<p>После подключения вы увидите IP-адреса друг друга</p>':'')+
 (v.identity&&v.name?row('acceptLive','shield','Принять приглашение','',v.id):'')+'</section>';
}
function liveBody(v){
 const route={1:'Напрямую',3:'Три прокси',4:'Прокси + Tor'}[v.route]||'Маршрут неизвестен';
 const status={dial:'Отправляем приглашение…',sending:'Отправляем приглашение…',waiting:'Ждём ответа собеседника…',answer:'Подключаемся…',connecting:'Подключаемся…'};
 const finish=v.phase==='ring'?'Отклонить':v.phase==='live'?'Завершить':'Отменить';
 const header='<div class="live-head"><strong>'+esc(v.name||'Контакт')+'</strong><button data-a="dismiss">'+finish+'</button><small>'+route+' · До закрытия или разрыва связи</small></div>';
 const body=v.phase==='live'?'<div id="live-list"></div>'+form('ephemeral','<input id="live-text" name="text" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="4096" required placeholder="Сообщение">'+primary('Отправить')).replace('<form ','<form data-live="'+esc(v.id)+'" '):v.phase==='ring'?invitation(v):'<p role="status">'+esc(status[v.phase]||'Соединяемся…')+'</p>';
 return '<div id="live-body">'+header+body+'</div>';
}
async function readLive(){
  if(liveRead||!token||page!=='chats'||document.hidden)return;
  liveRead=true;
  const session=epoch,version=liveVersion;
  try{
    const v=await request('private_state');
    if(session!==epoch||version!==liveVersion||page!=='chats'||document.hidden)return;
    if(!v.id){
      if(liveId){liveId=livePhase='';closeModal();if(!v.error)toast('Прямой чат завершён. Открыта обычная переписка')}
      if(v.error){
 if(!modal.open&&canConnect(current()||{})&&v.error.startsWith('Не удалось'))privatePanel();
 toast(v.error);
}
      return;
    }
    if(liveId!==v.id||livePhase!==v.phase||!$('#live-body')){
 liveId=v.id;livePhase=v.phase;
 panel('Прямой чат · без истории',liveBody(v));
 }
 const list=$('#live-list');
    if(list){
      const html=v.lines.map(([mine,s])=>'<p class="bubble '+(mine?'out':'')+'">'+esc(s)+'</p>').join('');
      if(list.innerHTML!==html){
 const atEnd=list.scrollHeight-list.clientHeight-list.scrollTop<30;
 list.innerHTML=html;if(atEnd)list.scrollTop=list.scrollHeight;
}
    }
  }catch{if(liveId&&version===liveVersion&&session===epoch){closeModal();toast('Связь прервана. Прямой чат закрыт')}}finally{liveRead=false}
}
setInterval(()=>{if(liveId)readLive()},450);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)concealKeys();
  if(document.hidden&&liveId)closeModal();
  if(document.hidden&&deviceHeader['X-Device']&&data?.accounts?.some(([login,pin])=>pin&&login===data.me.login)){
    void lockScreen('Заблокировано при сворачивании');
  }
});
function leaveLabel(c){
  if(isOwner(c))return c.room.channel?'Закрыть канал для всех':'Закрыть группу для всех';
  return c.room.channel?'Отписаться':'Покинуть группу';
}
function confirmRemoval(c,op){
  const [label,detail]=op==='rowClear'?['Очистить историю на устройстве','История и черновик на этом устройстве будут удалены. Чат останется в списке. Другие копии сохранятся. Отправленные сообщения не отзываются.']:
    op==='rowDelete'?['Удалить у меня','Чат исчезнет из списка. История и черновик на этом устройстве будут удалены. У собеседника останется его копия. Новое сообщение вернёт чат.']:
    [leaveLabel(c),(isOwner(c)?'Все участники потеряют возможность писать в чат.':'Вы перестанете получать новые сообщения.')+' Черновик будет удалён. Уже полученные копии останутся у участников.'];
  panel(esc(c.name),'<p>'+esc(detail)+'</p>'+row('dismiss','close','Отмена')+'<div class="danger-actions">'+row('applyRemoval','trash',label,'',c.key)+'</div>');
  Object.assign(modal.dataset,{operation:op,target:c.key,name:c.name,label});
  modal.querySelector('.content [data-a=dismiss]').focus();
}
function rowContext(el,point){
  const key=el.dataset.key,c=data?.chats.find(x=>x.key===key);
  if(!c||modal.open||busy||!el.isConnected)return;
  panel(esc(c.name),'<div class="context-actions">'+
    row('rowMute','clock',c.muted?'Настроить звук':'Без звука','',key)+
    row('rowPin','pin',c.pinned?'Открепить':'Закрепить','',key)+
    row('rowArchive','archive',c.archived?'Вернуть из архива':'В архив','',key)+
    row('rowFolder','folder','Сменить папку',c.folder||'Все чаты',key)+
    '<div class="danger-actions">'+row('rowClear','trash','Очистить историю на устройстве','',key)+
    (c.room?row('rowLeave','logout',leaveLabel(c),'',key):key.startsWith('#')?'':row('rowDelete','trash','Удалить у меня','',key))+'</div></div>');
  modal.classList.add('row-sheet');
  const box=el.getBoundingClientRect();
  modal.style.setProperty('--anchor-x',(point?.x||box.right)+'px');
  modal.style.setProperty('--anchor-y',(point?.y||box.top)+'px');
  modal.querySelector('[data-a=rowMute]').focus({preventScroll:true});
}
let heldRow;
function cancelRowHold(){
  if(heldRow)clearTimeout(heldRow.timer);
  heldRow=null;
}
const rowElement=e=>e.target.closest?.('.chats .chat[data-a=select]');
document.addEventListener('contextmenu',e=>{
  const el=rowElement(e);
  if(!el)return;
  e.preventDefault();cancelRowHold();rowContext(el,{x:e.clientX,y:e.clientY});
});
document.addEventListener('keydown',e=>{
  const el=rowElement(e);
  if(el&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')){e.preventDefault();rowContext(el)}
});
document.addEventListener('pointerdown',e=>{
  cancelRowHold();
  const el=rowElement(e);
  if(!el||e.pointerType==='mouse'||!e.isPrimary||modal.open)return;
  const h=heldRow={x:e.clientX,y:e.clientY,id:e.pointerId};
  h.timer=setTimeout(()=>{
    if(heldRow===h&&!document.hidden)rowContext(el,{x:h.x,y:h.y});
    cancelRowHold();
  },460);
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(heldRow?.id===e.pointerId&&Math.hypot(e.clientX-heldRow.x,e.clientY-heldRow.y)>9)cancelRowHold();
},{passive:true});
for(const event of ['pointerup','pointercancel','scroll','visibilitychange'])document.addEventListener(event,cancelRowHold,true);
function muteTime(end){
  return new Date(end*1000).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
}
function soundLabel(c){
  if(!c.muted)return 'Звук включён';
  return c.muteUntil?'Без звука до '+muteTime(c.muteUntil):'Без звука, пока не включите';
}
function soundMenu(c,back=''){
  const morning=new Date(),now=Math.floor(morning.getTime()/1000);
  morning.setHours(8,0,0,0);
  if(morning.getTime()<=now*1000)morning.setDate(morning.getDate()+1);
  const choices=[['На 1 час',now+3600],['До утра',morning.getTime()/1000],['На неделю',now+604800],['Пока не включу',0],['Включить звук',-1]];
  panel('Звук в чате','<h3>'+esc(c.name)+'</h3><p class="hint">'+esc(soundLabel(c))+'</p>'+
    choices.map(([name,time])=>row('applyMute','clock',name,time>0?muteTime(time):'',String(time))).join('')+
    '<p class="hint">Только для этой базы на устройстве. Упоминания тоже без звука. На других устройствах настройка отдельная. Утро начинается в 08:00 по местному времени.</p>',back);
  modal.dataset.soundKey=c.key;
}
async function setArchive(key,value){
  await request('flag',{key,field:'archived',value});
  folder='';filter='all';closeModal();
  if(chosen===key)await select('');else await refresh();
  if(!value){toast('Чат возвращён в список');return}
  toast('Чат в архиве ');
  undoArchive={key,epoch};clearTimeout(noticeTimer);
  const el=$('#toast');
  el.insertAdjacentHTML('beforeend',link('undoArchive','Отменить'));
  noticeTimer=setTimeout(()=>{el.hidden=true;undoArchive=null},6000);
}
async function checkConnection(button,status,current){
  if(!status||button.disabled||!current())return;
  button.disabled=true;
  status.textContent='Проверяем подключение…';
  try{
    const deadline=Date.now()+45000;
    let ticket;
    while(current()){
      if(Date.now()>=deadline)throw Error('diagnostic timeout');
      const reply=await request('diagnose',ticket?{ticket}:{});
      if(!current())return;
      if(!reply.pending){status.textContent=reply.result||'Проверка недоступна';return}
      if(!reply.ticket||(ticket&&ticket!==reply.ticket))throw Error('diagnostic ticket');
      ticket=reply.ticket;
      await new Promise(resolve=>setTimeout(resolve,300));
    }
  }catch{if(current())status.textContent='Не удалось проверить подключение. Повторите позже.'}
  finally{button.disabled=false}
}
async function action(act,b){
  const k=b.dataset.key;
  switch(act){
    case 'joinLink':case 'found':return previewDestination(k,b.querySelector('b')?.textContent||'');
    case 'directCode':show('invite');$('#f-code').value=k;return;
    case 'deliveryInfo':return toast(b.title);
    case 'editLookup':{
      const c=verifiedDestination;if(!c)return;
      show('new');const f=$('#f-id');f.value=c.tag||c.id;updateFinder();f.focus();return;
    }
    case 'checkServer':{
      if(!data?.catalog)return;
      const session=epoch,route=data.mode;
      return checkConnection(b,b.nextElementSibling,()=>b.isConnected&&epoch===session&&data?.mode===route);
    }
    case 'checkLookup':{
      const c=verifiedDestination;if(!c||b.disabled)return;
      const status=c.panel.querySelector('[data-lookup-status]');
      if(c.searching)return;
      const check=c.check={};
      const currentCheck=()=>c.check===check&&c===verifiedDestination&&c.epoch===epoch&&c.panel.isConnected;
      try{await checkConnection(b,status,currentCheck)}
      finally{if(c.check===check)c.check=null}
      return;
    }
    case 'confirmDestination':{
      const c=verifiedDestination;
      if(!c||c.epoch!==epoch||c.panel!==b.closest('.destination-card'))return;
      if(c.kind==='Пользователь'){
        const status=c.panel.querySelector('[data-lookup-status]');
        if(b.disabled||c.searching)return;
        c.check=null;c.searching=true;
        b.disabled=true;
        c.panel.querySelector('[data-lookup-actions]').hidden=true;
        const wait=setTimeout(()=>{if(c===verifiedDestination)status.textContent='Ищем контакт…'},180);
        try{await findPerson(c)}catch(err){
          cancelLookup(c);
          if(c!==verifiedDestination||c.epoch!==epoch||!c.panel.isConnected)return;
          status.textContent=lookupFailure(err);
          c.panel.querySelector('[data-lookup-actions]').hidden=false;
          b.textContent='Повторить';
        }finally{clearTimeout(wait);c.searching=false;b.disabled=false}
        return;
      }
      const {key}=await request('join_room',{link:c.value});
      if(c!==verifiedDestination||c.epoch!==epoch||!c.panel.isConnected)return;
 c.joining=key;
 c.panel.innerHTML='<h3>'+esc(c.name)+'</h3><section id="join-progress" role="status"></section>'+link('dismiss','Закрыть');
 await refresh();updateJoin();return;
    }
    case 'roomLink':case 'rotateLink':{
      const {link}=await request('room_link',{key:chosen,rotate:act==='rotateLink'});
      return panel('Ссылка-приглашение',secretBox(link,'Скопировать ссылку')+
        '<p class="hint">Участник вступит, когда вы будете в сети. Для сетевой группы нужны проверенные контакты всех участников. Новая ссылка отменяет прежнюю.</p>'+row('replaceLink','link','Заменить ссылку'),'info');
    }
    case 'replaceLink':return panel('Заменить ссылку?',row('rotateLink','link','Да, отключить старую ссылку'),'info');
    case 'leave':return confirmRemoval(current(),'rowLeave');
    case 'unblock':await request('flag',{key:k,field:'blocked',value:false});await refresh();return show('privacy');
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
    case 'videoCall':return panel('Видеозвонок','<h3>'+esc(current().name)+'</h3><p>Камера и микрофон включатся при начале вызова. Передача начнётся после ответа.</p><button class="primary" data-a="startVideo" data-key="'+esc(chosen)+'">Позвонить с камерой</button>'+link('dismiss','Отмена'));
case 'startVideo':if(chosen!==k||!canConnect(current()))return;closeModal();return phone.start(true);
case 'audioCall':if(modal.open)closeModal();return phone.start(false);
    case 'attach':return uploadMenu();
    case 'voice':case 'round':void recordMedia(act==='round').catch(e=>toast(e.message));return;
    case 'finishRecord':return stopCapture();
    case 'playDraft':{
      const media=modal.querySelector('.draft-list audio,.draft-list video');
      if(!media)return;
      if(media.paused)await media.play();else media.pause();return;
    }
    case 'discardDraft':return closeModal();
    case 'againDraft':{
      const round=staged[0]?.kind==='round';resetMedia();
      void recordMedia(round).catch(e=>toast(e.message));return;
    }
    case 'moveEarlier':case 'moveLater':case 'removeFile':return changeStaged(Number(k),act==='moveEarlier'?-1:act==='moveLater'?1:0);
    case 'file':case 'photos':case 'moreFiles':case 'morePhotos':{
      const file=act==='file'||act==='moreFiles';
      return pick(file?'':'image/*,video/*',true,files=>stage(files,file?'file':null,act.startsWith('more')));
    }
    case 'pack':return stickerPanel(k||"");
    case 'packMine':return showPacks();
    case 'addStickers':{
      const pack=$('#pack-name').value.trim();
      if(!pack)throw Error('Введите название набора');
      return pick('image/png,image/jpeg',true,async files=>{
        if(files.length>10||files.some(f=>f.size>1024*1024))throw Error('До 10 картинок по 1 МБ');
        for(const file of files)await request('pack_add',{pack,items:[await encodeFile(file)]});
        await showPacks();
      });
    }
    case 'removePack':return panel('Удалить набор?', '<p>'+esc(k)+' исчезнет из ваших наборов и недавних. Сообщения останутся.</p><button data-a="deletePack" data-key="'+esc(k)+'">Удалить</button><button data-a="packMine">Отмена</button>');
case 'deletePack':await request('remove_pack',{pack:k});return showPacks();
case 'clearRecentStickers':await request('clear_recent_stickers');return stickerPanel('recent');
    case 'collectSticker':await request('pack_save',{key:chosen,id:b.closest('[data-post]').dataset.post,index:Number(k)});return showPacks();
    case 'react':await request('react',{key:chosen,id:b.closest('[data-post]').dataset.post,value:k});closeModal();return refresh(true);
    case 'cancelReply':replies.delete(chosen);drawReply();$('#message')?.focus();return;
    case 'participant':{
 const p=participants(current()).find(p=>p.key===k);if(!p)return;
 return panel('Участник группы','<div class="destination-card">'+avatar(p,true)+'<h3>'+esc(p.name)+'</h3>'+secretBox(p.id,'Копировать ID')+'</div>');
}
case 'insertMember':{
 const f=$('#message'),people=participants(current()),p=people.find(x=>x.key===k);
 if(!p||!f||chosen!==inChat||!current().canWrite)return;
 const end=f.selectionStart,start=f.value.lastIndexOf('@',end-1);
 if(start<0||/\s/.test(f.value.slice(start,end)))return;
 f.setRangeText('@'+mentionToken(p,people)+' ',start,end,'end');
 f.dispatchEvent(new Event('input',{bubbles:true}));f.focus();return;
}
case 'copyText':case 'mention':case 'reply':{
      const m=messageById(b.closest('[data-post]').dataset.post);
      if(!m)return;
      if(act==='copyText'){
        const selected=window.getSelection()?.toString();
        await navigator.clipboard.writeText(selected&&m.text.includes(selected)?selected:m.text);toast('Скопировано');return;
      }
      closeModal();
      if(act==='reply'){
        replies.set(chosen,m.id);drawReply();$('#message')?.focus();return;
      }
      const people=participants(current()),p=people.find(x=>x.key===m.from);if(current()?.room&&!p)return;
const prefix='@'+(p?mentionToken(p,people):postAuthor(m))+' ';
      const f=$('#message');f.value=prefix+f.value;drafts.set(chosen,f.value);refreshDraft();resizeMessage();f.focus();f.setSelectionRange(f.value.length,f.value.length);return;
    }
    case 'galleryCopy':case 'gallerySave':case 'galleryJump':case 'galleryPage':case 'galleryReturn':return materialAction(act,k);
    case 'gallery':return gallery(k||'image',Number(b.dataset.offset||0));
    case 'savePreview':{
      const url=await fileUrl(b.dataset.post,Number(k));if(!url)return;
      const a=document.createElement('a');a.href=url;a.download=b.dataset.name;a.click();return;
    }
    case 'sticker':return stickerPreview(b);
case 'sendSticker':{
 if(b.disabled||b.dataset.chat!==chosen||!modal.open)return;
 b.disabled=true;
 const seq=keyGeneration,split=k.lastIndexOf('/');
 try{
  if(split<0)await sendWithReply('sticker',{key:chosen,id:k});
  else await sendWithReply('pack_send',{key:chosen,pack:k.slice(0,split),index:Number(k.slice(split+1))});
  if(seq===keyGeneration)closeModal();
  return refresh(true);
 }catch(e){b.disabled=false;throw e}
}
    case 'channelPhoto':{
 const d=channelDraft,seq=keyGeneration;
 return pick('image/jpeg,image/png',false,async files=>{
 const photo=files[0];
 if(!photo||!d||d!==channelDraft)return;
 if(photo.size>1024*1024||!['image/png','image/jpeg'].includes(photo.type))throw Error('Выберите PNG или JPEG до 1 МБ');
 const encoded=await encodeFile(photo);if(seq!==keyGeneration||d!==channelDraft)return;
 d.icon=encoded;d.type=photo.type;channelStep();
 });
}
case 'removeChannelPhoto':if(channelDraft){channelDraft.icon='';channelStep()}return;
case 'photo':return pick('image/jpeg,image/png',false,files=>setPhoto(files[0]));
    case 'removePhoto':return setPhoto(null);
    case 'timer':return timerPanel(current());
    case 'inactive':return inactivePanel();
    case 'pinnedList':return panel('Закреплённые у меня',data.pins.map(p=>`<button class="row pin-row" data-a="jump" data-key="${esc(p.id)}">${icon('pin',16)}<span>${esc(p.label)}</span><small>${shortTime(p.at)}</small></button>`).join(''));
    case 'jump':{
      chatPosition=null;
      if(modal.open)closeModal();
      const key=chosen,generation=epoch,revision=current()?.deletionRevision;
      $('.history').restoreJob=null;
      while(!messageById(k)&&more){
        const before=(older[0]||data.messages[0])?.id;if(!before)break;
        const v=await request('state',{key,before});
        if(key!==chosen||generation!==epoch||revision!==current()?.deletionRevision||v.chats?.find(c=>c.key===key)?.deletionRevision!==revision)return;
        if(!v.messages.length||v.messages[0].id===before)break;
        older=[...v.messages,...older];more=v.more;
      }
      $('.find input').value='';$('.find').hidden=true;renderHistory();
      const el=document.querySelector('.history [data-post="'+CSS.escape(k)+'"]');
      if(!el)return toast('Сообщение недоступно');
      el.scrollIntoView({block:'center'});el.classList.add('highlight');
      setTimeout(()=>el.classList.remove('highlight'),1400);return;
    }
    case 'forwardPost':{
      const id=b.closest('[data-post]').dataset.post;
      return panel('Переслать сообщение','<div data-post="'+esc(id)+'">'+forwardTargets().map(c=>row('chooseTarget','chat',esc(c.name),c.id||'',c.key)).join('')+'</div>');
    }
    case 'chooseTarget':{
      const id=b.closest('[data-post]').dataset.post,target=forwardTargets().find(c=>c.key===k);
      if(!target||!messageById(id))return closeModal();
      return panel('Переслать сообщение','<div data-post="'+esc(id)+'"><h3>'+esc(target.name)+'</h3><p class="hint">'+esc(target.id)+'</p>'+(current()?.room?.channel||messageById(id)?.channelSource?'<p class="hint">Получатель увидит название и фото канала. Имя редактора останется скрытым.</p>':'')+'<button class="primary" data-a="forwardNow" data-key="'+esc(k)+'">Переслать</button></div>');
    }
    case 'forwardNow':{
      const id=b.closest('[data-post]').dataset.post;
      if(!messageById(id)||!forwardTargets().some(c=>c.key===k))return closeModal();
      await request('forward_post',{key:chosen,id,to:k});closeModal();toast('Добавлено в чат');return refresh();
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
    case 'beginLogin':return beginAuth('login');
    case 'beginRegister':return beginAuth('register');
    case 'cancelMode':return auth(routeBack,routeLogin);
    case 'changeMode':
      routeBack=page;
      routeLogin=$('#f-login')?.value||'';
      pending={};
      return auth('welcome');
    case 'private':return privatePanel();
    case 'checkLive':return refreshLiveRoutes(Number(k));
    case 'startLive':case 'confirmDirect':{
 const c=current();
 if(!c||!canConnect(c)||!modal.open)return;
 if(act==='startLive'&&k==='1'){
  return panel('Подключиться напрямую?','<h3>'+esc(c.name)+'</h3><p>После подключения вы увидите IP-адреса друг друга</p>'+
  '<p class="hint">Прямой чат · без истории. До закрытия или разрыва связи.</p>'+row('confirmDirect','shield','Пригласить напрямую','',chosen)+row('private','back','Отмена'),'info');
 }
 if(act==='confirmDirect'&&k!==chosen||act==='startLive'&&!['3','4'].includes(k))return;
 const session=epoch,seq=keyGeneration;
 let reply;
 try{reply=await request('private_chat',{key:chosen,route:act==='confirmDirect'?1:Number(k)})}
 catch(e){if(session===epoch&&seq===keyGeneration){privatePanel();toast(e.message)}return}
 if(session!==epoch)return;
 if(seq!==keyGeneration){if(reply?.id)await request('call_stop',{id:reply.id});return}
 closeModal();return readLive();
}
    case 'acceptLive':if(!liveId||livePhase!=='ring'||liveId!==k||!modal.open)return;await request('call_answer',{id:liveId});return readLive();
    case 'language':return panel('Язык',languages.map((name,i)=>'<button class="row" data-a="setLang" data-key="'+i+'">'+name+'</button>').join(''),'settings');
    case 'setLang':await request('language',{language:Number(k)});closeModal();previous='';await refresh(true);show('settings');return;
    case 'wallet':return openWallet();
 case 'receiveWallet':return openWallet('receive');
 case 'sendWallet':return openWallet('send');
 case 'walletHistory':return openWallet('history');
    case 'pay':if(data.bank?.recovered||data.bank?.wallet?.recovered)return panel('Оплата из чата','<p>Открыт остаток удалённого профиля. Для оплаты из чата вернитесь к своему кошельку.</p>'+row('homeWallet','user','К своему кошельку'));
 if(current()?.id&&!current().blocked)return openWallet('send',current().id);return;
    case 'syncWallet':return syncBalance(b);
    case 'homeWallet':walletTab='overview';walletTo=walletAmount='';return bank('home');
    case 'cancelQuote':return bank('cancel');
    case 'recoverWallet':return panel('Доступ к остатку XMR','<p>Для действующего профиля откройте «Мой кошелёк». Здесь проверяется только остаток удалённого аккаунта.</p>'+form('restore',pass('recovery','Последний синхронизированный ключ удалённого профиля Nexora')+'<p class="hint">Не вводите ключ Monero, фразу восстановления или ключ резервной копии. Локальный кошелёк открывается в прежней версии на исходном устройстве.</p>'+primary('Проверить остаток'))+link('wallet','Назад к обзору'));
    case 'byId':await request('search_directory',{query:k});return refresh(true);
    case 'myId':{
      const generation=keyGeneration,session=epoch;
      const {id,qr}=await request('my_id');
      if(session!==epoch||generation!==keyGeneration||id!==data.me.id||!/^m1-[a-f0-9]{32}$/.test(id))return;
      const path=qr.flatMap((row,y)=>row.map((dark,x)=>dark?'M'+x+' '+y+'h1v1h-1Z':'')).join('');
      panel('Мой ID','<div class="destination-card"><svg class="id-qr" role="img" aria-label="QR-код публичного ID" shape-rendering="crispEdges" viewBox="0 0 '+qr.length+' '+qr.length+'"><path fill="black" d="'+path+'"/></svg>'+
        secretBox(id,'Скопировать ID')+'<p class="hint">'+publicationHint()+'</p>'+
        '<button class="primary" data-a="shareId">Поделиться</button>'+link('copyId','Скопировать ID')+'</div>');
      return;
    }
    case 'shareId':{
      const id=data.me.id;
      if(!/^m1-[a-f0-9]{32}$/.test(id))return;
      if(deviceHeader['X-Device']){location.href='nexora-share://id/'+id;return}
      if(navigator.share){
        try{await navigator.share({text:id,title:'Мой ID в Nexora'});return}
        catch(e){if(e.name==='AbortError')return}
      }
      await navigator.clipboard.writeText(id);toast('ID скопирован для отправки');return;
    }
    case 'infoFind':closeModal();if($('.find')?.hidden)return action('find',b);$('.find input')?.focus();return;
case 'roster':return rosterPanel(current());
 case 'memberRole':return current().banned?.includes(k)?membershipConfirm(current(),k,'unban'):rolePanel(current(),k);
 case 'membershipConfirm':return membershipConfirm(current(),k,b.dataset.role);
 case 'applyRole':{
 const c=current();if(!isOwner(c)||chosen!==b.dataset.room||!c.room.channel||k===data.me.login)return;
 await request('channel_member',{key:chosen,member:k,action:b.dataset.role});await refresh();
 if(chosen===c.key&&b.isConnected)rosterPanel(current());return;
 }
 case 'listing':return listingPanel(current());
case 'copyChannelTag':{
 const pub=current()?.room?.publishing;
 if(pub?.listed&&pub.tag){await navigator.clipboard.writeText('@'+pub.tag);toast('Тег скопирован')}
 return;
}
case 'copyChatId':{
 if(!k||k!==chatId(current()))return;
 try{await navigator.clipboard.writeText(k);toast('ID скопирован')}
 catch{toast('Выделите и скопируйте ID вручную')}
 return;
}
case 'copyId':
      try{await navigator.clipboard.writeText(data.me.id);toast('Ваш ID скопирован')}
      catch{show('profile')}return;
    case 'moveStorage':return panel('Перенос профилей',form('move_storage',
      '<p>Очистка временных файлов может удалить профиль. Проверьте резервную копию и закройте другие окна Nexora.</p>'+
      '<p class="hint">Все локальные профили и переписка будут скопированы в постоянную папку Nexora. Исходная база останется во временной папке. Архив переписки не заменяет копию профиля.</p>'+
      pass()+primary('Перенести и проверить')));
    case 'hideKey':return concealKeys();
    case 'savedKey':if(page==='issuedLocked')return enter();return;
    case 'copy':
      try{await navigator.clipboard.writeText(b.previousElementSibling.textContent);toast('Скопировано')}
      catch{toast('Выделите и скопируйте код вручную')}return;
    case 'themeMode':case 'themeAccent':case 'themeFont':case 'displayStyle':case 'wallpaper':case 'resetStyle':case 'undoStyle':case 'hidePreview':{
 const {change,undo}=nextStyle(act,k);if(!change)return;
 const y=modal.scrollTop;
 await request('theme',change);undoStyle=undo||null;
 await refresh(true);show('chatSettings');modal.scrollTop=y;
 const target=act==='resetStyle'?'undoStyle':act==='undoStyle'?'resetStyle':act;
 Array.from(modal.querySelectorAll('button')).find(node=>node.dataset.a===target&&(!k||node.dataset.key===k))?.focus({preventScroll:true});
 return;
}
case 'theme':{
      if(!data){document.body.classList.toggle('light');$('.theme-switch').innerHTML=themeButton();return}
      await request('theme',{light:!data.light});await refresh();if(modal.open)show('settings');return;
    }
    case 'login':case 'register':case 'forgot':{
      if(act==='forgot')termsAccepted=false;
      if(act!=='register')registrationName='';
      const login=pending.login||'';pending={};return auth(act,login);
    }
    case 'accounts':return panel('Сменить аккаунт',row('addAccount','group','Добавить аккаунт')+row('pinDevice','lock','Локальный пароль')+accountButtons(data.accounts.filter(([login])=>login!==data.me.login)),'menu');
    case 'switch':{
      const locked=(data?.accounts||accounts).find(a=>a[0]===k)?.[1];
      if(!locked)return switchUser(k);
      return panel('Войти',form('unlock','<input type="hidden" name="login" value="'+esc(k)+'">'+pass('pin','Локальный пароль')+primary('Войти')));
    }
    case 'pinDevice':return panel('Локальный пароль',form('device_pin',pass()+field('pin','Новый пароль','От 6 символов','lock','password','','maxlength="128" data-optional')+'<p class="hint">Защищает этот аккаунт на устройстве. Пустое поле отключит пароль.</p>'+primary('Сохранить')));
    case 'lockDevice':return lockScreen();
    case 'switchAccount':if(deviceHeader['X-Device'])return action('accounts',b);return action('addAccount',b);
    case 'addAccount':{
      const mode=activeMode||data.mode;
      parkDrafts();await request('pause');clear(false);pausedChat=null;accounts=[];activeMode=mode;
      authReason='Сменить аккаунт';root.replaceChildren();page='switching';
      try{return await beginAuth('login')}catch{await welcome();return}
    }
    case 'idleLimit':return panel('Автоблокировка',[0,1,5,15,30].map(m=>row('chooseIdle','clock',m?m+' мин':'Выкл.',m===(data.lockMinutes||0)?'✓':'',String(m))).join(''),'security');
    case 'chooseIdle':await request('idle_limit',{minutes:Number(k)});await refresh();return show('security');
    case 'logout':return panel('Выйти из аккаунта?','<p>Для нового входа понадобится пароль. Переписка останется, несохранённые черновики исчезнут. Вкладки этого сеанса закроют профиль.</p>'+row('confirmLogout','logout','Выйти')+row('dismiss','close','Отмена'));
    case 'confirmLogout':return logout();
    case 'editSupport':{
 const f=b.closest('form');f.reviewText=null;f.elements.text.readOnly=false;
 f.querySelector('[data-review]')?.remove();f.querySelector('button[type=submit]').textContent='Проверить обращение';f.elements.text.focus();return;
}
case 'readHelp':return readHelp(Number(k));
case 'stayHere':modal.querySelector('#exit-check')?.remove();return;
 case 'discardHere':if(modal.querySelector('#exit-check'))closeModal();return;
 case 'dismiss':if(!safeExit())closeModal();return;
    case 'return':if(!safeExit())return show(modal.dataset.back);return;
    case 'stop':await request('stop');return refresh();
    case 'requests':return panel('Запросы на переписку',contactRequests().map(c=>
      '<section class="setting-card"><h3>'+esc(data.hidePreview?'Новый контакт':c.name)+'</h3>'+
      row('select','write','Ответить','',c.key)+row('rowDelete','trash','Отклонить','',c.key)+row('denyRequest','shield','Заблокировать','',c.key)+'</section>').join(''));
    case 'denyRequest':
      if(contactRequests().some(c=>c.key===k)){
        await request('flag',{key:k,field:'blocked',value:true});
        closeModal();await refresh();
      }
      return;
    case 'select':return select(k);
    case 'saved':return select('#saved');
    case 'back':return select('');
    case 'quietAll':{const p=data.notifications||{};await request('notifications',{sender:!!p.sender,content:!!p.content,quiet:!p.quiet});await refresh();return show('alerts')}
case 'toggleShortcut':await request('send_shortcut',{ctrl_enter:!data.ctrlEnter});await refresh();return show('settings');
    case 'retryList':return enter();
    case 'clearLookup':{
      folder=query='';filter='all';$('.search input').value='';list();
      const f=$('#matches')&&$('#f-id');
      if(f){f.value='';updateFinder();f.focus()}else $('.search input').focus();
      return;
    }
    case 'fillFolder':{
      const eligible=data.chats.filter(c=>!c.archived&&c.folder!==folder);
      panel('Добавить чат','<p>Переместить в «'+esc(folder)+'»</p>'+(eligible.map(c=>row('moveIntoFolder','chat',esc(c.name),c.folder||'Все чаты',c.key)).join('')||link('new','Написать по ID')));
      modal.dataset.targetFolder=folder;return;
    }
    case 'moveIntoFolder':{
      const name=modal.dataset.targetFolder;
      if(name!==folder||!data.folders.includes(name))throw Error('Папка недоступна');
      await request('folder',{key:k,name,create:false});closeModal();return refresh(true);
    }
    case 'showAll':if(filter==='all')folder='';filter='all';query='';$('.search input').value='';return list();
    case 'folder':if(k!==folder)filter='all';folder=k;query='';$('.search input').value='';return list();
    case 'filter':filter=k;return list();
    case 'outbox':return outbox();
case 'cancelQueued':{
 const c=data.chats.find(x=>x.key===k);
 if(!c||!b.dataset.id)return;
 return panel('Отменить отправку?','<h3>'+esc(c.name)+'</h3><p>Сообщение удалится с устройства, повторные попытки прекратятся. Уже полученные копии останутся.</p>'+
 '<button data-a="dropQueued" data-key="'+esc(k)+'" data-id="'+esc(b.dataset.id)+'">Отменить отправку</button>'+link('outbox','Оставить в очереди'));
}
case 'dropQueued':
 await request('cancel_queued',{key:k,id:b.dataset.id});
 await refresh();return outbox();
case 'retryRoute':await request('retry_route');return refresh();
    case 'cancelUpload':return cancelPreparation();
    case 'repeatUpload':if(preparation?.failed&&preparation.key===chosen)void prepareFiles(preparation);return;
    case 'retry':await request('retry',{key:chosen});return refresh();
    case 'removeProxy':await request('personal',{proxy:null});closeModal();return refresh();
    case 'older':{
      const first=older[0]||data.messages[0],key=chosen,revision=current()?.deletionRevision;
      if(!first)return;
      const v=await request('state',{key,before:first.id});
      if(key!==chosen||revision!==current()?.deletionRevision||v.chats?.find(c=>c.key===key)?.deletionRevision!==revision)return;
      const line=$('.find'),before=line.hit;
      older=[...v.messages,...older];more=!!v.more&&v.messages.length>0&&v.messages[0].id!==first.id;
      renderHistory(false,true);
      if(!line.hidden&&before&&line.hit===before){
        const ids=historyHits(liveHistory(v.messages),$('.find input').value,$('.find input[type=date]').value,$('.find select').value);
        if(ids.length){line.hit=ids.at(-1);markHistory(liveHistory([...older,...data.messages]));$('.history .history-hit')?.scrollIntoView({block:'center'})}
      }
      return;
    }
    case 'toEnd':{
      const history=$('.history');history.restoreJob=null;history.scrollTop=history.scrollHeight;
      updateEndButton(history);queueRead();return;
    }
    case 'hitPrev':case 'hitNext':return markHistory(liveHistory([...older,...data.messages]),act==='hitNext'?1:-1);
    case 'find':{
      const line=$('.find'),box=$('.history'),opening=line.hidden;
      if(opening)line.origin=historyAnchor(box);
      line.hidden=!opening;line.hit=null;
      for(const field of line.querySelectorAll('input,select'))field.value='';
      box.querySelector('.history-hit')?.classList.remove('history-hit');
      renderHistory();returnTo(box,line.origin);
      if(opening)$('.find input').focus();
      else (document.querySelector('.header-tools [data-a=find]')?.offsetWidth?document.querySelector('.header-tools [data-a=find]'):document.querySelector('.header-tools [data-a=info]'))?.focus();
      return;
    }
    case 'restoreHistory':{
      const result=await request('restore_history',{key:chosen});
      closeModal();toast(localTerm('Восстановлено')+' · '+messageCount(result.added));return refresh();
    }
    case 'rowMute':case 'rowPin':case 'rowArchive':case 'rowFolder':
    case 'rowClear':case 'rowDelete':case 'rowLeave':{
      const c=data.chats.find(x=>x.key===k);
      if(!c)throw Error('Чат недоступен');
      if(act==='rowMute')return soundMenu(c);
      if(act==='rowArchive')return setArchive(k,!c.archived);
      if(act==='rowPin'){
        await request('flag',{key:k,field:'pinned',value:!c.pinned});
        closeModal();return refresh();
      }
      if(act==='rowFolder'){
        panel('Сменить папку','<h3>'+esc(c.name)+'</h3>'+['',...(data.folders||[])].map(name=>
          row('assignFolder','folder',esc(name||'Все чаты'),name===(c.folder||'')?'✓':'',name)).join('')+
          form('new_folder',field('name','Новая папка','До 9 символов','folder','text','','maxlength="9"')+primary('Создать и переместить')),modal.classList.contains('info-sheet')?'info':'');
        modal.dataset.folderKey=k;return;
      }
      return confirmRemoval(c,act);
    }
    case 'assignFolder':
      await request('folder',{key:modal.dataset.folderKey,name:k,create:false});closeModal();return refresh();
    case 'applyRemoval':{
      const c=data.chats.find(x=>x.key===k),op=modal.dataset.operation;
      if(!c||k!==modal.dataset.target||c.name!==modal.dataset.name||!['rowClear','rowDelete','rowLeave'].includes(op)||
        (op==='rowLeave'&&(!c.room||leaveLabel(c)!==modal.dataset.label)))throw Error('Чат изменился. Откройте меню заново');
      if(op==='rowLeave')await request('leave_room',{key:k,close:isOwner(c)});
      else await request('remove_local',{key:k,hide:op==='rowDelete'});
      drafts.delete(k);replies.delete(k);closeModal();
      return chosen===k?select(''):refresh();
    }
    case 'archiveInfo':return panel('Архив чатов','<p>Новое сообщение возвращает чат в список, если в нём включён звук. Беззвучный чат остаётся в архиве.</p><p class="hint">Архив меняет только расположение чатов. Резервная копия при этом не создаётся.</p>','settings');
    case 'archived':return setArchive(chosen,!current().archived);
    case 'undoArchive':if(undoArchive?.epoch===epoch)return setArchive(undoArchive.key,false);return;
    case 'muted':return soundMenu(current(),'info');
    case 'applyMute':{
      const key=modal.dataset.soundKey,end=Number(k);
      await request('mute',{key,muted:end>=0,until:end>0?end:null});
      closeModal();await refresh();
      const chat=data.chats.find(c=>c.key===key);if(chat)toast(soundLabel(chat));
      return;
    }
    case 'pinned':case 'blocked':
      await request('flag',{key:chosen,field:act,value:!current()[act]});
      closeModal();
      return refresh();
    case 'smile':
      if($('.emojis')){$('.emojis').remove();return}
      $('.compose').insertAdjacentHTML('beforeend',`<div class="emojis">${['🙂','😊','😂','😍','🥳','😎','🤔','😢','👍','👋','❤️','🔥','👏','🎉','✅','✨'].map(x=>`<button data-a="emoji">${x}</button>`).join('')}</div>`);return;
    case 'emoji':{
      const m=$('#message');m.setRangeText(b.textContent,m.selectionStart,m.selectionEnd,'end');m.focus();drafts.set(chosen,m.value);refreshDraft();resizeMessage();$('.emojis').remove();return;
    }
    default:if(data)return show(act);
  }
}
document.addEventListener('keydown',e=>{
  if(e.target?.dataset?.a==='deliveryInfo'&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');
  if(!e.target.closest('.compose'))$('.emojis')?.remove();
  if(!b||busy)return;
 if(b.dataset.a==='checkServer'||b.dataset.a==='checkLookup'||b.dataset.a==='confirmDestination'&&verifiedDestination?.kind==='Пользователь'){
   try{await action(b.dataset.a,b)}catch(err){toast(err.message)}
   return;
 }
 if(b.dataset.a==='syncWallet'){
  const session=epoch;
  try{await syncBalance(b)}catch(e){if(epoch===session)toast(e.message)}
  return;
 }
 busy=true;
  try{await action(b.dataset.a,b)}catch(err){toast(err.message)}finally{busy=false}
});
document.addEventListener('change',e=>{
  if(e.target.form?.dataset.op==='privacy'&&['hide_name','hide_avatar'].includes(e.target.name)){
 const f=e.target.form.elements;
 updateList('#visibility',visibilityPreview({hide_name:f.hide_name.checked,hide_avatar:f.hide_avatar.checked}));
}
if(e.target.id==='roster-filter')updateRoster();
if(e.target.name==='access'){
 const wrap=e.target.form?.querySelector('.listing-tag');
 if(wrap){wrap.hidden=e.target.value!=='listed';updateChannelTag(e.target.form);if(channelDraft&&e.target.form.dataset.op==='channel')channelDraft.listed=!wrap.hidden;}
}
if(e.target.name==='user'&&['group','channel'].includes(e.target.form?.dataset.op)){
 const form=e.target.form,selected=new FormData(form).getAll('user');
 const error=roomChoiceError(selected);
 if(error){e.target.checked=false;toast(error);return}
 $('#capacity').textContent=capacity(selected.length);
 if(channelDraft&&form.dataset.op==='channel')channelDraft.members=selected;
}
if(e.target.name==='preset' &&e.target.form?.dataset.op==='timer'){
 const custom=$('#timer-custom');custom.hidden=custom.disabled=e.target.value!=='-1';
 if(!custom.hidden)custom.querySelector('input').focus();
}
if(e.target.id==='gallery-day' &&currentGallery)gallery(currentGallery.kind,0,e.target.value).catch(err=>toast(err.message));
  if(e.target.id==='allow-nearby')offerNearby=e.target.checked;
  if(e.target.matches('form[data-op="route"] input[name="mode"]'))updateRoute();
});
document.addEventListener('input',e=>{
  if(e.target.form?.dataset.op==='quote'){walletTo=e.target.form.elements.to.value;walletAmount=e.target.form.elements.amount.value;}
if(e.target.form?.dataset.op==='profile'){
 const f=e.target.form.elements;
 updateList('#profile-visibility',visibilityPreview(data.privacy,f.namedItem('name').value,f.tag?.value||''));
}
if(e.target.name==='settingSearch')updateList('#settings-list',settingRows(e.target.value));
if(e.target.name==='rosterQuery')updateRoster();
if(e.target.name==='channelTag')updateChannelTag(e.target.form);
if(channelDraft&&e.target.form?.dataset.op==='channel'&&e.target.name==='channelTag')channelDraft.tag=e.target.value;
if(channelDraft&&e.target.form?.dataset.op==='channelTitle' &&e.target.name==='title')channelDraft.title=e.target.value;
  if(page==='name'&&e.target.id==='f-name')registrationName=e.target.value;
  if(e.target.matches('form[data-op=open_id] [name=id]'))updateFinder();
  if(e.target.matches('.search input')){query=e.target.value;list()}
  if(e.target.matches('.find input,.find select'))markHistory(liveHistory([...older,...data.messages]),0,true);
  if(e.target.id==='message'){drafts.set(chosen,e.target.value);refreshDraft();resizeMessage();suggestMembers(e.target)}
});
document.addEventListener('keydown',e=>{
  if(modal.open)return;
  if(e.key==='Escape'&&page==='welcome'&&activeMode&&!busy){auth(routeBack,routeLogin);return}
  if(e.key==='Escape'&&quick){quick.locked=true;finishQuick(quick);return}
  if(e.key==='Enter'&&e.target.matches('.find input[type=search]')&&!e.isComposing){e.preventDefault();markHistory(liveHistory([...older,...data.messages]),e.shiftKey?1:-1);return}
  if(e.key==='Enter'&&e.target.matches('.search input')&&$('.chats [data-a="byId"]')){
    e.preventDefault();$('.chats [data-a="byId"]').click();return;
  }
  if(e.target.id==='message'&&sendShortcut(e,data?.ctrlEnter)){
    e.preventDefault();if(!e.repeat)e.target.form.requestSubmit();
  }
  if(e.key==='Escape'){
    if($('.emojis'))$('.emojis').remove();
    else if($('.find:not([hidden])'))$('.find [data-a=find]').click();
    else if(chosen)select('').catch(e=>toast(e.message));
  }
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&data&&!e.target.matches('input,textarea,select,[contenteditable]')&&$('.search input')?.offsetWidth){
    e.preventDefault();$('.search input').focus();
  }
});
async function boot(){
  if(deviceHeader['X-Device']){
    const saved=await request('resume');
    accounts=saved.accounts||[];
    if(saved.paused)authReason='Вход приостановлен на устройстве';
    else if(accounts[0]?.[1])authReason='Для входа нужен локальный пароль';
    if(saved.token){activeMode=saved.mode;offerNearby=!!saved.share;return signed(saved)}
  }else{
    let saved;
    try{saved=sessionStorage.getItem('nexora.session')}catch{}
    if(saved){setToken(saved);offerNearby=false;return enter()}
  }
  welcome();
}
boot().catch(err=>{welcome();toast(err.message)});


function isOwner(c){return c?.room?.users[0]===data.me.login}
function chatMarks(c){
  const type=c.room?(c.room.channel?'channel':'group'):c.key==='#saved'?'save':c.key==='#support'?'shield':'';
  return (type?icon(type,15):'')+(isOwner(c)?'<i class="admin-mark" title="Администратор" aria-label="Администратор">'+icon('shield',14)+'</i>':'')+
    (c.muted?'<i class="muted-mark" title="'+esc(soundLabel(c))+'" aria-label="'+esc(soundLabel(c))+'"><svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" fill="none" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/></svg></i>':'');
}
function chatId(c){
 if(!c||['#saved','#support'].includes(c.key))return '';
 if(c.room){
  const id=c.room.id;
  return id&&id.includes(':')?(c.room.channel?'ch-'+id.split(':')[1]:id):'';
 }
 return c.id||'';
}
function memberInfo(k){
 const p=k===data.me.login?data.me:[...data.contacts,...data.chats].find(x=>x.key===k);
 return {name:p?.name||'Участник',id:p?.id||k};
}
function rosterItems(c,filter='all',query=''){
 if(!isOwner(c)||!c.room.channel)return '';
 const people=filter==='banned'?c.banned||[]:c.room.users;
 return people.map(k=>{
 const owner=k===data.me.login,editor=c.room.publishing?.editors?.includes(k);
 const p=memberInfo(k);
 if(filter==='editors'&&!editor||!(p.name+' '+p.id).toLowerCase().includes(query.trim().toLowerCase()))return '';
 return '<button class="roster-row" '+(owner?'disabled':'data-a="memberRole" data-key="'+esc(k)+'"')+'><span><b>'+esc(p.name)+'</b><small>'+esc(p.id)+'</small></span><span>'+ (owner?'Владелец':filter==='banned'?'Заблокирован':editor?'Редактор':'Подписчик')+'</span></button>';
 }).join('')||'<p class="hint">Нет участников в этом списке</p>';
}
function rosterPanel(c){
 if(!isOwner(c)||!c.room.channel)return;
 panel('Участники','<h3>'+esc(c.name)+'</h3><select aria-label="Роль" id="roster-filter"><option value="all">Участники</option><option value="editors">Редакторы</option><option value="banned">Заблокированные</option></select>'+field('rosterQuery','Поиск','Имя или ID','search','search','','data-optional')+'<section id="roster-items">'+rosterItems(c)+'</section>','info');
}
function updateRoster(){
 if($('#roster-items'))updateList('#roster-items',rosterItems(current(),$('#roster-filter').value,$('#f-rosterQuery').value));
}
function membershipConfirm(c,k,role){
 if(!isOwner(c)||!c.room.channel||k===data.me.login)return;
 const banned=c.banned?.includes(k);
 if(role==='unban'?!banned:!c.room.users.includes(k))return;
 const [label,hint]={
 ban:['Заблокировать в канале','Войти по ссылке, ID или тегу нельзя до снятия запрета. Личные сообщения останутся доступны, если контакт не заблокирован отдельно.'],
 remove:['Удалить из канала','Участник потеряет права. Он сможет снова вступить по действующей ссылке или через открытый каталог.'],
 unban:['Снять запрет','Можно будет заново запросить доступ по действующей ссылке или через каталог. Подписка и права редактора не восстановятся автоматически.']
 }[role];
 const p=memberInfo(k);
 panel(label+'?','<h3>'+esc(c.name)+'</h3><b>'+esc(p.name)+'</b><small>'+esc(p.id)+'</small><p class="hint">'+hint+'</p><button class="primary" data-a="applyRole" data-role="'+role+'" data-key="'+esc(k)+'" data-room="'+esc(c.key)+'">'+label+'</button>'+link('roster','Отмена'),'roster');
}
function rolePanel(c,k){
 if(!isOwner(c)||!c.room.channel||k===data.me.login||!c.room.users.includes(k))return;
 const {name,id}=memberInfo(k),editor=c.room.publishing?.editors?.includes(k);
 const hint=editor?'Участник сможет только читать канал. Открытый черновик не будет опубликован после обновления прав.':'Редактор может отправлять текст и вложения от имени канала. Управление доступом, участниками и ролями останется у владельца.';
 panel('Права участника','<p>'+esc(c.name)+'</p><h3>'+esc(name)+'</h3><small>'+esc(id)+'</small><p class="hint">'+hint+'</p><button class="primary" data-a="applyRole" data-key="'+esc(k)+'" data-role="'+(editor?'reader':'editor')+'" data-room="'+esc(c.key)+'">'+(editor?'Отозвать право публикации':'Разрешить публикации')+'</button>'+
 '<button class="link" data-a="membershipConfirm" data-role="remove" data-key="'+esc(k)+'">Удалить из канала</button>'+
 '<button class="link" data-a="membershipConfirm" data-role="ban" data-key="'+esc(k)+'">Заблокировать в канале</button>','roster');
}
function chatInfo(c){
 const id=chatId(c),existing=data.chats.some(t=>t.key===c.key);
 const person=!c.room&&!['#saved','#support'].includes(c.key),connect=person&&canConnect(c);
 const tile=(a,i,label)=>'<button type="button" data-a="'+a+'">'+icon(i,21)+'<span>'+label+'</span></button>';
 const header='<section class="info-identity">'+avatar(c,true)+'<h3>'+esc(c.name)+'</h3>'+
 '<small>'+esc(sub(c))+'</small>'+(id?'<div class="chat-id"><span dir="ltr">'+esc(id)+'</span><button data-a="copyChatId" data-key="'+esc(id)+'">'+icon('copy',16)+' Копировать ID</button></div>':'')+'</section>';
 const actions='<div class="profile-actions">'+tile('dismiss','chat','Чат')+
 (existing&&c.key!=='#saved'?tile('muted','clock',c.muted?'Звук':'Без звука'):'')+
 (connect?tile('audioCall','phone','Звонок'):'')+tile('infoFind','search','Поиск')+'</div>';
 const members=c.room?.channel?(isOwner(c)?row('roster','group','Участники и роли',c.room.users.length):''):c.room?'<details class="info-roster"><summary>В составе '+c.room.users.length+' из '+data.roomLimit+' · ждут доставки '+(c.pendingInvites||0)+'</summary>'+
 c.room.users.map(login=>'<p class="member">'+esc(login===data.me.login?data.me.name:[...data.chats,...data.contacts].find(x=>x.key===login)?.name||'Участник')+'</p>').join('')+'</details>':'';
 const settings=(c.room?.channel&&isOwner(c)?row('listing','route','Доступ к каналу',c.room.publishing?.listed?'По ID':'Закрыт'):'')+
 (connect?row('private','link','Прямой чат')+row('videoCall','video','Видеозвонок'):'')+
 (person&&id&&!c.blocked?row('pay','shield','Отправить XMR'):'')+
 (existing&&isOwner(c)?row('roomLink','link','Ссылка для приглашения'):'')+
 (existing?row('pinned','pin',c.pinned?'Открепить':'Закрепить')+row('archived','archive',c.archived?'Вернуть из архива':'В архив')+
 row('rowFolder','folder','Сменить папку',c.folder||'Все чаты',c.key)+row('timer','clock','Автоудаление',ttlLabel(c.ttl)):'')+
 (person&&c.peer&&!c.blocked?row('restoreHistory','archive','Загрузить историю с сервера'):'');
 const danger=existing?(c.room?row('leave','logout',leaveLabel(c)):person?row('blocked','lock',c.blocked?'Разблокировать':'Заблокировать'):''):'';
 return header+actions+(settings?'<div class="setting-card">'+settings+'</div>':'')+members+
 (person&&c.peer?'<p class="hint info-print">Отпечаток · '+esc(c.peer.fingerprint)+'</p>':'')+
 sectionGrid()+(danger?'<div class="setting-card info-danger">'+danger+'</div>':'');
}
let verifiedDestination;
function joinProgress(key){
 const member=data.chats.find(x=>x.key===key&&x.room&&!x.room.closed&&x.room.users.includes(data.me.login));
 if(member)return '<p>'+(member.room.channel?'Вы подписаны':'Вы вступили в группу')+'</p><button class="primary" data-a="select" data-key="'+esc(key)+'">Открыть</button>';
 switch(data.joining?.[key]){
 case 'queued':return '<p>Запрос в очереди. Ждём подключения для отправки.</p>';
 case 'sent':return '<p>Запрос отправлен. Ждём подтверждения владельца. Он может быть вне сети.</p>';
 default:return '<p>Доступ не подтверждён. Причина неизвестна. Проверьте ссылку или повторите запрос.</p><button class="primary" data-a="confirmDestination">Повторить запрос</button>';
 }
}
function updateJoin(){
 const c=verifiedDestination;
 if(c?.joining&&c.epoch===epoch&&c.panel.isConnected)updateList('#join-progress',joinProgress(c.joining));
}
async function previewDestination(value,label=''){
  const gen=keyGeneration,session=epoch;
  const c=await request('destination',{value,label});
  if(session!==epoch||gen!==keyGeneration)return;
  const user=c.kind==='Пользователь';
  const hint=c.owner?'Название взято из ссылки. Владелец …'+c.owner.slice(-12)+' получит ваш ID.':
    user?'Сверьте ID. После отправки собеседник увидит ваш ID и текст. Прямой сеанс не включится.':'Владелец канала получит ваш ID.';
  panel('Проверка адресата','<div class="destination-card">'+avatar({key:c.id,name:c.name,room:user?null:{channel:c.channel}},true)+
    '<p class="hint">'+esc(c.kind)+'</p><h3>'+esc(c.name)+'</h3><p>'+esc(c.id.slice(0,6)+'…'+c.id.slice(-12))+'</p>'+
    '<details><summary>Показать полный ID</summary>'+secretBox(c.id,'Скопировать ID')+(c.owner?'<p>Владелец</p>'+secretBox(c.owner,'Скопировать ID владельца'):'')+'</details>'+
    '<p class="hint">'+esc(hint)+'</p><p class="hint" role="status" aria-live="polite" data-lookup-status></p><button class="primary" data-a="confirmDestination">'+(user?'Открыть чат':c.channel?'Подписаться':'Запросить вступление')+'</button><div hidden data-lookup-actions>'+link('checkLookup','Проверить подключение')+link('editLookup','Изменить адрес')+'</div>'+link('dismiss','Отмена')+'</div>');
  verifiedDestination={...c,value,tag:user&&label.startsWith("@")?label:null,epoch:session,panel:modal.querySelector('.destination-card')};
}
function joinPanel(link){
  panel('Вступить или подписаться',form('join',field('link','Тег, ID или ссылка','@тег, ch-… или ссылка','link','text',link,'maxlength="512"')+
    '<p class="hint">Ваш идентификатор получит владелец. Перед отправкой проверьте ссылку. Для сетевого чата нужны проверенные контакты его участников.</p>'+primary('Проверить адресата')),'new');
}
function messageText(text){
  return text.split(/(nexora:\/\/join\/m1-[a-f0-9]{32}\/(?:net)?room:[a-f0-9-]{36}\/[a-f0-9-]{36}(?:#[gc]\.[A-Za-z0-9_-]{1,256})?)/g).map((v,i)=>i%2?
    `<button type="button" class="invite-chip" data-a="joinLink" data-key="${esc(v)}">${icon('link',16)} Приглашение в чат</button>`:groupMentions(v)).join('');
}
function visibilityPreview(p=data.privacy||{},name=data.me.name,tag=data.bank?.profile?.tag||''){
 const label=p.hide_name?'Контакт':name||'Имя не указано';
 const identity={key:'#profile-preview',name:label,avatar:p.hide_avatar?null:data.me.avatar};
 const searchable=p.hide_name?'Поиск по тегу отключён':tag?'Поиск по @'+esc(tag.replace(/^@/,''))+' после подтверждения каталога':'Нет подтверждённого тега';
 return '<h3>Как меня видит новый контакт</h3><div class="person">'+avatar(identity,true)+'<span><b>'+esc(label)+'</b><small>'+(p.hide_avatar?'Фото скрыто':data.me.avatar?'Фотография видна':'Фото не добавлено')+'</small><small>'+searchable+'</small></span></div><p class="hint">ID останется видимым. Предпросмотр по текущему выбору. Скрытие имени отключает поиск по тегу после связи с каталогом. Сохранённые контакты не изменятся.</p>';
}
function privacyPanel(){
  const option=(key,name)=>`<label class="pref"><span>${name}</span><input type="checkbox" name="${key}" ${data.privacy?.[key]?'checked':''}></label>`;
  const blocked=data.chats.filter(c=>c.blocked);
  return panel('Приватность',privacyNotes(null,'Что видят участники и оператор')+form('privacy',
    '<div id="visibility">'+visibilityPreview()+'</div><h3>Мой профиль</h3><div class="setting-card">'+option('hide_avatar','Скрыть фотографию')+option('hide_name','Скрыть имя и поиск по тегу')+'</div>'+
    '<h3>Приглашения и звонки</h3><div class="setting-card">'+
    option('hide_reads','Скрыть отчёты о прочтении')+
    option('deny_new_messages','Только контакты могут писать')+
    option('deny_groups','Запретить добавление в группы')+option('deny_channels','Запретить добавление в каналы')+
    (option('allow_calls','Принимать звонки от контактов'))+'</div>'+primary('Сохранить'))+
    '<h3>Заблокированы · '+blocked.length+'</h3>'+blocked.map(c=>`<button class="row" data-a="unblock" data-key="${esc(c.key)}">${avatar(c)}<span>${esc(c.name)}</span><small>Разблокировать</small></button>`).join(''),'settings');
}
function sessionList(){
 const entries=data.bank?.sessions||[];
 const date=x=>Number.isFinite(x)&&x>0?new Date(x*1000).toLocaleString('ru-RU'):'нет отметки';
 const rows=entries.length?entries:[{current:true,platform:deviceHeader['X-Device']?'Android':'Этот клиент'}];
 return '<p class="hint">'+(entries.length?'Обновлено · '+date(data.bank.sessionsUpdated):'Нет подтверждённых данных шлюза')+'</p>'+
 '<div class="setting-card">'+rows.map(s=>'<div class="session">'+icon(s.current?'shield':'user')+'<span><b>'+esc(s.platform)+(s.current?' · Это устройство':'')+'</b><small>Последний сигнал · '+date(s.seen)+'</small></span></div>').join('')+
 '</div><p class="hint">Показаны сигналы за две минуты до обновления. Если устройство пропало из списка, оно может быть вне сети. Доступ при этом сохраняется.</p>';
}
function sessionsPanel(){
 panel('Недавно активные устройства','<section id="presence-list">'+sessionList()+'</section>','security');
}
