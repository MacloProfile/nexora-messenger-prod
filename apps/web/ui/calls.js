'use strict';
// Capture is local. All audio and video packets use the same Rust Noise stream.
const phone=(()=>{
  let live=null, local=null, host=null, generation=0, timer=0, pending=false;
  function release(){
    generation++;
    clearTimeout(timer);
    host?.remove();
    host=null;live=null;
    if(local){
      local.stream.getTracks().forEach(t=>t.stop());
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
      if(stamp!==generation)throw Error('Соединение закрыто');
      const processor=ctx.createScriptProcessor(1024,1,1);
      const source=ctx.createMediaStreamSource(stream);
      const queue=[];
      processor.onaudioprocess=e=>{
        if(live?.phase!=='live'||stamp!==generation)return;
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
    }catch(e){
      stream?.getTracks().forEach(t=>t.stop());
      ctx.close().catch(()=>{});
      throw Error('Проверьте доступ к микрофону и камере');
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
      const image=host.querySelector('img');
      if(image)image.src='data:image/jpeg;base64,'+btoa(raw.slice(1));
    }
  }
  async function pump(media){
    if(media!==local||live?.phase!=='live')return;
    let packet=media.queue.shift()||'';
    try{
      if(!packet&&live.video&&media.preview.readyState>=2&&performance.now()>media.videoAt){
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
      if(media===local){await stop();toast('Звонок завершён')}
    }
  }
  function render(status){
    const next=status?.live;
    if(!next){if(live)release();return}
    if(live&&live.id!==next.id)release();
    if(live?.phase===next.phase&&host)return;
    live=next;
    if(next.phase==='live'&&!local){stop();return}
    host?.remove();
    host=document.createElement('section');
    host.className='call-window';
    host.setAttribute('aria-live','polite');
    const name=data.contacts.concat(data.chats).find(c=>c.key===next.peer)?.name||'Контакт';
    const phase={ring:'Входящий вызов',dial:'Вызов…',answer:'Соединяем…',live:'Разговор'}[next.phase];
    host.innerHTML='<b>'+esc(name)+'</b><small>'+phase+' · '+(next.video?'Видео':'Аудио')+'</small>';
    if(next.video&&next.phase==='live'){
      const image=document.createElement('img');image.alt='Видео собеседника';
      host.append(image,local.preview);
    }
    const row=document.createElement('div');host.append(row);
    function control(label,handler,kind=''){
      const b=document.createElement('button');b.textContent=label;b.className=kind;
      b.onclick=()=>Promise.resolve(handler(b)).catch(e=>toast(e.message));
      row.append(b);
    }
    if(next.phase==='ring')control('Ответить',async b=>{
      b.disabled=true;
      try{
        await capture(next.video);
        if(live?.id!==next.id){release();return}
        await request('call_answer',{id:next.id});previous='';await refresh();
      }catch(e){await stop();throw e}
    },'answer');
    if(next.phase==='live'){
      const toggle=(tracks,on,off)=>b=>{for(const t of tracks)t.enabled=!t.enabled;b.textContent=tracks[0].enabled?on:off};
      control('Выкл. звук',toggle(local.stream.getAudioTracks(),'Выкл. звук','Вкл. звук'));
      if(next.video)control('Без видео',toggle(local.stream.getVideoTracks(),'Без видео','С видео'));
      pump(local);
    }
    control(next.phase==='ring'?'Отклонить':'Завершить',stop,'hangup');
    document.body.append(host);
  }
  window.addEventListener('pagehide',release);
  return {start,render,release};
})();
