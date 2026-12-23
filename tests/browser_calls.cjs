// No external website or real device. Test the shipped UI with mocked loopback API responses.
const {chromium}=require('playwright-core'),fs=require('fs'), assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({...(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {channel:'chrome'}),args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
const p=await browser.newPage({viewport:{width:1160,height:728}});
p.setDefaultTimeout(6000);
const faults=[], bad=[], types=new Set();
let live=null,privateLive=null;
const burst=[],views=[],uploads=[];
let chunks=[],loginRequests=0,stickerTab='speedy';
const read=file=>fs.readFileSync('apps/web/ui/'+file,'utf8');
let searches=0,opens=0;
const duplicate='Виктория';
const personIds=['b','c'].map(x=>'m1-'+x.repeat(32));
const state={folders:['Работа'],me:{id:'m1-'+('e'.repeat(32)),login:'test',name:'Олег'},light:false,mode:2,nearby:'off',backgroundRadio:true,routing:{count:0},calls:{enabled:false,live:null},paths:[[],[],[],[]],chats:[{key:'peer:a',name:'Кира с очень длинным отображаемым именем',last:'Голосовое · 1:04',peer:{login:'kira'},folder:'Работа',muted:true,at:10,unread:120},{key:'#saved',name:'Избранное',unread:0}],contacts:[],messages:[],pins:[],more:false};
state.privacy={hide_name:false,hide_avatar:false,allow_calls:true,deny_groups:false,deny_channels:false};
p.on('pageerror',e=>faults.push(e.message));
await p.route('**/*',async r=>{
 const req=r.request(),url=new URL(req.url());
 if(url.origin!=='http://127.0.0.1:5910'){bad.push(url.origin);return r.abort()}
 const file=url.pathname.slice(1)||'index.html';
 if(file==='terms')return r.fulfill({contentType:'text/plain; charset=utf-8',body:fs.readFileSync('release/public/TERMS.ru.md','utf8')});
 if(file==='api'){
  const {op,data,video,key}=req.postDataJSON();
  if(op==='login')assert.equal(req.headers()['x-messenger-terms'],undefined);
  if(['join_room','open_id','add'].includes(op))opens++;
  if(op==='destination'){
    const {value}=req.postDataJSON();
    const channel=value.startsWith('nexora://');
    return r.fulfill({json:{name:duplicate,kind:channel?'Канал':'Пользователь',channel,id:channel?'ch-'+value.split('/')[4].split(':')[1]:value,owner:channel?personIds[0]:null}});
  }
  if(op==='my_id')return r.fulfill({json:{id:state.me.id,qr:[[true,false],[false,true]]}});
  if(op==='search_directory'){
    searches++;
    const query=req.postDataJSON().query;
    const directory=query==='@alexa'?{query,status:'ready',person:{id:'m1-'+('a'.repeat(32)),tag:'alexa'},remote:{room:'netroom:75e9ea2a-87ad-4ea6-92b0-cf9d65c6898a',tag:'alexa'}}:{query,status:'unavailable'};
    state.bank={...state.bank,directory};
  }
  if(op==='volunteer')state.forwarding=req.postDataJSON().bind;
  if(op==='call_start')live={phase:'waiting',peer:key,video,id:'fake'};
  if(op==='nearby')state.nearby=req.postDataJSON().enabled?(req.postDataJSON().background?'background':'active'):'off';
  if(op==='read')views.push(...req.postDataJSON().ids);
  if(op==='send'){
    await new Promise(resolve=>setTimeout(resolve,150));
    burst.push(req.postDataJSON().text);
  }
  if(op==='private_routes')return r.fulfill({json:[1,3,4].map(route=>({route,state:'ready'}))});
    if(op==='private_chat')privateLive={id:'ephemeral',phase:'live',route:req.postDataJSON().route,lines:[[false,'ephemeral text']]};
  if(op==='private_state')return r.fulfill({json:privateLive||{}});
  if(op==='call_stop'){live=null;privateLive=null}
  if(op==='login'){
    loginRequests++;
    if(loginRequests===1)return r.abort();
    if(loginRequests===2)return r.fulfill({json:{error:'Слишком много попыток.',retry_after:2}});
  }
  if(op==='mute'){const {muted,until}=req.postDataJSON();Object.assign(state.chats.find(c=>c.key===key),{muted,muteUntil:until})}
  if(op==='flag'){const {field,value}=req.postDataJSON();state.chats.find(c=>c.key===key)[field]=value}
  if(op==='idle_limit')state.lockMinutes=req.postDataJSON().minutes;
  if(op==='move_storage'){
    if(req.postDataJSON().password!=='only-test-fixture')return r.fulfill({json:{error:'Проверьте пароль'}});
    state.temporary=false;return r.fulfill({json:{temporary:false}});
  }
  if(op==='discard')chunks=[];
  if(op==='chunk')chunks.push(req.postDataJSON());
  if(op==='media'){
    assert.ok(chunks.length);
    const {name,kind}=chunks[0],id='upload'+uploads.length;
    const bytes=Buffer.concat(chunks.map(x=>Buffer.from(x.data,'base64')));
    assert.equal(bytes.length,req.postDataJSON().sizes[0]);
    uploads.push({id,kind,bytes});
    state.messages.push({id,from:'test',text:'',files:[{kind,name,size:bytes.length}],at:15+uploads.length});
  }
  if(op==='download')return r.fulfill({json:{data:uploads.find(x=>x.id===req.postDataJSON().id).bytes.toString('base64')}});
  if(op==='gallery')return r.fulfill({json:{files:[]}});
  if(op==='sticker_tab')stickerTab=req.postDataJSON().tab;
  if(op==='stickers')return r.fulfill({json:{packs:{},tab:stickerTab}});
  if(op==='call_media'&&data)types.add(Buffer.from(data,'base64')[0]);
  return r.fulfill({json:({preference:{mode:2},prepare:{ticket:'local'},login:{token:'local'},state:{...state,calls:{enabled:true,live}},call_start:{id:'fake'},call_media:{data}})[op]||{}})
 }
 if(!['index.html','app.js','media.js','app.css','media.css','mark.svg','night.svg'].includes(file))return r.fulfill({status:404});
 return r.fulfill({contentType:({'html':'text/html','js':'text/javascript','css':'text/css','svg':'image/svg+xml'})[file.split('.')[1]]+'; charset=utf-8',body:(file==='app.js'?'const guide='+read('../../site/guide.json')+';\nconst labels='+read('labels.json')+';\n'+read('calls.js')+'\n':'')+read(file)})
});
await p.goto('http://127.0.0.1:5910/');
await p.waitForSelector('form[data-op=start]');
for(const [width,height] of [[320,568],[360,740],[740,600],[640,360],[1160,728]]){
  await p.setViewportSize({width,height});
  for(const key of ['[data-a=beginLogin]','[data-a=beginRegister]','[data-a=changeMode]']){
    const box=await p.locator('form[data-op=start] '+key).boundingBox();
    assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=height,
      key+' not visible at '+width+'x'+height);
  }
}
await p.setViewportSize({width:320,height:568});
await p.click('[data-a=changeMode]');
assert.ok(await p.locator('.choice small').evaluateAll(nodes=>nodes.length===2&&nodes.every(n=>n.scrollWidth<=n.clientWidth&&n.scrollHeight<=n.clientHeight)));
await p.click('summary');
assert.ok(await p.locator('.route-info[open]').isVisible());
await p.click('[data-a=cancelMode]');
await p.click('[data-a=beginLogin]');
for(const [width,height] of [[740,600],[360,346]]){
  await p.setViewportSize({width,height});
  await p.fill('#f-login','sample');
  await p.fill('#f-password','sample');
  for(const field of ['login','password']){
    assert.ok(await p.isVisible('label[for=f-'+field+']'));
  }
  for(const control of ['[data-a=forgot]','form[data-op=login] [type=submit]']){
    const button=p.locator(control);
    await button.scrollIntoViewIfNeeded();
    const box=await button.boundingBox();
    assert.ok(box && box.y>=0 && box.y+box.height<=height,
      JSON.stringify({control,width,height,box,scroll:await p.evaluate(()=>scrollY)}));
  }
  const overflow=await p.evaluate(()=>({inner:innerWidth,scroll:document.documentElement.scrollWidth,wide:[...document.querySelectorAll('#app *')].filter(e=>e.getBoundingClientRect().right>innerWidth+0.1).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right]).slice(0,7)}));
  assert.ok(overflow.scroll<=overflow.inner,JSON.stringify(overflow));
}
await p.setViewportSize({width:1160,height:728});
assert.equal(await p.isChecked('#allow-nearby'),true);
assert.equal(await p.locator('#accept-terms').count(),0);
await p.click('[data-a=register]');
assert.equal(await p.locator('#accept-terms').count(),0);
assert.equal(await p.locator('.storage-notice').count(),0);
state.temporary=true;
await p.fill('#f-login','local');
await p.fill('#f-password','only-test-fixture');
await p.locator('form[data-op=register]').evaluate(form=>form.requestSubmit());
assert.equal(await p.isChecked('#accept-terms'),false);
assert.equal(await p.locator('#accept-terms').evaluate(el=>el.checkValidity()),false);
await p.click('[data-a=terms]');
await p.locator('dialog h3',{hasText:'Конфиденциальность'}).waitFor();
await p.locator('dialog h3',{hasText:'Поиск соседей в локальной сети'}).waitFor();
assert.equal(await p.locator('dialog [data-a=return]').count(),0);
await p.click('[data-a=dismiss]');
await p.click('[data-a=register]');
await p.click('[data-a=login]');
assert.equal(await p.locator('#accept-terms').count(),0);
await p.fill('#f-login','local');
await p.fill('#f-password','only-test-fixture');
const loginForm=p.locator('form[data-op=login]');
await loginForm.evaluate(form=>{form.requestSubmit();form.requestSubmit()});
await loginForm.locator('.error').filter({hasText:'Нет связи'}).waitFor();
assert.equal(loginRequests,1);
await loginForm.evaluate(form=>form.requestSubmit());
await loginForm.locator('[role=timer]').waitFor();
assert.ok(await loginForm.locator('button[type=submit]').isDisabled());
await loginForm.evaluate(form=>form.requestSubmit());
await loginForm.locator('[role=timer]').filter({hasText:'через 1 с.'}).waitFor();
assert.equal(loginRequests,2);
await loginForm.locator('[role=timer]').waitFor({state:'detached'});
assert.ok(await loginForm.locator('button[type=submit]').isEnabled());
await loginForm.evaluate(form=>form.requestSubmit());
await p.locator('#account [data-a=noForward]').waitFor();
assert.match(await p.innerText('#sharing-status'),/пересылка включена/);
await p.click('[data-a=moveStorage]');
await p.fill('dialog #f-password','invalid');
await p.locator('form[data-op=move_storage]').evaluate(form=>form.requestSubmit());
await p.locator('form[data-op=move_storage] .error').filter({hasText:'Проверьте пароль'}).waitFor();
assert.equal(await p.locator('.storage-notice').count(),1);
await p.fill('dialog #f-password','only-test-fixture');
await p.locator('form[data-op=move_storage]').evaluate(form=>form.requestSubmit());
await p.locator('.storage-notice').waitFor({state:'detached'});
assert.equal(state.temporary,false);
await p.click('#account [data-a=noForward]');
await p.locator('dialog [data-a=volunteer]').waitFor();
assert.equal(state.forwarding,'');
assert.match(await p.innerText('#sharing-status'),/пересылка выключена/);
await p.click('dialog [data-a=volunteer]');
assert.equal(await p.inputValue('#f-bind'),'');
await p.locator('form[data-op=volunteer]').evaluate(form=>form.requestSubmit());
await p.locator('#account [data-a=noForward]').waitFor();
assert.equal(state.forwarding,'auto');
await p.click('#account [data-a=noForward]');
await p.locator('dialog [data-a=volunteer]').waitFor();
await p.keyboard.press('Escape');
await p.click('[data-a=settings]');
await p.click('dialog [data-a=route]');
    await p.click('dialog [data-a=nearby]');
