import { getInitialState, applyResolution, MAX_ROUNDS } from '../rules/gameRules';
import { ENCOUNTERS } from '../data/encounters';
import { PlayerAttributes, Encounter, EncounterAction, ActionStyle } from '../types/game';

// Seeded PRNG (Mulberry32) for reproducible simulation runs
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type StrategyType = 'aleatoria' | 'sobrevivencia' | 'gananciosa';

export interface StrategyStats {
  estrategia: StrategyType;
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
}

// Fisher-Yates shuffle using seeded PRNG
export function shuffleDeckWithRng(encounters: Encounter[], rng: () => number): Encounter[] {
  const deck = [...encounters];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Choose action according to the specified strategy
export function chooseAction(
  strategy: StrategyType,
  encounter: Encounter,
  state: PlayerAttributes,
  rng: () => number
): EncounterAction {
  const actions = encounter.acoes;

  if (strategy === 'aleatoria') {
    const idx = Math.floor(rng() * actions.length);
    return actions[idx];
  }

  if (strategy === 'gananciosa') {
    // Estratégia Gananciosa: prioriza vorazmente reduzir a Fome (menor delta_fome),
    // aceitando riscos elevados para Humanidade e Suspeita.
    let bestAction = actions[0];
    let minDeltaFome = Infinity;

    for (const action of actions) {
      if (action.deltas.delta_fome < minDeltaFome) {
        minDeltaFome = action.deltas.delta_fome;
        bestAction = action;
      } else if (action.deltas.delta_fome === minDeltaFome) {
        // Critério de desempate predatório: prefere ação violenta/sobrenatural
        if (action.estilo === 'violento' && bestAction.estilo !== 'violento') {
          bestAction = action;
        } else if (rng() < 0.3) {
          bestAction = action;
        }
      }
    }
    return bestAction;
  }

  // Strategy: 'sobrevivencia'
  // Evaluates risk against critical death boundaries (Fome 5, Humanidade 0, Suspeita 5)
  let bestAction = actions[0];
  let bestScore = -Infinity;

  for (const action of actions) {
    const simFome = Math.max(1, Math.min(5, state.fome + action.deltas.delta_fome));
    const simHum = Math.max(0, Math.min(5, state.humanidade + action.deltas.delta_humanidade));
    const simSus = Math.max(1, Math.min(5, state.suspeita + action.deltas.delta_suspeita));

    // Instant death is disastrous
    if (simFome >= 5 || simHum <= 0 || simSus >= 5) {
      continue; // Never choose an action that leads to guaranteed immediate death if any other exists
    }

    // Safety margins: distance from death
    // Hunger: 5 is death, so (5 - simFome) is margin (1 to 4)
    // Humanity: 0 is death, so simHum is margin (1 to 5)
    // Suspicion: 5 is death, so (5 - simSus) is margin (1 to 4)
    const marginFome = 5 - simFome;
    const marginHum = simHum;
    const marginSus = 5 - simSus;

    // Heavily penalize critical zones (margin <= 1)
    let score = 0;
    score += marginFome <= 1 ? -15 : marginFome * 2;
    score += marginHum <= 1 ? -15 : marginHum * 2;
    score += marginSus <= 1 ? -15 : marginSus * 2;

    // Favor balanced middle states
    score -= Math.abs(simFome - 2) * 1.5;
    score -= Math.abs(simSus - 2) * 1.5;

    score += rng() * 0.01; // tiny tie-breaker

    if (score > bestScore) {
      bestScore = score;
      bestAction = action;
    }
  }

  // If all actions cause immediate death, pick the first
  return bestAction;
}

export function runSimulation(
  strategy: StrategyType,
  numMatches: number = 10000,
  seed: number = 42
): StrategyStats {
  const rng = createRng(seed);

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

  for (let match = 0; match < numMatches; match++) {
    const deck = shuffleDeckWithRng(ENCOUNTERS, rng);
    let state = getInitialState();

    let finished = false;

    for (let round = 0; round < MAX_ROUNDS; round++) {
      const encounter = deck[round];
      const action = chooseAction(strategy, encounter, state, rng);

      estilosEscolhidos[action.estilo]++;

      const outcome = applyResolution(state, action.deltas);

      if (outcome.isGameOver) {
        if (outcome.gameOverReason === 'fome') derrotasFrenesi++;
        else if (outcome.gameOverReason === 'humanidade') derrotasBesta++;
        else if (outcome.gameOverReason === 'suspeita') derrotasInquisicao++;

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
      // In case loop finished without terminal flag
      vitorias++;
      somaRodadas += MAX_ROUNDS;
      somaFome += state.fome;
      somaHumanidade += state.humanidade;
      somaSuspeita += state.suspeita;
    }
  }

  return {
    estrategia: strategy,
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
  };
}
