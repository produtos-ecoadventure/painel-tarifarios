# Painel de tarifários 2027

Painel da equipe de produtos da Eco Adventure. Cruza a **Tabela de Prioritários 2027** (quem atende cada serviço) com a planilha **Solicitação de tarifários 2027** (quem já mandou o tarifário) e mostra quem cobrar primeiro. O GitHub tenta ler as planilhas três vezes por hora, das 7h às 20h (ele atrasa ou pula horários; para forçar, `gh workflow run publicar.yml`), monta uma página estática e publica no GitHub Pages. Nada escreve nas planilhas.

Converse, comente o código e escreva os commits em português do Brasil. Quem usa não é programador: explique o resultado, não a implementação.

## Comandos

- `npm run demo`: monta e abre o painel com dados inventados
- `npm run dev`: monta e abre com as planilhas reais (precisa do `.env`)
- `npm run pendencias`: lista o que conferir, depois de `npm run gerar`
- `npm test`: rode antes de todo commit

Não há dependências nem etapa de build além de `scripts/gerar.js`. Mantenha assim, salvo motivo forte.

## Onde fica cada coisa

- `lib/calculos.js`: todas as regras, em funções puras. Mudou regra, mude aqui e em `testes/calculos.test.js`
- `lib/apresentacao.js`: arruma nomes em maiúsculas e datas, depois de todas as contas
- `lib/budget.js`: conta da aba "Rota das Emoções" (quantos serviços fecham budget e em que ordem cobrar)
- `config/cidades.js`: as oito cidades da aba "Rota das Emoções", como reconhecer cada uma no nome do serviço e o mínimo de valores
- `config/rota.js`: ordem dos destinos no desenho da rota
- `lib/leitura.js`: o CSV das planilhas vira linhas com nome
- `scripts/gerar.js`: baixa as abas, calcula e monta `site/` (que não vai para o repositório)
- `public/`: a página. Só desenha, não calcula
- `config/planilhas.js`: abas e colunas lidas
- `config/depara.js`: nomes que mudam de uma planilha para a outra
- `config/principais.js`: hospedagens e serviços das abas "mais pagos", só com nome e prioridade
- `config/fora-da-pagina.js`: fornecedores que a equipe tirou da página
- `config/correcoes-nf.js`: notas fiscais confirmadas pela equipe e ainda erradas na planilha
- `exemplos/dados.js`: dados inventados do modo demo e dos testes
- `.github/workflows/publicar.yml`: testes, horários e publicação

## Regras de negócio

- **Serviço** é um código (`MV-001`, `OS-001`, `AV-001`). Um código ocupa várias linhas, uma por faixa de pax, e conta uma vez só por fornecedor. `MV` é Mais Vendidos.
- Em serviço composto (`A + B`) e em cotações excedentes (`A | B`), todos os fornecedores contam.
- **Recebido** vem da coluna H da aba Receptivos. A coluna I dá a situação.
- Com mais de uma linha do mesmo fornecedor no controle, vale a mais avançada.
- A aba Serviços abre com o total da planilha (linhas, e "Recebido" na coluna I, como a fórmula do topo dela). `conciliar` mostra a conta até o total de fornecedores da tabela.
- **Nota fiscal** vem da aba Fornecedores. Se ela não informa, vale o "Não emite NF" da coluna I. Se as duas se contradizem, o painel usa a aba Fornecedores e avisa em "A conferir".
- **Quem não emite nota fiscal fica fora de todas as abas** e da conta do budget, inclusive quando é metade de um `A + B` (pedido da equipe em 29/12/2026). Quem está sem informação, sem cadastro ou aguardando resposta continua. `quemNaoEmite` em `lib/calculos.js` decide.
- "Linhas com valor" só conta preço ao lado do nome. `R$ (A DEFINIR)` não é preço.
- **Budget** de um serviço só fecha com valor de no mínimo 3 fornecedores distintos em cada linha (faixa de pax). Em `A + B`, a cotação vale quando os dois têm valor, e conta como uma, de A. Se a tabela tem menos de 3 fornecedores na linha, a linha fecha quando todos eles mandarem (decisão da equipe em 29/12/2026). Linha sem fornecedor nenhum não fecha.
- A aba **Rota das Emoções** só tem transfers privativos entre as oito cidades (São Luís, Santo Amaro, Barreirinhas, Atins, Parnaíba, Barra Grande, Jericoacoara, Fortaleza) e passeios compartilhados e privativos que saem delas. O caráter vem da coluna D da Serviços 2027. Compartilhado e privativo do mesmo código são dois budgets.
- As abas são cinco: Serviços, Hospedagens, Serviços mais pagos, Hospedagens mais pagas e Rota das Emoções.
- **Mais pagos** é a lista da planilha de valores pagos em 2026. Os valores ficam fora do repositório; o que aparece é a prioridade: 1 para quem soma a primeira metade do total pago, 2 até 80%, 3 para o resto. "Faltam" é todo mundo que não está como Recebido, inclusive quem não tem linha no controle.
- Na aba Hospedagens não existe a coluna "Tarifário recebido?": vale a situação (coluna I), sem correção nenhuma por cima da planilha (pedido da equipe em 29/12/2026).
- A coluna Solicitação é ignorada nas duas abas: a equipe já pediu o tarifário a todos. Linha sem situação conta como "Aguardando".
- Sakura, BRT, Vila Camurim e Victur ficam fora dos mais pagos, a pedido da equipe.
- `config/fora-da-pagina.js` lista quem sai de todas as abas e do budget mesmo estando nas planilhas (Victur, desde 31/12/2026).
- **Nunca ligue fornecedores por nome parecido sem a equipe confirmar.** Já houve seis casos de fornecedores diferentes, listados em `config/depara.js`.

## Visual

- Cores só do manual da marca: verde `#53af02` e azul-marinho `#2a3767`, mais tons do marinho. Nada de vermelho, amarelo ou degradê.
- O estado se lê pela forma: cheio (recebido), vazio (falta), riscado (não emite NF), cinza (sem linha no controle).
- Na página, diga "planilha de solicitação", nunca "controle", que é só o nome no código.
- A rota é o eixo da página. Sem cartões, sombras nem cantos arredondados. Fonte Overpass, guardada em `public/`.

## O repositório e a página são públicos

- A equipe decidiu mostrar tudo o que o painel tem hoje: nomes, contagens, situação e nota fiscal. Antes de publicar qualquer dado **novo** das planilhas, pergunte.
- Nunca publique telefone, e-mail, preços das cotações, valores pagos nem as observações do controle (comentários como "quer reunião"). A equipe pediu para omitir.
- Os IDs das planilhas ficam nos segredos do GitHub e no `.env`. Nunca no código, na página, nos commits nem no registro das execuções: quem tem o link vê a planilha inteira.
- `scripts/gerar.js` só escreve totais no terminal, porque o registro é público.
- Texto vindo das planilhas entra na página com `textContent`, nunca com `innerHTML`.
