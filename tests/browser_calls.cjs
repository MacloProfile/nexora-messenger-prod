// No external website or real device. Test the shipped UI with mocked loopback API responses.
const {chromium}=require('playwright-core'),fs=require('fs'), assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
const p=await browser.newPage({viewport:{width:1160,height:728}});
p.setDefaultTimeout(6000);
const faults=[], bad=[], types=new Set();
let live=null,privateLive=null;
const burst=[],views=[],uploads=[];
let chunks=[];
const read=file=>fs.readFileSync('apps/web/ui/'+file,'utf8');
const state={me:{login:'test',name:'Олег'},light:false,mode:2,nearby:'off',backgroundRadio:true,routing:{count:0},calls:{enabled:false,live:null},paths:[[],[],[],[]],chats:[{key:'peer:a',name:'Кира',peer:{login:'kira'},unread:0},{key:'#saved',name:'Избранное',unread:0}],contacts:[],messages:[],pins:[],more:false};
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
  if(op==='volunteer')state.forwarding=req.postDataJSON().bind;
  if(op==='call_start')live={phase:'live',peer:key,video,id:'fake'};
  if(op==='nearby')state.nearby=req.postDataJSON().enabled?(req.postDataJSON().background?'background':'active'):'off';
  if(op==='read')views.push(...req.postDataJSON().ids);
  if(op==='send'){
    await new Promise(resolve=>setTimeout(resolve,150));
    burst.push(req.postDataJSON().text);
  }
  if(op==='private_chat')privateLive={id:'ephemeral',phase:'live',route:req.postDataJSON().route,lines:[[false,'ephemeral text']]};
  if(op==='private_state')return r.fulfill({json:privateLive||{}});
  if(op==='call_stop'){live=null;privateLive=null}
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
  if(op==='stickers')return r.fulfill({json:{packs:{}}});
  if(op==='call_media'&&data)types.add(Buffer.from(data,'base64')[0]);
  return r.fulfill({json:({preference:{},prepare:{ticket:'local'},login:{token:'local'},state:{...state,calls:{enabled:true,live}},call_start:{id:'fake'},call_media:{data}})[op]||{}})
 }
 if(!['index.html','app.js','media.js','app.css','media.css','mark.svg'].includes(file))return r.fulfill({status:404});
 return r.fulfill({contentType:({'html':'text/html','js':'text/javascript','css':'text/css','svg':'image/svg+xml'})[file.split('.')[1]]+'; charset=utf-8',body:(file==='app.js'?read('calls.js')+'\n':'')+read(file)})
});
await p.goto('http://127.0.0.1:5910/');
assert.equal(await p.locator('input:checked').inputValue(),'2');
await p.locator('form[data-op=welcome]').evaluate(form=>form.requestSubmit());
assert.equal(await p.isChecked('#allow-nearby'),true);
assert.equal(await p.locator('#accept-terms').count(),0);
await p.click('[data-a=register]');
assert.equal(await p.locator('#accept-terms').count(),0);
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
await p.locator('form[data-op=login]').evaluate(form=>form.requestSubmit());
await p.click('#account [data-a=noForward]');
await p.locator('dialog [data-a=volunteer]').waitFor();
assert.equal(state.forwarding,'');
await p.click('dialog [data-a=volunteer]');
assert.equal(await p.inputValue('#f-bind'),'');
await p.locator('form[data-op=volunteer]').evaluate(form=>form.requestSubmit());
await p.locator('#account [data-a=noForward]').waitFor();
assert.equal(state.forwarding,'auto');
await p.click('#account [data-a=noForward]');
await p.locator('dialog [data-a=volunteer]').waitFor();
await p.keyboard.press('Escape');
await p.click('[data-a=settings]');
await p.click('[data-a=nearby]');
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
await p.click('[data-a=routing]');
await p.locator('#f-neighbor').waitFor();
await p.keyboard.press('Escape');
await p.click('.chat[data-key="peer:a"]');
await p.reload();
await p.locator('.chat[data-key="peer:a"]').waitFor();
state.messages=[
  {id:'m1',from:'test',text:'one',files:[],at:10,sent:true,viewed:false},
  {id:'m2',from:'test',text:'two',files:[],at:11,sent:true,viewed:true},
  {id:'m3',from:'peer:a',text:'three',files:[],at:12,viewed:false}
];
await p.click('.chat[data-key="peer:a"]');
await p.locator('.bubble.out [aria-label="Отправлено"]').waitFor();
await p.locator('.bubble.out [aria-label="Просмотрено"]').waitFor();
// Background status changes must preserve the sidebar, playback and keyboard focus.
const row=await p.locator('.chat[data-key="peer:a"]').elementHandle();
assert.equal(await p.locator('.bubble.arrived').count(),0);
state.messages[0].viewed=true;
await p.locator('[data-post="m1"] [aria-label="Просмотрено"]').waitFor();
assert.equal(await row.evaluate(el=>el.isConnected),true);
assert.equal(await p.locator('.bubble.arrived').count(),0);
state.messages.push({id:'m4',from:'test',text:'fresh',files:[],at:13,sent:true});
await p.locator('[data-post="m4"].arrived').waitFor();
assert.equal(await p.locator('.bubble.arrived').count(),1);

