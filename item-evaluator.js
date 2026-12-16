'use strict';
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function evaluate(text) {
  if (typeof text !== 'string' || text.length > 20000) return null;
  const lines = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const typeLine = lines.find(x => /^(item class|classe de item|classe de itens|classe do item)\s*:/i.test(normalize(x)));
  if (!typeLine) return null;
  const type = normalize(typeLine);
  const weapon = /\b(wands?|staves|staff|varinhas?|cajados?)\b/.test(type);
  const gear = /\b(helmets?|body armours?|gloves?|boots?|belts?|rings?|amulets?|foci|focus|elmos?|capacetes?|armaduras? corporais?|peitorais|peitoral|luvas?|botas?|cintos?|aneis|anel|amuletos?|focos?)\b/.test(type);
  if (!weapon && !gear) return null;
  if (lines.some(x => /^(unidentified|nao identificado)/.test(normalize(x)))) return null;
  const rarityIndex = lines.findIndex(x => /^(rarity|raridade)\s*:/.test(normalize(x)));
  const name = rarityIndex >= 0 && lines[rarityIndex + 1] && !/^[-—]+$/.test(lines[rarityIndex + 1]) ? lines[rarityIndex + 1].slice(0, 120) : '';
  const attributes = new Map();
  for (const raw of lines) {
    const line = normalize(raw);
    if (!/[1-9]\d*/.test(line) || /\b(?:reduced|less|reduc\w*|reduz\w*|diminu\w*|menos|lower|penalty|penalidade)\b/.test(line) || /(?:^|\s)-\s*\d/.test(line)) continue;
    if (/\b(?:while|if|per|enquanto|caso|por cada|por nivel|enemy|enemies|inimigos?|monsters?|monstros?|nao|not|cannot)\b/.test(line)) continue;
    let name = '';
    if (weapon && /(?:spell damage|dano (?:de )?magia|dano magico)/.test(line) && /(?:increased|more|aument|mais)/.test(line)) name = 'Dano de magia';
    else if (weapon && /(?:level of all (?:lightning )?spell skills|nivel de todas as (?:habilidades de )?magias|nivel de todas as habilidades (?:de magia|magicas))/.test(line) && /\+\s*[1-9]\d*/.test(line)) name = 'Nível de magias';
    else if (weapon && /(?:cast speed|velocidade de conjuracao)/.test(line) && /(?:increased|aument)/.test(line)) name = 'Velocidade de conjuração';
    else if (gear && /(?:maximum life|vida maxima)/.test(line) && /\+\s*[1-9]\d*/.test(line)) name = 'Vida máxima';
    else if (gear && /(?:resistance|resistencia)/.test(line) && /\+\s*[1-9]\d*/.test(line)) {
      if (/\b(?:fire|fogo)\b/.test(line)) name = 'Resistência a fogo';
      else if (/\b(?:cold|frio|gelo)\b/.test(line)) name = 'Resistência a frio';
      else if (/\b(?:lightning|raio|eletricidade|eletrico)\b/.test(line)) name = 'Resistência a dano elétrico';
      else if (/\b(?:elemental|elementais|elemental resistances)\b/.test(line)) name = 'Resistências elementais';
    }
    else if (/\b(boots?|botas?)\b/.test(type) && /(?:movement speed|velocidade de movimento)/.test(line) && /(?:increased|aument)/.test(line) && /[1-9]\d*/.test(line)) name = 'Velocidade de movimento';
    else if (/\b(rings?|amulets?|aneis|anel|amuletos?)\b/.test(type) && /(?:cast speed|velocidade de conjuracao)/.test(line) && /(?:increased|aument)/.test(line) && /[1-9]\d*/.test(line)) name = 'Velocidade de conjuração';
    else if (/\b(amulets?|amuletos?)\b/.test(type) && /(?:spell damage|dano (?:de )?magia|dano magico)/.test(line) && /(?:increased|aument)/.test(line) && /[1-9]\d*/.test(line)) name = 'Dano de magia';
    if (name && !attributes.has(name)) attributes.set(name, raw);
  }
  if (attributes.size < 2) return null;
  return {name, type: typeLine.split(':').slice(1).join(':').trim(), matches: [...attributes.entries()].map(([name, line]) => ({name, line}))};
}
module.exports = {evaluate};
