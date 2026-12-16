'use strict';
const $ = selector => document.querySelector(selector);
const tasks = [...document.querySelectorAll('[data-key]')];
const level = $('#level');
let token = '', initialized = false, saving = false, dirty = false, dirtyLevel = false;
let trackerInitialized = false, trackerSaving = false, trackerDirty = false;
let rewardFingerprint = '', rewardSaving = false;
const number = value => Math.max(1, Math.min(100, Number.parseInt(value, 10) || 1));
const trackerNameField = $('#tracker-name');
function trackerMessage(name, last) {
  if (!name) return 'Informe o nome exato para acompanhar subidas de nível.';
  return last ? `Última subida registrada: nível ${last.level} em ${last.time}.` : `Aguardando a próxima subida de nível de ${name}.`;
}
function render() {
  const n = number(level.value), complete = tasks.filter(x => x.checked).length;
  const percent = tasks.length ? Math.round(complete / tasks.length * 100) : 0;
  $('#percent').textContent = percent;
  $('#bar').style.width = percent + '%';
  $('#level-display').textContent = n;
  $('#count').textContent = `${complete} de ${tasks.length} objetivos`;
}
function change() { if (!initialized) return; render(); dirty = true; save(); }
async function save() {
  if (saving || !dirty || !token) return;
  saving = true; dirty = false;
  const manualLevel = dirtyLevel; dirtyLevel = false;
  const done = Object.fromEntries(tasks.map(x => [x.dataset.key, x.checked]));
  try {
    const res = await fetch('/api/progress', {method:'POST',headers:{'Content-Type':'application/json','X-Guide-Token':token},body:JSON.stringify({level:number(level.value),done,manualLevel})});
    if (!res.ok) throw new Error('save');
    $('#status').textContent = 'Progresso salvo neste computador.';
  } catch { dirty = true; dirtyLevel ||= manualLevel; $('#status').textContent = 'Não foi possível salvar. Verifique o servidor e tente novamente.'; }
  saving = false;
  if (dirty && $('#status').textContent.startsWith('Progresso')) save();
}
async function refresh() {
  try {
    const response = await fetch('/api/state', {cache:'no-store'});
    if (!response.ok) throw new Error('state');
    const state = await response.json(); token = state.token;
    $('#tracker-save').disabled = false;
    if (!initialized) {
      level.value = number(state.progress.level);
      for (const task of tasks) task.checked = !!state.progress.done[task.dataset.key];
      initialized = true; render();
    }
    else if (!saving && !dirty && number(level.value) !== state.progress.level) { level.value=number(state.progress.level); render(); }
    const trackedName = state.tracker?.name || '';
    $('#tracked-character').textContent = trackedName || 'Não configurada';
    $('#character-class').textContent = state.tracker?.class || 'Ainda não identificado no log';
    $('#log-detail').textContent = state.logAvailable ? 'Client.txt conectado' : 'Client.txt não localizado';
    if (!trackerDirty && !trackerSaving && (!trackerInitialized || trackerNameField.value !== trackedName)) trackerNameField.value = trackedName;
    if (!trackerDirty && !trackerSaving) $('#tracker-status').textContent = trackerMessage(trackedName, state.tracker?.last);
    trackerInitialized = true;
    $('#level-source').textContent = state.tracker?.last ? `Nível ${state.tracker.last.level} · ${state.tracker.last.time}` : trackedName ? 'Aguardando uma nova subida de nível.' : 'Sem personagem monitorada; ajuste manual.';
    $('#connection').textContent = state.logAvailable ? 'Log local conectado' : 'Log indisponível';
    $('#connection').parentElement.classList.toggle('is-offline', !state.logAvailable);
    $('#area').textContent = state.scene?.name || 'Nenhuma cena observada';
    $('#area-time').textContent = state.scene ? `${state.scene.time} · Pode estar desatualizada ou ser de outra personagem.` : 'Pode estar desatualizada ou ser de outra personagem.';
    const rewards = Array.isArray(state.rewards) ? state.rewards : [];
    const rewardList = $('#reward-list');
    const fingerprint = JSON.stringify([rewards,state.rewardDone || {}]);
    if (!rewardSaving && fingerprint !== rewardFingerprint) {
      rewardList.replaceChildren();
      for (const reward of rewards) {
        const label = document.createElement('label');
        const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.checked = !!state.rewardDone?.[reward.id];
        const content = document.createElement('span'); content.textContent = `${reward.area} — ${reward.objective}: ${reward.reward}`;
        checkbox.addEventListener('change', async () => {
          if (rewardSaving) { checkbox.checked = !checkbox.checked; return; }
          rewardSaving = true;
          try {
            const response = await fetch('/api/rewards', {method:'POST',headers:{'Content-Type':'application/json','X-Guide-Token':token},body:JSON.stringify({id:reward.id,done:checkbox.checked})});
            if (!response.ok) throw new Error('save');
            $('#reward-status').textContent = 'Recompensa atualizada.';
          } catch { checkbox.checked = !checkbox.checked; $('#reward-status').textContent = 'Não foi possível salvar a recompensa.'; }
          finally { rewardSaving = false; rewardFingerprint = ''; refresh(); }
        });
        label.append(checkbox,content); rewardList.append(label);
      }
      rewardFingerprint = fingerprint;
    }
    $('#reward-empty').hidden = rewards.length > 0;
    if (dirty) save();
  } catch { $('#connection').textContent = 'Servidor indisponível'; $('#connection').parentElement.classList.add('is-offline'); $('#status').textContent = 'Servidor indisponível. Reabra o Guia Web para reconectar.'; }
}
tasks.forEach(task => task.addEventListener('change', change));
trackerNameField.addEventListener('input', () => { trackerDirty = true; $('#tracker-status').textContent = 'Salve o nome para atualizar o acompanhamento.'; });
$('#tracker-form').addEventListener('submit', async event => {
  event.preventDefault();
  trackerSaving = true;
  $('#tracker-save').disabled = true;
  $('#tracker-status').textContent = 'Salvando…';
  try {
    const response = await fetch('/api/tracker', {method:'POST',headers:{'Content-Type':'application/json','X-Guide-Token':token},body:JSON.stringify({name:trackerNameField.value})});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Não foi possível salvar o nome.');
    trackerNameField.value = data.tracker.name;
    trackerDirty = false;
    $('#tracker-status').textContent = trackerMessage(data.tracker.name, null);
    $('#status').textContent = data.tracker.name ? `Acompanhamento ativado para ${data.tracker.name}.` : 'Acompanhamento de personagem desativado.';
    await refresh();
  } catch (error) {
    $('#tracker-status').textContent = error.message || 'Não foi possível salvar o nome.';
  } finally {
    trackerSaving = false;
    $('#tracker-save').disabled = false;
  }
});
$('#item-form').addEventListener('submit', async event => {
  event.preventDefault();
  const text = $('#item-text').value;
  const result = $('#item-result');
  const candidateBox = $('#item-candidate');
  candidateBox.hidden = true;
  if (!text.trim()) { result.textContent = 'Cole o texto completo do item antes de analisar.'; return; }
  result.textContent = 'Analisando…';
  try {
    const response = await fetch('/api/item', {method:'POST',headers:{'Content-Type':'application/json','X-Guide-Token':token},body:JSON.stringify({text})});
    const data = await response.json();
    if (!response.ok) { result.textContent = data.error || 'Não foi possível analisar o item.'; return; }
    if (!data.candidate) { result.textContent = 'Nenhum candidato identificado pelos critérios atuais. Isso não significa que o item seja ruim.'; return; }
    result.textContent = 'Este item merece uma olhada.';
    $('#item-type').textContent = [data.candidate.name, data.candidate.type].filter(Boolean).join(' · ');
    const list = $('#item-matches'); list.replaceChildren();
    for (const match of data.candidate.matches) { const row = document.createElement('li'); row.textContent = `${match.name}: ${match.line}`; list.append(row); }
    candidateBox.hidden = false;
  } catch { result.textContent = 'Não foi possível conectar ao guia. Abra o servidor novamente.'; }
});
level.addEventListener('change', () => { level.value = number(level.value); dirtyLevel = true; change(); });
$('#minus').addEventListener('click', () => { level.value = number(number(level.value) - 1); dirtyLevel = true; change(); });
$('#plus').addEventListener('click', () => { level.value = number(number(level.value) + 1); dirtyLevel = true; change(); });
$('#fullscreen').addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch { $('#status').textContent = 'Tela cheia indisponível no navegador. Experimente pressionar F11.'; }
});
document.addEventListener('fullscreenchange', () => { $('#fullscreen span').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; });
const comparisonRules = [
  ['Vida máxima', /maximum life|vida maxima/],
  ['Resistência a fogo', /(?:fire resistance|resistance to fire|resistencia.{0,25}fogo)/],
  ['Resistência a frio', /(?:cold resistance|resistance to cold|resistencia.{0,25}(?:frio|gelo))/],
  ['Resistência elétrica', /(?:lightning resistance|resistance to lightning|resistencia.{0,25}(?:eletrico|raio|eletricidade))/],
  ['Resistências elementais', /(?:elemental resistances|resistencias? elementais)/],
  ['Velocidade de movimento', /movement speed|velocidade de movimento/],
  ['Velocidade de conjuração', /cast speed|velocidade de conjuracao/],
  ['Dano de magia', /spell damage|dano (?:de )?magia|dano magico/],
  ['Nível de magias', /level of all (?:lightning )?spell skills|nivel de todas as (?:habilidades de )?magias|nivel de todas as habilidades (?:de magia|magicas)/],
  ['Mana máxima', /maximum mana|mana maxima/]
];
function normalizedItem(value) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function readComparedItem(text) {
  const lines = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const head = lines.find(x => /^(item class|classe de item|classe de itens|classe do item)\s*:/i.test(normalizedItem(x)));
  if (!head) throw new Error('Cole o texto completo dos dois itens, incluindo a classe.');
  if (lines.some(x => /^(unidentified|nao identificado)/.test(normalizedItem(x)))) throw new Error('Identifique os dois itens no jogo antes de compará-los.');
  const values = new Map();
  for (const raw of lines) {
    const line = normalizedItem(raw);
    if (!/\d/.test(line) || /\b(?:while|if|per|enquanto|caso|por cada|por nivel|enemy|enemies|inimigos?|monsters?|monstros?)\b/.test(line)) continue;
    for (const [label, rule] of comparisonRules) if (rule.test(line)) { if (!values.has(label)) values.set(label, []); values.get(label).push(raw); break; }
  }
  return {type:head.split(':').slice(1).join(':').trim(), values};
}
$('#compare-form').addEventListener('submit', event => {
  event.preventDefault();
  const output = $('#compare-output'), status = $('#compare-status'); output.replaceChildren();
  try {
    const oldItem = readComparedItem($('#compare-old').value), newItem = readComparedItem($('#compare-new').value);
    const labels = [...new Set([...oldItem.values.keys(), ...newItem.values.keys()])];
    status.textContent = normalizedItem(oldItem.type) === normalizedItem(newItem.type) ? `Comparando: ${oldItem.type}.` : `Tipos diferentes: ${oldItem.type} e ${newItem.type}. Verifique se ocupam o mesmo espaço.`;
    if (!labels.length) { const p = document.createElement('p'); p.textContent = 'Nenhum atributo reconhecido nos dois itens. Confira os textos no jogo.'; output.append(p); return; }
    const table = document.createElement('table'); table.className = 'comparison-table';
    const header = document.createElement('tr');
    for (const value of ['Atributo','Equipado','Novo']) { const th=document.createElement('th'); th.scope='col'; th.textContent=value; header.append(th); }
    table.append(header);
    for (const label of labels) { const row=document.createElement('tr'); for (const value of [label, oldItem.values.get(label)?.join(' / ') || 'Não identificado', newItem.values.get(label)?.join(' / ') || 'Não identificado']) { const cell=document.createElement('td'); cell.textContent=value; row.append(cell); } table.append(row); }
    output.append(table);
  } catch (error) { status.textContent = error.message; }
});
refresh(); setInterval(refresh, 2500);
