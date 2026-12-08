import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getInitialState,
  applyResolution,
  sanitizeDelta,
  shuffleDeck,
  MAX_ROUNDS,
  ROUND_HOURS,
} from '../src/rules/gameRules';
import { ENCOUNTERS } from '../src/data/encounters';
import { PlayerAttributes } from '../src/types/game';

describe('Auditoria das Regras do Jogo', () => {
  it('deve inicializar o estado com os valores canônicos: Fome 2, Humanidade 4, Suspeita 1, Rodada 1, Horário 23h', () => {
    const state = getInitialState();
    assert.equal(state.fome, 2, 'Fome inicial deve ser 2');
    assert.equal(state.humanidade, 4, 'Humanidade inicial deve ser 4');
    assert.equal(state.suspeita, 1, 'Suspeita inicial deve ser 1');
    assert.equal(state.rodada, 1, 'Rodada inicial deve ser 1');
    assert.equal(state.horario, '23h', 'Horário inicial deve ser 23h');
  });

  it('deve conduzir à vitória após exatamente 7 decisões válidas e sobreviver às condições de derrota', () => {
    let state: PlayerAttributes = getInitialState();
    const expectedHours = ['23h', '00h', '01h', '02h', '03h', '04h', '05h'];

    // Simula 7 decisões seguras com deltas neutros
    for (let round = 1; round <= 7; round++) {
      assert.equal(state.rodada, round, `Deve estar na rodada ${round}`);
      assert.equal(state.horario, expectedHours[round - 1], `Horário da rodada ${round} deve ser ${expectedHours[round - 1]}`);

      const result = applyResolution(state, {
        delta_fome: 0,
        delta_humanidade: 0,
        delta_suspeita: 0,
      });

      assert.equal(result.isGameOver, false, `Não deve dar game over na rodada ${round}`);

      if (round < 7) {
        assert.equal(result.isVictory, false, `Não deve dar vitória antecipada antes da 7ª rodada (rodada ${round})`);
        assert.equal(result.nextState.rodada, round + 1, 'Deve avançar exatamente uma rodada');
        state = result.nextState;
      } else {
        // 7ª Rodada concluída com sucesso
        assert.equal(result.isVictory, true, 'Deve atingir a vitória após a 7ª rodada');
        assert.equal(result.nextState.rodada, 7, 'A rodada não deve exceder 7 na vitória');
        assert.equal(result.nextState.horario, '05h', 'O horário final deve ser 05h');
      }
    }
  });

  it('deve causar derrota por Frenesi quando a Fome atingir ou ultrapassar 5', () => {
    const state: PlayerAttributes = {
      fome: 4,
      humanidade: 3,
      suspeita: 2,
      rodada: 3,
      horario: '01h',
    };

    const result = applyResolution(state, {
      delta_fome: 1,
      delta_humanidade: 0,
      delta_suspeita: 0,
    });

    assert.equal(result.isGameOver, true, 'Deve ocorrer Game Over');
    assert.equal(result.gameOverReason, 'fome', 'Motivo da derrota deve ser fome (Frenesi)');
    assert.equal(result.isVictory, false, 'Não deve ser vitória');
    assert.equal(result.nextState.fome, 5, 'Fome deve ser 5');
    assert.equal(result.nextState.rodada, 3, 'Rodada não deve avançar após a morte');
    assert.equal(result.nextState.horario, '01h', 'Horário deve ser preservado no momento da morte');
  });

  it('deve causar derrota quando a Humanidade atingir 0 (A Besta assume o controle)', () => {
    const state: PlayerAttributes = {
      fome: 2,
      humanidade: 1,
      suspeita: 2,
      rodada: 4,
      horario: '02h',
    };

    const result = applyResolution(state, {
      delta_fome: 0,
      delta_humanidade: -1,
      delta_suspeita: 0,
    });

    assert.equal(result.isGameOver, true, 'Deve ocorrer Game Over');
    assert.equal(result.gameOverReason, 'humanidade', 'Motivo da derrota deve ser humanidade (Besta)');
    assert.equal(result.isVictory, false, 'Não deve ser vitória');
    assert.equal(result.nextState.humanidade, 0, 'Humanidade deve ser 0');
    assert.equal(result.nextState.rodada, 4, 'Rodada não deve avançar após a morte');
  });

  it('deve causar derrota quando a Suspeita atingir ou ultrapassar 5 (Segunda Inquisição)', () => {
    const state: PlayerAttributes = {
      fome: 2,
      humanidade: 3,
      suspeita: 4,
      rodada: 2,
      horario: '00h',
    };

    const result = applyResolution(state, {
      delta_fome: 0,
      delta_humanidade: 0,
      delta_suspeita: 2,
    });

    assert.equal(result.isGameOver, true, 'Deve ocorrer Game Over');
    assert.equal(result.gameOverReason, 'suspeita', 'Motivo da derrota deve ser suspeita (Inquisição)');
    assert.equal(result.isVictory, false, 'Não deve ser vitória');
    assert.equal(result.nextState.suspeita, 5, 'Suspeita máxima deve ser limitada a 5');
    assert.equal(result.nextState.rodada, 2, 'Rodada não deve avançar após a morte');
  });

  it('deve limitar rigorosamente os atributos aos intervalos permitidos (clamping)', () => {
    // Fome mínima é 1: tentar reduzir Fome 1 por -2 deve manter 1
    const stateHungerMin: PlayerAttributes = {
      fome: 1,
      humanidade: 3,
      suspeita: 2,
      rodada: 1,
      horario: '23h',
    };
    const res1 = applyResolution(stateHungerMin, { delta_fome: -2, delta_humanidade: 0, delta_suspeita: 0 });
    assert.equal(res1.nextState.fome, 1, 'Fome não pode descer abaixo de 1');

    // Humanidade máxima é 5: tentar elevar Humanidade 5 por +2 deve manter 5
    const stateHumanityMax: PlayerAttributes = {
      fome: 2,
      humanidade: 5,
      suspeita: 2,
      rodada: 1,
      horario: '23h',
    };
    const res2 = applyResolution(stateHumanityMax, { delta_fome: 0, delta_humanidade: 2, delta_suspeita: 0 });
    assert.equal(res2.nextState.humanidade, 5, 'Humanidade não pode ultrapassar 5');

    // Suspeita mínima é 1: tentar reduzir Suspeita 1 por -2 deve manter 1
    const stateSuspicionMin: PlayerAttributes = {
      fome: 2,
      humanidade: 3,
      suspeita: 1,
      rodada: 1,
      horario: '23h',
    };
    const res3 = applyResolution(stateSuspicionMin, { delta_fome: 0, delta_humanidade: 0, delta_suspeita: -2 });
    assert.equal(res3.nextState.suspeita, 1, 'Suspeita não pode descer abaixo de 1');
  });

  it('deve sanitizar deltas ausentes, nulos, NaN ou fora do intervalo [-2, 2]', () => {
    assert.equal(sanitizeDelta(NaN), 0);
    assert.equal(sanitizeDelta(null), 0);
    assert.equal(sanitizeDelta(undefined), 0);
    assert.equal(sanitizeDelta('texto' as any), 0);
    assert.equal(sanitizeDelta(99), 2, 'Deltas acima de 2 devem ser travados em 2');
    assert.equal(sanitizeDelta(-99), -2, 'Deltas abaixo de -2 devem ser travados em -2');
    assert.equal(sanitizeDelta(1.7), 2, 'Decimais devem ser arredondados para inteiros');
  });

  it('deve possuir baralho com pelo menos 12 encontros e exatamente 3 ações por encontro', () => {
    assert.ok(ENCOUNTERS.length >= 12, 'Deve ter pelo menos 12 encontros pré-escritos');
    ENCOUNTERS.forEach((enc, idx) => {
      assert.ok(enc.id, `Encontro ${idx} deve ter id`);
      assert.ok(enc.titulo, `Encontro ${idx} deve ter titulo`);
      assert.equal(enc.acoes.length, 3, `Encontro ${enc.titulo} deve ter exatamente 3 ações`);
      enc.acoes.forEach((action) => {
        assert.ok(action.label, `Ação de ${enc.titulo} deve ter label`);
        assert.ok(action.deltas, `Ação ${action.label} deve ter deltas determinísticos definidos`);
        assert.ok(action.deltas.delta_fome >= -2 && action.deltas.delta_fome <= 2);
        assert.ok(action.deltas.delta_humanidade >= -2 && action.deltas.delta_humanidade <= 2);
        assert.ok(action.deltas.delta_suspeita >= -2 && action.deltas.delta_suspeita <= 2);
      });
    });
  });

  it('não deve repetir encontros durante as 7 rodadas da mesma partida', () => {
    const deck = shuffleDeck();
    assert.ok(deck.length >= MAX_ROUNDS, 'O baralho precisa ter encontros suficientes para 7 rodadas');

    const seenIds = new Set<string>();
    for (let i = 0; i < MAX_ROUNDS; i++) {
      const encounter = deck[i];
      assert.ok(!seenIds.has(encounter.id), `Encontro ${encounter.id} repetiu na rodada ${i + 1}`);
      seenIds.add(encounter.id);
    }
    assert.equal(seenIds.size, 7, 'Devem ser 7 encontros distintos nas 7 rodadas');
  });
});
