// Exercise the shared UI code with a synthetic loopback API, without a profile or network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { createContext, runInContext } from 'node:vm';

const source = name => readFileSync(new URL('../apps/web/ui/' + name, import.meta.url), 'utf8');
const scripts = [source('media.js'), 'const guide='+source('../../site/guide.json')+';\nconst labels='+source('labels.json')+';\n'+source('calls.js') + '\n' + source('app.js')];

async function start(api, android = false, light = false) {
  const handlers = {};
  const events = { addEventListener(name,fn) { handlers[name]=fn; } };
  const root = {};
  const body = { hasAttribute: () => false, classList: { contains: () => light } };
  const context = createContext({
    document: { ...events, body, querySelector: q => q === '#app' ? root : events },
    window: events, location: { hash: android ? '#device=' + '0'.repeat(64) : '' },
    history: { replaceState() {} }, setInterval() {}, AbortSignal, TextEncoder,
    fetch: async (url, opts) => {
      assert.equal(url, '/api');
      const request = JSON.parse(opts.body);
      api.calls.push(request);
      return { json: async () => api.reply(request) };
    },
  });
  for (const script of scripts) runInContext(script, context);
  await setImmediate();
  return {
    run: code => runInContext(code,context),
    html: () => root.innerHTML,
    hide: () => handlers.blur(),
    issue: key => context.signed({secret:key,token:'fixture'}),
    warning: context.routeWarning,
    sharing: context.initialSharing,
    status: context.sharingStatus,
    click: name => context.action(name, { dataset: {} }),
    input: (id,value) => handlers.input({ target: { id,value,matches:()=>false } }),
    submit: (op,values) => context.submit(op,Object.entries(values)),
    tag: context.profileTagField,
    save: mode => context.submit('welcome', [['mode', String(mode)]]),
  };
}

for (const android of [false, true]) {
  test((android ? 'Device' : 'Web') + ' starts directly and restores Tor before login', async () => {
    let mode = null;
    const api = {
      calls: [],
      reply(req) {
        switch (req.op) {
          case 'resume': return { accounts: [] };
          case 'preference': return { mode };
          case 'save_preference': mode = req.mode; return {};
          case 'prepare': return { ticket: 'synthetic' };
          default: throw Error(req.op);
        }
      },
    };
    const first = await start(api, android);
    assert.match(first.html(), />Войти<.*>Создать аккаунт<.*Подключение через Nexora · Изменить/s);
    assert.deepEqual(api.calls.map(r => r.op), android ? ['resume', 'preference'] : ['preference']);
    await first.click('beginRegister');
    assert.match(first.html(), /data-op="register"/);
    assert.deepEqual(api.calls.at(-1), { op: 'prepare', mode: 2 });
    await first.click('changeMode');
    await first.click('cancelMode');
    assert.match(first.html(), /data-op="register"/);
    await first.click('changeMode');
    await first.save(4);
    assert.match(first.html(), /data-op="register"/);
    assert.deepEqual(api.calls.at(-1), { op: 'prepare', mode: 4 });
    assert.doesNotMatch(first.html(), /allow-nearby/);
    const clean = await start(api, android);
    await clean.click('changeMode');
    await clean.save(4);
    assert.equal(mode, 4);
    const next = await start(api, android, true);
    assert.match(next.html(), /Nexora \+ Tor · Изменить/);
    await next.click('changeMode');
    assert.match(next.html(), /value="4" required checked/);
    await next.click('cancelMode');
    await next.click('beginLogin');
    assert.deepEqual(api.calls.at(-1), { op: 'prepare', mode: 4 });
    assert.match(next.html(), /data-op="login"/);
    assert.doesNotMatch(next.html(), /allow-nearby/);
  });
}

test('failed preference read or write never enables a default route', async () => {
  const api = { calls: [], reply: () => ({ error: 'unavailable' }) };
  const screen = await start(api);
  assert.match(screen.html(), /Не удалось прочитать маршрут/);
  assert.doesNotMatch(screen.html(), /required checked|beginLogin|beginRegister/);
  await assert.rejects(screen.save(4), /unavailable/);
  assert.deepEqual(api.calls.map(r => r.op), ['preference', 'save_preference']);
});

for (const android of [false, true]) {
  test((android ? 'Device' : 'Web') + ' explains exposure and only retries the selected path', async () => {
    const api = { calls: [], reply: req => req.op === 'preference' ? { mode: 4 } : {} };
    const screen = await start(api, android);
    await screen.click('changeMode');
    assert.match(screen.html(), /Входной шлюз видит IP подключения/);
    assert.match(screen.html(), /Tor работает после шлюза/);
    assert.match(screen.html(), /может занять больше времени/);
    assert.match(screen.html(), /<details[^>]*><summary>Как это работает/);
    assert.match(screen.html(), /шлюз Nexora → Tor → сервер/);
    assert.match(screen.warning(4, true), /через Tor недоступен.*Повторить.*Изменить подключение/s);
    assert.doesNotMatch(screen.warning(2, true), /Tor/);
    assert.equal(screen.warning(4, false), '');
    await screen.click('retryRoute');
    assert.deepEqual(api.calls.at(-1), { op: 'retry_route' });
    assert.ok(!api.calls.some(r => ['route','save_preference','login'].includes(r.op)));
  });
}

for (const android of [false, true]) {
  test((android ? 'Device' : 'Web') + ' sharing is optional, foreground only, and reports live state', async () => {
    const api = { calls: [], reply: req => req.op === 'preference' ? { mode: 2 } : { ticket: 'fixture' } };
    const screen = await start(api, android);
    await screen.click('beginLogin');
    assert.match(screen.html(), /id="allow-nearby" checked/);
    assert.match(screen.html(), android ? /Фоновая работа включается отдельно/ : /передавать сообщения по локальной сети/);
    assert.match(screen.html(), /трафик/);
    const normal = { mode: 2, nearby: 'off' };
    assert.equal(screen.sharing(normal, false), null);
    assert.equal(screen.sharing({ mode: 4 }, true), null);
    assert.equal(screen.sharing({ mode: 2, proxy: {} }, true), null);
    assert.match(screen.status({ mode: 2, proxy: {} }), /личного прокси/);
    const plan = screen.sharing(normal, true);
    assert.equal(plan.op, android ? 'nearby' : 'volunteer');
    if (android) {
      assert.equal(plan.fields.background, false);
      assert.match(screen.status({ mode: 2, nearby: 'paused' }), /Пауза/);
      assert.match(screen.status({ mode: 2, nearby: 'failed' }), /Нет доступа/);
    } else {
      assert.match(screen.status(normal), /выключена/);
      assert.match(screen.status({ mode: 2, forwarding: 'auto' }), /включена/);
    }
    assert.ok(!api.calls.some(r => ['nearby','volunteer'].includes(r.op)));
  });
}

for (const android of [false, true]) {
  test((android ? 'Device' : 'Web') + ' login keeps field labels and offers one primary action', async () => {
    const screen = await start({ calls: [], reply: req => req.op === 'preference' ? { mode: 2 } : { ticket: 'fixture' } }, android);
    await screen.click('beginLogin');
    const html = screen.html();
    assert.match(html, /<h2>Вход в Nexora<.*<label for="f-login">Логин<.*<input id="f-login"/s);
    assert.match(html, /<label for="f-password">Пароль<.*<input id="f-password"/s);
    assert.equal(html.match(/type="submit"/g)?.length, 1);
    assert.match(html,android?/Nexora для Android · Профиль на этом устройстве/:/Nexora Web · Профиль на компьютере/);
 assert.match(html, /<details class="storage-info"><summary>Где хранятся данные/);
    assert.doesNotMatch(html, /id="accept-terms"/);
    await screen.click('forgot');
    assert.match(screen.html(), /data-op="forgot"/);
  });
}

for (const android of [false, true]) {
  test((android ? 'Device' : 'Web') + ' name survives Back, tag is optional and separate', async () => {
    const screen = await start({ calls: [], reply: req => req.op === 'preference' ? { mode: 2 } : { ticket: 'fixture' } }, android);
    await screen.click('beginRegister');
    assert.match(screen.html(), /Данные для входа.*Логин нужен для входа.*отправьте другу свой ID/s);
    const credentials = { login: 'test_user', password: 'a'.repeat(12) };
    await screen.submit('register', credentials);
    assert.match(screen.html(), /Имя в чатах.*Имя видят собеседники.*Публичный тег нужен для поиска/s);
    assert.doesNotMatch(screen.html(), /name="tag"/);
    screen.input('f-name','Маша & Оля');
    await screen.click('register');
    assert.doesNotMatch(screen.html(), /aaaaaaaaaaaa/);
    await screen.submit('register', credentials);
    assert.match(screen.html(), /value="Маша &amp; Оля"/);
    assert.doesNotMatch(screen.tag({ catalog:false }), /<input/);
    assert.match(screen.tag({ catalog:true }), /name="tag".*data-optional/);
    assert.doesNotMatch(screen.tag({ catalog:true }), /required/);
  });
}

for(const android of [false,true]){
  test((android?'Device':'Web')+' recovery checks locally and offers both password paths',async()=>{
    let present=false;
    const api={calls:[],reply:req=>{
      if(req.op==='preference')return {mode:2};
      if(req.op==='prepare')return {ticket:'fixture'};
      if(req.op==='remind')return present?{login:'example_user'}:{error:'Проверьте ключ профиля или попробуйте на устройстве, где он был создан.'};
      return {};
    }};
    const screen=await start(api,android);
    const input={secret:'x'.repeat(16)};
    await screen.click('beginLogin');
    assert.match(screen.html(),/Восстановить доступ/);
    await screen.click('forgot');
    assert.match(screen.html(),/на этом устройстве.*не возвращает историю.*исходном устройстве/s);
    await assert.rejects(screen.submit('forgot',input),/Проверьте ключ профиля/);
    assert.ok(!api.calls.some(r=>r.op==='reset'));
    present=true;
    await screen.submit('forgot',input);
    assert.match(screen.html(),/example_user.*Задать новый пароль.*Войти с прежним паролем/s);
    assert.ok(!screen.html().includes(input.secret));
    await screen.click('login');
    assert.match(screen.html(),/value="example_user"/);
    await screen.click('forgot');
    await screen.submit('forgot',input);
    await screen.submit('recovered',{});
    assert.match(screen.html(),/data-op="reset"/);
    assert.ok(!screen.html().includes(input.secret));
    assert.ok(!api.calls.some(r=>r.op==='reset'));
  });
}

for(const android of [false,true]){
  test('Profile key requires fresh confirmation after blur or a delayed response '+android,async()=>{
    const sample='fixture-only-visible';
    let resolve;
    const api={calls:[],reply:req=>req.op==='secret'?
      (req.password==='wait'?new Promise(r=>resolve=r):req.password==='check'?{secret:sample}:{error:'Отказ'}):{mode:2}};
    const s=await start(api,android);
    await s.issue(sample);
    assert.ok(s.html().includes(sample)&&s.html().includes('собеседникам или поддержке'));
    await s.click('hideKey');
    assert.ok(!s.html().includes(sample));
    await assert.rejects(s.submit('issuedLocked',{password:'bad'}),/Отказ/);
    assert.ok(!s.html().includes(sample));
    await s.submit('issuedLocked',{password:'check'});
    assert.ok(s.html().includes(sample));
    s.hide();
    assert.ok(!s.html().includes(sample));
    const reply=s.submit('issuedLocked',{password:'wait'});
    await setImmediate();
    s.hide();
    resolve({secret:sample});
    await reply;
    assert.ok(!s.html().includes(sample));
  });
}

