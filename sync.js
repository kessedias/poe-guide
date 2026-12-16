'use strict';
(() => {
  const MAX = 1024 * 1024;
  const $s = id => document.getElementById(id);
  let current, candidate, selection=0;
  const clean = v => typeof v === 'string' && v.length <= 10000;
  function isCampaign(b) { try { const u=new URL(b.link); return u.protocol==='https:' && u.hostname==='mobalytics.gg' && !u.port && !u.username && !u.password && u.pathname.replace(/\/$/,'')==='/poe-2/builds/anthonys-vampire-queen' && /\bcampaign\s+variant\b/i.test(b.name); } catch { return false; } }
  function parse(raw) {
    if (raw.length > MAX) throw Error('Arquivo maior que 1 MB.');
    let b; try { b = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { throw Error('Arquivo JSON .build inválido.'); }
    if (!b || typeof b !== 'object' || Array.isArray(b) || !clean(b.name) || !b.name.trim() || !clean(b.ascendancy) || !Array.isArray(b.skills) || !Array.isArray(b.passives) || !Array.isArray(b.inventory_slots)) throw Error('A build precisa ter nome, ascendência, gemas, passivas e equipamentos.');
    if ([b.skills,b.passives,b.inventory_slots].some(a => a.length > 2000)) throw Error('Arquivo contém entradas demais.');
    for (const p of b.passives) if (!(clean(p) || (p && clean(p.id)))) throw Error('Identificador de passiva inválido.');
    for (const s of b.skills) if (!(clean(s) || (s && clean(s.id) && (!s.support_skills || (Array.isArray(s.support_skills) && s.support_skills.length <= 50 && s.support_skills.every(x => clean(x) || (x && clean(x.id)))))))) throw Error('Identificador de gema inválido.');
    for (const item of b.inventory_slots) if (!item || !clean(item.inventory_id) || (item.additional_text !== undefined && !clean(item.additional_text))) throw Error('Equipamento inválido.');
    return b;
  }
  const id = v => typeof v === 'string' ? v : v.id;
  const metadata = v => typeof v === 'string' ? '' : [v.level_interval !== undefined ? `nível: ${JSON.stringify(v.level_interval)}` : '', v.weapon_set !== undefined ? `conjunto: ${v.weapon_set}` : '', v.additional_text ? `nota: ${v.additional_text}` : ''].filter(Boolean).join(' | ');
  const group = (b, kind) => kind === 'skills' ? b.skills : kind === 'passives' ? b.passives : b.inventory_slots;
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
  function draw() {
    $s('snapshot-name').textContent = `Referência ativa: ${current.name} · ${current.ascendancy}`;
    list($s('snapshot-skills'),current.skills.map(x => `${id(x)} ${metadata(x)}${x.support_skills?.length ? ' | Suportes: ' + x.support_skills.map(s=>`${id(s)} ${metadata(s)}`).join(', ') : ''}`),'Nenhuma gema.');
    list($s('snapshot-passives'),current.passives.map(x => `${id(x)} ${metadata(x)}`),'Nenhuma passiva.');
    list($s('snapshot-equipment'),current.inventory_slots.map(x => `${x.inventory_id} (posição ${x.slot_x || 0}, ${x.slot_y || 0}): ${x.unique_name || ''} ${metadata(x)}`),'Nenhum equipamento.');
  }
  async function init() {
    try {
      const r=await fetch('/api/build-reference',{cache:'no-store'}), data=await r.json();
      if(!r.ok) { $s('snapshot-recover').hidden=!data.corrupt; throw Error(data.error || 'Referência indisponível.'); }
      current=parse(JSON.stringify(data.build)); $s('snapshot-recover').hidden=true;
      draw(); return true;
    } catch(e) { $s('snapshot-status').textContent=`Não foi possível abrir a referência: ${e.message}`; return false; }
  }
  $s('snapshot-file').addEventListener('change',async event => {
    const thisSelection=++selection; candidate=null; $s('snapshot-confirm').disabled=true; $s('snapshot-diff').replaceChildren();
    const file=event.target.files[0]; if(!file) return;
    try {
      if(file.size>MAX) throw Error('Arquivo maior que 1 MB.');
      const b=parse(await file.text()); if(thisSelection!==selection) return; if(!current) throw Error('Referência inicial indisponível.');
      if(new TextEncoder().encode(JSON.stringify(b)).length>MAX) throw Error('Dados convertidos excedem 1 MB.');
      if(typeof b.link!=='string' || !b.link.trim()) throw Error('Arquivo sem link de origem; exporte novamente a variante de campanha.');
      if(!isCampaign(b) || b.ascendancy!==current.ascendancy) throw Error('Link, variante de campanha ou ascendência diferem da build original.');
      candidate=b;
      const nameChange=document.createElement('p'); nameChange.textContent=`Nome anterior: ${current.name} | Novo nome: ${b.name}`; $s('snapshot-diff').append(nameChange);
      for(const [kind,title] of [['skills','Gemas'],['passives','Passivas'],['inventory_slots','Equipamentos']]) {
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
    try { await post('/api/build-reference',{build:approved}); current=approved; candidate=null; draw(); $s('snapshot-file').value=''; $s('snapshot-diff').replaceChildren(); $s('snapshot-status').textContent='Referência local atualizada. As instruções fixas do painel precisam ser revisadas separadamente.'; }
    catch(e) { $s('snapshot-confirm').disabled=false; $s('snapshot-status').textContent=e.message; }
    finally { $s('snapshot-file').disabled=false; }
  });
  $s('snapshot-recover').addEventListener('click',async()=>{
    if(!confirm('Restaurar a referência original? Uma cópia da referência inválida será preservada na pasta do guia.')) return;
    try {await post('/api/build-recover',{confirm:true}); if(await init()) $s('snapshot-status').textContent='Referência original restaurada; uma cópia da anterior foi preservada.';}
    catch(e) {$s('snapshot-status').textContent=e.message;}
  });
  init();
})();
