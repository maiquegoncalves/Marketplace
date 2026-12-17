# MG Commerce — Assistente de afiliados

Extensão Manifest V3 para Chrome/Edge, sem acesso a cookies, credenciais, área de transferência ou APIs privadas do Mercado Livre. Não gera links automaticamente: o operador usa o gerador oficial em sua própria sessão. O assistente identifica o código de anúncio na aba atual, mantém uma fila local e abre a importação existente do MG Commerce. Não há scraping, injeção de scripts ou alteração de links.

## Instalação local
1. Baixe o repositório/branch e extraia o ZIP.
2. Abra chrome://extensions (ou edge://extensions), habilite modo do desenvolvedor e escolha Carregar sem compactação.
3. Selecione a pasta extensions/mg-affiliate-assistant e fixe o ícone.

## Uso
1. Abra um anúncio individual do Mercado Livre, clique no ícone e em Usar anúncio da aba atual. Caso não seja identificado, informe o código MLB do anúncio (não o ID do catálogo).
2. Na sessão autenticada do Mercado Livre, gere o link oficial do mesmo anúncio usando as ferramentas do próprio programa.
3. Abra novamente o assistente, cole o link meli.la, confirme a correspondência e adicione à fila. Repita se necessário.
4. Clique Revisar e importar no MG Commerce. Faça login no painel, revise os pares e confirme Importar links. Se o login perder o fragmento de importação, retorne à extensão e reenvie a fila. A fila não é apagada automaticamente.
5. Após confirmar o cadastro, remova os itens da fila local.

A confirmação do operador não prova a titularidade ou o destino do link. Não há consulta automatizada ao Mercado Livre nem publicação de preço/estoque não verificados. O painel atual e suas permissões, validações e restrições comerciais permanecem inalterados. Confirme os termos do programa e a autorização de divulgação do site antes de operar.

## Teste manual pendente
Em sessão real: identificar anúncio, gerar link oficial, enviar uma fila com um item, conferir o par no painel, confirmar importação, verificar ausência de duplicidade e status comercial. Nenhuma compra ou clique artificial deve ser simulado. Se a sessão expirar, o login é feito diretamente no Mercado Livre.
