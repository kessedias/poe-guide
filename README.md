# Guia local de Path of Exile 2

Painel web local para acompanhar a variante de campanha da build Blood Mage de ImJustAnthony. Exibe a última cena registrada pelo jogo, acompanha subidas de nível da personagem configurada, apresenta objetivos da campanha e permite analisar ou comparar itens copiados pelo jogador.

## Como executar

No Windows, instale o Node.js e abra `Abrir Guia.cmd`. O painel abre no navegador e usa um servidor local em `127.0.0.1:18972`. Para encerrá-lo, feche a janela minimizada **Servidor - Guia Blood Mage**.

A configuração atual foi criada para a personagem **Zehemoth** e para o log em `D:\Program Files (x86)\Steam\steamapps\common\Path of Exile 2\logs\Client.txt`. Para usar outra instalação ou personagem, adapte o caminho e o nome padrão em `server.js` e os textos correspondentes na interface. Os dados locais de progresso e personagem não são incluídos no repositório.

## Arquivos de build

Na seção **Arquivo da build**, selecione uma exportação `.build` da variante de campanha da [build original](https://mobalytics.gg/poe-2/builds/anthonys-vampire-queen), confira as diferenças e confirme para salvar uma referência local. A importação não atualiza a build dentro do jogo. Parte das informações exibidas pelo arquivo usa identificadores internos, e as orientações fixas devem ser revisadas separadamente.

Este projeto é independente e não é afiliado à Grinding Gear Games ou à Mobalytics.
