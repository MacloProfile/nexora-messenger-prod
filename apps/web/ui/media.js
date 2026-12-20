'use strict';
// A draft stays in this tab until the user presses Send.
let captures=null, staged=[], draftUrls=[], previewUrls=new Map(), renderId=0;
const byteLimit=64*1024*1024;
function sizeOf(n){return n<1048576?Math.ceil(n/1024)+' КБ':(n/1048576).toFixed(1)+' МБ'}
function ttlLabel(n){
  if(!n)return 'Выкл.';
  for(const [unit,label] of [[86400,'дн.'],[3600,'ч'],[60,'мин'],[1,'с']])if(n%unit===0)return (n/unit)+' '+label;
}
function resetMedia(){
  if(captures){
    const c=captures;captures=null;clearTimeout(c.end);clearInterval(c.clock);
    if(c.rec?.state==='recording')c.rec.stop();
    c.stream?.getTracks().forEach(t=>t.stop());
  }
  draftUrls.forEach(x=>URL.revokeObjectURL(x));draftUrls=[];staged=[];
}
function dropPreviews(){
  renderId++;
  for(const url of previewUrls.values())URL.revokeObjectURL(url);
  previewUrls.clear();
}
window.addEventListener('pagehide',()=>{resetMedia();dropPreviews()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&captures)closeModal()});
function uploadMenu(){
  panel('Вложение',row('photos','photo','Фото, GIF или видео')+row('file','clip','Файлы')+row('voice','mic','Голосовое сообщение')+row('round','video','Видеокружок','до 10 минут')+row('pack','sticker','Стикеры')+'<p class="hint">До 10 вложений, суммарно до 64 МБ. Файлы отправляются в исходном виде, включая их метаданные.</p>');
}
function stickerPanel(pack='speedy'){
  const names=['today','onit','note','copy','fix','done','quiet','ok','think','found','oops',...(pack!=='speedy'?['party']:[]),'thanks','morning','night'];
  const labels=['Привет','В деле','Записка','На связи','Чиню','Готово','Тихо','Хорошо','Думаю','Нашёл','Ой',...(pack!=='speedy'?['Ура']:[]),'Спасибо','Доброе утро','Спокойной ночи'];
  panel('Стикеры',`<nav class="tabs-pack">${['speedy','bit','pop','luna'].map(p=>`<button data-a="pack" data-key="${p}" aria-pressed="${p===pack}">${p[0].toUpperCase()+p.slice(1)}</button>`).join('')}<button data-a="packMine">Мои +</button></nav>
  <div class="sticker-grid">${names.map((n,i)=>`<button data-a="sticker" data-key="${pack}-${['luna','pop'].includes(pack)?i:n}" title="${labels[i]}"><img src="/stickers/${pack}-${['luna','pop'].includes(pack)?i:n}" alt="${labels[i]}"></button>`).join('')}</div>`);
}
function pick(accept,multiple,callback){
  const input=document.createElement('input');input.type='file';input.multiple=multiple;input.accept=accept;
  const session=epoch,k=chosen;
  input.onchange=async()=>{
    if(!input.files.length||epoch!==session||k!==chosen||!modal.open||busy)return;
    busy=true;
    try{await callback([...input.files])}catch(e){toast(e.message)}finally{busy=false}
  };
  input.click();
}
const imageTypes=['image/png','image/gif','image/jpeg','image/webp'];
function typeOf(f){
  return f.type==='image/gif'?'gif':imageTypes.includes(f.type)?'image':f.type.startsWith('video/')?'video':f.type.startsWith('audio/')?'voice':'file';
}
function stage(files,kind){
  if(files.length>10||files.some(f=>!f.size)||files.reduce((s,f)=>s+f.size,0)>byteLimit)throw Error('Выберите до 10 непустых файлов общим размером до 64 МБ');
  resetMedia();staged=files.map(f=>({file:f,kind:kind||typeOf(f)}));
  const html=staged.map(({file:f,kind})=>{
    const url=URL.createObjectURL(f);draftUrls.push(url);
    const preview=['image','gif'].includes(kind)?`<img src="${url}" alt="">`:kind==='voice'?`<audio src="${url}" controls></audio>`:kind==='round'||kind==='video'?`<video class="${kind}" src="${url}" controls playsinline></video>`:icon('clip');
    return `<div class="draft-file">${preview}<small>${esc(f.name)} · ${sizeOf(f.size)}</small></div>`;
  }).join('');
  panel('Отправить в «'+esc(current().name)+'»',form('media',`<div class="draft-list">${html}</div>`+field('text','Подпись','Необязательно','write','text',$('#message')?.value||'','data-optional maxlength="12000"')+'<p class="hint" id="progress"></p>'+primary('Отправить')));
}
async function encodeFile(file){
  const bytes=new Uint8Array(await file.arrayBuffer());let str='';
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(str);
}
async function sendStaged(text,keepDraft=false){
  const key=chosen,batch=staged,info=$('#progress');
  const sizes=batch.map(x=>x.file.size);
  await request('discard');
  try{
    const chunk=384*1024,total=sizes.reduce((a,b)=>a+b,0);let sent=0;
    for(const [slot,{file,kind}] of batch.entries()){
      for(let offset=0;offset<file.size;offset+=chunk){
        const part=file.slice(offset,offset+chunk);
        const data=await encodeFile(part);
        if(batch!==staged||!modal.open||key!==chosen)throw Error('Отправка отменена');
        await request('chunk',{slot,offset,name:file.name,kind,data});
        sent+=part.size;info.textContent='Подготовка · '+Math.floor(100*sent/total)+'%';
      }
    }
    if(batch!==staged||!modal.open||key!==chosen)throw Error('Отправка отменена');
    info.textContent='Шифрование…';await request('media',{key,text,sizes});
  }catch(e){if(token)await request('discard').catch(()=>{});throw e}
  if(!keepDraft){drafts.delete(key);if($('#message')){$('#message').value='';resizeMessage()}}
  closeModal();await refresh();if($('.history'))$('.history').scrollTop=$('.history').scrollHeight;
}
async function recordMedia(round){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('В этом браузере нет записи. Выберите готовый файл.');
  resetMedia();
  const c=captures={};const title=round?'Видеокружок':'Голосовое сообщение';
  panel(title,'<p class="hint">Разрешите доступ к '+(round?'камере и микрофону':'микрофону')+'.</p>');
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:round?{width:{ideal:480},height:{ideal:480},aspectRatio:{ideal:1},frameRate:{ideal:24}}:false});
    if(captures!==c||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
    c.stream=stream;
    const rec=c.rec=new MediaRecorder(stream,{audioBitsPerSecond:48000,...(round?{videoBitsPerSecond:520000}:{})});
    const chunks=[];let total=0;
    panel(title,`<div class="record">${round?'<video class="round" autoplay muted playsinline></video>':icon('mic',44)}<b id="elapsed">00:00</b><p class="hint">Запись до 10 минут. Можно прослушать или посмотреть перед отправкой.</p><button class="primary" data-a="finishRecord">Остановить</button>${link('dismiss','Отменить')}</div>`);
    if(round)modal.querySelector('video').srcObject=stream;
    rec.ondataavailable=e=>{chunks.push(e.data);total+=e.data.size;if(total>byteLimit){closeModal();toast('Запись больше 64 МБ')}};
    rec.onerror=()=>{if(captures===c){closeModal();toast('Запись прервана')}};
    rec.onstop=()=>{
      if(captures!==c)return;
      const ext=rec.mimeType.includes('mp4')?'mp4':'webm';
      try{stage([new File(chunks, (round?'circle.':'voice.')+ext,{type:rec.mimeType})],round?'round':'voice')}
      catch(e){closeModal();toast(e.message)}
    };
    rec.start(500);const start=performance.now();
    c.end=setTimeout(stopCapture,600000);
    c.clock=setInterval(()=>{
      const s=Math.floor((performance.now()-start)/1000);
      if($('#elapsed'))$('#elapsed').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
    },250);
  }catch{if(captures===c){closeModal();toast('Запись недоступна. Проверьте устройство и разрешения браузера.')}}
}
function stopCapture(){
  if(captures?.rec?.state==='recording')captures.rec.stop();
  captures?.stream?.getTracks().forEach(t=>t.stop());
}
function avatarForm(){
  return `<div class="photo-row">${avatar(me(),true)}<div>${link('photo','Выбрать фото')}${data.me.avatar?link('removePhoto','Убрать'):''}<small>PNG или JPEG до 1 МБ · видно контактам на этом ПК</small></div></div>`;
}
async function setPhoto(file){
  if(file?.size>1048576)throw Error('Фото должно быть не больше 1 МБ');
  await request('avatar',{data:file?await encodeFile(file):''});await refresh();
  if(modal.open)show('profile');
}
function messageExtras(m){
  const files=m.files.map((f,i)=>`<div class="media-item" data-index="${i}">
    ${f.kind==='file'?'':`<div class="display-media ${esc(f.kind)}" data-kind="${esc(f.kind)}"></div>`}
    ${f.kind!=='file'?'':'<button class="save-media" data-a="download">'+icon('download',16)+' '+esc(f.name)+' · '+sizeOf(f.size)+'</button>'}</div>`).join('');
  return files?`<div class="album ${m.files.length>1?'multiple':''}">${files}</div>`:'';
}
function messageMenu(m){
  return `<button type="button" class="post-menu" data-a="post" title="Действия с сообщением" aria-label="Действия с сообщением">${icon('dots',16)}</button>${m.pinned?icon('pin',13):''}${m.expires?`<span title="Удаление ${new Date(m.expires*1000).toLocaleString('ru-RU')}">${icon('clock',13)}</span>`:''}`;
}
async function fileUrl(id,index){
  const key=chosen,n=renderId,cache=id+'-'+index;
  if(previewUrls.has(cache))return previewUrls.get(cache);
  const {data:raw}=await request('download',{key,id,index});
  if(n!==renderId||key!==chosen)return null;
  if(previewUrls.has(cache))return previewUrls.get(cache);
  const s=atob(raw),bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  // Never create same-origin HTML/SVG documents from an attachment.
  const file=messageById(id)?.files[index],ext=file?.name.split('.').pop().toLowerCase();
  const type=file?.kind==='voice'?({webm:'audio/webm',ogg:'audio/ogg',wav:'audio/wav',mp3:'audio/mpeg',mp4:'audio/mp4',m4a:'audio/mp4'})[ext]:
    ['round','video'].includes(file?.kind)?({webm:'video/webm',mp4:'video/mp4'})[ext]:null;
  const url=URL.createObjectURL(new Blob([bytes],{type:typeof type==='string'?type:'application/octet-stream'}));
  previewUrls.set(cache,url);return url;
}
let observer;
function loadPreviews(){
  observer?.disconnect();
  const generation=renderId,queue=[];let loading=false;
  async function next(){
    if(loading)return;loading=true;
    while(queue.length&&generation===renderId){
      const el=queue.shift();if(!el.isConnected)continue;
      try{
        const id=el.closest('[data-post]').dataset.post,index=+el.parentNode.dataset.index;
        const url=await fileUrl(id,index);if(!url||!el.isConnected)continue;
        const type=el.dataset.kind;
        const tag=type==='voice'?'audio':type==='round'||type==='video'?'video':'img';
        const node=document.createElement(tag);node.controls=true;node.playsInline=true;
        node.onerror=()=>{el.textContent='Предпросмотр недоступен'};
        node.src=url;el.replaceChildren(node);
        if(tag!=='img')inlinePlayer(el,node,type);
      }catch{el.textContent='Вложение недоступно'}
    }
    loading=false;
  }
  observer=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);queue.push(e.target)}
    next();
  },{root:$('.history'),rootMargin:'100px'});
  document.querySelectorAll('.history .display-media:empty').forEach(el=>observer.observe(el));
}
function messageById(id){return [...data.messages,...older].find(m=>m.id===id)}
function postOptions(id,anchor){
  const m=messageById(id);if(!m)return;
  const reactions=['♥','👍','🔥','😂','😮','👎'].map(v=>'<button data-a="react" data-key="'+v+'">'+v+'</button>').join('');
  const files=m.files.map((f,i)=>f.kind==='sticker'?'<button class="row" data-a="collectSticker" data-key="'+i+'">Сохранить стикер</button>':'<button class="row" data-a="savePreview" data-post="'+esc(id)+'" data-key="'+i+'" data-name="'+esc(f.name)+'">Сохранить файл</button>').join('');
  const writable=current()?.canWrite!==false&&!current()?.blocked;
  panel('Сообщение',`<div data-post="${esc(id)}"><p class="quote-line">${esc(m.text||m.files[0]?.name||'Сообщение')}</p>${writable?row('reply','chat','Ответить')+row('mention','user','Упомянуть')+'<div class="reaction-picker">'+reactions+'</div>':''}${row('pinPost','pin',m.pinned?'Открепить у себя':'Закрепить у себя')}${row('deletePost','trash','Удалить у себя')}${m.text?row('copyText','copy','Копировать'):''}${files}</div>`+(m.expires?`<p class="hint">Удаление ${time(m.expires)}</p>`:''));
  modal.classList.add('post-popup');
  const a=anchor||document.querySelector('.history [data-post="'+CSS.escape(id)+'"]')?.getBoundingClientRect();
  if(a){
    modal.style.setProperty('--popup-x',Math.max(8,Math.min(innerWidth-modal.offsetWidth-8,a.right-modal.offsetWidth))+'px');
    modal.style.setProperty('--popup-y',Math.max(8,Math.min(innerHeight-modal.offsetHeight-8,a.bottom))+'px');
  }
}
function timerPanel(c){
  panel('Автоудаление сообщений',form('timer',field('seconds','Интервал в секундах','0','clock','number',c.ttl||0,'min="0" max="3155760000" step="1"')+'<p class="hint">0 отключает таймер. Он действует на новые сообщения у вас. Ваши исходящие сообщения передают срок собеседнику. Сохранённые копии останутся у него.</p>'+primary('Сохранить')),'info');
}
function inactivePanel(){
  panel('Удаление аккаунта',form('inactive','<label>Срок неактивности <select name="days">'+[[1,30],[3,90],[6,180],[12,365],[24,730]].map(([m,d])=>`<option value="${d}" ${d===data.me.inactive?'selected':''}>${m} мес.</option>`).join('')+'</select></label>'+pass()+'<p class="hint">После этого срока профиль, фото и история удалятся с устройства. Копии собеседников сохранятся.</p>'+primary('Подтвердить')),'security');
}
async function showPacks(){
  const {packs}=await request('stickers');
  const body=Object.entries(packs).map(([name,items])=>'<h3>'+esc(name)+'</h3><div class="sticker-grid">'+items.map((png,i)=>'<button data-a="useSticker" data-key="'+i+'" data-pack="'+esc(name)+'"><img alt="" src="data:image/png;base64,'+png+'"></button>').join('')+'</div>').join('');
  panel('Мои стикеры','<input id="pack-name" placeholder="Название набора" maxlength="28" value="Избранное">'+row('addStickers','plus','Добавить картинки в набор')+body);
}
async function gallery(kind,offset){
  const key=chosen;
  const {files}=await request('gallery',{key,kind,offset});
  if(chosen!==key)return;
  const tabs=[['image','Фото'],['video','Видео'],['voice','Голосовые'],['round','Кружки']].map(([k,label])=>'<button data-a="gallery" data-key="'+k+'" aria-pressed="'+(k===kind)+'">'+label+'</button>').join('');
  panel('Медиа','<nav class="tabs-pack">'+tabs+'</nav><div class="gallery">'+files.slice(0,24).map(f=>'<div class="display-media '+esc(f.kind)+'"></div>').join('')+'</div>'+(files.length?'':'<p class="empty">Пока пусто</p>')+
    (offset?'<button class="row" data-a="gallery" data-key="'+kind+'" data-offset="'+(offset-24)+'">Новее</button>':'')+
    (files.length>24?'<button class="row" data-a="gallery" data-key="'+kind+'" data-offset="'+(offset+24)+'">Раньше</button>':''),'info');
  const cells=Array.from(modal.querySelectorAll('.gallery .display-media'));
  for(const [i,cell] of cells.entries()){
    if(!cell.isConnected||chosen!==key)return;
    const f=files[i];
    try{
      const url=await fileUrl(f.id,f.index);if(!url)continue;
      const node=document.createElement(kind==='image'?'img':kind==='voice'?'audio':'video');
      node.src=url;node.controls=true;node.preload='metadata';node.playsInline=true;cell.replaceChildren(node);
    }catch{cell.textContent='Недоступно'}
  }
}


