// Mostra no seu terminal o que precisa de conferência. Rode depois de "npm run gerar".
import { readFile } from 'node:fs/promises';

const p = JSON.parse(await readFile('site/dados.json', 'utf8'));
const lista = (titulo, itens) => console.log(`\n${titulo} (${itens.length}):\n${itens.map((i) => `- ${i}`).join('\n')}`);
lista('A conferir', p.fornecedores.filter((f) => f.conferir.length).map((f) => `${f.fornecedor}: ${f.conferir.join('; ')}`));
lista('Na tabela, mas fora do controle', p.fornecedores.filter((f) => f.grupo === 'Fora do controle').map((f) => `${f.fornecedor} (${f.servicos})`));
lista('No controle, mas sem serviço na tabela', p.semServico.map((f) => `${f.fornecedor} (${f.destino})`));
