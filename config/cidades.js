// As oito cidades da aba "Rota das Emoções", na ordem do desenho, e como reconhecer cada uma no nome do serviço.
// "locais" são lugares citados no lugar da cidade. Cada um foi conferido pelos fornecedores que atendem o serviço.
export const cidades = [
  { nome: 'São Luís', cidade: /s[ãa]o lu[íi]s/i },
  { nome: 'Santo Amaro', cidade: /santo amaro/i, locais: /emendadas|lagoa da am[ée]rica|ponta verde|rancharia|travosa|lagoa do junco/i },
  { nome: 'Barreirinhas', cidade: /barreirinhas/i, locais: /cardosa|sobrevoo nos len[çc][óo]is maranhenses|trekking|pequenos len[çc][óo]is maranhenses/i },
  { nome: 'Atins', cidade: /atins/i },
  { nome: 'Parnaíba', cidade: /parna[íi]ba/i, locais: /estado do piau[íi]|len[çc][óo]is piauienses/i },
  { nome: 'Barra Grande', cidade: /barra grande/i },
  { nome: 'Jericoacoara', cidade: /jericoacoara/i },
  { nome: 'Fortaleza', cidade: /fortaleza/i },
];
// Para fechar o budget de um serviço, cada linha dele (faixa de pax) precisa deste tanto de fornecedores com valor.
export const MINIMO_DE_VALORES = 3;
