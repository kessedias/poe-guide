# Exile Companion

Painel local para consultar arquivos de build de *Path of Exile 2*, acompanhar o nível de uma personagem e registrar objetivos e recompensas. O programa é independente do jogo e não altera seus arquivos.

## Requisitos e inicialização

- Windows e Node.js instalado, disponível no `PATH`.
- Abra `Abrir Guia.cmd`. O servidor local inicia e abre o painel em `http://127.0.0.1:18972`.
- Para encerrar, feche a janela minimizada **Servidor - Guia de Builds**. Fechar a aba do navegador não encerra o servidor.
- Use **Tela cheia** no painel ou F11. O guia é uma página do navegador, não uma sobreposição dentro do jogo.

Se a página não abrir, confirme que o Node.js está instalado, que a porta local `18972` está livre e que o servidor continua em execução.

## Importar um arquivo `.build`

1. Abra o painel recolhível **Ferramentas**, à esquerda.
2. Selecione um arquivo `.build` exportado pelo Build Planner.
3. Confira a prévia das informações e das diferenças.
4. Escolha **Confirmar build** para atualizar a referência guardada neste computador.

O arquivo `.build` é JSON e segue o [formato do Build Planner](https://www.pathofexile.com/developer/docs/game#buildplanner). O formato exige o campo `name`; autor, ascendência, habilidades, passivas e equipamentos são opcionais. Habilidades, suportes e passivas podem usar identificadores simples ou objetos com notas e intervalos de nível; as entradas de equipamento são objetos. A importação aceita builds sem autor, ascendência, link ou alguma dessas listas e preserva os demais campos. O limite local de importação é 1 MB. A importação não altera arquivos do jogo nem as instruções internas do Build Planner.

O painel apresenta os identificadores e as notas que foram incluídos no arquivo. Um identificador interno é mostrado como veio; o painel não tenta deduzir nomes, prioridades ou uma ordem de evolução que o arquivo não fornece.

## Acompanhar personagem e objetivos

Abra **Checklists**, à direita, e informe o nome exato da personagem como aparece no registro do jogo. Salve para começar a acompanhar suas próximas subidas de nível. Deixe o campo vazio e salve para desativar esse acompanhamento. A escolha fica em `personagem.json` e pode ser alterada pelo painel sem reiniciar o servidor.

O guia lê `Client.txt` localmente para procurar eventos de nível e a última área registrada. Por padrão, procura o log da instalação Steam em `Path of Exile 2\logs\Client.txt`. Para outro local, defina `POE2_LOG_PATH` com o caminho completo do arquivo antes de iniciar o guia. Em uma instalação nova, `POE2_CHARACTER` pode fornecer um nome inicial; um nome já salvo em `personagem.json` tem precedência.

O nível também pode ser ajustado manualmente. Os checklists e as recompensas são marcados por você e salvos neste computador em `progresso.json` e `recompensas.json`. O formato `.build` não define objetivos de campanha; listas específicas aparecem apenas quando o painel tem orientações para a variante importada. O registro de uma área, por si só, não confirma que uma missão ou recompensa foi concluída. Informações de cena podem estar desatualizadas se o jogo ou o painel tiver sido fechado.

## Comparar itens

1. No jogo, selecione um item identificado e pressione **Ctrl+C**.
2. Abra **Ferramentas** e cole o texto do item equipado e do item novo nos campos correspondentes.
3. Escolha **Comparar itens** para ver os atributos reconhecidos.

A tabela ajuda a revisar valores, mas não calcula dano, requisitos ou sinergias e não garante que um item seja uma melhoria. Uma análise automática adicional aparece somente quando a build ativa corresponde a uma variante para a qual há regras específicas. Builds diferentes continuam podendo usar a comparação manual.

O programa não monitora a área de transferência nem envia comandos ao jogo. O texto dos itens é analisado localmente e não é guardado.

## Arquivos e privacidade

O servidor atende somente em `127.0.0.1`. O progresso, o nome monitorado, as recompensas, os textos de itens e os arquivos importados ficam no computador. O painel não envia esses dados a serviços externos.

- `build-referencia.json`: build importada e confirmada.
- `referencia.build`: arquivo inicial usado quando ainda não há uma referência salva.
- `personagem.json`: nome monitorado e marco do acompanhamento.
- `progresso.json`: nível manual ou observado e checklists.
- `recompensas.json`: recompensas marcadas.

Os arquivos JSON locais podem conter informações pessoais e de progresso. Não os publique junto com o código. Eles são ignorados pelo Git neste projeto.
