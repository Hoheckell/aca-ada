import { getInitialState, applyResolution, MAX_ROUNDS } from '../rules/gameRules';
import { ENCOUNTERS } from '../data/encounters';
import { PlayerAttributes, Encounter, EncounterAction, ActionStyle } from '../types/game';

// Seeded PRNG (Mulberry32)
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type AdversarialStrategy =
  | 'aleatoria'
  | 'sempre_sutil'
  | 'sempre_social'
  | 'sempre_violento'
  | 'sempre_sobrenatural'
  | 'botao_1'
  | 'botao_2'
  | 'botao_3'
  | 'min_suspeita'
  | 'max_fome_reduc'
  | 'sobrevivencia_atual'
  | 'gulosa'
  | 'minimax_risco'
  | 'oracle_backtracking'; // Theoretical upper bound

export interface AdversarialStats {
  estrategia: AdversarialStrategy;
  nomeExibicao: string;
  isTheoreticalUpperBound: boolean;
  totalPartidas: number;
  vitorias: number;
  taxaVitoria: number;
  derrotasFrenesi: number;
  derrotasBesta: number;
  derrotasInquisicao: number;
  rodadaMediaEncerramento: number;
  fomeMediaFinal: number;
  humanidadeMediaFinal: number;
  suspeitaMediaFinal: number;
  estilosEscolhidos: Record<ActionStyle, number>;
  mortesPorEncontro: Record<string, number>;
  encontrosEmPartidasPerdidas: Record<string, number>;
}

