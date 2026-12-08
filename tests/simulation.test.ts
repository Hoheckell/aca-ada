import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runSimulation, createRng } from '../src/simulator/matchSimulator';
import {
  generateMatchesPool,
  executeAdversarialSimulation,
} from '../src/simulator/adversarialSimulator';
import { ENCOUNTERS } from '../src/data/encounters';
import { getInitialState } from '../src/rules/gameRules';

describe('Auditoria e Testes do Simulador de Partidas', () => {
  it('deve produzir resultados 100% determinísticos e reproduzíveis para a mesma semente', () => {
    const run1 = runSimulation('aleatoria', 500, 12345);
    const run2 = runSimulation('aleatoria', 500, 12345);

    assert.equal(run1.vitorias, run2.vitorias, 'Número de vitórias deve ser idêntico');
    assert.equal(run1.derrotasFrenesi, run2.derrotasFrenesi, 'Derrotas por Frenesi devem ser idênticas');
    assert.equal(run1.derrotasBesta, run2.derrotasBesta, 'Derrotas por Besta devem ser idênticas');
    assert.equal(run1.derrotasInquisicao, run2.derrotasInquisicao, 'Derrotas por Inquisição devem ser idênticas');
    assert.equal(run1.rodadaMediaEncerramento, run2.rodadaMediaEncerramento);
    assert.equal(run1.fomeMediaFinal, run2.fomeMediaFinal);
    assert.equal(run1.humanidadeMediaFinal, run2.humanidadeMediaFinal);
    assert.equal(run1.suspeitaMediaFinal, run2.suspeitaMediaFinal);
  });

  it('deve demonstrar que a estratégia de Sobrevivência supera amplamente a estratégia Aleatória e a Gananciosa', () => {
    const statsSobrevivencia = runSimulation('sobrevivencia', 1000, 42);
    const statsAleatoria = runSimulation('aleatoria', 1000, 42);
    const statsGananciosa = runSimulation('gananciosa', 1000, 42);

    assert.ok(
      statsSobrevivencia.taxaVitoria > statsAleatoria.taxaVitoria,
      'Estratégia de sobrevivência deve ter taxa de vitória superior à aleatória'
    );
    assert.ok(
      statsSobrevivencia.taxaVitoria > statsGananciosa.taxaVitoria,
      'Estratégia de sobrevivência deve ter taxa de vitória superior à gananciosa'
    );
    assert.ok(
      statsGananciosa.derrotasBesta > 0 || statsGananciosa.derrotasInquisicao > 0,
      'Estratégia gananciosa deve sofrer punições severas por violência/exposição'
    );
  });

  it('não deve mutar o estado canônico dos encontros ou regras durante simulações', () => {
    const initialClone = JSON.stringify(ENCOUNTERS);

    // Executa simulação
    runSimulation('aleatoria', 100, 999);
    runSimulation('sobrevivencia', 100, 999);
    runSimulation('gananciosa', 100, 999);

    const postSimulationClone = JSON.stringify(ENCOUNTERS);
    assert.equal(initialClone, postSimulationClone, 'Os encontros canônicos não podem ser modificados por simulações');

    const freshState = getInitialState();
    assert.equal(freshState.fome, 2);
    assert.equal(freshState.humanidade, 4);
    assert.equal(freshState.suspeita, 1);
    assert.equal(freshState.rodada, 1);
  });

  it('deve utilizar todos os 4 estilos de ação na estratégia de Sobrevivência (sem dependência exclusiva de um perfil)', () => {
    const stats = runSimulation('sobrevivencia', 1000, 42);

    assert.ok(stats.estilosEscolhidos.sutil > 0, 'Ações sutis devem ser usadas');
    assert.ok(stats.estilosEscolhidos.social > 0, 'Ações sociais devem ser usadas');
    assert.ok(stats.estilosEscolhidos.violento > 0, 'Ações violentas devem ser usadas em situações críticas');
    assert.ok(stats.estilosEscolhidos.sobrenatural > 0, 'Disciplinas devem ser usadas para conter suspeita');
  });

  it('não deve permitir exploit cego: nenhum botão fixo deve ter taxa de vitória dominante (> 50%)', () => {
    const pool = generateMatchesPool(500, 42);

    const b1 = executeAdversarialSimulation('botao_1', pool, 42);
    const b2 = executeAdversarialSimulation('botao_2', pool, 42);
    const b3 = executeAdversarialSimulation('botao_3', pool, 42);

    assert.ok(b1.taxaVitoria < 50, `Botão 1 (${b1.taxaVitoria}%) não pode ser exploit dominante`);
    assert.ok(b2.taxaVitoria < 50, `Botão 2 (${b2.taxaVitoria}%) não pode ser exploit dominante`);
    assert.ok(b3.taxaVitoria < 50, `Botão 3 (${b3.taxaVitoria}%) não pode ser exploit dominante`);
  });

  it('deve comprovar que o limite superior teórico (Oracle Backtracking) atinge 100% das mãos testadas', () => {
    const pool = generateMatchesPool(500, 42);

    const oracle = executeAdversarialSimulation('oracle_backtracking', pool, 42);
    assert.equal(oracle.vitorias, 500, 'Todas as mãos do baralho devem ter ao menos uma linha vitoriosa viável');
  });
});

