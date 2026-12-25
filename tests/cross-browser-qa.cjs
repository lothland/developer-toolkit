'use strict';
const { chromium, firefox, webkit }=require('playwright');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const selected=process.argv[2],root=path.resolve(process.argv[3]||'.');
const engines={chromium,firefox,webkit};
if(!Object.hasOwn(engines,selected))throw Error('Expected chromium, firefox or webkit');
const files=new Map([['/','index.html'],['/index.html','index.html'],['/src/toolkit.js','src/toolkit.js'],['/src/app.js','src/app.js'],['/src/style.css','src/style.css']]);
const media={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=createServer(async(req,res)=>{
  const filename=files.get(req.url);
  if(req.method!=='GET'||!filename){res.writeHead(404).end();return;}
  try{const data=await readFile(path.join(root,filename));res.writeHead(200,{'Content-Type':media[path.extname(filename)],'Cache-Control':'no-store'}).end(data)}catch{res.writeHead(500).end();}
});
function say(name,ok){assert.ok(ok,name);console.log('PASS '+name)}
const wait=async p=>p.waitForFunction(()=>!document.getElementById('status').textContent.includes('Processing locally…'));
async function runContext(browser,base,viewport,isFile=false){
  const small=viewport.width<=700;
  const opts={viewport,hasTouch:small,deviceScaleFactor:1,serviceWorkers:'block'};
  if(selected!=='firefox')opts.isMobile=small;
  const context=await browser.newContext(opts);
  let p;
  const unexpected=[],pageErrors=[];
  try{
    // Only the actual test web server is allowed. A resource not on this origin
    // (or not from the file tree in the direct-file probe) is counted and aborted.
    await context.route('**/*',async route=>{
      let u=route.request().url();
      const permitted=isFile?u.startsWith(pathToFileURL(root+'/').href):u.startsWith(base);
      if(!permitted){unexpected.push(u.replace(/\?.*$/,''));await route.abort();return;}
      await route.continue();
    });
    p=await context.newPage();p.on('pageerror',e=>pageErrors.push(e.message));
    await p.goto(isFile?pathToFileURL(path.join(root,'index.html')).href:base+'index.html');
    await p.locator('#mode option').first().waitFor({state:'attached',timeout:10000});
    const label=selected+' '+viewport.width+'px '+(isFile?'file':'http');
    const check=(name,ok)=>say(label+' '+name,ok);
    const get=()=>p.locator('#output').inputValue();
    const status=()=>p.locator('#status').innerText();
    const tool=async id=>p.locator('[data-tool="'+id+'"]').click();
    const sample=async()=>p.locator('#sample').click();
    const run=async()=>{await p.locator('#run').click();await wait(p)};
    check('no viewport overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    check('responsive grid',await p.evaluate(small=>getComputedStyle(document.querySelector('.editors')).gridTemplateColumns.split(' ').length===(small?1:2),small));
    await sample();await run();check('JSON exact token and validity',(await get()).includes('9007199254740993')&&(await status()).startsWith('Valid JSON'));
    await p.locator('#input').fill('{');await run();check('invalid JSON error with clear result',(await status()).includes('Invalid JSON')&&(await get())==='');
    await tool('csv');await sample();await run();check('CSV width mismatch',JSON.parse(await get()).widthMismatchCount===1);
    await p.locator('#mode').selectOption('tab');await sample();await run();check('TSV width mismatch',JSON.parse(await get()).widthMismatchCount===1);
    await tool('codec');await sample();await run();const enc=await get();
    await p.locator('#mode').selectOption('base64-decode');await p.locator('#input').fill(enc);await run();check('UTF-8 roundtrip',(await get())==='Hello, ලෝකය 🌍');
    await p.locator('#mode').selectOption('url-encode');await p.locator('#input').fill('a&b');await run();check('URI component encoding',(await get())==='a%26b');
    await tool('hash');await sample();await run();check('SHA-256 text',(await get())==='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    await p.locator('#mode').selectOption('file');await p.locator('#file').setInputFiles({name:'synthetic.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});await run();check('SHA-256 local file',(await get())==='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    await tool('release');await sample();await run();check('release scan synthetic findings',JSON.parse(await get()).totalFindings===3);
    const fake='synthetic-example-only-value';await p.locator('#input').fill('password='+fake);await run();check('release scan redacted',(await get()).includes('possible-api-secret')&&!(await get()).includes(fake));
    await p.locator('#clear').click();check('Clear',(await get())===''&&(await p.locator('#input').inputValue())==='');
    await tool('json');await sample();await run();await p.locator('#copy').click();await p.waitForFunction(()=>/Copied|selected/.test(document.getElementById('status').textContent));
    const copied=await status();check('Copy or visible manual selection fallback',copied.includes('Copied')||(copied.includes('selected')&&await p.locator('#output').evaluate(el=>el.selectionEnd>el.selectionStart)));
    check('zero nonlocal application requests',unexpected.length===0);
    check('no runtime exceptions',pageErrors.length===0);
    if(!isFile)check('no storage keys in fresh context',await p.evaluate(()=>localStorage.length===0&&sessionStorage.length===0));
    console.log('CONTEXT_PASS '+label);
  }finally{await context.close()}
}
(async()=>{
  await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
    browser=await engines[selected].launch({headless:true});
    for(const viewport of [{width:1360,height:900},{width:390,height:844},{width:320,height:700}])await runContext(browser,base,viewport);
    // Separate direct-file probe. Report any restriction honestly, but
    // keep HTTP matrix independent; local loopback is the supported route.
    try{await runContext(browser,base,{width:1360,height:900},true);console.log('DIRECT_FILE_PASS '+selected)}
    catch(e){console.log('DIRECT_FILE_LIMIT '+selected+' '+e.message)}
    console.log('HTTP_MATRIX_PASS '+selected);
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e.message);process.exitCode=1});
