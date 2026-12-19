// No external website or real device. Test the shipped UI with mocked loopback API responses.
const {chromium}=require('playwright-core'),fs=require('fs'), assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
const p=await browser.newPage({viewport:{width:1160,height:728}});
p.setDefaultTimeout(6000);
const faults=[], bad=[], types=new Set();
let live=null;
const burst=[],views=[];
const read=file=>fs.readFileSync('apps/web/ui/'+file,'utf8');
const state={me:{login:'test',name:'Олег'},light:false,mode:2,nearby:'off',backgroundRadio:true,routing:{count:0},calls:{enabled:false,live:null},paths:[[],[],[],[]],chats:[{key:'peer:a',name:'Кира',peer:{login:'kira'},unread:0},{key:'#saved',name:'Избранное',unread:0}],contacts:[],messages:[],pins:[],more:false};
p.on('pageerror',e=>faults.push(e.message));
await p.route('**/*',async r=>{
 const req=r.request(),url=new URL(req.url());
 if(url.origin!=='http://127.0.0.1:5910'){bad.push(url.origin);return r.abort()}
 const file=url.pathname.slice(1)||'index.html';
 if(file==='terms')return r.fulfill({contentType:'text/plain; charset=utf-8',body:fs.readFileSync('release/public/TERMS.ru.md','utf8')});
 if(file==='api'){
  const {op,data,video,key}=req.postDataJSON();
  if(op==='login')assert.equal(req.headers()['x-messenger-terms'],'2026-12-18.6');
  if(op==='volunteer')state.forwarding=req.postDataJSON().bind;
  if(op==='call_start')live={phase:'live',peer:key,video,id:'fake'};
  if(op==='nearby')state.nearby=req.postDataJSON().enabled?(req.postDataJSON().background?'background':'active'):'off';
  if(op==='read')views.push(...req.postDataJSON().ids);
  if(op==='send'){
    await new Promise(resolve=>setTimeout(resolve,150));
    burst.push(req.postDataJSON().text);
  }
  if(op==='call_stop')live=null;
  if(op==='call_media'&&data)types.add(Buffer.from(data,'base64')[0]);
  return r.fulfill({json:({preference:{},prepare:{ticket:'local'},login:{token:'local'},state:{...state,calls:{enabled:true,live}},call_start:{id:'fake'},call_media:{data}})[op]||{}})
 }
 if(!['index.html','app.js','media.js','app.css','media.css','mark.svg'].includes(file))return r.fulfill({status:404});
 return r.fulfill({contentType:({'html':'text/html','js':'text/javascript','css':'text/css','svg':'image/svg+xml'})[file.split('.')[1]]+'; charset=utf-8',body:(file==='app.js'?read('calls.js')+'\n':'')+read(file)})
});
await p.goto('http://127.0.0.1:5910/');
assert.equal(await p.locator('input:checked').inputValue(),'2');
await p.locator('form[data-op=welcome]').evaluate(form=>form.requestSubmit());
for(const screen of ['login','register']){
  if(screen==='register')await p.click('[data-a=register]');
  assert.equal(await p.isChecked('#allow-nearby'),true);
  assert.equal(await p.isChecked('#accept-terms'),false);
  assert.equal(await p.locator('#accept-terms').evaluate(el=>el.checkValidity()),false);
  await p.fill('#f-login','local');
  await p.click('[data-a=terms]');
  await p.locator('dialog h3',{hasText:'Конфиденциальность'}).waitFor();
  await p.locator('dialog h3',{hasText:'Поиск соседей в локальной сети'}).waitFor();
  assert.equal(await p.locator('dialog [data-a=return]').count(),0);
  await p.click('[data-a=dismiss]');
  assert.equal(await p.inputValue('#f-login'),'local');
}
await p.click('[data-a=login]');
await p.check('#accept-terms');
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
await p.click('[data-a=videoCall]');
await p.waitForFunction(()=>document.querySelector('.call-window img')?.naturalWidth>0,null,{timeout:12000});
// The first video frame may arrive before the first microphone packet.
const until=Date.now()+6000;
while((!types.has(1)||!types.has(2))&&Date.now()<until)
  await p.waitForTimeout(50);
await p.click('.hangup');
await p.setViewportSize({width:370,height:780});
const size=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
console.log({types:[...types],size,bad,faults});
assert.equal(bad.length+faults.length,0);assert(types.has(1)&&types.has(2));
}finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
