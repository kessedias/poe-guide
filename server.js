'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { StringDecoder } = require('string_decoder');
const { evaluate } = require('./item-evaluator');
const areaGuide = require('./area-guide');
const buildReference = require('./build-reference');
const root = __dirname, port = 18972;
const defaultLogs = [
  'D:\\Program Files (x86)\\Steam\\steamapps\\common\\Path of Exile 2\\logs\\Client.txt',
  path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam','steamapps','common','Path of Exile 2','logs','Client.txt')
];
const log = process.env.POE2_LOG_PATH || defaultLogs.find(p => fs.existsSync(p)) || defaultLogs[1];
const progressPath = path.join(root, 'progresso.json');
const rewardsPath = path.join(root, 'recompensas.json');
const token = crypto.randomBytes(32).toString('hex');
let scene = null, logAvailable = false, position = 0, partial = '', polling = false;
let decoder = new StringDecoder('utf8');
const trackerPath = path.join(root, 'personagem.json');
const checkpointNow = () => Math.floor(Date.now() / 1000) * 1000 - 1;
let tracker = {name:(process.env.POE2_CHARACTER || '').trim(), since:checkpointNow(), last:null, class:null};
try { const saved = JSON.parse(fs.readFileSync(trackerPath,'utf8').replace(/^\uFEFF/,'')); if (typeof saved.name === 'string' && Number.isFinite(saved.since)) tracker = saved; }
catch (error) { if (error.code === 'ENOENT' && tracker.name) { try { fs.writeFileSync(trackerPath,JSON.stringify(tracker,null,2),{flag:'wx'}); } catch {} } }
function saveTracker(next) {
  const tmp = path.join(root, '.personagem-' + crypto.randomBytes(8).toString('hex') + '.tmp');
  try { fs.writeFileSync(tmp, JSON.stringify(next, null, 2), {flag:'wx'}); fs.renameSync(tmp, trackerPath); tracker = next; }
  finally { try { fs.unlinkSync(tmp); } catch {} }
}
function readProgress() {
  try { const p = JSON.parse(fs.readFileSync(progressPath, 'utf8').replace(/^\uFEFF/, '')); return {level: Math.min(100, Math.max(1, Number(p.level) || 1)), done: p.done && typeof p.done === 'object' ? p.done : {}}; }
  catch (error) { if (error.code === 'ENOENT') return {level: 1, done: {}}; throw error; }
}
function readRewards() {
  try {
    const value = JSON.parse(fs.readFileSync(rewardsPath, 'utf8').replace(/^\uFEFF/, ''));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Recompensas inválidas');
    return Object.fromEntries(areaGuide.rewards.filter(r => typeof value[r.id] === 'boolean').map(r => [r.id, value[r.id]]));
  } catch (e) { if (e.code === 'ENOENT') return {}; throw e; }
}
function saveReward(data) {
  if (!data || typeof data.done !== 'boolean' || !areaGuide.rewards.some(r => r.id === data.id)) throw new Error('Recompensa inválida');
  const done = readRewards(); done[data.id] = data.done;
  const tmp = path.join(root, '.recompensas-' + crypto.randomBytes(8).toString('hex') + '.tmp');
  try { fs.writeFileSync(tmp, JSON.stringify(done, null, 2), {flag:'wx'}); fs.renameSync(tmp, rewardsPath); }
  finally { try { fs.unlinkSync(tmp); } catch {} }
}
function saveProgress(data) {
  if (!Number.isInteger(data.level) || data.level < 1 || data.level > 100 || !data.done || typeof data.done !== 'object' || Array.isArray(data.done)) throw new Error('Progresso inválido');
  const old = readProgress();
  const allowed = ['planner','spark','frost','chain','orb','weakness','sets','sekhemas','chaos'];
  for (const key of allowed) if (typeof data.done[key] === 'boolean') old.done[key] = data.done[key];
  if (data.manualLevel === true) { old.level = data.level; saveTracker({...tracker, since:checkpointNow(), last:null}); }
  else if (data.automaticLevel === true) old.level = Math.max(old.level,data.level);
  const tmp = path.join(root, '.progresso-' + crypto.randomBytes(8).toString('hex') + '.tmp');
  try { fs.writeFileSync(tmp, JSON.stringify(old, null, 2), {flag: 'wx'}); fs.renameSync(tmp, progressPath); }
  finally { try { fs.unlinkSync(tmp); } catch {} }
}
function readLevelLine(line) {
  if (!tracker.name) return;
  const m = line.match(/^(\d{4})\/(\d\d)\/(\d\d)\s+(\d\d):(\d\d):(\d\d).*\[INFO Client \d+\] : ([^\r\n()]+) \(([^()]+)\) (?:chegou ao n[ií]vel|is now level) (\d{1,3})\s*$/i);
  if (!m || m[7].trim().toLocaleLowerCase() !== tracker.name.toLocaleLowerCase()) return;
  const at = new Date(+m[1], +m[2]-1, +m[3], +m[4], +m[5], +m[6]).getTime(), level = Number(m[9]);
  if (!Number.isFinite(at) || at < tracker.since || level < 1 || level > 100) return;
  const characterClass=m[8].trim();
  if (characterClass && tracker.class !== characterClass) saveTracker({...tracker,class:characterClass});
  if (at === tracker.since && tracker.last && level <= tracker.last.level) return;
  const p = readProgress();
  if (level < p.level) return;
  if (level > p.level) saveProgress({level,done:p.done,automaticLevel:true});
  tracker.since = at; tracker.last = {level,time:m.slice(1,4).join('/')+' '+m.slice(4,7).join(':')};
  saveTracker(tracker);
}
async function pollLog() {
  if (polling) return; polling = true;
  let handle;
  try {
    handle = await fs.promises.open(log, 'r'); const stat = await handle.stat();
    if (stat.size < position) { position = 0; partial = ''; decoder = new StringDecoder('utf8'); }
    if (!position && stat.size > 4194304) position = stat.size - 4194304;
    const size = Math.min(stat.size - position, 262144);
    if (size > 0) {
      const buffer = Buffer.alloc(size), result = await handle.read(buffer, 0, size, position); position += result.bytesRead;
      const lines = (partial + decoder.write(buffer.subarray(0, result.bytesRead))).split('\n'); partial = lines.pop().slice(-2048);
      for (const line of lines) {
        readLevelLine(line);
        const match = line.match(/^(\d{4}\/\d\d\/\d\d\s+\d\d:\d\d:\d\d).*\[SCENE\] Set Source \[([^\]]+)\]/);
        if (match && match[2] !== '(unknown)') scene = {name: match[2], time: match[1]};
      }
    }
    logAvailable = true;
  } catch { logAvailable = false; } finally { if (handle) await handle.close(); polling = false; }
}
function send(res, code, obj) { res.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(JSON.stringify(obj)); }
const files = {'/': ['index.html','text/html'], '/style.css':['style.css','text/css'], '/app.js':['app.js','text/javascript'], '/sync.js':['sync.js','text/javascript'], '/referencia.build':['referencia.build','application/json']};
const server = http.createServer((req,res) => {
  if (req.headers.host !== `127.0.0.1:${port}`) return send(res, 403, {error:'Acesso negado'});
  if (req.method === 'GET' && files[req.url]) {
    const [file, type] = files[req.url];
    fs.readFile(path.join(root,file), (err,data) => { if(err) return send(res,500,{error:'Arquivo indisponível'}); res.writeHead(200, {'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff'}); res.end(data); }); return;
  }
  if (req.method === 'GET' && req.url === '/api/state') { try { return send(res,200,{scene,logAvailable,progress:readProgress(),tracker,token,rewards:areaGuide.rewards,rewardDone:readRewards()}); } catch { return send(res,500,{error:'Não foi possível ler os dados locais; os arquivos foram preservados.'}); } }
  if (req.method === 'GET' && req.url === '/api/build-reference') {
    try { return send(res,200,buildReference.read()); } catch(e) { return send(res,500,{error:e.message,corrupt:!!e.corrupt}); }
  }
  if (req.method === 'POST' && (req.url === '/api/build-reference' || req.url === '/api/build-recover')) {
    if (req.headers.origin !== `http://127.0.0.1:${port}` || req.headers['x-guide-token'] !== token || req.headers['content-type'] !== 'application/json') return send(res,403,{error:'Acesso negado'});
    let chunks=[],bytes=0,oversized=false;
    req.on('data',c=>{bytes+=c.length;if(bytes>2097152) oversized=true;else chunks.push(c);});
    req.on('end',()=>{try {if(oversized)return send(res,413,{error:'Arquivo maior que 1 MB.'}); const body=JSON.parse(Buffer.concat(chunks).toString('utf8')); if(req.url==='/api/build-recover') {if(body.confirm!==true) throw Error('Confirmação necessária.');buildReference.recover();} else buildReference.save(body.build); return send(res,200,{ok:true});}catch(e){return send(res,400,{error:e.message || 'Não foi possível salvar a referência.'});}}); return;
  }
  if (req.method === 'POST' && req.url === '/api/rewards') {
    if (req.headers.origin !== `http://127.0.0.1:${port}` || req.headers['x-guide-token'] !== token || req.headers['content-type'] !== 'application/json') return send(res,403,{error:'Acesso negado'});
    let body='', tooLarge=false;
    req.on('data', c => { if (body.length + c.length > 4096) tooLarge=true; else body += c; });
    req.on('end', () => { try { if(tooLarge) return send(res,413,{error:'Pedido muito grande.'}); saveReward(JSON.parse(body)); return send(res,200,{ok:true}); } catch { return send(res,400,{error:'Não foi possível salvar a recompensa.'}); } }); return;
  }
  if (req.method === 'POST' && req.url === '/api/tracker') {
    if (req.headers.origin !== `http://127.0.0.1:${port}` || req.headers['x-guide-token'] !== token || req.headers['content-type'] !== 'application/json') return send(res,403,{error:'Acesso negado'});
    let chunks=[], bytes=0, tooLarge=false;
    req.on('data', c => { bytes += c.length; if (bytes > 4096) tooLarge=true; else chunks.push(c); });
    req.on('end', () => {
      try {
        if (tooLarge) return send(res,413,{error:'Nome muito grande.'});
        const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (typeof body.name !== 'string') throw Error('Informe um nome de personagem.');
        const name=body.name.trim();
        if (name.length > 100 || /[\u0000-\u001f\u007f]/.test(name)) throw Error('Use um nome de até 100 caracteres, sem quebras de linha.');
        const sameCharacter=name.toLocaleLowerCase()===tracker.name.toLocaleLowerCase();
        const next={...tracker,name,since:checkpointNow(),last:null,class:sameCharacter?(tracker.class || null):null};
        saveTracker(next);
        return send(res,200,{ok:true,tracker});
      } catch(e) { return send(res,400,{error:e.message || 'Não foi possível salvar o nome.'}); }
    }); return;
  }
  if (req.method === 'POST' && req.url === '/api/item') {
    if (req.headers.origin !== `http://127.0.0.1:${port}` || req.headers['x-guide-token'] !== token || req.headers['content-type'] !== 'application/json') return send(res,403,{error:'Acesso negado'});
    let chunks=[], bytes=0, tooLarge=false;
    req.on('data', chunk => { bytes += chunk.length; if (bytes > 100000) tooLarge=true; else chunks.push(chunk); });
    req.on('end', () => { try {
      if (tooLarge) return send(res,413,{error:'Texto muito grande.'});
      const {text} = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (typeof text !== 'string' || !text.trim() || text.length > 20000 || !/^(item class|classe d[oe] it(?:em|ens))\s*:/im.test(text.normalize('NFD').replace(/[\u0300-\u036f]/g,''))) return send(res,400,{error:'Cole o texto completo de um item copiado no jogo.'});
      const active=buildReference.read().build;
      let known=false;
      try { const u=new URL(active && active.link); known=u.protocol==='https:' && u.hostname==='mobalytics.gg' && u.pathname.replace(/\/$/,'')==='/poe-2/builds/anthonys-vampire-queen' && active.ascendancy==='Witch2' && /\bcampaign\s+variant\b/i.test(active.name); } catch {}
      if(!known) return send(res,422,{error:'A análise automática só está disponível para a variante compatível. Para outra build, compare os atributos manualmente.'});
      return send(res,200,{candidate:evaluate(text)});
    } catch { return send(res,400,{error:'Não foi possível interpretar o texto.'}); } }); return;
  }
  if (req.method === 'POST' && req.url === '/api/progress') {
    if (req.headers.origin !== `http://127.0.0.1:${port}` || req.headers['x-guide-token'] !== token || req.headers['content-type'] !== 'application/json') return send(res,403,{error:'Acesso negado'});
    let body=''; req.on('data', c => { body += c; if(body.length > 8192) req.destroy(); });
    req.on('end', () => { try { saveProgress(JSON.parse(body)); send(res,200,{ok:true}); } catch { send(res,500,{error:'Não foi possível salvar; confira progresso.json e as permissões.'}); } }); return;
  }
  send(res,404,{error:'Não encontrado'});
});
server.on('error', e => { console.error('Não foi possível abrir o servidor local:', e.message); process.exitCode = 1; });
server.listen(port,'127.0.0.1',()=> { console.log(`Guia local: http://127.0.0.1:${port} — feche esta janela para encerrar.`); pollLog(); setInterval(pollLog,1500); });