const sampleId='m1-'+'3'.repeat(32);
async function workspace(android=false){
  const app=await start({calls:[],reply:req=>req.op==='resume'?{accounts:[]}:{}},android);
  app.run("data={me:{id:'"+sampleId+"',name:'Аня',login:'anya'},contacts:[],chats:[]};globalThis.result=[];panel=(...args)=>result.push(args);toast=()=>{};globalThis.navigator={clipboard:{writeText:s=>result.push(s)},share:async v=>result.push(v)}");
  return app;
}
test('Public QR, share, cancel, account change and Android intent',async()=>{
  const app=await workspace();
  app.run("request=async op=>op==='my_id'?{id:data.me.id,qr:[[true,false],[false,true]]}:{}");
  await app.click('myId');
  assert.match(app.run("result[0][1]"),/M1 1h1v1h-1Z/);
  assert.ok(app.run("result[0][1]").includes(sampleId));
  await app.click('shareId');
  assert.deepEqual(JSON.parse(app.run("JSON.stringify(result[1])")),{title:'Мой ID в Nexora',text:sampleId});
  app.run("navigator.share=async()=>{throw {name:'AbortError'}}");
  await app.click('shareId');
  assert.equal(app.run("result.length"),2);
  app.run("navigator.share=null");
  await app.click('shareId');
  assert.equal(app.run("result[2]"),sampleId);
  app.run("request=async()=>{epoch++;return {id:data.me.id,qr:[]}}");
  await app.click('myId');
  assert.equal(app.run("result.length"),3);
  const mobile=await workspace(true);
  await mobile.click('shareId');
  assert.equal(mobile.run("location.href"),'nexora-share://id/'+sampleId);
  mobile.run("location.href='';data.me.id='invalid'");
  await mobile.click('shareId');
  assert.equal(mobile.run("location.href"),'');
});

test('History search handles older pages, dates, types, tombstones and stable selection',async()=>{
  const app=await workspace();
  const result=app.run(`(()=>{
    const items=Array.from({length:201},(_,i)=>({id:String(i),text:i===1||i===200?'Книга':'нет',at:1700000000+i,files:[]}));
    items[1].files=[{name:'Лекция.webm',kind:'voice'}];
    items[2].deleted=true;items[3].expires=1;items[5].reaction=true;
    const valid=liveHistory(items,2000);
    const all=historyHits(valid,'КНИГА','','');
    return [historyHits(valid.slice(-50),'лекция','','voice'),historyHits(valid,'лекция',dateKey(items[1].at),'voice'),historyHits(valid,'лекция','1900-01-01','voice'),all,pickHit(all,'200',-1),pickHit(all,'200',1),valid.length];
  })()`);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),[[],['1'],[],['1','200'],'1','1',198]);
});

for(const android of [true,false])test('typing contact names and complete addresses stays local on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  app.run("globalThis.sent=[];request=async op=>sent.push(op);data.contacts=[{key:'a',name:'Алексей'}]");
  for(const term of ['Алексей','@alexa','m1-'+'f'.repeat(32)]){
    for(let i=1;i<=term.length;i++)app.run('destinations('+JSON.stringify(term.slice(0,i))+')');
  }
  assert.match(app.run("destinations('Алек')"),/data-a="select" data-key="a"/);
  assert.match(app.run("destinations('@alexa')"),/data-a="byId"/);
  assert.match(app.run("destinations('m1-'+'f'.repeat(32))"),/data-a="found"/);
  assert.equal(app.run('sent.length'),0);
});

