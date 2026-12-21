'use strict';
// A draft stays in this tab until the user presses Send.
let captures=null, staged=[], draftUrls=[], previewUrls=new Map(), renderId=0;
const byteLimit=64*1024*1024;
function sizeOf(n){return n<1048576?Math.ceil(n/1024)+' КБ':(n/1048576).toFixed(1)+' МБ'}
function ttlLabel(n){
  if(!n)return 'Выкл.';
  if(n===86400)return '1 день';if(n===604800)return '7 дней';if(n===3600)return '1 час';
  for(const [unit,label] of [[86400,'дн.'],[3600,'ч'],[60,'мин'],[1,'с']])if(n%unit===0)return (n/unit)+' '+label;
}
function resetMedia(){
  if(captures){
    const c=captures;captures=null;clearTimeout(c.end);clearInterval(c.clock);
    if(c.rec?.state==='recording')c.rec.stop();
    stopInputs(c);
  }
  draftUrls.forEach(x=>URL.revokeObjectURL(x));draftUrls=[];staged=[];
}
function pausePlayers(except=null,scope=document){
  for(const node of scope.querySelectorAll?.('audio,video')||[])if(node!==except&&!node.srcObject&&!node.paused)node.pause();
}
const previewSizes=new Map();
function evictPreview(key){
 const url=previewUrls.get(key);if(url)URL.revokeObjectURL(url);
 previewUrls.delete(key);previewSizes.delete(key);
}
function trimPreviews(protectedKey){
 let bytes=0;for(const size of previewSizes.values())bytes+=size;
 if(bytes<=64*1024*1024&&previewUrls.size<=24)return;
 const mounted=new Set(Array.from(document.querySelectorAll('.history .display-media :is(img,video,audio)'),n=>n.src));
 for(const [key,url] of previewUrls){
  if(bytes<=64*1024*1024&&previewUrls.size<=24)break;
  if(protectedKey===key||mounted.has(url))continue;
  bytes-=previewSizes.get(key)||0;evictPreview(key);
 }
}
function releaseInvisible(el){
 const node=el.querySelector('img,video,audio');
 if(!node||node.paused===false||el.contains(document.activeElement))return;
 el.style.minHeight=el.offsetHeight+'px';
 if(node.currentTime)el.resumeAt=node.currentTime;
 node.onerror=null;
 if(node.pause){node.removeAttribute('src');node.load()}
 el.replaceChildren();
}
function dropPreviews(){
 observer?.disconnect();observer=null;previewSizes.clear();
  pausePlayers();
  renderId++;
  for(const url of previewUrls.values())URL.revokeObjectURL(url);
  previewUrls.clear();
}
window.addEventListener('pagehide',()=>{resetMedia();dropPreviews()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pausePlayers();if(captures)closeModal()}});
function canRecord(){
 return typeof navigator!=='undefined'&&typeof navigator.mediaDevices?.getUserMedia==='function'&&typeof window.MediaRecorder==='function';
}
function uploadMenu(){
  const chat=current();
  panel('Вложение',row('photos','photo','Фото, GIF или видео')+row('file','clip','Файлы')+(canRecord()?row('voice','mic','Голосовое сообщение','Микрофон')+row('round','video','Видеокружок','до 10 минут'):'<p class="hint">Запись здесь недоступна. Прикрепите готовое аудио или видео через «Файлы».</p>')+row('pack','sticker','Стикеры')+(chat?.id&&!chat.blocked?row('pay','shield','Отправить XMR'):'')+'<p class="hint">До 10 вложений, суммарно до 64 МБ. Файлы отправляются в исходном виде, включая их метаданные.</p>');
}
function stickerCatalog({packs={},recent=[],tab=''},requested=''){
const names=['today','onit','note','copy','fix','done','quiet','ok','think','found','oops','party','thanks','morning','night'];
  const labels=['Привет','В деле','Записка','На связи','Чиню','Готово','Тихо','Хорошо','Думаю','Нашёл','Ой','Ура','Спасибо','Доброе утро','Спокойной ночи'];

const tabs=new Map([['recent','Недавние'],['/Избранное','Избранные']]);
const items=new Map();
for(const pack of ['speedy','bit','pop','luna']){
 const title=pack[0].toUpperCase()+pack.slice(1);
 tabs.set(pack,title);
 names.forEach((name,i)=>{
  if(pack==='speedy'&&name==='party')return;
  const id=pack+'-'+(['pop','luna'].includes(pack)?i:name);
  items.set(id,{id,tab:pack,label:labels[i],src:'/stickers/'+id});
 });
}
for(const [pack,images] of Object.entries(packs)){
 if(!images.length)continue;
 const tag='/'+pack;
 if(!tabs.has(tag))tabs.set(tag,pack);
 images.forEach((png,i)=>{
  const id=pack+'/'+i;
  items.set(id,{id,tab:tag,label:pack+' №'+(i+1),src:'data:image/png;base64,'+png});
 });
}
const key=requested||tab,selected=tabs.has(key)?key:'speedy';
const list=selected==='recent'?recent.map(id=>items.get(id)).filter(Boolean):[...items.values()].filter(item=>item.tab===selected);
return {tabs,selected,list};
}
function stickerGrid(list,back='pack'){
 return '<div class="sticker-grid">'+list.map(({id,src,label})=>
 '<button data-a="sticker" data-key="'+esc(id)+'" data-origin="'+back+'" title="Просмотреть · '+esc(label)+'"><img loading="lazy" decoding="async" src="'+esc(src)+'" alt="'+esc(label)+'"><span>'+esc(label)+'</span></button>').join('')+'</div>';
}
async function stickerPanel(requested=''){
 const key=chosen,session=epoch;
 panel('Стикеры','<p role="status">Загружаем стикеры…</p>');
 const seq=keyGeneration, valid=()=>session===epoch&&key===chosen&&modal.open&&seq===keyGeneration;
 try{
  const catalog=await request('stickers');
  if(!valid())return;
  const {tabs,selected,list}=stickerCatalog(catalog,requested);
  if(requested&&selected!==catalog.tab)await request('sticker_tab',{tab:selected});
  if(!valid())return;
  let body='<nav class="tabs-pack" aria-label="Наборы">'+[...tabs].map(([key,title])=>
   '<button data-a="pack" data-key="'+esc(key)+'" aria-pressed="'+(key===selected)+'">'+esc(title)+'</button>').join('')+'</nav>';
  body+='<button class="link" data-a="packMine">Мои наборы +</button>';
  body+=list.length?stickerGrid(list):'<p class="empty">'+(selected==='recent'?'Здесь будут отправленные стикеры':'Добавьте стикер из сообщения')+'</p>';
  if(selected==='recent'&&list.length)body+='<button data-a="clearRecentStickers">Очистить недавние</button>';
  panel('Стикеры',body);
  $('.tabs-pack [aria-pressed=true]')?.scrollIntoView?.({inline:'nearest',block:'nearest'});
 }catch(e){if(valid())panel('Стикеры','<p role="alert">Не удалось загрузить набор</p><button data-a="pack">Повторить</button>')}
}
function stickerPreview(button){
 const img=button.querySelector('img'),back=button.dataset.origin==='packMine'?'packMine':'pack';
 panel('Просмотр стикера','<figure class="sticker-preview"><img src="'+esc(img.src)+'" alt=""><figcaption>'+esc(img.alt)+'</figcaption></figure>'+
 '<button class="primary" data-a="sendSticker" data-chat="'+esc(chosen)+'" data-key="'+esc(button.dataset.key)+'">Отправить</button>'+
 '<button data-a="'+back+'">Назад к стикерам</button>');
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
function selection(existing,files,kind){
  const next=existing.slice(),errors=[];
  let used=next.reduce((n,f)=>n+f.file.size,0);
  for(const file of files){
    const type=kind||typeOf(file);
    const error=next.length>=10?'до 10 вложений':
      !file.size?'пустой файл':used+file.size>byteLimit?'превышен общий лимит 64 МБ':
      !file.name.trim()||file.name==='.'||file.name==='..'||new TextEncoder().encode(file.name).length>240||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\\/:"*?<>|]/.test(file.name)?'проверьте имя файла':
      !kind&&!['image','video','gif'].includes(type)?'выберите фото или видео':'';
    if(error){errors.push(file.name+' · '+error);continue}
    next.push({file,kind:type});used+=file.size;
  }
  return {next,errors,used};
}
function stage(files,kind,append=false){
  const {next,errors}=selection(append?staged:[],files,kind);
  if(!next.length)throw Error(errors[0]||'Выберите файл');
  const caption=(append?$('#f-text')?.value:null)??$('#message')?.value??'';
  drawStaged(next,caption,kind==='round'||kind==='voice'?kind:null,errors);
}
function changeStaged(index,delta){
  if(!staged[index])return;
  const caption=$('#f-text')?.value||'',items=staged.slice();
  if(!delta)items.splice(index,1);
  else if(items[index+delta])[items[index],items[index+delta]]=[items[index+delta],items[index]];
  if(!items.length){closeModal();return}
  drawStaged(items,caption);
}
function drawStaged(items,caption,recorded=null,errors=[]){
  resetMedia();staged=items;
  const html=items.map(({file:f,kind},i)=>{
    const url=URL.createObjectURL(f);draftUrls.push(url);
    const preview=['image','gif'].includes(kind)?`<img src="${url}" alt="">`:kind==='voice'?`<audio src="${url}" controls></audio>`:kind==='round'||kind==='video'?`<video class="${kind}" src="${url}" controls playsinline></video>`:icon('clip');
    const move=(act,label,glyph)=>`<button type="button" class="icon" data-a="${act}" data-key="${i}" aria-label="${label} · ${esc(f.name)}">${glyph}</button>`;
    const actions=recorded?'':'<div class="order">'+(i?move('moveEarlier','Выше','↑'):'')+(i+1<items.length?move('moveLater','Ниже','↓'):'')+move('removeFile','Убрать файл','×')+'</div>';
    return `<div class="draft-file">${preview}<small>${i+1}. ${kind==='voice'?'Голосовое':kind==='round'?'Кружок':esc(f.name)+' · '+sizeOf(f.size)}</small>${actions}</div>`;
  }).join('');
  const remaining=byteLimit-items.reduce((n,f)=>n+f.file.size,0);
  const review=recorded?reviewControls(recorded):
    '<small>'+items.length+' из 10 · свободно '+(remaining/1048576).toFixed(2)+' МБ</small>'+
    (items.length<10&&remaining?'<div class="review-controls">'+link('morePhotos','+ Фото или видео')+link('moreFiles','+ Файл')+'</div>':'');
  const warnings=errors.length?'<p role="alert" class="file-errors">'+errors.map(esc).join('<br>')+'</p>':'';
  panel('Отправить в «'+esc(current().name)+'»',form('media',warnings+'<div class="draft-list">'+html+'</div>'+review+field('text','Подпись','Необязательно','write','text',caption,'data-optional maxlength="12000"')+'<p class="hint" id="progress"></p>'+primary('Отправить')));
}
function reviewControls(kind){
  return '<div class="review-controls">'+link('playDraft',kind==='round'?'Посмотреть':'Прослушать')+link('discardDraft','Удалить')+link('againDraft','Записать заново')+'</div>';
}
async function encodeFile(file){
  const bytes=new Uint8Array(await file.arrayBuffer());let str='';
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(str);
}
let preparation=null,uploadNumber=0;
function uploadTicket(){
  return globalThis.crypto?.randomUUID?.()||'00000000-0000-4000-8000-'+(++uploadNumber).toString(16).padStart(12,'0');
}
function transferLabel(percent){
  if(percent===0)return 'Вложение · подключение…';
  if(percent===100)return 'Вложение · ждём подтверждения';
  return Number.isFinite(percent)?'Передача вложения · '+percent+'%':'Вложение в очереди';
}
function transferBar(){
  const bar=$('.compose'),c=current();
  if(!bar||!c||!bar.querySelector)return;
  const job=preparation?.key===chosen?preparation:null;
  const queued=c.upload&&!c.blocked;
  const local=job?'<span>'+esc(job.status)+'</span>'+(job.failed?link('repeatUpload','Повторить'):'')+
    (!job.committing&&!job.cancel?link('cancelUpload','Отменить'):''):'';
  const remote=queued?'<span>'+(data.busy?transferLabel(c.upload.percent):'Вложение без подтверждения')+'</span>'+
    (!data.busy?link('retry','Повторить'):''):'';
  const html=local||remote,old=bar.querySelector('.transfer-bar');
  if(!html){old?.remove();return}
  if(old){if(old.innerHTML!==html)old.innerHTML=html}
  else bar.insertAdjacentHTML('afterbegin','<div class="transfer-bar" role="status">'+html+'</div>');
}
function cancelPreparation(){
  const job=preparation;
  if(!job||job.committing)return;
  if(job.failed)preparation=null;
  else{job.cancel=true;job.status='Отмена…'}
  transferBar();
}
function sendStaged(text,keepDraft=false){
  if(preparation)throw Error('Сначала завершите подготовку предыдущего вложения');
  if(!staged.length)return;
  const job=preparation={key:chosen,batch:staged,generation:epoch,text,keepDraft,original:drafts.get(chosen),reply_to:replies.get(chosen),ticket:uploadTicket()};
  closeModal();
  void prepareFiles(job);
}
async function prepareFiles(job){
  if(job.running||job!==preparation)return;
  const {key,batch,text,reply_to,generation,ticket}=job;
  const valid=()=>job===preparation&&generation===epoch;
  const check=()=>{if(!valid()||job.cancel)throw Error('Отмена')};
  job.running=true;job.failed=false;job.status='Подготовка…';transferBar();
  const sizes=batch.map(x=>x.file.size);
  let name='';
  try{
    await request('discard');check();
    const chunk=384*1024,total=sizes.reduce((a,b)=>a+b,0);let sent=0;
    for(const [slot,{file,kind}] of batch.entries()){
      name=file.name;
      for(let offset=0;offset<file.size;offset+=chunk){
        const part=file.slice(offset,offset+chunk);
        const data=await encodeFile(part);check();
        await request('chunk',{slot,offset,name:file.name,kind,data});check();
        sent+=part.size;job.status='Подготовка · '+Math.floor(100*sent/total)+'%';transferBar();
      }
    }
    check();name='';job.committing=true;job.status='Шифрование…';transferBar();
    await request('media',{key,text,sizes,reply_to,upload_id:ticket});
  }catch(e){
    if(!valid())return;
    if(token)await request('discard').catch(()=>{});
    if(!valid())return;
    if(job.cancel)preparation=null;
    else{
      job.running=job.committing=false;job.failed=true;
      job.status=(name?name+' · ':'')+(e.message||'Ошибка подготовки');
    }
    transferBar();return;
  }
  if(!valid())return;
  preparation=null;
  if(replies.get(key)===reply_to){replies.delete(key);if(key===chosen)drawReply()}
  if(!job.keepDraft&&drafts.get(key)===job.original){
    drafts.delete(key);
    if(key===chosen&&$('#message')?.value===(job.original||'')){$('#message').value='';resizeMessage()}
    refreshDraft();
  }
  transferBar();await refresh().catch(e=>toast(e.message));
}
function stopInputs(c){
  if(c.frame)cancelAnimationFrame(c.frame);
  clearTimeout(c.watch);
  if(c.video){c.video.pause();c.video.srcObject=null}
  for(const track of new Set([...(c.stream?.getTracks()||[]),...(c.output?.getTracks()||[])]))track.stop();
  c.output=c.stream=c.video=null;
}
function drawCircle(ctx,video){
  const width=video.videoWidth,height=video.videoHeight,side=Math.min(width,height);
  if(!side)return false;
  ctx.fillStyle='#000';ctx.fillRect(0,0,384,384);
  ctx.save();ctx.beginPath();ctx.arc(192,192,192,0,2*Math.PI);ctx.clip();
  ctx.drawImage(video,(width-side)/2,(height-side)/2,side,side,0,0,384,384);ctx.restore();
  return true;
}
async function captureStream(c,canvas,active,onFailure){
  const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:canvas?{facingMode:'user',width:{ideal:480},height:{ideal:480},aspectRatio:{ideal:1},frameRate:{ideal:24}}:false});
  if(!active()||document.hidden){stream.getTracks().forEach(t=>t.stop());throw Error('Запись отменена')}
  pausePlayers();
  c.stream=stream;
  for(const t of stream.getTracks())t.addEventListener('ended',()=>{if(active()&&!c.stopping&&!c.sending)onFailure()},{once:true});
  if(!canvas)return stream;
  canvas.width=canvas.height=384;
  const video=c.video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;
  c.watch=setTimeout(()=>{if(active())onFailure()},15000);
  await video.play();
  if(!active()||document.hidden)throw Error('Запись отменена');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!drawCircle(ctx,video))throw Error('Нет кадра');
  clearTimeout(c.watch);
  c.output=canvas.captureStream(24);
  for(const track of stream.getAudioTracks())c.output.addTrack(track);
  let last=0;
  const paint=now=>{
    if(!active()||!c.video)return;
    if(now-last>38){drawCircle(ctx,video);last=now}
    c.frame=requestAnimationFrame(paint);
  };
  c.frame=requestAnimationFrame(paint);
  return c.output;
}
async function recordMedia(round){
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('В этом браузере нет записи. Выберите готовый файл.');
  resetMedia();
  const c=captures={key:chosen},title=round?'Видеокружок':'Голосовое сообщение';
  const active=()=>c===captures&&chosen===c.key;
  const fail=()=>{if(c===captures){closeModal();toast('Запись недоступна. Проверьте устройство и разрешения браузера.')}};
  panel(title,`<div class="record"><strong>${esc(current()?.name)}</strong>${round?'<canvas class="round"></canvas>':icon('mic',44)}<b id="elapsed" role="timer" aria-live="off">${round?'Камера и микрофон для кружка…':'Включаем микрофон…'}</b><p class="hint">До 10 минут. Можно проверить запись перед отправкой.</p><button disabled class="primary" data-a="finishRecord">Остановить</button>${link('dismiss','Отменить')}</div>`);
  try{
    const stream=await captureStream(c,round?modal.querySelector('canvas'):null,active,fail);
    if(!active()||document.hidden){stopInputs(c);return}
    const rec=c.rec=new MediaRecorder(stream,{audioBitsPerSecond:48000,...(round?{videoBitsPerSecond:520000}:{})});
    const chunks=[];let total=0;
    rec.ondataavailable=e=>{if(!active())return;chunks.push(e.data);total+=e.data.size;if(total>byteLimit){closeModal();toast('Запись больше 64 МБ')}};
    rec.onerror=fail;
    rec.onstop=()=>{
      if(!active())return;
      if(!c.stopping||document.hidden||total<=512){fail();return}
      const ext=rec.mimeType.includes('mp4')?'mp4':'webm';
      try{stage([new File(chunks,(round?'circle.':'voice.')+ext,{type:rec.mimeType})],round?'round':'voice')}
      catch(e){closeModal();toast(e.message)}
    };
    rec.onstart=()=>{
      if(!active())return;
      const start=performance.now();
      modal.querySelector('[data-a=finishRecord]').disabled=false;
      const tick=()=>{if(active()&&$('#elapsed'))$('#elapsed').textContent='● '+mediaClock((performance.now()-start)/1000)};
      tick();c.clock=setInterval(tick,250);
      c.end=setTimeout(()=>{if(active())stopCapture()},600000);
    };
    rec.start(300);
  }catch{fail()}
}
function stopCapture(){
  const c=captures;
  if(!c||c.stopping||c.rec?.state!=='recording')return;
  c.stopping=true;c.rec.stop();stopInputs(c);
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
    ${f.kind==='file'?'':`<div class="display-media ${esc(f.kind)}" data-kind="${esc(f.kind)}" data-duration="${Number(f.duration)||0}"></div>`}
    ${f.kind!=='file'?'':'<button class="save-media" data-a="download">'+icon('download',16)+' '+esc(f.name)+' · '+sizeOf(f.size)+'</button>'}</div>`).join('');
  return files?`<div class="album ${m.files.length>1?'multiple':''}">${files}</div>`:'';
}
function messageMenu(m){
  return `<button type="button" class="post-menu" data-a="post" title="Действия с сообщением" aria-label="Действия с сообщением">${icon('dots',16)}</button>${m.pinned?icon('pin',13):''}${m.expires?`<span title="Удаление ${new Date(m.expires*1000).toLocaleString('ru-RU')}">${icon('clock',13)}</span>`:''}`;
}
async function fileUrl(id,index){
  const key=chosen,n=renderId,cache=id+'-'+index;
  if(previewUrls.has(cache))return previewUrls.get(cache);
  const {data:raw,duration}=await request('download',{key,id,index});
  if(n!==renderId||key!==chosen||!messageById(id)?.files[index])return null;
  if(previewUrls.has(cache))return previewUrls.get(cache);
  const s=atob(raw),bytes=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  // Never create same-origin HTML/SVG documents from an attachment.
  const file=messageById(id)?.files[index],ext=file?.name.split('.').pop().toLowerCase();
  if(duration&&file)file.duration=duration;
  const type=file?.kind==='voice'?({webm:'audio/webm',ogg:'audio/ogg',wav:'audio/wav',mp3:'audio/mpeg',mp4:'audio/mp4',m4a:'audio/mp4'})[ext]:
    ['round','video'].includes(file?.kind)?({webm:'video/webm',mp4:'video/mp4'})[ext]:null;
  const url=URL.createObjectURL(new Blob([bytes],{type:typeof type==='string'?type:'application/octet-stream'}));
  previewUrls.set(cache,url);previewSizes.set(cache,bytes.length);trimPreviews(cache);return url;
}
let observer;
function loadPreviews(){
 if(observer){document.querySelectorAll('.history .display-media').forEach(el=>observer.observe(el));return}
  const generation=renderId,queue=[];let loading=false;
  async function next(){
    if(loading)return;loading=true;
    while(queue.length&&generation===renderId){
      const el=queue.shift();if(!el.isConnected||!el.inRange||el.childNodes.length)continue;
      try{
        const id=el.closest('[data-post]').dataset.post,index=+el.parentNode.dataset.index;
        const url=await fileUrl(id,index);if(!url||!el.isConnected||!el.inRange)continue;
        const type=el.dataset.kind;
        if(!Number(el.dataset.duration))el.dataset.duration=messageById(id)?.files[index]?.duration||0;
        const tag=type==='voice'?'audio':type==='round'||type==='video'?'video':'img';
        const node=document.createElement(tag);node.controls=true;node.playsInline=true;
        node.onerror=()=>{el.textContent='Предпросмотр недоступен'};
        if(type==='round'){
          node.preload='auto';
          node.addEventListener('loadedmetadata',()=>{
            if(node.paused&&node.currentTime===0&&node.readyState<2&&node.seekable.length)node.currentTime=0.001;
          },{once:true});
        }
        if(tag==='img'){node.decoding='async';node.alt=messageById(id)?.files[index]?.name||'Вложение'}
 else if(el.resumeAt){node.addEventListener('loadedmetadata',()=>{node.currentTime=el.resumeAt},{once:true})}
 node.src=url;el.replaceChildren(node);el.style.minHeight='';
 if(tag==='img'&&node.decode)await node.decode().catch(()=>{});
        if(tag!=='img')inlinePlayer(el,node,type);
      }catch{el.textContent='Вложение недоступно'}
    }
    loading=false;
  }
  observer=new IntersectionObserver(entries=>{
    if(generation!==renderId)return;
 for(const e of entries){
  e.target.inRange=e.isIntersecting;
  if(e.isIntersecting)queue.push(e.target);else releaseInvisible(e.target);
 }
 trimPreviews();
    next();
  },{root:$('.history'),rootMargin:'100px'});
  document.querySelectorAll('.history .display-media').forEach(el=>observer.observe(el));
}
function messageById(id){return [...data.messages,...older].find(m=>m.id===id)}
function postActions(m){
  const writable=current()?.canWrite!==false&&!current()?.blocked;
  const reactions=['♥','👍','🔥','😂','😮','👎'].map(v=>'<button type="button" data-a="react" data-key="'+v+'">'+v+'</button>').join('');
  const files=m.files.map((f,i)=>f.kind==='sticker'?'<button class="row" data-a="collectSticker" data-key="'+i+'">Сохранить стикер</button>':'<button class="row" data-a="savePreview" data-post="'+esc(m.id)+'" data-key="'+i+'" data-name="'+esc(f.name)+'">Сохранить файл</button>').join('');
  return '<div data-post="'+esc(m.id)+'"><p class="quote-line">'+esc(m.text||m.files[0]?.name||'Сообщение')+'</p>'+
    (writable?'<div class="reaction-picker">'+reactions+'</div>'+row('reply','chat','Ответить'):'')+
    (m.text?row('copyText','copy','Скопировать'):'')+
    (m.service?'':row('forwardPost','send','Переслать'))+
    (writable&&!current()?.room?.channel?row('mention','user','Упомянуть'):'')+
    row('pinPost','pin',m.pinned?'Открепить у себя':'Закрепить у себя')+files+
    row('deletePost','trash','Удалить у себя')+'</div>'+(m.expires?'<p class="hint">Удаление '+time(m.expires)+'</p>':'');
}
function placePostMenu(rect,w,h,width,height){
  const clamp=(n,max)=>Math.max(8,Math.min(max-8,n));
  const below=height-rect.bottom,above=rect.top;
  const y=below>=h+12||below>=above?rect.bottom+5:above-h-5;
  const x=rect.right+w+12<=width?rect.right+5:rect.left>=w+12?rect.left-w-5:rect.right-w;
  return [clamp(x,width-w),clamp(y,height-h)];
}
function postOptions(id){
  const m=messageById(id);if(!m)return;
  const bubble=document.querySelector('.history [data-post="'+CSS.escape(id)+'"]');
  const a=bubble?.getBoundingClientRect();
  panel('Сообщение',postActions(m));
  modal.classList.add('post-popup');
  if(a){
    const [x,y]=placePostMenu(a,modal.offsetWidth,modal.offsetHeight,innerWidth,innerHeight);
    modal.style.setProperty('--popup-x',x+'px');modal.style.setProperty('--popup-y',y+'px');
  }
  modal.querySelector('[data-a=reply],[data-a=copyText],[data-a=forwardPost]')?.focus({preventScroll:true});
}
function forwardTargets(){
  return data.chats.filter(c=>c.key!=='#support'&&!c.blocked&&c.canWrite!==false);
}
const timerPresets=[[0,'Выкл.'],[3600,'1 час'],[86400,'1 день'],[604800,'7 дней'],[-1,'Свой срок']];
function timerSeconds({preset,amount,unit}){
 const n=Number(preset);
 if(!timerPresets.some(([v])=>v===n)||preset==='')throw Error('Выберите срок');
 if(n>=0)return n;
 const seconds=Number(amount)*Number(unit);
 if(!/^[0-9]+$/.test(amount)||![1,60,3600,86400].includes(+unit)||!Number.isSafeInteger(seconds)||seconds<1||seconds>3155760000)throw Error('Укажите целый срок от 1 секунды до 100 лет');
 return seconds;
}
function timerPanel(c){
 const ttl=c.ttl||0,preset=timerPresets.some(([n])=>n===ttl)?ttl:-1;
 const unit=preset===-1?[86400,3600,60,1].find(n=>ttl%n===0):3600;
 const options=timerPresets.map(([n,label])=>'<label><input type="radio" name="preset" value="'+n+'" '+(n===preset?'checked':'')+'>'+label+'</label>').join('');
 const custom='<fieldset id="timer-custom" '+(preset===-1?'':'hidden disabled')+'><legend>Свой срок</legend>'+
 '<input aria-label="Количество" type="number" inputmode="numeric" name="amount" min="1" step="1" required value="'+(preset===-1?ttl/unit:1)+'">'+
 '<select aria-label="Единица времени" name="unit">'+[[1,'Секунды'],[60,'Минуты'],[3600,'Часы'],[86400,'Дни']].map(([n,label])=>'<option value="'+n+'" '+(unit===n?'selected':'')+'>'+label+'</option>').join('')+'</select></fieldset>';
 const help=c.key==='#saved'?'Срок новых заметок начинается при их создании. Старые заметки не меняются.':'Срок новых исходящих начинается при подготовке к отправке и передаётся получателю. Для входящих отсчёт идёт с получения по сети или с постановки в локальную очередь. Действует более ранний срок, даже до прочтения. Старые сообщения не меняются.';
 panel('Автоудаление сообщений',privacyNotes(2)+form('timer','<fieldset class="timer-presets"><legend>Для новых сообщений</legend>'+options+'</fieldset>'+custom+'<p class="hint">'+help+' Отдельно сохранённые копии могут остаться.</p>'+primary('Сохранить')),'info');
}
function inactivePanel(){
  panel('Удаление аккаунта',form('inactive','<label>Срок неактивности <select name="days">'+[[1,30],[3,90],[6,180],[12,365],[24,730]].map(([m,d])=>`<option value="${d}" ${d===data.me.inactive?'selected':''}>${m} мес.</option>`).join('')+'</select></label>'+pass()+'<p class="hint">Срок отсчитывается от последнего действия в приложении. После него профиль, фото, ключи и история с этого устройства удалятся. Копии собеседников сохранятся. Доступ к кошельку через профиль может быть потерян. Резервная копия переписки не восстановит кошелёк.</p>'+primary('Подтвердить')),'security');
}
async function showPacks(){
  const key=chosen,seq=keyGeneration,session=epoch;
const catalog=await request('stickers');
if(key!==chosen||seq!==keyGeneration||session!==epoch)return;
const body=Object.keys(catalog.packs||{}).map(name=>'<h3>'+esc(name)+'</h3>'+
 stickerGrid(stickerCatalog(catalog,'/'+name).list,'packMine')+
 '<button data-a="removePack" data-key="'+esc(name)+'">Удалить набор</button>').join('');
panel('Мои стикеры','<input id="pack-name" placeholder="Название набора" maxlength="28" value="Избранное">'+row('addStickers','plus','Добавить картинки в набор')+body);
}
const sections=[['image','Фото','photo'],['video','Видео','film'],['voice','Голосовые','wave'],['round','Кружки','noteCircle'],['link','Ссылки','link'],['file','Файлы','folder']];
function sectionGrid(counts=[]){
 return '<section class="section-grid" aria-label="Общие материалы">'+sections.map(([key,title,glyph],i)=>
 '<button data-a="gallery" data-key="'+key+'">'+icon(glyph,19)+'<span>'+title+'</span><small>'+
 (Number.isSafeInteger(counts[i])&&counts[i]>=0?counts[i]:'—')+'</small></button>').join('')+'</section>';
}
async function fillCounts(key){
 const node=modal.querySelector('.section-grid'),seq=keyGeneration;
 if(!node||!data.chats.some(c=>c.key===key))return;
 try{
  const {counts}=await request('gallery',{key,kind:'counts',offset:0});
  if(key===chosen&&seq===keyGeneration&&node.isConnected&&Array.isArray(counts)){
   node.querySelectorAll('small').forEach((el,i)=>{if(Number.isSafeInteger(counts[i])&&counts[i]>=0)el.textContent=String(counts[i])});
  }
 }catch{if(node.isConnected)node.setAttribute('aria-label','Общие материалы · количество недоступно')}
}
let currentGallery=null,returnGallery=null;
function disposeGallery(){
 const g=currentGallery;if(!g)return;
 currentGallery=null;
 pausePlayers(null,modal); clearTimeout(g.expiry);g.observer?.disconnect();
 for(const url of g.urls)URL.revokeObjectURL(url);
 g.urls.clear();
}
function galleryRange(day){
 if(!day)return null;
 const start=new Date(day+'T00:00:00');
 if(!Number.isFinite(+start)||dateKey(+start/1000)!==day)throw Error('Проверьте дату');
 const end=new Date(start);end.setDate(end.getDate()+1);
 return [+start/1000,+end/1000];
}
function galleryList(files,kind,now=Date.now()){
 const media=kind==='image'||kind==='video';
 let month='',body='';
 for(const [pos,f] of files.slice(0,24).entries()){
  if(f.expires&&f.expires*1000<=now)continue;
  const stamp=new Date(f.at*1000),next=stamp.toLocaleDateString('ru-RU',{year:'numeric',month:'long'});
  if(next!==month){month=next;body+='<h3>'+esc(month)+'</h3>'}
  let content='';
  if(kind==='link'){
   let host='Ссылка';
   try{host=new URL(f.name).host||host}catch{}
   content='<b>'+esc(host)+'</b><p>'+esc(f.fragment||f.name)+'</p><button data-a="galleryCopy" data-key="'+pos+'">Копировать ссылку</button>';
  }else if(kind==='file'){
   content='<b>'+esc(f.name)+'</b><small>'+sizeOf(f.size)+'</small><button data-a="gallerySave" data-key="'+pos+'">Сохранить</button>';
  }else{
   content='<div class="gallery-preview" data-pos="'+pos+'">Загрузка…</div>';
   if(!media)content+='<small>'+noteClock(f.duration)+' · '+esc(stamp.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}))+'</small>';
  }
  body+='<article>'+content+'<button data-a="galleryJump" data-key="'+esc(f.id)+'">К сообщению</button></article>';
 }
 return '<div class="gallery '+(media?'gallery-grid':'gallery-list')+' gallery-'+kind+'">'+(body||'<p class="empty">Здесь появятся материалы из сообщений чата. Удалённые сообщения не показываются.</p>')+'</div>';
}
function activeGallery(g){
 return !!g&&currentGallery===g&&g.epoch===epoch&&g.key===chosen&&modal.open;
}
async function galleryUrl(g,f){
 if(!activeGallery(g)||!f||f.expires&&f.expires*1000<=Date.now())return null;
 const {data:raw,duration}=await request('download',{key:g.key,id:f.id,index:f.index});
 if(!activeGallery(g)||f.expires&&f.expires*1000<=Date.now())return null;
 const str=atob(raw),bytes=new Uint8Array(str.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=str.charCodeAt(i);
 const ext=f.name.split('.').pop().toLowerCase();
 const type=({voice:{ogg:'audio/ogg',wav:'audio/wav',mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',webm:'audio/webm'},video:{webm:'video/webm',mp4:'video/mp4'},round:{webm:'video/webm',mp4:'video/mp4'}})[g.kind]?.[ext];
 const url=URL.createObjectURL(new Blob([bytes],{type:typeof type==='string'?type:'application/octet-stream'}));
 if(duration)f.duration=duration;
 g.urls.add(url);return url;
}
async function hydrateGallery(g,cell){
 const f=g.files[Number(cell.dataset.pos)];
 try{
  const url=await galleryUrl(g,f);if(!url||!cell.isConnected)return;
 if(cell.inRange===false){g.urls.delete(url);URL.revokeObjectURL(url);return}
  const node=document.createElement(g.kind==='image'?'img':g.kind==='voice'?'audio':'video');
  node.alt=f.name;
  if(g.kind!=='image'){
   node.controls=true;node.preload='metadata';node.playsInline=true;
   node.addEventListener('play',()=>pausePlayers(node));
   if(['round','voice'].includes(g.kind))node.onloadedmetadata=()=>{
    const counter=cell.nextElementSibling;
    if(counter)counter.textContent=noteClock(f.duration||node.duration)+' · '+counter.textContent.split(' · ').at(-1);
   };
  }
  node.onerror=()=>{if(cell.isConnected)cell.textContent='Не удалось открыть'};
  if(cell.resumeAt&&g.kind!=='image')node.addEventListener('loadedmetadata',()=>{node.currentTime=cell.resumeAt},{once:true});
 node.src=url;cell.replaceChildren(node);cell.style.minHeight='';
 if(g.kind==='image'&&node.decode)await node.decode().catch(()=>{});
 }catch{if(cell.isConnected)cell.textContent='Недоступно'}
}
async function gallery(kind,offset=0,day='',scroll=0){
 if(!sections.some(([key])=>key===kind))return;
 const key=chosen,session=epoch,seq=keyGeneration;
 const {files}=await request('gallery',{key,kind,offset,range:galleryRange(day)});
 if(key!==chosen||session!==epoch||seq!==keyGeneration)return;
 if(!files.length&&offset>0)return gallery(kind,Math.max(0,offset-24),day);
 const tabs=sections.map(([key,label])=>'<button data-a="gallery" data-key="'+key+'" aria-pressed="'+(key===kind)+'">'+label+'</button>').join('');
 const picker='<label class="gallery-date">Дата <input aria-label="Дата материала" type="date" id="gallery-day" value="'+esc(day)+'"></label>';
 const page=(name,next)=>'<button data-a="galleryPage" data-key="'+next+'">'+name+'</button>';
 panel('Общие материалы','<nav class="tabs-pack">'+tabs+'</nav>'+picker+galleryList(files,kind)+
 '<div class="gallery-pages">'+(offset?page('Новее',offset-24):'')+(files.length>24?page('Раньше',offset+24):'')+'</div>','info');
 const g=currentGallery={key,kind,offset,day,epoch:session,files,urls:new Set()};
 const times=files.map(f=>f.expires).filter(s=>s*1000>Date.now());
 if(times.length){
  const next=Math.min(...times)*1000;
  const check=()=>{
   if(!activeGallery(g))return;
   const remaining=next-Date.now();
   if(remaining>0){g.expiry=setTimeout(check,Math.min(remaining,2147483647));return}
   const position=modal.scrollTop;disposeGallery();modal.querySelector('.gallery')?.replaceChildren();
   gallery(kind,offset,day,position).catch(()=>toast('Раздел нужно открыть заново'));
  };
  g.expiry=setTimeout(check,Math.max(100,Math.min(next-Date.now()+30,2147483647)));
 }
 modal.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
 modal.scrollTop=scroll;
 const cells=modal.querySelectorAll('.gallery-preview');
 if(typeof IntersectionObserver==='undefined'){
  for(const cell of cells){if(!activeGallery(g))break;await hydrateGallery(g,cell)}
 }else{
  let next=Promise.resolve();
  g.observer=new IntersectionObserver(entries=>{
   for(const e of entries){
 if(!activeGallery(g))return;
 e.target.inRange=e.isIntersecting;
 if(!e.isIntersecting){
  const node=e.target.querySelector('img,audio,video'),url=node?.src;
  releaseInvisible(e.target);
  if(url&&!node.isConnected&&g.urls.delete(url))URL.revokeObjectURL(url);
  continue;
 }
    next=next.then(()=>activeGallery(g)&&e.target.inRange&&!e.target.querySelector("img,video,audio")&&hydrateGallery(g,e.target));
   }
  },{root:modal,rootMargin:'90px'});
  for(const cell of cells)g.observer.observe(cell);
 }
}
async function materialAction(act,key){
 if(act==='galleryReturn'){
  const r=returnGallery;
  if(!r||r.epoch!==epoch||r.key!==chosen)return;
  await gallery(r.kind,r.offset,r.day,r.scroll);
  if(activeGallery(currentGallery)){returnGallery=null;$('.gallery-return')?.remove()}
  return;
 }
 const g=currentGallery;if(!activeGallery(g))return;
 if(act==='galleryPage')return gallery(g.kind,Number(key),g.day);
 if(act==='galleryJump'){
  if(!g.files.some(f=>f.id===key&&(!f.expires||f.expires*1000>Date.now())))return;
  returnGallery={kind:g.kind,key:g.key,offset:g.offset,day:g.day,scroll:modal.scrollTop,epoch};
  await action('jump',{dataset:{key}});
  if(g.key!==chosen||epoch!==g.epoch)return;
  $('.gallery-return')?.remove();
  $('.reading-pane')?.insertAdjacentHTML('beforebegin','<button class="gallery-return" data-a="galleryReturn">Вернуться к материалам</button>');
  return;
 }
 const f=g.files[Number(key)];
 if(!f||f.expires&&f.expires*1000<=Date.now())return;
 if(act==='galleryCopy'&&g.kind==='link'){await navigator.clipboard.writeText(f.name);toast('Ссылка скопирована')}
 if(act==='gallerySave'&&g.kind==='file'){
  const url=await galleryUrl(g,f);
  if(url){const a=document.createElement('a');a.href=url;a.download=f.name;a.click()}
 }
}
// Preserve media elements, playback and scroll position on a delivery receipt or new post.
function singleArrival(previous,items){
 return items.length===1?previous===null:items.length>1&&previous!=null&&items.at(-2).id===previous&&items.at(-1).id!==previous;
}
function updateHistory(box,content,items,animate){
  const wasFiltered=box.filtered;
  box.filtered=!!$('.find input').value.trim();
  if(box.rendered===content)return;
  // Only an appended message animates. Changing receipts, search, or loading
  // older posts leaves the rest of the conversation still.
  const tail=items.at(-1)?.id;
  const appended=animate&&!wasFiltered&&!box.filtered&&singleArrival(box.lastMessage,items)&&!data?.theme?.display?.reduce&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 box.lastMessage=tail??null;
  box.rendered=content;
  const valid=new Set(items.flatMap(m=>m.files.map((_,i)=>m.id+'-'+i)));
  for(const [key,url] of previewUrls)if(!valid.has(key)){
    evictPreview(key);
  }
  const next=document.createElement('template');next.innerHTML=content;
 if(appended)next.content.querySelector('.flow > .bubble:last-child')?.classList.add('arrived');
 const flow=box.querySelector('.flow');
 if(flow)reconcileRows(flow,next.content.firstElementChild);
 else box.replaceChildren(next.content);
 loadPreviews();
}
// Preserve the actual nodes that hold selection, input focus and active media.
function itemKey(el){
 if(el.nodeType!==1)return '';
 if(el.dataset.post)return 'post:'+el.dataset.post;
 if(el.dataset.a)return 'action:'+JSON.stringify([el.dataset.a,el.dataset.key]);
 if(el.classList.contains('date'))return 'date:'+el.textContent;
 return '';
}
function syncItem(node,next){
 if(node.isEqualNode(next))return;
 if(node.nodeType!==next.nodeType||node.nodeName!==next.nodeName){node.replaceWith(next);return}
 if(node.nodeType===3){node.nodeValue=next.nodeValue;return}
 if(node.nodeType!==1)return;
 if(node.classList.contains('display-media')&&next.classList.contains('display-media')&&node.dataset.kind===next.dataset.kind&&node.parentNode.dataset.index===next.parentNode.dataset.index)return;
 for(const attr of [...node.attributes])if(!next.hasAttribute(attr.name))node.removeAttribute(attr.name);
 for(const attr of next.attributes)if(attr.value!==node.getAttribute(attr.name))node.setAttribute(attr.name,attr.value);
 const remaining=[...node.childNodes];
 let cursor=node.firstChild;
 for(const fresh of [...next.childNodes]){
  const match=remaining.find(el=>el.nodeName===fresh.nodeName&&itemKey(el)===itemKey(fresh)&&
    (el.nodeType!==1||el.dataset.index===fresh.dataset.index));
  if(!match){node.insertBefore(fresh,cursor);continue}
  remaining.splice(remaining.indexOf(match),1);
  while(cursor!==match&&cursor&&!remaining.includes(cursor))cursor=cursor.nextSibling;
  if(match!==cursor)node.insertBefore(match,cursor);
  syncItem(match,fresh);cursor=match.nextSibling;
 }
 for(const old of remaining)old.remove();
}
function reconcileRows(parent,source){
 const old=new Map([...parent.children].map(node=>[itemKey(node),node]).filter(([k])=>k));
 const rows=[...source.children],wanted=new Set(rows.map(itemKey));
 const focus=document.activeElement;
 for(const node of [...parent.children]){
  const k=itemKey(node);
  if(!k||!wanted.has(k)){pausePlayers(null,node);if(observer)for(const el of node.querySelectorAll('.display-media'))observer.unobserve(el);node.remove()}
 }
 let cursor=parent.firstChild;
 for(const fresh of rows){
  const k=itemKey(fresh),node=old.get(k);
  if(!node){parent.insertBefore(fresh,cursor);continue}
  old.delete(k);
  if(node!==cursor){
   if(parent.moveBefore)parent.moveBefore(node,cursor);
   else parent.insertBefore(node,cursor);
  }
  syncItem(node,fresh);cursor=node.nextSibling;
 }
 if(focus?.isConnected&&document.activeElement!==focus&&parent.contains(focus))focus.focus({preventScroll:true});
}
function mediaClock(t){
  const s=Math.floor(Number.isFinite(t)?t:0);
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
}
function noteClock(seconds){
  return Number.isFinite(seconds)&&seconds>0&&seconds<=86400?mediaClock(Math.max(1,Math.round(seconds))):'–:––';
}
function inlinePlayer(el,node,type){
  node.addEventListener('play',()=>{
    if(data?.calls?.live){node.pause();return}
    pausePlayers(node);
  });
  node.setAttribute('controlslist','nodownload');
  if(type==='video')return;
  node.controls=false;
  const button=document.createElement('button');
  button.type='button';button.className='inline-play';
  const speed=document.createElement('button');
  speed.type='button';speed.className='playback-speed';speed.textContent='1×';
  speed.setAttribute('aria-label','Скорость воспроизведения');
  speed.onclick=()=>{
    node.playbackRate=node.playbackRate===1?1.5:node.playbackRate===1.5?2:1;
    speed.textContent=String(node.playbackRate).replace('.',',')+'×';
    speed.setAttribute('aria-label','Скорость воспроизведения '+speed.textContent);
  };
  const clock=document.createElement('small');
  const progress=document.createElement('input');
  progress.type='range';progress.min=0;progress.max=1000;progress.value=0;
  progress.setAttribute('aria-label','Перемотка');
  const length=()=>Number.isFinite(node.duration)&&node.duration>0?node.duration:Number(el.dataset.duration);
  progress.oninput=()=>{if(length()>0)node.currentTime=length()*progress.value/1000};
  const paint=()=>{
    const known=length()>0;
    const label=node.paused?'Воспроизвести':'Пауза';
    button.setAttribute('aria-label',label);
    button.textContent=node.paused?'▶':'Ⅱ';
    const seconds=length();
    clock.textContent=noteClock(seconds);
    progress.setAttribute('aria-valuetext',mediaClock(node.currentTime)+' из '+clock.textContent);
    progress.disabled=!known;progress.value=seconds>0?Math.round(node.currentTime*1000/seconds):0;
    el.classList.toggle('playing',!node.paused);
  };
  button.onclick=()=>node.paused?node.play().catch(()=>toast('Не удалось воспроизвести запись')):node.pause();
  for(const ev of ['timeupdate','durationchange','play','pause','ended'])node.addEventListener(ev,paint);
  el.append(button,progress,clock,speed);if(type==='round')node.onclick=button.onclick;paint();
}
let heldPost;
function cancelPostHold(){if(heldPost)clearTimeout(heldPost.timer);heldPost=null}
function postSelected(){return !!window.getSelection()?.toString().trim()}
document.addEventListener('contextmenu',e=>{
  if(e.target.closest('[data-quick]')){e.preventDefault();return}
  const bubble=e.target.closest('.history .bubble');
  if(!bubble||modal.open||postSelected())return;
  e.preventDefault();cancelPostHold();postOptions(bubble.dataset.post);
});
document.addEventListener('keydown',e=>{
  const bubble=e.target.closest?.('.history .bubble');
  if(bubble&&!modal.open&&(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')){
    e.preventDefault();postOptions(bubble.dataset.post);
  }
});
document.addEventListener('pointerdown',e=>{
  cancelPostHold();
  if(!e.isPrimary||e.pointerType==='mouse'||modal.open||e.target.closest('button,a,input,video,audio')||postSelected())return;
  const bubble=e.target.closest('.history .bubble');if(!bubble)return;
  const h=heldPost={id:e.pointerId,x:e.clientX,y:e.clientY,key:chosen};
  h.timer=setTimeout(()=>{
    if(heldPost===h&&h.key===chosen&&bubble.isConnected&&!modal.open&&!postSelected()&&!document.hidden)postOptions(bubble.dataset.post);
    cancelPostHold();
  },420);
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(heldPost?.id===e.pointerId&&Math.hypot(e.clientX-heldPost.x,e.clientY-heldPost.y)>9)cancelPostHold();
},{passive:true});
for(const event of ['pointerup','pointercancel','scroll','visibilitychange'])document.addEventListener(event,cancelPostHold,true);
let quick=null,roundMode=false,recordHintShown=false;
function recordingGesture(dx,dy){
  return Math.abs(dx)>=64&&Math.abs(dx)>=Math.abs(dy)?'cancel':dy<=-54?'lock':'hold';
}
function moveRecording(e){
  const q=quick;if(!q||q.id!==e.pointerId||q.locked||q.sending)return;
  switch(recordingGesture(e.clientX-q.x,e.clientY-q.y)){
    case 'cancel':cancelQuick();toast('Запись отменена');break;
    case 'lock':q.locked=true;beginQuick(q);break;
  }
}
function quickButton(){
 if(!canRecord())return ib('file','folder','Запись недоступна · прикрепить готовый файл','quick');
  const label=(roundMode?'Кружок':'Голосовое')+' · нажмите для смены, удерживайте для записи, вверх для фиксации, в сторону для отмены';
  return `<button type="button" class="icon quick" data-quick title="${label}" aria-label="${label}" aria-pressed="${roundMode}">${icon(roundMode?'video':'mic')}</button>`;
}
function switchQuick(b){
  const focus=document.activeElement===b;
  roundMode=!roundMode;b.outerHTML=quickButton();
  if(focus)document.querySelector('[data-quick]')?.focus();
  toast((roundMode?'Видеокружок':'Голосовое')+' · удерживайте для записи, смахните вверх для фиксации');
}
function clearQuick(q){
  clearTimeout(q.hold);clearTimeout(q.limit);clearInterval(q.timer);
  q.hud?.remove();q.button.classList.remove('recording');
  stopInputs(q);
  if(q===quick){quick=null;resizeMessage()}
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
  hud.innerHTML=`${q.round?'<canvas class="round"></canvas>':''}<button type="button" aria-label="Отменить запись">${icon('trash',19)}</button><b>—</b><span>${esc(current()?.name)} · ${q.round?'Камера и микрофон для кружка…':'Включаем микрофон…'}</span><button type="button" aria-label="Отправить запись" disabled>${icon('send',20)}</button>`;
  q.button.closest('.compose').append(hud);
  hud.querySelector('button').onclick=cancelQuick;
  const send=hud.querySelector('button:last-child');send.onclick=()=>finishQuick(q);
  try{
    const stream=await captureStream(q,q.round?hud.querySelector('canvas'):null,()=>q===quick&&q.key===chosen,()=>{if(q===quick){cancelQuick();toast('Запись прервана')}});
  if(q!==quick||q.key!==chosen||document.hidden){stopInputs(q);return}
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
      if(!q.sending||chosen!==q.key||modal.open||document.hidden||total<=512)return;
      const name=(q.round?'circle.':'voice.')+(rec.mimeType.includes('mp4')?'mp4':'webm');
      const file=new File(chunks,name,{type:rec.mimeType}),kind=q.round?'round':'voice';
      if(q.locked){stage([file],kind);return}
      staged=[{file,kind}];
      panel('Отправка записи','<p id="progress" class="hint">Подготовка…</p>');
      try{await sendStaged('',true)}catch(e){if($('#progress'))closeModal();toast(e.message)}
    };
    rec.onstart=()=>{if(q!==quick)return;const start=performance.now();
    send.disabled=false;q.button.classList.add('recording');
    const tick=()=>{
      if(q.locked&&send.dataset.review!=='yes'){
          send.dataset.review='yes';send.setAttribute('aria-label','Остановить и проверить');send.textContent='■';
        }
        hud.querySelector('b').textContent=mediaClock((performance.now()-start)/1000);
      hud.querySelector('span').textContent='● '+current().name+' · '+(q.locked?'Запись закреплена':'↑ закрепить · ← отменить · отпустите для отправки');
    };
    tick();q.timer=setInterval(tick,200);
    q.limit=setTimeout(()=>{if(q===quick){q.locked=true;finishQuick(q)}},600000);
    };
    rec.start(300);
  }catch(e){if(q===quick){cancelQuick();toast(deviceIssue(e,q.round))}}
}
document.addEventListener('pointerdown',e=>{
  const button=e.target.closest('[data-quick]');
  if(!button||quick||busy||!e.isPrimary||e.button!==0)return;
  if(preparation){toast('Завершите подготовку предыдущего вложения');return}
  e.preventDefault();button.setPointerCapture(e.pointerId);
  if(!recordHintShown){recordHintShown=true;toast('Удерживайте для записи · ↑ закрепить · в сторону для отмены')}
  const q=quick={button,id:e.pointerId,x:e.clientX,y:e.clientY,round:roundMode,key:chosen};
  q.hold=setTimeout(()=>beginQuick(q),250);
});
document.addEventListener('pointermove',e=>{
  moveRecording(e);
});
document.addEventListener('pointerup',e=>{
  moveRecording(e);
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