await p.click('[data-a=radioOn]');
await p.locator('[data-a=radioOff]').waitFor();
assert.equal(state.nearby,'active');
await p.click('[data-a=radioBackground]');
await p.locator('dialog h3',{hasText:'В фоне'}).waitFor();
assert.equal(state.nearby,'background');
await p.click('[data-a=radioOff]');
await p.locator('[data-a=radioOn]').waitFor();
assert.equal(state.nearby,'off');
await p.click('[data-a=return]');
await p.click('dialog [data-a=routing]');
await p.locator('#f-neighbor').waitFor();
await p.keyboard.press('Escape');
await p.click('.chat[data-key="peer:a"]');
for(const item of ['До утра','Включить звук','На 1 час']){
  await p.click('header [data-a=info]');
  await p.click('[data-a=muted]');
  await p.locator('[data-a=applyMute]').filter({hasText:item}).click();
  await p.locator('dialog').waitFor({state:'hidden'});
  if(item==='До утра')assert.equal(new Date(state.chats[0].muteUntil*1000).getHours(),8);
  if(item==='Включить звук')assert.ok(!state.chats[0].muted&&!state.chats[0].muteUntil);
}
await p.locator('.chat.selected .muted-mark').waitFor();
assert.match(await p.getAttribute('.chat.selected .muted-mark','aria-label'),/до .+\d\d:\d\d/);
await p.click('header [data-a=info]');
await p.click('[data-a=archived]');
await p.locator('.chats > .archive-entry:first-child').waitFor();
assert.equal(state.chats[0].archived,true);
await p.click('[data-a=undoArchive]');
await p.locator('.archive-entry').waitFor({state:'detached'});
assert.equal(state.chats[0].archived,false);
assert.ok(state.chats[0].muted&&state.chats[0].folder==='Работа');
const finder=p.locator('aside .search input');
await finder.fill('@alexa');
await p.locator('.chats [data-a=byId]').waitFor();
assert.equal(searches,0);
await p.click('.chats [data-a=byId]');
await p.locator('.chats [data-a=found]').waitFor();
assert.equal(searches,1);
const resultKeys=scope=>p.locator(scope+' .person').evaluateAll(nodes=>nodes.map(el=>el.dataset.key).sort());
const targets=await resultKeys('.chats');
assert.deepEqual(targets,['ch-75e9ea2a-87ad-4ea6-92b0-cf9d65c6898a','m1-'+('a'.repeat(32))]);
await p.click('aside [data-a=new]');
await p.locator('#matches [data-a=found]').waitFor();
assert.deepEqual(await resultKeys('#matches'),targets);
await p.fill('#f-id','@other');
assert.equal((await resultKeys('#matches')).length,0);
await p.click('#matches [data-a=byId]');
await p.locator('#matches').getByText(/Каталог недоступен/).waitFor();
await p.fill('#f-id','Кира');
assert.deepEqual(await resultKeys('#matches'),['peer:a']);
await p.keyboard.press('Escape');
for(const id of personIds){
  await finder.fill(id);
  await p.click('.chats [data-a=found]');
  await p.locator('.destination-card').waitFor();
  assert.match(await p.locator('.destination-card').innerText(),/Пользователь/);
  assert.ok((await p.locator('.destination-card').innerText()).includes(id.slice(-12)));
  await p.click('.destination-card summary');
  assert.equal(await p.locator('.destination-card code').innerText(),id);
  await p.keyboard.press('Escape');
}
const invitation='nexora://join/'+personIds[0]+'/netroom:75e9ea2a-87ad-4ea6-92b0-cf9d65c6898a/75e9ea2a-87ad-4ea6-92b0-cf9d65c6898a#c.'+Buffer.from(duplicate).toString('base64url');
await finder.fill(invitation);
await p.click('.chats [data-a=joinLink]');
await p.locator('.destination-card').waitFor();
assert.match(await p.locator('.destination-card').innerText(),/Канал/);
await p.keyboard.press('Escape');
await finder.fill('msg1.example');
assert.match(await p.locator('.destinations').innerText(),/сетевой адрес/);
assert.equal(opens,0);
await finder.fill('');
await p.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async v=>{window.shared=v}}));
await p.click('aside [data-a=new]');
await p.click('#new-options [data-a=myId]');
await p.locator('.id-qr').waitFor();
assert.equal(await p.locator('dialog code').innerText(),state.me.id);
await p.click('[data-a=shareId]');
assert.deepEqual(await p.evaluate(()=>window.shared),{text:state.me.id,title:'Мой ID в Nexora'});
await p.keyboard.press('Escape');
const otherRow=p.locator('.chat[data-key="#saved"]');
await p.click('.chat[data-key="peer:a"]');
await otherRow.click({button:'right'});
assert.deepEqual(await p.locator('.context-actions>.row').evaluateAll(nodes=>nodes.map(el=>el.dataset.a)),['rowMute','rowPin','rowArchive','rowFolder']);
await p.click('[data-a=rowPin]');
await p.locator('.row-sheet').waitFor({state:'detached'});
assert.ok(state.chats[1].pinned&&!state.chats[0].pinned);
assert.equal(await p.getAttribute('.chat.selected','data-key'),'peer:a');
await otherRow.focus();await p.keyboard.press('Shift+F10');
await p.locator('.row-sheet').waitFor();
await p.click('[data-a=rowClear]');
assert.equal(await p.locator(':focus').innerText(),'Отмена');
assert.match(await p.locator('dialog .content').innerText(),/Другие копии/);
await p.keyboard.press('Escape');
await p.locator('.chat[data-key="peer:a"]').click({button:'right'});
await p.click('[data-a=rowDelete]');
assert.match(await p.locator('dialog .content').innerText(),/собеседника/);
await p.click('dialog .content [data-a=dismiss]');
assert.equal(state.chats.length,2);
await p.click('.folder-rail [data-key="Работа"]');
assert.equal(await p.locator('.chat').count(),1);
await p.click('#tabs [data-key=groups]');
await p.locator('[data-a=showAll]').waitFor();
await p.click('[data-a=showAll]');
await p.click('#tabs [data-key=unread]');
await p.click('.chat[data-key="peer:a"]');
assert.equal(await p.locator('#tabs .active').getAttribute('data-key'),'unread');
await p.click('.folder-rail [data-key=""]');
assert.equal(await p.locator('#tabs .active').getAttribute('data-key'),'all');
const split=p.locator('.splitter');
const column=p.locator('.workspace aside');
for(const [width,height] of [[740,600],[1120,710],[1440,900]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(()=>+document.querySelector('.splitter').getAttribute('aria-valuenow')===Math.round(Math.max(248,Math.min(362,innerWidth*.285))));
  const initial=(await column.boundingBox()).width;
  const grip=await split.boundingBox(),x=grip.x+grip.width/2;
  await p.mouse.move(x,154);await p.mouse.down();await p.mouse.move(x+24,154,{steps:5});await p.mouse.up();
  assert.ok((await column.boundingBox()).width>initial);
  const c=p.locator('.chat.selected');
  assert.equal(await c.getAttribute('data-key'),'peer:a');
  assert.equal(await c.locator('.chatline + .chatline i').innerText(),'120');
  assert.equal(await c.locator('.thread-name > svg').count(),0);
  assert.equal(await c.locator('.muted-mark').count(),1);
  assert.equal(await c.locator('small').innerText(),'Голосовое · 1:04');
  assert.ok(await c.evaluate(el=>{
    const name=el.querySelector('.thread-name').getBoundingClientRect();
    const time=el.querySelector('time').getBoundingClientRect();
    return name.width>0&&name.right<=time.left&&el.scrollWidth<=el.clientWidth;
  }));
  assert.equal(await p.locator('.folder-rail span').first().isVisible(),width>910);
  await split.dblclick();
  assert.equal((await column.boundingBox()).width,initial);
}
await p.setViewportSize({width:1160,height:728});
Object.assign(state.chats[0],{unread:0,name:'Кира',muted:false,last:''});
await p.reload();
await p.locator('.chat[data-key="peer:a"]').waitFor();
state.messages=[
  {id:'m1',from:'test',text:'one',files:[],at:10,sent:true,viewed:false},
  {id:'m2',from:'test',text:'two',files:[],at:11,sent:true,viewed:true},
  {id:'m3',from:'peer:a',text:'three',files:[],at:12,viewed:false}
];
await p.click('.chat[data-key="peer:a"]');
await p.locator('.bubble.out[data-post="m1"] [aria-label="Отправлено"]').waitFor();
await p.locator('.bubble.out[data-post="m2"] [aria-label="Прочитано"]').waitFor();
// Background status changes must preserve the sidebar, playback and keyboard focus.
const row=await p.locator('.chat[data-key="peer:a"]').elementHandle();
assert.equal(await p.locator('.bubble.arrived').count(),0);
const firstBubble=await p.locator('[data-post="m1"]').elementHandle();
 await firstBubble.evaluate(node=>{
  const text=node.querySelector(':scope > span').firstChild;
  const r=document.createRange();r.selectNodeContents(text);
  window.getSelection().removeAllRanges();window.getSelection().addRange(r);
 });
 state.messages[0].viewed=true;
await p.locator('[data-post="m1"] [aria-label="Прочитано"]').waitFor();
assert.equal(await row.evaluate(el=>el.isConnected),true);
 assert.equal(await firstBubble.evaluate(el=>el.isConnected&&window.getSelection().toString()),'one');
assert.equal(await p.locator('.bubble.arrived').count(),0);
state.messages.push({id:'m4',from:'test',text:'fresh',files:[],at:13,sent:true});
await p.locator('[data-post="m4"].arrived').waitFor();
assert.equal(await p.locator('.bubble.arrived').count(),1);

await p.locator('#message').evaluate(input=>{
  for(const text of ['one','two','three']){
    input.value=text;
    input.form.requestSubmit();
    if(input.value!==text||input.selectionStart!==0||input.selectionEnd!==text.length)
      throw Error('draft must stay selected until local save');
  }
  input.form.requestSubmit(); // A second submit before the save must not duplicate the last message.
  if(document.querySelector('#committing')?.textContent!=='Сохраняем · 3')throw Error('unexpected pending saves');
});
await p.waitForFunction(()=>document.querySelector('#committing')?.hidden&&document.querySelector('#message')?.value==='');
assert.deepEqual(burst,['one','two','three']);
assert.deepEqual([...new Set(views)],['m3']);
await p.click('[data-post="m3"] [data-a=post]');
await p.click('[data-a=reply]');
assert.match(await p.textContent('.reply-bar'),/three/);
assert.equal(await p.inputValue('#message'),'');
await p.click('[data-a=cancelReply]');
await p.fill('#message','');
await p.click('header [data-a=info]');
assert.equal(await p.locator('.profile-actions button').count(),4);
for(const width of [320,360,370,390,430]){
 await p.setViewportSize({width,height:730});
 const head=p.locator('.conversation>header');
 assert(await p.locator('.conversation').evaluate(root=>{
  const buttons=[...root.querySelectorAll('header button,#send-post button')].filter(el=>el.offsetWidth);
  return buttons.every(el=>el.offsetWidth>=48&&el.offsetHeight>=48)&&
   buttons.every((a,i)=>buttons.slice(i+1).every(b=>{
    const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
    return x.right<=y.left||x.left>=y.right||x.bottom<=y.top||x.top>=y.bottom;
   }));
 }));
 assert(await head.locator('[data-a=private]').isVisible());
 assert(!await head.locator('[data-a=videoCall]').isVisible());
 assert(!await head.locator('[data-a=find]').isVisible());
 assert(await head.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.querySelector('.details b').clientWidth>=100));
}
for(const width of [320,360,370,390,430]){
 await p.setViewportSize({width,height:730});
 const grid=await p.locator('.section-grid button').evaluateAll(nodes=>nodes.map(b=>[b.dataset.key,b.offsetLeft,b.offsetTop,b.scrollWidth<=b.clientWidth]));
 assert.deepEqual(grid.map(row=>row[0]),['image','video','voice','round','link','file']);
 assert.equal(new Set(grid.map(row=>row[1])).size,2);
 assert.equal(new Set(grid.map(row=>row[2])).size,3);
 assert(grid.every(row=>row[3]));
}
await p.setViewportSize({width:1120,height:710});
await p.click('[data-a=gallery][data-key=image]');
await p.locator('dialog .gallery').waitFor({state:'attached'});
await p.click('[data-a=return]');
await p.click('dialog [data-a=private]');
await p.click('[data-a=startLive][data-key="3"]');
await p.locator('#live-list p').waitFor();
assert.doesNotMatch(await p.locator('dialog').textContent(),/Кира|kira|peer:a/);
await p.click('dialog header [data-a=dismiss]');
assert.equal(await p.locator('body').getByText('ephemeral text').count(),0);
await p.click('[data-a=pack]');
await p.click('[data-a=pack][data-key="pop"]');
await p.locator('[data-a=sticker][data-key="pop-0"]').waitFor();
assert.equal(await p.locator('[data-a=sticker]').count(),15);
await p.locator('[data-a=sticker]').first().click();
await p.locator('[data-a=sendSticker]').waitFor();
await p.click('dialog [data-a=pack]');
await p.locator('[data-a=sticker][data-key="pop-0"]').waitFor();
assert.equal(stickerTab,'pop');
await p.click('[data-a=packMine]');
await p.locator('#pack-name').waitFor();
await p.keyboard.press('Escape');
// Verify tap, hold/release, lock, cancellation, draft retention and inline playback.
await p.fill('#message','неотправленный текст');
const quick=p.locator('[data-quick]');
assert.equal(await quick.isVisible(),false);
await p.fill('#message','');
const hold=async(lock=false)=>{
  const {x,y,width,height}=await quick.boundingBox();
  await p.mouse.move(x+width/2,y+height/2);await p.mouse.down();
  await p.locator('.quick.recording').waitFor();
  if(lock)await p.mouse.move(x+width/2,y-90,{steps:6});
  await p.waitForTimeout(1000);
  await p.mouse.up();
};
await hold();
await p.locator('.voice .inline-play').waitFor();
assert.equal(uploads[0].kind,'voice');
assert.equal(await p.inputValue('#message'),'');
await p.click('.voice .inline-play');
await p.locator('.voice.playing').waitFor();
await quick.click();assert.equal(await quick.getAttribute('aria-pressed'),'true');
await hold(true);assert.equal(uploads.length,1);
await p.click('[aria-label="Остановить и проверить"]');
await p.locator('[data-a=playDraft]').waitFor();
assert.equal(uploads.length,1);
await p.click('[data-a=discardDraft]');
await hold(true);
await p.click('[aria-label="Остановить и проверить"]');
await p.click('[data-op=media] button[type=submit]');
await p.locator('.display-media.round .inline-play').waitFor();
assert.equal(uploads[1].kind,'round');
await p.click('.display-media.round .inline-play');
await p.waitForFunction(()=>document.querySelector('.round video')?.videoWidth>0);
await hold(true);
await p.click('[aria-label="Отменить запись"]');
assert.equal(uploads.length,2);
assert.equal(await p.locator('.save-media').count(),0);
await p.click('[data-a=videoCall]');
  await p.click('[data-a=startVideo]');
  await p.waitForFunction(()=>document.querySelector('.call-window [role=status]')?.textContent.includes('Ждём ответа'));
  assert.equal(await p.locator('.call-window time').count(),0);
  assert.equal(await p.locator('.hangup').textContent(),'Отменить');
  live.phase='live';
