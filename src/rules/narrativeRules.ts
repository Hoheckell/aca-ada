import { Encounter, NarrativeMemory, EncounterNarrativeContext } from '../types/game';

export function getInitialMemory(): NarrativeMemory {
  return {};
}

export interface ConsequenceResult {
  newMemory: NarrativeMemory;
  flagRegistered?: keyof NarrativeMemory;
  description?: string;
}

/**
 * Pure, deterministic function to record narrative consequences of player choices.
 * Rules are explicit in TypeScript code and never inferred from AI text.
 */
export function recordActionConsequence(
  encounterId: string,
  actionId: string,
  currentMemory: NarrativeMemory
): ConsequenceResult {
  const newMemory: NarrativeMemory = { ...currentMemory };

  if (encounterId === 'anarquista_pedagio') {
    if (actionId === 'pagar_segredo' && !currentMemory.divida_anarquista) {
      newMemory.divida_anarquista = true;
      return {
        newMemory,
        flagRegistered: 'divida_anarquista',
        description: 'Você negociou com o jovem Anarquista e contraiu uma dívida com os rebeldes.',
      };
    }
    if (actionId === 'atacar_letal' && !currentMemory.inimizade_anarquista) {
      newMemory.inimizade_anarquista = true;
      return {
        newMemory,
        flagRegistered: 'inimizade_anarquista',
        description: 'Você derramou sangue de um Anarquista no viaduto, atraindo o ódio dos rebeldes.',
      };
    }
  }

  if (encounterId === 'testemunha_impossivel') {
    if (
      (actionId === 'roubar_celular' || actionId === 'descredibilizar_publico') &&
      !currentMemory.testemunha_alertada
    ) {
      newMemory.testemunha_alertada = true;
      return {
        newMemory,
        flagRegistered: 'testemunha_alertada',
        description: 'Uma testemunha mortal escapou com memórias vívidas sobre sua natureza.',
      };
    }
  }

  if (encounterId === 'camera_seguranca') {
    if (actionId === 'cobrir_rosto' && !currentMemory.gravacao_vigilancia) {
      newMemory.gravacao_vigilancia = true;
      return {
        newMemory,
        flagRegistered: 'gravacao_vigilancia',
        description: 'Sua silhueta encapuzada ficou arquivada no sistema de monitoramento municipal.',
      };
    }
  }

  if (encounterId === 'contato_vitima_segura') {
    if (actionId === 'beber_fartamente' && !currentMemory.carnical_confiante) {
      newMemory.carnical_confiante = true;
      return {
        newMemory,
        flagRegistered: 'carnical_confiante',
        description: 'Seu carniçal sentiu-se honrado por sua confiança na oferenda de sangue.',
      };
    }
    if (actionId === 'repreender_carnical' && !currentMemory.carnical_aterrorizado) {
      newMemory.carnical_aterrorizado = true;
      return {
        newMemory,
        flagRegistered: 'carnical_aterrorizado',
        description: 'Seu carniçal foi punido com violência e agora teme sua fúria.',
      };
    }
  }

  if (encounterId === 'carnical_comprometido') {
    if (actionId === 'incendiar_refugio' && !currentMemory.refugio_destruido) {
      newMemory.refugio_destruido = true;
      return {
        newMemory,
        flagRegistered: 'refugio_destruido',
        description: 'Seu refúgio de emergência foi reduzido a cinzas por fogo químico.',
      };
    }
    if (actionId === 'ordenar_fuga_carnical' && !currentMemory.pista_inquisicao) {
      newMemory.pista_inquisicao = true;
      return {
        newMemory,
        flagRegistered: 'pista_inquisicao',
        description: 'Documentos e pistas ficaram expostos nas mãos da Segunda Inquisição.',
      };
    }
  }

  if (encounterId === 'rival_camarilla') {
    if (actionId === 'oferecer_favor' && !currentMemory.divida_camarilla) {
      newMemory.divida_camarilla = true;
      return {
        newMemory,
        flagRegistered: 'divida_camarilla',
        description: 'Você concedeu uma Dívida de Sangue ao Primógeno Ventrue perante a corte.',
      };
    }
    if (actionId === 'desafiar_duelo' && !currentMemory.escandalo_camarilla) {
      newMemory.escandalo_camarilla = true;
      return {
        newMemory,
        flagRegistered: 'escandalo_camarilla',
        description: 'Você desafiou publicamente a autoridade dos anciões da Camarilla.',
      };
    }
  }

  return { newMemory };
}

/**
 * Checks if the current encounter relates to previous memories.
 * Returns subtle context notes and relevant facts for Gemini prompt.
 */
export function getEncounterNarrativeContext(
  encounter: Encounter,
  memory: NarrativeMemory
): EncounterNarrativeContext {
  const relevantFacts: string[] = [];
  let contextNote: string | undefined;

  switch (encounter.id) {
    case 'cacador_denuncia':
      if (memory.testemunha_alertada) {
        contextNote = 'Ecos da Praça: O caçador investiga o relato da testemunha que você deixou para trás na Matriz.';
        relevantFacts.push('O caçador averigua a denúncia da testemunha deixada na Praça da Matriz.');
      }
      break;

    case 'segunda_inquisicao_vigia':
      if (memory.pista_inquisicao) {
        contextNote = 'Rastro Revelado: A van examina documentos e arquivos recuperados do seu refúgio abandonado.';
        relevantFacts.push('A Inquisição possui documentos recuperados do seu refúgio violado.');
      } else if (memory.gravacao_vigilancia) {
        contextNote = 'Reconhecimento Óptico: O sistema biométrico da van cruza a silhueta captada pela câmera de segurança.';
        relevantFacts.push('A Inquisição compara sua silhueta com as gravações das câmeras de rua.');
      }
      break;

    case 'policial_patrulha':
      if (memory.gravacao_vigilancia) {
        contextNote = 'Alerta no Rádio: A viatura recebeu um despacho sobre um vulto encapuzado registrado nas câmeras.';
        relevantFacts.push('A viatura foi despachada após o alarme das câmeras de monitoramento urbano.');
      }
      break;

    case 'carnical_comprometido':
      if (memory.carnical_aterrorizado) {
        contextNote = 'Voz Trêmula: Sua carniçal fala em prantos, temendo ser executada após a punição recente.';
        relevantFacts.push('A carniçal teme por sua vida após a punição violenta sofrida.');
      } else if (memory.carnical_confiante) {
        contextNote = 'Lealdade Cega: Sua carniçal arriscou a própria vida para avisar você antes da invasão mortal.';
        relevantFacts.push('A carniçal age com extrema fidelidade após a confiança que você depositou nela.');
      }
      break;

    case 'rival_camarilla':
      if (memory.divida_anarquista) {
        contextNote = 'Olhares Críticos: O Primógeno soube dos seus conluios no viaduto com rebeldes Anarquistas.';
        relevantFacts.push('O Primógeno Ventrue sabe que você negociou com rebeldes Anarquistas.');
      } else if (memory.inimizade_anarquista) {
        contextNote = 'Tensão no Salão: O Primógeno elogia com desdém a violência contra o Anarquista no viaduto.';
        relevantFacts.push('A corte da Camarilla sabe do combate violento contra o Anarquista.');
      }
      break;

    default:
      break;
  }

  return {
    contextNote,
    relevantFacts,
  };
}
