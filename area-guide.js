'use strict';
// Referências de campanha. A entrada na área não confirma a conclusão do objetivo.
const rewards = [
  {id:'beira', area:'Clareira / Clearfell', objective:'Derrotar Beira da Matilha Podre', reward:'+10% de resistência a frio'},
  {id:'crowbell', area:'Campos de Caça / Hunting Grounds', objective:'Derrotar Sino-Corvo', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'spirit', area:'Freythorn', objective:'Derrotar o Rei nas Névoas', reward:'+30 de Espírito'},
  {id:'una', area:'Terras Agrícolas de Ogham / Ogham Farmlands', objective:'Encontrar o alaúde de Una e concluir a missão', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'candlemass', area:'Mansão de Ogham / Ogham Manor', objective:'Derrotar Candelário (Candlemass) e usar a recompensa', reward:'+20 de vida máxima'},
  {id:'sekhemas', area:'Ato 2 · Prova dos Sekhemas', objective:'Completar a primeira prova', reward:'Primeira ascendência; confira as opções da personagem no jogo'},
  {id:'kabala', area:'Ato 2 · Keth', objective:'Derrotar Kabala, Rainha Constritora', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'medallion', area:'Ato 2 · Vale dos Titãs', objective:'Usar o medalhão e conferir as opções no jogo', reward:'Escolha uma recompensa disponível no jogo'},
  {id:'letter', area:'Ato 2 · Deshar', objective:'Encontrar e entregar A Carta Final', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'garukhan', area:'Ato 2 · Espirais de Deshar', objective:'Encontrar as Irmãs de Garukhan', reward:'+10% de resistência a raio'},
  {id:'silverfist', area:'Ato 3 · Ruínas da Selva', objective:'Derrotar Poderoso Punho-de-Prata', reward:'+2 pontos passivos de conjunto de armas'},
  {id:'venom', area:'Ato 3 · Criptas de Veneno', objective:'Entregar a poção e conferir as opções no jogo', reward:'Escolha disponível para a personagem'},
  {id:'blackjaw', area:'Ato 3 · Maquinário de Jiquani', objective:'Derrotar Mandíbula Negra', reward:'+10% de resistência a fogo'},
  {id:'ignagduk', area:'Ato 3 · Pântano de Azak', objective:'Derrotar Ignagduk, a Bruxa do Pântano', reward:'+30 de Espírito'},
  {id:'chaos-trial', area:'Ato 3 · Prova do Caos', objective:'Completar a segunda prova', reward:'Segunda ascendência; confira as opções da personagem no jogo'},
  {id:'sacrifice', area:'Ato 3 · Aggorat', objective:'Realizar o sacrifício de sangue', reward:'+2 pontos passivos de conjunto de armas'}
];
module.exports = {rewards};
