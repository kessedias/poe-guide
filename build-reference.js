'use strict';
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const file=path.join(__dirname,'build-referencia.json'), baseline=path.join(__dirname,'referencia.build');
const clean=v=>typeof v==='string';
const idString=v=>clean(v) && v.trim().length>0;
const record=v=>v && typeof v==='object' && !Array.isArray(v);
const uint=v=>Number.isInteger(v) && v>=0;
const interval=v=>uint(v) || (Array.isArray(v) && v.every(uint));
function metadata(v, allowWeaponSet=false) {
  if (v.level_interval!=null && !interval(v.level_interval)) return false;
  if (allowWeaponSet && v.weapon_set!=null && (!uint(v.weapon_set) || v.weapon_set>2)) return false;
  if (v.additional_text!=null && !clean(v.additional_text)) return false;
  return true;
}
function entry(v, allowWeaponSet=false) { return idString(v) || (record(v) && idString(v.id) && metadata(v,allowWeaponSet)); }
function validate(b) {
  if(!record(b) || !idString(b.name)) throw Error('Build inválida: é necessário um nome.');
  for(const key of ['author','link','description','ascendancy']) if(b[key]!=null && !clean(b[key])) throw Error(`Campo ${key} inválido.`);
  for(const key of ['skills','passives','inventory_slots']) if(b[key]!=null && (!Array.isArray(b[key]) || b[key].length>2000)) throw Error(`Campo ${key} inválido ou com entradas demais.`);
  for(const p of b.passives || []) if(!entry(p,true)) throw Error('Passiva inválida.');
  for(const s of b.skills || []) {
    if(!entry(s)) throw Error('Gema inválida.');
    if(record(s) && s.support_skills!=null && (!Array.isArray(s.support_skills) || s.support_skills.length>2000 || !s.support_skills.every(entry))) throw Error('Suportes inválidos.');
  }
  for(const i of b.inventory_slots || []) {
    if(!record(i) || !idString(i.inventory_id) || !metadata(i)) throw Error('Equipamento inválido.');
    for(const key of ['slot_x','slot_y']) if(i[key]!=null && !uint(i[key])) throw Error(`Campo ${key} inválido.`);
    if(i.unique_name!=null && !clean(i.unique_name)) throw Error('Nome de equipamento inválido.');
  }
  return b;
}
function read() {
  const exists=fs.existsSync(file), source=exists?file:baseline;
  if(!exists && !fs.existsSync(baseline)) return {build:null,source:'nenhuma'};
  try { const stat=fs.statSync(source); if(stat.size>1048576) throw Error('Arquivo maior que 1 MB'); return {build:validate(JSON.parse(fs.readFileSync(source,'utf8').replace(/^\uFEFF/,''))),source:exists?'salva':'original'}; }
  catch(e) { if(exists) { const err=Error('A referência salva está inválida. Você pode restaurar o arquivo inicial, que substituirá a referência atual.'); err.corrupt=true; throw err; } throw e; }
}
function atomic(b) {
  const tmp=path.join(__dirname,'.build-ref-'+crypto.randomBytes(8).toString('hex')+'.tmp');
  try {fs.writeFileSync(tmp,JSON.stringify(b,null,2),{flag:'wx'});fs.renameSync(tmp,file);} finally {try{fs.unlinkSync(tmp)}catch{}}
}
function save(b) { read(); validate(b); const text=JSON.stringify(b); if(Buffer.byteLength(text,'utf8')>1048576) throw Error('Arquivo maior que 1 MB.'); atomic(b); }
function recover() {
  if(!fs.existsSync(file)) throw Error('Nenhuma referência salva para recuperar.');
  if(!fs.existsSync(baseline)) throw Error('A referência original não está disponível.');
  const original=validate(JSON.parse(fs.readFileSync(baseline,'utf8').replace(/^\uFEFF/,'')));
  atomic(original);
}
module.exports={read,save,recover,validate};
