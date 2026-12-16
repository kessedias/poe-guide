'use strict';
(() => {
  const MAX = 1024 * 1024;
  const $s = id => document.getElementById(id);
  let current, candidate, selection=0;
  const clean = v => typeof v === 'string';
  const idString = v => clean(v) && v.trim().length > 0;
  const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const uint = v => Number.isInteger(v) && v >= 0;
  const validInterval = v => uint(v) || (Array.isArray(v) && v.every(uint));
  function validMetadata(v, allowWeaponSet=false) {
    return (!('level_interval' in v) || v.level_interval == null || validInterval(v.level_interval)) &&
      (!allowWeaponSet || !('weapon_set' in v) || v.weapon_set == null || (uint(v.weapon_set) && v.weapon_set <= 2)) &&
      (!('additional_text' in v) || v.additional_text == null || clean(v.additional_text));
  }
  const validEntry = (v, allowWeaponSet=false) => idString(v) || (record(v) && idString(v.id) && validMetadata(v,allowWeaponSet));
  function parse(raw) {
    if (raw.length > MAX) throw Error('Arquivo maior que 1 MB.');
    let b; try { b = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { throw Error('Arquivo JSON .build inválido.'); }
    if (!record(b) || !idString(b.name)) throw Error('A build precisa ter um nome válido.');
    for (const key of ['author','link','description','ascendancy']) if (b[key] != null && !clean(b[key])) throw Error(`Campo inválido: ${key}.`);
    for (const key of ['skills','passives','inventory_slots']) if (b[key] != null && !Array.isArray(b[key])) throw Error('Lista inválida: '+key);
    const lists = ['skills','passives','inventory_slots'].map(k=>b[k] || []);
    if (lists.some(a => a.length > 2000)) throw Error('Arquivo contém entradas demais.');
    for (const p of (b.passives || [])) if (!validEntry(p,true)) throw Error('Passiva inválida.');
    for (const s of (b.skills || [])) {
      if (!validEntry(s)) throw Error('Gema inválida.');
      if (record(s) && s.support_skills != null && (!Array.isArray(s.support_skills) || s.support_skills.length > 2000 || !s.support_skills.every(validEntry))) throw Error('Lista de suportes inválida.');
    }
    for (const item of (b.inventory_slots || [])) {
      if (!record(item) || !idString(item.inventory_id) || !validMetadata(item)) throw Error('Equipamento inválido.');
      for (const key of ['slot_x','slot_y']) if (item[key] != null && !uint(item[key])) throw Error(`Campo inválido: ${key}.`);
      if (item.unique_name != null && !clean(item.unique_name)) throw Error('Nome de equipamento inválido.');
    }
    return b;
  }
  const id = v => typeof v === 'string' ? v : v.id;
  const metadata = v => typeof v === 'string' ? '' : [v.level_interval != null ? `nível: ${JSON.stringify(v.level_interval)}` : '', v.weapon_set != null ? `conjunto: ${v.weapon_set}` : '', v.additional_text ? `nota: ${v.additional_text}` : ''].filter(Boolean).join(' | ');
  const ascendancyNames = Object.freeze({Witch2:'Blood Mage'});
  const ascendancyLabel = value => !value ? 'Não informada' : Object.prototype.hasOwnProperty.call(ascendancyNames,value) ? `${ascendancyNames[value]} (${value})` : value;
  const classNames = Object.freeze({Witch:'Bruxa'});
  const classFromAscendancy = value => {
    const prefix=value?.match(/^[A-Za-z]+(?=\d)/)?.[0];
    return prefix ? classNames[prefix] || prefix : 'Não identificada no arquivo';
  };
  const group = (b, kind) => kind === 'skills' ? (b.skills || []) : kind === 'passives' ? (b.passives || []) : (b.inventory_slots || []);
  const itemKey = (x, kind) => kind === 'inventory_slots' ? `${x.inventory_id}:${x.slot_x || 0}:${x.slot_y || 0}` : `${id(x)}:${typeof x === 'object' ? (x.weapon_set || 0) : 0}`;
  const ordered = v => Array.isArray(v) ? v.map(ordered) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k,ordered(v[k])])) : v;
  function digest(b, kind) {
    const map = new Map();
    for (const x of group(b, kind)) { const k=itemKey(x,kind); const val=JSON.stringify(ordered(x)); if (!map.has(k)) map.set(k,[]); map.get(k).push(val); }
    for (const x of map.values()) x.sort(); return map;
  }
  function differences(a,b,kind) {
    const old=digest(a,kind), now=digest(b,kind), out=[];
    for (const k of new Set([...old.keys(),...now.keys()])) {
      if (!old.has(k)) out.push(`Adicionado: ${k} — ${now.get(k).join(' / ')}`);
      else if (!now.has(k)) out.push(`Removido: ${k} — ${old.get(k).join(' / ')}`);
      else if (JSON.stringify(old.get(k)) !== JSON.stringify(now.get(k))) out.push(`Alterado: ${k} | Antes: ${old.get(k).join(' / ')} | Depois: ${now.get(k).join(' / ')}`);
    } return out;
  }
  function list(container, values, empty) {
    container.replaceChildren();
    if (!values.length) { const p=document.createElement('p'); p.textContent=empty; container.append(p); return; }
    const ul=document.createElement('ul');
    for (const text of values) { const li=document.createElement('li'); li.textContent=text; ul.append(li); }
    container.append(ul);
  }
  const shown = value => value == null || value === '' ? '—' : String(value);
  const interval = value => {
    const v=record(value) ? value.level_interval : null;
    return v == null ? '—' : Array.isArray(v) && v.length===2 ? `${v[0]}–${v[1]}` : JSON.stringify(v);
  };
  const weaponSet = value => record(value) && value.weapon_set != null ? `Conjunto ${value.weapon_set}` : '—';
  const extraFields = (value, known) => record(value) ? Object.fromEntries(Object.entries(value).filter(([key])=>!known.has(key))) : {};
  const extraText = (value, known) => {
    const extra=extraFields(value,known);
    return Object.keys(extra).length ? JSON.stringify(extra) : '—';
  };
  function renderTable(container, headings, rows, empty) {
    container.replaceChildren();
    if (!rows.length) { const p=document.createElement('p'); p.textContent=empty; container.append(p); return; }
    const wrapper=document.createElement('div'); wrapper.className='build-table-scroll';
    const table=document.createElement('table'); table.className='build-table';
    const thead=document.createElement('thead'), header=document.createElement('tr');
    for (const heading of headings) { const th=document.createElement('th'); th.scope='col'; th.textContent=heading; header.append(th); }
    thead.append(header); table.append(thead);
    const body=document.createElement('tbody');
    for (const values of rows) {
      const row=document.createElement('tr');
      for (const value of values) {
        const cell=document.createElement('td');
        if (Array.isArray(value) && value.length) {
          const ul=document.createElement('ul'); ul.className='table-list';
          for (const item of value) { const li=document.createElement('li'); li.textContent=shown(item); ul.append(li); }
          cell.append(ul);
        } else cell.textContent=Array.isArray(value) ? '—' : shown(value);
        row.append(cell);
      }
      body.append(row);
    }
    table.append(body); wrapper.append(table); container.append(wrapper);
  }
  function draw() {
    $s('snapshot-name').textContent = `Referência ativa: ${current.name}`;
    $s('build-title').textContent=current.name;
    $s('build-ascendancy').textContent=ascendancyLabel(current.ascendancy);
    $s('build-class').textContent=classFromAscendancy(current.ascendancy);
    $s('build-description').textContent=current.description || 'Dados exibidos conforme o arquivo importado.';
    const legacy=current.link?.replace(/\/$/,'')==='https://mobalytics.gg/poe-2/builds/anthonys-vampire-queen' && current.ascendancy==='Witch2' && /\bcampaign\s+variant\b/i.test(current.name);
    $s('legacy-tasks').hidden=!legacy;
    $s('legacy-progress').hidden=!legacy;
    $s('special-item').hidden=!legacy;
    $s('generic-checklist-info').hidden=legacy;
    const skills=current.skills || [];
    const skillKeys=new Set(['id','level_interval','weapon_set','additional_text','support_skills']);
    renderTable($s('snapshot-skills'),['Habilidade','Intervalo','Conjunto','Suportes','Nota','Outros dados'],skills.map(skill=>[
      id(skill),interval(skill),weaponSet(skill),Array.isArray(skill.support_skills) ? skill.support_skills.map(s=>`${id(s)}${metadata(s) ? ` · ${metadata(s)}` : ''}`) : [],
      record(skill) ? shown(skill.additional_text) : '—',extraText(skill,skillKeys)
    ]),'Nenhuma habilidade no arquivo.');
    const passives=current.passives || [];
    const passiveKeys=new Set(['id','level_interval','weapon_set','additional_text']);
    renderTable($s('snapshot-passives'),['Passiva','Intervalo','Conjunto','Nota','Outros dados'],passives.map(passive=>[
      id(passive),interval(passive),weaponSet(passive),record(passive) ? shown(passive.additional_text) : '—',extraText(passive,passiveKeys)
    ]),'Nenhuma passiva no arquivo.');
    const equipment=current.inventory_slots || [];
    const equipmentKeys=new Set(['inventory_id','slot_x','slot_y','level_interval','unique_name','additional_text']);
    renderTable($s('snapshot-equipment'),['Espaço','Posição','Intervalo','Nome do item','Nota','Outros dados'],equipment.map(item=>[
      item.inventory_id,`${item.slot_x ?? 0}, ${item.slot_y ?? 0}`,interval(item),shown(item.unique_name),shown(item.additional_text),extraText(item,equipmentKeys)
    ]),'Nenhum equipamento no arquivo.');
  }
  async function init() {
    try {
      const r=await fetch('/api/build-reference',{cache:'no-store'}), data=await r.json();
      if(!r.ok) { $s('snapshot-recover').hidden=!data.corrupt; throw Error(data.error || 'Referência indisponível.'); }
      current=data.build ? parse(JSON.stringify(data.build)) : {name:'Nenhuma build importada'}; $s('snapshot-recover').hidden=true;
      draw(); return true;
    } catch(e) { $s('snapshot-status').textContent=`Não foi possível abrir a referência: ${e.message}`; return false; }
  }
  $s('snapshot-file').addEventListener('change',async event => {
    const thisSelection=++selection; candidate=null; $s('snapshot-confirm').disabled=true; $s('snapshot-diff').replaceChildren();
    const file=event.target.files[0]; if(!file) return;
    try {
      if(file.size>MAX) throw Error('Arquivo maior que 1 MB.');
      const b=parse(await file.text()); if(thisSelection!==selection) return; if(!current) current={name:'Nenhuma build importada'};
      if(new TextEncoder().encode(JSON.stringify(b)).length>MAX) throw Error('Dados convertidos excedem 1 MB.');
      candidate=b;
      const changes=document.createElement('section'), changesTitle=document.createElement('h4'); changesTitle.textContent='Informações gerais'; changes.append(changesTitle);
      for(const key of ['name','author','link','description','ascendancy']) {
        if(JSON.stringify(current[key] ?? null) === JSON.stringify(b[key] ?? null)) continue;
        const row=document.createElement('p');
        const before=current[key] ?? 'Não informado', after=b[key] ?? 'Não informado';
        row.textContent=`${key}: ${before} → ${after}`; changes.append(row);
      }
      const knownKeys=new Set(['name','author','link','description','ascendancy','skills','passives','inventory_slots']);
      const extraKeys=[...new Set([...Object.keys(current),...Object.keys(b)])].filter(key=>!knownKeys.has(key));
      for(const key of extraKeys) {
        const before=Object.prototype.hasOwnProperty.call(current,key)?JSON.stringify(current[key]):'Não presente';
        const after=Object.prototype.hasOwnProperty.call(b,key)?JSON.stringify(b[key]):'Não presente';
        if(before===after) continue;
        const row=document.createElement('p'); row.textContent=`${key}: ${before} → ${after}`; changes.append(row);
      }
      $s('snapshot-diff').append(changes);
      for(const [kind,title] of [['skills','Habilidades'],['passives','Passivas'],['inventory_slots','Equipamentos']]) {
        const section=document.createElement('section'), heading=document.createElement('h4'); heading.textContent=title; section.append(heading);
        const body=document.createElement('div'); list(body,differences(current,b,kind),'Sem alterações detectadas.'); section.append(body); $s('snapshot-diff').append(section);
      }
      $s('snapshot-status').textContent='Confira as diferenças e confirme para atualizar a referência local.'; $s('snapshot-confirm').disabled=false;
    } catch(e) { if(thisSelection===selection) $s('snapshot-status').textContent=e.message; }
  });
  async function post(url,body) {
    const state=await fetch('/api/state',{cache:'no-store'}); if(!state.ok) throw Error('Servidor indisponível.'); const auth=await state.json();
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-Guide-Token':auth.token},body:JSON.stringify(body)}), data=await response.json(); if(!response.ok) throw Error(data.error || 'Falha ao salvar.');
  }
  $s('snapshot-confirm').addEventListener('click',async () => {
    if(!candidate) return;
    const approved=candidate; $s('snapshot-confirm').disabled=true; $s('snapshot-file').disabled=true;
    try { await post('/api/build-reference',{build:approved}); current=approved; candidate=null; draw(); $s('snapshot-file').value=''; $s('snapshot-diff').replaceChildren(); $s('snapshot-status').textContent='Build atualizada neste computador.'; }
    catch(e) { $s('snapshot-confirm').disabled=false; $s('snapshot-status').textContent=e.message; }
    finally { $s('snapshot-file').disabled=false; }
  });
  $s('snapshot-recover').addEventListener('click',async()=>{
    if(!confirm('Substituir a referência salva pelo arquivo inicial do guia?')) return;
    try {await post('/api/build-recover',{confirm:true}); if(await init()) $s('snapshot-status').textContent='Arquivo inicial restaurado.';}
    catch(e) {$s('snapshot-status').textContent=e.message;}
  });
  init();
})();
