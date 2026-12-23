'use strict';
// Capture is local. All audio and video packets use the same Rust Noise stream.
function deviceIssue(e,video){
 const subject=video?'Камера или микрофон':'Микрофон';
 const reason=String(e?.message||'');
 if(['NotAllowedError','SecurityError','PermissionDeniedError'].includes(e?.name))return 'Доступ запрещён. Откройте разрешения приложения или сайта и повторите.';
 if(e?.name==='NotFoundError'||e?.name==='OverconstrainedError'||reason==='Устройство отключено')return subject+' недоступны. Подключите устройство или выберите другое и повторите.';
 if(/busy|in use|занят/i.test(reason))return (video&&/camera|video/i.test(reason)?'Камера занята':'Устройство занято')+'. Закройте другие программы и повторите.';
 return 'Не удалось включить устройство. Проверьте выбранные устройства и повторите.';
}
const phone=(()=>{
  let clock,started;
  let live=null, local=null, host=null, generation=0, timer=0, pending=false;
  function release(){
    generation++;
    clearTimeout(timer);clearInterval(clock);
    host?.remove();
    document.body.classList?.remove('call-compact');
    host=null;live=null;
    if(local){
      local.stream.getTracks().forEach(t=>{t.onended=null;t.stop()});
      local.queue.length=0;local.processor.onaudioprocess=null;local.preview.srcObject=null;
      local.processor.disconnect();
      local.ctx.close().catch(()=>{});
      local=null;
    }
  }
  async function stop(){
    const id=live?.id;
    release();
    if(id)await request('call_stop',{id}).catch(()=>{});
    previous='';
  }
  async function capture(video){
    const stamp=generation;
    const ctx=new AudioContext({sampleRate:16000});
    let stream;
    try{
      await ctx.resume();
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},
        video:video?{width:320,height:240,frameRate:8}:false});
      if(!stream.getAudioTracks().some(t=>t.readyState!=='ended')||video&&!stream.getVideoTracks().some(t=>t.readyState!=='ended'))throw Error('Устройство отключено');
      if(stamp!==generation)throw Error('Соединение закрыто');
      const processor=ctx.createScriptProcessor(1024,1,1);
      const source=ctx.createMediaStreamSource(stream);
      const queue=[];
      processor.onaudioprocess=e=>{
        if(live?.phase!=='live'||stamp!==generation||!stream.getAudioTracks()[0]?.enabled)return;
        const samples=e.inputBuffer.getChannelData(0), bytes=new Uint8Array(2049), view=new DataView(bytes.buffer);
        bytes[0]=1;
        for(let i=0;i<1024;i++)view.setInt16(1+i*2,Math.max(-1,Math.min(1,samples[i]))*32767,true);
        if(queue.length>2)queue.shift();
        queue.push(btoa(String.fromCharCode(...bytes)));
      };
      source.connect(processor);processor.connect(ctx.destination);
      const preview=document.createElement('video');
      preview.playsInline=true;preview.muted=true;preview.autoplay=true;
      if(video)preview.srcObject=stream;
      const canvas=document.createElement('canvas');
      canvas.width=320;canvas.height=240;
      local={stream,ctx,processor,source,queue,canvas,preview,next:0,stamp,videoAt:0};
      for(const track of stream.getTracks())track.onended=()=>{
        if(stamp!==generation||stream!==local?.stream)return;
        stop().catch(()=>{});toast('Устройство отключено. Подключите его и повторите звонок.');
      };
    }catch(e){
      stream?.getTracks().forEach(t=>t.stop());
      ctx.close().catch(()=>{});
      throw Error(deviceIssue(e,video));
    }
  }
  async function start(video){
    if(live||local||pending)throw Error('Уже идёт звонок');
    const key=chosen;
    pending=true;
    try{
      await capture(video);
      const {id}=await request('call_start',{key,video});
      if(!local){await request('call_stop',{id});return}
      render({live:{peer:key,id,video,phase:'dial'}});
      previous='';
    }catch(e){release();throw e}finally{pending=false}
  }
  function play(media,raw){
    if(raw.charCodeAt(0)===1&&raw.length===2049){
      const ctx=media.ctx;
      if(media.next-ctx.currentTime>.3)return;
      const buf=ctx.createBuffer(1,1024,16000), out=buf.getChannelData(0);
      for(let i=0;i<1024;i++)out[i]=((raw.charCodeAt(i*2+1)|raw.charCodeAt(i*2+2)<<8)<<16>>16)/32768;
      const audio=ctx.createBufferSource();
      audio.buffer=buf;audio.connect(ctx.destination);
      const begin=Math.max(ctx.currentTime+.015,media.next);
      audio.start(begin);media.next=begin+buf.duration;
    }else if(live.video&&raw.charCodeAt(0)===2){
      const image=host.querySelector('.remote-frame');
      if(image){image.hidden=false;image.src='data:image/jpeg;base64,'+btoa(raw.slice(1));}
    }
  }
  async function pump(media){
    if(media!==local||live?.phase!=='live')return;
    let packet=media.queue.shift()||'';
    try{
      if(!packet&&live.video&&media.stream.getVideoTracks()[0]?.enabled&&media.preview.readyState>=2&&performance.now()>media.videoAt){
        media.canvas.getContext('2d').drawImage(media.preview,0,0,320,240);
        const raw=atob(media.canvas.toDataURL('image/jpeg',.52).split(',')[1]);
        if(raw.length<32768)packet=btoa(String.fromCharCode(2)+raw);
        media.videoAt=performance.now()+165;
      }
      const result=await request('call_media',{id:live.id,data:packet});
      if(media!==local)return;
      if(result.data)play(media,atob(result.data));
      timer=setTimeout(()=>pump(media),24);
    }catch{
      if(media===local){await stop();toast('Соединение потеряно. Проверьте сеть и перезвоните.')}
    }
  }
  function duration(s){
    return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  }
  function mute(tracks,button,kind){
    if(!tracks.length)return;
    const enabled=!tracks[0].enabled;
    for(const track of tracks)track.enabled=enabled;
    if(kind==='mic'){local.queue.length=0;button.textContent=enabled?'Микрофон включён':'⊘ Микрофон выключен'}
    else{local.preview.hidden=!enabled;button.textContent=enabled?'Камера включена':'⊘ Камера выключена'}
    button.setAttribute('aria-pressed',String(!enabled));
  }
  function minimize(compact){
    if(!host||live?.phase!=='live')return;
    host.classList.toggle('minimized',compact);document.body.classList.toggle('call-compact',compact);
    const button=host.querySelector('.call-restore');
    button.textContent=compact?'Вернуться':'К переписке';
    button.setAttribute('aria-expanded',String(!compact));
    if(compact)toast('Не закрывайте приложение. В фоне система может остановить камеру, микрофон или весь звонок.');
  }
  function render(status){
    const next=status?.live;
    if(!next){
      if(live)release();
      if(status?.notice)toast(status.notice);
      return;
    }
    pausePlayers();
    if(quick)cancelQuick();
    if(captures)closeModal();
    if(live&&live.id!==next.id)release();
    if(live?.phase===next.phase&&host)return;
    live=next;
    if(next.phase==='live'&&!local){stop();return}
    host?.remove();
    host=document.createElement('section');
    host.className='call-window';
    host.setAttribute('aria-label','Вызов');
    const card=data.contacts.concat(data.chats).find(c=>c.key===next.peer)||{key:next.peer,name:'Контакт'},name=card.name;
    const phase={ring:'Входящий вызов',dial:'Вызов…',waiting:'Ждём ответа…',answer:'Соединяем…',live:'Разговор'}[next.phase]??'Соединяем…';
    host.innerHTML='<b>'+esc(name)+'</b><small role="status">'+phase+' · '+(next.video?'Видео':'Аудио')+'</small>';
    if(next.phase==='ring')host.innerHTML+='<div class="call-avatar">'+avatar(card,true)+'</div><p>'+(next.video?'При ответе включатся камера и микрофон.':'При ответе включится микрофон.')+'</p>';
    if(next.phase==='live'){
      started=performance.now()-(next.elapsed||0)*1000;
      const elapsed=document.createElement('time');elapsed.setAttribute('role','timer');elapsed.setAttribute('aria-live','off');
      const tick=()=>{elapsed.textContent=duration(Math.floor((performance.now()-started)/1000))};
      tick();clock=setInterval(tick,1000);host.append(elapsed);
      const canvas=document.createElement('div');canvas.className='call-stage';
      canvas.innerHTML=avatar(card,true);
      if(next.video){
        const image=document.createElement('img');image.className='remote-frame';image.hidden=true;
        image.alt='Видео собеседника';local.preview.setAttribute('aria-label','Ваше видео');
        canvas.append(image,local.preview);
      }
      host.append(canvas);
    }
    const row=document.createElement('div');host.append(row);
    function control(label,handler,kind=''){
      const b=document.createElement('button');b.textContent=label;b.className=kind;
      b.onclick=()=>Promise.resolve(handler(b)).catch(e=>toast(e.message));
      row.append(b);
    }
    if(next.phase==='ring')control(next.video?'Ответить с камерой':'Ответить',async b=>{
      if(pending||b.disabled||live?.id!==next.id||live.phase!=='ring')return;
      pending=true;
      b.disabled=true;
      try{
        await capture(next.video);
        if(live?.id!==next.id)return;
        await request('call_answer',{id:next.id});previous='';await refresh();
      }catch(e){if(live?.id===next.id){await stop();throw e}}finally{pending=false}
    },'answer');
    if(next.phase==='live'){
      control('Микрофон включён',b=>mute(local.stream.getAudioTracks(),b,'mic'),'microphone');
      if(next.video)control('Камера включена',b=>mute(local.stream.getVideoTracks(),b,'camera'),'camera-control');
      control('Устройства',()=>{
        const old=host.querySelector('.call-devices');if(old){old.remove();return}
        const view=document.createElement('small');view.className='call-devices';
        view.textContent=local.stream.getTracks().map(t=>t.label||(t.kind==='video'?'Камера':'Микрофон')).join(' · ')+' · Звук через системное устройство';
        host.append(view);
      });
      control('К переписке',()=>minimize(!host.classList.contains('minimized')),'call-restore');
      pump(local);
    }
    control(next.phase==='ring'?'Отклонить':next.phase==='live'?'Завершить':'Отменить',stop,'hangup');
    document.body.append(host);
  }
  window.addEventListener('pagehide',release);
  return {start,render,release};
})();
