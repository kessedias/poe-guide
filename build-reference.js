'use strict';
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const file=path.join(__dirname,'build-referencia.json'), baseline=path.join(__dirname,'referencia.build');
const clean=v=>typeof v==='string' && v.length<=10000;
function isCampaign(b) {
  try { const u=new URL(b.link); return u.protocol==='https:' && u.hostname==='mobalytics.gg' && !u.port && !u.username && !u.password && u.pathname.replace(/\/$/,'')==='/poe-2/builds/anthonys-vampire-queen' && /\bcampaign\s+variant\b/i.test(b.name); } catch { return false; }
}
function validate(b) {
  if(!b || typeof b!=='object' || Array.isArray(b) || !clean(b.name) || !b.name.trim() || !clean(b.ascendancy) || !Array.isArray(b.skills) || !Array.isArray(b.passives) || !Array.isArray(b.inventory_slots)) throw Error('Build inválida: nome, ascendência, gemas, passivas e equipamentos são necessários.');
  if([b.skills,b.passives,b.inventory_slots].some(a=>a.length>2000)) throw Error('Arquivo contém entradas demais.');
  for(const p of b.passives) if(!(clean(p)||(p&&clean(p.id)))) throw Error('Passiva inválida.');
  for(const s of b.skills) if(!(clean(s)||(s&&clean(s.id)&&(!s.support_skills||(Array.isArray(s.support_skills)&&s.support_skills.length<=50&&s.support_skills.every(x=>clean(x)||(x&&clean(x.id)))))))) throw Error('Gema inválida.');
  for(const i of b.inventory_slots) if(!i||!clean(i.inventory_id)||(i.additional_text!==undefined&&!clean(i.additional_text))) throw Error('Equipamento inválido.');
  const orig=JSON.parse(fs.readFileSync(baseline,'utf8').replace(/^\uFEFF/,''));
  if(typeof b.link!=='string' || !b.link.trim()) throw Error('Arquivo sem link de origem; exporte novamente a variante de campanha.');
  if(!isCampaign(b) || b.ascendancy!==orig.ascendancy) throw Error('Link, variante de campanha ou ascendência diferem da build original.');
  return b;
}
function read() {
  const exists=fs.existsSync(file), source=exists?file:baseline;
  try { const stat=fs.statSync(source); if(stat.size>1048576) throw Error('Arquivo maior que 1 MB'); return {build:validate(JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''))),source:exists?'salva':'original'}; }
  catch(e) { if(exists) { const err=Error('Referência salva está inválida. Restaure a original para recuperá-la; uma cópia será preservada.'); err.corrupt=true; throw err; } throw e; }
}
function atomic(b) {
  const tmp=path.join(__dirname,'.build-ref-'+crypto.randomBytes(8).toString('hex')+'.tmp');
  try {fs.writeFileSync(tmp,JSON.stringify(b,null,2),{flag:'wx'});fs.renameSync(tmp,file);} finally {try{fs.unlinkSync(tmp)}catch{}}
}
function save(b) { read(); validate(b); const text=JSON.stringify(b); if(Buffer.byteLength(text,'utf8')>1048576) throw Error('Arquivo maior que 1 MB.'); atomic(b); }
function recover() {
  if(!fs.existsSync(file)) throw Error('Nenhuma referência salva para recuperar.');
  const original=validate(JSON.parse(fs.readFileSync(baseline,'utf8').replace(/^\uFEFF/,'')));
  const backup=path.join(__dirname,'build-referencia-corrompida-'+crypto.randomBytes(8).toString('hex')+'.json');
  fs.copyFileSync(file,backup,fs.constants.COPYFILE_EXCL); atomic(original);
}
module.exports={read,save,recover};
