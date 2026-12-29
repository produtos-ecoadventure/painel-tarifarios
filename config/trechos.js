// Os cinco trechos da Rota das Emoções e como reconhecer cada um no nome do serviço.
// O serviço entra no trecho de onde sai. Se ele diz "saída e retorno para X", vale o X.
export const trechos = [
  { nome: 'São Luís', destinos: ['São Luís'], servico: /s[ãa]o lu[íi]s/i },
  {
    nome: 'Lençóis Maranhenses', destinos: ['Santo Amaro', 'Barreirinhas', 'Atins'],
    servico: /santo amaro|barreirinhas|atins|cabur[ée]|len[çc][óo]is maranhenses|cardosa|emendadas|lagoa da am[ée]rica|ponta verde|rancharia|travosa|trekking|lagoa do junco/i,
  },
  { nome: 'Parnaíba', destinos: ['Parnaíba'], servico: /parna[íi]ba|estado do piau[íi]/i },
  { nome: 'Jericoacoara', destinos: ['Jericoacoara'], servico: /jericoacoara|jijoca|jicoca/i },
  { nome: 'Fortaleza', destinos: ['Fortaleza'], servico: /fortaleza/i },
];
// Para fechar o budget de um serviço, cada linha dele (faixa de pax) precisa deste tanto de fornecedores com valor.
export const MINIMO_DE_VALORES = 3;
