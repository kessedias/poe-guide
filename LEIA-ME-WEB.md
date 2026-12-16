# Guia Blood Mage — versão web

## Nível da personagem

O guia acompanha eventos de subida de nível de **Zehemoth (Bruxa)** no Client.txt. O nome foi informado pelo jogador. Ao iniciar o acompanhamento, o nível salvo é mantido; eventos anteriores ao início não o substituem, exceto possível ambiguidade no mesmo segundo, pois o log não possui precisão maior. A data do início e a última subida aceita ficam em `personagem.json`. Subidas registradas enquanto o guia estiver fechado são recuperadas quando ele reabrir, desde que ainda estejam nos últimos 4 MiB do log. O log precisa estar habilitado e usar relógio local correto. Se houver truncamento, troca de personagem, mesmo nome em outra liga ou alteração do arquivo, confirme o nível manualmente. Em nenhuma hipótese a recomendação é marcada como concluída automaticamente. Usar o ajuste manual estabelece um novo marco para ignorar eventos antigos. Níveis 14 e 22 são referências do arquivo, não garantias de desbloqueio.

Abra **Abrir Guia.cmd**. O Node.js inicia um servidor apenas em `127.0.0.1:18972` e abre o navegador. O botão **Tela cheia** exige um clique; você também pode usar F11. Esta página é independente do jogo e não é um overlay, portanto pode ser necessário alternar entre janelas.

O servidor lê o `Client.txt` local a cada 1,5 segundo e envia à página a última cena identificada e o último nível observado da personagem. A cena pode estar desatualizada ou pertencer a outra personagem. O nível pode ser ajustado manualmente; as tarefas são manuais. Ambos são gravados em `progresso.json`, compatível com o guia anterior. O navegador atualiza os dados de forma assíncrona. Nenhum dado é enviado para serviços externos pelo aplicativo; o link para Mobalytics abre o site apenas quando clicado.

Para encerrar o servidor, feche a janela minimizada **Servidor - Guia Blood Mage**. Requer Node.js no PATH e a porta local 18972 livre. Não execute simultaneamente a versão antiga e a web ao editar progresso, para evitar conflito entre gravações. Não modifica os arquivos nem lê a memória do jogo. O guia do autor permanece em atualização; a sequência de passivas não está determinada neste painel.

Fonte: https://mobalytics.gg/poe-2/builds/anthonys-vampire-queen. Ferramenta independente, sem afiliação com a Grinding Gear Games.

## Análise manual de itens

No jogo, selecione um item identificado e pressione Ctrl+C. No guia, cole o texto do item com Ctrl+V na caixa **Dados do item** e clique em **Analisar item**. O guia compara o texto localmente com regras para esta build. Quando reconhecer pelo menos dois tipos de atributos úteis, apresenta os atributos encontrados. Ausência de indicação não significa que o item seja ruim. O resultado não compara o item com o equipamento atual e não garante uma melhoria.

O guia não monitora a área de transferência nem o controle e não envia teclas ao jogo. O texto submetido é processado localmente em memória e não é salvo. A análise cobre apenas alguns tipos e atributos em português e inglês.