await p.locator('#message').evaluate(input=>{
  for(const text of ['one','two','three']){
    input.value=text;
    input.form.requestSubmit();
    if(input.value)throw Error('composer blocked');
  }
});
await p.waitForTimeout(1000);
assert.deepEqual(burst,['one','two','three']);
assert.deepEqual([...new Set(views)],['m3']);
await p.click('[data-post="m3"] [data-a=post]');
await p.click('[data-a=reply]');
assert.match(await p.inputValue('#message'),/three/);
await p.fill('#message','');
await p.click('header [data-a=info]');
assert.equal(await p.locator('.profile-actions button').count(),4);
await p.click('[data-a=gallery]');
await p.locator('dialog .gallery').waitFor({state:'attached'});
await p.click('[data-a=return]');
await p.click('[data-a=private]');
await p.click('[data-a=startLive][data-key="3"]');
await p.locator('#live-list p').waitFor();
assert.doesNotMatch(await p.locator('dialog').textContent(),/Кира|kira|peer:a/);
await p.click('dialog header [data-a=dismiss]');
assert.equal(await p.locator('body').getByText('ephemeral text').count(),0);
await p.click('[data-a=pack]');
await p.click('[data-a=pack][data-key="pop"]');
assert.equal(await p.locator('[data-a=sticker]').count(),15);
await p.click('[data-a=packMine]');
await p.locator('#pack-name').waitFor();
await p.keyboard.press('Escape');
// Verify tap, hold/release, lock, cancellation, draft retention and inline playback.
await p.fill('#message','неотправленный текст');
const quick=p.locator('[data-quick]');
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
assert.equal(await p.inputValue('#message'),'неотправленный текст');
await p.click('.voice .inline-play');
await p.locator('.voice.playing').waitFor();
await quick.click();assert.equal(await quick.getAttribute('aria-pressed'),'true');
await hold(true);assert.equal(uploads.length,1);
await p.click('[aria-label="Отправить запись"]');
await p.locator('.display-media.round .inline-play').waitFor();
assert.equal(uploads[1].kind,'round');
await p.click('.display-media.round .inline-play');
await p.waitForFunction(()=>document.querySelector('.round video')?.videoWidth>0);
await hold(true);
await p.click('[aria-label="Отменить запись"]');
assert.equal(uploads.length,2);
assert.equal(await p.locator('.save-media').count(),0);
await p.click('[data-a=videoCall]');
await p.waitForFunction(()=>document.querySelector('.call-window img')?.naturalWidth>0,null,{timeout:12000});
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
const size=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
assert.equal(size[0],size[1]);
console.log({types:[...types],size,bad,faults});
assert.equal(bad.length+faults.length,0);assert(types.has(1)&&types.has(2));
}finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
