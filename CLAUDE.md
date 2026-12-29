# Painel de tarifários 2027

Painel interno da equipe de produtos da Eco Adventure. Cruza a **Tabela de Prioritários 2027** (quem atende cada serviço) com a planilha **Solicitação de tarifários 2027** (quem já mandou o tarifário) e mostra quem cobrar primeiro. Lê as planilhas ao vivo e nunca escreve nelas.

Converse, comente o código e escreva os commits em português do Brasil. Quem usa não é programador: explique o resultado, não a implementação.

## Comandos

- `npm run demo`: abre o painel com dados inventados, sem precisar de credenciais
- `npm run dev`: abre o painel com as planilhas reais (precisa do `.env`)
- `npm run resumo`: números principais e pendências no terminal (precisa do `.env`)
- `npm test`: rode antes de todo commit

Não há dependências nem etapa de build. Mantenha assim, salvo motivo forte.

## Onde fica cada coisa

- `lib/calculos.js`: todas as regras, em funções puras. Mudou regra, mude aqui e em `testes/calculos.test.js`
- `lib/leitura.js`: células viram linhas com nome
- `lib/google.js`, `lib/painel.js`: acesso ao Google Sheets e montagem, com 1 minuto de cache
- `lib/sessao.js`, `api/`: senha da equipe e as duas rotas (`/api/dados`, `/api/sessao`)
- `public/`: a página. Só desenha, não calcula
- `config/planilhas.js`: abas e colunas lidas
- `config/depara.js`: nomes que mudam de uma planilha para a outra
- `config/correcoes-nf.js`: notas fiscais confirmadas pela equipe e ainda erradas na planilha
- `exemplos/dados.js`: dados inventados do modo demo e dos testes

## Regras de negócio

- **Serviço** é um código (`MV-001`, `OS-001`, `AV-001`). Um código ocupa várias linhas, uma por faixa de pax, e conta uma vez só por fornecedor. `MV` é Mais Vendidos.
- Em serviço composto (`A + B`) e em cotações excedentes (`A | B`), todos os fornecedores contam.
- **Recebido** vem da coluna H da aba Receptivos. A coluna I dá a situação.
- Com mais de uma linha do mesmo fornecedor no controle, vale a mais avançada.
- **Nota fiscal** vem da aba Fornecedores. Se ela não informa, vale o "Não emite NF" da coluna I. Se as duas se contradizem, o painel usa a aba Fornecedores e avisa em "A conferir".
- "Linhas com valor" só conta preço ao lado do nome. `R$ (A DEFINIR)` não é preço.
- **Nunca ligue fornecedores por nome parecido sem a equipe confirmar.** Já houve quatro casos de pessoas diferentes, listados em `config/depara.js`.

## Segurança

- As planilhas têm preço de fornecedor e telefone. Nada disso vai para o repositório, nem em teste, exemplo, print ou commit. Use só dados inventados.
- IDs das planilhas, chave do Google e senha ficam no `.env` e nas variáveis da hospedagem. Nunca no código nem em `public/`.
- A coluna de telefone (F) não é lida. Mantenha assim.
- O acesso ao Google é só leitura (`spreadsheets.readonly`).
- Texto vindo das planilhas entra na página com `textContent`, nunca com `innerHTML`.
- O repositório é privado. Não publique no GitHub Pages: a página ficaria aberta para qualquer pessoa.
