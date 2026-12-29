// Mostra no terminal os números principais e o que precisa de conferência.
import { carregarPainel } from '../lib/painel.js';

const p = await carregarPainel().catch((e) => { console.error(e.message); process.exit(1); });
console.table(p.resumo);
const conferir = p.fornecedores.filter((f) => f.conferir.length);
console.log(`\nA conferir (${conferir.length}):`);
for (const f of conferir) console.log(`- ${f.fornecedor}: ${f.conferir.join('; ')}`);
console.log(`\nNa tabela, mas fora do controle (${p.resumo.foraDoControle}):`);
for (const f of p.fornecedores.filter((x) => x.grupo === 'Fora do controle')) console.log(`- ${f.fornecedor} (${f.servicos})`);
console.log(`\nNo controle, mas sem serviço na tabela (${p.semServico.length}):`);
for (const f of p.semServico) console.log(`- ${f.fornecedor} (${f.destino})`);
