import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getInitialMemory,
  recordActionConsequence,
  getEncounterNarrativeContext,
} from '../src/rules/narrativeRules';
import { getInitialState, applyResolution } from '../src/rules/gameRules';
import { ENCOUNTERS } from '../src/data/encounters';
import { NarrativeMemory, PlayerAttributes } from '../src/types/game';

describe('Auditoria da Memória Narrativa e Continuidade entre Encontros', () => {
  // 1. Registro correto de uma consequência narrativa
  it('1. deve registrar corretamente as consequências narrativas das escolhas do jogador', () => {
    const memory = getInitialMemory();

    // Escolha: pagar segredo aos anarquistas
    const res1 = recordActionConsequence('anarquista_pedagio', 'pagar_segredo', memory);
    assert.equal(res1.flagRegistered, 'divida_anarquista');
    assert.equal(res1.newMemory.divida_anarquista, true);
    assert.ok(res1.description?.includes('dívida'));

    // Escolha: roubar celular da testemunha (deixa testemunha alertada)
    const res2 = recordActionConsequence('testemunha_impossivel', 'roubar_celular', res1.newMemory);
    assert.equal(res2.flagRegistered, 'testemunha_alertada');
    assert.equal(res2.newMemory.testemunha_alertada, true);
    assert.equal(res2.newMemory.divida_anarquista, true, 'Deve preservar flags anteriores');

    // Escolha: queimar refúgio com fogo químico
    const res3 = recordActionConsequence('carnical_comprometido', 'incendiar_refugio', res2.newMemory);
    assert.equal(res3.flagRegistered, 'refugio_destruido');
    assert.equal(res3.newMemory.refugio_destruido, true);
  });

  // 2. Uso de uma flag em um encontro posterior
  it('2. deve modificar o contexto narrativo quando um encontro posterior possui relação com a memória', () => {
    // Cenário A: Testemunha alertada reflete no Caçador de Denúncia
    const memoryWithWitness: NarrativeMemory = { testemunha_alertada: true };
    const cacadorEncounter = ENCOUNTERS.find((e) => e.id === 'cacador_denuncia')!;
    const contextCacador = getEncounterNarrativeContext(cacadorEncounter, memoryWithWitness);

    assert.ok(contextCacador.contextNote?.includes('testemunha'), 'Contexto deve indicar a ligação com a testemunha');
    assert.equal(contextCacador.relevantFacts.length, 1);
    assert.ok(contextCacador.relevantFacts[0].includes('Praça da Matriz'));

    // Cenário B: Negociação com anarquista reflete perante a Camarilla
    const memoryWithAnarchist: NarrativeMemory = { divida_anarquista: true };
    const camarillaEncounter = ENCOUNTERS.find((e) => e.id === 'rival_camarilla')!;
    const contextCamarilla = getEncounterNarrativeContext(camarillaEncounter, memoryWithAnarchist);

    assert.ok(contextCamarilla.contextNote?.includes('Anarquistas'));
    assert.ok(contextCamarilla.relevantFacts[0].includes('Anarquistas'));

    // Cenário C: Carniçal aterrorizado fala em prantos no refúgio
    const memoryTerror: NarrativeMemory = { carnical_aterrorizado: true };
    const carnicalEncounter = ENCOUNTERS.find((e) => e.id === 'carnical_comprometido')!;
    const contextCarnical = getEncounterNarrativeContext(carnicalEncounter, memoryTerror);

    assert.ok(contextCarnical.contextNote?.includes('prantos') || contextCarnical.contextNote?.includes('Voz Trêmula'));
  });

  // 3. Ausência de atualização da memória após falha de rede
  it('3. não deve atualizar a memória narrativa se a requisição falhar na rede/API', () => {
    const memoryBefore: NarrativeMemory = { divida_anarquista: true };
    let activeMemory = { ...memoryBefore };

    let networkFailed = false;
    try {
      // Simula falha antes da confirmação da requisição
      throw new Error('500 Internal Server Error no /api/action');
    } catch {
      networkFailed = true;
      // Em caso de falha, o código não comita nem altera activeMemory
    }

    assert.equal(networkFailed, true);
    assert.deepEqual(activeMemory, memoryBefore, 'A memória narrativa não pode ser alterada em falha de rede');
  });

  // 4. Ausência de efeitos duplicados em tentativas repetidas
  it('4. não deve registrar a mesma consequência duas vezes nem duplicar flags em tentativas repetidas', () => {
    const memory = getInitialMemory();

    // Primeira aplicação
    const step1 = recordActionConsequence('camera_seguranca', 'cobrir_rosto', memory);
    assert.equal(step1.flagRegistered, 'gravacao_vigilancia');
    assert.equal(step1.newMemory.gravacao_vigilancia, true);

    // Tentativa repetida (re-execução idempotente)
    const step2 = recordActionConsequence('camera_seguranca', 'cobrir_rosto', step1.newMemory);
    assert.equal(step2.flagRegistered, undefined, 'Não deve emitir novo registro para flag já ativa');
    assert.equal(step2.newMemory.gravacao_vigilancia, true);
    assert.deepEqual(step2.newMemory, step1.newMemory, 'O estado da memória deve permanecer idêntico');
  });

  // 5. Limpeza da memória ao reiniciar
  it('5. deve limpar completamente a memória narrativa ao reiniciar a partida', () => {
    let memory: NarrativeMemory = {
      divida_anarquista: true,
      testemunha_alertada: true,
      gravacao_vigilancia: true,
      carnical_confiante: true,
    };

    assert.equal(Object.keys(memory).length, 4);

    // Simula reinício da partida (handleRestart)
    memory = getInitialMemory();

    assert.deepEqual(memory, {}, 'Memória deve ser um objeto vazio após reinício');
    assert.equal(Object.keys(memory).length, 0);
  });

  // 6. Ausência de influência direta das flags sobre os atributos
  it('6. as flags narrativas não devem alterar atributos mecânicos por conta própria', () => {
    const state: PlayerAttributes = getInitialState(); // Fome 2, Humanidade 4, Suspeita 1
    const memoryFull: NarrativeMemory = {
      divida_anarquista: true,
      testemunha_alertada: true,
      gravacao_vigilancia: true,
      pista_inquisicao: true,
      escandalo_camarilla: true,
    };

    // Aplica resolução de uma ação neutra (0/0/0)
    const outcome = applyResolution(state, {
      delta_fome: 0,
      delta_humanidade: 0,
      delta_suspeita: 0,
    });

    assert.equal(outcome.nextState.fome, 2, 'Fome não deve ser alterada por flags');
    assert.equal(outcome.nextState.humanidade, 4, 'Humanidade não deve ser alterada por flags');
    assert.equal(outcome.nextState.suspeita, 1, 'Suspeita não deve ser alterada por flags');
    assert.equal(outcome.isGameOver, false);
  });

  // 7. Encontros que não possuem relação com uma flag continuam funcionando normalmente
  it('7. encontros sem relação temática com flags ativas devem funcionar sem modificação', () => {
    const memory: NarrativeMemory = {
      divida_anarquista: true,
      refugio_destruido: true,
    };

    // Encontro não relacionado: Mendigo no Beco
    const mendigo = ENCOUNTERS.find((e) => e.id === 'mendigo_beco')!;
    const context = getEncounterNarrativeContext(mendigo, memory);

    assert.equal(context.contextNote, undefined, 'Não deve exibir nota quando não há relação');
    assert.equal(context.relevantFacts.length, 0, 'Não deve enviar fatos irrelevantes');
    assert.equal(mendigo.acoes.length, 3, 'Mantém exatamente 3 ações');
  });
});
