# Painel de tarifários 2027

Mostra quais fornecedores já mandaram o tarifário 2027, quais têm mais serviços e quem cobrar primeiro. Lê as duas planilhas do Google ao vivo, só para leitura, e pede uma senha para abrir.

## Ver funcionando agora

Precisa só do [Node.js](https://nodejs.org) 22 ou mais novo. Não há nada para instalar.

```
npm run demo
```

Abra http://localhost:3000. Esse modo usa dados inventados.

## Ligar nas planilhas reais

### 1. Criar o acesso no Google (uma vez)

1. Entre em https://console.cloud.google.com com a conta dona das planilhas e crie um projeto.
2. Em **APIs e serviços > Biblioteca**, ative a **Google Sheets API**.
3. Em **IAM e administrador > Contas de serviço**, crie uma conta de serviço. Não precisa dar nenhum papel a ela.
4. Abra a conta criada, vá em **Chaves > Adicionar chave > JSON**. Um arquivo é baixado. Guarde-o fora desta pasta.
5. Nas duas planilhas, clique em **Compartilhar** e adicione o e-mail da conta de serviço como **Leitor**.

### 2. Preencher o `.env`

Copie `.env.example` para `.env` e preencha:

| Campo | De onde vem |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `client_email` do arquivo JSON |
| `GOOGLE_PRIVATE_KEY` | `private_key` do arquivo JSON, entre aspas, com os `\n` |
| `PLANILHA_PRIORITARIOS_ID` | link da Tabela de Prioritários 2027, trecho entre `/d/` e `/edit` |
| `PLANILHA_CONTROLE_ID` | link da Solicitação de tarifários 2027, mesmo trecho |
| `SENHA_PAINEL` | senha que a equipe vai digitar, com 12 caracteres ou mais |
| `SEGREDO_SESSAO` | texto aleatório com 32 caracteres ou mais |

Depois rode `npm run dev`.

O `.env` não vai para o GitHub. Não cole esses valores em conversas nem em commits.

## Colocar no ar

1. Na [Vercel](https://vercel.com), clique em **Add New > Project** e importe este repositório.
2. Em **Environment Variables**, cadastre os seis campos da tabela acima.
3. Clique em **Deploy**.

Cada mudança enviada ao GitHub publica uma versão nova.

Não use o GitHub Pages: a página ficaria aberta para qualquer pessoa, e ele não roda a parte que protege os dados.

## Mexer com o Claude Code

Abra a pasta no Claude Code e peça em português. O arquivo `CLAUDE.md` já explica as regras. Exemplos:

- "Ligue o fornecedor X do controle ao Y da tabela"
- "Acrescente um filtro por destino"
- "A coluna Situação mudou de lugar na planilha, ajuste"
