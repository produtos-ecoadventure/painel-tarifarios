# Painel de tarifários 2027

Mostra quais fornecedores já mandaram o tarifário 2027, quais têm mais serviços e quem cobrar primeiro. O GitHub tenta ler as duas planilhas três vezes por hora, das 7h às 20h, e atualiza a página sozinho. Ele às vezes atrasa ou pula horários.

**Página:** https://produtos-ecoadventure.github.io/painel-tarifarios/

## Colocar no ar (uma vez)

1. **Planilhas:** nas duas, em **Compartilhar > Acesso geral**, deixe "Qualquer pessoa com o link" como **Leitor**.
2. **Segredos:** no repositório, em **Settings > Secrets and variables > Actions > New repository secret**, crie os dois abaixo. O valor é o trecho do link da planilha entre `/d/` e `/edit`.
   - `PLANILHA_PRIORITARIOS_ID`: Tabela de Prioritários 2027
   - `PLANILHA_CONTROLE_ID`: Solicitação de tarifários 2027
3. **Repositório público:** em **Settings > General**, no fim da página, **Change repository visibility > Public**.
4. **Pages:** em **Settings > Pages**, em **Source**, escolha **GitHub Actions**.
5. **Primeira publicação:** em **Actions > Publicar painel**, clique em **Run workflow**. Em cerca de um minuto a página está no ar.

## Atualizar fora de hora

Em **Actions > Publicar painel > Run workflow**. O botão "Recarregar" da página só busca a última versão publicada; ele não lê as planilhas.

## Se parar de atualizar

- Veja o último registro em **Actions**. Quando a leitura falha, a página anterior continua no ar e a mensagem diz o que conferir.
- O GitHub pausa os horários automáticos de repositórios sem nenhuma mudança por 60 dias. Um aviso aparece em **Actions**, com o botão para religar.

## Mexer com o Claude Code

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo. Abra a pasta no Claude Code e peça em português; o `CLAUDE.md` já explica as regras. Para ver o painel no computador, com dados inventados:

```
npm run demo
```

Para usar as planilhas reais no computador, copie `.env.example` para `.env`, preencha os dois IDs e rode `npm run dev`.