await p.waitForFunction(()=>document.querySelector('.call-window .remote-frame')?.naturalWidth>0,null,{timeout:12000});
// The first video frame may arrive before the first microphone packet.
const until=Date.now()+6000;
while((!types.has(1)||!types.has(2))&&Date.now()<until)
  await p.waitForTimeout(50);
await p.click('.hangup');
await p.setViewportSize({width:370,height:780});
await p.emulateMedia({reducedMotion:'reduce'});
await p.click('header [data-a=info]');
assert.equal(await p.locator('dialog').evaluate(el=>getComputedStyle(el).animationName),'none');
assert(await p.locator('.profile-actions').evaluate(el=>el.scrollWidth<=el.clientWidth));
await p.click('.profile-actions [data-a=dismiss]');
await p.click('header [data-a=back]');
const touchChat=p.locator('.chat[data-key="peer:a"]');
await touchChat.dispatchEvent('pointerdown',{pointerId:8,pointerType:'touch',isPrimary:true,clientX:160,clientY:460});
await p.locator('.chats').dispatchEvent('scroll');
await p.waitForTimeout(510);
assert.equal(await p.locator('.row-sheet').count(),0);
await touchChat.dispatchEvent('pointerdown',{pointerId:9,pointerType:'touch',isPrimary:true,clientX:160,clientY:716});
await p.locator('.row-sheet').waitFor();
const bounds=await p.locator('.row-sheet').boundingBox();
assert.ok(bounds.y>=0&&Math.abs(bounds.y+bounds.height-780)<2);
await p.keyboard.press('Escape');
await touchChat.click();
const size=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
assert.equal(size[0],size[1]);
await p.setViewportSize({width:1160,height:728});
await p.click('[data-a=settings]');
await p.click('[data-a=security]');
await p.click('[data-a=idleLimit]');
await p.click('[data-a=chooseIdle][data-key="5"]');
await p.locator('[data-a=idleLimit]').waitFor();
assert.equal(state.lockMinutes,5);
await p.keyboard.press('Escape');
state.chats[0].mention=true;
await p.locator('.chat.selected [aria-label="Вас упомянули"]').waitFor();
await p.fill('#message','draft for first account');
await p.locator('.chat.selected .draft').filter({hasText:'draft for first account'}).waitFor();
state.hidePreview=true;
await p.waitForFunction(()=>document.querySelector('.chat.selected .draft')?.textContent==='Черновик');
state.hidePreview=false;
state.chats[0].mention=false;
await p.click('.chat[data-key="#saved"]');
await p.fill('#message','other draft');
await p.click('.chat[data-key="peer:a"]');
assert.equal(await p.inputValue('#message'),'draft for first account');
await p.click('[data-a=settings]');
await p.click('[data-a=lockDevice]');
await loginForm.waitFor();
assert.equal(await p.locator('#message').count(),0);
assert.ok(!(await p.innerText('body')).includes('draft for first account'));
assert.equal(await p.inputValue('#f-login'),'test');
await p.fill('#f-password','only-test-fixture');
await loginForm.evaluate(form=>form.requestSubmit());
await p.locator('#message').waitFor();
assert.equal(await p.inputValue('#message'),'draft for first account');
await p.click('[data-a=settings]');
await p.click('[data-a=switchAccount]');
await loginForm.waitFor();
state.me={login:'other',id:'fixture-two',name:'Ирина'};
await p.fill('#f-login','other');
await p.fill('#f-password','only-test-fixture');
await loginForm.evaluate(form=>form.requestSubmit());
await p.click('.chat[data-key="peer:a"]');
assert.equal(await p.inputValue('#message'),'');
await p.fill('#message','draft for another person');
await p.click('[data-a=settings]');
await p.click('[data-a=switchAccount]');
await loginForm.waitFor();
state.me={login:'test',id:'m1-'+('e'.repeat(32)),name:'Олег'};
await p.fill('#f-login','test');
await p.fill('#f-password','only-test-fixture');
await loginForm.evaluate(form=>form.requestSubmit());
await p.click('.chat[data-key="peer:a"]');
assert.equal(await p.inputValue('#message'),'draft for first account');
await p.locator('form[data-op=send]').evaluate(form=>form.requestSubmit());
await p.locator('.chat.selected .draft').waitFor({state:'detached'});
await p.click('.chat[data-key="#saved"]');
assert.equal(await p.inputValue('#message'),'other draft');
await p.click('[data-a=settings]');
await p.click('[data-a=logout]');
await p.click('[data-a=confirmLogout]');
await p.locator('form[data-op=start]').waitFor();
console.log({types:[...types],size,bad,faults});
assert.equal(bad.length+faults.length,0);assert(types.has(1)&&types.has(2));
}finally{await browser.close()}
})().catch(err=>{console.error(err.stack||err.message);process.exitCode=1});