for(const android of [true,false])test('cancelled search cannot open a late contact on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  app.run(`
    const pendingResult=Promise.withResolvers(),contactPolling=Promise.withResolvers();
    const statusNode={},actionsNode={},opened=[],operations=[];
    const card={isConnected:true,querySelector:q=>q==='[data-lookup-status]'?statusNode:actionsNode};
    const button={dataset:{},closest:()=>card,disabled:false};
    verifiedDestination={epoch,kind:'Пользователь',id:'m1-'+'a'.repeat(32),panel:card};
    request=async(op,body)=>{
      operations.push(op);
      if(op==='begin_contact')return {ticket:'one'};
      if(op==='poll_contact'){contactPolling.resolve();return pendingResult.promise}
      return {};
    };
    select=key=>opened.push(key);
    globalThis.setTimeout=(fn,ms)=>{if(ms<=200)fn();return 1};globalThis.clearTimeout=()=>{};
    const task=action('confirmDestination',button);
  `);
  await app.run('contactPolling.promise');
  assert.equal(app.run('statusNode.textContent'),'Ищем контакт…');
  await app.run("action('confirmDestination',button)");
  app.run("cancelLookup(verifiedDestination);verifiedDestination=null;pendingResult.resolve({key:'peer:late'})");
  await app.run('task');
  assert.equal(app.run('operations.join()'),'begin_contact,poll_contact,cancel_contact');
  assert.equal(app.run('opened.length'),0);
});

test('English accessible receipt names include the failure time and offline state',async()=>{
  const app=await workspace();
  app.run('data.language=1');
  for(const [state,prefix] of [[{},'Waiting for network'],[{queued:true},'Queued on server'],
    [{queueExpired:true},'Queue expired'],[{lastFailure:1234567890},'Not sent · '],
    [{restored:true},'Restored'],[{viewed:true},'Read'],[{delivered:true},'Delivered']]){
    const html=app.run('receipt('+JSON.stringify({id:'m',...state})+')');
    assert.ok(html.includes('aria-label="'+prefix),prefix);
    assert.ok(html.includes('title="'+prefix),prefix);
  }
});

for(const android of [true,false])test('notice selection requires a live session and matching ticket on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  app.run(`
    token=String(epoch+1);page='chats';data.chats=[{key:'peer:a',unread:1}];
    const visits=[],queries=[];
    select=async key=>visits.push(key);
    request=async(op,body)=>{queries.push(op);return {key:body.ticket==='123'?'peer:a':null}};
  `);
  await app.run("window.nexoraNotice('123')");
  assert.equal(app.run('visits.length'),android?1:0);
  await app.run("window.nexoraNotice('bad')");
  await app.run("window.nexoraNotice('456')");
  app.run("request=async()=>{epoch++;return {key:'peer:a'}}");
  await app.run("window.nexoraNotice('123')");
  app.run("token=''");
  await app.run("window.nexoraNotice('123')");
  assert.equal(app.run('visits.length'),android?1:0);
  assert.equal(app.run('queries.length'),android?2:0);
});

for(const android of [true,false])test('stale UI and earlier profile responses are discarded on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  app.run(`
    let reads=0;
    fetch=async()=>({headers:{get:()=> '1'},json:async()=>{reads++;return {}}});
  `);
  await assert.rejects(app.run("request('state')"),/Версия интерфейса устарела/);
  assert.equal(app.run('reads'),0);
  app.run(`
    fetch=async()=>({headers:{get:()=> '2'},json:async()=>{epoch++;return {notice:'stale'}}});
  `);
  await assert.rejects(app.run("request('state')"),/Сеанс изменён/);
  assert.equal(app.run("data.notice"),undefined);
});

test('Empty search, unavailable directory and loading have distinct actions',async()=>{
  const app=await workspace();
  assert.match(app.run("destinations('Пусто')"),/clearLookup/);
  assert.match(app.run("data.bank={directory:{query:'@alexa',status:'loading'}};destinations('@alexa')"),/Поиск в каталоге/);
  assert.doesNotMatch(app.run("destinations('@alexa')"),/Ничего не найдено/);
  assert.match(app.run("data.bank.directory.status='unavailable';destinations('@alexa')"),/Каталог недоступен/);
  app.run("folder='Мои';data.chats=[{key:'abc',name:'Аня',folder:'Другая'}];globalThis.modalTarget={};modal.dataset=modalTarget");
  await app.click('fillFolder');
  assert.match(app.run('result[0][1]'),/moveIntoFolder/);
  assert.equal(app.run('modalTarget.targetFolder'),'Мои');
});

test('History counts only new incoming items below the reader, preserves scroll anchors',async()=>{
  const app=await workspace();
  assert.equal(app.run("newBelow([{id:'a'},{id:'b',from:'anya'},{id:'c',from:'bob'},{id:'d',from:'bob',viewed:true}],'a','anya')"),1);
  assert.equal(app.run("newBelow([{id:'a'},{id:'b'}],'b','anya')"),0);
  assert.equal(app.run("globalThis.CSS={escape:x=>x};globalThis.box={scrollTop:35,querySelector:()=>({getBoundingClientRect:()=>({top:120})}),getBoundingClientRect:()=>({top:45})};returnTo(box,{id:'x',delta:5,y:0});box.scrollTop"),105);
  assert.equal(app.run("newBelow([],null,'anya')"),0);
});

test('Chat header exposes calls and direct sessions only for eligible peers',async()=>{
  const app=await workspace();
  const remote=app.run("headerTools({key:'peer:a',peer:{}})");
  assert.match(remote,/aria-label="Прямой чат"/);
  assert.match(remote,/data-a="audioCall"/);
 assert.match(remote,/class="icon direct-action"[^>]*data-a="private"/);
 for(const key of ['videoCall','find'])assert.ok(remote.split('<button').some(v=>v.includes('wide-action')&&v.includes('data-a="'+key+'"')));
  for(const chat of [{key:'local'},{key:'peer:a',peer:{},blocked:true},{key:'room:1',room:{channel:true}}]){
    const html=app.run('headerTools('+JSON.stringify(chat)+')');
    assert.doesNotMatch(html,/audioCall|videoCall|private/);
    assert.match(html,/data-a="find"/);
    assert.match(html,/data-a="info"/);
  }
});

test('Send key skips IME confirmation, respects Ctrl and preserves paragraphs over byte limit',async()=>{
  const app=await workspace();
  assert.equal(app.run("sendShortcut({key:'Enter'},false)"),true);
  assert.equal(app.run("sendShortcut({key:'Enter',isComposing:true},false)"),false);
  assert.equal(app.run("sendShortcut({key:'Enter',keyCode:229},false)"),false);
  assert.equal(app.run("sendShortcut({key:'Enter',shiftKey:true},false)"),false);
  assert.equal(app.run("sendShortcut({key:'Enter'},true)"),false);
  assert.equal(app.run("sendShortcut({key:'Enter',ctrlKey:true},true)"),true);
  assert.equal(app.run("remainingBytes('я'.repeat(6000))"),0);
  assert.equal(app.run("remainingBytes('я'.repeat(6000)+'📞')"),-4);
  const draft=['Первая','Вторая','Третья','Четвёртая','Пятая'].join('\n');
  app.run("chosen=inChat='saved';request=async(op,v)=>{result.push(v.text)};refreshDraft=resizeMessage=()=>{};refresh=async()=>{};globalThis.fixtureForm={isConnected:true,elements:{text:{focus(){},value:''}}}");
  await app.run('fixtureForm.elements.text.value='+JSON.stringify(draft)+';enqueueText(fixtureForm);sending');
  assert.equal(app.run('result[0]'),draft);
  app.run("fixtureForm.elements.text.value='я'.repeat(6001);enqueueText(fixtureForm)");
  assert.equal(app.run('fixtureForm.elements.text.value.length'),6001);
  assert.equal(app.run('result.length'),1);
});

test('Compact composer keeps stickers and verified transfers in attachments',async()=>{
  for(const mobile of [false,true]){
    const app=await workspace(mobile);
    app.run("chosen='peer:test';data.chats=[{key:chosen,id:data.me.id}];uploadMenu();data.chats[0].blocked=true;uploadMenu();chosen='saved';uploadMenu()");
    for(const i of [0,1,2]){
      const html=app.run('result['+i+'][1]');
      assert.match(html,/data-a="pack"/);
      assert.equal(html.includes('data-a="pay"'),i===0);
    }
  }
});

test('Receipt states and actual foreground chat visibility',async()=>{
  const app=await workspace();
  assert.match(app.run('receipt({})'),/В очереди/);
  assert.match(app.run('receipt({sent:true})'),/Отправлено/);
  assert.match(app.run('receipt({sent:true,viewed:true})'),/Прочитано/);
  assert.match(app.run('receipt({sent:true,delivered:true})'),/Доставлено/);
  assert.match(app.run('receipt({queued:true})'),/В очереди на сервере/);
  assert.match(app.run('receipt({queueExpired:true,queued:true})'),/Срок истёк/);
  const states=[{}, {queued:true}, {delivered:true}, {viewed:true}, {lastFailure:1234567890}, {queueExpired:true}];
  const rendered=states.map(state=>app.run('receipt('+JSON.stringify({id:'m',...state})+')'));
  assert.equal(new Set(rendered.map(html=>html.match(/<svg.*<\/svg>/)?.[0])).size,6);
  for(const html of rendered)assert.match(html,/role="button".*tabindex="0".*deliveryInfo.*aria-label=/);
  assert.match(rendered[4],/Не отправлено .*\d+:\d+/);
  assert.match(app.run('receipt({restored:true,sent:true})'),/Доставка не подтверждена/);
  assert.match(app.run('receipt({id:"test"})'),/tabindex="0"/);
  assert.doesNotMatch(app.run('receipt({id:"test"},false)'),/tabindex|role="button"/);
  app.run(`chosen=inChat='peer:a';data.chats=[{key:chosen,unread:2}];data.messages=[{id:'one',from:'a'},{id:'two',from:'a'}];
    globalThis.innerWidth=320;globalThis.innerHeight=500;
    const rect={width:320,height:400,top:50,left:0,right:320,bottom:450};
    const historyFixture={getBoundingClientRect:()=>rect,querySelectorAll:()=>['one','two'].map((post,i)=>({dataset:{post},getBoundingClientRect:()=>({...rect,top:70+500*i,bottom:110+500*i})}))};
    document.querySelector=q=>q==='.history'?historyFixture:null;
    list=()=>{};request=async(op,v)=>result.push(v.ids);document.hasFocus=()=>false`);
  await app.run('readVisible()');
  await app.run('document.hasFocus=()=>true;document.hidden=true;readVisible()');
  await app.run("document.hidden=false;inChat='other';readVisible()");
  assert.equal(app.run('result.length'),0);
  await app.run("inChat=chosen;readVisible()");
  await app.run("readVisible()");
  assert.equal(app.run('JSON.stringify(result)'), '[["one"]]');
});

test('Reply references, safe placeholders, independent drafts and cancellation',async()=>{
  const app=await workspace();
  app.run("chosen=inChat='saved';data.messages=[];drafts.set(chosen,'body');replies.set(chosen,'id');document.querySelector=()=>null");
  assert.doesNotMatch(app.run("quote('id',{expires:1,text:'gone'})"),/gone/);
  assert.match(app.run("quote('id',null)"),/недоступно/);
  assert.match(app.run("quote('id',{text:'<body>',from:'anya'})"),/&lt;body&gt;/);
  await app.click('cancelReply');
  assert.equal(app.run("drafts.get(chosen)"),'body');
  assert.equal(app.run("replies.size"),0);
  await app.run("replies.set(chosen,'id');request=async(op,v)=>result.push(v);refreshDraft=resizeMessage=()=>{};refresh=async()=>{};enqueueText({isConnected:true,elements:{text:{focus(){},value:'body'}}});sending");
  assert.equal(app.run('result[0].text'),'body');
  assert.equal(app.run('result[0].reply_to'),'id');
  assert.equal(app.run('replies.size'),0);
});

test('Post menu, placement and permitted forward targets',async()=>{
  const app=await workspace();
  app.run("chosen='chat';data.chats=[{key:'chat'},{key:'read',canWrite:false},{key:'b',blocked:true},{key:'#support'}]");
  const actions=app.run("postActions({id:'m',text:'Hi',files:[]})");
  assert.match(actions,/data-a="reply".*data-a="copyText".*data-a="forwardPost"/s);
  assert.doesNotMatch(app.run("chosen='read';postActions({id:'m',files:[],service:true})"),/data-a="(reply|react|edit|forwardPost)"/);
  assert.equal(app.run("forwardTargets().map(c=>c.key).join()"),'chat');
  assert.ok(app.run("placePostMenu({top:500,bottom:540,left:20,right:280},254,300,320,640)[1]+300<500"));
});

test('Grouping stops on unread boundary, day, author or pause, compact messages keep time',async()=>{
  const app=await workspace();
  const html=app.run(`chosen='group';data.chats=[{key:chosen,room:{}}];
    messageRows(current(),['Я','😊','Short','Line1\\nLine2','https://example.test/'+'a'.repeat(90),'six','seven'].map((text,i)=>({id:String(i),text,at:1700000000+[0,1,2,3,601,602,86602][i],from:i<5?'a':'b',files:[]})),'2')`);
  assert.equal((html.match(/ grouped/g)||[]).length,2);
  assert.equal((html.match(/<time>/g)||[]).length,7);
  assert.equal((html.match(/class="date"/g)||[]).length,2);
  assert.equal((html.match(/ compact/g)||[]).length,5);
  assert.equal((html.match(/unread-split/g)||[]).length,1);
});

test('Voice notes reserve one row and show durations without size',async()=>{
  const app=await workspace(true);
  for(const [d,stamp] of [[1,'0:01'],[59,'0:59'],[600,'10:00'],[0,'–:––'],[Infinity,'–:––']]){
    assert.equal(app.run('noteClock('+d+')'),stamp);
  }
  const html=app.run("messageRows({key:'peer'},[{id:'m',from:'anya',text:'',at:10,files:[{kind:'voice',duration:59,size:90000}]}])");
  assert.match(html,/voice-row/);assert.match(html,/data-duration="59"/);
  // The message timestamp can legitimately be 00:00 on a UTC runner.
  const content=html.split('<time>')[0];
  assert.match(content,/data-duration="59"/);
  assert.doesNotMatch(content,/КБ|МБ|0:00/);
});

test('Video notes have a single round player with duration and separate time',async()=>{
  const app=await workspace(true);
  const html=app.run("messageRows({key:'peer'},[{id:'m',from:'anya',text:'',at:10,files:[{kind:'round',duration:10,size:45000}]}])");
  assert.match(html,/round-row/);
  assert.match(html,/data-duration="10"/);
  assert.equal((html.match(/display-media round/g)||[]).length,1);
  assert.match(html,/<time>/);
  assert.doesNotMatch(html,/КБ|МБ/);
});

test('Camera crop uses the same center for landscape and portrait and cancellation releases tracks',async()=>{
  const app=await workspace(true);
  app.run("const ctx={save(){},restore(){},beginPath(){},clip(){},fillRect(){},arc(){},drawImage:(v,...p)=>result.push(p)}");
  for(const [w,h,left,top] of [[640,480,80,0],[480,640,0,80]]){
    assert.equal(app.run('drawCircle(ctx,{videoWidth:'+w+',videoHeight:'+h+'})'),true);
    assert.deepEqual(JSON.parse(app.run("JSON.stringify(result.pop())")),[left,top,480,480,0,0,384,384]);
  }
  assert.equal(app.run('drawCircle(ctx,{videoWidth:0,videoHeight:0})'),false);
  app.run("globalThis.clearTimeout=()=>{};globalThis.clearInterval=()=>{};const mic={stop(){result.push('mic')}},cam={stop(){result.push('cam')}},video={stop(){result.push('canvas')}};const inputs={getTracks:()=>[mic,cam]};captures={stream:inputs,output:{getTracks:()=>[mic,video]}};resetMedia();resetMedia()");
  assert.equal(app.run("result.join()"),'mic,cam,canvas');
  await assert.rejects(app.run("navigator.mediaDevices={getUserMedia:async()=>inputs};captureStream({},null,()=>false,()=>{})"));
  assert.equal(app.run("result.join()"),'mic,cam,canvas,mic,cam');
  await assert.rejects(app.run("navigator.mediaDevices.getUserMedia=async()=>{throw Error('denied')};captureStream({},null,()=>true,()=>{})"));
  assert.equal(app.run("staged.length"),0);
});

test('Hold, lock and lateral cancellation release the active capture without a send',async()=>{
  const app=await workspace(true);
  assert.equal(app.run("recordingGesture(4,3)"),'hold');
  assert.equal(app.run("recordingGesture(-70,-95)"),'lock');
  assert.equal(app.run("recordingGesture(-72,-55)"),'cancel');
  app.run("globalThis.clearTimeout=globalThis.clearInterval=resizeMessage=()=>{};quick={button:{classList:{remove(){}}},x:200,y:300,id:4,stream:{getTracks:()=>[{stop(){result.push('closed')}}]}};moveRecording({pointerId:4,clientX:110,clientY:302})");
  assert.equal(app.run('quick'),null);assert.equal(app.run('staged.length'),0);
  assert.equal(app.run('result.join()'),'closed');
});

test('Review is explicit and stopping a locked recorder twice only finalizes once',async()=>{
  const app=await workspace();
  assert.match(app.run("reviewControls('voice')"),/Прослушать.*Удалить.*Записать заново/);
  assert.match(app.run("reviewControls('round')"),/Посмотреть/);
  app.run("quick={locked:true,rec:{state:'recording',stop(){result.push('stop')}}};finishQuick(quick);finishQuick(quick)");
  assert.equal(app.run("result.join()"),'stop');
  assert.equal(app.run('staged.length'),0);
});

test('One active player, speed cycle, seek, call interruption and chat change',async()=>{
  const app=await workspace();
  app.run(`const events={},parts=[];
    document.createElement=()=>({setAttribute(){}});
    const mediaNode={paused:false,playbackRate:1,currentTime:0,duration:Infinity,pause(){this.paused=true},addEventListener(k,f){const previous=events[k];events[k]=()=>{previous?.();f()}},setAttribute(){}};
    const otherNode={paused:false,pause(){this.paused=true}};
    document.querySelectorAll=()=>[mediaNode,otherNode];
    inlinePlayer({dataset:{duration:'60'},append(...items){parts.push(...items)},classList:{toggle(){}}},mediaNode,'round');events.play()`);
  assert.equal(app.run('otherNode.paused&&!mediaNode.paused'),true);
  for(const speed of [1.5,2,1])assert.equal(app.run("parts[3].onclick();mediaNode.playbackRate"),speed);
  assert.equal(app.run('parts[1].value=500;parts[1].oninput();mediaNode.currentTime'),30);
  assert.equal(app.run("data.calls={live:{}};events.play();mediaNode.paused"),true);
  assert.equal(app.run("mediaNode.paused=false;dropPreviews();mediaNode.paused"),true);
});

test('Ten attachments and 64 MiB allowed, an error identifies the file and keeps other items',async()=>{
  const app=await workspace(true);
  app.run("const pickItem=(name,size=1)=>({name,size,type:'text/plain'});const testBatch=selection([],Array.from({length:11},(_,i)=>pickItem('f'+i)),'file')");
  assert.equal(app.run("testBatch.next.length"),10);
  assert.match(app.run("testBatch.errors[0]"),/f10/);
  app.run("const testSize=selection([],[pickItem('a',byteLimit-2),pickItem('empty',0),pickItem('bad/name'),pickItem('b',2),pickItem('over')],'file')");
  assert.equal(app.run('testSize.next.map(f=>f.file.name).join()'),'a,b');
  assert.equal(app.run('testSize.used'),64*1024*1024);
  assert.match(app.run("testSize.errors.join()"),/empty.*bad.*over/);
  app.run("document.querySelector=()=>({value:'note'});staged=testSize.next;drawStaged=(items,caption)=>{staged=items;result.push(caption)};changeStaged(1,-1);changeStaged(1,0)");
  assert.equal(app.run('staged[0].file.name'),'b');
  assert.equal(app.run("result.join()"),'note,note');
});

test('Preparation can be cancelled or retried and never clears newer messages',async()=>{
  const app=await workspace();
  app.run(`chosen=inChat='saved';data.chats=[{key:chosen}];drafts.set(chosen,'new');
    transferBar=drawReply=refreshDraft=()=>{};refresh=async()=>{};encodeFile=async()=>'';let fail=true;
    const job=preparation={key:chosen,original:'old',generation:epoch,ticket:'one',batch:[{kind:'file',file:{size:1,name:'file1',slice(){return {size:1}}}}]};
    request=async(op,v)=>{if(op==='chunk'&&fail)throw Error('offline');if(op==='media')result.push(v.upload_id)}`);
  await app.run('prepareFiles(job)');
  assert.match(app.run('job.status'),/file1.*offline/);
  await app.run('fail=false;Promise.all([prepareFiles(job),prepareFiles(job)])');
  assert.equal(app.run("result.join()"),'one');
  await app.run('preparation={...job,running:false,committing:false};const active=prepareFiles(preparation);cancelPreparation();active');
  assert.equal(app.run('preparation'),null);
  assert.equal(app.run("drafts.get(chosen)"),'new');
  assert.equal(app.run('result.length'),1);
  assert.match(app.run('transferLabel(71)'),/71%/);
  assert.doesNotMatch(app.run('transferLabel(null)'),/%/);
  assert.match(app.run('transferLabel(100)'),/подтверждения/);
});

test('Filtering an image from Speedy must preserve the other packs and their labels',async()=>{
 const app=await workspace();
 for(const key of ['bit','pop','luna']){
  const items=app.run(`stickerCatalog({},'${key}').list`);
  assert.equal(items.length,15,key);
  assert.equal(items[11].label,'Ура');
  assert.equal(items[14].label,'Спокойной ночи');
  assert.equal(items[14].id,key==='bit'?'bit-night':key+'-14');
 }
 assert.equal(app.run("stickerCatalog({},'speedy').list.find(i=>i.id==='speedy-thanks').label"),'Спасибо');
});

test('Sticker tabs, recents and preview stay separate from sending',async()=>{
 const app=await workspace();
 app.run("const catalog={packs:{'Мои':Array(120).fill('QUJD'),'Пустой':[]},recent:['pop-1','Мои/119','Нет/0'],tab:'/Мои'}");
 assert.equal(app.run("stickerCatalog(catalog).list.length"),120);
 assert.equal(app.run("stickerCatalog(catalog,'recent').list.map(i=>i.label).join()"),'В деле,Мои №120');
 assert.equal(app.run("stickerCatalog(catalog,'/Пустой').selected"),'speedy');
 assert.match(app.run("stickerGrid(stickerCatalog(catalog).list)"),/loading="lazy"/);
 assert.doesNotMatch(app.run("stickerGrid(stickerCatalog(catalog).list)"),/sendSticker/);
 app.run("chosen='saved';modal.open=true;sendWithReply=async(op,v)=>result.push([op,v]);refresh=closeModal=()=>{}");
 await app.run("action('sticker',{dataset:{key:'Мои/0'},querySelector:()=>({alt:'Мои №1',src:'data:image/png;base64,QQ=='})})");
 assert.match(app.run("result[0][1]"),/sendSticker/);
 await app.run("const sendTile={dataset:{key:'Мои/0',chat:chosen}}; Promise.all([action('sendSticker',sendTile),action('sendSticker',sendTile)])");
 assert.equal(app.run("result.length"),2);
 assert.equal(app.run("result[1][0]"),'pack_send');
 assert.equal(app.run("result[1][1].pack"),'Мои');
 app.run("request=()=>new Promise(resolve=>globalThis.release=resolve);const slow=stickerPanel();keyGeneration++;release(catalog)");
 await app.run("slow");
 assert.match(app.run('result.at(-1)[1]'),/Загружаем/);
});

test('Chat card uses the actual ID, separates fingerprints and suppresses self actions',async()=>{
 const app=await workspace();
 app.run("chosen='peer:1';data.chats=[{key:chosen,name:'<имя>'.repeat(40),peer:{fingerprint:'печать'},id:'m1-'+ '2'.repeat(32)}]");
 const html=app.run('chatInfo(current())');
 assert.match(html,/Копировать ID/);
 assert.doesNotMatch(html,/<имя>/);
 assert.match(html,/infoFind/);
 await app.run("action('copyChatId',{dataset:{key:current().id}})");
 assert.equal(app.run('result[0]'),'m1-'+'2'.repeat(32));
 assert.doesNotMatch(app.run("current().id='';chatInfo(current())"),/copyChatId|Отправить XMR/);
 assert.doesNotMatch(app.run("chosen='#saved';data.chats=[{key:chosen,name:'Избранное'}];chatInfo(current())"),/Call|blocked|copyChatId|Отправить XMR/);
 assert.equal(app.run("chatId({room:{id:'netroom:abc',channel:true}})"),'ch-abc');
});

test('Shared media grid keeps six sections and counts are unknown until checked',async()=>{
 const app=await workspace(true);
 const html=app.run('sectionGrid()');
 assert.deepEqual([...html.matchAll(/data-key="(.*?)"/g)].map(m=>m[1]),['image','video','voice','round','link','file']);
 assert.equal(html.match(/<small>—/g).length,6);
 assert.match(app.run('sectionGrid([0,2])'),/<small>0.*<small>2/);
 assert.equal(app.run("sections[1][2]!==sections[3][2]"),true);
});

test('Material history honours expiry, month boundaries, file labels, and return location',async()=>{
 const app=await workspace(true);
 app.run("const example={id:'a',at:1705311000,expires:0,name:'a.png',size:1024,duration:71}");
 assert.equal(app.run("galleryList([example,{...example,id:'b',at:1708161000}],'image').match(/<h3>/g).length"),2);
 assert.match(app.run("galleryList([example],'voice')"),/1:11/);
 assert.match(app.run("galleryList([example],'file')"),/a.png.*1 КБ/);
 assert.match(app.run("galleryList([{...example,fragment:'<hey>',name:'https://example.com/a'}],'link')"),/&lt;hey&gt;/);
 assert.doesNotMatch(app.run("galleryList([{...example,expires:50}],'image',50000)"),/galleryJump/);
 assert.throws(()=>app.run("galleryRange('2024-02-31')"));
 assert.equal(app.run("dateKey(galleryRange('2024-02-29')[1])"),'2024-03-01');
 app.run("chosen='peer:1';returnGallery={key:chosen,epoch,kind:'file',offset:48,day:'2024-02-29',scroll:134};gallery=async(...args)=>result.push(args)");
 await app.run("materialAction('galleryReturn')");
 assert.equal(app.run('result[0].join()'),'file,48,2024-02-29,134');
 await app.run("chosen='peer:2';materialAction('galleryReturn')");
 assert.equal(app.run('result.length'),1);
});

test('Timer presets, custom duration and previous value stay in seconds',async()=>{
 const app=await workspace(true);
 assert.equal(app.run("timerSeconds({preset:'86400'})"),86400);
 assert.equal(app.run("timerSeconds({preset:'0'})"),0);
 assert.equal(app.run("timerSeconds({preset:'-1',amount:'7',unit:'86400'})"),604800);
 for(const amount of ['0','-1','1.5','2e5','3155760001'])assert.throws(()=>app.run("timerSeconds({preset:'-1',amount:'"+amount+"',unit:'1'})"));
 app.run("timerPanel({ttl:90})");
 const html=app.run('result.at(-1)[1]');
 assert.match(html,/value="90"/);
 assert.match(html,/до прочтения/);
 assert.doesNotMatch(html,/0 отключает/);
 assert.match(html,/копии могут остаться/);
});

test('One Back closes only a child of chat info and preserves draft and selected conversation',async()=>{
 const app=await workspace(true);
 app.run("chosen='peer:1';data.chats=[{key:chosen}];drafts.set(chosen,'черновик');modal.open=true;modal.dataset={back:'info'};show=view=>result.push(view);closeModal=()=>result.push('closed')");
 assert.equal(app.run("window.nexoraBack()"),true);
 assert.equal(app.run("result.join()"),'info');
 assert.equal(app.run("modal.dataset.back='';window.nexoraBack()"),true);
 assert.equal(app.run("result.join()"),'info,closed');
 assert.equal(app.run("drafts.get('peer:1')"),'черновик');
 assert.equal(app.run("chosen"),'peer:1');
});

test('Direct session explains lifetime and keeps ordinary conversation distinct',async()=>{
 const app=await workspace();
 await app.run("action('private',{dataset:{}})");
 assert.equal(app.run('result[0][0]'),'Прямой чат · без истории');
 assert.match(app.run('result[0][1]'),/до закрытия или разрыва связи/);
 assert.equal(app.run("sub({key:'contact'})"),'Личная переписка');
});

test('Invitation requires explicit confirmation, displays identity and does not expose a global toggle',async()=>{
 const app=await workspace(true);
 const html=app.run("liveBody({phase:'ring',name:'<Аня>',identity:'ID · alice',route:1,id:'invite-1'})");
 assert.match(html,/&lt;Аня&gt;.*ID · alice.*IP-адреса друг друга.*acceptLive/);
 assert.doesNotMatch(app.run("invitation({route:1})"),/acceptLive/);
 app.run("modal.open=true;chosen='peer:1';data.chats=[{key:chosen,name:'Аня',peer:{}}];request=async(op,v)=>result.push([op,v]);readLive=async()=>{};closeModal=()=>{}");
 await app.run("action('startLive',{dataset:{key:'1'}})");
 assert.match(app.run("result[0][1]"),/После подключения вы увидите IP-адреса друг друга/);
 await app.run("action('confirmDirect',{dataset:{key:'peer:other'}})");
 assert.equal(app.run("result.length"),1);
 await app.run("action('confirmDirect',{dataset:{key:chosen}})");
 assert.equal(app.run("result[1][0]"),'private_chat');
 assert.equal(app.run("result[1][1].route"),1);
 assert.doesNotMatch(app.run("show.toString()"),/name="direct"/);
});

test('No fallback on blocked direct, missing pool, Tor loss or unknown state',async()=>{
 const app=await workspace();
 const html=app.run("liveChoices([{route:1,state:'blocked',reason:'Личный прокси'},{route:3,state:'failed'},{route:4,state:'failed'}])");
 assert.doesNotMatch(html,/startLive/);
 assert.match(html,/Личный прокси.*Три прокси сейчас недоступны.*Не удалось соединиться/);
 assert.equal(html.match(/checkLive/g).length,2);
 assert.doesNotMatch(app.run("liveChoices([{route:4,state:'unknown'}])"),/startLive/);
 assert.match(app.run("liveChoices([{route:4,state:'ready'}])"),/startLive.*data-key="4"/);
});

test('Ephemeral input exists only after acceptance, scoped to one live session',async()=>{
 const app=await workspace(true);
 app.run("const sessionData={id:'one',name:'Аня',route:4};chosen='peer:1';drafts.set(chosen,'обычный текст')");
 for(const phase of ['sending','waiting','connecting','answer','ring']){
  assert.doesNotMatch(app.run("liveBody({...sessionData,phase:'"+phase+"'})"),/live-text|Отправить</);
 }
 assert.match(app.run("liveBody({...sessionData,phase:'live'})"),/Аня.*Завершить.*Прокси.*data-live="one".*live-text/);
 app.run("liveId='one';livePhase='waiting';request=async op=>result.push(op)");
 await app.run("submit('ephemeral',new Map([['text','закрытый текст']]))");
 assert.equal(app.run("result.length"),0);
 assert.equal(app.run("drafts.get(chosen)"),'обычный текст');
});

test('Connection reports real acknowledgement separately and never inserts diagnostic addresses',async()=>{
 const app=await workspace();
 app.run("Object.assign(data,{connection:'failed',routeFailed:true,lastDelivery:1705311000,mode:2,proxy:{mask:'address-private',username:'login-private',password:'secret-private'},lastEntry:'address-private',routing:{relay:'address-private'},paths:[[],['Вы','Прокси','Сервер']]})");
 const html=app.run("connectionContent()");
 assert.match(html,/Нет связи со шлюзом.*retryRoute.*Правило.*<details.*Последняя квитанция/);
 assert.doesNotMatch(html,/address-private|login-private|secret-private/);
 assert.match(app.run("data.connection='listening';data.routeFailed=false;connectionStatus()"),/подтвердил/);
});

for(const device of [false,true])test('Server status in connection settings is explicit and bound to the current panel · '+(device?'Android':'web'),async()=>{
 const app=await workspace(device);
 app.run(`
   Object.assign(data,{catalog:true,mode:2,paths:[[],['Сервер']]});
   const report={textContent:''},checkButton={dataset:{},disabled:false,isConnected:true,nextElementSibling:report};
   const checks=[];
   globalThis.setTimeout=fn=>fn();
   request=async(op,body)=>{
     checks.push([op,body]);
     return body.ticket?{result:'ID работает'}:{pending:true,ticket:'probe'};
   };
 `);
 assert.match(app.run('connectionContent()'),/data-a="checkServer".*Проверить сервер.*role="status"/);
 assert.equal(app.run('checks.length'),0);
 await app.run("action('checkServer',checkButton)");
 assert.equal(app.run("JSON.stringify(checks)"),'[["diagnose",{}],["diagnose",{"ticket":"probe"}]]');
 assert.equal(app.run('report.textContent'),'ID работает');
 assert.equal(app.run('checkButton.disabled'),false);
 app.run("let complete;request=()=>new Promise(resolve=>complete=resolve);const pendingProbe=action('checkServer',checkButton)");
 assert.equal(app.run('checkButton.disabled'),true);
 await app.run("checkButton.isConnected=false;complete({result:'устаревший ответ'});pendingProbe");
 assert.doesNotMatch(app.run('report.textContent'),/устаревший/);
 assert.doesNotMatch(app.run('data.catalog=false;connectionContent()'),/checkServer/);
});

test('One queue notice clears on completion, excludes contents, active transfers cannot be cancelled',async()=>{
 const app=await workspace();
 assert.match(app.run("routeWarning(2,true,3)"),/Нет связи · В очереди · 3/);
 assert.equal(app.run("routeWarning(2,false,0)"),'');
 app.run("data.chats=[{key:'a',name:'Аня'}];const waitingPost={key:'a',at:10,id:'one',text:'Sensitive',file:true}");
 assert.match(app.run("outboxRows([waitingPost])"),/Вложение.*cancelQueued/);
 assert.doesNotMatch(app.run("outboxRows([{...waitingPost,active:true}])"),/cancelQueued|Sensitive/);
});

test('Channel identity precedes access, survives Back and permits empty invitations',async()=>{
 const app=await workspace(true);
 assert.match(app.run('roomChoices()'),/Обсуждение между участниками.*Публикации от имени канала/);
 app.run('channelStep()');
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/name="user"/);
 await app.run("submit('channelTitle',new Map([['title','Новости']]))");
 assert.match(app.run('result.at(-1)[1]'),/Новости.*приглашению.*редакторы.*без подписчиков/);
 app.run("channelStep()");
 assert.match(app.run('result.at(-1)[1]'),/value="Новости"/);
 app.run("request=async(op,v)=>{result.push(v);return {key:'channel'}};select=async()=>{}");
 await app.run("submit('channel',{[Symbol.iterator]:function*(){},getAll:()=>[]})");
 assert.equal(app.run('result.at(-1).title'),'Новости');
 assert.equal(app.run('result.at(-1).users.length'),0);
 assert.equal(app.run('channelDraft'),null);
});

test('Unconfirmed listings, conflict, failed directory and confirmed tag copy remain distinct',async()=>{
 const app=await workspace();
 app.run("chosen='netroom:abc';data.chats=[{key:chosen,room:{channel:true,id:chosen,users:[data.me.login],publishing:{listed:false}}}];data.listing={key:chosen,status:'pending'};listingPanel(current(),'news')");
 assert.match(app.run('result.at(-1)[1]'),/Ждём подтверждения.*Копировать ID.*disabled/);
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/Вступление по ID открыто|Копировать тег/);
 assert.match(app.run("data.listing.status='conflict';listingState(current())"),/уже занят/);
 assert.match(app.run("data.listing.status='unavailable';listingState(current())"),/не подтверждено/);
 app.run("data.listing.status='saved';current().room.publishing={listed:true,tag:'news'};listingPanel(current())");
 assert.match(app.run('result.at(-1)[1]'),/Копировать ID.*Копировать тег/);
 await app.run("action('copyChannelTag',{dataset:{}})");
 assert.equal(app.run("result.at(-1)"),'@news');
});

for(const android of [true,false])test('public handle input boundaries on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  const parse=value=>app.run('normalizedChannelTag('+JSON.stringify(value)+')');
  assert.equal(parse(' @AAAA '),'aaaa');
  assert.equal(parse('\u0085AAAA'),'aaaa');
  assert.equal(parse('A'+'1'.repeat(31)),'a'+'1'.repeat(31));
  for(const raw of ['@','@@test','abc','x'.repeat(33),'a\u200Bbcde','abсde','1test','Kelp','\uFEFFtest']){
    assert.throws(()=>parse(raw),/формат/);
  }
});

test('Channel tag syntax and outdated conflict never override another draft',async()=>{
 const app=await workspace();
 for(const tag of ['@NewS',' nEwS ','news'])assert.equal(app.run('normalizedChannelTag('+JSON.stringify(tag)+')'),'news');
 for(const tag of ['@@news','@ееее','a b c','1abc','abc','a'.repeat(33)])assert.throws(()=>app.run('normalizedChannelTag('+JSON.stringify(tag)+')'),/формат/);
 app.run("const fake={elements:{access:{value:'listed'},channelTag:{value:'@Next'}}};data.listing={key:'abc',status:'conflict',tag:'news'}");
 assert.equal(app.run("sameListing(fake,'news')"),false);
 assert.doesNotMatch(app.run("listingState({key:'abc',room:{}},fake)"),/уже занят/);
 assert.equal(app.run("sameListing(fake,'next')"),true);
});

test('Pending access never implies membership or discloses a private reason',async()=>{
 const app=await workspace();
 app.run("data.chats=[];data.joining={r:'queued'}");
 assert.match(app.run("joinProgress('r')"),/очереди/);
 assert.match(app.run("data.joining.r='sent';joinProgress('r')"),/отправлен.*вне сети/);
 assert.match(app.run("data.joining.r='unknown';joinProgress('r')"),/Причина неизвестна.*Повторить/);
 assert.doesNotMatch(app.run("data.chats=[{key:'r',room:{channel:true,users:['other']}}];joinProgress('r')"),/подписаны|заблокирован/);
 assert.match(app.run("data.chats[0].room.users.push(data.me.login);joinProgress('r')"),/Вы подписаны.*Открыть/);
});

test('Channel identity replaces personal byline and reads permissions again',async()=>{
 const app=await workspace();
 app.run("const newsRoom={key:'room:id',name:'Новости',canWrite:true,room:{channel:true,publishing:{icon:'AAAA'}}}");
 assert.match(app.run("publisher(newsRoom)"),/avatar.*Публикация от имени.*Новости.*Опубликовать/);
 assert.equal(app.run("newsRoom.canWrite=false;publisher(newsRoom)"),'');
 assert.doesNotMatch(app.run("channelByline(newsRoom,{from:'private-name'})"),/private-name/);
 assert.match(app.run("channelByline(newsRoom,{id:'x',channelSource:['Редакция','AAAA']})"),/avatar.*Переслано · Редакция/);
});

test('Role filters are exclusive to the channel owner',async()=>{
 const app=await workspace();
 app.run("const chan={key:'abc',name:'Канал',room:{channel:true,users:[data.me.login,'editor','person'],publishing:{editors:['editor']}},banned:['hidden']}");
 assert.match(app.run("rosterItems(chan,'editors')"),/Редактор/);
 assert.doesNotMatch(app.run("rosterItems(chan,'editors')"),/Подписчик|hidden/);
 assert.match(app.run("rosterItems(chan,'all','PERSON')"),/Подписчик/);
 assert.match(app.run("rolePanel(chan,'person');result.at(-1)[1]"),/Управление доступом.*владельца.*Разрешить публикации/);
 assert.equal(app.run("chan.room.users[0]='other';rosterItems(chan,'banned')"),'');
});

test('Confirm removal, channel ban and unblock separately',async()=>{
 const app=await workspace();
 app.run("const r={key:'room:1',name:'Канал',room:{channel:true,users:[data.me.login,'person']},banned:['reader']}");
 assert.match(app.run("membershipConfirm(r,'person','remove');result.at(-1)[1]"),/Канал.*person.*снова вступить/);
 assert.match(app.run("membershipConfirm(r,'person','ban');result.at(-1)[1]"),/Канал.*person.*нельзя.*Личные сообщения/);
 assert.match(app.run("membershipConfirm(r,'reader','unban');result.at(-1)[1]"),/reader.*не восстановятся автоматически/);
 assert.equal(app.run("const n=result.length;membershipConfirm(r,data.me.login,'ban');result.length-n"),0);
});

test('Room size comes from the current host and incompatible additions never clear selection',async()=>{
 const app=await workspace();
 app.run("data.roomLimit=4;const selectedPeople=['anna','boris']");
 assert.match(app.run("capacity(2)"),/2 из 3.*одно место/);
 assert.match(app.run("capacity(3)"),/Лимит/);
 assert.match(app.run("roomChoiceError([...selectedPeople,'peer:id'])"),/локальные/);
 assert.match(app.run("roomChoiceError([...selectedPeople,'c','d'])"),/лимит/);
 assert.equal(app.run("selectedPeople.length"),2);
});

test('Group mentions disambiguate by ID and exclude hidden or unavailable records',async()=>{
 const app=await workspace();
 app.run("chosen='r';data.chats=[{key:'r',room:{users:['a','b','c','d']}},{key:'c',blocked:true,id:'hidden'}];data.contacts=['a','b','c','outside'].map(k=>({key:k,name:'Тёзка',id:'m1-'+k.repeat(32)}));const persons=participants(current())");
 assert.equal(app.run("persons.length"),2);
 assert.equal(app.run("mentionToken(persons[1],persons)"),'m1-'+'b'.repeat(32));
 assert.match(app.run("groupMentions('@'+persons[1].id)"),/participant.*Тёзка.*bbbbbb/);
 assert.equal(app.run("current().room.channel=true;participants(current()).length"),0);
});

function fakePhone(){
 const body=[],actions=[],captures=[];
 function item(tag){
   return {tag,children:[],append(...v){this.children.push(...v)},setAttribute(){},remove(){this.removed=true},classList:{toggle(){}}};
 }
 const ctx=createContext({
  window:{addEventListener(){}},document:{body:{append(el){body.push(el)}},createElement:item},
  setTimeout,clearTimeout,setInterval:()=>1,clearInterval,performance,Date,previous:'',esc:v=>v,avatar:()=>'<img alt="avatar">',pausePlayers(){},captures:false,quick:false,
  data:{contacts:[{key:'p',name:'Анна'}],chats:[]},request:async(op)=>{actions.push(op)},toast:v=>actions.push(v),
  AudioContext:class {constructor(){captures.push('open')}async resume(){}async close(){}},
  navigator:{mediaDevices:{getUserMedia:async()=>{throw Object.assign(Error(),{name:'NotAllowedError'})}}}
 });
 const phone=runInContext(source('calls.js')+';phone',ctx);
 return {body,actions,captures,phone,ctx};
}
test('Call progress in the shared Android and browser UI has a label before the timer starts',()=>{
 const {body,actions,captures,phone}=fakePhone();
 for(const [phase,label] of [['dial','Вызов…'],['waiting','Ждём ответа…'],['answer','Соединяем…'],['unknown','Соединяем…']]){
  phone.render({live:{id:'outgoing',peer:'p',phase,video:false}});
  const view=body.at(-1);
  assert.ok(view.innerHTML.includes(label),view.innerHTML);
  assert.ok(!view.children.some(el=>el.tag==='time'));
  assert.equal(view.children.at(-1).children.at(-1).textContent,'Отменить');
 }
 const message='Линия занята. Перезвоните позже.';
 phone.render({live:null,notice:message});
 phone.render({live:null});
 assert.ok(body.at(-1).removed);
 assert.deepEqual(actions,[message]);
 assert.deepEqual(captures,[]);
});

test('Rejecting a ring never opens sensors. Two video answers share one permission request',async()=>{
 const {body,actions,captures,phone}=fakePhone();
 const live={id:'a',phase:'ring',peer:'p',video:true};
 phone.render({live});
 assert.match(body[0].innerHTML,/Анна.*Видео.*avatar.*камера и микрофон/);
 const [answer,end]=body[0].children.at(-1).children;
 assert.equal(answer.textContent,'Ответить с камерой');
 assert.equal(end.textContent,'Отклонить');
 await end.onclick();assert.deepEqual(captures,[]);
 phone.render({live:{...live,id:'b'}});
 const b=body.at(-1).children.at(-1).children[0];
 await Promise.all([b.onclick(),b.onclick()]);
 assert.equal(captures.length,1);assert.equal(actions.includes('call_answer'),false);
});

test('Conversation clock starts at connection and disabling a microphone clears captured audio',()=>{
 const script=source('calls.js').replace('return {start,render,release};','return {duration,mute,setup:(v)=>local=v};');
 const api=runInContext(script+';phone',createContext({window:{addEventListener(){}}}));
 const media={queue:['packet'],preview:{}},toggle={setAttribute(){}},tracks=[{enabled:true}];
 api.setup(media);assert.equal(api.duration(65),'01:05');
 api.mute(tracks,toggle,'mic');assert.equal(media.queue.length,0);
 assert.match(toggle.textContent,/Микрофон выключен/);
 api.mute([{enabled:true}],toggle,'camera');assert.ok(media.preview.hidden);
 assert.match(toggle.textContent,/Камера выключена/);
});

test('Device failures are actionable and never echo raw driver details',()=>{
 const {ctx}=fakePhone();
 for(const [name,message,reason] of [['NotAllowedError','x',/запрещён/],['NotReadableError','Camera is busy',/Камера занята/],['NotFoundError','x',/Подключите/],['Unknown','internal',/Не удалось/]]){
 const shown=ctx.deviceIssue({name,message},true);assert.match(shown,reason);assert.doesNotMatch(shown,/internal/);
 }
});

test('Minimising a live window keeps the media session, peer hangup clears the bar',()=>{
 const script=source('calls.js').replace('return {start,render,release};','return {minimize,render,setup:h=>{live={phase:"live"};host=h}};');
 const button={setAttribute(){}},states=[],host={querySelector:()=>button,classList:{toggle(){}},remove(){states.push('removed')}};
 const api=runInContext(script+';phone',createContext({window:{addEventListener(){}},document:{body:{classList:{toggle:(k,v)=>states.push(v),remove:()=>states.push(false)}}},clearInterval,clearTimeout,toast(){}}));
 api.setup(host);api.minimize(true);assert.equal(button.textContent,'Вернуться');
 api.minimize(false);assert.equal(button.textContent,'К переписке');
 api.minimize(true);api.render({});assert.deepEqual(states,[true,false,true,'removed',false]);
});

test('Settings search reaches privacy, sessions, routing and backups',async()=>{
 const app=await workspace();
 for(const [query,target] of [['заблокир','privacy'],['сессии','security'],['маршрут','route'],['копии','backups']]){
 assert.match(app.run('settingRows('+JSON.stringify(query)+')'),new RegExp('data-a="'+target+'"'));
 }
});

test('Profile preview hides the avatar, name and tag before saving',async()=>{
 const app=await workspace();
 app.run("data.me.avatar='SECRET_PHOTO'");
 const hidden=app.run("visibilityPreview({hide_avatar:true,hide_name:true},'Алиса','alice')");
 assert.doesNotMatch(hidden,/Алиса|alice|SECRET_PHOTO/);
 assert.match(hidden,/Поиск по тегу отключён.*ID останется видимым/);
 assert.match(app.run("visibilityPreview({},'Алиса','alice')"),/SECRET_PHOTO.*Алиса.*@alice.*подтверждения/);
});

test('Devices report recent signals without implying revocation or live presence',async()=>{
 const app=await workspace();
 const view=app.run("data.bank={sessionsUpdated:123456,sessions:[{current:1,platform:'windows',seen:123455},{platform:'android',seen:123420}]};sessionList()");
 assert.match(view,/Обновлено.*windows · Это устройство.*Последний сигнал.*android.*Доступ при этом сохраняется/);
 assert.doesNotMatch(view,/В сети|Отозвать/);
 assert.match(app.run('data.bank.sessions=null;sessionList()'),/Нет подтверждённых данных/);
});

test('Android foreground notification opens channel settings and cannot log the account out',()=>{
 const service=source('../../android/InboxService.java');
 assert.match(service,/ACTION_CHANNEL_NOTIFICATION_SETTINGS[\s\S]*Настроить/);
 assert.doesNotMatch(service,/nativeLogout|Выйти из аккаунта|setAction\("logout"\)/);
 assert.match(source('app.js'),/confirmLogout/);
});

test('Android permission rationale gates native prompts for media, Bluetooth and messages',()=>{
 const activity=source('../../android/MainActivity.java'),radio=source('../../android/Proximity.java');
 assert.match(activity,/active && !asked && !explaining && visible/);
 assert.match(activity,/if\(settings\).*appPermissions\(\).*return/);
 assert.match(activity,/pending==request && nativeActive/);
 assert.match(radio,/explainPermissions\("Bluetooth/);
 assert.doesNotMatch(radio,/owner.requestPermissions/);
});

test('Notification options default to neutral. Lock screen and recent tasks hide details',async()=>{
 const app=await workspace();
 assert.doesNotMatch(app.run('alertOptions()'),/checked/);
 assert.match(app.run("data.notifications={sender:true,quiet:true};alertOptions()"),/sender.*checked.*Вернуть уведомления/);
 assert.match(source('../../android/InboxService.java'),/isKeyguardLocked[\s\S]*VISIBILITY_SECRET/);
 assert.match(source('../../android/MainActivity.java'),/FLAG_SECURE/);
});

test('Unavailable custodial wallet never substitutes a previous address or local export',async()=>{
 const app=await workspace();
 app.run("data.catalog=false;data.bank={wallet:{address:'SENSITIVE'}};walletPanel()");
 assert.match(app.run('result.at(-1)[1]'),/недоступен.*Оператор может распоряжаться/);
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/SENSITIVE|Старый локальный|data-op="quote"/);
 assert.match(app.run("data.legacyWallet=true;walletPanel();result.at(-1)[1]"),/Автоматического переноса нет/);
});

test('Only confirmed wallet data shows zero, stale or offline never accepts payments',async()=>{
 const app=await workspace();
 app.run("data.catalog=true;data.bank={walletPhase:'offline'};walletPanel()");
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/0 XMR|data-op="quote"/);
 app.run("Object.assign(data.bank,{walletPhase:'stale',updated:100,wallet:{balance:'0',address:'PRIVATE'}});walletPanel()");
 assert.match(app.run('result.at(-1)[1]'),/устарели.*Последний баланс · 0 XMR/);
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/PRIVATE|data-op="quote"/);
});

test('Wallet tabs isolate receiving addresses, payments and history',async()=>{
 const app=await workspace();
 app.run("data.catalog=true;data.bank={walletPhase:'ready',updated:12345,wallet:{address:'4'+'A'.repeat(94),balance:'0',available:'0',history:[]}};openWallet()");
 const body=app.run('result.at(-1)[1]');
 assert.match(body,/0 XMR.*Доступно.*Готов.*Курс XMR.*недоступен.*Получить.*Отправить.*История/);
 assert.doesNotMatch(body,/AAAA|data-op="quote"/);
 assert.match(app.run("openWallet('send','recipient');result.at(-1)[1]"),/recipient/);
 assert.doesNotMatch(app.run("openWallet('history');result.at(-1)[1]"),/recipient|AAAA/);
});

test('Review displays the mainnet recipient, address, fee, exact debit and separate confirmation',async()=>{
 const app=await workspace();
 app.run("data.catalog=true;data.bank={walletPhase:'ready',recipient:'@test',calculation:'current',total:'1.000003',wallet:{review:{hash:'h',to:'4'+'A'.repeat(94),amount:'1',fee:'0.000003'}}};walletPanel()");
 assert.match(app.run('result.at(-1)[1]'),/Mainnet.*@test.*AAAA.*Комиссия.*0.000003.*Итого · 1.000003.*нельзя отменить.*calculation.*Отправить 1 XMR/);
});

test('Unknown outcome only offers history and status lookup',async()=>{
 const app=await workspace();
 app.run("data.catalog=true;data.bank={checking:'transaction',walletPhase:'stale'};walletPanel()");
 assert.match(app.run('result.at(-1)[1]'),/Не отправляйте повторно.*Открыть историю.*Проверить статус/);
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/quote|confirm|data-a="sendWallet"/);
 assert.match(app.run("openWallet('history');result.at(-1)[1]"),/transaction/);
});

test('Access to deleted profile balance is separate from sending and zero is not a failure',async()=>{
 const app=await workspace();
 app.run("data.catalog=true;data.bank={walletPhase:'ready',updated:12345,recovered:true,wallet:{address:'address',balance:'0',available:'0',recovered:true}};openWallet()");
 assert.match(app.run('result.at(-1)[1]'),/Удалённый профиль · средств нет.*К своему кошельку/);
 assert.doesNotMatch(app.run("openWallet('send');result.at(-1)[1]"),/recoverWallet|recovery/);
 await app.run("action('pay',{dataset:{}})");
 assert.doesNotMatch(app.run('result.at(-1)[1]'),/quote/);
});

test('Theme controls include system mode and five independent accents',async()=>{
 const app=await workspace();
 const view=app.run("data.theme={system:true,accent:3};colorControls()");
 assert.match(view,/aria-pressed="true">Система/);assert.match(view,/aria-pressed="true">Роза/);
 assert.equal(view.match(/data-a="themeAccent"/g).length,5);
});

const contrast=(a,b)=>{
 const lum=hex=>hex.match(/../g).reduce((sum,pair,i)=>{
 const v=parseInt(pair,16)/255;
 return sum+[0.2126,0.7152,0.0722][i]*(v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
 },0.05);
 return Math.max(lum(a),lum(b))/Math.min(lum(a),lum(b));
};
function paletteVars(day,accent){
 const css=source('app.css'),vars={};
 for(const [,sel,declarations] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
 if(![':root','body[data-accent="'+accent+'"]',...(day?['body.light','body.light[data-accent="'+accent+'"]']:[])].includes(sel.trim()))continue;
 for(const [,key,value] of declarations.matchAll(/--([\w-]+):#([\da-f]{3,6})/gi))vars[key]=value.length===3?[...value].map(x=>x+x).join(''):value;
 }
 return vars;
}
test('Secondary labels pass on every desktop or handheld theme accent',()=>{
 for(const day of [false,true])for(let i=0;i<5;i++){
 const v=paletteVars(day,i);
 for(const bg of ['panel','input','hover'])assert.ok(contrast(v.dim,v[bg])>=4.5);
 assert.ok(contrast(v['selected-dim'],v.selected)>=4.5);
 assert.ok(contrast(v['selected-dim'],v.outgoing||v.bubble)>=4.5);
 assert.ok(contrast(v.primary,v.ink)>=4.5);
 }
});

test('Initials and visible input outlines contrast with their backgrounds',()=>{
 const css=source('app.css'),tones=[...css.matchAll(/\.tone\d\{background:#(\w+)\}/g)];
 const ink=css.match(/\.avatar\{[^}]*color:#(\w+)/)[1];
 assert.equal(tones.length,7);
 for(const [,bg] of tones) assert.ok(contrast(ink,bg)>=4.5);
 for(const day of [false,true])for(let i=0;i<5;i++){
  const t=paletteVars(day,i);
  for(const bg of [t.panel,t.input])for(const color of [t.field,t.primary])assert.ok(contrast(color,bg)>=3);
 }
});

test('Four message sizes use the same persistent indexes on every client',async()=>{
 const app=await workspace();
 for(const [index,size] of [16,14,18,20].entries()){
  const view=app.run('data.theme={font:'+index+'};colorControls()');
  assert.ok(view.includes('data-a="themeFont" data-key="'+index+'" aria-pressed="true">'+size+'</button>'));
 }
});

test('Reset and undo send only appearance preferences',async()=>{
 const app=await workspace();
 app.run('data.hidePreview=true;data.theme={accent:2,font:3,display:{wide:true,reduce:true}};undoStyle=nextStyle("resetStyle").undo');
 assert.equal(app.run('nextStyle("resetStyle").change.display.wide'),false);
 assert.equal(app.run('nextStyle("undoStyle").change.display.reduce'),true);
 assert.equal(app.run('"hide" in nextStyle("resetStyle").change'),false);
 assert.equal(app.run('nextStyle("hidePreview").change.hide'),false);
});

test('Shared labels and plurals cover all five interface languages',async()=>{
 const app=await workspace();
 for(const v of Object.values(JSON.parse(source('labels.json'))))assert.equal(v.filter(Boolean).length,4);
 for(const [n,s] of [[1,'сообщение'],[2,'сообщения'],[5,'сообщений'],[11,'сообщений'],[21,'сообщение']])assert.equal(app.run('messageCount('+n+',0)'),n+' '+s);
 assert.equal(app.run('messageCount(21,1)'),'21 messages');
 assert.equal(app.run('messageCount(11,4)'),'11 повідомлень');
});

test('Phone recording, cancel and send retain touch-sized controls',()=>{
 const css=source('media.css');
 assert.doesNotMatch(css,/\.compose \.icon(?:\.quick)?\{width:(31|34|38)px/);
 const rule=css.split('@media (pointer:coarse),(max-width:740px){').pop();
 for(const selector of ['.compose form .icon.quick','.quick-hud button','.record button','.compose form :is(.icon,.send)'])assert.ok(rule.includes(selector));
 assert.match(rule,/min-width:48px;min-height:48px;flex-shrink:0/);
});

test('Back ends capture in review, never sending a file or a transfer',async()=>{
 const app=await workspace(true);
 app.run("modal.open=true;captures={rec:{state:'recording'}};stopCapture=()=>result.push('review');closeModal=()=>result.push('closed')");
 assert.equal(app.run('window.nexoraBack()'),true);
 assert.equal(app.run('result.join()'),'review');
 app.run("captures=null;modal.querySelector=s=>s==='#bank'?{}:null;data.bank={checking:'pending'}");
 assert.equal(app.run('exitRisk()'),'pending');
 assert.equal(app.run('data.bank={wallet:{review:{}}};exitRisk()'),'review');
 assert.equal(app.run("staged=[{kind:'round'}];exitRisk()"),'draft');
});

test('Spoken thread labels follow display privacy and never expose hidden drafts',async()=>{
 const app=await workspace();
 app.run("globalThis.rowCase={name:'Мила',key:'p',unread:21,last:'SENSITIVE',at:10};data.hidePreview=true");
 assert.doesNotMatch(app.run('spokenChat(rowCase)+chatPreview(rowCase)'),/SENSITIVE/);
 app.run("drafts.set('p','PRIVATE')");
 assert.doesNotMatch(app.run('spokenChat(rowCase)+chatPreview(rowCase)'),/PRIVATE/);
 assert.match(app.run('data.hidePreview=false;spokenChat(rowCase)'),/^Мила, Непрочитанные · 21 сообщение, Черновик · PRIVATE, /);
});

test('Log out sibling tabs by non-authorizing session ID only',async()=>{
 const app=await workspace();
 app.run("data.tabGroup='group';token='SECRET';sessionChannel={postMessage:s=>result.push(s)};shareLogout(data.tabGroup)");
 assert.equal(app.run("result.join()"),'group');
 assert.equal(app.run("sameSession('SECRET')||sameSession('other')||sameSession('')"),false);
 app.run("clear=()=>result.push('cleared');toast=()=>{};receiveLogout('other');receiveLogout('group')");
 assert.equal(app.run("result.join()"),'group,cleared');
 assert.match(app.run('tabExplanation()'),/недоступно/);
});

test('Only a single new tail may animate, never history, receipts or a burst',async()=>{
 const app=await workspace(true);
 assert.equal(app.run('singleArrival(null,[{id:1}])'),true);
 assert.equal(app.run('singleArrival(1,[{id:1},{id:2}])'),true);
 assert.equal(app.run('singleArrival(1,[{id:1,viewed:true}])'),false);
 assert.equal(app.run('singleArrival(1,[{id:0},{id:1}])'),false);
 assert.equal(app.run('singleArrival(0,Array.from({length:21},(_,id)=>({id})))'),false);
});

test('Adding earlier or newer rows preserves the mounted history node',async()=>{
 const app=await workspace(true);
 app.run(`
 const demoRow=id=>({nodeType:1,dataset:{post:id},isEqualNode:b=>b.dataset.post===id,
  get nextSibling(){return listBox.children[listBox.children.indexOf(this)+1]}});
 const stable=demoRow('current'),listBox={
  children:[stable],get firstChild(){return this.children[0]},
  insertBefore(child,ref){this.children.splice(ref?this.children.indexOf(ref):this.children.length,0,child)}
 };
 reconcileRows(listBox,{children:['earlier','current','new'].map(demoRow)});
 `);
 assert.equal(app.run("listBox.children[1]===stable"),true);
 assert.equal(app.run("listBox.children.map(n=>n.dataset.post).join()"),'earlier,current,new');
});

test('30 quick sends stay ordered during wallet sync and recover after an error',async()=>{
 const app=await workspace(true);
 app.run(`
 chosen=inChat='saved';
 const box={isConnected:true,elements:{text:{focus(){},value:''}}};
 refreshDraft=resizeMessage=toast=()=>{};refresh=async()=>{};
 let finishBalance;bank=()=>new Promise(resolve=>finishBalance=resolve);
 const syncButton={textContent:'Баланс',setAttribute(){},removeAttribute(){},querySelector(){},isConnected:true};
 const work=syncBalance(syncButton);
 request=async(op,v)=>{await Promise.resolve();result.push(v.text);if(v.text==='7')throw Error('offline')};
 `);
 const start=performance.now();
 app.run("for(let i=0;i<30;i++){box.elements.text.value=String(i);enqueueText(box)}");
 const latency=performance.now()-start;
 assert.equal(app.run("box.elements.text.value"),'29');
 assert.equal(app.run('syncButton.disabled&&!busy'),true);
 await app.run('sending');
 assert.deepEqual(JSON.parse(app.run('JSON.stringify(result)')),Array.from({length:30},(_,i)=>String(i)));
 assert.equal(app.run('drafts.get(chosen)'),'7');
 assert.equal(app.run('committing.size'),0);
 await app.run('finishBalance();work');
 assert.equal(app.run('syncButton.disabled'),false);
 console.log('Synchronous 30-send handler, ms',latency.toFixed(2));
});

test('20 capture cycles release shared tracks once and clear stream references',async()=>{
 const app=await workspace(true);
 app.run(`globalThis.clearTimeout=()=>{};globalThis.stops=0;
 for(let i=0;i<20;i++){
  const track={stop:()=>stops++},stream={getTracks:()=>[track]},job={stream,output:stream};
  stopInputs(job);stopInputs(job);
  if(job.stream||job.output)throw Error('Live stream retained');
 }`);
 assert.equal(app.run('stops'),20);
});
test('Inactive preview URLs are bounded by count and byte budget',async()=>{
 const app=await workspace(true);
 app.run(`globalThis.URL={revokeObjectURL:url=>result.push(url)};
 document.querySelectorAll=()=>[];
 for(let i=0;i<40;i++){previewUrls.set(i,'blob:'+i);previewSizes.set(i,4*1024*1024)}
 trimPreviews(39)`);
 assert.equal(app.run('previewUrls.size'),16);
 assert.equal(app.run('previewSizes.size'),16);
 assert.equal(app.run('result.length'),24);
});

test('A client without recording APIs offers a file and explains the limit',async()=>{
 const app=await workspace(true);
 assert.match(app.run('quickButton()'),/data-a="file"/);
 const menu=app.run("uploadMenu();result.at(-1)[1]");
 assert.match(menu,/Запись здесь недоступна/);
 assert.doesNotMatch(menu,/data-a="voice"|data-a="round"/);
});

test('Errors point to local help without including the failed input',async()=>{
 const app=await workspace(true);
 for(const [msg,id] of [['Нет связи',0],['Камера занята',1],['Проверьте пароль',2],['Неизвестный перевод',3]]){
  assert.equal(app.run('helpTopic('+JSON.stringify(msg)+')'),id);
  assert.doesNotMatch(app.run('helpLink('+id+')'),/PRIVATE/);
 }
});
test('Support is reviewed before a separate confirmation and sends no extra fields',async()=>{
 const app=await workspace(true);
 app.run(`
 data.support="admin";const reviewButton={insertAdjacentHTML:(_,html)=>result.push(html)};
 const supportField={};const f={elements:{text:supportField},querySelector:s=>s.includes('submit')?reviewButton:s.includes('editSupport')?{focus(){}}:null};
 modal.querySelector=()=>f;request=async(op,fields)=>{result.push(fields);return {key:'support'}};
 select=async()=>{};toast=()=>{};`);
 await app.run('submit("support",[["text","Помогите"],["password","PRIVATE"]])');
 assert.equal(app.run('result.length'),1);
 assert.match(app.run('result[0]'),/Перед отправкой/);
 assert.doesNotMatch(app.run('result[0]'),/PRIVATE/);
 assert.equal(app.run('supportField.readOnly'),true);
 await app.run('submit("support",[["text","Помогите"],["password","PRIVATE"]])');
 assert.deepEqual(JSON.parse(app.run("JSON.stringify(result[1])")),{text:"Помогите"});
});

test('Shared glossary covers fixed row, action and modal labels across both scripts',()=>{
 const dictionary=JSON.parse(source('labels.json'));
 const controls=/(?:row|ib|tile)\('[^']+','[^']+','([^']+)'[),]|(?:panel|primary)\('([^']+)'[),]/g;
 const missing=[];
 for(const text of [source('app.js'),source('media.js')]){
  for(const [,button,title] of text.matchAll(controls)){
   const label=button||title;
   if(/[А-Яа-я]/.test(label)&&!dictionary[label])missing.push(label);
  }
 }
 assert.deepEqual(missing,[]);
});

test('Mounted controls translate repeatedly and can return to Russian',async()=>{
 const app=await workspace();
 app.run('globalThis.mountDemo={}');
 let text='Автоблокировка';
 for(const [language,label] of [[1,'Auto-lock'],[3,'Automatische Sperre'],[4,'Автоблокування'],[2,'Bloqueo automático'],[0,'Автоблокировка']]){
  text=app.run('translatedPart(mountDemo,"title",'+JSON.stringify(text)+','+language+')');
  assert.equal(text,label);
 }
 assert.equal(app.run('translatedPart(mountDemo,"title","Камера",1)'),'Камера');
});
test('Message sizes inherit the browser root size instead of a fixed 15px base',()=>{
 assert.match(source('app.css'),/:root\{[^}]*font-size:100%/);
});

test('ID parser used by Web and Android requires an exact public address',()=>{
  const text=source('app.js');
  const begin=text.indexOf('const publicIdQuery=');
  assert.ok(begin>=0);
  const parse=runInContext(text.slice(begin,text.indexOf('\n',begin))+'\npublicIdQuery',createContext({}));
  const good='m1-'+'abcdef01'.repeat(4);
  assert.equal(parse('  '+good.toUpperCase()+'\n'),good);
  assert.equal(parse('\u0085'+good),good);
  for(const s of ['\uFEFF'+good,good.slice(1),good+'0',good.replace('a','а'),good.replace('a',' '),'@'+good,'ch-'+good,good+'\u200B']){
    assert.equal(parse(s),null);
  }
});

for(const android of [true,false])test('malformed public IDs have no remote action on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  const id='m1-'+'abcdef01'.repeat(4);
  for(const raw of [id.slice(0,-1),id.replace('a','а'),id.replace('f',' '),'\uFEFF'+id,id+'\u200B']){
    const html=app.run('destinations('+JSON.stringify(raw)+')');
    assert.doesNotMatch(html,/data-a="(?:found|byId|joinLink|directCode)"/);
  }
  const good=app.run('destinations('+JSON.stringify('\u0085'+id.toUpperCase())+')');
  assert.match(good,/data-a="found"/);
});

for(const android of [true,false])test('same tag offers separate actions on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  const html=app.run("data.bank={directory:{query:'@alexa',status:'ready',person:{id:'m1-'+ 'f'.repeat(32),tag:'alexa'},remote:{room:'netroom:00000000-0000-4000-8000-000000000001',tag:'alexa'}}};destinations('@alexa')");
  assert.match(html,/data-a="found" data-key="m1-f{32}"/);
  assert.match(html,/data-a="joinLink" data-key="ch-00000000-0000-4000-8000-000000000001"/);
  assert.doesNotMatch(app.run("destinations('@other')"),/data-a="found"/);
  const partial=app.run("data.bank.directory.status='partial';data.bank.directory.person=null;destinations('@alexa')");
  assert.match(partial,/Вставьте полный ID/);
  assert.match(partial,/data-a="joinLink"/);
  assert.doesNotMatch(partial,/data-a="found"/);
  assert.match(app.run("destinations('m1-'+'f'.repeat(32))"),/data-a="found"/);
});

test('local write failure preserves the pending text and reply',async()=>{
 const app=await workspace();
 app.run("chosen=inChat='saved'; globalThis.box={isConnected:true,elements:{text:{focus(){},value:'Сохранить'}}};refreshDraft=resizeMessage=toast=drawReply=()=>{};request=async()=>{result.push(1);throw Error('SQLITE_BUSY')};replies.set(chosen,'parent');enqueueText(box);enqueueText(box)");
 assert.equal(app.run('box.elements.text.value'),'Сохранить');
 await app.run('sending');
 assert.equal(app.run('result.length'),1);
 assert.equal(app.run('box.elements.text.value'),'Сохранить');
 assert.equal(app.run('replies.get(chosen)'),'parent');
});

for(const android of [true,false])test('first contact explains queued attachments on '+(android?'Android':'Web'),async()=>{
  const app=await workspace(android);
  assert.match(app.run('firstMessageHint({firstText:true})'),/Сначала отправьте текст.*Вложения/);
  assert.equal(app.run('firstMessageHint({firstText:false})'),'');
  assert.equal(app.run('firstMessageHint({})'),'');
});

test('request inbox includes only unblocked incoming personal chats',async()=>{
  const app=await workspace();
  app.run("filter='unread';folder='Мои';data.hidePreview=true;data.chats=[{key:'peer:a',incomingRequest:true,folder:'Другая',name:'PrivateName',last:'PrivateText'}]");
  await app.click('requests');
  const inbox=app.run('result[0][1]');
  assert.match(inbox,/Ответить.*Отклонить.*Заблокировать/);
  assert.doesNotMatch(inbox,/PrivateName|PrivateText/);
  assert.equal(app.run(`data.chats=[{key:'peer:a',incomingRequest:true},{key:'peer:b',incomingRequest:true,blocked:true},{key:'peer:c'},{key:'room:d',room:{},incomingRequest:true}];contactRequests().map(c=>c.key).join(',')`),'peer:a');
});

test('a late successful save keeps a failed earlier text and the next draft visible',async()=>{
  const app=await workspace();
  app.run("chosen=inChat='saved'; globalThis.box={isConnected:true,elements:{text:{focus(){},value:'first'}}};refreshDraft=resizeMessage=toast=drawReply=()=>{};request=async(op,v)=>{if(v.text==='first')throw Error('SQLITE_BUSY')};enqueueText(box);box.elements.text.value='second';enqueueText(box);box.elements.text.value='third';drafts.set(chosen,'third')");
  await app.run('sending');
  assert.equal(app.run('box.elements.text.value'),'first\nthird');
  assert.equal(app.run('drafts.get(chosen)'),'first\nthird');
});

test('contact failures keep safe actions without exposing a proxy or profile path',async()=>{
  const app=await workspace();
  assert.equal(app.run("lookupFailure({message:'Сервис занят. Повторите позже'})"),'Сервис занят. Повторите позже');
  assert.equal(app.run("lookupFailure({message:'private-marker/secret'})"),'Не удалось открыть контакт. Проверьте подключение и повторите поиск.');
});

test('retry in the same card after first publication never sends a message',async()=>{
  const app=await workspace();
  app.run(`
    const statusNode={},actionsNode={},opened=[],operations=[];
    const card={isConnected:true,querySelector:q=>q==='[data-lookup-status]'?statusNode:actionsNode};
    const retry={dataset:{},closest:()=>card,disabled:false};
    verifiedDestination={epoch,kind:'Пользователь',id:'m1-'+'a'.repeat(32),panel:card};
    request=async(op,body)=>{
      operations.push([op,body.id]);
      if(operations.length===1)throw Error('Карточка пока не найдена. Попросите друга открыть Nexora и дождаться публикации ID.');
      return {key:'peer:accepted'};
    };
    select=key=>opened.push(key);
    const timers=new Map();
    globalThis.setTimeout=(fn,ms)=>{timers.set(fn,ms);return fn};
    globalThis.clearTimeout=fn=>timers.delete(fn);
  `);
  await app.run("action('confirmDestination',retry)");
  assert.equal(app.run('opened.length'),0);
  assert.equal(app.run('retry.textContent'),'Повторить');
  assert.match(app.run('statusNode.textContent'),/Карточка пока не найдена/);
  app.run("for(const [fn,ms] of timers)if(ms<=10000)fn()");
  assert.match(app.run('statusNode.textContent'),/Карточка пока не найдена/);
  assert.equal(app.run('retry.textContent'),'Повторить');
  assert.equal(app.run('retry.disabled||actionsNode.hidden'),false);
  assert.equal(app.run('verifiedDestination.id'),'m1-'+'a'.repeat(32));
  await app.run("action('confirmDestination',retry)");
  assert.equal(app.run('opened.join()'),'peer:accepted');
  assert.equal(app.run("operations.map(([op])=>op).join()"),'begin_contact,begin_contact');
  assert.equal(app.run('operations[0][1]===operations[1][1]&&operations[0][1]===verifiedDestination.id'),true);
});

test('delayed diagnostics cannot overwrite the next contact search',async()=>{
  const app=await workspace();
  app.run(`
    const statusNode={textContent:''},actionsNode={hidden:false};
    const card={isConnected:true,querySelector:q=>q==='[data-lookup-status]'?statusNode:actionsNode};
    const retry={dataset:{},closest:()=>card,disabled:false};
    verifiedDestination={epoch,kind:'Пользователь',id:'synthetic',panel:card};
    let answer;
    request=async op=>{
      if(op==='diagnose')return new Promise(resolve=>answer=resolve);
      if(op==='begin_contact')throw Error('Сервис занят. Повторите позже');
      throw Error('unexpected contact operation');
    };
    globalThis.setTimeout=()=>1;globalThis.clearTimeout=()=>{};
    const pendingCheck=action('checkLookup',{dataset:{}});
  `);
  await app.run("action('confirmDestination',retry)");
  assert.equal(app.run("statusNode.textContent"),'Сервис занят. Повторите позже');
  await app.run("answer({result:'stale'});pendingCheck");
  assert.equal(app.run("statusNode.textContent"),'Сервис занят. Повторите позже');
  assert.equal(app.run('actionsNode.hidden||retry.disabled'),false);
});

test('connection checks poll only the issued ticket and start fresh on retry',async()=>{
  const app=await workspace();
  app.run(`
    const statusNode={textContent:''},card={isConnected:true,querySelector:()=>statusNode};
    const button={dataset:{},disabled:false},tickets=[];
    verifiedDestination={epoch,kind:'Пользователь',id:'synthetic',panel:card};
    globalThis.setTimeout=fn=>fn();
    request=async(op,body)=>{
      if(op!=='diagnose')throw Error('wrong operation');
      tickets.push(body.ticket||'-');
      if(tickets.length===1)return {pending:true,ticket:'one'};
      if(tickets.length===2)return {pending:true,ticket:'other'};
      if(tickets.length===3)return {pending:true,ticket:'two'};
      return {result:'current'};
    };
  `);
  await app.run("action('checkLookup',button)");
  assert.equal(app.run("tickets.join(',')"),'-,one');
  assert.match(app.run('statusNode.textContent'),/Не удалось/);
  assert.equal(app.run('button.disabled'),false);
  await app.run("action('checkLookup',button)");
  assert.equal(app.run("tickets.join(',')"),'-,one,-,two');
  assert.equal(app.run('statusNode.textContent'),'current');
});
