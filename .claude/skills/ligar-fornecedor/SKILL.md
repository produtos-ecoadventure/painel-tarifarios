---
name: ligar-fornecedor
description: Liga nomes de fornecedores que diferem entre a aba Receptivos e a Tabela de Prioritários. Use quando alguém aparecer como "fora do controle" ou "sem serviço na tabela" por engano.
---

1. Rode `npm run gerar` e depois `npm run pendencias`. As duas últimas listas são os candidatos: quem está na tabela sem linha no controle, e quem está no controle sem serviço na tabela.
2. Leia o comentário no topo de `config/depara.js`. Aqueles pares já foram confirmados como pessoas diferentes; não os proponha de novo.
3. Monte a lista de pares prováveis com o motivo de cada um (nome, destino) e pergunte à equipe quais são a mesma pessoa. Não ligue nada sem resposta.
4. Para cada par confirmado, acrescente uma linha em `config/depara.js`: `controle` é o nome exato da aba Receptivos, `tabela` é o nome exato da aba Serviços 2027.
5. Para cada par negado, acrescente-o ao comentário do topo.
6. Rode `npm test`, `npm run gerar` e `npm run pendencias`, e diga quais números mudaram, antes e depois.
