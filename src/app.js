(function(){
  'use strict';
  const T=window.LothlandToolkit, $=x=>document.getElementById(x);
  const tools={
    json:{title:'JSON Studio',desc:'Validate and format JSON while retaining exact string and number tokens.',label:'Format',modes:[['2','Pretty · 2 spaces'],['4','Pretty · 4 spaces'],['0','Minify']],sample:'{"product":"LOTHLAND Toolkit","version":"0.1.0","id":9007199254740993,"offline":true,"tools":["JSON","CSV","SHA-256"]}',tipTitle:'Preserve the source',tip:'Formatting does not normalize numeric tokens or remove duplicate keys. Syntax validation is not schema validation.'},
    csv:{title:'CSV Inspector',desc:'Inspect delimiter structure, header consistency and potentially unsafe spreadsheet cells.',label:'Delimiter',modes:[['comma','Comma (CSV)'],['semicolon','Semicolon'],['tab','Tab (TSV)']],sample:'order_id,total,currency\n1001,12.50,USD\n1002,5.00,USD\n1003,18.75\n',tipTitle:'Spot mismatches before import',tip:'First row is treated as headers. Preview is limited; the check counts all rows. Formula-like values are flagged, never evaluated.'},
    codec:{title:'Codec Lab',desc:'Convert text to and from standard Base64 and URL percent encoding.',label:'Operation',modes:[['base64-encode','Base64 encode'],['base64-decode','Base64 decode'],['url-encode','URL encode'],['url-decode','URL decode']],sample:'Hello, ලෝකය 🌍',tipTitle:'Encoding is not encryption',tip:'Base64 is reversible and does not protect sensitive text. URL encoding is for individual URI components.'},
    hash:{title:'Integrity Check',desc:'Generate a SHA-256 fingerprint for text or a selected local file.',label:'Source',modes:[['text','Text (UTF-8)'],['file','File bytes']],sample:'abc',tipTitle:'Verify integrity, not identity',tip:'Compare the fingerprint with a trusted expected value. A hash alone does not prove a file came from its claimed author.'},
    release:{title:'Release Preflight',desc:'Find some common risky patterns in source or configuration text before sharing it.',label:'Check',modes:[['scan','Heuristic text review']],sample:'<<<<<<< feature-branch\nconst release = "0.1.0";\n>>>>>>> main\n# Review .env before release',tipTitle:'A useful first pass, not a guarantee',tip:'Reports line numbers and rule names only. It does not scan your computer, git history, dependencies or encrypted data. Review those separately.'}
  };
  let active='json', sequence=0;
  const input=$('input'), output=$('output'), mode=$('mode'), file=$('file'), status=$('status');
  const setStatus=(text,type='')=>{status.textContent=text;status.className='status'+(type?' '+type:'');};
  const count=()=>{$('input-count').textContent=input.value.length.toLocaleString('en-US')+' characters';};
  const invalidate=()=>{sequence++;output.value='';$('copy').disabled=true;setStatus('Ready. Run the selected tool.');};
  function sourceChanged(){
    $('filebar').hidden=!(active==='hash'&&mode.value==='file');
    input.disabled=active==='hash'&&mode.value==='file';
    input.placeholder=input.disabled?'Select a local file above.':'Paste text here…';
    invalidate();
  }
  function pick(tool){
    if(!Object.hasOwn(tools,tool))return;
    active=tool;const cfg=tools[tool];
    document.querySelectorAll('[data-tool]').forEach(b=>{if(b.dataset.tool===tool)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    $('title').textContent=cfg.title;$('desc').textContent=cfg.desc;$('mode-label').textContent=cfg.label;
    $('tip-title').textContent=cfg.tipTitle;$('tip').textContent=cfg.tip;
    mode.replaceChildren(...cfg.modes.map(([value,label])=>new Option(label,value)));
    input.value='';file.value='';$('file-info').textContent='';count();sourceChanged();
  }
  document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>pick(b.dataset.tool)));
  mode.addEventListener('change',sourceChanged);
  input.addEventListener('input',()=>{count();invalidate();});
  file.addEventListener('change',()=>{const f=file.files[0];$('file-info').textContent=f?f.name+' · '+f.size.toLocaleString('en-US')+' bytes':'';invalidate();});
  $('sample').addEventListener('click',()=>{
    const cfg=tools[active];
    if(active==='hash'&&mode.value==='file'){mode.value='text';sourceChanged();}
    input.value=active==='codec'&&mode.value==='base64-decode'?'SGVsbG8=':active==='codec'&&mode.value==='url-decode'?'Hello%20world%21':active==='csv'&&mode.value!=='comma'?cfg.sample.replaceAll(',',mode.value==='tab'?'\t':';'):cfg.sample;
    count();invalidate();
  });
  $('clear').addEventListener('click',()=>{input.value='';file.value='';$('file-info').textContent='';count();invalidate();});
  $('run').addEventListener('click',async()=>{
    const ticket=++sequence, selected=active, selectedMode=mode.value, value=input.value;
    output.value='';$('copy').disabled=true;setStatus('Processing locally…');
    try{
      let result,summary='Completed locally.';
      if(selected==='json'){result=T.jsonFormat(value,Number(selectedMode));summary='Valid JSON · '+result.length.toLocaleString('en-US')+' output characters.';}
      else if(selected==='csv'){const report=T.csvInspect(value,{comma:',',semicolon:';',tab:'\t'}[selectedMode]);result=JSON.stringify(report,null,2);summary=report.rows+' rows · '+report.widthMismatchCount+' width mismatches · '+report.formulaLikeCells+' formula-like cells.';}
      else if(selected==='codec'){result=T.encode(value,selectedMode);}
      else if(selected==='hash'){
        if(selectedMode==='file'){const f=file.files[0];if(!f)throw Error('Select a file first.');if(f.size>T.FILE_LIMIT)throw Error('File exceeds 32 MiB.');result=await T.sha256(await f.arrayBuffer());}
        else result=await T.sha256(value);
        summary='SHA-256 · 64 hexadecimal characters.';
      }else if(selected==='release'){const report=T.releaseCheck(value);result=JSON.stringify(report,null,2);summary=report.totalFindings+' potential findings · manual review still required.';}
      if(ticket!==sequence)return;
      output.value=result;$('copy').disabled=result.length===0;setStatus(summary,'ok');
    }catch(e){if(ticket===sequence)setStatus(e instanceof Error?e.message:'Unable to process input.','error');}
  });
  $('copy').addEventListener('click',async()=>{
    if(!output.value)return;
    const ticket=sequence;
    try{await navigator.clipboard.writeText(output.value);if(ticket===sequence)setStatus('Copied to clipboard.','ok');}
    catch{if(ticket!==sequence)return;output.focus();output.select();setStatus('Result selected. Use Ctrl+C or Copy in your browser.');}
  });
  pick('json');
})();
