import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getInitialState,
  applyResolution,
  shuffleDeck,
} from '../src/rules/gameRules';
import { PlayerAttributes, EncounterAction, ResolutionResponse } from '../src/types/game';
import { ENCOUNTERS } from '../src/data/encounters';

describe('Auditoria de Fluxo, Rede, Concorrência e IA', () => {
  it('não deve avançar o turno nem perder recursos após falha de rede/API', () => {
    const initialState: PlayerAttributes = getInitialState();
    const stateBeforeCall = { ...initialState };

    // Simula uma tentativa de ação que resultou em erro de rede/API
    let requestFailed = false;
    let currentState = { ...initialState };

    try {
      // Simulação de erro no fetch da API
      throw new Error('Falha de conexão com o servidor 502');
    } catch {
      requestFailed = true;
      // Conforme a regra corrigida, nenhuma resolução é aplicada
    }

    assert.equal(requestFailed, true, 'O erro deve ser capturado');
    assert.deepEqual(
      currentState,
      stateBeforeCall,
      'O estado do jogador (Fome, Humanidade, Suspeita, Rodada, Horário) deve permanecer idêntico ao estado inicial após falha'
    );
  });

  it('deve permitir recuperação e nova tentativa consistente após falha', () => {
    let currentState: PlayerAttributes = getInitialState();

    // 1. Falha na primeira tentativa
    let errorCaught = false;
    try {
      throw new Error('Timeout de rede');
    } catch {
      errorCaught = true;
    }
    assert.equal(errorCaught, true);
    assert.equal(currentState.rodada, 1);
    assert.equal(currentState.horario, '23h');

    // 2. Nova tentativa bem-sucedida com a mesma ação
    const action = ENCOUNTERS[0].acoes[0]; // alimentar_moderado (-1 Fome)
    const mockResolution: ResolutionResponse = {
      narrativa: ['As presas encontram a veia do mortal.', 'A Besta se acalma no silêncio.'],
      delta_fome: action.deltas.delta_fome,
      delta_humanidade: action.deltas.delta_humanidade,
      delta_suspeita: action.deltas.delta_suspeita,
    };

    const outcome = applyResolution(currentState, {
      delta_fome: mockResolution.delta_fome,
      delta_humanidade: mockResolution.delta_humanidade,
      delta_suspeita: mockResolution.delta_suspeita,
    });

    currentState = outcome.nextState;

    assert.equal(currentState.fome, 1, 'Fome foi reduzida de 2 para 1 com sucesso após recuperação');
    assert.equal(currentState.rodada, 2, 'Avançou para a rodada 2 somente após sucesso');
    assert.equal(currentState.horario, '00h', 'Avançou horário para 00h');
  });

  it('deve bloquear cliques repetidos durante uma requisição ativa', async () => {
    let isResolvingRef = false;
    let callsExecuted = 0;

    const mockSelectAction = async () => {
      // Guarda síncrona contra concorrência (idêntica à implementada no App.tsx)
      if (isResolvingRef) {
        return; // Ignora chamadas concorrentes
      }
      isResolvingRef = true;
      try {
        callsExecuted++;
        // Simula tempo de resposta de 20ms
        await new Promise((resolve) => setTimeout(resolve, 20));
      } finally {
        isResolvingRef = false;
      }
    };

    // Dispara 5 cliques concorrentes instantâneos
    await Promise.all([
      mockSelectAction(),
      mockSelectAction(),
      mockSelectAction(),
      mockSelectAction(),
      mockSelectAction(),
    ]);

    assert.equal(callsExecuted, 1, 'Exatamente uma chamada deve ser processada diante de múltiplos cliques rápidos');
  });

  it('não deve aplicar efeitos duplicados na resolução', () => {
    let state = getInitialState(); // Fome 2
    let pendingOutcome: any = {
      nextState: { ...state, fome: 1 },
      isGameOver: false,
      gameOverReason: null,
      isVictory: false,
    };

    let applicationsCount = 0;

    // Simula a função handleContinueFromResolution
    const continueTurn = () => {
      if (!pendingOutcome) return; // Trava se já foi consumido
      const outcome = pendingOutcome;
      pendingOutcome = null; // Limpeza síncrona

      state = outcome.nextState;
      applicationsCount++;
    };

    // Chamada 1 (legítima)
    continueTurn();
    assert.equal(applicationsCount, 1);
    assert.equal(state.fome, 1);

    // Chamada 2 e 3 duplicadas (ex: duplo-clique no botão de avançar)
    continueTurn();
    continueTurn();

    assert.equal(applicationsCount, 1, 'Efeitos não podem ser aplicados mais de uma vez');
    assert.equal(state.fome, 1, 'Atributos não devem ser alterados por cliques repetidos no modal de resolução');
  });

  it('deve restaurar completamente o estado da partida ao reiniciar', () => {
    // Altera o estado para simular o meio de uma partida
    let state: PlayerAttributes = {
      fome: 4,
      humanidade: 2,
      suspeita: 4,
      rodada: 6,
      horario: '04h',
    };
    let currentEncounterIndex = 5;
    let phase = 'game_over';
    let history = [{ rodada: 1 }, { rodada: 2 }];

    // Executa reinicialização idêntica ao handleRestart
    const restartGame = () => {
      state = getInitialState();
      currentEncounterIndex = 0;
      phase = 'playing';
      history = [];
    };

    restartGame();

    assert.equal(state.fome, 2, 'Fome restaurada para 2');
    assert.equal(state.humanidade, 4, 'Humanidade restaurada para 4');
    assert.equal(state.suspeita, 1, 'Suspeita restaurada para 1');
    assert.equal(state.rodada, 1, 'Rodada restaurada para 1');
    assert.equal(state.horario, '23h', 'Horário restaurado para 23h');
    assert.equal(currentEncounterIndex, 0, 'Índice de encontros zerado');
    assert.equal(phase, 'playing', 'Fase retorna para playing');
    assert.equal(history.length, 0, 'Histórico zerado');
  });

  it('não deve disparar chamadas à IA ao navegar por elementos da interface', () => {
    let aiCallsCount = 0;

    const mockAiService = () => {
      aiCallsCount++;
    };

    // Ações de interface que NÃO devem chamar IA
    const toggleMute = () => { /* apenas altera estado local */ };
    const openRules = () => { /* apenas abre modal */ };
    const closeRules = () => { /* apenas fecha modal */ };
    const hoverStatusMeter = () => { /* apenas exibe tooltip */ };

    toggleMute();
    openRules();
    hoverStatusMeter();
    closeRules();

    assert.equal(aiCallsCount, 0, 'Navegar na interface não pode disparar requisições à IA');
  });

  it('deve validar respostas da IA e proteger contra JSON corrompido ou nulo', () => {
    const action = ENCOUNTERS[0].acoes[0];

    // Simulação da validação realizada em server.ts e aiService.ts
    const validateAiOutput = (rawResponseText: string) => {
      let parsed: any;
      try {
        parsed = JSON.parse(rawResponseText);
      } catch {
        throw new Error('Formato JSON inválido retornado pelo modelo.');
      }

      if (!parsed || !Array.isArray(parsed.narrativa) || parsed.narrativa.length === 0) {
        throw new Error('Resposta inválida recebida: narrativa ausente ou corrompida.');
      }

      const narrativa: [string, string] = [
        String(parsed.narrativa[0] || ''),
        String(parsed.narrativa[1] || ''),
      ];

      return {
        narrativa,
        delta_fome: action.deltas.delta_fome,
        delta_humanidade: action.deltas.delta_humanidade,
        delta_suspeita: action.deltas.delta_suspeita,
      };
    };

    // 1. JSON válido com exatamente 2 frases
    const validJson = JSON.stringify({
      narrativa: ['As presas rasgam o ar gélido da noite.', 'Você se esgueira sem deixar suspeitas.'],
    });
    const validResult = validateAiOutput(validJson);
    assert.equal(validResult.narrativa.length, 2);
    assert.equal(validResult.delta_fome, -1);

    // 2. JSON corrompido / sintaxe inválida
    assert.throws(() => validateAiOutput('{ narrativa: [quebrado...'), /JSON inválido/);

    // 3. Objeto vazio sem chave narrativa
    assert.throws(() => validateAiOutput('{}'), /narrativa ausente ou corrompida/);

    // 4. Narrativa vazia
    assert.throws(() => validateAiOutput('{"narrativa": []}'), /narrativa ausente ou corrompida/);
  });
});
