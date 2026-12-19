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
  const names=['today','onit','note','copy','fix','done','quiet','ok','think','found','oops',...(pack==='bit'?['party']:[]),'thanks','morning','night'];
  const labels=['Привет','В деле','Записка','На связи','Чиню','Готово','Тихо','Хорошо','Думаю','Нашёл','Ой','Ура','Спасибо','Доброе утро','Спокойной ночи'];
  panel('Стикеры',`<nav class="tabs-pack">${['speedy','bit'].map(p=>`<button data-a="pack" data-key="${p}" aria-pressed="${p===pack}">${p==='bit'?'Bit':'Speedy'}</button>`).join('')}</nav>
  <div class="sticker-grid">${names.map((n,i)=>`<button data-a="sticker" data-key="${pack}-${n}" title="${labels[i]}"><img src="/stickers/${pack}-${n}" alt="${labels[i]}"></button>`).join('')}</div>`);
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
async function sendStaged(text){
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
  drafts.delete(key);if($('#message')){$('#message').value='';resizeMessage()}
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
    <button class="save-media" data-a="download">${icon('download',16)} ${esc(f.kind==='sticker'?'Стикер':f.name)} · ${sizeOf(f.size)}</button></div>`).join('');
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
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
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
      }catch{el.textContent='Вложение недоступно'}
    }
    loading=false;
  }
  observer=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);queue.push(e.target)}
    next();
  },{root:$('.history'),rootMargin:'100px'});
  document.querySelectorAll('.display-media').forEach(el=>observer.observe(el));
}
function messageById(id){return [...data.messages,...older].find(m=>m.id===id)}
function postOptions(id){
  const m=messageById(id);if(!m)return;
  panel('Сообщение',`<div data-post="${esc(id)}">${row('pinPost','pin',m.pinned?'Открепить у себя':'Закрепить у себя')}${row('deletePost','trash','Удалить у себя')}</div>`+(m.expires?`<p class="hint">Удаление ${new Date(m.expires*1000).toLocaleString('ru-RU')} · закрепление не отменяет таймер.</p>`:''));
}
function timerPanel(c){
  panel('Автоудаление сообщений',form('timer',field('seconds','Интервал в секундах','0','clock','number',c.ttl||0,'min="0" max="3155760000" step="1"')+'<p class="hint">0 отключает таймер. Он действует на новые сообщения у вас. Ваши исходящие сообщения передают срок собеседнику. Сохранённые копии останутся у него.</p>'+primary('Сохранить')),'info');
}
function inactivePanel(){
  panel('Удаление аккаунта',form('inactive',field('days','Дней без активности','0','clock','number',data.me.inactive,'min="0" max="36500" step="1"')+pass()+'<p class="hint">0 отключает удаление. Если вы не вернётесь вовремя, профиль, ключи, фото и сообщения на этом компьютере будут удалены безвозвратно. Копии собеседников сохранятся.</p>'+primary('Подтвердить')),'security');
}
