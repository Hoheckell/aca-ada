import {
  generateMatchesPool,
  executeAdversarialSimulation,
  AdversarialStrategy,
} from '../src/simulator/adversarialSimulator';

console.log('========================================================================');
console.log('   AUDITORIA ADVERSARIAL DE BALANCEAMENTO E SIMULADOR — A CAÇADA NOTURNA');
console.log('========================================================================\n');

const NUM_MATCHES = 10000;
const SEED = 42;

console.log(`Gerando conjunto reproduzível de ${NUM_MATCHES.toLocaleString()} partidas idênticas (Semente: ${SEED})...\n`);
const matchesPool = generateMatchesPool(NUM_MATCHES, SEED);

const strategies: AdversarialStrategy[] = [
  'aleatoria',
  'botao_1',
  'botao_2',
  'botao_3',
  'sempre_sutil',
  'sempre_social',
  'sempre_violento',
  'sempre_sobrenatural',
  'min_suspeita',
  'max_fome_reduc',
  'gulosa',
  'minimax_risco',
  'sobrevivencia_atual',
  'oracle_backtracking',
];

console.log('Executando simulação de 10.000 partidas para cada uma das 14 estratégias...\n');

const results = [];

for (const strat of strategies) {
  const t0 = Date.now();
  const stats = executeAdversarialSimulation(strat, matchesPool, SEED);
  const duration = Date.now() - t0;
  results.push(stats);

  const tag = stats.isTheoreticalUpperBound ? ' [REFERÊNCIA TEÓRICA]' : '';
  console.log(`------------------------------------------------------------------------`);
  console.log(`${stats.nomeExibicao}${tag} (${duration}ms)`);
  console.log(`------------------------------------------------------------------------`);
  console.log(`  * Taxa de Vitória: ${stats.vitorias} / ${stats.totalPartidas} (${stats.taxaVitoria}%)`);
  console.log(`  * Derrotas Frenesi (Fome): ${stats.derrotasFrenesi}`);
  console.log(`  * Derrotas Besta (Humanidade): ${stats.derrotasBesta}`);
  console.log(`  * Derrotas Inquisição (Suspeita): ${stats.derrotasInquisicao}`);
  console.log(`  * Rodada Média de Fim: ${stats.rodadaMediaEncerramento}`);
  console.log(`  * Atributos Médios Finais: Fome ${stats.fomeMediaFinal} | Humanidade ${stats.humanidadeMediaFinal} | Suspeita ${stats.suspeitaMediaFinal}`);
  console.log(`  * Perfil de Ações: Sutil: ${stats.estilosEscolhidos.sutil} | Social: ${stats.estilosEscolhidos.social} | Violento: ${stats.estilosEscolhidos.violento} | Sobrenatural: ${stats.estilosEscolhidos.sobrenatural}\n`);
}

console.log('========================================================================');
console.log('   RESUMO COMPARATIVO DE TAXA DE VITÓRIA');
console.log('========================================================================');
for (const r of results) {
  const bar = '█'.repeat(Math.round(r.taxaVitoria / 4)) + '░'.repeat(25 - Math.round(r.taxaVitoria / 4));
  const tag = r.isTheoreticalUpperBound ? ' (Limite Teórico)' : '';
  console.log(`${r.nomeExibicao.padEnd(55)} [${bar}] ${r.taxaVitoria.toFixed(2)}%${tag}`);
}
console.log('========================================================================\n');

// Encounter fatality audit for Random strategy
const randStats = results.find((r) => r.estrategia === 'aleatoria');
if (randStats) {
  console.log('========================================================================');
  console.log('   MORTALIDADE POR ENCONTRO (ESTRATÉGIA ALEATÓRIA — 10.000 PARTIDAS)');
  console.log('========================================================================');
  const sortedDeaths = Object.entries(randStats.mortesPorEncontro).sort((a, b) => b[1] - a[1]);
  for (const [encId, count] of sortedDeaths) {
    const pct = ((count / (randStats.totalPartidas - randStats.vitorias)) * 100).toFixed(1);
    console.log(`  * ${encId.padEnd(32)}: ${count} mortes causadas (${pct}% de todas as derrotas)`);
  }
  console.log('========================================================================\n');
}