// Preserve media elements, playback and scroll position on a delivery receipt or new post.
function updateHistory(box,content,items,animate){
  const wasFiltered=box.filtered;
  box.filtered=!!$('.find input').value.trim();
  if(box.rendered===content)return;
  // Only an appended message animates. Changing receipts, search, or loading
  // older posts leaves the rest of the conversation still.
  const tail=items.at(-1)?.id;
  const appended=animate && !wasFiltered && tail!==undefined && box.lastMessage!==tail &&
    (box.lastMessage===null || items.some(m=>m.id===box.lastMessage));
  box.lastMessage=tail??null;
  box.rendered=content;
  const valid=new Set(items.flatMap(m=>m.files.map((_,i)=>m.id+'-'+i)));
  for(const [key,url] of previewUrls)if(!valid.has(key)){
    URL.revokeObjectURL(url);previewUrls.delete(key);
  }
  const key=el=>el.closest('[data-post]').dataset.post+'-'+el.parentElement.dataset.index;
  const playing=new Map([...box.querySelectorAll('.display-media:not(:empty)')].map(el=>[key(el),el]));
  const next=document.createElement('template');next.innerHTML=content;
  for(const el of next.content.querySelectorAll('.display-media')){
    const prior=playing.get(key(el));if(prior)el.replaceWith(prior);
  }
  if(appended)next.content.querySelector('.flow > .bubble:last-child')?.classList.add('arrived');
  box.replaceChildren(next.content);loadPreviews();
}
function mediaClock(t){
  const s=Math.floor(Number.isFinite(t)?t:0);
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function inlinePlayer(el,node,type){
  node.addEventListener('play',()=>{
    for(const n of document.querySelectorAll('.history audio,.history video'))if(n!==node)n.pause();
  });
  node.setAttribute('controlslist','nodownload');
  if(type==='video')return;
  node.controls=false;
  const button=document.createElement('button');
  button.type='button';button.className='inline-play';
  const clock=document.createElement('small');
  const progress=document.createElement('input');
  progress.type='range';progress.min=0;progress.max=1000;progress.value=0;
  progress.setAttribute('aria-label','Перемотка');
  progress.oninput=()=>{if(Number.isFinite(node.duration))node.currentTime=node.duration*progress.value/1000};
  const paint=()=>{
    const known=Number.isFinite(node.duration)&&node.duration>0;
    const label=node.paused?'Воспроизвести':'Пауза';
    button.setAttribute('aria-label',label);
    button.textContent=node.paused?'▶':'Ⅱ';
    clock.textContent=mediaClock(node.currentTime||(known?node.duration:0));
    progress.disabled=!known;progress.value=known?Math.round(node.currentTime*1000/node.duration):0;
    el.classList.toggle('playing',!node.paused);
  };
  button.onclick=()=>node.paused?node.play().catch(()=>toast('Не удалось воспроизвести запись')):node.pause();
  for(const ev of ['timeupdate','durationchange','play','pause','ended'])node.addEventListener(ev,paint);
  el.append(button);if(type==='voice')el.append(progress);else node.onclick=button.onclick;
  el.append(clock);paint();
}
document.addEventListener('contextmenu',e=>{
  if(e.target.closest('[data-quick]')){e.preventDefault();return}
  const bubble=e.target.closest('.bubble');
  if(!bubble||modal.open)return;
  e.preventDefault();postOptions(bubble.dataset.post,{right:e.clientX+110,bottom:e.clientY});
});

let quick=null,roundMode=false;
function quickButton(){
  const label=(roundMode?'Кружок':'Голосовое')+' · нажмите для смены, удерживайте для записи, вверх для фиксации';
  return `<button type="button" class="icon quick" data-quick title="${label}" aria-label="${label}" aria-pressed="${roundMode}">${icon(roundMode?'video':'mic')}</button>`;
}
function switchQuick(b){
  roundMode=!roundMode;b.outerHTML=quickButton();
  toast((roundMode?'Видеокружок':'Голосовое')+' · удерживайте для записи, смахните вверх для фиксации');
}
function clearQuick(q){
  clearTimeout(q.hold);clearTimeout(q.limit);clearInterval(q.timer);
  q.hud?.remove();q.button.classList.remove('recording');
  q.stream?.getTracks().forEach(t=>t.stop());
  if(q===quick)quick=null;
}
function cancelQuick(){
  if(!quick)return;
  const q=quick;clearQuick(q);
  if(q.rec?.state==='recording')q.rec.stop();
}
function finishQuick(q){
  if(q!==quick||q.sending)return;
  if(q.rec?.state!=='recording'){cancelQuick();return}
  q.sending=true;q.rec.stop();
}
async function beginQuick(q){
  if(quick!==q||q.starting)return;
  q.starting=true;
  const hud=q.hud=document.createElement('div');hud.className='quick-hud';
  hud.innerHTML=`${q.round?'<video class="round" autoplay muted playsinline></video>':''}<button type="button" aria-label="Отменить запись">${icon('trash',19)}</button><b>0:00</b><span>Подключение…</span><button type="button" aria-label="Отправить запись" disabled>${icon('send',20)}</button>`;
  q.button.closest('.compose').append(hud);
  hud.querySelector('button').onclick=cancelQuick;
  const send=hud.querySelector('button:last-child');send.onclick=()=>finishQuick(q);
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:q.round?{facingMode:'user',width:{ideal:480},height:{ideal:480},aspectRatio:{ideal:1},frameRate:{ideal:24}}:false});
    if(q!==quick||q.key!==chosen){stream.getTracks().forEach(t=>t.stop());return}
    q.stream=stream;
    if(q.round)hud.querySelector('video').srcObject=stream;
    const chunks=[];let total=0;
    const rec=q.rec=new MediaRecorder(stream,{audioBitsPerSecond:48000,...(q.round?{videoBitsPerSecond:520000}:{})});
    rec.ondataavailable=e=>{
      if(quick!==q)return;
      chunks.push(e.data);total+=e.data.size;
      if(total>byteLimit){cancelQuick();toast('Запись больше 64 МБ')}
    };
    rec.onerror=()=>{if(q===quick){cancelQuick();toast('Ошибка записи')}};
    rec.onstop=async()=>{
      if(q!==quick)return;
      clearQuick(q);
      if(!q.sending||chosen!==q.key||modal.open||!total)return;
      const name=(q.round?'circle.':'voice.')+(rec.mimeType.includes('mp4')?'mp4':'webm');
      staged=[{file:new File(chunks,name,{type:rec.mimeType}),kind:q.round?'round':'voice'}];
      panel('Отправка записи','<p id="progress" class="hint">Подготовка…</p>');
      try{await sendStaged('',true)}catch(e){if($('#progress'))closeModal();toast(e.message)}
    };
    rec.start(300);const start=performance.now();
    send.disabled=false;q.button.classList.add('recording');
    const tick=()=>{
      hud.querySelector('b').textContent=mediaClock((performance.now()-start)/1000);
      hud.querySelector('span').textContent=q.locked?'Запись закреплена':'↑ Закрепить · отпустите для отправки';
    };
    tick();q.timer=setInterval(tick,200);
    q.limit=setTimeout(()=>{if(q===quick){cancelQuick();toast('Лимит записи — 10 минут')}},600000);
  }catch{if(q===quick){cancelQuick();toast('Проверьте доступ к микрофону и камере')}}
}
document.addEventListener('pointerdown',e=>{
  const button=e.target.closest('[data-quick]');
  if(!button||quick||busy||!e.isPrimary||e.button!==0)return;
  e.preventDefault();button.setPointerCapture(e.pointerId);
  const q=quick={button,id:e.pointerId,y:e.clientY,round:roundMode,key:chosen};
  q.hold=setTimeout(()=>beginQuick(q),250);
});
document.addEventListener('pointermove',e=>{
  if(quick?.id===e.pointerId&&quick.y-e.clientY>=54){quick.locked=true;beginQuick(quick)}
});
document.addEventListener('pointerup',e=>{
  const q=quick;if(!q||q.id!==e.pointerId)return;
  if(!q.starting){clearQuick(q);switchQuick(q.button)}
  else if(!q.locked)finishQuick(q);
  else q.id=null;
});
document.addEventListener('lostpointercapture',e=>{if(quick?.id===e.pointerId&&!quick.sending)cancelQuick()});
document.addEventListener('pointercancel',e=>{if(quick?.id===e.pointerId)cancelQuick()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-quick]');if(!b)return;
  e.preventDefault();if(e.detail===0&&!quick)switchQuick(b);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelQuick()});
window.addEventListener('pagehide',cancelQuick);
window.addEventListener('blur',()=>{if(quick&&!quick.locked)cancelQuick()});