// Fisher-Yates shuffle with seeded PRNG
export function shuffleDeckWithRng(encounters: Encounter[], rng: () => number): Encounter[] {
  const deck = [...encounters];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Pre-generates N identical deck deals so all strategies face the EXACT same matches
export function generateMatchesPool(numMatches: number, seed: number): Encounter[][] {
  const rng = createRng(seed);
  const pool: Encounter[][] = [];
  for (let i = 0; i < numMatches; i++) {
    pool.push(shuffleDeckWithRng(ENCOUNTERS, rng).slice(0, MAX_ROUNDS));
  }
  return pool;
}

// Theoretical upper bound: Backtracking solver with perfect foresight across all 7 rounds
export function solveOracle(
  deck: Encounter[],
  round: number,
  state: PlayerAttributes
): { canWin: boolean; winningPath?: EncounterAction[] } {
  if (round >= MAX_ROUNDS) {
    return { canWin: true, winningPath: [] };
  }

  const encounter = deck[round];
  for (const action of encounter.acoes) {
    const outcome = applyResolution(state, action.deltas);
    if (!outcome.isGameOver) {
      if (outcome.isVictory) {
        return { canWin: true, winningPath: [action] };
      }
      const sub = solveOracle(deck, round + 1, outcome.nextState);
      if (sub.canWin) {
        return { canWin: true, winningPath: [action, ...(sub.winningPath || [])] };
      }
    }
  }

  return { canWin: false };
}

// Action selector for realistic and heuristic strategies (only knows current card and state)
export function selectAction(
  strategy: AdversarialStrategy,
  encounter: Encounter,
  state: PlayerAttributes,
  rng: () => number
): EncounterAction {
  const actions = encounter.acoes;

  switch (strategy) {
    case 'aleatoria': {
      const idx = Math.floor(rng() * actions.length);
      return actions[idx];
    }

    case 'botao_1':
      return actions[0];

    case 'botao_2':
      return actions[1];

    case 'botao_3':
      return actions[2];

    case 'sempre_sutil': {
      const match = actions.find((a) => a.estilo === 'sutil');
      if (match) return match;
      const nonMatches = actions.filter((a) => a.estilo !== 'sutil');
      return nonMatches[Math.floor(rng() * nonMatches.length)] || actions[0];
    }

    case 'sempre_social': {
      const match = actions.find((a) => a.estilo === 'social');
      if (match) return match;
      const nonMatches = actions.filter((a) => a.estilo !== 'social');
      return nonMatches[Math.floor(rng() * nonMatches.length)] || actions[0];
    }

    case 'sempre_violento': {
      const match = actions.find((a) => a.estilo === 'violento');
      if (match) return match;
      const nonMatches = actions.filter((a) => a.estilo !== 'violento');
      return nonMatches[Math.floor(rng() * nonMatches.length)] || actions[0];
    }

    case 'sempre_sobrenatural': {
      const match = actions.find((a) => a.estilo === 'sobrenatural');
      if (match) return match;
      const nonMatches = actions.filter((a) => a.estilo !== 'sobrenatural');
      return nonMatches[Math.floor(rng() * nonMatches.length)] || actions[0];
    }

    case 'min_suspeita': {
      // Prioritizes lowest delta_suspeita to avoid Inquisition
      let best = actions[0];
      let minSus = Infinity;
      for (const a of actions) {
        if (a.deltas.delta_suspeita < minSus) {
          minSus = a.deltas.delta_suspeita;
          best = a;
        } else if (a.deltas.delta_suspeita === minSus && rng() < 0.5) {
          best = a;
        }
      }
      return best;
    }

    case 'max_fome_reduc': {
      // Prioritizes lowest delta_fome (greatest hunger reduction)
      let best = actions[0];
      let minFome = Infinity;
      for (const a of actions) {
        if (a.deltas.delta_fome < minFome) {
          minFome = a.deltas.delta_fome;
          best = a;
        } else if (a.deltas.delta_fome === minFome && rng() < 0.5) {
          best = a;
        }
      }
      return best;
    }

    case 'gulosa': {
      // Pure greedy: prioritizes feeding, tie-breaks with aggressive styles
      let best = actions[0];
      let minFome = Infinity;
      for (const a of actions) {
        if (a.deltas.delta_fome < minFome) {
          minFome = a.deltas.delta_fome;
          best = a;
        } else if (a.deltas.delta_fome === minFome) {
          if (a.estilo === 'violento' && best.estilo !== 'violento') {
            best = a;
          } else if (rng() < 0.3) {
            best = a;
          }
        }
      }
      return best;
    }

    case 'minimax_risco': {
      // Heuristic that evaluates resulting state and minimizes the maximum danger ratio
      // Danger ratios:
      // Fome: simFome / 5 (higher is more dangerous, 1.0 = death)
      // Humanidade: (5 - simHum) / 5 (higher is more dangerous, 1.0 = death)
      // Suspeita: simSus / 5 (higher is more dangerous, 1.0 = death)
      let best = actions[0];
      let lowestMaxDanger = Infinity;

      for (const a of actions) {
        const simFome = Math.max(1, Math.min(5, state.fome + a.deltas.delta_fome));
        const simHum = Math.max(0, Math.min(5, state.humanidade + a.deltas.delta_humanidade));
        const simSus = Math.max(1, Math.min(5, state.suspeita + a.deltas.delta_suspeita));

        // Immediate death has infinite danger
        if (simFome >= 5 || simHum <= 0 || simSus >= 5) {
          continue;
        }

        const dangerFome = simFome / 5;
        const dangerHum = (5 - simHum) / 5;
        const dangerSus = simSus / 5;

        const maxDanger = Math.max(dangerFome, dangerHum, dangerSus);

        if (maxDanger < lowestMaxDanger) {
          lowestMaxDanger = maxDanger;
          best = a;
        }
      }
      return best;
    }

    case 'sobrevivencia_atual':
    default: {
      // Survival heuristic: evaluates safety margins and penalizes critical zones
      let best = actions[0];
      let bestScore = -Infinity;

      for (const a of actions) {
        const simFome = Math.max(1, Math.min(5, state.fome + a.deltas.delta_fome));
        const simHum = Math.max(0, Math.min(5, state.humanidade + a.deltas.delta_humanidade));
        const simSus = Math.max(1, Math.min(5, state.suspeita + a.deltas.delta_suspeita));

        if (simFome >= 5 || simHum <= 0 || simSus >= 5) {
          continue; // Discard guaranteed death
        }

        const marginFome = 5 - simFome;
        const marginHum = simHum;
        const marginSus = 5 - simSus;

        let score = 0;
        score += marginFome <= 1 ? -15 : marginFome * 2;
        score += marginHum <= 1 ? -15 : marginHum * 2;
        score += marginSus <= 1 ? -15 : marginSus * 2;

        score -= Math.abs(simFome - 2) * 1.5;
        score -= Math.abs(simSus - 2) * 1.5;
        score += rng() * 0.01;

        if (score > bestScore) {
          bestScore = score;
          best = a;
        }
      }
      return best;
    }
  }
}

// Executes simulation across a pre-generated matches pool
export function executeAdversarialSimulation(
  strategy: AdversarialStrategy,
  matchesPool: Encounter[][],
  seed: number = 42
): AdversarialStats {
  const rng = createRng(seed);
  const numMatches = matchesPool.length;

  let vitorias = 0;
  let derrotasFrenesi = 0;
  let derrotasBesta = 0;
  let derrotasInquisicao = 0;
  let somaRodadas = 0;
  let somaFome = 0;
  let somaHumanidade = 0;
  let somaSuspeita = 0;

  const estilosEscolhidos: Record<ActionStyle, number> = {
    sutil: 0,
    violento: 0,
    social: 0,
    sobrenatural: 0,
  };

  const mortesPorEncontro: Record<string, number> = {};
  const encontrosEmPartidasPerdidas: Record<string, number> = {};

  const isOracle = strategy === 'oracle_backtracking';

  for (let i = 0; i < numMatches; i++) {
    const deck = matchesPool[i];
    let state = getInitialState();

    if (isOracle) {
      // Oracle solver with perfect foresight
      const solution = solveOracle(deck, 0, state);
      if (solution.canWin && solution.winningPath) {
        vitorias++;
        somaRodadas += MAX_ROUNDS;

        // Apply path to get accurate final attributes
        let cur = state;
        for (const act of solution.winningPath) {
          estilosEscolhidos[act.estilo]++;
          const out = applyResolution(cur, act.deltas);
          cur = out.nextState;
        }
        somaFome += cur.fome;
        somaHumanidade += cur.humanidade;
        somaSuspeita += cur.suspeita;
      } else {
        // Unwinnable deal: simulate greedy to determine cause of death
        let cur = state;
        for (let r = 0; r < MAX_ROUNDS; r++) {
          const act = deck[r].acoes[0];
          estilosEscolhidos[act.estilo]++;
          const out = applyResolution(cur, act.deltas);
          if (out.isGameOver) {
            if (out.gameOverReason === 'fome') derrotasFrenesi++;
            else if (out.gameOverReason === 'humanidade') derrotasBesta++;
            else if (out.gameOverReason === 'suspeita') derrotasInquisicao++;
            mortesPorEncontro[deck[r].id] = (mortesPorEncontro[deck[r].id] || 0) + 1;
            for (let k = 0; k <= r; k++) {
              encontrosEmPartidasPerdidas[deck[k].id] = (encontrosEmPartidasPerdidas[deck[k].id] || 0) + 1;
            }
            somaRodadas += out.nextState.rodada;
            somaFome += out.nextState.fome;
            somaHumanidade += out.nextState.humanidade;
            somaSuspeita += out.nextState.suspeita;
            break;
          }
          cur = out.nextState;
        }
      }
      continue;
    }

    // Step-by-step execution for real/heuristic strategies
    let finished = false;

    for (let round = 0; round < MAX_ROUNDS; round++) {
      const encounter = deck[round];
      const action = selectAction(strategy, encounter, state, rng);

      estilosEscolhidos[action.estilo]++;

      const outcome = applyResolution(state, action.deltas);

      if (outcome.isGameOver) {
        if (outcome.gameOverReason === 'fome') derrotasFrenesi++;
        else if (outcome.gameOverReason === 'humanidade') derrotasBesta++;
        else if (outcome.gameOverReason === 'suspeita') derrotasInquisicao++;

        mortesPorEncontro[encounter.id] = (mortesPorEncontro[encounter.id] || 0) + 1;
        for (let k = 0; k <= round; k++) {
          encontrosEmPartidasPerdidas[deck[k].id] = (encontrosEmPartidasPerdidas[deck[k].id] || 0) + 1;
        }

        somaRodadas += outcome.nextState.rodada;
        somaFome += outcome.nextState.fome;
        somaHumanidade += outcome.nextState.humanidade;
        somaSuspeita += outcome.nextState.suspeita;
        finished = true;
        break;
      }

      if (outcome.isVictory) {
        vitorias++;
        somaRodadas += MAX_ROUNDS;
        somaFome += outcome.nextState.fome;
        somaHumanidade += outcome.nextState.humanidade;
        somaSuspeita += outcome.nextState.suspeita;
        finished = true;
        break;
      }

      state = outcome.nextState;
    }

    if (!finished) {
      vitorias++;
      somaRodadas += MAX_ROUNDS;
      somaFome += state.fome;
      somaHumanidade += state.humanidade;
      somaSuspeita += state.suspeita;
    }
  }

  const nomesMap: Record<AdversarialStrategy, string> = {
    aleatoria: '1. Escolha Aleatória',
    sempre_sutil: '2. Perfil Forçado: Sempre Sutil',
    sempre_social: '3. Perfil Forçado: Sempre Social',
    sempre_violento: '4. Perfil Forçado: Sempre Violento',
    sempre_sobrenatural: '5. Perfil Forçado: Sempre Sobrenatural',
    botao_1: '6. Posição Cega: Sempre Botão 1',
    botao_2: '7. Posição Cega: Sempre Botão 2',
    botao_3: '8. Posição Cega: Sempre Botão 3',
    min_suspeita: '9. Exploit Heurístico: Menor Suspeita',
    max_fome_reduc: '10. Exploit Heurístico: Máxima Redução de Fome',
    gulosa: '11. Gulosa (Foco em Sangue)',
    sobrevivencia_atual: '12. Heurística de Sobrevivência (Margens)',
    minimax_risco: '13. Heurística Minimax de Risco (Minimiza Maior Perigo)',
    oracle_backtracking: '14. Oracle Backtracking (Referência Teórica / Limite Superior)',
  };

  return {
    estrategia: strategy,
    nomeExibicao: nomesMap[strategy],
    isTheoreticalUpperBound: isOracle,
    totalPartidas: numMatches,
    vitorias,
    taxaVitoria: Number(((vitorias / numMatches) * 100).toFixed(2)),
    derrotasFrenesi,
    derrotasBesta,
    derrotasInquisicao,
    rodadaMediaEncerramento: Number((somaRodadas / numMatches).toFixed(2)),
    fomeMediaFinal: Number((somaFome / numMatches).toFixed(2)),
    humanidadeMediaFinal: Number((somaHumanidade / numMatches).toFixed(2)),
    suspeitaMediaFinal: Number((somaSuspeita / numMatches).toFixed(2)),
    estilosEscolhidos,
    mortesPorEncontro,
    encontrosEmPartidasPerdidas,
  };
}
