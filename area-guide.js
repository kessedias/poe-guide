'use strict';
// As recompensas são referências de campanha; entrada na área não prova conclusão.
const source = 'https://mobalytics.gg/poe-2/builds/anthonys-vampire-queen';
const rewards = [
  {id:'beira', area:'Clareira / Clearfell', objective:'Derrotar Beira da Matilha Podre', reward:'+10% de resistência a frio'},
  {id:'crowbell', area:'Campos de Caça / Hunting Grounds', objective:'Derrotar Sino-Corvo', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'spirit', area:'Freythorn', objective:'Derrotar o Rei nas Névoas', reward:'+30 de Espírito'},
  {id:'una', area:'Terras Agrícolas de Ogham / Ogham Farmlands', objective:'Encontrar o alaúde de Una e concluir a missão', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'candlemass', area:'Mansão de Ogham / Ogham Manor', objective:'Derrotar Candelário (Candlemass) e usar a recompensa', reward:'+20 de vida máxima'},
  {id:'sekhemas', area:'Ato 2 · Prova dos Sekhemas', objective:'Completar a primeira prova; o autor recomenda Grasping Wounds', reward:'Primeira ascendência de Blood Mage'},
  {id:'kabala', area:'Ato 2 · Keth', objective:'Derrotar Kabala, Rainha Constritora', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'medallion', area:'Ato 2 · Vale dos Titãs', objective:'Usar o medalhão e conferir as opções no jogo', reward:'Escolha uma recompensa disponível no jogo'},
  {id:'letter', area:'Ato 2 · Deshar', objective:'Encontrar e entregar A Carta Final', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'garukhan', area:'Ato 2 · Espirais de Deshar', objective:'Encontrar as Irmãs de Garukhan', reward:'+10% de resistência a raio'},
  {id:'silverfist', area:'Ato 3 · Ruínas da Selva', objective:'Derrotar Poderoso Punho-de-Prata', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'venom', area:'Ato 3 · Criptas de Veneno', objective:'Entregar a poção e conferir a escolha no jogo', reward:'O guia recomenda regeneração de mana'},
  {id:'blackjaw', area:'Ato 3 · Maquinário de Jiquani', objective:'Derrotar Mandíbula Negra', reward:'+10% de resistência a fogo'},
  {id:'ignagduk', area:'Ato 3 · Pântano de Azak', objective:'Derrotar Ignagduk, a Bruxa do Pântano', reward:'+30 de Espírito'},
  {id:'chaos-trial', area:'Ato 3 · Prova do Caos', objective:'Completar a segunda prova; o autor recomenda Vitality Siphon', reward:'Segunda ascendência'},
  {id:'sacrifice', area:'Ato 3 · Aggorat', objective:'Realizar o sacrifício de sangue', reward:'+2 pontos passivos de conjunto de armas'}
];
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const aliases = {
  'clareira': 'beira', 'clearfell': 'beira',
  'campos de caca': 'crowbell', 'hunting grounds': 'crowbell', 'the hunting grounds': 'crowbell',
  'freythorn': 'spirit', 'espinheiro de frey': 'spirit',
  'terras agricolas de ogham': 'una', 'glebas de ogham': 'una', 'ogham farmlands': 'una', 'the ogham farmlands': 'una',
  'mansao de ogham': 'candlemass', 'ogham manor': 'candlemass', 'the ogham manor': 'candlemass'
};
function forScene(scene) {
  const name = scene && scene.name;
  const place = norm(name);
  if (place === 'acampamento clearfell' || place === 'clearfell encampment') return {title:'Acampamento Clearfell', detail:'Confira os equipamentos oferecidos pelos comerciantes ao subir de nível. Missões e recompensas devem ser verificadas no jogo.', source};
  if (place === 'grelwood' || place === 'o vale vermelho' || place === 'the red vale') return {title:name, detail:'Continue os objetivos da campanha nesta região e consulte o mapa do jogo. A entrada na área não confirma missões concluídas.', source};
  if (place === 'a caravana ardura' || place === 'the ardura caravan') return {title:'Caravana Ardura', detail:'Confira a Prova dos Sekhemas para a primeira ascendência quando estiver disponível.', source};
  const reward = rewards.find(r => r.id === aliases[norm(name)]);
  if (!reward) return null;
  return {title: reward.area, detail: `${reward.objective} — ${reward.reward}. Confirme no jogo se já concluiu.`, source};
}
module.exports = {rewards, forScene};
