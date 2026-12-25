/* LOTHLAND Developer Toolkit — original standalone candidate */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LothlandToolkit = Object.freeze(api);
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const TEXT_LIMIT = 1_000_000, FILE_LIMIT = 32 * 1024 * 1024;
  function text(value) {
    if (typeof value !== 'string') throw new Error('Expected text.');
    if (value.length > TEXT_LIMIT) throw new Error('Text exceeds 1,000,000 characters.');
    return value;
  }
  // Validate first, then change only whitespace outside strings. JSON.parse alone
  // would round big integers and discard duplicate keys during reserialization.
  function jsonFormat(input, indent = 2) {
    input = text(input);
    if (![0,2,4].includes(indent)) throw new Error('Indent must be 0, 2, or 4.');
    try { JSON.parse(input); } catch { throw new Error('Invalid JSON syntax. Check delimiters, commas and quoted keys.'); }
    const compact = [];
    let inString = false, escaped = false;
    for (const ch of input) {
      if (inString) {
        compact.push(ch);
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
      } else if (ch === '"') { inString = true; compact.push(ch); }
      else if (!/[\x20\t\n\r]/.test(ch)) compact.push(ch);
    }
    if (!indent) return compact.join('');
    let level = 0, quoted = false, esc = false;
    const out = [];
    let outputLength = 0;
    const push = (...parts) => {
      outputLength += parts.reduce((n,p)=>n+p.length,0);
      if (outputLength > 5_000_000) throw new Error('Formatted output exceeds the safe output limit.');
      out.push(...parts);
    };
    const newline = () => { push('\n', ' '.repeat(level * indent)); };
    for (let i = 0; i < compact.length; i++) {
      const c = compact[i], prev = compact[i-1], next = compact[i+1];
      if (quoted) {
        push(c);
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === '"') quoted = false;
        continue;
      }
      if (c === '"') { quoted = true; push(c); }
      else if (c === '{' || c === '[') {
        push(c);
        if (!((c === '{' && next === '}') || (c === '[' && next === ']'))) {
          if (++level > 200) throw new Error('Pretty formatting supports nesting up to 200 levels.');
          newline();
        }
      } else if (c === '}' || c === ']') {
        if (!((c === '}' && prev === '{') || (c === ']' && prev === '['))) { level--; newline(); }
        push(c);
      } else if (c === ',') { push(c); newline(); }
      else if (c === ':') push(': ');
      else push(c);
      if (out.length > 3_000_000) throw new Error('Formatted output exceeds the safe output limit.');
    }
    const result = out.join('');
    if (result.length > 5_000_000) throw new Error('Formatted output exceeds the safe output limit.');
    return result;
  }
  function csvInspect(input, delimiter = ',') {
    input = text(input);
    if (![',',';','\t'].includes(delimiter)) throw new Error('Choose comma, semicolon, or tab.');
    if (input.charCodeAt(0) === 0xFEFF) input = input.slice(1);
    if (!input.length) throw new Error('CSV is empty.');
    const rows = [];
    let row = [], field = '', state = 'start', ended = false;
    function finishField() {
      if (row.length >= 1000) throw new Error('CSV exceeds 1,000 columns.');
      row.push(field); field = ''; state = 'start';
    }
    function finishRow() {
      finishField();
      if (rows.length >= 20000) throw new Error('CSV exceeds 20,000 rows.');
      rows.push(row); row = [];
    }
    for (let i=0;i<input.length;i++) {
      const c=input[i];
      ended = false;
      if (state==='quoted') {
        if (c==='"') {
          if (input[i+1]==='"') { field+='"'; i++; }
          else state='closed';
        } else field+=c;
        continue;
      }
      if (c===delimiter) { finishField(); continue; }
      if (c==='\r' || c==='\n') { if(c==='\r' && input[i+1]==='\n') i++; finishRow(); ended=true; continue; }
      if (state==='closed') throw new Error('Unexpected character after closing quote at row '+(rows.length+1)+'.');
      if(c==='"') {
        if(state!=='start') throw new Error('Unexpected quote at row '+(rows.length+1)+'.');
        state='quoted';
      } else { field+=c; state='plain'; }
    }
    if(state==='quoted') throw new Error('Unclosed quoted field at row '+(rows.length+1)+'.');
    if(!ended) finishRow();
    const expected=rows[0].length, issues=[], formulaRows=new Set(), seen=new Set(), duplicates=new Set();
    let mismatchCount=0, formulaCells=0, blanks=0;
    for (const h of rows[0]) {
      const key=h.trim().toLowerCase();
      if(!key) blanks++;
      else if(seen.has(key)) duplicates.add(h);
      else seen.add(key);
    }
    rows.forEach((r,i)=>{
      if(r.length!==expected) { mismatchCount++; if(issues.length<50) issues.push({row:i+1,columns:r.length}); }
      for (const cell of r) if (/^[\s]*[=+@-]/.test(cell) || /^[\t\r\n]/.test(cell)) {
        formulaCells++; if(formulaRows.size<50) formulaRows.add(i+1);
      }
    });
    return {rows:rows.length, dataRows:Math.max(0,rows.length-1), headerColumns:expected,
      blankHeaders:blanks, duplicateHeaders:[...duplicates], widthMismatchCount:mismatchCount,
      widthMismatchSample:issues, formulaLikeCells:formulaCells, formulaLikeRowSample:[...formulaRows],
      preview:rows.slice(0,6).map(r=>r.slice(0,20).map(c=>c.length>300?c.slice(0,300)+'…':c)),
      note:'First row treated as header. Formula-like cells may be benign; nothing is executed.'};
  }
  function encode(input, kind) {
    input=text(input);
    const utf8 = new TextEncoder();
    if(kind==='url-encode') return encodeURIComponent(input);
    if(kind==='url-decode') { try{return decodeURIComponent(input);}catch{throw new Error('Invalid percent-encoded text.');} }
    if(kind==='base64-encode') {
      const bytes=utf8.encode(input); let s='';
      for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
      return btoa(s);
    }
    if(kind==='base64-decode') {
      const clean=input.replace(/[\x20\t\r\n]/g,'');
      if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(clean)) throw new Error('Expected standard padded Base64.');
      let raw;
      try {raw=atob(clean); if(btoa(raw)!==clean)throw new Error();}catch{throw new Error('Invalid or noncanonical Base64.');}
      try{return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));}
      catch{throw new Error('Decoded bytes are not valid UTF-8 text.');}
    }
    throw new Error('Unknown encoding mode.');
  }
  async function sha256(input) {
    let bytes;
    if(typeof input==='string') bytes=new TextEncoder().encode(text(input));
    else if(input instanceof ArrayBuffer) bytes=new Uint8Array(input);
    else if(input instanceof Uint8Array) bytes=input;
    else throw new Error('Expected text or bytes.');
    if(bytes.byteLength>FILE_LIMIT) throw new Error('File exceeds 32 MiB.');
    if(!globalThis.crypto?.subtle) throw new Error('SHA-256 requires a browser with Web Crypto (local file or localhost).');
    const digest=await globalThis.crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  }
  // Deliberately does not return matching text or credentials. Heuristic only.
  function releaseCheck(input) {
    input=text(input);
    const rules=[
      ['possible-private-key',/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
      ['possible-github-token',/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
      ['possible-aws-access-id',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
      ['possible-api-secret',/\b(?:api[_-]?key|secret[_-]?key|access[_-]?token|password|client[_-]?secret)\b\s*[:=]\s*["']?[^\s"'<>]{8,}/i],
      ['merge-conflict-marker',/^(?:<{7}|={7}|>{7})(?:\s|$)/],
      ['private-config-reference',/(?:^|[\s"'\/])(?:\.env(?:\.[A-Za-z0-9_-]+)?|wp-config\.php)(?:$|[\s"'\/])/i]
    ];
    const counts={}, findings=[];
    let total=0;
    const lines=input.split(/\r\n|\n|\r/);
    for(let i=0;i<lines.length;i++) for(const [rule,re] of rules) if(re.test(lines[i])) {
      total++; counts[rule]=(counts[rule]||0)+1;
      if(findings.length<200)findings.push({line:i+1,rule});
    }
    return {lines:lines.length, totalFindings:total, counts, findings,
      note:'Heuristic only. Zero findings is not proof of safety. Review dependencies, git history, licenses, privacy and tests separately.'};
  }
  return {TEXT_LIMIT,FILE_LIMIT,jsonFormat,csvInspect,encode,sha256,releaseCheck};
});
